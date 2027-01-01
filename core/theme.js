/* =========================================
   WORLD CODEX — GESTOR DE TEMA Y UNIVERSO
========================================= */

(function () {
    // 1. GESTIÓN DE MODO CLARO / OSCURO
    const THEME_KEY = "worldCodex_theme";
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);

    // 2. GESTIÓN DE UNIVERSO ACTIVO ('canon' = Tu Libro | 'free' = Historias Independientes)
    const UNIVERSE_KEY = "worldCodex_active_universe";
    const urlParams = new URLSearchParams(window.location.search);
    const urlUniverse = urlParams.get("universe");

    if (urlUniverse === "free" || urlUniverse === "canon") {
        localStorage.setItem(UNIVERSE_KEY, urlUniverse);
    }

    const activeUniverse = localStorage.getItem(UNIVERSE_KEY) || "canon";
    const isModulePage = /(notas|lecturas|juegos|peliculas|series|grafo)(\.html)?$/.test(window.location.pathname);
    document.documentElement.setAttribute("data-universe", isModulePage ? "canon" : activeUniverse);

    window.WORLD_CODEX_CONTEXT = {
        universe: activeUniverse,
        isFreeMode: activeUniverse === "free",
        storageKey: activeUniverse === "free" ? "worldCodex_free_entries" : "worldCodex_entries"
    };

    document.addEventListener("DOMContentLoaded", () => {
        injectThemeToggle();
        applyUniverseUIAdjustments(activeUniverse);
        propagateUniverseLinks(activeUniverse);
    });

    function syncTheme() {
        const theme = localStorage.getItem(THEME_KEY) || "light";
        document.documentElement.setAttribute("data-theme", theme);
        const btn = document.getElementById("theme-toggle-btn");
        if (btn) updateToggleLabel(btn, theme);
    }
    window.addEventListener("pageshow", syncTheme);
    window.addEventListener("storage", syncTheme);

    function injectThemeToggle() {
        const navLinks = document.querySelector(".navbar .nav-links, .massively-nav-right");
        if (!navLinks || document.getElementById("theme-toggle-btn")) return;

        const btn = document.createElement("button");
        btn.id = "theme-toggle-btn";
        btn.type = "button";
        btn.className = "theme-toggle-btn";
        btn.setAttribute("aria-label", "Cambiar modo claro u oscuro");
        updateToggleLabel(btn, document.documentElement.getAttribute("data-theme"));

        btn.addEventListener("click", () => {
            const current = document.documentElement.getAttribute("data-theme");
            const next = current === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", next);
            localStorage.setItem(THEME_KEY, next);
            updateToggleLabel(btn, next);
        });

        navLinks.prepend(btn);
    }

    function updateToggleLabel(btn, theme) {
        if (theme === "dark") {
            btn.innerHTML = '☀ <span class="theme-btn-text">Claro</span>';
            btn.title = "Cambiar a modo claro";
        } else {
            btn.innerHTML = '☾ <span class="theme-btn-text">Oscuro</span>';
            btn.title = "Cambiar a modo oscuro";
        }
    }

    function applyUniverseUIAdjustments(universe) {
        const brandText = document.querySelector(".brand span:last-child");
        const brandIcon = document.querySelector(".brand-icon");
        const statusBadge = document.querySelector(".career-status");

        if (universe === "free") {
            if (brandText) brandText.textContent = "ARCHIVO LIBRE";
            if (brandIcon) brandIcon.textContent = "❖";
            if (statusBadge) {
                statusBadge.innerHTML = '<span class="status-dot"></span> Cuaderno Independiente';
            }

            const demoBtns = document.querySelectorAll("#portal-demo-btn, #admin-load-demo-btn, #tab-load-demo-btn");
            demoBtns.forEach(b => (b.style.display = "none"));
        }
    }

    function propagateUniverseLinks(universe) {
        if (universe !== "free") return;
        document.querySelectorAll("a[href]").forEach(link => {
            const href = link.getAttribute("href");
            if (!href || href.startsWith("#") || href.startsWith("http") || href.includes("switch=portal")) return;
            if (href.endsWith(".html") || href.includes(".html?")) {
                const separator = href.includes("?") ? "&" : "?";
                if (!href.includes("universe=")) {
                    link.setAttribute("href", `${href}${separator}universe=free`);
                }
            }
        });
    }
})();