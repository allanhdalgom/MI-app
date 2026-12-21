/*=== Compendio · enlaces internos [[Nombre]]. ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

// =========================================
// MOTOR DE ENLACES INTERNOS [[Nombre]]
// =========================================

function formatWikiText(rawText) {
    const safe = escapeHtml(rawText);
    return safe.replace(/\[\[([^\]]+)\]\]/g, (match, targetName) => {
        const cleanTarget = targetName.trim();
        const existing = appState.entries.find(
            e => e.name.trim().toLowerCase() === cleanTarget.toLowerCase()
        );

        if (existing) {
            return `<button type="button" class="wiki-link" data-wiki-target="${escapeHtml(cleanTarget)}" title="Abrir página de ${escapeHtml(existing.name)}">${escapeHtml(cleanTarget)}</button>`;
        } else {
            return `<button type="button" class="wiki-link wiki-link-new" data-wiki-target="${escapeHtml(cleanTarget)}" title="Crear ficha nueva para ${escapeHtml(cleanTarget)}">+ ${escapeHtml(cleanTarget)}</button>`;
        }
    });
}

function navigateToWikiTarget(targetName) {
    const existing = appState.entries.find(
        e => e.name.trim().toLowerCase() === targetName.trim().toLowerCase()
    );

    if (existing) {
        appState.activeEntryId = existing.id;
        saveData(null);
        window.location.href = buildPageUrl("entry.html", { id: existing.id });
    } else {
        if (confirm(`La página "${targetName}" aún no existe en tu cuaderno.\n¿Quieres crearla ahora y abrirla?`)) {
            const firstSec = appState.sections?.[0]?.id || "GENERAL";
            const newEntry = createNewEntryTemplate(targetName.trim(), firstSec, "General");
            appState.entries.push(newEntry);
            appState.activeEntryId = newEntry.id;
            saveData(null);
            window.location.href = buildPageUrl("admin.html", { id: newEntry.id });
        }
    }
}

document.addEventListener("click", (e) => {
    const wikiBtn = e.target.closest(".wiki-link");
    if (wikiBtn) {
        const target = wikiBtn.dataset.wikiTarget;
        if (target) navigateToWikiTarget(target);
    }
});
