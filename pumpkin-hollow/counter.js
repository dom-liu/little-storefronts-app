// Share the original catalogue, variants, favorites and in-memory cart with
// the existing detail pages. This file is included in each standalone ZIP.
window.createStorefrontCounter = function ({ React, useShop, getLine, defaultSize, Building, ProductScene, Appearance, useQuery }) {
    const { createElement: el, useState, useEffect, useRef } = React;
    const money = amount => "$" + amount.toFixed(2);
    const link = (href, label, className = "") => el("a", { href: "#" + href, className }, label);
    const button = (label, onClick, props = {}) => el("button", { type: "button", onClick, ...props }, label);

    // Draw the two shop marks from paths. No image requests or file-origin
    // canvas permissions are needed, even in an extracted, disconnected ZIP.
    function drawMark(c, x, y, autumn) {
        c.save();
        c.translate(x, y);
        function oval(cx, cy, rx, ry, rotation, color) {
            c.fillStyle = color;
            c.beginPath();
            c.ellipse(cx, cy, rx, ry, rotation, 0, 2 * Math.PI);
            c.fill();
        }
        if (autumn) {
            c.strokeStyle = "#704322";
            c.lineWidth = 14;
            c.lineCap = "round";
            c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(3, -41, 19, -55); c.stroke();
            oval(-22, -45, 25, 11, 0.34, "#657439");
            oval(-31, 12, 30, 39, -0.24, "#b44922");
            oval(31, 12, 30, 39, 0.24, "#b44922");
            oval(-17, 11, 24, 44, -0.18, "#de6526");
            oval(17, 11, 24, 44, 0.18, "#de6526");
            oval(0, 12, 19, 46, 0, "#f59236");
            oval(-5, -13, 5, 9, 0.18, "#ffcb74");
        } else {
            oval(-27, -39, 32, 13, 0.45, "#418568");
            oval(18, -44, 26, 12, -0.72, "#79a96b");
            for (const [bx, by, color] of [[-28, 2, "#50619c"], [27, 0, "#324b89"], [1, 29, "#263a70"]]) {
                oval(bx, by, 32, 32, 0, color);
                oval(bx - 13, by - 15, 8, 4, -0.61, "#b9d2f4");
                c.beginPath();
                for (let i = 0; i < 10; i++) {
                    const angle = i * Math.PI / 5 - Math.PI / 2;
                    const radius = i % 2 ? 5 : 12;
                    c.lineTo(bx + 4 + Math.cos(angle) * radius, by + Math.sin(angle) * radius);
                }
                c.fillStyle = "#122242";
                c.fill();
            }
        }
        c.restore();
    }

    function receiptText(shop, receipt) {
        return [shop, "Demo receipt · Preview #" + receipt.number, "",
            ...receipt.lines.map(line => [line.label, line.detail, line.amount].filter(Boolean).join(" · ")),
            "", "Total " + money(receipt.total), "Souvenir only. No order or payment.", ""].join("\n");
    }

    function receiptImage(shop, receipt, autumn) {
        const canvas = document.createElement("canvas");
        const c = canvas.getContext("2d");
        if (!c) throw new Error("Drawing unavailable");
        const sans = '"Counter Geist", system-ui, sans-serif';
        const serif = '"Counter Fraunces", Georgia, serif';
        const ink = autumn ? "#4d291d" : "#1f335d";
        const accent = autumn ? "#923811" : "#38488c";
        const backdrop = autumn ? "#f6d5ac" : "#c5e5e7";
        const title = "600 82px " + serif;
        const body = "600 48px " + sans;
        const small = "500 38px " + sans;
        const total = "600 66px " + serif;
        const wrap = (value, font, width) => {
            c.font = font;
            const rows = [];
            let line = "";
            for (const word of String(value).trim().split(/\s+/)) {
                const next = line ? line + " " + word : word;
                if (c.measureText(next).width <= width) { line = next; continue; }
                if (line) rows.push(line);
                line = "";
                for (const character of word) {
                    if (line && c.measureText(line + character).width > width) {
                        rows.push(line);
                        line = "";
                    }
                    line += character;
                }
            }
            return rows.concat(line);
        };
        const heading = wrap(shop, title, 876);
        const rows = receipt.lines.map(line => ({
            labels: wrap(line.label, body, 590),
            details: line.detail ? wrap(line.detail, small, 590) : [],
            amount: line.amount
        }));
        const height = 726 + 100 * heading.length + rows.reduce((n, row) =>
            n + row.labels.length * 61 + row.details.length * 50 + 35, 0);
        if (height > 12000) throw new Error("Use the text version for very long menus.");
        canvas.width = 1080; canvas.height = height;
        c.fillStyle = backdrop; c.fillRect(0, 0, canvas.width, height);
        c.fillStyle = "#fffaf0"; c.fillRect(42, 62, 996, height - 124);
        for (let x = 54; x < 1038; x += 24) {
            for (const y of [62, height - 62]) {
                c.beginPath(); c.arc(x, y, 12.05, 0, 2 * Math.PI); c.fill();
            }
        }
        function type(text, x, y, font, align, width, color = ink) {
            c.fillStyle = color; c.font = font; c.textAlign = align; c.textBaseline = "middle";
            c.fillText(text, x, y, width);
        }
        function perforation(y) {
            c.strokeStyle = accent; c.lineWidth = 3; c.setLineDash([9, 10]);
            c.beginPath(); c.moveTo(104, y); c.lineTo(976, y); c.stroke();
            c.setLineDash([]);
            for (const x of [42, 1038]) {
                c.fillStyle = backdrop; c.beginPath(); c.arc(x, y, 24, 0, 2 * Math.PI); c.fill();
            }
        }
        drawMark(c, 540, 160, autumn);
        let y = 289;
        for (const text of heading) {
            type(text, 540, y, title, "center", 880); y += 100;
        }
        type("DEMO RECEIPT   /   #" + receipt.number, 540, y - 12, small, "center", 865, accent);
        perforation(y + 53);
        y += 129;
        for (const row of rows) {
            type(row.amount, 973, y, body, "right", 250);
            for (const label of row.labels) { type(label, 108, y, body, "left", 600); y += 61; }
            for (const detail of row.details) { type(detail, 108, y - 3, small, "left", 600, accent); y += 50; }
            y += 35;
        }
        perforation(y - 11);
        type("Total", 108, y + 69, total, "left", 345);
        type(money(receipt.total), 973, y + 69, total, "right", 516);
        type("Souvenir only. No order or payment.", 540, y + 149, small, "center", 880, accent);
        return new Promise((resolve, reject) => canvas.toBlob(
            blob => blob ? resolve(blob) : reject(new Error("PNG unavailable")), "image/png"));
    }


    function Receipt({ shop, autumn, receipt, edit, leave }) {
        const seal = useRef(null);
        const [ready, setReady] = useState(null);
        useEffect(() => {
            if (!ready) return;
            // Keep the manual copy usable until replaced or the user leaves.
            return () => { window.setTimeout(() => URL.revokeObjectURL(ready.url), 30000); };
        }, [ready]);
        const [message, setMessage] = useState("");
        const [saving, setSaving] = useState(false);
        const active = useRef(false);
        useEffect(() => {
            active.current = true;
            const c = seal.current.getContext("2d");
            if (c) drawMark(c, 78, 70, autumn);
            return () => { active.current = false; };
        }, [autumn]);
        async function download(type) {
            if (saving) return;
            setSaving(true);
            setMessage("");
            try {
                const file = type === "png" ? await receiptImage(shop, receipt, autumn)
                    : new Blob([receiptText(shop, receipt)], { type: "text/plain;charset=utf-8" });
                if (!active.current) return;
                const url = URL.createObjectURL(file);
                const image = type === "png";
                setReady({ url, image });
                // In the two-shop viewer, ask the enclosing page to own the
                // download. Standalone, file and cross-origin views can be local.
                const frame = window.frameElement;
                const host = frame?.hasAttribute("data-receipt-downloads") ? frame.ownerDocument : document;
                const a = host.createElement("a");
                a.download = (autumn ? "pumpkin-hollow" : "blueberry-cove") + "-demo-" + receipt.number + "." + type;
                a.href = url;
                a.hidden = true;
                host.body.appendChild(a);
                try { a.click(); } finally { a.remove(); }
                setMessage(image ? "PNG ready." : "Text ready.");
            } catch {
                setMessage(type === "png" ? "Couldn’t save the image. Try Save text." :
                    "Download unavailable. Select the receipt above to copy it.");
            } finally {
                if (active.current) setSaving(false);
            }
        }
        return el("section", { className: "counter-page keepsake", "aria-label": "Your souvenir" },
            el("h1", null, "Demo receipt"),
            el("article", { className: "keepsake-paper", "aria-label": shop + " receipt" },
                el("canvas", { ref: seal, width: 156, height: 140, "aria-hidden": true }),
                el("h2", null, shop),
                el("p", { className: "keepsake-id" }, "Preview #" + receipt.number),
                el("ul", null, receipt.lines.map((row, i) => el("li", { key: i },
                    el("div", null, el("strong", null, row.label), row.detail && el("span", null, row.detail)),
                    el("strong", null, row.amount)))),
                el("h3", { className: "keepsake-due" }, "Total ", el("strong", null, money(receipt.total))),
                el("p", { className: "keepsake-stamp" }, "Souvenir only. No order or payment.")),
            el("div", { className: "keepsake-options" },
                el("p", null, "Keep a picture of your visit or save the list as text."),
                el("div", { className: "keepsake-formats" },
                    button("Save receipt PNG", () => download("png"), { disabled: saving, className: "keepsake-save" }),
                    button("Save text", () => download("txt"), { disabled: saving, className: "keepsake-text" })),
                el("span", { role: "status" }, message),
                ready && el("details", { key: ready.url, className: "keepsake-manual" },
                    el("summary", null, ready.image ? "Save the image manually" : "Copy the receipt manually"),
                    ready.image ? el(React.Fragment, null,
                        el("p", null, "Press and hold or right-click the image to save it."),
                        el("img", { src: ready.url, alt: shop + " souvenir for " + money(receipt.total) })) :
                        el("textarea", { readOnly: true, rows: 7, "aria-label": "Receipt text",
                            value: receiptText(shop, receipt), onFocus: event => event.currentTarget.select() })),
                el("div", { className: "keepsake-nav" },
                    edit && button("Edit bag", edit, { className: "counter-link" }),
                    button("Return to the shop", leave, { className: "counter-link" }))));
    }


    function TreatDetails({ product, products, photo, selected, save, add, announce, countInBag, summary, description }) {
        const [size, changeSize] = useState(defaultSize(product));
        const [quantity, setQuantity] = useState(1);
        const [interactive, setInteractive] = useState(false);
        const subtotal = Math.round(size.price * quantity * 100) / 100;
        const atLimit = countInBag(size.id) + quantity > 99;
        const adjust = (label, delta, disabled) => button(delta < 0 ? "−" : "+", () => {
            announce("");
            setQuantity(value => Math.min(99, Math.max(1, value + delta)));
        }, { disabled, "aria-label": label + " " + product.name });
        return el("div", { className: "counter-home counter-detail" },
            el("section", { className: "counter-scene", "aria-label": product.name + " view" },
                interactive ? el(ProductScene, { id: product.id, name: product.name }) :
                    el("div", { className: "counter-art", role: "img", "aria-label": product.name }, photo(product)),
                button(interactive ? "Back to product" : "Rotate product", () => setInteractive(!interactive),
                    { className: "counter-rotate", "aria-pressed": interactive })),
            el("article", { className: "counter-product" },
                el("div", { className: "counter-total" },
                    link("/menu", "← All treats"),
                    button(selected ? "Saved" : "Save", save, {
                        "aria-label": "Save " + product.name, "aria-pressed": selected, className: "counter-link"
                    })),
                el("h1", null, product.name),
                el("p", { className: "counter-blurb" }, description),
                el("div", { className: "counter-picker", role: "group", "aria-label": "Size" },
                    product.variants.map(option => button(option.label + " · " + money(option.price),
                        () => { changeSize(option); announce(""); }, { key: option.id, "aria-pressed": option.id === size.id }))),
                el("div", { className: "counter-actions" },
                    el("div", { className: "counter-step" },
                        adjust("Decrease", -1, quantity === 1), el("span", { "aria-live": "polite" }, quantity), adjust("Increase", 1, quantity === 99)),
                    el("strong", { "aria-label": "Subtotal " + money(subtotal) }, money(subtotal))),
                button("Add to bag", () => {
                    add(product, size, quantity);
                    announce(`${quantity} × ${product.name} added to the demo bag.`);
                }, { className: "counter-add", disabled: atLimit }),
                atLimit && el("p", { role: "status" }, "Up to 99 per size. Adjust the quantity or check your bag."),
                el("div", { className: "counter-total" }, link("/bag", "View bag →", "counter-link"), el("span", null, summary)),
                el("nav", { className: "counter-more", "aria-label": "Other treats" },
                    products.filter(item => item.id !== product.id).map(item =>
                        el("a", { key: item.id, href: "#/menu/" + item.id }, photo(item), item.name)))));
    }

    return function StorefrontCounter({ theme, path, ambient, toggleAmbient }) {
        const { lines, favorites, addTreat, addGood, toggleFavorite, setQty, checkout, receipt, closeReceipt } = useShop(state => state);
        const [query] = useQuery();
        const catalog = theme.catalog;
        const items = catalog.treats;
        const autumn = theme.id === "pumpkin-hollow";
        const [position, setPosition] = useState(0);
        const [rotate, setRotate] = useState(false);
        const [notice, setNotice] = useState("");
        const main = useRef(null);
        const explore = useRef(null);
        useEffect(() => {
            const dismiss = event => {
                const menu = explore.current;
                if (!menu?.open) return;
                if (event.type === "keydown") {
                    if (event.key !== "Escape") return;
                    menu.open = false;
                    menu.querySelector("summary").focus();
                } else if (!menu.contains(event.target)) menu.open = false;
            };
            document.addEventListener("keydown", dismiss);
            document.addEventListener("pointerdown", dismiss);
            document.addEventListener("focusin", dismiss);
            return () => {
                document.removeEventListener("keydown", dismiss);
                document.removeEventListener("pointerdown", dismiss);
                document.removeEventListener("focusin", dismiss);
            };
        }, []);
        const store = window.SHOP_CONFIG;
        const photos = new Map(store.menu.map(item => [item.id, item]));
        const titles = new Map([
            ["Blueberry Latte", "Latte"], ["Pumpkin Spice Latte", "Latte"],
            ["Pumpkin Pie", "Pie"], ["Blueberry Pie", "Pie"], ["Apple Cider", "Cider"],
            ["Wild Blueberry Jam", "Jam"], ["Maple Butter", "Maple"]
        ]);
        const item = items[position] || items[0];
        const bag = lines.map(line => ({ ...getLine(line, catalog), key: line.key }));
        const count = bag.reduce((value, row) => value + row.qty, 0);
        const total = bag.reduce((value, row) => value + Math.round(row.amount * 100), 0) / 100;
        const summary = count ? `${count} ${count === 1 ? "item" : "items"} · ${money(total)}` : "Your demo bag is empty";
        const menu = path === "/menu";
        const isBag = path === "/bag";
        const product = items.find(candidate => path === "/menu/" + candidate.id);
        const title = isBag && receipt ? "Demo receipt" : product ? product.name : menu ? "Our menu" : isBag ? "Your bag" : theme.brand.name;

        useEffect(() => {
            document.title = title + " · Little Storefronts";
            window.scrollTo(0, 0);
            setNotice("");
            if (path !== "/") {
                const heading = main.current?.querySelector("h1");
                if (heading) {
                    heading.tabIndex = -1;
                    heading.focus({ preventScroll: true });
                }
            }
        }, [path, title]);
        // Keep one in-memory snapshot only. Starting a new bag retires it.
        const [previous, setPrevious] = useState(null);
        useEffect(() => {
            if (lines.length) setPrevious(null);
        }, [lines]);
        function clear() {
            setPrevious(lines);
            lines.forEach(row => setQty(row.key, 0));
            setNotice("Demo bag cleared. You can undo this.");
        }
        function restore() {
            if (!previous || lines.length) return;
            setPrevious(null);
            closeReceipt();
            for (const row of previous) {
                if (row.kind === "good") {
                    const good = catalog.goods.find(item => item.id === row.id);
                    if (good) {
                        addGood(good);
                        setQty(row.key, row.qty);
                    }
                } else {
                    const treat = items.find(item => item.id === row.id);
                    const size = treat?.variants.find(item => item.id === row.variantId);
                    if (size) addTreat(treat, size, row.qty);
                }
            }
            setNotice("Your demo bag is back.");
            requestAnimationFrame(() => main.current?.querySelector("h1")?.focus({ preventScroll: true }));
        }
        function add(product) {
            addTreat(product, defaultSize(product));
            setNotice(`${product.name} added to your demo bag.`);
        }
        function photo(product) {
            return el("img", { src: photos.get(product.id).image, alt: "", width: 256, height: 256 });
        }
        function renderItem(product, full) {
            const saved = favorites.includes(product.id);
            const detail = "/menu/" + product.id;
            return el("article", { key: product.id, className: "counter-item" },
                el("div", { className: "counter-feature" },
                    photo(product),
                    el("div", null, el("h2", null, link(detail, product.name)),
                        el("p", null, photos.get(product.id).description),
                        full && link(detail, "View details & options", "counter-link"))),
                el("div", { className: "counter-actions" },
                    el("strong", null, money(defaultSize(product).price)),
                    full && button(saved ? "Saved" : "Save", () => toggleFavorite(product.id), {
                        "aria-pressed": saved, "aria-label": "Save " + product.name, className: "counter-link"
                    }),
                    button("Add to bag", () => add(product), {
                        className: "counter-add", "aria-label": full ? "Add " + product.name + " to bag" : "Add to bag"
                    })));
        }
        function home() {
            return el("div", { className: "counter-home" },
                el("section", { className: "counter-scene counter-window", "aria-label": "Shop illustration" },
                    !rotate && el("img", { className: "counter-setting", src: "assets/photos/setting.webp",
                        width: 1080, height: 1080, alt: "", "aria-hidden": true }),
                    rotate ? el(Building, { ambient }) :
                        button(el("img", { src: "assets/photos/building.png", width: 800, height: 1000, alt: theme.brand.name + " storefront" }),
                            () => setPosition((position + 1) % items.length),
                            { className: "counter-building", "aria-label": "Show next menu item", title: "Show next menu item" }),
                    button(el("span", null,
                        el("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
                            strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
                            el("path", { d: rotate ? "M4 12h16 M11 5l-7 7 7 7" : "M9 9 5 5l4-3 M5 5h7c5 0 10 3 10 7s-5 7-10 7S2 16 2 12" })),
                        rotate ? "Back to specials" : "Rotate shop"), () => setRotate(!rotate), { className: "counter-rotate", "aria-pressed": rotate })),
                el("div", { className: "counter-product" },
                    el("h1", null, title),
                    el("div", { className: "counter-picker", role: "group", "aria-label": "Choose a treat" },
                        items.map((product, index) => button(titles.get(product.name) || product.name, () => setPosition(index), {
                            key: product.id, title: product.name, "aria-pressed": position === index
                        })),
                        link("/menu", "Full menu ↗")),
                    el("div", { "aria-live": "polite" }, renderItem(item, false)),
                    el("div", { className: "counter-total" }, link("/bag", summary),
                        !count && previous && !receipt ? button("Undo clear", restore, { className: "counter-link" }) :
                        button("Clear bag", clear, { disabled: !count }))));
        }
        function fullMenu() {
            const show = query.get("show");
            const filtered = items.filter(product => !show || show === "all" ||
                (show === "saved" ? favorites.includes(product.id) : product.category === show));
            const tabs = [{ id: "all", label: "All" }, ...catalog.categories, { id: "saved", label: "Saved" }];
            return el("div", { className: "counter-page" },
                el("h1", null, title),
                el("nav", { className: "counter-picker", "aria-label": "Menu categories" },
                    tabs.map(tab => el("a", { key: tab.id, href: "#/menu?show=" + encodeURIComponent(tab.id),
                        "aria-current": (show || "all") === tab.id ? "page" : undefined }, tab.label))),
                filtered.length ? el("div", { className: "counter-grid" }, filtered.map(product => renderItem(product, true)))
                    : el("p", null, "Nothing here yet. ", link("/menu", "See the full menu", "counter-link")));
        }
        function demoBag() {
            if (receipt) return el(Receipt, {
                key: receipt.number, shop: theme.brand.name, autumn, receipt,
                edit: previous ? restore : null,
                leave: () => {
                    setPrevious(null);
                    closeReceipt();
                    window.location.hash = "/";
                }
            });
            const heading = title;
            return el("div", { className: "counter-page counter-bag" },
                el("h1", null, heading),
                el("p", null, "Demo only. No payment is taken and nothing is sent to a shop."),
                count ? el("div", null,
                    bag.map(row => el("article", { className: "counter-line", key: row.key },
                        el("div", null, el("h2", null, row.name), el("p", null, [row.detail, money(row.each) + " each"].filter(Boolean).join(" · "))),
                        el("div", { className: "counter-step" },
                            button("−", () => {
                                if (count === 1) setPrevious(lines);
                                setQty(row.key, row.qty - 1);
                            }, { "aria-label": "Remove one " + row.name }),
                            el("span", null, row.qty),
                            button("+", () => setQty(row.key, row.qty + 1), { "aria-label": "Add one " + row.name })),
                        el("strong", null, money(row.amount)))),
                    el("div", { className: "counter-total" }, el("h2", null, summary), button("Clear bag", clear)),
                    el("div", { className: "counter-actions" }, link("/menu", "Add more", "counter-link"),
                        button("Preview demo receipt", () => { setPrevious(lines); checkout(new Date()); }, { className: "counter-add" }))) :
                    el("div", { className: "counter-empty" },
                        el("img", { src: "assets/photos/" + (autumn ? "pumpkin" : "cove") + "-box.png", width: 196, height: 196, alt: "" }),
                        el("h2", null, summary), previous && button("Restore bag", restore, { className: "counter-link" }),
                    link("/menu", "Browse the menu", "counter-add")));
        }
        return el("div", { className: "counter", "data-storefront": autumn ? "pumpkin" : "coastal" },
            el("header", { className: "counter-head" },
                el("nav", { "aria-label": "Primary" },
                    path === "/" ? link("/menu", "Menu") : link("/", "← Shop"),
                    !menu && path !== "/" && link("/menu", "Menu"),
                    el("details", { ref: explore, onClick: event => {
                        if (event.target.closest("a")) event.currentTarget.open = false;
                    } }, el("summary", null, "Explore"), el("div", { className: "counter-pop" },
                        link("/visit", "Original tour"), link("/shop", "Little things"),
                        link("/story", "Our story"), link("/gallery", "Gallery"), link("/menu?show=saved", "Saved"),
                        link("/template", "Template guide"),
                        el("p", null, store.hours),
                        button(ambient ? "Pause motion" : "Allow motion", toggleAmbient, { "aria-pressed": ambient }),
                        el(Appearance)))),
                menu ? link("/bag", "Bag · " + count + " · " + money(total), "counter-bag-link") :
                    el("span", null, "Demo · No payments")),
            el("main", { ref: main, tabIndex: -1, id: "main" }, menu ? fullMenu() : isBag ? demoBag() :
                product ? el(TreatDetails, {
                    product, products: items, key: product.id, photo, selected: favorites.includes(product.id),
                    save: () => toggleFavorite(product.id), add: addTreat, announce: setNotice,
                    countInBag: id => lines.find(line => line.id === product.id && line.variantId === id)?.qty || 0,
                    description: photos.get(product.id).description, summary
                }) : home()),
            el("div", { className: "counter-sr", role: "status" }, notice, " ", summary));
    };
};
