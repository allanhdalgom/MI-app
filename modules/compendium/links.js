/*=== Compendio · botón de regreso, anotaciones sin ficha y autocompletado de [[ ]]. ===
   (Script clásico: comparte el ámbito global; debe cargarse antes de index.js.) */

const linkKey = (name) => name.trim().toLowerCase();

// Todos los campos de una ficha donde puede haber [[enlaces]]
function entryTexts(e) {
    const texts = [
        ["Epíteto", e.epithet], ["Estado", e.status], ["Origen", e.origin], ["Rol", e.role],
        ["Facción", e.faction], ["Esencia", e.essence], ["Descripción", e.summary],
        ["Historia", e.history], ["Notas", e.notes]
    ];
    (e.timeline || []).forEach(ev => texts.push(["Cronología", [ev.title, ev.location, ev.description].join("\n")]));
    (e.honors || []).forEach(h => texts.push(["Títulos", [h.name, h.context].join("\n")]));
    (e.references || []).forEach(r => texts.push(["Referencias", [r.title, r.caption].join("\n")]));
    return texts;
}

// [[Nombres]] escritos en alguna ficha que todavía no tienen ficha propia
function getPendingLinks() {
    const existing = new Set(appState.entries.map(e => linkKey(e.name)));
    const pending = new Map();
    appState.entries.forEach(e => {
        entryTexts(e).forEach(([field, text]) => {
            for (const match of String(text || "").matchAll(/\[\[([^\[\]\n]+)\]\]/g)) {
                const name = match[1].trim();
                const key = linkKey(name);
                if (!name || existing.has(key)) continue;
                if (!pending.has(key)) pending.set(key, { name, sources: new Map() });
                const sources = pending.get(key).sources;
                if (!sources.has(e.id)) sources.set(e.id, { entry: e, fields: new Set() });
                sources.get(e.id).fields.add(field);
            }
        });
    });
    return [...pending.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
}

// ---------- Sección en el menú del compendio ----------

function renderPendingLinks() {
    const box = document.getElementById("pending-links");
    if (!box) return;

    const pending = getPendingLinks();
    const sections = appState.sections?.length ? appState.sections : [{ id: "GENERAL", name: "General" }];
    const options = sections.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join("");

    const rows = pending.map((p, i) => {
        const sources = [...p.sources.values()].map(({ entry, fields }) =>
            `<a href="${buildPageUrl("entry.html", { id: entry.id })}">${escapeHtml(entry.name)}</a> (${[...fields].join(", ")})`
        ).join(" · ");
        return `
            <li class="pending-row">
                <div class="pending-info">
                    <strong>${escapeHtml(p.name)}</strong>
                    <span>En: ${sources}</span>
                </div>
                <div class="pending-actions">
                    <select class="roster-filter-select" aria-label="Sección para ${escapeHtml(p.name)}">${options}</select>
                    <button type="button" class="group-add-btn" data-create-pending="${i}">Crear ficha</button>
                </div>
            </li>`;
    }).join("");

    box.innerHTML = `
        <h2>Anotaciones sin ficha (${pending.length})</h2>
        ${pending.length
            ? `<p>Nombres que escribiste entre [[ ]] y todavía no enlazan a ninguna ficha.</p><ul>${rows}</ul>`
            : `<p>No hay pendientes: todos tus [[ ]] enlazan a una ficha.</p>`}`;

    box.onclick = (ev) => {
        const btn = ev.target.closest("[data-create-pending]");
        if (!btn) return;
        const { name } = pending[Number(btn.dataset.createPending)];
        const type = btn.parentElement.querySelector("select").value;
        const newEntry = createNewEntryTemplate(name, type, "General");
        appState.entries.push(newEntry);
        appState.activeEntryId = newEntry.id;
        saveData(null);
        window.location.href = buildPageUrl("admin.html", { id: newEntry.id });
    };
}

// ---------- Botón "Menú del compendio" ----------

function initCompendiumMenuLinks() {
    const universe = isFreeUniverseActive() ? "free" : "canon";
    document.querySelectorAll("[data-compendium-menu]").forEach(a => {
        a.href = `index.html?universe=${universe}`;
    });
}

// ---------- Autocompletado al escribir [[ en el editor ----------

function initWikiAutocomplete() {
    const root = document.getElementById("admin-forms-wrapper");
    if (!root) return;

    const menu = document.createElement("ul");
    menu.id = "wiki-suggest";
    menu.setAttribute("role", "listbox");
    menu.hidden = true;
    document.body.appendChild(menu);

    let field = null, items = [], active = 0, start = 0;
    const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’‘]/g, "'");
    const close = () => { menu.hidden = true; field = null; };

    const paint = () => {
        menu.innerHTML = items.map((it, i) => `
            <li role="option" data-i="${i}" aria-selected="${i === active}">
                <span>${escapeHtml(it.name)}</span><small>${escapeHtml(it.hint)}</small>
            </li>`).join("");
        menu.children[active]?.scrollIntoView({ block: "nearest" });
    };

    const update = (el) => {
        if (!el.matches('textarea, input[type="text"]')) return;
        const match = el.value.slice(0, el.selectionStart).match(/\[\[([^\[\]\n]*)$/);
        if (!match) return close();

        const query = plain(match[1].trim());
        const all = [
            ...appState.entries.map(e => ({ name: e.name, hint: getSectionMeta(e.type).name })),
            ...getPendingLinks().map(p => ({ name: p.name, hint: "sin ficha" }))
        ];
        items = all.filter(it => plain(it.name).includes(query))
            .sort((a, b) => (a.hint === "sin ficha") - (b.hint === "sin ficha") || a.name.localeCompare(b.name, "es"));
        if (!items.length) return close();

        field = el;
        start = match.index;
        active = 0;
        menu.hidden = false;
        paint();

        // Debajo del campo; si no cabe en pantalla, encima
        const r = el.getBoundingClientRect();
        const viewHeight = window.visualViewport?.height || window.innerHeight;
        const above = r.bottom + menu.offsetHeight > viewHeight && r.top > menu.offsetHeight;
        menu.style.left = `${r.left + window.scrollX}px`;
        menu.style.width = `${Math.min(r.width, 360)}px`;
        menu.style.top = `${(above ? r.top - menu.offsetHeight - 4 : r.bottom + 4) + window.scrollY}px`;
    };

    const choose = (i) => {
        const el = field;
        const link = `[[${items[i].name}]]`;
        // Si el cursor estaba dentro de un enlace ya cerrado, se reemplaza completo
        const after = el.value.slice(el.selectionStart).replace(/^[^\[\]\n]*\]\]/, "");
        el.value = el.value.slice(0, start) + link + after;
        el.focus();
        el.setSelectionRange(start + link.length, start + link.length);
        close();
    };

    root.addEventListener("input", (e) => update(e.target));
    root.addEventListener("click", (e) => update(e.target));
    root.addEventListener("focusout", close);
    root.addEventListener("keydown", (e) => {
        if (menu.hidden || e.isComposing) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
            paint();
        } else if (e.key === "Enter" || e.key === "Tab") {
            choose(active);
        } else if (e.key === "Escape") {
            close();
        } else {
            return;
        }
        e.preventDefault();
    });

    // Evita que el campo pierda el foco al tocar la lista
    menu.addEventListener("mousedown", (e) => e.preventDefault());
    menu.addEventListener("click", (e) => {
        const li = e.target.closest("[data-i]");
        if (li && field) choose(Number(li.dataset.i));
    });
}
