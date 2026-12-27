# Little Storefronts

**Two ready-built, interactive 3D storefronts — Pumpkin Hollow & Blueberry Cove.**

**English** · [简体中文](README.zh-CN.md) · [Credits](CREDITS.md)

| Pumpkin Hollow | Blueberry Cove |
| --- | --- |
| ![Pumpkin Hollow](docs/pumpkin-hollow.jpg) | ![Blueberry Cove](docs/blueberry-cove.jpg) |
| An autumn bakery | A seaside kitchen |

The two storefronts I shared on Xiaohongshu, packaged for downloading and exploring.
This repository contains the **ready-built HTML/CSS/JavaScript websites**, including
their models and pictures. No Node.js, package installation, build step or API key
is needed to use them.

## Download and open

In the full repository, open [both storefronts](index.html) to switch shops without losing either demo bag. A reload clears both bags. Each standalone ZIP works on its own. Tap the building to cycle through the four specials, or choose **Rotate shop** for the 3D scene. **Explore** also opens the original tour. No contact information or payment is required.

1. Choose **Code → Download ZIP** on GitHub, then extract the entire archive.
2. Open either `pumpkin-hollow/` or `blueberry-cove/`.
3. Open `README.html` for the illustrated guide and `index.html` for the storefront.

Each theme folder is a complete, independent website. Keep its files together.
You can open `index.html` directly. In an offline check on macOS, Chromium 156,
Firefox 157 and WebKit 27.2 opened both extracted ZIPs via `file://`. Each could
open the menu, add a drink, show the bag and open the guide. File access and
storage settings vary by browser. If your browser blocks local files, try HTTP.
With Python installed, run this from the
extracted repository folder, or from the parent directory of the two theme folders.
Use the theme folder itself for a single ZIP and open [the local root](http://127.0.0.1:8765/) instead.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

From the repository root, visit [Pumpkin Hollow](http://127.0.0.1:8765/pumpkin-hollow/) or
[Blueberry Cove](http://127.0.0.1:8765/blueberry-cove/).

Individual theme ZIPs can also be attached to
[GitHub Releases](https://github.com/dom-liu/little-storefronts-app/releases).
Release attachments are separate from GitHub's complete repository ZIP; a release
is not automatically published by this repository.

## Make it yours

Edit **`shop-config.js`** inside either theme, save and refresh the page:

| Setting | Changes |
| --- | --- |
| `shopName`, `subtitle`, `tagline` | Website branding and footer |
| `hours` | Opening-hours popover |
| `hero`, `story` | Three hero lines and story paragraphs |
| `menu` | Four product names, numeric USD prices, descriptions and photo paths |
| `orderUrl` | Optional public HTTPS ordering link. Leave empty to hide it. |

Keep the existing menu IDs and valid JavaScript syntax. Replace photos in
`assets/photos/` using the same filenames, or change their configured paths.
Website names and photos do not alter lettering or textures baked into 3D models.
The menu starts without loading any 3D files. Opening a model loads its own local
script from `assets/models/` once per page. Keep all seven files and the loader
`assets/model-data.js` together. If a file is missing, you can still use the
illustration and menu. To replace a model, export it from the development project.

## What's included

```text
pumpkin-hollow/          blueberry-cove/
├── index.html          # Storefront entry
├── shop-config.js      # Editable content
├── app.js              # Ready-built application
├── style.css
├── assets/             # Photos and embedded 3D models
├── README.html         # Illustrated guide
├── PROVENANCE.html
├── licenses/           # Third-party notices
└── package-manifest.json
```

Rotate buildings and products, browse the menu, switch Day / Evening / System,
and try illustration mode. Interactive 3D needs a recent desktop browser with
WebGL2. The experience is desktop-first; browser compatibility is not universally
verified. The application uses English copy; this repository also has a Chinese README.

Shops, products and USD prices are fictional. Favorites, bags and preview receipts
stay on the device. They do not place orders or charge money. An optional external
ordering link does not connect the demonstration bag to an ordering service.
Never put passwords or keys in this public configuration. Use **Undo clear** or **Restore bag** after clearing a bag, or **Edit bag** on a receipt to adjust the original sizes and quantities. Use **Save receipt PNG** or **Save text** to keep an itemized souvenir with your shop name. It works offline. Reloading the page clears the demo bag and receipt. Favorites use local browser storage when available.

## Hosting and packaging

Upload **one complete theme folder** to a static web host, preserving all relative
paths. It needs no server functions or build command. Nothing is deployed by cloning
or opening this project.

Maintainers with Python 3.9 or later can verify files and create the two download ZIPs:

```sh
python3 scripts/check.py
python3 scripts/package.py
```

Versioned ZIPs and `SHA256SUMS.txt` appear under ignored `out/`. Existing deliveries
are kept. These commands do not deploy a website or publish a Release.

The exported 3D scenes use the bundled `THREE.Timer`. When restoring an older
r186 export with its matching manifest, run `python3 scripts/storefront_timer.py`
before packaging. It checks both frame loops and aligns each full scene viewport
with the actual WebGL drawing buffer after resizing. This prevents a one-pixel
overrun at fractional CSS sizes and display scales. Running the migration twice
leaves the second run unchanged. Review the integration for a different export.

## License and credits

The root [MIT license](LICENSE) applies to project-owned documentation and
configuration. The compiled runtime retains the notices in each theme's `licenses/`.
**Models, images and textures are not covered by the root MIT grant**; see
[artwork terms](ASSET_LICENSE.md). This is a static distribution, not the React
source project.

The visual starting point was **Strawberry Corner** by
[Dilum Sanjaya](https://x.com/DilumSanjaya). The themes use AI-assisted concept
images, Tencent Hunyuan 3D V3.1 and Blender refinement. Attribution and AI generation
do not establish originality or third-party permission. See [Credits](CREDITS.md).
Only Pumpkin Hollow and Blueberry Cove are included.
