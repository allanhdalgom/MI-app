/* === Folio · Módulo Videojuegos: sincronización con Drive, portadas, orden manual, drag & drop y vista en grande. ===
   Cada juego es un registro "game:ID" que se sincroniza con Drive igual que Lecturas y el Compendio. */

const GAMES_KEY = "folio_games";

let gamesState = (() => {
    try {
        const d = JSON.parse(localStorage.getItem(GAMES_KEY) || "{}");
        return { games: Array.isArray(d.games) ? d.games : [], updatedAt: Number(d.updatedAt) || 0 };
    } catch (e) {
        return { games: [], updatedAt: 0 };
    }
})();

const $g = (id) => document.getElementById(id);
const safeGameUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

function sortGames(a, b) {
    const oa = typeof a.order === "number" ? a.order : null;
    const ob = typeof b.order === "number" ? b.order : null;
    if (oa !== null && ob !== null && oa !== ob) return oa - ob;
    if (oa !== null && ob === null) return -1;
    if (oa === null && ob !== null) return 1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
}

function getActiveGamesSorted() {
    return gamesState.games.filter((g) => !g.deleted).sort(sortGames);
}

function moveGame(id, delta) {
    const list = getActiveGamesSorted();
    const idx = list.findIndex((g) => g.id === id);
    const newIdx = idx + delta;
    if (idx < 0 || newIdx < 0 || newIdx >= list.length) return;

    const [moved] = list.splice(idx, 1);
    list.splice(newIdx, 0, moved);
    list.forEach((g, i) => {
        g.order = i;
        g.updatedAt = Date.now();
    });
    saveData("Orden de juegos actualizado");
    renderGames();
}

