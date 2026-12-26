// Use classic scripts so each miniature works offline, including file://.
(() => {
    const models = Object.create(null);
    const pending = new Map();
    window.LITTLE_STOREFRONTS_MODELS = models;
    window.loadStorefrontModel = path => {
        if (!/^\.\/assets\/models\/[a-z0-9-]+\.glb$/.test(path)) {
            return Promise.reject(new Error("Unknown storefront model."));
        }
        if (models[path]) return Promise.resolve();
        if (pending.has(path)) return pending.get(path);
        const loading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = path.replace(/\.glb$/, ".js");
            const finish = () => {
                script.remove();
                if (models[path]) resolve();
                else reject(new Error("Model unavailable. Extract the entire ZIP and try again."));
            };
            script.onload = script.onerror = finish;
            document.head.appendChild(script);
        }).finally(() => pending.delete(path));
        pending.set(path, loading);
        return loading;
    };
})();
