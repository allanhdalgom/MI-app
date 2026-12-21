/*=== Compendio · gráficos SVG por defecto. ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

function getDefaultEmblem() {
    const accent = isFreeUniverseActive() ? "#4f46e5" : "#c85a32";
    return "data:image/svg+xml;utf8," + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
            <path d="M14 12H50V30C50 43 32 54 32 54C32 54 14 43 14 30V12Z" stroke="${accent}" stroke-width="3.5" fill="rgba(79,70,229,0.12)"/>
            <circle cx="32" cy="28" r="5" fill="${accent}"/>
        </svg>
    `);
}

function getDefaultPortrait(type = "GENERAL") {
    const sec = getSectionMeta(type);
    const symbol = sec.icon || "✦";
    const bg = isFreeUniverseActive() ? "#e2e8f0" : "#efe9dc";
    const stroke = sec.color || (isFreeUniverseActive() ? "#4f46e5" : "#c85a32");
    return "data:image/svg+xml;utf8," + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 360" fill="none">
            <rect width="280" height="360" fill="${bg}"/>
            <rect x="18" y="18" width="244" height="324" stroke="${stroke}" stroke-opacity="0.35" stroke-dasharray="6 6" stroke-width="1.5"/>
            <text x="140" y="190" text-anchor="middle" font-size="52">${symbol}</text>
        </svg>
    `);
}

function getDefaultHonorIcon() {
    const stroke = isFreeUniverseActive() ? "#4f46e5" : "#c85a32";
    return "data:image/svg+xml;utf8," + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
            <polygon points="32,8 39,24 56,26 43,38 47,55 32,46 17,55 21,38 8,26 25,24" stroke="${stroke}" stroke-width="3" fill="rgba(139,92,246,0.2)"/>
        </svg>
    `);
}