function reorderGameByDrop(draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const list = getActiveGamesSorted();
    const fromIdx = list.findIndex((g) => g.id === draggedId);
    const toIdx = list.findIndex((g) => g.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    list.forEach((g, i) => {
        g.order = i;
        g.updatedAt = Date.now();
    });
    saveData("Orden de juegos actualizado");
    renderGames();
}

function renderGamesStats() {
    const stats = $g("games-stats");
    if (!stats) return;
    const active = gamesState.games.filter((g) => !g.deleted);
    const count = (s) => active.filter((g) => g.status === s).length;
    const rated = active.filter((g) => g.rating !== "" && g.rating != null && !isNaN(g.rating));
    const avg = rated.length ? (rated.reduce((a, b) => a + Number(b.rating), 0) / rated.length).toFixed(1) : "—";
    stats.innerHTML = `
        <div class="games-stat-card"><span class="games-stat-num">${active.length}</span><span class="games-stat-label">Total</span></div>
        <div class="games-stat-card"><span class="games-stat-num">${count("Jugando")}</span><span class="games-stat-label">Jugando</span></div>
        <div class="games-stat-card"><span class="games-stat-num">${count("Completado")}</span><span class="games-stat-label">Completados</span></div>
        <div class="games-stat-card"><span class="games-stat-num">${avg}</span><span class="games-stat-label">Promedio</span></div>
    `;
}

function updateGamesYearFilter() {
    const sel = $g("games-year-filter");
    if (!sel) return;
    const prev = sel.value || "ALL";
    const active = gamesState.games.filter((g) => !g.deleted);
    const years = Array.from(new Set(active.map((g) => String(g.year || "Sin año")))).sort((a, b) => {
        if (a === "Sin año") return 1;
        if (b === "Sin año") return -1;
        return Number(b) - Number(a);
    });
    sel.innerHTML = `<option value="ALL">Todos los años</option>` + years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
    if (years.includes(prev) || prev === "ALL") sel.value = prev;
}

function updateGamesShowcase(game) {
    const box = $g("games-showcase");
    if (!box) return;
    if (!game) {
        box.style.display = "none";
        return;
    }
    box.style.display = "flex";
    const cover = safeGameUrl(game.cover);
    box.style.backgroundImage = cover
        ? `url('${cover}')`
        : "linear-gradient(135deg, #1b2838 0%, #0f172a 55%, #1e1b4b 100%)";
    const ratingTxt = game.rating !== "" && game.rating != null ? `★ ${escapeHtml(game.rating)} / 10` : "";
    box.innerHTML = `
        <span class="game-status-badge" data-status="${escapeHtml(game.status)}" style="align-self:flex-start;margin-bottom:8px;">${escapeHtml(game.status)}</span>
        <h2 class="ps-showcase-title">${escapeHtml(game.title)}</h2>
        <div class="ps-showcase-meta">
            <span>📅 ${escapeHtml(game.year || "Sin año")}</span>
            <span>🎮 ${escapeHtml(game.platform || "Sin plataforma")}</span>
            ${ratingTxt ? `<span>${ratingTxt}</span>` : ""}
        </div>
    `;
}

function renderGamesGrid() {
    const grid = $g("games-grid");
    if (!grid) return;
    updateGamesYearFilter();
    const q = ($g("games-search")?.value || "").trim().toLowerCase();
    const st = $g("games-status-filter")?.value || "ALL";
    const yrFilter = $g("games-year-filter")?.value || "ALL";
    const list = getActiveGamesSorted()
        .filter((g) => st === "ALL" || g.status === st)
        .filter((g) => yrFilter === "ALL" || String(g.year || "Sin año") === yrFilter)
        .filter((g) => !q || (g.title || "").toLowerCase().includes(q) || (g.platform || "").toLowerCase().includes(q) || String(g.year || "").includes(q));

    if (!list.length) {
        updateGamesShowcase(null);
        grid.innerHTML = `<div class="games-empty">Aún no hay videojuegos en esta vista. Pulsa <strong>+ Añadir juego</strong> para comenzar.</div>`;
        return;
    }

    updateGamesShowcase(list[0]);

    // Agrupar por año (descendente)
    const groups = new Map();
    list.forEach((g) => {
        const y = g.year ? String(g.year) : "Sin año";
        if (!groups.has(y)) groups.set(y, []);
        groups.get(y).push(g);
    });
    const sortedYears = Array.from(groups.keys()).sort((a, b) => {
        if (a === "Sin año") return 1;
        if (b === "Sin año") return -1;
        return Number(b) - Number(a);
    });

    grid.innerHTML = sortedYears.map((yr) => {
        const items = groups.get(yr);
        const cards = items.map((g, idx) => {
            const cover = safeGameUrl(g.cover);
            return `
            <article class="game-card ps-tile${g.id === list[0].id ? " is-active" : ""}" draggable="true" data-id="${escapeHtml(g.id)}" data-open="${escapeHtml(g.id)}" title="Arrastra para reordenar o haz clic para ver en grande">
                <div class="game-cover-wrap">
                    ${cover ? `<img src="${escapeHtml(cover)}" alt="Portada de ${escapeHtml(g.title)}" loading="lazy" referrerpolicy="no-referrer">` : `<span class="game-cover-fallback">🎮</span>`}
                </div>
                <div class="game-card-body">
                    <div class="game-card-top">
                        <span class="game-status-badge" data-status="${escapeHtml(g.status)}">${escapeHtml(g.status)}</span>
                        ${g.rating !== "" && g.rating != null ? `<span class="game-rating">★ ${escapeHtml(g.rating)}</span>` : ""}
                    </div>
                    <h3 class="game-title">${escapeHtml(g.title)}</h3>
                    <div class="game-platform">${escapeHtml(g.platform || "Sin plataforma")}</div>
                    <div class="game-actions">
                        <button type="button" data-move="${escapeHtml(g.id)}" data-dir="-1" title="Mover izquierda" ${idx === 0 ? "disabled" : ""}>←</button>
                        <button type="button" data-move="${escapeHtml(g.id)}" data-dir="1" title="Mover derecha" ${idx === items.length - 1 ? "disabled" : ""}>→</button>
                        <button type="button" data-edit="${escapeHtml(g.id)}">✎</button>
                    </div>
                </div>
            </article>`;
        }).join("");
        return `
        <div class="games-year-section">
            <h3 class="games-year-heading">${escapeHtml(yr)} · ${items.length}</h3>
            <div class="games-year-grid">${cards}</div>
        </div>`;
    }).join("");

    grid.querySelectorAll(".game-cover-wrap img").forEach((img) => {
        img.addEventListener("error", () => {
            img.parentElement.innerHTML = `<span class="game-cover-fallback">🎮</span>`;
        });
    });

    grid.querySelectorAll(".game-card.ps-tile").forEach((card) => {
        card.addEventListener("mouseenter", () => {
            const found = list.find((x) => x.id === card.dataset.id);
            if (found) {
                grid.querySelectorAll(".game-card.ps-tile.is-active").forEach((c) => c.classList.remove("is-active"));
                card.classList.add("is-active");
                updateGamesShowcase(found);
            }
        });
    });
}

function renderGames() {
    renderGamesStats();
    renderGamesGrid();
}

/* ---------- Modal Vista en Grande ---------- */
function openGameDetail(id) {
    const g = gamesState.games.find((x) => x.id === id);
    const detailModal = $g("game-detail-modal");
    if (!g || !detailModal) return;

    const cover = safeGameUrl(g.cover);
    const coverBox = $g("gd-cover");
    if (coverBox) {
        coverBox.innerHTML = cover
            ? `<img src="${escapeHtml(cover)}" alt="Portada de ${escapeHtml(g.title)}" referrerpolicy="no-referrer">`
            : `<span class="gd-cover-fallback">🎮</span>`;
        const img = coverBox.querySelector("img");
        if (img) img.addEventListener("error", () => { coverBox.innerHTML = `<span class="gd-cover-fallback">🎮</span>`; });
    }

    const statusEl = $g("gd-status");
    statusEl.textContent = g.status || "Pendiente";
    statusEl.setAttribute("data-status", g.status || "Pendiente");

    $g("gd-title").textContent = g.title || "Sin título";
    $g("gd-platform").textContent = g.platform || "Sin plataforma";

    const ratingEl = $g("gd-rating");
    if (g.rating !== "" && g.rating != null && !isNaN(g.rating)) {
        ratingEl.textContent = `★ ${g.rating} / 10`;
        ratingEl.style.display = "inline-block";
    } else {
        ratingEl.style.display = "none";
    }

    const notesEl = $g("gd-notes");
    if (g.notes) {
        notesEl.textContent = g.notes;
        notesEl.classList.remove("is-empty");
    } else {
        notesEl.textContent = "Sin notas añadidas todavía.";
        notesEl.classList.add("is-empty");
    }

    $g("gd-edit-btn").onclick = () => {
        closeGameDetail();
        openGameModal(g.id);
    };

    detailModal.classList.add("open");
    detailModal.setAttribute("aria-hidden", "false");
}

function closeGameDetail() {
    const detailModal = $g("game-detail-modal");
    if (detailModal) {
        detailModal.classList.remove("open");
        detailModal.setAttribute("aria-hidden", "true");
    }
}

/* ---------- Modal Añadir / Editar ---------- */
function openGameModal(id) {
    const existing = id ? gamesState.games.find((g) => g.id === id) : null;
    $g("game-modal-title").textContent = existing ? "Editar videojuego" : "Añadir videojuego";
    $g("game-id-input").value = existing ? existing.id : "";
    $g("game-title-input").value = existing ? existing.title : "";
    $g("game-platform-input").value = existing ? (existing.platform || "") : "";
    if ($g("game-year-input")) $g("game-year-input").value = existing && existing.year ? existing.year : "";
    $g("game-status-input").value = existing ? existing.status : "Jugando";
    $g("game-rating-input").value = existing && existing.rating != null ? existing.rating : "";
    $g("game-cover-input").value = existing ? (existing.cover || "") : "";
    $g("game-notes-input").value = existing ? (existing.notes || "") : "";
    $g("delete-game-btn").style.display = existing ? "inline-flex" : "none";
    $g("game-modal").classList.add("open");
}

function closeGameModal() {
    $g("game-modal")?.classList.remove("open");
}

function submitGameForm(e) {
    e.preventDefault();
    const existingId = $g("game-id-input").value;
    const isNew = !existingId;
    const id = existingId || ("g_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6));
    const prev = existingId ? gamesState.games.find((g) => g.id === existingId) : null;
    const entry = {
        id,
        title: $g("game-title-input").value.trim(),
        platform: $g("game-platform-input").value.trim(),
        year: ($g("game-year-input")?.value || "").trim(),
        status: $g("game-status-input").value,
        rating: $g("game-rating-input").value.trim().replace(",", "."),
        cover: $g("game-cover-input").value.trim(),
        notes: $g("game-notes-input").value.trim(),
        order: prev && typeof prev.order === "number" ? prev.order : getActiveGamesSorted().length,
        updatedAt: Date.now()
    };
    const idx = gamesState.games.findIndex((g) => g.id === id);
    if (idx >= 0) gamesState.games[idx] = entry;
    else gamesState.games.push(entry);

    saveData(isNew ? "Videojuego añadido" : "Videojuego actualizado");
    renderGames();
    closeGameModal();
}

function deleteCurrentGame() {
    const id = $g("game-id-input").value;
    if (!id) return;
    if (!confirm("¿Eliminar este videojuego?")) return;
    gamesState.games = gamesState.games.filter((g) => g.id !== id);
    saveData("Videojuego eliminado");
    renderGames();
    closeGameModal();
}

/* ---------- Drag & Drop en Videojuegos ---------- */
function setupGamesDragAndDrop(grid) {
    let draggedId = null;

    grid.addEventListener("dragstart", (e) => {
        const card = e.target.closest(".game-card");
        if (!card) return;
        draggedId = card.dataset.id;
        card.classList.add("is-dragging");
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", draggedId); } catch (err) {}
    });

    grid.addEventListener("dragend", () => {
        draggedId = null;
        grid.querySelectorAll(".game-card").forEach((c) => c.classList.remove("is-dragging", "drag-over"));
    });

    grid.addEventListener("dragover", (e) => {
        const card = e.target.closest(".game-card");
        if (!card || !draggedId || card.dataset.id === draggedId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        grid.querySelectorAll(".game-card.drag-over").forEach((c) => c.classList.remove("drag-over"));
        card.classList.add("drag-over");
    });

    grid.addEventListener("dragleave", (e) => {
        const card = e.target.closest(".game-card");
        if (card) card.classList.remove("drag-over");
    });

    grid.addEventListener("drop", (e) => {
        const card = e.target.closest(".game-card");
        if (!card || !draggedId) return;
        e.preventDefault();
        const targetId = card.dataset.id;
        card.classList.remove("drag-over");
        reorderGameByDrop(draggedId, targetId);
    });
}

registerModule({
    name: "games",

    init() {
        const grid = $g("games-grid");
        $g("games-new-btn")?.addEventListener("click", () => openGameModal(null));
        $g("close-game-modal")?.addEventListener("click", closeGameModal);
        $g("game-modal")?.addEventListener("click", (e) => { if (e.target.id === "game-modal") closeGameModal(); });
        $g("gd-close")?.addEventListener("click", closeGameDetail);
        $g("game-detail-modal")?.addEventListener("click", (e) => { if (e.target.id === "game-detail-modal") closeGameDetail(); });
        $g("games-search")?.addEventListener("input", renderGamesGrid);
        $g("games-status-filter")?.addEventListener("change", renderGamesGrid);
        $g("games-year-filter")?.addEventListener("change", renderGamesGrid);
        $g("game-form")?.addEventListener("submit", submitGameForm);
        $g("delete-game-btn")?.addEventListener("click", deleteCurrentGame);

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                closeGameModal();
                closeGameDetail();
            }
        });

        grid?.addEventListener("click", (e) => {
            const moveBtn = e.target.closest("[data-move]");
            if (moveBtn) {
                e.stopPropagation();
                moveGame(moveBtn.dataset.move, Number(moveBtn.dataset.dir));
                return;
            }
            const editBtn = e.target.closest("[data-edit]");
            if (editBtn) {
                e.stopPropagation();
                openGameModal(editBtn.dataset.edit);
                return;
            }
            const card = e.target.closest("[data-open]");
            if (card) openGameDetail(card.dataset.open);
        });

        if (grid) setupGamesDragAndDrop(grid);
        const wanted = new URLSearchParams(location.search).get("game");
        if (wanted) setTimeout(() => openGameDetail(wanted), 0);
        renderGames();
    },

    sync: {
        syncId: "games",
        owns: (key) => key.startsWith("game:"),
        storageKey: () => GAMES_KEY,
        getState: () => gamesState,
        listRecords: () => gamesState.games.map((g) => ({ key: "game:" + g.id, data: g })),
        applyRecords(upserts, deletes) {
            const ids = new Set(deletes.map((k) => k.slice(5)));
            gamesState.games = gamesState.games.filter((g) => !ids.has(g.id));
            upserts.forEach(({ data }) => {
                const i = gamesState.games.findIndex((g) => g.id === data.id);
                if (i >= 0) gamesState.games[i] = data;
                else gamesState.games.push(data);
            });
        },
        refresh: renderGames
    }
});
