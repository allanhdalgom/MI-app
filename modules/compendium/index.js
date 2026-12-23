/* === Compendio · registro del módulo ===
   Une el compendio con el núcleo: le dice cómo iniciarse y cómo sincronizar sus datos. */

function refreshCurrentPageViews() {
    currentEntry = getActiveEntry();
    initPortalPage();
    if (document.getElementById("section-entries-container")) {
        const currentType = (urlParams.get("type") || "ALL").toUpperCase();
        renderDynamicSectionNav();
        renderSectionEntries(currentType);
    }
    if (document.getElementById("entry-name")) {
        initEntryPage();
    }
    if (document.getElementById("admin-forms-wrapper")) {
        fillAdminForms();
    }
}

const universePrefix = () => (isFreeUniverseActive() ? "free-" : "");

registerModule({
    name: "compendium",

    init() {
        if (ensureSectionsFromEntries()) {
            localStorage.setItem(getStorageBucketKey(), JSON.stringify(appState));
        }
        initPortalPage();
        initSectionPage();
        initEntryPage();
        initAdminPage();
        initCompendiumMenuLinks();
        initWikiAutocomplete();
    },

    sync: {
        // El compendio del libro y el cuaderno libre sincronizan por separado:
        // el libre usa claves con prefijo "free-" y su propio estado.
        get syncId() { return isFreeUniverseActive() ? "free" : ""; },
        owns: (key) => key.startsWith(universePrefix() + "entry:") || key.startsWith(universePrefix() + "section:"),
        storageKey: () => getStorageBucketKey(),
        getState: () => appState,
        // Cada sección y cada ficha es un registro independiente
        listRecords: () => [
            ...appState.sections.map(s => ({ key: universePrefix() + "section:" + s.id, data: s })),
            ...appState.entries.map(e => ({ key: universePrefix() + "entry:" + e.id, data: e }))
        ],
        applyRecords(upserts, deletes) {
            const split = (key) => {
                const k = key.startsWith("free-") ? key.slice(5) : key;
                const i = k.indexOf(":");
                return [k.slice(0, i), k.slice(i + 1)];
            };
            deletes.forEach(key => {
                const [type, id] = split(key);
                if (type === "entry") appState.entries = appState.entries.filter(e => e.id !== id);
                else if (type === "section") appState.sections = appState.sections.filter(s => s.id !== id);
            });
            upserts.forEach(({ key, data }) => {
                const [type] = split(key);
                const list = type === "entry" ? appState.entries : type === "section" ? appState.sections : null;
                if (!list) return;
                const item = type === "entry" ? normalizeEntries([data])[0] : data;
                const idx = list.findIndex(x => x.id === item.id);
                if (idx >= 0) list[idx] = item; else list.push(item);
            });
            ensureSectionsFromEntries();
            if (!appState.entries.some(e => e.id === appState.activeEntryId)) {
                appState.activeEntryId = appState.entries[0]?.id || null;
            }
        },
        refresh: refreshCurrentPageViews
    }
});
