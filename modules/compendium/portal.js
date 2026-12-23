/*=== Compendio · portal principal (index.html). ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

// =========================================
// 1. PORTAL PRINCIPAL Y SECCIONES DINÁMICAS (index.html)
// =========================================

function initPortalPage() {
    const grid = document.getElementById("dynamic-sections-grid");
    if (!grid) return;

    const sections = Array.isArray(appState.sections) ? appState.sections : [];

    // Renderizar tarjetas de secciones creadas por el usuario
    const sectionsHtml = sections.map(sec => {
        const count = appState.entries.filter(e => e.type === sec.id).length;
        return `
            <div class="portal-card" style="border-left-color: ${escapeHtml(sec.color || "#2e5a44")};">
                <a href="${buildPageUrl("section.html", { type: sec.id })}" style="display:flex; align-items:flex-start; gap:14px; flex:1;">
                    <span class="portal-icon">${escapeHtml(sec.icon || "📁")}</span>
                    <div class="portal-card-text">
                        <h3>${escapeHtml(sec.name)}</h3>
                        <p>${escapeHtml(sec.description || "Apartado personalizado de tu cuaderno.")}</p>
                    </div>
                    <span class="portal-count">${count}</span>
                </a>
                <div style="display:flex; flex-direction:column; gap:6px; margin-left:4px;">
                    <button type="button" class="move-group-btn" data-edit-sec="${escapeHtml(sec.id)}" title="Editar sección" style="padding:4px 8px;">✎</button>
                    <button type="button" class="delete-player-btn" data-del-sec="${escapeHtml(sec.id)}" title="Eliminar sección" style="padding:4px 8px; margin:0;">✕</button>
                </div>
            </div>
        `;
    }).join("");

    // Tarjeta fija: Archivo Completo
    const allCardHtml = `
        <a href="${buildPageUrl("section.html", { type: "ALL" })}" class="portal-card" style="border-left-color: #4a5568;">
            <span class="portal-icon">📚</span>
            <div class="portal-card-text">
                <h3>Archivo Completo</h3>
                <p>Explorar todas las entradas del universo sin filtros.</p>
            </div>
            <span class="portal-count">${appState.entries.length}</span>
        </a>
    `;

    // Si no hay secciones, mostrar mensaje amable invitando a crear la primera
    const emptyNoticeHtml = sections.length === 0 ? `
        <div class="empty-roster-menu" style="grid-column: 1 / -1; margin: 0;">
            <span class="empty-icon">✦</span>
            <h3>Aún no has creado secciones</h3>
            <p>Haz clic en <strong>«+ Crear nueva sección»</strong> para añadir <em>Lore</em>, <em>Personajes</em>, <em>Ciudades</em> o cualquier apartado que desees.</p>
        </div>
    ` : "";

    grid.innerHTML = emptyNoticeHtml + sectionsHtml + allCardHtml;
    renderPendingLinks();

    // MODAL DE CREAR / EDITAR SECCIÓN
    const modal = document.getElementById("section-modal");
    const openModal = (secToEdit = null) => {
        if (!modal) return;
        document.getElementById("section-modal-title").textContent = secToEdit ? "Editar sección" : "Crear nueva sección";
        document.getElementById("sec-edit-id").value = secToEdit ? secToEdit.id : "";
        document.getElementById("sec-name-input").value = secToEdit ? secToEdit.name : "";
        document.getElementById("sec-icon-input").value = secToEdit ? (secToEdit.icon || "📁") : "📁";
        document.getElementById("sec-desc-input").value = secToEdit ? (secToEdit.description || "") : "";
        document.getElementById("sec-color-input").value = secToEdit ? (secToEdit.color || "#2e5a44") : (isFreeUniverseActive() ? "#4f46e5" : "#2e5a44");
        modal.classList.add("open");
    };
    const closeModal = () => modal?.classList.remove("open");

    const openBtn = document.getElementById("open-new-section-modal-btn");
    if (openBtn) openBtn.onclick = () => openModal(null);
    const closeBtn = document.getElementById("close-section-modal-btn");
    if (closeBtn) closeBtn.onclick = closeModal;
    const cancelBtn = document.getElementById("cancel-section-modal-btn");
    if (cancelBtn) cancelBtn.onclick = closeModal;

    if (modal) {
        modal.onclick = (e) => {
            if (e.target.id === "section-modal") closeModal();
        };
    }

    const secForm = document.getElementById("custom-section-form");
    if (secForm) {
        secForm.onsubmit = (e) => {
            e.preventDefault();
            const editId = document.getElementById("sec-edit-id").value;
            const name = document.getElementById("sec-name-input").value.trim();
            const icon = document.getElementById("sec-icon-input").value.trim() || "📁";
            const description = document.getElementById("sec-desc-input").value.trim();
            const color = document.getElementById("sec-color-input").value || "#2e5a44";

            if (!name) return;
            if (!Array.isArray(appState.sections)) appState.sections = [];

            if (editId) {
                const target = appState.sections.find(s => s.id === editId);
                if (target) {
                    target.name = name;
                    target.icon = icon;
                    target.description = description;
                    target.color = color;
                    saveData(`Sección "${name}" actualizada`);
                }
            } else {
                let newId = slugifySectionId(name);
                if (appState.sections.some(s => s.id === newId) || newId === "ALL") {
                    newId = `${newId}_${Date.now().toString().slice(-3)}`;
                }
                appState.sections.push({ id: newId, name, icon, description, color });
                saveData(`¡Sección "${name}" creada!`);
            }

            closeModal();
            initPortalPage();
        };
    }

    grid.onclick = (e) => {
        const editId = e.target.closest("[data-edit-sec]")?.dataset.editSec;
        if (editId) {
            e.preventDefault();
            e.stopPropagation();
            const sec = appState.sections.find(s => s.id === editId);
            if (sec) openModal(sec);
            return;
        }
        const delId = e.target.closest("[data-del-sec]")?.dataset.delSec;
        if (delId) {
            e.preventDefault();
            e.stopPropagation();
            const sec = appState.sections.find(s => s.id === delId);
            const entriesInside = appState.entries.filter(en => en.type === delId).length;
            const msg = entriesInside > 0
                ? `¿Eliminar la sección "${sec?.name}"?\nSus ${entriesInside} fichas seguirán existiendo en «Archivo Completo».`
                : `¿Eliminar la sección "${sec?.name}"?`;
            if (confirm(msg)) {
                appState.sections = appState.sections.filter(s => s.id !== delId);
                saveData("Sección eliminada");
                initPortalPage();
            }
        }
    };

    const newEntryBtn = document.getElementById("global-new-entry-btn");
    if (newEntryBtn) {
        newEntryBtn.onclick = () => {
            const name = prompt("Nombre de la nueva ficha:");
            if (!name || !name.trim()) return;
            const defaultSec = appState.sections?.[0]?.id || "GENERAL";
            const newEntry = createNewEntryTemplate(name.trim(), defaultSec, "General");
            appState.entries.push(newEntry);
            appState.activeEntryId = newEntry.id;
            saveData(null);
            window.location.href = buildPageUrl("admin.html", { id: newEntry.id });
        };
    }

    const demoBtn = document.getElementById("portal-demo-btn");
    if (demoBtn) {
        demoBtn.onclick = () => {
            const demoEntries = createDemoWorld();
            let added = 0;
            demoEntries.forEach(item => {
                if (!appState.entries.some(e => e.name.toLowerCase() === item.name.toLowerCase())) {
                    appState.entries.push(item);
                    added++;
                }
            });
            appState.activeEntryId = appState.entries[0]?.id || null;
            saveData(added > 0 ? `¡Universo base cargado (${added} fichas y sus secciones)!` : "Tu universo base ya estaba cargado.");
            initPortalPage();
        };
    }
}
