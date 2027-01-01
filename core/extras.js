/* === Folio · Respaldo total, ficha rápida, menú principal y editor plegado ===
   (Script clásico; se carga después de los módulos del compendio.) */

// ---------- Ficha rápida: solo nombre y sección ----------
const QUICK_UNIVERSES = [
    { id: "canon", label: "Sol Verde", key: "worldCodexData" },
    { id: "free", label: "Ideas Libres", key: "worldCodexData_free" }
];

function openQuickFicha(presetSection = "", presetGroup = "") {
    const active = isFreeUniverseActive() ? "free" : "canon";
    const onMenu = document.documentElement.dataset.view === "menu";
    const groups = QUICK_UNIVERSES.filter(u => onMenu || u.id === active).map(u => {
        let sections = u.id === active ? appState.sections : null;
        if (!sections) { try { sections = JSON.parse(localStorage.getItem(u.key)).sections; } catch (e) {} }
        if (!sections?.length) sections = [{ id: "GENERAL", name: "General" }];
        const options = sections.map(s =>
            `<option value="${u.id}|${escapeHtml(s.id)}" ${u.id === active && s.id === presetSection ? "selected" : ""}>${escapeHtml(s.name)}</option>`).join("");
        return `<optgroup label="${u.label}">${options}</optgroup>`;
    }).join("");

    const box = document.createElement("div");
    box.className = "quick-backdrop";
    box.innerHTML = `
        <form class="quick-card">
            <h3>Nueva ficha</h3>
            <label>Nombre <input type="text" name="nombre" required autocomplete="off"></label>
            <label>Sección <select name="seccion">${groups}</select></label>
            <div class="quick-actions">
                <button type="button" class="secondary-button" data-cancel>Cancelar</button>
                <button type="submit" class="primary-button">Crear</button>
            </div>
        </form>`;
    document.body.appendChild(box);
    const form = box.firstElementChild;
    form.nombre.focus();
    box.addEventListener("click", e => { if (e.target === box || e.target.closest("[data-cancel]")) box.remove(); });
    box.addEventListener("keydown", e => { if (e.key === "Escape") box.remove(); });
    form.addEventListener("submit", e => {
        e.preventDefault();
        const name = form.nombre.value.trim();
        if (!name) return;
        const [universe, section] = form.seccion.value.split("|");
        const params = new URLSearchParams({ universe, crear: name, sec: section, grupo: presetGroup || "General" });
        window.location.href = `admin.html?${params}`;
    });
}

function createFromUrl() {
    const name = urlParams.get("crear");
    if (!name || !document.getElementById("admin-forms-wrapper")) return;
    const entry = createNewEntryTemplate(name, urlParams.get("sec") || "GENERAL", urlParams.get("grupo") || "General");
    appState.entries.push(entry);
    appState.activeEntryId = entry.id;
    currentEntry = entry;
    // La dirección pasa a apuntar a la ficha: recargar no la duplica
    history.replaceState(null, "", buildPageUrl("admin.html", { id: entry.id }));
    urlParams.delete("crear");
    saveData(`¡Ficha "${name}" creada!`);
    fillAdminForms();
}

// ---------- Editor: nombre y sección a la vista, el resto plegado ----------
function initFoldedEditor() {
    const form = document.getElementById("identity-form");
    if (!form) return;
    const grid = form.querySelector(".form-grid");
    const main = document.createElement("div");
    main.className = "form-grid";
    ["edit-name", "edit-type"].forEach(id => main.appendChild(document.getElementById(id).closest("label")));
    const more = document.createElement("details");
    more.className = "more-fields";
    more.innerHTML = "<summary>Más detalles</summary>";
    more.append(grid, form.querySelector(".form-grid-single"));
    form.prepend(main, more);
    const attributes = document.getElementById("attributes-form").closest(".admin-card");
    more.addEventListener("toggle", () => { attributes.hidden = !more.open; });

    const fold = () => {
        const e = currentEntry;
        // "Escrito" = distinto del texto que trae de fábrica una ficha nueva
        const blank = createNewEntryTemplate(e.name, e.type, e.group);
        const written = ["summary", "history", "notes", "origin", "role", "faction", "essence", "epithet", "portrait"]
            .some(k => (e[k] || "").trim() !== (blank[k] || "").trim());
        more.open = written;
        attributes.hidden = !written;
    };
    const fill = fillAdminForms;
    let shownId = null;
    fillAdminForms = function (...args) {
        fill.apply(this, args);
        if (currentEntry.id !== shownId) { shownId = currentEntry.id; fold(); }
    };
    shownId = currentEntry.id;
    fold();
}

// ---------- Respaldo de todo ----------
const BACKUP_KEYS = ["worldCodexData", "worldCodexData_free", "worldCodex_notes_v1", "worldCodex_reads", "folio_games", "folio_movies", "folio_series", "folio_module_overrides"];

