/* =========================================
   FOLIO — MÓDULO DE NOTAS Y ESCRITORIO
   Sincronizado por registros con Google Drive
========================================= */

(function () {
    const STORAGE_KEY = "worldCodex_notes_v1";
    const SECTIONS = {
        diario: "Diario y pensamientos",
        lecturas: "Lecturas y literatura",
        ideas: "Ideas y creatividad",
        estudios: "Estudios",
        colecciones: "Colecciones personales"
    };

    const TEMPLATES = {
        diario: {
            section: "diario",
            title: "Entrada — " + new Date().toLocaleDateString("es-CR"),
            content: "<p><strong>Cómo me siento hoy:</strong> </p><p><strong>Qué pasó:</strong> </p><p><strong>Una idea o reflexión para recordar:</strong> </p>",
            tags: ["diario"]
        },
        resena: {
            section: "lecturas",
            title: "Reseña: ",
            content: "<p><strong>Autor:</strong> </p><p><strong>Calificación:</strong> /10</p><blockquote>Cita favorita aquí…</blockquote><p><strong>Impresiones:</strong> </p>",
            tags: ["lectura", "resena"]
        },
        idea: {
            section: "ideas",
            title: "Idea: ",
            content: "<p><strong>Concepto central:</strong> </p><p><strong>Conexión con Sol Verde / proyecto:</strong> </p><p><strong>Detalles o nombres:</strong> </p>",
            tags: ["idea", "creatividad"]
        },
        apunte: {
            section: "estudios",
            title: "Apunte: ",
            content: "<p><strong>Curso:</strong> </p><p><strong>Tema:</strong> </p><ul><li>Concepto clave 1</li><li>Fórmula / definición</li></ul><p><strong>Dudas para repasar:</strong> </p>",
            tags: ["estudios", "ucr"]
        }
    };

    let state = { notes: [], inspo: [], updatedAt: 0 };
    let currentView = "home";
    let searchQuery = "";
    let editingNoteId = null;
    let calMonth = new Date().getMonth();
    let calYear = new Date().getFullYear();
    let selectedCalDate = null;

    function loadState() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            if (raw && Array.isArray(raw.notes)) {
                state = {
                    notes: raw.notes,
                    inspo: Array.isArray(raw.inspo) ? raw.inspo : [],
                    updatedAt: raw.updatedAt || 0
                };
            }
        } catch (e) {}
    }

    function esc(str) {
        return String(str || "")
            .replace(/&/g, "&amp;").replace(/</g, "&lt;")
            .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function stripHtml(html) {
        const div = document.createElement("div");
        div.innerHTML = html || "";
        return (div.textContent || div.innerText || "").trim();
    }

    function uid(prefix) {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function formatDate(ts) {
        if (!ts) return "";
        return new Date(ts).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
    }

    function isoDay(ts) {
        const d = new Date(ts);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function commit(msg) {
        state.updatedAt = Date.now();
        if (typeof saveData === "function") saveData(msg);
        else localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        render();
    }

    /* ---------- ADAPTADOR PARA core/sync.js ---------- */
    const notesSyncAdapter = {
        syncId: "notes",
        owns: (key) => key.startsWith("note:") || key.startsWith("inspo:"),
        storageKey: () => STORAGE_KEY,
        getState: () => state,
        listRecords: () => [
            ...state.notes.map(n => ({ key: "note:" + n.id, data: n })),
            ...state.inspo.map(i => ({ key: "inspo:" + i.id, data: i }))
        ],
        applyRecords: (upserts, deletes) => {
            deletes.forEach(key => {
                if (key.startsWith("note:")) {
                    const id = key.slice(5);
                    state.notes = state.notes.filter(n => n.id !== id);
                } else if (key.startsWith("inspo:")) {
                    const id = key.slice(6);
                    state.inspo = state.inspo.filter(i => i.id !== id);
                }
            });
            upserts.forEach(({ key, data }) => {
                if (key.startsWith("note:")) {
                    const idx = state.notes.findIndex(n => n.id === data.id);
                    if (idx >= 0) state.notes[idx] = data; else state.notes.push(data);
                } else if (key.startsWith("inspo:")) {
                    const idx = state.inspo.findIndex(i => i.id === data.id);
                    if (idx >= 0) state.inspo[idx] = data; else state.inspo.push(data);
                }
            });
        },
        refresh: () => render()
    };

    function filteredNotes() {
        const q = searchQuery.toLowerCase();
        return state.notes.filter(n => {
            if (!q) return true;
            const hay = `${n.title} ${stripHtml(n.content)} ${(n.tags || []).join(" ")}`.toLowerCase();
            return hay.includes(q);
        });
    }

    function renderNoteCard(n) {
        const excerpt = stripHtml(n.content) || "Nota vacía…";
        const tags = (n.tags || []).map(t => `<span class="note-tag">#${esc(t)}</span>`).join("");
        return `
            <article class="note-card" data-sec="${esc(n.section)}" data-open-note="${esc(n.id)}">
                <div class="note-card-top">
                    <span>${esc(SECTIONS[n.section] || n.section)}</span>
                    <span>${n.favorite ? "★ " : ""}${formatDate(n.updatedAt)}</span>
                </div>
                <h4>${esc(n.title || "Sin título")}</h4>
                <p class="note-card-excerpt">${esc(excerpt)}</p>
                ${tags ? `<div class="note-tags">${tags}</div>` : ""}
            </article>
        `;
    }

    function renderHome(container) {
        const active = filteredNotes().filter(n => !n.archived && !n.trashed)
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        const favs = active.filter(n => n.favorite).slice(0, 4);
        const recent = active.slice(0, 6);

        container.innerHTML = `
            <div class="notes-page-header">
                <div>
                    <h2>Escritorio personal</h2>
                    <p>Continúa escribiendo, revisa tus favoritos o guarda un pensamiento espontáneo.</p>
                </div>
            </div>

            <div class="desk-grid">
                <div class="desk-panel desk-quick-note">
                    <h3>Pequeño descubrimiento</h3>
                    <textarea id="quick-thought-input" rows="3" placeholder="Anota una idea rápida, frase o pensamiento…"></textarea>
                    <button type="button" id="quick-thought-save" class="notes-primary-btn small">Guardar en Diario</button>
                </div>

                <div class="desk-panel">
                    <h3><span>★ Favoritos</span> <button type="button" class="notes-chip-btn" data-jump="favs">Ver todos</button></h3>
                    ${favs.length ? `<div class="notes-grid">${favs.map(renderNoteCard).join("")}</div>` : `<p style="color:var(--n-muted);font-size:13.5px;">Aún no tienes notas marcadas como favoritas.</p>`}
                </div>
            </div>

            <div class="notes-page-header" style="margin-top: 8px;">
                <div><h3>Continuar escribiendo / Recientes</h3></div>
            </div>
            ${recent.length ? `<div class="notes-grid">${recent.map(renderNoteCard).join("")}</div>` : `<div class="notes-empty">Tu cuaderno está vacío. Crea tu primera nota con <strong>+ Nueva nota</strong>.</div>`}
        `;

        document.getElementById("quick-thought-save")?.addEventListener("click", () => {
            const val = document.getElementById("quick-thought-input").value.trim();
            if (!val) return;
            const now = Date.now();
            state.notes.unshift({
                id: uid("n"),
                title: val.slice(0, 42) + (val.length > 42 ? "…" : ""),
                content: `<p>${esc(val)}</p>`,
                section: "diario",
                tags: ["pensamiento"],
                attachments: [],
                links: [],
                favorite: false,
                archived: false,
                trashed: false,
                createdAt: now,
                updatedAt: now
            });
            commit("Pensamiento guardado");
        });
    }

    function renderCalendar(container) {
        const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        const firstDay = new Date(calYear, calMonth, 1).getDay();
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
        const byDay = {};
        state.notes.filter(n => !n.trashed).forEach(n => {
            const k = isoDay(n.updatedAt || n.createdAt);
            (byDay[k] = byDay[k] || []).push(n);
        });

        let cells = "";
        for (let i = 0; i < firstDay; i++) cells += `<div class="cal-day empty"></div>`;
        for (let d = 1; d <= daysInMonth; d++) {
            const key = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const count = (byDay[key] || []).length;
            cells += `<div class="cal-day ${count ? "has-notes" : ""} ${selectedCalDate === key ? "selected" : ""}" data-cal-day="${key}">
                <span>${d}</span>
                ${count ? `<span class="cal-dot-count">${count}</span>` : ""}
            </div>`;
        }

        const list = selectedCalDate ? (byDay[selectedCalDate] || []) : [];

        container.innerHTML = `
            <div class="notes-page-header">
                <div><h2>Calendario</h2><p>Consulta qué escribiste cada día.</p></div>
            </div>
            <div class="calendar-wrap">
                <div class="cal-header">
                    <button type="button" class="notes-chip-btn" id="cal-prev">‹</button>
                    <h3>${monthNames[calMonth]} ${calYear}</h3>
                    <button type="button" class="notes-chip-btn" id="cal-next">›</button>
                </div>
                <div class="cal-grid">
                    ${["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"].map(d => `<div class="cal-dow">${d}</div>`).join("")}
                    ${cells}
                </div>
            </div>
            ${selectedCalDate ? `<h3 style="font-family:'Fraunces',serif;margin-bottom:12px;">Notas del ${selectedCalDate}</h3>
                ${list.length ? `<div class="notes-grid">${list.map(renderNoteCard).join("")}</div>` : `<div class="notes-empty">No hay notas en esta fecha.</div>`}` : ""}
        `;

        document.getElementById("cal-prev")?.addEventListener("click", () => {
            calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } render();
        });
        document.getElementById("cal-next")?.addEventListener("click", () => {
            calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } render();
        });
    }

    function renderInspo(container) {
        const items = [...state.inspo].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        container.innerHTML = `
            <div class="notes-page-header">
                <div>
                    <h2>Rincón de inspiración</h2>
                    <p>Fotografías, fragmentos literarios, canciones, paletas y chispas sueltas.</p>
                </div>
                <button type="button" id="open-inspo-modal-btn" class="notes-primary-btn small">+ Añadir elemento</button>
            </div>
            ${items.length ? `<div class="inspo-grid">${items.map(it => {
                const hexes = (it.body || "").match(/#[0-9a-fA-F]{6}/g) || [];
                return `<article class="inspo-card">
                    ${it.url && it.type === "imagen" ? `<img src="${esc(it.url)}" alt="${esc(it.title)}">` : ""}
                    <div class="inspo-card-body">
                        <span class="inspo-type">${esc(it.type)}</span>
                        <h4>${esc(it.title)}</h4>
                        ${it.body ? `<p class="inspo-text">${esc(it.body)}</p>` : ""}
                        ${hexes.length ? `<div class="inspo-palette">${hexes.map(h => `<span class="inspo-swatch" style="background:${h}" title="${h}"></span>`).join("")}</div>` : ""}
                        ${it.url && it.type !== "imagen" ? `<a href="${esc(it.url)}" target="_blank" rel="noopener" style="font-size:12px;color:var(--n-forest);">Abrir enlace ↗</a>` : ""}
                        <button type="button" class="notes-chip-btn danger" data-del-inspo="${esc(it.id)}" style="align-self:flex-start;margin-top:6px;">Quitar</button>
                    </div>
                </article>`;
            }).join("")}</div>` : `<div class="notes-empty">Aún no has guardado nada en tu rincón de inspiración.</div>`}
        `;

        document.getElementById("open-inspo-modal-btn")?.addEventListener("click", () => {
            document.getElementById("inspo-modal").classList.add("open");
        });
    }

    function render() {
        const container = document.getElementById("notes-view-container");
        if (!container) return;

        document.querySelectorAll(".notes-nav-item").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.view === currentView);
        });

        if (currentView === "home") return renderHome(container);
        if (currentView === "calendar") return renderCalendar(container);
        if (currentView === "inspo") return renderInspo(container);

        let list = filteredNotes();
        let title = "Notas";
        let subtitle = "";

        if (currentView === "favs") {
            list = list.filter(n => n.favorite && !n.trashed);
            title = "Favoritos";
            subtitle = "Tus ideas y textos destacados.";
        } else if (currentView === "archived") {
            list = list.filter(n => n.archived && !n.trashed);
            title = "Archivadas";
            subtitle = "Notas guardadas fuera del escritorio principal.";
        } else if (currentView === "trash") {
            list = list.filter(n => n.trashed);
            title = "Papelera";
            subtitle = "Puedes restaurarlas abriendo la nota.";
        } else if (currentView.startsWith("sec:")) {
            const sec = currentView.slice(4);
            list = list.filter(n => n.section === sec && !n.archived && !n.trashed);
            title = SECTIONS[sec] || sec;
            subtitle = `${list.length} nota(s) en esta sección.`;
        }

        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        container.innerHTML = `
            <div class="notes-page-header">
                <div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div>
            </div>
            ${list.length ? `<div class="notes-grid">${list.map(renderNoteCard).join("")}</div>` : `<div class="notes-empty">No hay notas en esta vista todavía.</div>`}
        `;
    }

    /* ---------- EDITOR DE NOTA ---------- */
    function openEditor(noteId = null, template = null) {
        editingNoteId = noteId;
        const note = noteId
            ? state.notes.find(n => n.id === noteId)
            : {
                section: template?.section || (currentView.startsWith("sec:") ? currentView.slice(4) : "diario"),
                title: template?.title || "",
                content: template?.content || "",
                tags: template?.tags || [],
                attachments: [],
                links: [],
                favorite: false,
                archived: false,
                trashed: false
            };

        if (!note) return;
        document.getElementById("ne-section").value = note.section || "diario";
        document.getElementById("ne-title").value = note.title || "";
        document.getElementById("ne-content").innerHTML = note.content || "";
        document.getElementById("ne-tags").value = (note.tags || []).join(", ");
        document.getElementById("ne-attachments").value = (note.attachments || []).join("\n");

        const favBtn = document.getElementById("ne-fav-btn");
        favBtn.classList.toggle("active", !!note.favorite);
        favBtn.textContent = note.favorite ? "★ Favorita" : "☆ Favorita";
        favBtn.dataset.val = note.favorite ? "1" : "0";

        const archBtn = document.getElementById("ne-archive-btn");
        archBtn.dataset.val = note.archived ? "1" : "0";
        archBtn.classList.toggle("active", !!note.archived);

        const trashBtn = document.getElementById("ne-trash-btn");
        trashBtn.dataset.val = note.trashed ? "1" : "0";
        trashBtn.textContent = note.trashed ? "↺ Restaurar" : "⌫";

        document.getElementById("ne-dates-info").textContent = note.createdAt
            ? `Creada: ${formatDate(note.createdAt)} · Última edición: ${formatDate(note.updatedAt)}`
            : "Nota nueva";

        renderLinkedNotesUI(note.links || []);
        document.getElementById("ne-saved-status").textContent = "Listo";
        document.getElementById("note-editor-modal").classList.add("open");
    }

    function renderLinkedNotesUI(links) {
        const box = document.getElementById("ne-linked-notes-box");
        box.dataset.links = JSON.stringify(links);
        if (!links.length) { box.innerHTML = ""; return; }
        box.innerHTML = `<span style="font-size:12px;color:var(--n-muted);">Relacionadas:</span>` +
            links.map(id => {
                const target = state.notes.find(n => n.id === id);
                if (!target) return "";
                return `<button type="button" class="notes-link-pill" data-jump-note="${esc(id)}">↗ ${esc(target.title || "Sin título")}</button>`;
            }).join("");
    }

    function saveCurrentNote() {
        const now = Date.now();
        const links = JSON.parse(document.getElementById("ne-linked-notes-box").dataset.links || "[]");
        const tags = document.getElementById("ne-tags").value.split(",").map(s => s.trim()).filter(Boolean);
        const attachments = document.getElementById("ne-attachments").value.split("\n").map(s => s.trim()).filter(Boolean);

        const payload = {
            title: document.getElementById("ne-title").value.trim() || "Sin título",
            content: document.getElementById("ne-content").innerHTML,
            section: document.getElementById("ne-section").value,
            tags,
            attachments,
            links,
            favorite: document.getElementById("ne-fav-btn").dataset.val === "1",
            archived: document.getElementById("ne-archive-btn").dataset.val === "1",
            trashed: document.getElementById("ne-trash-btn").dataset.val === "1",
            updatedAt: now
        };

        if (editingNoteId) {
            const idx = state.notes.findIndex(n => n.id === editingNoteId);
            if (idx >= 0) state.notes[idx] = { ...state.notes[idx], ...payload };
        } else {
            const id = uid("n");
            editingNoteId = id;
            state.notes.unshift({ id, createdAt: now, ...payload });
        }

        document.getElementById("ne-saved-status").textContent = "Guardado ✓";
        commit("Nota guardada");
    }

    function bindEvents() {
        document.getElementById("notes-new-btn")?.addEventListener("click", () => openEditor(null));
        document.getElementById("notes-menu-toggle")?.addEventListener("click", () => {
            document.getElementById("notes-sidebar").classList.toggle("open");
        });

        document.querySelector(".notes-nav")?.addEventListener("click", e => {
            const btn = e.target.closest("[data-view]");
            if (!btn) return;
            currentView = btn.dataset.view;
            document.getElementById("notes-sidebar").classList.remove("open");
            render();
        });

        document.getElementById("notes-search")?.addEventListener("input", e => {
            searchQuery = e.target.value;
            render();
        });

        document.getElementById("notes-template-select")?.addEventListener("change", e => {
            const tpl = TEMPLATES[e.target.value];
            if (tpl) openEditor(null, tpl);
            e.target.value = "";
        });

        document.getElementById("notes-view-container")?.addEventListener("click", e => {
            const card = e.target.closest("[data-open-note]");
            if (card) return openEditor(card.dataset.openNote);
            const jump = e.target.closest("[data-jump]");
            if (jump) { currentView = jump.dataset.jump; return render(); }
            const calDay = e.target.closest("[data-cal-day]");
            if (calDay) { selectedCalDate = calDay.dataset.calDay; return render(); }
            const delInspo = e.target.closest("[data-del-inspo]");
            if (delInspo) {
                state.inspo = state.inspo.filter(i => i.id !== delInspo.dataset.delInspo);
                commit("Elemento eliminado");
            }
        });

        document.getElementById("notes-theme-btn")?.addEventListener("click", () => {
            const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", next);
            localStorage.setItem("worldCodex_theme", next);
        });

        document.getElementById("notes-export-btn")?.addEventListener("click", () => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `folio-notas-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
        });

        // Editor modal
        document.getElementById("ne-save-btn")?.addEventListener("click", saveCurrentNote);
        document.getElementById("ne-close-btn")?.addEventListener("click", () => {
            document.getElementById("note-editor-modal").classList.remove("open");
        });
        document.getElementById("ne-fav-btn")?.addEventListener("click", function () {
            const next = this.dataset.val === "1" ? "0" : "1";
            this.dataset.val = next;
            this.classList.toggle("active", next === "1");
            this.textContent = next === "1" ? "★ Favorita" : "☆ Favorita";
        });
        document.getElementById("ne-archive-btn")?.addEventListener("click", function () {
            const next = this.dataset.val === "1" ? "0" : "1";
            this.dataset.val = next;
            this.classList.toggle("active", next === "1");
        });
        document.getElementById("ne-trash-btn")?.addEventListener("click", function () {
            const next = this.dataset.val === "1" ? "0" : "1";
            this.dataset.val = next;
            this.textContent = next === "1" ? "↺ Restaurar" : "⌫";
        });

        document.querySelector(".notes-toolbar")?.addEventListener("click", e => {
            const btn = e.target.closest("[data-cmd]");
            if (!btn) return;
            document.getElementById("ne-content").focus();
            document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
        });

        document.getElementById("ne-add-img-btn")?.addEventListener("click", () => {
            const url = prompt("Pega la URL de la imagen:");
            if (url) document.execCommand("insertImage", false, url);
        });

        document.getElementById("ne-add-link-note-btn")?.addEventListener("click", () => {
            const others = state.notes.filter(n => n.id !== editingNoteId && !n.trashed);
            if (!others.length) return alert("Aún no hay otras notas para enlazar.");
            const listTxt = others.map((n, i) => `${i + 1}. ${n.title}`).join("\n");
            const choice = Number(prompt("Elige el número de la nota a relacionar:\n" + listTxt));
            if (choice >= 1 && choice <= others.length) {
                const links = JSON.parse(document.getElementById("ne-linked-notes-box").dataset.links || "[]");
                if (!links.includes(others[choice - 1].id)) links.push(others[choice - 1].id);
                renderLinkedNotesUI(links);
            }
        });

        document.getElementById("ne-linked-notes-box")?.addEventListener("click", e => {
            const btn = e.target.closest("[data-jump-note]");
            if (btn) { saveCurrentNote(); openEditor(btn.dataset.jumpNote); }
        });

        // Inspiración modal
        document.getElementById("inspo-close-btn")?.addEventListener("click", () => document.getElementById("inspo-modal").classList.remove("open"));
        document.getElementById("inspo-cancel-btn")?.addEventListener("click", () => document.getElementById("inspo-modal").classList.remove("open"));
        document.getElementById("inspo-form")?.addEventListener("submit", e => {
            e.preventDefault();
            state.inspo.unshift({
                id: uid("i"),
                type: document.getElementById("inspo-type").value,
                title: document.getElementById("inspo-title").value.trim(),
                body: document.getElementById("inspo-body").value.trim(),
                url: document.getElementById("inspo-url").value.trim(),
                createdAt: Date.now()
            });
            e.target.reset();
            document.getElementById("inspo-modal").classList.remove("open");
            commit("Guardado en Inspiración");
        });
    }

    registerModule({
        name: "notes",
        sync: notesSyncAdapter,
        init() {
            loadState();
            bindEvents();
            render();
            const wanted = new URLSearchParams(location.search).get("note");
            if (wanted && state.notes.some(n => n.id === wanted)) openEditor(wanted);
        }
    });
})();