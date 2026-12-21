/*=== Utilidades comunes: universo activo, URLs, avisos, escape de HTML y compresión de imágenes. ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

function isFreeUniverseActive() {
    const u = (window.WORLD_CODEX_CONTEXT && window.WORLD_CODEX_CONTEXT.universe) ||
              localStorage.getItem("worldCodex_active_universe") ||
              "canon";
    return u === "free";
}

function getStorageBucketKey() {
    return isFreeUniverseActive() ? "worldCodexData_free" : "worldCodexData";
}

function buildPageUrl(basePage, paramsObj = {}) {
    const search = new URLSearchParams(paramsObj);
    if (isFreeUniverseActive()) {
        search.set("universe", "free");
    }
    const qs = search.toString();
    return qs ? `${basePage}?${qs}` : basePage;
}

let toastTimeoutId = null;

function showMessage(message, isError = false) {
    const el = document.getElementById("save-message");
    if (!el) return;
    if (toastTimeoutId) clearTimeout(toastTimeoutId);
    el.textContent = message;
    el.classList.toggle("toast-error", isError);
    el.classList.add("show");
    toastTimeoutId = setTimeout(() => el.classList.remove("show"), 3500);
}

function escapeHtml(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// =========================================
// GRÁFICOS SVG Y COMPRESIÓN
// =========================================

function compressImageFile(file, maxWidth = 850, quality = 0.74) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement("canvas");
                let width = img.width;
                let height = img.height;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", quality));
            };
            img.onerror = reject;
            img.src = event.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
