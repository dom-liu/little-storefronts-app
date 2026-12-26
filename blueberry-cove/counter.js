// Share the original catalogue, variants, favorites and in-memory cart with
// the existing detail pages. This file is included in each standalone ZIP.
window.createStorefrontCounter = function ({ React, useShop, getLine, defaultSize, Building, ProductScene, Appearance, useQuery }) {
    const { createElement: el, useState, useEffect, useRef } = React;
    const money = amount => "$" + amount.toFixed(2);
    const link = (href, label, className = "") => el("a", { href: "#" + href, className }, label);
    const button = (label, onClick, props = {}) => el("button", { type: "button", onClick, ...props }, label);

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
            const heading = title;
            return el("div", { className: "counter-page counter-bag" },
                el("h1", null, heading),
                el("p", null, "Demo only. No payment is taken and nothing is sent to a shop."),
                receipt ? el("div", null,
                    el("h2", null, "Preview #" + receipt.number),
                    receipt.lines.map((row, i) => el("p", { key: i }, row.label, row.detail && " · " + row.detail, " · ", row.amount)),
                    el("h2", null, "Total " + money(receipt.total)),
                    el("div", { className: "counter-actions" },
                        previous && button("Edit bag", restore, { className: "counter-link" }),
                        button("Return to the shop", () => {
                            setPrevious(null);
                            closeReceipt();
                            window.location.hash = "/";
                        }, { className: "counter-add" }))) :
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
