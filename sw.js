/* Folio · service worker */
const VERSION = "32";
const CACHE = "folio-v" + VERSION;

const APP_SHELL = [
    "./", "index.html", "section.html", "entry.html", "admin.html", "notas.html", "lecturas.html", "modules/graph/graph.js", "modules/media/media.css", "modules/media/media.js", "peliculas.html", "series.html", "core/global-search.js", "grafo.html", "juegos.html",
    "style.css", "apps-script-config.js", "boot.js", "manifest.webmanifest",
    "core/registry.js", "core/utils.js", "core/sync.js", "core/theme.js",
    "core/modules-menu.js", "core/coverflow.css", "core/coverflow.js",
    "modules/compendium/data.js", "modules/compendium/wiki.js", "modules/compendium/graphics.js",
    "modules/compendium/portal.js", "modules/compendium/section.js", "modules/compendium/entry.js",
    "modules/compendium/admin.js", "modules/compendium/index.js", "modules/compendium/links.js", "core/extras.js", "modules/compendium/export.js",
    "modules/reads/reads.js","modules/notes/notes.js", "modules/reads/reads.css","modules/notes/notes.css",
    "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => null))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => (k.startsWith("world-codex-") || k.startsWith("folio-")) && k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== "GET" || url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(async () => {
                const cached = await caches.match(req, { ignoreSearch: true });
                if (cached) return cached;
                if (req.mode === "navigate") {
                    const home = await caches.match("index.html", { ignoreSearch: true });
                    if (home) return home;
                }
                return new Response("Sin conexión y sin copia guardada.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
            })
    );
});
