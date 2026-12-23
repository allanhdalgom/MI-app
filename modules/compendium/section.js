/*=== Compendio · sección y grupos (section.html). ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

// =========================================
// 2. SECCIÓN Y GRUPOS (section.html)
// =========================================

let groupViewEnabled = true;

function renderDynamicSectionNav() {
    const nav = document.getElementById("dynamic-section-nav");
    if (!nav) return;

    const newBtn = document.getElementById("section-new-btn");
    const existingDyn = nav.querySelectorAll(".dyn-nav-link");
    existingDyn.forEach(el => el.remove());

    const sections = Array.isArray(appState.sections) ? appState.sections : [];
    sections.forEach(sec => {
        const a = document.createElement("a");
        a.href = buildPageUrl("section.html", { type: sec.id });
        a.className = "dyn-nav-link";
        a.textContent = sec.name;
        if (newBtn) nav.insertBefore(a, newBtn);
        else nav.appendChild(a);
    });
}

function initSectionPage() {
    const container = document.getElementById("section-entries-container");
    if (!container) return;

    renderDynamicSectionNav();

    const currentType = (urlParams.get("type") || "ALL").toUpperCase();
    const meta = getSectionMeta(currentType);

    document.title = `${meta.name} | World Codex`;
    document.getElementById("section-overline").textContent = isFreeUniverseActive() ? "Espacio independiente" : (currentType === "ALL" ? "Todas las páginas" : "Sección del cuaderno");
    document.getElementById("section-title").textContent = `${meta.icon ? meta.icon + " " : ""}${meta.name}`;
    document.getElementById("section-subtitle").textContent = meta.description || "Organiza tus entradas en grupos personalizados o ábrelas para leer su crónica.";

    const createInSection = (presetGroup = "") => {
        openQuickFicha(currentType === "ALL" ? "" : currentType, presetGroup);
    };

    document.getElementById("section-new-btn");
    const existingDyn = nav.querySelectorAll(".dyn-nav-link");
    existingDyn.forEach(el => el.remove());

    const sections = Array.isArray(appState.sections) ? appState.sections : [];
    sections.forEach(sec => {
        const a = document.createElement("a");
        a.href = buildPageUrl("section.html", { type: sec.id });
        a.className = "dyn-nav-link";
        a.textContent = sec.name;
        if (newBtn) nav.insertBefore(a, newBtn);
        else nav.appendChild(a);
    });
}

function initSectionPage() {
    const container = document.getElementById("section-entries-container");
    if (!container) return;

    renderDynamicSectionNav();

    const currentType = (urlParams.get("type") || "ALL").toUpperCase();
    const meta = getSectionMeta(currentType);

    document.title = `${meta.name} | World Codex`;
    document.getElementById("section-overline").textContent = isFreeUniverseActive() ? "Espacio independiente" : (currentType === "ALL" ? "Todas las páginas" : "Sección del cuaderno");
    document.getElementById("section-title").textContent = `${meta.icon ? meta.icon + " " : ""}${meta.name}`;
    document.getElementById("section-subtitle").textContent = meta.description || "Organiza tus entradas en grupos personalizados o ábrelas para leer su crónica.";

    const createInSection = (presetGroup = "") => {
        const name = prompt(`Nombre del nuevo registro en ${meta.name}:`);
        if (!name || !name.trim()) return;
        const targetType = currentType === "ALL" ? ((appState.sections?.[0]?.id) || "GENERAL") : currentType;
        const groupName = presetGroup || prompt("¿A qué grupo o carpeta pertenece? (Deja vacío para 'General'):") || "General";

        const newEntry = createNewEntryTemplate(name.trim(), targetType, groupName.trim() || "General");
        appState.entries.push(newEntry);
        appState.activeEntryId = newEntry.id;
        saveData(null);
        window.location.href = buildPageUrl("admin.html", { id: newEntry.id });
    };

    document.getElementById("section-new-btn")?.addEventListener("click", () => createInSection());
    document.getElementById("section-create-main-btn")?.addEventListener("click", () => createInSection());

    const toggleGroupBtn = document.getElementById("toggle-group-view-btn");
    toggleGroupBtn?.addEventListener("click", () => {
        groupViewEnabled = !groupViewEnabled;
        toggleGroupBtn.textContent = groupViewEnabled ? "🗂 Vista: Agrupada por grupos" : "▦ Vista: Todas juntas";
        renderSectionEntries(currentType);
    });

    document.getElementById("section-search-input")?.addEventListener("input", () => renderSectionEntries(currentType));
    document.getElementById("section-group-filter")?.addEventListener("change", () => renderSectionEntries(currentType));

    container.addEventListener("click", (e) => {
        const openId = e.target.closest("[data-open-id]")?.dataset.openId;
        if (openId) {
            appState.activeEntryId = openId;
            saveData(null);
            window.location.href = buildPageUrl("entry.html", { id: openId });
        }

        const addInGroup = e.target.closest("[data-add-group]")?.dataset.addGroup;
        if (addInGroup) createInSection(addInGroup);

        const moveId = e.target.closest("[data-move-id]")?.dataset.moveId;
        if (moveId) {
            const item = appState.entries.find(x => x.id === moveId);
            if (item) {
                const newGrp = prompt(`Mover "${item.name}" al grupo:`, item.group || "General");
                if (newGrp !== null && newGrp.trim() !== "") {
                    item.group = newGrp.trim();
                    saveData(`Movido a "${item.group}"`);
                    renderSectionEntries(currentType);
                }
            }
        }

        const delId = e.target.closest("[data-delete-id]")?.dataset.deleteId;
        if (delId && confirm("¿Eliminar esta entrada permanentemente?")) {
            appState.entries = appState.entries.filter(x => x.id !== delId);
            saveData("Entrada eliminada");
            renderSectionEntries(currentType);
        }
    });

    renderSectionEntries(currentType);
}

function renderSectionEntries(currentType) {
    const container = document.getElementById("section-entries-container");
    const groupFilter = document.getElementById("section-group-filter");
    if (!container) return;

    const sectionItems = currentType === "ALL"
        ? appState.entries
        : appState.entries.filter(e => e.type === currentType);

    const uniqueGroups = [...new Set(sectionItems.map(e => (e.group || "General").trim()))].sort();
    if (groupFilter) {
        const prevVal = groupFilter.value;
        groupFilter.innerHTML = `<option value="ALL">Todos los grupos (${uniqueGroups.length})</option>` +
            uniqueGroups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");
        if (uniqueGroups.includes(prevVal)) groupFilter.value = prevVal;
    }

    if (sectionItems.length === 0) {
        container.innerHTML = `
            <div class="empty-roster-menu">
                <span class="empty-icon">✦</span>
                <h3>Aún no hay entradas en esta sección</h3>
                <p>Crea la primera ficha aquí o vuelve al menú principal.</p>
                <button type="button" id="empty-section-create-btn" class="primary-button">+ Crear primera ficha</button>
            </div>
        `;
        document.getElementById("empty-section-create-btn")?.addEventListener("click", () => {
            document.getElementById("section-create-main-btn")?.click();
        });
        renderComparisonPanel(sectionItems);
        return;
    }

    const query = (document.getElementById("section-search-input")?.value || "").trim().toLowerCase();
    const selectedGroup = groupFilter?.value || "ALL";

    const filtered = sectionItems.filter(e => {
        const grp = (e.group || "General").trim();
        const matchesGroup = selectedGroup === "ALL" || grp === selectedGroup;
        const matchesText =
            e.name.toLowerCase().includes(query) ||
            (e.origin || "").toLowerCase().includes(query) ||
            (e.essence || "").toLowerCase().includes(query) ||
            (e.role || "").toLowerCase().includes(query) ||
            grp.toLowerCase().includes(query);
        return matchesGroup && matchesText;
    });

    if (filtered.length === 0) {
        container.innerHTML = `<p style="color: var(--muted);">No hay coincidencias con ese filtro.</p>`;
        return;
    }

    const renderCardHtml = (e) => {
        const secMeta = getSectionMeta(e.type);
        const thumbSrc = e.portrait?.trim() ? e.portrait.trim() : getDefaultPortrait(e.type);
        const cleanOrigin = (e.origin || "").replace(/\[\[|\]\]/g, "");
        return `
            <div class="player-roster-card">
                <div class="roster-card-top">
                    <img src="${thumbSrc}" alt="${escapeHtml(e.name)}" class="roster-mini-thumb" onerror="this.onerror=null; this.src=getDefaultPortrait('${escapeHtml(e.type)}');">
                    <div>
                        <div class="roster-header">
                            <span>${escapeHtml(secMeta.name)}</span>
                            <span>${escapeHtml(e.eraCode || "")}</span>
                        </div>
                        <h3>${escapeHtml(e.name)}</h3>
                    </div>
                </div>
                <p class="roster-meta">${escapeHtml(cleanOrigin)} · ${escapeHtml(e.role || "")}</p>
                <div class="roster-tags-row">
                    <span class="roster-group-tag">🗂 ${escapeHtml(e.group || "General")}</span>
                    <span class="roster-canon-tag">${escapeHtml(e.canonStatus || "Canon Definitivo")}</span>
                </div>
                <div class="roster-actions">
                    <button type="button" class="select-player-btn" data-open-id="${e.id}">Abrir hoja</button>
                    <button type="button" class="move-group-btn" data-move-id="${e.id}" title="Cambiar de grupo">Grupo</button>
                    <button type="button" class="delete-player-btn" data-delete-id="${e.id}">✕</button>
                </div>
            </div>
        `;
    };

    if (groupViewEnabled) {
        const groupedMap = new Map();
        filtered.forEach(item => {
            const grp = (item.group || "General").trim();
            if (!groupedMap.has(grp)) groupedMap.set(grp, []);
            groupedMap.get(grp).push(item);
        });

        let html = "";
        groupedMap.forEach((items, groupName) => {
            html += `
                <div class="group-block">
                    <div class="group-block-header">
                        <div class="group-block-title">
                            <span>🗂 ${escapeHtml(groupName)}</span>
                            <span class="group-count-badge">${items.length}</span>
                        </div>
                        <button type="button" class="group-add-btn" data-add-group="${escapeHtml(groupName)}">+ Añadir a este grupo</button>
                    </div>
                    <div class="players-container">
                        ${items.map(renderCardHtml).join("")}
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    } else {
        container.innerHTML = `<div class="players-container">${filtered.map(renderCardHtml).join("")}</div>`;
    }

    renderComparisonPanel(sectionItems);
}

function renderComparisonPanel(itemsPool) {
    const panel = document.getElementById("comparison-panel");
    const selectA = document.getElementById("compare-entry-a");
    const selectB = document.getElementById("compare-entry-b");
    if (!panel || !selectA || !selectB) return;

    const comparable = itemsPool.filter(e => e.showAttributes);
    if (comparable.length < 2) {
        panel.style.display = "none";
        return;
    }

    panel.style.display = "block";
    const optionsHtml = comparable.map(e => `<option value="${e.id}">${escapeHtml(e.name)}</option>`).join("");
    selectA.innerHTML = optionsHtml;
    selectB.innerHTML = optionsHtml;
    selectB.value = comparable[1].id;

    const updateComp = () => {
        const entryA = comparable.find(e => e.id === selectA.value);
        const entryB = comparable.find(e => e.id === selectB.value);
        const results = document.getElementById("comparison-results");
        if (!entryA || !entryB || !results) return;

        const rows = [0, 1, 2, 3].map(idx => ({
            label: entryA.attributes?.[idx]?.name || `Atributo ${idx + 1}`,
            valA: Number(entryA.attributes?.[idx]?.value) || 0,
            valB: Number(entryB.attributes?.[idx]?.value) || 0
        }));

        results.innerHTML = rows.map(r => `
            <div class="comparison-row">
                <div class="comp-val-left ${r.valA > r.valB ? "comp-winner" : ""}">${r.valA}</div>
                <div class="comp-metric-name">${escapeHtml(r.label)}</div>
                <div class="comp-val-right ${r.valB > r.valA ? "comp-winner" : ""}">${r.valB}</div>
            </div>
        `).join("");
    };

    selectA.onchange = updateComp;
    selectB.onchange = updateComp;
    updateComp();
}
