/* === Folio · Grafo Interactivo (Drag de nodos, Zoom/Pan, colores por tipo + Sync Drive) === */
(function () {
    const SOURCES = [
        { id: "canon", key: "worldCodexData", syncId: "", label: "Compendio" },
        { id: "free", key: "worldCodexData_free", syncId: "free", label: "Ideas Libres" }
    ];

    const TYPE_COLORS = {
        PERSONAJE: "#4ea8de",
        CIUDAD: "#e09f3e",
        FACCION: "#52a375",
        PRIMIGENIO: "#2ec4b6",
        CULTURAS_DEL_MUNDO: "#b5838d",
        LORE: "#c85a32",
        RELATO: "#9d4edd",
        GENERAL: "#7b8794"
    };

    let nodes = [];
    let links = [];
    let view = { x: 0, y: 0, scale: 1 };
    let isPanning = false;
    let panStart = { x: 0, y: 0 };
    let draggedNode = null;
    let dragMoved = false;

    function setStatus(text, isError = false) {
        const el = document.getElementById("graph-sync-status");
        if (!el) return;
        el.textContent = text;
        el.style.color = isError ? "#ffa198" : "rgba(255,255,255,0.75)";
    }

    function getSyncUrl() {
        const url = (window.APPS_SCRIPT_SYNC_URL || "").trim();
        if (!url || url.includes("PEGA_AQUI")) return null;
        return url;
    }

    async function pullFromDrive(manual = false) {
        const url = getSyncUrl();
        if (!url) {
            if (manual) setStatus("Solo local (falta URL en apps-script-config.js)", true);
            return false;
        }
        setStatus("Sincronizando con Drive...");
        try {
            let updatedAny = false;
            for (const s of SOURCES) {
                const qs = new URLSearchParams({ action: "pull", since: "0" });
                if (s.syncId) qs.set("universe", s.syncId);
                const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}${qs.toString()}`);
                if (!res.ok) continue;
                const data = await res.json();
                const records = data.records || data.changes || [];
                if (!Array.isArray(records) || !records.length) continue;

                let local = { activeEntryId: null, entries: [], sections: [], updatedAt: 0 };
                try {
                    const raw = localStorage.getItem(s.key);
                    if (raw) local = JSON.parse(raw);
                } catch (e) {}
                if (!Array.isArray(local.entries)) local.entries = [];

                const map = new Map(local.entries.map((e) => [e.id, e]));
                records.forEach((r) => {
                    if (!r || !r.key || !r.key.startsWith("entry:")) return;
                    const id = r.key.slice(6);
                    if (r.deleted) {
                        map.delete(id);
                        updatedAny = true;
                    } else if (r.value && typeof r.value === "object") {
                        map.set(id, { ...r.value, id });
                        updatedAny = true;
                    }
                });

                if (updatedAny) {
                    local.entries = Array.from(map.values());
                    local.updatedAt = Date.now();
                    localStorage.setItem(s.key, JSON.stringify(local));
                }
            }
            setStatus("☁ Sincronizado con Drive · Arrastra nodos o haz scroll para zoom");
            return updatedAny;
        } catch (err) {
            console.warn("Error al sincronizar grafo con Drive:", err);
            setStatus("Sin conexión con Drive (mostrando copia local)", true);
            return false;
        }
    }

    function loadNodes(filter) {
        const out = [];
        SOURCES.filter((s) => filter === "ALL" || s.id === filter).forEach((s) => {
            try {
                const raw = localStorage.getItem(s.key);
                if (!raw) return;
                const data = JSON.parse(raw);
                (data.entries || []).forEach((e) => {
                    if (e.deleted) return;
                    const title = (e.name || e.title || "Sin título").trim();
                    const type = (e.type || "GENERAL").toUpperCase();
                    const text = [
                        e.summary || "",
                        e.history || "",
                        e.content || "",
                        e.origin || "",
                        e.faction || "",
                        e.role || ""
                    ].join(" ").toLowerCase();

                    out.push({
                        id: `${s.id}:${e.id}`,
                        rawId: e.id,
                        universe: s.id,
                        type,
                        title,
                        text,
                        color: TYPE_COLORS[type] || (s.id === "free" ? "#c25d6d" : "#52a375")
                    });
                });
            } catch (e) {}
        });
        return out;
    }

    function buildLinks(list) {
        const res = [];
        for (let i = 0; i < list.length; i++) {
            for (let j = 0; j < list.length; j++) {
                if (i === j) continue;
                const t = list[j].title.toLowerCase();
                if (t.length >= 3 && list[i].text.includes(t)) {
                    res.push({ from: i, to: j });
                }
            }
        }
        return res;
    }

    function svgPoint(svg, clientX, clientY) {
        const rect = svg.getBoundingClientRect();
        const sx = (clientX - rect.left) * (960 / rect.width);
        const sy = (clientY - rect.top) * (560 / rect.height);
        return {
            x: (sx - view.x) / view.scale,
            y: (sy - view.y) / view.scale
        };
    }

    function updateTransform(svg) {
        const g = svg.querySelector("#graph-viewport");
        if (g) g.setAttribute("transform", `translate(${view.x.toFixed(1)}, ${view.y.toFixed(1)}) scale(${view.scale.toFixed(3)})`);
    }

    function drawGraph(svg) {
        const cx = 480, cy = 280;
        if (!nodes.length) {
            svg.innerHTML = `<text x="${cx}" y="${cy}" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-size="16">Aún no hay fichas guardadas en este navegador. Pulsa "☁ Sincronizar Drive".</text>`;
            return;
        }

        const edgesSvg = links.map((l, idx) => {
            const a = nodes[l.from], b = nodes[l.to];
            return `<line class="graph-edge" data-idx="${idx}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="rgba(255,255,255,0.24)" stroke-width="1.6" />`;
        }).join("");

        const nodesSvg = nodes.map((n, idx) => {
            const safeTitle = n.title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            return `
            <g class="graph-node" data-idx="${idx}" transform="translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})" style="cursor:grab;">
                <circle r="17" fill="${n.color}" stroke="rgba(255,255,255,0.85)" stroke-width="2" />
                <text y="33" text-anchor="middle" fill="#f4f6f8" font-size="12.5" font-weight="600" style="pointer-events:none;user-select:none;">${safeTitle.slice(0, 24)}</text>
                <title>${safeTitle} (${n.type}) — Arrastra para mover o clic para abrir</title>
            </g>`;
        }).join("");

        svg.innerHTML = `<g id="graph-viewport" transform="translate(${view.x.toFixed(1)}, ${view.y.toFixed(1)}) scale(${view.scale.toFixed(3)})">${edgesSvg}${nodesSvg}</g>`;
    }

    function updateNodePosition(svg, idx) {
        const n = nodes[idx];
        const g = svg.querySelector(`.graph-node[data-idx="${idx}"]`);
        if (g) g.setAttribute("transform", `translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`);
        links.forEach((l, li) => {
            if (l.from === idx || l.to === idx) {
                const line = svg.querySelector(`.graph-edge[data-idx="${li}"]`);
                if (line) {
                    const a = nodes[l.from], b = nodes[l.to];
                    line.setAttribute("x1", a.x.toFixed(1));
                    line.setAttribute("y1", a.y.toFixed(1));
                    line.setAttribute("x2", b.x.toFixed(1));
                    line.setAttribute("y2", b.y.toFixed(1));
                }
            }
        });
    }

    function rebuild(filter) {
        const svg = document.getElementById("folio-graph-svg");
        if (!svg) return;
        nodes = loadNodes(filter);
        links = buildLinks(nodes);
        const cx = 480, cy = 280;
        const radius = Math.min(960, 560) * 0.34;
        nodes.forEach((n, idx) => {
            const angle = (idx / Math.max(nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
            const ringOffset = (idx % 2 === 0 ? 1 : 0.72);
            n.x = cx + Math.cos(angle) * radius * (nodes.length > 8 ? ringOffset : 1);
            n.y = cy + Math.sin(angle) * radius * (nodes.length > 8 ? ringOffset : 1);
        });
        view = { x: 0, y: 0, scale: 1 };
        drawGraph(svg);
    }

    function setupInteractions(svg) {
        svg.addEventListener("pointerdown", (e) => {
            const nodeEl = e.target.closest(".graph-node");
            dragMoved = false;
            if (nodeEl) {
                const idx = Number(nodeEl.dataset.idx);
                draggedNode = { idx, el: nodeEl };
                nodeEl.style.cursor = "grabbing";
                nodeEl.setPointerCapture?.(e.pointerId);
                e.stopPropagation();
            } else {
                isPanning = true;
                panStart = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
            }
        });

        svg.addEventListener("pointermove", (e) => {
            if (draggedNode) {
                const pt = svgPoint(svg, e.clientX, e.clientY);
                nodes[draggedNode.idx].x = pt.x;
                nodes[draggedNode.idx].y = pt.y;
                updateNodePosition(svg, draggedNode.idx);
                dragMoved = true;
            } else if (isPanning) {
                const rect = svg.getBoundingClientRect();
                const dx = (e.clientX - panStart.x) * (960 / rect.width);
                const dy = (e.clientY - panStart.y) * (560 / rect.height);
                view.x = panStart.vx + dx;
                view.y = panStart.vy + dy;
                updateTransform(svg);
            }
        });

        svg.addEventListener("pointerup", () => {
            if (draggedNode) {
                const idx = draggedNode.idx;
                draggedNode.el.style.cursor = "grab";
                draggedNode = null;
                if (!dragMoved) {
                    const n = nodes[idx];
                    const href = n.universe === "free"
                        ? `entry.html?id=${encodeURIComponent(n.rawId)}&universe=free`
                        : `entry.html?id=${encodeURIComponent(n.rawId)}`;
                    window.location.href = href;
                }
            }
            isPanning = false;
        });

        svg.addEventListener("wheel", (e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            const newScale = Math.min(3.5, Math.max(0.35, view.scale * factor));
            const rect = svg.getBoundingClientRect();
            const mx = (e.clientX - rect.left) * (960 / rect.width);
            const my = (e.clientY - rect.top) * (560 / rect.height);
            view.x = mx - (mx - view.x) * (newScale / view.scale);
            view.y = my - (my - view.y) * (newScale / view.scale);
            view.scale = newScale;
            updateTransform(svg);
        }, { passive: false });
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const svg = document.getElementById("folio-graph-svg");
        const filterEl = document.getElementById("graph-filter");
        const syncBtn = document.getElementById("graph-sync-btn");
        const resetBtn = document.getElementById("graph-reset-btn");
        const getFilter = () => (filterEl ? filterEl.value : "ALL");

        if (svg) setupInteractions(svg);
        rebuild(getFilter());

        filterEl?.addEventListener("change", () => rebuild(getFilter()));
        resetBtn?.addEventListener("click", () => { view = { x: 0, y: 0, scale: 1 }; if (svg) updateTransform(svg); });
        syncBtn?.addEventListener("click", async () => {
            await pullFromDrive(true);
            rebuild(getFilter());
        });

        const changed = await pullFromDrive(false);
        if (changed) rebuild(getFilter());
    });
})();
