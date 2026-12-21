/*=== Compendio · editor (admin.html). ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

// =========================================
// 4. EDITOR (admin.html)
// =========================================

function initAdminPage() {
    if (!document.getElementById("admin-forms-wrapper")) return;

    if (urlParams.get("tab") === "backup") {
        document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".admin-tab-panel").forEach(p => p.classList.remove("active"));
        document.querySelector('[data-tab="tab-backup"]')?.classList.add("active");
        document.getElementById("tab-backup")?.classList.add("active");
    }

    document.querySelectorAll(".admin-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".admin-tab-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(btn.dataset.tab)?.classList.add("active");
        });
    });

    document.getElementById("apply-world-date-btn")?.addEventListener("click", () => {
        const day = document.getElementById("cal-day").value;
        const cycle = document.getElementById("cal-cycle").value;
        const month = document.getElementById("cal-month").value;
        const year = document.getElementById("cal-year").value.trim();
        const era = document.getElementById("cal-era").value.trim();

        const formatted = `${day} ${cycle}, ${month}${year ? `, ${year}` : ""}${era ? `. ${era}` : ""}`;
        const targetInput = document.getElementById("event-year");
        if (targetInput) {
            targetInput.value = formatted;
            showMessage("Fecha del mundo insertada");
        }
    });

    document.getElementById("admin-new-entry-btn")?.addEventListener("click", () => {
        const name = prompt("Nombre de la nueva ficha:");
        if (!name || !name.trim()) return;
        const defaultSec = currentEntry.type || appState.sections?.[0]?.id || "GENERAL";
        const newEntry = createNewEntryTemplate(name.trim(), defaultSec, "General");
        appState.entries.push(newEntry);
        appState.activeEntryId = newEntry.id;
        currentEntry = newEntry;
        saveData(`¡Ficha "${newEntry.name}" creada!`);
        fillAdminForms();
    });

    const loadBaseUniverse = () => {
        const demoEntries = createDemoWorld();
        demoEntries.forEach(item => {
            if (!appState.entries.some(e => e.name.toLowerCase() === item.name.toLowerCase())) {
                appState.entries.push(item);
            }
        });
        appState.activeEntryId = appState.entries[0]?.id || null;
        currentEntry = getActiveEntry();
        saveData("¡Universo base cargado!");
        fillAdminForms();
    };

    document.getElementById("admin-load-demo-btn")?.addEventListener("click", loadBaseUniverse);
    document.getElementById("tab-load-demo-btn")?.addEventListener("click", loadBaseUniverse);

    document.getElementById("admin-delete-all-btn")?.addEventListener("click", () => {
        if (confirm("¿Seguro que quieres BORRAR TODAS las hojas de este cuaderno?")) {
            appState.entries = [];
            appState.activeEntryId = null;
            currentEntry = getActiveEntry();
            saveData("Cuaderno vaciado.");
            fillAdminForms();
        }
    });

    document.getElementById("quick-create-form")?.addEventListener("submit", function(e) {
        e.preventDefault();
        const input = document.getElementById("quick-entry-name");
        if (input?.value.trim()) {
            const defaultSec = appState.sections?.[0]?.id || "GENERAL";
            const newEntry = createNewEntryTemplate(input.value.trim(), defaultSec, "General");
            appState.entries.push(newEntry);
            appState.activeEntryId = newEntry.id;
            currentEntry = newEntry;
            saveData(`¡Ficha "${newEntry.name}" creada!`);
            input.value = "";
            fillAdminForms();
        }
    });

    document.getElementById("admin-entry-select")?.addEventListener("change", function() {
        appState.activeEntryId = this.value;
        currentEntry = getActiveEntry();
        saveData(`Editando: ${currentEntry.name}`);
        fillAdminForms();
    });

    document.getElementById("identity-form")?.addEventListener("submit", function(e) {
        e.preventDefault();
        currentEntry.type = document.getElementById("edit-type").value;
        currentEntry.group = document.getElementById("edit-group").value.trim() || "General";
        currentEntry.canonStatus = document.getElementById("edit-canon").value;
        currentEntry.name = document.getElementById("edit-name").value.trim();
        currentEntry.epithet = document.getElementById("edit-epithet").value.trim();
        currentEntry.status = document.getElementById("edit-status").value.trim();
        currentEntry.origin = document.getElementById("edit-origin").value.trim();
        currentEntry.role = document.getElementById("edit-role").value.trim();
        currentEntry.faction = document.getElementById("edit-faction").value.trim();
        currentEntry.essence = document.getElementById("edit-essence").value.trim() || "Ninguna";
        currentEntry.eraCode = document.getElementById("edit-era-code").value.trim();
        currentEntry.portrait = document.getElementById("edit-portrait").value.trim();
        currentEntry.emblem = document.getElementById("edit-emblem").value.trim();
        currentEntry.summary = document.getElementById("edit-summary").value;
        currentEntry.history = document.getElementById("edit-history").value;
        currentEntry.notes = document.getElementById("edit-notes").value;

        saveData("¡Hoja guardada!");
        fillAdminForms();
    });

    document.getElementById("edit-show-attributes")?.addEventListener("change", function() {
        currentEntry.showAttributes = this.checked;
        saveData(this.checked ? "Barras de atributos activadas" : "Barras de atributos ocultas");
    });

    document.getElementById("attributes-form")?.addEventListener("submit", function(e) {
        e.preventDefault();
        currentEntry.showAttributes = document.getElementById("edit-show-attributes").checked;
        currentEntry.attributes = [0, 1, 2, 3].map(i => ({
            name: document.getElementById(`attr-${i + 1}-name`).value.trim(),
            value: Math.min(100, Math.max(0, Number(document.getElementById(`attr-${i + 1}-input`).value) || 0))
        }));
        saveData("¡Atributos actualizados!");
        fillAdminForms();
    });

    document.getElementById("gallery-form")?.addEventListener("submit", async function(e) {
        e.preventDefault();
        const title = document.getElementById("ref-title").value.trim();
        const category = document.getElementById("ref-category").value;
        const caption = document.getElementById("ref-caption").value.trim();
        const urlInput = document.getElementById("ref-url").value.trim();
        const file = document.getElementById("ref-file")?.files?.[0];

        if (!urlInput && !file) {
            showMessage("Pega una URL o selecciona una imagen.", true);
            return;
        }

        try {
            const finalSrc = file ? await compressImageFile(file, 850, 0.75) : urlInput;
            if (!Array.isArray(currentEntry.references)) currentEntry.references = [];
            currentEntry.references.push({ title, category, caption, src: finalSrc });
            saveData(`¡Referencia "${title}" añadida!`);
            this.reset();
            fillAdminForms();
        } catch (err) {
            showMessage("No se pudo procesar la imagen.", true);
        }
    });

    document.getElementById("timeline-form")?.addEventListener("submit", function(e) {
        e.preventDefault();
        if (!Array.isArray(currentEntry.timeline)) currentEntry.timeline = [];
        currentEntry.timeline.push({
            year: document.getElementById("event-year").value.trim(),
            title: document.getElementById("event-title").value.trim(),
            location: document.getElementById("event-location").value.trim(),
            impact: document.getElementById("event-impact").value,
            description: document.getElementById("event-desc").value.trim()
        });
        saveData("¡Evento añadido!");
        this.reset();
        fillAdminForms();
    });

    document.getElementById("honor-form")?.addEventListener("submit", function(e) {
        e.preventDefault();
        if (!Array.isArray(currentEntry.honors)) currentEntry.honors = [];
        currentEntry.honors.push({
            name: document.getElementById("honor-name").value.trim(),
            year: document.getElementById("honor-year").value.trim(),
            context: document.getElementById("honor-context").value.trim(),
            image: document.getElementById("honor-image").value.trim()
        });
        saveData("¡Registro añadido!");
        this.reset();
        fillAdminForms();
    });

    document.getElementById("admin-forms-wrapper")?.addEventListener("click", (e) => {
        const delRef = e.target.closest("[data-admin-del-ref]")?.dataset.adminDelRef;
        if (delRef !== undefined) {
            currentEntry.references.splice(Number(delRef), 1);
            saveData("Referencia eliminada");
            fillAdminForms();
        }
        const delEv = e.target.closest("[data-admin-del-event]")?.dataset.adminDelEvent;
        if (delEv !== undefined) {
            currentEntry.timeline.splice(Number(delEv), 1);
            saveData("Evento eliminado");
            fillAdminForms();
        }
        const delHon = e.target.closest("[data-admin-del-honor]")?.dataset.adminDelHonor;
        if (delHon !== undefined) {
            currentEntry.honors.splice(Number(delHon), 1);
            saveData("Registro eliminado");
            fillAdminForms();
        }
    });

    document.getElementById("export-data-btn")?.addEventListener("click", () => {
        if (appState.entries.length === 0 && (appState.sections || []).length === 0) {
            return showMessage("No hay datos para exportar.", true);
        }
        const payload = {
            appName: "World Codex",
            universe: isFreeUniverseActive() ? "free" : "canon",
            exportedAt: new Date().toISOString(),
            activeEntryId: appState.activeEntryId,
            sections: appState.sections || [],
            entries: appState.entries
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const suffix = isFreeUniverseActive() ? "-libre" : "-compendio";
        a.download = `world-codex${suffix}-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showMessage(`¡Cuaderno exportado (${appState.entries.length} hojas)!`);
    });

    const importBtn = document.getElementById("import-data-btn");
    const importInput = document.getElementById("import-file-input");
    if (importBtn && importInput) {
        importBtn.addEventListener("click", () => importInput.click());
        importInput.addEventListener("change", (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const parsed = JSON.parse(e.target.result);
                    if (!Array.isArray(parsed.entries)) throw new Error("Formato inválido");
                    if (appState.entries.length > 0 && confirm("¿Quieres REEMPLAZAR todo tu cuaderno actual?\n(Pulsa Cancelar para COMBINAR ambos archivos)")) {
                        appState.entries = parsed.entries;
                        appState.sections = Array.isArray(parsed.sections) ? parsed.sections : [];
                    } else {
                        if (Array.isArray(parsed.sections)) {
                            parsed.sections.forEach(s => ensureSectionExists(s.id, s.name, s.icon, s.description, s.color));
                        }
                        parsed.entries.forEach((item, idx) => {
                            if (appState.entries.some(ex => ex.id === item.id)) item.id = `entry_merged_${Date.now()}_${idx}`;
                            if (!item.group) item.group = "General";
                            if (!item.canonStatus) item.canonStatus = "Canon Definitivo";
                            appState.entries.push(item);
                        });
                    }
                    ensureSectionsFromEntries();
                    appState.activeEntryId = appState.entries[0]?.id || null;
                    currentEntry = getActiveEntry();
                    saveData(`¡Respaldo importado (${parsed.entries.length} hojas)!`);
                    fillAdminForms();
                } catch (err) {
                    showMessage("Archivo .json inválido.", true);
                } finally {
                    event.target.value = "";
                }
            };
            reader.readAsText(file);
        });
    }

    fillAdminForms();
}

function fillAdminForms() {
    const hasEntries = appState.entries.length > 0;
    document.getElementById("admin-empty-state").style.display = hasEntries ? "none" : "block";
    document.getElementById("admin-forms-wrapper").style.display = hasEntries ? "block" : "none";
    document.getElementById("admin-entry-select").style.display = hasEntries ? "inline-block" : "none";
    document.getElementById("admin-delete-all-btn").style.display = hasEntries ? "inline-block" : "none";
    document.getElementById("admin-active-name").textContent = hasEntries ? currentEntry.name : "Sin entrada";

    if (!hasEntries) return;

    const viewSheetLink = document.getElementById("admin-view-sheet-link");
    if (viewSheetLink) viewSheetLink.href = buildPageUrl("entry.html", { id: currentEntry.id });

    // Poblar selector de secciones dinámicamente
    const typeSelect = document.getElementById("edit-type");
    if (typeSelect) {
        const secs = [...(appState.sections || [])];
        if (currentEntry.type && !secs.some(s => s.id === currentEntry.type)) {
            secs.push({ id: currentEntry.type, name: currentEntry.type, icon: "📁" });
        }
        if (secs.length === 0) {
            secs.push({ id: "GENERAL", name: "General (Sin sección)", icon: "📁" });
        }
        typeSelect.innerHTML = secs.map(s =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.icon || "📁")} ${escapeHtml(s.name)}</option>`
        ).join("");
        typeSelect.value = currentEntry.type || secs[0].id;
    }

    const select = document.getElementById("admin-entry-select");
    select.innerHTML = appState.entries.map(e => {
        const sMeta = getSectionMeta(e.type);
        return `<option value="${e.id}" ${e.id === appState.activeEntryId ? "selected" : ""}>[${escapeHtml(sMeta.name)}] ${escapeHtml(e.name)}</option>`;
    }).join("");

    const datalist = document.getElementById("existing-groups-datalist");
    if (datalist) {
        const groups = [...new Set(appState.entries.map(e => e.group).filter(Boolean))];
        datalist.innerHTML = groups.map(g => `<option value="${escapeHtml(g)}">`).join("");
    }

    document.getElementById("edit-group").value = currentEntry.group || "General";
    document.getElementById("edit-canon").value = currentEntry.canonStatus || "Canon Definitivo";
    document.getElementById("edit-name").value = currentEntry.name || "";
    document.getElementById("edit-epithet").value = currentEntry.epithet || "";
    document.getElementById("edit-status").value = currentEntry.status || "";
    document.getElementById("edit-origin").value = currentEntry.origin || "";
    document.getElementById("edit-role").value = currentEntry.role || "";
    document.getElementById("edit-faction").value = currentEntry.faction || "";
    document.getElementById("edit-essence").value = currentEntry.essence || "Ninguna";
    document.getElementById("edit-era-code").value = currentEntry.eraCode || "";
    document.getElementById("edit-portrait").value = currentEntry.portrait || "";
    document.getElementById("edit-emblem").value = currentEntry.emblem || "";
    document.getElementById("edit-summary").value = currentEntry.summary || "";
    document.getElementById("edit-history").value = currentEntry.history || "";
    document.getElementById("edit-notes").value = currentEntry.notes || "";

    document.getElementById("edit-show-attributes").checked = Boolean(currentEntry.showAttributes);

    const attrs = currentEntry.attributes || [];
    [0, 1, 2, 3].forEach(i => {
        document.getElementById(`attr-${i + 1}-name`).value = attrs[i]?.name || "";
        document.getElementById(`attr-${i + 1}-input`).value = attrs[i]?.value ?? 50;
    });

    const refs = currentEntry.references || [];
    document.getElementById("admin-gallery-count").textContent = refs.length;
    document.getElementById("admin-gallery-list").innerHTML = refs.length === 0
        ? `<p style="color: var(--muted); font-size: 13px;">Sin imágenes de referencia aún.</p>`
        : refs.map((r, i) => `
            <div class="admin-gallery-thumb">
                <img src="${r.src}" alt="${escapeHtml(r.title)}">
                <div class="admin-gallery-thumb-info">
                    <strong>${escapeHtml(r.title)}</strong>
                    <span style="font-size:11px; color:var(--muted);">${escapeHtml(r.category)}</span>
                    <button type="button" class="delete-trophy" data-admin-del-ref="${i}">Quitar</button>
                </div>
            </div>
        `).join("");

    const events = currentEntry.timeline || [];
    document.getElementById("admin-timeline-count").textContent = events.length;
    document.getElementById("admin-timeline-list").innerHTML = events.length === 0
        ? `<p style="color: var(--muted); font-size: 13px;">Sin eventos registrados.</p>`
        : events.map((ev, i) => `
            <div class="admin-list-item">
                <div class="admin-list-item-info">
                    <strong>${escapeHtml(ev.year)} · ${escapeHtml(ev.title)}</strong>
                    <span>${escapeHtml(ev.location)}</span>
                </div>
                <button type="button" class="delete-trophy" data-admin-del-event="${i}">Eliminar</button>
            </div>
        `).join("");

    const honors = currentEntry.honors || [];
    document.getElementById("admin-honors-count").textContent = honors.length;
    document.getElementById("admin-honors-list").innerHTML = honors.length === 0
        ? `<p style="color: var(--muted); font-size: 13px;">Sin registros aún.</p>`
        : honors.map((h, i) => `
            <div class="admin-list-item">
                <div class="admin-list-item-info">
                    <strong>${escapeHtml(h.name)} (${escapeHtml(h.year)})</strong>
                    <span>${escapeHtml(h.context)}</span>
                </div>
                <button type="button" class="delete-trophy" data-admin-del-honor="${i}">Eliminar</button>
            </div>
        `).join("");
}
