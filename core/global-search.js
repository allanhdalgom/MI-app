/* === Folio · Buscador Global (Ctrl+K / Cmd+K) === */
(function () {
    function getItems() {
        const results = [];

        // Compendio (canon) e Ideas Libres (free) — claves reales de core/utils.js
        const universes = [
            { id: "canon", label: "Compendio", key: "worldCodexData" },
            { id: "free", label: "Ideas Libres", key: "worldCodexData_free" }
        ];
        universes.forEach((u) => {
            try {
                const raw = localStorage.getItem(u.key);
                if (!raw) return;
                const data = JSON.parse(raw);
                const entries = Array.isArray(data.entries) ? data.entries : [];
                entries.forEach((e) => {
                    if (e.deleted) return;
                    const title = e.name || e.title || "Sin título";
                    const summaryText = (e.summary || e.history || e.content || "").replace(/<[^>]+>/g, "").slice(0, 90);
                    results.push({
                        title,
                        subtitle: `${u.label} · ${e.type || e.sectionId || "Ficha"}`,
                        snippet: summaryText,
                        badge: u.label,
                        href: u.id === "free"
                            ? `entry.html?id=${encodeURIComponent(e.id)}&universe=free`
                            : `entry.html?id=${encodeURIComponent(e.id)}`,
                        icon: "📜"
                    });
                });
            } catch (err) {}
        });

        // Lecturas
        try {
            const rawReads = localStorage.getItem("worldCodex_reads");
            if (rawReads) {
                const rdata = JSON.parse(rawReads);
                const books = Array.isArray(rdata.books) ? rdata.books : (Array.isArray(rdata) ? rdata : []);
                books.forEach((b) => {
                    if (b.deleted) return;
                    results.push({
                        title: b.title || "Libro sin título",
                        subtitle: `Lecturas · ${b.author || "Autor desconocido"}`,
                        snippet: b.note || b.notes ? String(b.note || b.notes).slice(0, 90) : (b.year ? `Año ${b.year}` : ""),
                        badge: "Lecturas",
                        href: `lecturas.html?book=${encodeURIComponent(b.id)}`,
                        icon: "📖"
                    });
                });
            }
        } catch (err) {}

        // Videojuegos
        try {
            const rawGames = localStorage.getItem("folio_games");
            if (rawGames) {
                const gdata = JSON.parse(rawGames);
                const games = Array.isArray(gdata.games) ? gdata.games : [];
                games.forEach((g) => {
                    if (g.deleted) return;
                    results.push({
                        title: g.title || "Juego sin título",
                        subtitle: `Videojuegos · ${g.platform || "PC"} · ${g.status || "Pendiente"}`,
                        snippet: g.notes ? String(g.notes).slice(0, 90) : "",
                        badge: "Juegos",
                        href: `juegos.html?game=${encodeURIComponent(g.id)}`,
                        icon: "🎮"
                    });
                });
            }
        } catch (err) {}

        // Películas y Series
        [["folio_movies", "Películas", "peliculas.html?movie=", "🎬"], ["folio_series", "Series", "series.html?serie=", "📺"]].forEach(([key, label, href, icon]) => {
            try {
                (JSON.parse(localStorage.getItem(key) || "{}").items || []).forEach((x) => {
                    results.push({ title: x.title, subtitle: `${label} · ${x.status}`, snippet: String(x.notes || "").slice(0, 90), badge: label, href: href + encodeURIComponent(x.id), icon });
                });
            } catch (err) {}
        });

        // Notas
        try {
            const data = JSON.parse(localStorage.getItem("worldCodex_notes_v1") || "{}");
            (data.notes || []).forEach((n) => {
                results.push({
                    title: n.title || "Nota sin título",
                    subtitle: "Notas",
                    snippet: String(n.content || "").replace(/<[^>]+>/g, " "),
                    badge: "Notas",
                    href: `notas.html?note=${encodeURIComponent(n.id)}`,
                    icon: "📝"
                });
            });
        } catch (err) {}

        return results;
    }

    function ensureStyles() {
        if (document.getElementById("folio-gsearch-style")) return;
        const st = document.createElement("style");
        st.id = "folio-gsearch-style";
        st.textContent = `
            .folio-gs-backdrop {
                position: fixed; inset: 0; z-index: 9999;
                background: rgba(10, 14, 18, 0.72);
                backdrop-filter: blur(8px);
                display: none; align-items: flex-start; justify-content: center;
                padding: 12vh 16px 24px;
            }
            .folio-gs-backdrop.open { display: flex; }
            .folio-gs-box {
                width: 100%; max-width: 600px;
                background: #161c22; color: #f4f6f8;
                border: 1px solid rgba(255,255,255,0.16);
                border-radius: 16px;
                box-shadow: 0 28px 70px rgba(0,0,0,0.65);
                overflow: hidden;
            }
            .folio-gs-input-wrap {
                display: flex; align-items: center; gap: 10px;
                padding: 14px 18px;
                border-bottom: 1px solid rgba(255,255,255,0.1);
            }
            .folio-gs-input {
                flex: 1; background: transparent; border: none; outline: none;
                color: #fff; font-size: 16px; font-family: inherit;
            }
            .folio-gs-kbd {
                font-size: 11px; padding: 3px 7px; border-radius: 6px;
                background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.7);
            }
            .folio-gs-list {
                max-height: 380px; overflow-y: auto; padding: 8px;
            }
            .folio-gs-item {
                display: flex; align-items: center; gap: 12px;
                padding: 10px 12px; border-radius: 10px;
                text-decoration: none; color: inherit;
                transition: background 0.15s ease;
            }
            .folio-gs-item:hover, .folio-gs-item:focus {
                background: rgba(255,255,255,0.09); outline: none;
            }
            .folio-gs-icon { font-size: 20px; width: 28px; text-align: center; }
            .folio-gs-meta { flex: 1; min-width: 0; }
            .folio-gs-title { font-weight: 700; font-size: 14px; color: #fff; }
            .folio-gs-sub { font-size: 12px; color: rgba(255,255,255,0.6); }
            .folio-gs-badge {
                font-size: 10px; font-weight: 700; text-transform: uppercase;
                padding: 3px 8px; border-radius: 999px;
                background: rgba(255,255,255,0.12); color: rgba(255,255,255,0.85);
            }
            .folio-gs-empty {
                padding: 28px; text-align: center; color: rgba(255,255,255,0.5); font-size: 14px;
            }
        `;
        document.head.appendChild(st);
    }

    function initGlobalSearch() {
        ensureStyles();
        if (document.getElementById("folio-gs-backdrop")) return;

        const backdrop = document.createElement("div");
        backdrop.id = "folio-gs-backdrop";
        backdrop.className = "folio-gs-backdrop";
        backdrop.innerHTML = `
            <div class="folio-gs-box" role="dialog" aria-label="Buscador global">
                <div class="folio-gs-input-wrap">
                    <span>🔍</span>
                    <input type="search" id="folio-gs-input" class="folio-gs-input" placeholder="Buscar en Compendio, Ideas Libres, Lecturas, Juegos, Pelis y Series...">
                    <span class="folio-gs-kbd">ESC</span>
                </div>
                <div id="folio-gs-list" class="folio-gs-list"></div>
            </div>
        `;
        document.body.appendChild(backdrop);

        const input = document.getElementById("folio-gs-input");
        const list = document.getElementById("folio-gs-list");

        function render(q) {
            const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
            const esc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
            const term = norm((q || "").trim());
            const all = getItems();
            const filtered = term
                ? all.filter((it) =>
                    norm(it.title).includes(term) ||
                    norm(it.subtitle).includes(term) ||
                    norm(it.snippet).includes(term)
                  )
                : all.slice(0, 12);

            if (!filtered.length) {
                list.innerHTML = `<div class="folio-gs-empty">No se encontraron resultados${term ? ` para "${esc(term)}"` : ""}.</div>`;
                return;
            }
            list.innerHTML = filtered.slice(0, 25).map((it) => `
                <a class="folio-gs-item" href="${it.href}">
                    <span class="folio-gs-icon">${it.icon}</span>
                    <div class="folio-gs-meta">
                        <div class="folio-gs-title">${esc(it.title)}</div>
                        <div class="folio-gs-sub">${esc(it.subtitle)}</div>
                    </div>
                    <span class="folio-gs-badge">${it.badge}</span>
                </a>
            `).join("");
        }

        function open() {
            backdrop.classList.add("open");
            input.value = "";
            render("");
            setTimeout(() => input.focus(), 40);
        }

        function close() {
            backdrop.classList.remove("open");
        }

        window.openFolioGlobalSearch = open;

        input.addEventListener("input", () => render(input.value));
        backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });

        window.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (backdrop.classList.contains("open")) close();
                else open();
            } else if (e.key === "Escape" && backdrop.classList.contains("open")) {
                close();
            }
        });
    }

    document.addEventListener("DOMContentLoaded", initGlobalSearch);
})();