async function backupAll() {
    const data = {};
    BACKUP_KEYS.forEach(k => {
        try { const v = JSON.parse(localStorage.getItem(k)); if (v) data[k] = v; } catch (e) {}
    });
    const name = `folio-respaldo-${new Date().toLocaleDateString("sv")}.json`;
    const file = new File([JSON.stringify({ app: "folio", date: new Date().toISOString(), data }, null, 2)], name, { type: "application/json" });
    // En el teléfono se abre "Compartir" (Guardar en Archivos, Drive...); en la computadora se descarga
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = name;
    a.click();
    showMessage("Respaldo descargado");
}

// Solo añade lo que falta: nunca reemplaza ni borra lo que ya hay
function mergeMissing(current, saved) {
    if (current == null) return { value: saved, added: 1 };
    let added = 0;
    const mergeList = (a, b) => {
        const ids = new Set(a.map(x => x.id));
        b.forEach(x => { if (!ids.has(x.id)) { a.push(x); added++; } });
    };
    if (Array.isArray(current) && Array.isArray(saved)) mergeList(current, saved);
    else Object.keys(saved).forEach(k => {
        if (Array.isArray(saved[k])) mergeList(current[k] || (current[k] = []), saved[k]);
        else if (!(k in current)) current[k] = saved[k];
    });
    return { value: current, added };
}

async function restoreAll(file) {
    let backup;
    try { backup = JSON.parse(await file.text()); } catch (e) {}
    if (backup?.app !== "folio" || !backup.data) return showMessage("Ese archivo no es un respaldo completo de Folio.", true);
    if (!confirm("Se añadirá lo que falte de este respaldo. No se reemplaza ni se borra nada. ¿Continuar?")) return;
    let total = 0;
    try {
        BACKUP_KEYS.filter(k => backup.data[k]).forEach(k => {
            let current = null;
            const raw = localStorage.getItem(k);
            if (raw) current = JSON.parse(raw);
            const { value, added } = mergeMissing(current, backup.data[k]);
            total += added;
            localStorage.setItem(k, JSON.stringify(value));
        });
    } catch (e) {
        return showMessage("No se pudo restaurar todo: " + e.message, true);
    }
    alert(total ? "Respaldo restaurado." : "No faltaba nada: ya tienes todo lo del respaldo.");
    location.reload();
}

// ---------- Menú principal con el estilo del compendio ----------
function initMenu() {
    const gateway = document.getElementById("welcome-gateway");
    const stage = document.getElementById("coverflow-stage");
    if (!gateway || !stage) return;

    const grid = document.createElement("div");
    grid.className = "menu-grid";
    const tools = document.createElement("div");
    tools.className = "menu-tools";
    tools.innerHTML = `
        <button type="button" class="primary-button" data-quick>+ Nueva ficha</button>
        <button type="button" class="secondary-button" data-backup>Respaldar todo</button>
        <label class="secondary-button">Restaurar<input type="file" accept=".json,application/json" hidden></label>`;
    stage.before(grid);
    grid.after(tools);

    const paint = () => {
        grid.innerHTML = [...stage.querySelectorAll(".cf-card")].map((card, i) => {
            const text = s => escapeHtml(card.querySelector(s).textContent);
            if (window.PERSONAL_MODULES[i].id === "new-mod") return "";
            return `
                <div class="menu-tile">
                    <button type="button" class="menu-open" data-open="${i}">
                        <span class="menu-icon">${text(".cf-watermark")}</span>
                        <strong>${text(".cf-title")}</strong>
                        <span>${text(".cf-subtitle")}</span>
                    </button>
                    <button type="button" class="menu-edit" data-edit="${i}" aria-label="Editar módulo">✎</button>
                </div>`;
        }).join("");
    };
    paint();
    new MutationObserver(paint).observe(stage, { childList: true, subtree: true, characterData: true });

    grid.addEventListener("click", e => {
        const open = e.target.closest("[data-open]");
        const edit = e.target.closest("[data-edit]");
        if (open) window.location.href = window.PERSONAL_MODULES[open.dataset.open].href;
        if (edit) {
            const card = stage.querySelectorAll(".cf-card")[edit.dataset.edit];
            if (!card.classList.contains("is-active")) card.click();
            document.getElementById("cf-edit-btn").click();
        }
    });
    tools.querySelector("[data-quick]").addEventListener("click", () => openQuickFicha());
    tools.querySelector("[data-backup]").addEventListener("click", backupAll);
    tools.querySelector("input").addEventListener("change", e => {
        if (e.target.files[0]) restoreAll(e.target.files[0]);
        e.target.value = "";
    });
}

document.addEventListener("DOMContentLoaded", () => {
    createFromUrl();
    initFoldedEditor();
    initMenu();
    updateCloudWidgetUI("idle");
});
// Los botones "Nueva ficha" abren el mismo formulario corto
document.addEventListener("click", e => {
    if (!e.target.closest("#global-new-entry-btn, #admin-new-entry-btn")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openQuickFicha(typeof currentEntry === "object" && currentEntry ? currentEntry.type : "");
}, true);
