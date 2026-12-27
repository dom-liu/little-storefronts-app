"""Verify the two static deliveries using only Python's standard library."""

import base64
import hashlib
import json
import re
import struct
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

from storefront_timer import ROOT, THEMES, verify_runtime

MENU_IDS = {
    "pumpkin-hollow": {"spice-latte", "pumpkin-pie", "apple-cider", "maple-jar"},
    "blueberry-cove": {"blueberry-latte", "blueberry-pie", "lemonade", "blueberry-jar"},
}
GOODS = {
    "pumpkin-hollow": {"autumn-mug", "pumpkin-box"},
    "blueberry-cove": {"coastal-mug", "cove-box"},
}
NOTICES = (
    "LICENSE", "CREDITS.md", "ASSET_LICENSE.md", "licenses/THIRD_PARTY_NOTICES.txt",
    "licenses/UI-history-LICENSE.md", "licenses/fraunces-OFL.txt",
    "licenses/great-vibes-OFL.txt", "licenses/notoserifsc-OFL.txt",
)
RESPONSIVE_PHOTOS = {
    "pumpkin-hollow": ("spice-latte-small.png", "apple-cider-small.png"),
    "blueberry-cove": (
        "blueberry-latte-small.png", "blueberry-pie-small.png",
        "blueberry-jar-small.png", "lemonade-small.png",
    ),
}


