/* === Módulo Lecturas: registro de libros leídos por año, con orden manual, nota, portada, comentario y vista en grande. ===
   Cada libro es un registro "book:ID" que se sincroniza con Drive igual que el compendio. */

const READS_KEY = "worldCodex_reads";

let readsState = (() => {
    try {
        const d = JSON.parse(localStorage.getItem(READS_KEY) || "{}");
        return { books: Array.isArray(d.books) ? d.books : [], updatedAt: Number(d.updatedAt) || 0 };
    } catch (e) {
        return { books: [], updatedAt: 0 };
    }
})();

const $r = (id) => document.getElementById(id);
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const avg = (books) => {
    const rated = books.filter(b => b.rating !== "" && b.rating != null && !isNaN(b.rating));
    return rated.length ? (rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length) : null;
};
const fmt = (n) => (n === null ? "—" : (Math.round(n * 10) / 10).toString().replace(".", ","));

// Ordena los libros de un mismo año usando `order` (si existe) y como respaldo `createdAt` descendente
function sortBooksInYear(a, b) {
    const oa = typeof a.order === "number" ? a.order : null;
    const ob = typeof b.order === "number" ? b.order : null;
    if (oa !== null && ob !== null && oa !== ob) return oa - ob;
    if (oa !== null && ob === null) return -1;
    if (oa === null && ob !== null) return 1;
    return (b.createdAt || 0) - (a.createdAt || 0);
}

function getBooksForYearSorted(year) {
    return readsState.books
        .filter(b => Number(b.year) === Number(year))
        .sort(sortBooksInYear);
}

function moveBook(id, delta) {
    const target = readsState.books.find(b => b.id === id);
    if (!target) return;
    const group = getBooksForYearSorted(target.year);
    const idx = group.findIndex(b => b.id === id);
    const newIdx = idx + delta;
    if (idx < 0 || newIdx < 0 || newIdx >= group.length) return;

    // Intercambiar posición en el arreglo del año y reasignar índices `order` limpios
    const [moved] = group.splice(idx, 1);
    group.splice(newIdx, 0, moved);
    group.forEach((b, i) => { b.order = i; });

    saveData("Orden actualizado");
    renderReads();
}


