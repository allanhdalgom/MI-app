/* === Arranque: inicia cada módulo registrado, registra el modo sin conexión y lanza la primera sincronización. === */

CODEX_MODULES.forEach((m) => m.init && m.init());
updateCloudWidgetUI("idle");
syncNow(false);

// App instalable / sin conexión (solo funciona en https y localhost)
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Service worker no registrado:", err));
    });
}
