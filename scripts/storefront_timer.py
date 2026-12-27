"""Align the two exported React Three Fiber runtimes with Three r186.

The editable React project isn't in this distribution. Match complete call sites and
fail on an unfamiliar export. Leave the Three library (including its warnings) intact.
"""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
THEMES = ("pumpkin-hollow", "blueberry-cove")

# Jm and Nh are the Timer and Clock exports in both distributed builds.
EXPORTS = ("REVISION:()=>`186`", "Timer:()=>Jm", "Clock:()=>Nh")
EDITS = (
    ("clock:new Nh,pointer:", "clock:new Jm,pointer:"),
    # Connect only when the canvas has mounted. Reset after loading the WebGL scene.
    (
        "onCreated:({camera:c,gl:t})=>{c.lookAt(",
        "onCreated:({camera:c,gl:t,clock:r})=>{r.connect(t.domElement.ownerDocument),"
        "r.reset(),c.lookAt(",
    ),
    ("i&&(i.internal.active=!1)", "i&&(i.internal.active=!1,i.clock.dispose())"),
    # A Timer samples once per automatic frame. Manual advance supplies absolute
    # seconds, so never mix it with the automatic millisecond time base.
    (
        "let r=t.clock.getDelta();t.frameloop===`never`&&typeof e==`number`&&"
        "(r=e-t.clock.elapsedTime,t.clock.oldTime=t.clock.elapsedTime,t.clock.elapsedTime=e),UJ=",
        "let r=0;if(t.frameloop===`never`){if(typeof e==`number`){"
        "r=e-(t.internal.manualTime??0);t.internal.manualTime=e}}"
        "else r=t.clock.update().getDelta();UJ=",
    ),
    (
        "let t=r().clock;t.stop(),t.elapsedTime=0,e!==`never`&&(t.start(),t.elapsedTime=0),"
        "n(()=>({frameloop:e}))",
        "let t=r();t.clock.reset(),t.internal.manualTime=0,n(()=>({frameloop:e}))",
    ),
)


# r186 floors the backing dimensions but rounds the viewport. For example,
# a 347.9 CSS pixel wide panel at 1.5 DPR gets a 521 pixel drawing buffer
# and a 522 pixel viewport. Set the full scene viewport after each Fiber
# resize using the actual buffer, without rounding CSS or changing the camera.
RESIZE = "s.setSize(t.width,t.height,n)"
RESIZE_SYNC = (
    RESIZE + ";if(n&&s.isWebGLRenderer){let d=s.getPixelRatio(),b=s.getContext();"
    "s.setViewport(0,0,b.drawingBufferWidth/d,b.drawingBufferHeight/d)}"
)


def verify_runtime(source):
    if any(source.count(marker) != 1 for marker in EXPORTS):
        raise ValueError("Unexpected Three export. Review the timer integration.")
    if "new Nh" in source or any(old in source or source.count(new) != 1 for old, new in EDITS):
        raise ValueError("The exported frame loop must use and dispose THREE.Timer.")
    if source.count(RESIZE) != 1 or source.count(RESIZE_SYNC) != 1:
        raise ValueError("Match the WebGL viewport to the actual drawing buffer on resize.")


def migrate(folder):
    bundle = folder / "app.js"
    path = folder / "package-manifest.json"
    manifest = json.loads(path.read_text(encoding="utf-8"))
    entry, = (item for item in manifest["files"] if item["file"] == "app.js")
    data = bundle.read_bytes()
    if len(data) != entry["bytes"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
        raise ValueError(f"Check the original app.js manifest in {folder.name} before migration.")
    source = data.decode("utf-8")
    if all(source.count(old) == 1 for old, _ in EDITS):
        for old, new in EDITS:
            source = source.replace(old, new, 1)
    if source.count(RESIZE) == 1 and RESIZE_SYNC not in source:
        if RESIZE + "}e!==o" not in source:
            raise ValueError("Unexpected Fiber resize hook. Review the new export.")
        source = source.replace(RESIZE, RESIZE_SYNC, 1)
    verify_runtime(source)
    updated = source.encode("utf-8")
    if updated != data:
        entry.update(bytes=len(updated), sha256=hashlib.sha256(updated).hexdigest())
        return [(bundle, updated), (path, (json.dumps(manifest, indent=2) + "\n").encode())]
    return []


if __name__ == "__main__":
    changes = [change for theme in THEMES for change in migrate(ROOT / theme)]
    for file, contents in changes:
        file.write_bytes(contents)
    print(f"3D runtime migration complete. Updated {len(changes)} files.")