function reorderBookByDrop(draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const dragged = readsState.books.find(b => b.id === draggedId);
    const target = readsState.books.find(b => b.id === targetId);
    if (!dragged || !target || Number(dragged.year) !== Number(target.year)) return;

    const group = getBooksForYearSorted(target.year);
    const fromIdx = group.findIndex(b => b.id === draggedId);
    const toIdx = group.findIndex(b => b.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = group.splice(fromIdx, 1);
    group.splice(toIdx, 0, moved);
    group.forEach((b, i) => { b.order = i; });
    saveData("Orden actualizado");
    renderReads();
}

function setupReadsDragAndDrop(listEl) {
    let draggedId = null;
    let draggedYear = null;

    listEl.addEventListener("dragstart", (e) => {
        const card = e.target.closest(".read-card");
        if (!card) return;
        draggedId = card.dataset.id;
        draggedYear = card.dataset.year;
        card.classList.add("is-dragging");
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", draggedId); } catch (err) {}
    });

    listEl.addEventListener("dragend", () => {
        draggedId = null;
        draggedYear = null;
        listEl.querySelectorAll(".read-card").forEach(c => c.classList.remove("is-dragging", "drag-over"));
    });

    listEl.addEventListener("dragover", (e) => {
        const card = e.target.closest(".read-card");
        if (!card || !draggedId || card.dataset.id === draggedId) return;
        if (card.dataset.year !== draggedYear) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        listEl.querySelectorAll(".read-card.drag-over").forEach(c => c.classList.remove("drag-over"));
        card.classList.add("drag-over");
    });

    listEl.addEventListener("dragleave", (e) => {
        const card = e.target.closest(".read-card");
        if (card) card.classList.remove("drag-over");
    });

    listEl.addEventListener("drop", (e) => {
        const card = e.target.closest(".read-card");
        if (!card || !draggedId) return;
        e.preventDefault();
        card.classList.remove("drag-over");
        reorderBookByDrop(draggedId, card.dataset.id);
    });
}

function bookCardHtml(b, idx, total) {
    const cover = safeUrl(b.cover);
    const rating = b.rating === "" || b.rating == null ? "" : `<div class="read-rating">★ ${fmt(Number(b.rating))} / 10</div>`;
    return `
    <article class="read-card" draggable="true" data-id="${b.id}" data-year="${b.year}" data-open="${b.id}" title="Arrastra para reordenar o haz clic para ver en grande">
        <div class="read-cover">${cover ? `<img src="${escapeHtml(cover)}" alt="Portada" loading="lazy" referrerpolicy="no-referrer">` : "📘"}</div>
        <div class="read-body">
            <h3>${escapeHtml(b.title)}</h3>
            ${b.author ? `<p class="read-author">${escapeHtml(b.author)}</p>` : ""}
            ${rating}
            ${b.note ? `<p class="read-note">${escapeHtml(b.note)}</p>` : ""}
            <div class="read-actions">
                <button type="button" data-move="${b.id}" data-dir="-1" title="Mover a la izquierda / arriba" ${idx === 0 ? "disabled" : ""}>←</button>
                <button type="button" data-move="${b.id}" data-dir="1" title="Mover a la derecha / abajo" ${idx === total - 1 ? "disabled" : ""}>→</button>
                <button type="button" data-edit="${b.id}">✎ Editar</button>
                <button type="button" data-del="${b.id}" title="Eliminar">🗑</button>
            </div>
        </div>
    </article>`;
}

function renderReads() {
    const list = $r("reads-list");
    if (!list) return;
    const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = norm($r("reads-search").value.trim());
    const sel = $r("reads-year");
    const years = [...new Set(readsState.books.map(b => b.year))].sort((a, b) => b - a);
    const previous = sel.value;
    sel.innerHTML = `<option value="ALL">Todos los años</option>` + years.map(y => `<option value="${y}">${y}</option>`).join("");
    sel.value = years.map(String).includes(previous) ? previous : "ALL";

    const shown = readsState.books
        .filter(b => (sel.value === "ALL" || String(b.year) === sel.value) && norm(`${b.title} ${b.author || ""}`).includes(q))
        .sort((a, b) => b.year - a.year || sortBooksInYear(a, b));

    $r("reads-summary").innerHTML = `
        <div class="reads-stat"><b>${readsState.books.length}</b><span>lecturas</span></div>
        <div class="reads-stat"><b>${years.length}</b><span>años</span></div>
        <div class="reads-stat"><b>${fmt(avg(readsState.books))}</b><span>nota media</span></div>`;

    // Recordar dónde estaba cada estantería antes de volver a pintar
    const scrolls = {};
    list.querySelectorAll(".reads-grid").forEach(r => { scrolls[r.dataset.shelf] = r.scrollLeft; });

    if (!shown.length) {
        list.innerHTML = `<p class="reads-empty">${readsState.books.length ? "Nada coincide con tu búsqueda." : "Aún no hay lecturas. Pulsa «+ Añadir lectura» para empezar."}</p>`;
        return;
    }

    const byYear = {};
    shown.forEach(b => (byYear[b.year] ||= []).push(b));
    list.innerHTML = Object.keys(byYear).sort((a, b) => b - a).map(y => {
        const g = byYear[y];
        return `<div class="reads-shelf"><div class="shelf-head"><h2 class="reads-year">${y}<small>${g.length} ${g.length === 1 ? "lectura" : "lecturas"} · nota media ${fmt(avg(g))}</small></h2>
                <div class="shelf-nav">
                    <button type="button" data-slide="-1" aria-label="Ver anteriores de ${y}">‹</button>
                    <button type="button" data-slide="1" aria-label="Ver siguientes de ${y}">›</button>
                </div></div>
                <div class="reads-grid" data-shelf="${y}">${g.map((b, i) => bookCardHtml(b, i, g.length)).join("")}</div></div>`;
    }).join("");

    list.querySelectorAll(".reads-shelf").forEach(shelf => {
        const row = shelf.querySelector(".reads-grid");
        const nav = shelf.querySelector(".shelf-nav");
        const [prev, next] = nav.children;
        const update = () => {
            const max = row.scrollWidth - row.clientWidth;
            nav.hidden = max <= 1;
            prev.disabled = row.scrollLeft <= 1;
            next.disabled = row.scrollLeft >= max - 1;
        };
        [prev, next].forEach(btn => btn.addEventListener("click", () => {
            row.scrollBy({ left: Number(btn.dataset.slide) * row.clientWidth * 0.85, behavior: "smooth" });
        }));
        row.scrollLeft = scrolls[row.dataset.shelf] || 0;
        row.addEventListener("scroll", update, { passive: true });
        new ResizeObserver(update).observe(row);
    });

    // Si una portada no carga, se muestra el ícono
    list.querySelectorAll(".read-cover img").forEach(img => {
        img.addEventListener("error", () => { img.parentElement.textContent = "📘"; });
    });
}

/* ---------- Modal de Vista en Grande ---------- */
function openReadDetail(id) {
    const b = readsState.books.find(x => x.id === id);
    if (!b) return;
    const modal = $r("reads-detail-modal");
    if (!modal) return;

    const cover = safeUrl(b.cover);
    const coverBox = $r("rd-cover");
    coverBox.innerHTML = cover
        ? `<img src="${escapeHtml(cover)}" alt="Portada de ${escapeHtml(b.title)}" referrerpolicy="no-referrer">`
        : `<span class="rd-cover-fallback">📘</span>`;
    const img = coverBox.querySelector("img");
    if (img) img.addEventListener("error", () => { coverBox.innerHTML = `<span class="rd-cover-fallback">📘</span>`; });

    $r("rd-year").textContent = b.year || "";
    $r("rd-title").textContent = b.title || "Sin título";
    $r("rd-author").textContent = b.author || "";
    $r("rd-author").style.display = b.author ? "block" : "none";

    const ratingEl = $r("rd-rating");
    if (b.rating !== "" && b.rating != null && !isNaN(b.rating)) {
        ratingEl.textContent = `★ ${fmt(Number(b.rating))} / 10`;
        ratingEl.style.display = "inline-block";
    } else {
        ratingEl.style.display = "none";
    }

    const noteEl = $r("rd-note");
    if (b.note) {
        noteEl.textContent = b.note;
        noteEl.classList.remove("is-empty");
    } else {
        noteEl.textContent = "Sin comentario añadido todavía.";
        noteEl.classList.add("is-empty");
    }

    $r("rd-edit-btn").onclick = () => {
        closeReadDetail();
        openReadForm(b.id);
    };

    const group = getBooksForYearSorted(b.year);
    const pos = group.findIndex(x => x.id === b.id);
    [["rd-prev", -1, pos === 0], ["rd-next", 1, pos === group.length - 1]].forEach(([btnId, dir, off]) => {
        $r(btnId).disabled = off;
        $r(btnId).onclick = () => { moveBook(b.id, dir); openReadDetail(b.id); };
    });
    $r("rd-del-btn").onclick = () => {
        if (!confirm("¿Eliminar esta lectura?")) return;
        readsState.books = readsState.books.filter(x => x.id !== b.id);
        saveData("Lectura eliminada");
        closeReadDetail();
        renderReads();
    };

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function closeReadDetail() {
    const modal = $r("reads-detail-modal");
    if (modal) {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    }
}

/* ---------- Formulario ---------- */
function openReadForm(id) {
    const b = id ? readsState.books.find(x => x.id === id) : null;
    const f = $r("reads-form");
    f.reset();
    f.elements.id.value = b ? b.id : "";
    f.elements.title.value = b ? b.title : "";
    f.elements.author.value = b ? b.author || "" : "";
    f.elements.year.value = b ? b.year : new Date().getFullYear();
    f.elements.rating.value = b && b.rating !== "" && b.rating != null ? b.rating : "";
    f.elements.cover.value = b ? b.cover || "" : "";
    f.elements.note.value = b ? b.note || "" : "";
    $r("reads-modal-title").textContent = b ? "Editar lectura" : "Añadir lectura";
    $r("reads-modal").classList.add("open");
    f.elements.title.focus();
}
const closeReadForm = () => $r("reads-modal").classList.remove("open");

function submitReadForm(ev) {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    let book = readsState.books.find(b => b.id === d.id);
    const isNew = !book;
    const targetYear = Number(d.year) || new Date().getFullYear();
    if (isNew) {
        book = {
            id: "book_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            createdAt: Date.now()
        };
        readsState.books.push(book);
    }
    if (isNew || book.year !== targetYear) {
        book.order = Math.min(0, ...getBooksForYearSorted(targetYear).map(b => Number(b.order) || 0)) - 1;
    }
    const rating = d.rating === "" ? "" : Math.min(10, Math.max(0, Number(String(d.rating).trim().replace(",", "."))));
    Object.assign(book, {
        title: d.title.trim() || "Sin título",
        author: d.author.trim(),
        year: targetYear,
        rating: isNaN(rating) ? "" : rating,
        cover: d.cover.trim(),
        note: d.note.trim()
    });
    saveData(isNew ? "Lectura añadida" : "Lectura actualizada");
    closeReadForm();
    renderReads();
}

function exportReads() {
    const a = Object.assign(document.createElement("a"), {
        href: URL.createObjectURL(new Blob([JSON.stringify(readsState, null, 2)], { type: "application/json" })),
        download: `lecturas-${new Date().toISOString().slice(0, 10)}.json`
    });
    a.click();
}

registerModule({
    name: "reads",

    init() {
        $r("reads-new-btn").addEventListener("click", () => openReadForm());
        $r("reads-new-main").addEventListener("click", () => openReadForm());
        $r("reads-export").addEventListener("click", exportReads);
        $r("reads-search").addEventListener("input", renderReads);
        $r("reads-year").addEventListener("change", renderReads);
        $r("reads-form").addEventListener("submit", submitReadForm);
        $r("reads-cancel").addEventListener("click", closeReadForm);
        $r("reads-close").addEventListener("click", closeReadForm);
        $r("reads-modal").addEventListener("click", (e) => { if (e.target.id === "reads-modal") closeReadForm(); });

        const detailModal = $r("reads-detail-modal");
        if (detailModal) {
            detailModal.addEventListener("click", (e) => { if (e.target.id === "reads-detail-modal") closeReadDetail(); });
        }
        const detailClose = $r("rd-close");
        if (detailClose) detailClose.addEventListener("click", closeReadDetail);

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                closeReadForm();
                closeReadDetail();
            }
        });

        $r("reads-list").addEventListener("click", (e) => {
            const moveBtn = e.target.closest("[data-move]");
            if (moveBtn) {
                e.stopPropagation();
                moveBook(moveBtn.dataset.move, Number(moveBtn.dataset.dir));
                return;
            }
            const edit = e.target.closest("[data-edit]");
            if (edit) {
                e.stopPropagation();
                openReadForm(edit.dataset.edit);
                return;
            }
            const del = e.target.closest("[data-del]");
            if (del) {
                e.stopPropagation();
                if (confirm("¿Eliminar esta lectura?")) {
                    readsState.books = readsState.books.filter(b => b.id !== del.dataset.del);
                    saveData("Lectura eliminada");
                    renderReads();
                }
                return;
            }
            const card = e.target.closest("[data-open]");
            if (card) {
                openReadDetail(card.dataset.open);
            }
        });
        setupReadsDragAndDrop($r("reads-list"));

        // La vista elegida se recuerda en este dispositivo
        const vistaBtns = document.querySelectorAll("[data-vista]");
        const setVista = (vista) => {
            document.body.classList.toggle("vista-estante", vista === "estante");
            vistaBtns.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.vista === vista)));
        };
        vistaBtns.forEach(btn => btn.addEventListener("click", () => {
            localStorage.setItem("folio_reads_vista", btn.dataset.vista);
            setVista(btn.dataset.vista);
        }));
        setVista(localStorage.getItem("folio_reads_vista") === "clasica" ? "clasica" : "estante");
        renderReads();
        const wanted = new URLSearchParams(location.search).get("book");
        if (wanted) openReadDetail(wanted);
    },

    sync: {
        syncId: "reads",
        owns: (key) => key.startsWith("book:"),
        storageKey: () => READS_KEY,
        getState: () => readsState,
        listRecords: () => readsState.books.map(b => ({ key: "book:" + b.id, data: b })),
        applyRecords(upserts, deletes) {
            const ids = new Set(deletes.map(k => k.slice(5)));
            readsState.books = readsState.books.filter(b => !ids.has(b.id));
            upserts.forEach(({ data }) => {
                const i = readsState.books.findIndex(b => b.id === data.id);
                if (i >= 0) readsState.books[i] = data; else readsState.books.push(data);
            });
        },
        refresh: renderReads
    }
});