class LocalReferences(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []
        self.scripts = []
        self.stylesheets = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.scripts.append(dict(attrs))
        if tag == "link" and dict(attrs).get("rel") == "stylesheet":
            self.stylesheets.append(dict(attrs).get("href"))
        for name, value in attrs:
            if name in ("src", "href") and value:
                target = urlsplit(value)
                if not target.scheme and not target.netloc and target.path:
                    self.paths.append(unquote(target.path))


def check_order_url(value):
    if value == "":
        return
    try:
        if isinstance(value, str) and re.fullmatch(r"https://[^\s\\]+", value, re.I):
            target = urlsplit(value)
            # Accessing port also checks its syntax and allowed range.
            if target.hostname and "@" not in target.netloc and target.port != 0:
                return
    except ValueError:
        pass
    raise ValueError("Set orderUrl to a full https:// address without sign-in details or leave it empty.")


def verify():
    deliveries = {}
    for theme in THEMES:
        folder = ROOT / theme
        if folder.is_symlink() or any(p.is_symlink() for p in folder.rglob("*")):
            raise ValueError(f"Use regular files in the delivery: {theme}")
        manifest = json.loads((folder / "package-manifest.json").read_text(encoding="utf-8"))
        listed = set()
        for entry in manifest["files"]:
            relative = Path(entry["file"])
            if relative.anchor or ".." in relative.parts or "\\" in entry["file"]:
                raise ValueError(f"Unsafe manifest path: {relative}")
            if entry["file"] in listed:
                raise ValueError(f"Duplicate manifest path: {relative}")
            listed.add(entry["file"])
            data = (folder / relative).read_bytes()
            if len(data) != entry["bytes"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
                raise ValueError(f"Manifest mismatch: {theme}/{relative}")
        actual = {
            p.relative_to(folder).as_posix() for p in folder.rglob("*")
            if p.is_file() and p != folder / "package-manifest.json"
        }
        if actual != listed:
            raise ValueError(f"Unlisted or missing files: {theme}: {actual ^ listed}")
        for name in ("index.html", "app.js", "counter.js", "assets/fonts/geist-sans-e1f671c.woff2", "assets/fonts/fraunces-latin.woff2", "licenses/geist-OFL.txt", "style.css", "compact.css", "shop-config.js",
                     "assets/model-data.js", "README.html", "PROVENANCE.html", *NOTICES):
            if name not in listed or not (folder / name).stat().st_size:
                raise ValueError(f"Missing or empty required file: {theme}/{name}")
        app = (folder / "app.js").read_text(encoding="utf-8")
        verify_runtime(app)
        loader = (folder / "assets/model-data.js").read_text(encoding="utf-8")
        if "window.loadStorefrontModel(s.model)" not in app or ";base64," in loader:
            raise ValueError(f"Keep model data out of the initial menu in {theme}.")
        model_ids = {"building"} | MENU_IDS[theme] | GOODS[theme]
        scripts = {p.stem for p in (folder / "assets/models").glob("*.js")}
        if scripts != model_ids:
            raise ValueError(f"Unexpected or missing models in {theme}: {scripts ^ model_ids}")
        for item in sorted(model_ids):
            name = f"./assets/models/{item}.glb"
            source = (folder / "assets/models" / f"{item}.js").read_text(encoding="utf-8")
            prefix = f'window.LITTLE_STOREFRONTS_MODELS["{name}"] = '
            if not source.startswith(prefix):
                raise ValueError(f"Wrong model registration for {name}")
            value = json.loads(source[len(prefix):].strip().removesuffix(";"))
            if not value.startswith("data:") or ";base64," not in value:
                raise ValueError(f"Model must be embedded: {name}")
            data = base64.b64decode(value.split(",", 1)[1], validate=True)
            if len(data) < 20:
                raise ValueError(f"Truncated GLB: {name}")
            magic, version, size, json_size, json_type = struct.unpack("<5I", data[:20])
            if (magic, version, size, json_type) != (0x46546C67, 2, len(data), 0x4E4F534A):
                raise ValueError(f"Invalid GLB: {name}")
            gltf = json.loads(data[20:20 + json_size])
            for resource in gltf.get("images", []) + gltf.get("buffers", []):
                if resource.get("uri") and not resource["uri"].startswith("data:"):
                    raise ValueError(f"External model resource: {name}")
        for html in folder.glob("*.html"):
            references = LocalReferences()
            references.feed(html.read_text(encoding="utf-8"))
            if html.name == "index.html":
                if references.stylesheets != ["./style.css", "./compact.css"]:
                    raise ValueError(f"Missing compact navigation styles: {theme}")
                scripts = references.scripts
                order = ["./shop-config.js", "./assets/model-data.js", "./counter.js", "./app.js"]
                if [script.get("src") for script in scripts] != order or any(
                    "defer" not in script or "async" in script for script in scripts
                ):
                    raise ValueError(f"Keep deferred config, model, counter and app scripts in order: {theme}")
            for path in references.paths:
                resolved = (html.parent / path).resolve()
                if not resolved.is_relative_to(folder.resolve()) or not resolved.is_file():
                    raise ValueError(f"Missing or unsafe HTML reference: {theme}/{path}")
        config = json.loads((folder / "shop-config.js").read_text(encoding="utf-8").split(
            "window.SHOP_CONFIG = ", 1
        )[1].strip().removesuffix(";"))
        check_order_url(config.get("orderUrl"))
        ids = [item["id"] for item in config["menu"]]
        if len(ids) != len(MENU_IDS[theme]) or set(ids) != MENU_IDS[theme]:
            raise ValueError(f"Keep the four original menu IDs in {theme}/shop-config.js")
        for item in config["menu"]:
            price = item.get("price")
            if type(price) not in (int, float) or not 0 <= price <= 10_000:
                raise ValueError(f"Use a numeric USD price for {item['id']} in {theme}/shop-config.js")
            image = item["image"]
            if image not in listed or not re.fullmatch(r"assets/photos/[a-z0-9_-]+\.(png|jpe?g|webp)", image, re.I):
                raise ValueError(f"Missing or invalid menu photo: {theme}/{image}")
        photos = {f"{item}.png" for item in {"building", "garden"} | GOODS[theme]}
        for name in photos.union(RESPONSIVE_PHOTOS[theme]):
            if f"assets/photos/{name}" not in listed:
                raise ValueError(f"Missing photo: {theme}/{name}")
        for p in folder.rglob("*"):
            if p.is_file() and (p.suffix in (".tsx", ".ts", ".blend", ".map") or p.name.startswith(".env")):
                raise ValueError(f"Unexpected development file: {p}")
        deliveries[theme] = sorted(listed | {"package-manifest.json"})
        print(f"{theme}: {len(listed)} delivered files verified")
    for name in ("README.md", "README.zh-CN.md", "CREDITS.md", "ASSET_LICENSE.md"):
        for link in re.findall(r"\]\(([^)]+)\)", (ROOT / name).read_text(encoding="utf-8")):
            target = urlsplit(link)
            if not target.scheme and not target.netloc and target.path:
                if not (ROOT / unquote(target.path)).exists():
                    raise ValueError(f"Broken documentation link: {name}: {link}")
    return deliveries


if __name__ == "__main__":
    verify()
