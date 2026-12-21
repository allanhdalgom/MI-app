/*=== Compendio · datos: secciones, plantillas de ficha, mundo demo y estado (appState). ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

/* =========================================
   WORLD CODEX — CUSTOM UNIVERSE ENGINE
   Secciones Dinámicas, Primigenios, Calendario 20 Meses, Grupos y Wiki-Links
========================================= */

const DEFAULT_SECTION_META = {
    ALL: {
        id: "ALL",
        name: "Archivo Completo",
        icon: "📚",
        description: "Explorar todas las entradas del universo sin filtros.",
        color: "#4a5568"
    }
};

function slugifySectionId(name) {
    return name
        .toString()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || ("SEC_" + Date.now());
}

function getSectionMeta(sectionId) {
    if (!sectionId || sectionId === "ALL") return DEFAULT_SECTION_META.ALL;
    const found = (appState.sections || []).find(s => s.id === sectionId);
    if (found) return found;
    return {
        id: sectionId,
        name: sectionId,
        icon: "📁",
        description: "Sección personalizada del cuaderno.",
        color: isFreeUniverseActive() ? "#4f46e5" : "#2e5a44"
    };
}

function ensureSectionExists(id, name, icon = "📁", description = "", color = "#2e5a44") {
    if (!Array.isArray(appState.sections)) appState.sections = [];
    if (!appState.sections.some(s => s.id === id)) {
        appState.sections.push({ id, name, icon, description, color });
    }
}

function ensureSectionsFromEntries() {
    if (!Array.isArray(appState.sections)) appState.sections = [];
    if (!Array.isArray(appState.entries)) return false;

    const knownMeta = {
        FACCION: { name: "Facciones", icon: "⚔️", description: "Reinos, organizaciones y grupos.", color: "#2e5a44" },
        CULTURAS_DEL_MUNDO: { name: "Culturas del Mundo", icon: "🌍", description: "Tradiciones, fiestas y costumbres.", color: "#8c5230" },
        PRIMIGENIO: { name: "Primigenios y Esencias", icon: "☀️", description: "Los Nueve del Sol Verde, sus dones y precios.", color: "#1b7a5e" },
        PERSONAJE: { name: "Personajes", icon: "✒️", description: "Protagonistas, viajeros, Tocados y figuras clave.", color: "#2e5a44" },
        CIUDAD: { name: "Ciudades y Lugares", icon: "🏛️", description: "Ilabid, Bahía de Dún, Peñas Rojas y puertos.", color: "#8c5230" },
        LORE: { name: "Lore y Cosmología", icon: "📜", description: "El Sol Verde, calendarios y leyes del mundo.", color: "#c85a32" },
        RELATO: { name: "Relatos y Capítulos", icon: "📖", description: "Escenas, borradores narrativos y capítulos.", color: "#6b46c1" }
    };

    let added = false;
    appState.entries.forEach(entry => {
        const typeId = (entry.type || "").trim();
        if (!typeId || typeId === "ALL") return;
        if (!appState.sections.some(s => s.id === typeId)) {
            const preset = knownMeta[typeId];
            const friendlyName = preset
                ? preset.name
                : typeId.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
            appState.sections.push({
                id: typeId,
                name: friendlyName,
                icon: preset ? preset.icon : "📁",
                description: preset ? preset.description : "Sección recuperada automáticamente.",
                color: preset ? preset.color : (isFreeUniverseActive() ? "#4f46e5" : "#2e5a44")
            });
            added = true;
        }
    });
    return added;
}

function createNewEntryTemplate(name = "Nueva Entrada", type = "", group = "General") {
    const defaultType = type || (appState.sections && appState.sections[0]?.id) || "GENERAL";
    return {
        id: "entry_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        type: defaultType,
        group: group || "General",
        canonStatus: isFreeUniverseActive() ? "Borrador / Explorando" : "Canon Definitivo",
        name: name,
        epithet: "Epíteto o lema",
        status: "Activo",
        origin: "Sin definir",
        role: "Rol / Arquetipo",
        faction: "Independiente",
        essence: "Ninguna",
        eraCode: isFreeUniverseActive() ? "Libre" : "IV Era",
        portrait: "",
        emblem: "",
        summary: "",
        history: "",
        notes: "",
        showAttributes: defaultType === "PERSONAJE" || defaultType === "FACCION",
        attributes: [
            { name: "PODER / DEFENSA", value: 50 },
            { name: "INFLUENCIA POLÍTICA", value: 50 },
            { name: "SABER / ESTRATEGIA", value: 50 },
            { name: "AFINIDAD CÓSMICA", value: 50 }
        ],
        references: [],
        timeline: [],
        honors: []
    };
}

function createDemoWorld() {
    ensureSectionExists("PERSONAJE", "Personajes", "✒️", "Protagonistas, viajeros, Tocados, nobles y figuras clave.", "#2e5a44");
    ensureSectionExists("PRIMIGENIO", "Primigenios y Esencias", "☀️", "Los Nueve del Sol Verde, sus dones, precios y maldiciones.", "#1b7a5e");
    ensureSectionExists("CIUDAD", "Ciudades y Lugares", "🏛️", "Ilabid, Bahía de Dún, Peñas Rojas, fortalezas y puertos.", "#8c5230");
    ensureSectionExists("LORE", "Lore y Cosmología", "📜", "El Sol Verde, agujeros negros, calendarios y leyes del mundo.", "#c85a32");
    ensureSectionExists("RELATO", "Relatos y Capítulos", "📖", "Escenas, borradores narrativos y capítulos enlazados.", "#6b46c1");

    const bran = createNewEntryTemplate("Bran", "PERSONAJE", "Protagonistas");
    bran.canonStatus = "Canon Definitivo";
    bran.epithet = "Carpintero de mar y viajero de las tierras altas";
    bran.status = "Vivo · Recién desembarcado";
    bran.origin = "[[Peñas Rojas]]";
    bran.role = "Carpintero naval / Espadachín";
    bran.faction = "Independiente";
    bran.essence = "Ninguna (Por descubrir)";
    bran.eraCode = "IV Era";
    bran.summary = "Bran viste una chaqueta negra desgastada por la sal y el tiempo, porta una recta espada de acero con empuñadura de cuero de jabalí y lleva sus manos callosas por los nudos y la madera.";
    bran.history = "Oriundo de [[Peñas Rojas]], las circunstancias lo llevaron lejos de las tierras altas hasta embarcarse como carpintero en la galeaza La Princesa del Amanecer bajo el mando de la capitana Jezebel. Tras meses en alta mar, desembarcó en [[Bahía de Dún]] y halló posada en La Balanza del Mártir, regentada por Jacopo.";
    bran.notes = "Explorar el dilema de pertenecer vs. ser libre frente al poder teocrático de [[Ilabid]] y los Tocados.";
    bran.showAttributes = true;
    bran.attributes = [
        { name: "ESGRIMA Y SUPERVIVENCIA", value: 76 },
        { name: "INFLUENCIA POLÍTICA", value: 25 },
        { name: "OFICIO Y OBSERVACIÓN", value: 84 },
        { name: "AFINIDAD CÓSMICA", value: 30 }
    ];
    bran.timeline = [
        {
            year: "Bheatha I Ciclo, Biorán, 1367. Cuarta Era",
            title: "Desembarco en Bahía de Dún",
            location: "[[Bahía de Dún]]",
            impact: "Evento Narrativo",
            description: "Concluye su contrato con la capitana Jezebel en La Princesa del Amanecer y entra en la posada La Balanza del Mártir."
        }
    ];

    const ilabid = createNewEntryTemplate("Ilabid", "CIUDAD", "Centros de Poder");
    ilabid.canonStatus = "Canon Definitivo";
    ilabid.epithet = "La Ciudad bajo el Árbol Infinito";
    ilabid.status = "Centro religioso y político";
    ilabid.origin = "Continente Central";
    ilabid.role = "Teocracia y Universidad";
    ilabid.faction = "Tocados por [[Albus’Dúlra]]";
    ilabid.essence = "[[Albus’Dúlra]] y [[Nime Fis]]";
    ilabid.eraCode = "IV Era";
    ilabid.summary = "En su centro se alza un árbol colosal cuyo tronco parece abrazarse a sí mismo imitando un infinito. Bajo su sombra se expande una urbe de grandes proezas arquitectónicas, una gran universidad y la torre más alta donde residen los ancianos líderes.";
    ilabid.history = "Gobernada por unos pocos ancianos tocados por [[Albus’Dúlra]] que han vivido siglos. Se presentan ante el mundo como un faro de paz y aprendizaje al que acuden hijos de reyes y nobles, aunque en la práctica ejercen un control político y comercial absoluto.";
    ilabid.notes = "Aquí mantienen encerrados entre los más altos lujos —esclavizados de facto por sus dotes— a los tocados de [[Nime Fis]].";

    const dun = createNewEntryTemplate("Bahía de Dún", "CIUDAD", "Reinos Costeros");
    dun.canonStatus = "Canon Definitivo";
    dun.epithet = "Puerto de la doble muralla y sede de la familia real";
    dun.status = "Puerto activo";
    dun.origin = "Costa Occidental";
    dun.role = "Ciudad portuaria y capital real";
    dun.faction = "Corona de Dún";
    dun.essence = "Ninguna";
    dun.eraCode = "Dún";
    dun.summary = "Urbe marítima protegida por una primera línea defensiva de tonos acres y una segunda muralla imponente que resguarda el castillo de Dún, hogar de la familia real.";
    dun.history = "Sus muelles reciben embarcaciones militares y mercantes como La Princesa del Amanecer. Sus marinos llevan un pañuelo verde pálido bajo la axila derecha. En sus calles empinadas se encuentra la posada de tres pisos La Balanza del Mártir.";

    const penasRojas = createNewEntryTemplate("Peñas Rojas", "CIUDAD", "Tierras Altas");
    penasRojas.canonStatus = "Borrador / Explorando";
    penasRojas.epithet = "Riscos carmesíes del interior";
    penasRojas.status = "Asentamiento";
    penasRojas.origin = "Cordillera del Ocaso";
    penasRojas.role = "Tierra natal de [[Bran]]";
    penasRojas.faction = "Independiente";
    penasRojas.essence = "Ninguna";
    penasRojas.summary = "Región escarpada de piedra rojiza de donde proviene [[Bran]] antes de hacerse a la mar.";

    const albus = createNewEntryTemplate("Albus’Dúlra", "PRIMIGENIO", "Los Nueve del Sol Verde");
    albus.epithet = "Esencia de Naturaleza y Vida · El Carcelero del Sol Verde";
    albus.status = "Aprisionado en el Sol Verde";
    albus.origin = "El Sol Verde (Centro del Universo)";
    albus.role = "Primigenio de la Vida";
    albus.faction = "Venerado en [[Ilabid]]";
    albus.essence = "Vida y Naturaleza";
    albus.eraCode = "Grian’uaine";
    albus.summary = "Representa la naturaleza y la vida sin muerte ni cambio. Durante la guerra cósmica tomó a sus ocho hermanos y los mezcló consigo mismo en la última estrella existente, expandiéndola hasta crear el [[Sol Verde]].";
    albus.history = "Sacrificó su forma libre por el deseo egoísta de preservar la vida eterna. Su radiación mantiene a raya la oscuridad de más allá del universo y alimenta las estrellas.";
    albus.notes = "Precio / Consecuencia: Sus Tocados en [[Ilabid]] viven siglos, pero sus cuerpos se convierten en bolsas de arrugas aferradas al poder y al inmovilismo.";

    const dilsec = createNewEntryTemplate("Dílsec’accomol", "PRIMIGENIO", "Los Nueve del Sol Verde");
    dilsec.epithet = "Esencia de Lealtad y Unión";
    dilsec.status = "Confinado en el Sol Verde";
    dilsec.origin = "El Sol Verde";
    dilsec.role = "Primigenio de la Comunión";
    dilsec.faction = "Tocados en comunión";
    dilsec.essence = "Lealtad y Unión";
    dilsec.eraCode = "Dílse";
    dilsec.summary = "Se le representa como una unidad: muchos sosteniéndose entre sí. Sus Tocados pueden unirse en comunión espiritual, aumentando sus aptitudes físicas y percibiendo el estado de ánimo de sus compañeros.";
    dilsec.notes = "Pertenecer → Perderse: En el extremo, pierden su individualidad y se vuelven una mente colmena; si uno muere, todos sienten la herida. Quienes rehúyen la comunión sufren visiones y un vacío existencial.";

    const aisling = createNewEntryTemplate("Aisling’s Baail", "PRIMIGENIO", "Los Nueve del Sol Verde");
    aisling.epithet = "La Dama de Sedas Púrpuras · Silencio y Sueños";
    aisling.status = "Confinada en el Sol Verde";
    aisling.origin = "El Sol Verde";
    aisling.role = "Primigenia Onírica";
    aisling.faction = "Visionarios";
    aisling.essence = "Silencio y Sueños";
    aisling.eraCode = "Brionglóid";
    aisling.summary = "Bella dama en sedas púrpuras con los ojos siempre velados. Sus Tocados pueden vislumbrar fragmentos del pasado, del futuro e incluso de lo que habita más allá de la luz del [[Sol Verde]].";
    aisling.notes = "Precio: Viven debilitados en constantes estados oníricos; abusar del don conduce irremediablemente a la locura al contemplar el exterior del universo.";

    const nimeFis = createNewEntryTemplate("Nime Fis", "PRIMIGENIO", "Los Nueve del Sol Verde");
    nimeFis.epithet = "Primigenio de dotes codiciadas por Ilabid";
    nimeFis.status = "Confinado en el Sol Verde";
    nimeFis.origin = "El Sol Verde";
    nimeFis.role = "Primigenio";
    nimeFis.faction = "Subyugados en [[Ilabid]]";
    nimeFis.essence = "Por detallar";
    nimeFis.summary = "Los Tocados por Nime Fis poseen dotes tan valiosas que los ancianos de [[Ilabid]] los mantienen encerrados en palacios de lujo, privados de libertad real.";

    const solVerde = createNewEntryTemplate("Sol Verde", "LORE", "Cosmología");
    solVerde.epithet = "El corazón gravitatorio y mágico del universo";
    solVerde.status = "Activo en el centro del cosmos";
    solVerde.origin = "Centro del Universo";
    solVerde.role = "Prisión divina y fuente de magia";
    solVerde.faction = "Los Nueve Primigenios";
    solVerde.essence = "Todas las Esencias";
    solVerde.eraCode = "Solus";
    solVerde.summary = "Astro colosal —más grande que galaxias— alrededor del cual orbitan miles de sistemas solares. De él irradia toda la magia del universo y su luz mantiene a raya la nada exterior.";
    solVerde.history = "Creado por [[Albus’Dúlra]] al encerrarse junto a sus hermanos. Cuanto más cerca está un planeta del Sol Verde, más violenta es la magia; a miles de millones de años luz se halla el sistema solar de cuatro planetas donde transcurre la historia.";

    const relatoLaLey = createNewEntryTemplate("La Ley (Capítulo I)", "RELATO", "Arco de Dún");
    relatoLaLey.epithet = "Llegada de Bran a Bahía de Dún";
    relatoLaLey.status = "Borrador avanzado";
    relatoLaLey.origin = "[[Bahía de Dún]]";
    relatoLaLey.role = "Capítulo / Relato";
    relatoLaLey.faction = "[[Bran]]";
    relatoLaLey.essence = "Ninguna";
    relatoLaLey.summary = "La galeaza La Princesa del Amanecer atraca en el puerto envuelto en niebla de [[Bahía de Dún]]. [[Bran]] se despide de la capitana Jezebel y se interna en la ciudad hasta la posada La Balanza del Mártir.";
    relatoLaLey.history = "Escena clave donde se presenta el carácter pragmático de [[Bran]], la geografía amurallada de [[Bahía de Dún]] y el primer encuentro con el posadero Jacopo (Jaco).";

    return [bran, ilabid, dun, penasRojas, albus, dilsec, aisling, nimeFis, solVerde, relatoLaLey];
}

// =========================================
// ALMACENAMIENTO LOCAL + GOOGLE APPS SCRIPT
// =========================================

function normalizeEntries(entries) {
    if (!Array.isArray(entries)) return [];
    entries.forEach(e => {
        if (!e.group) e.group = "General";
        if (!e.canonStatus) e.canonStatus = "Canon Definitivo";
        if (!e.essence) e.essence = "Ninguna";
        if (!e.type) e.type = "GENERAL";
        if (typeof e.showAttributes !== "boolean") {
            e.showAttributes = (e.type === "PERSONAJE" || e.type === "FACCION");
        }
    });
    return entries;
}

function loadAppState() {
    const bucketKey = getStorageBucketKey();
    try {
        const saved = localStorage.getItem(bucketKey);
        if (saved) {
            const parsed = JSON.parse(saved);
            const entries = Array.isArray(parsed.entries) ? normalizeEntries(parsed.entries) : [];
            const sections = Array.isArray(parsed.sections) ? parsed.sections : [];
            let activeEntryId = parsed.activeEntryId || null;
            if (entries.length === 0) activeEntryId = null;
            else if (!activeEntryId || !entries.some(e => e.id === activeEntryId)) activeEntryId = entries[0].id;

            return {
                activeEntryId,
                entries,
                sections,
                updatedAt: parsed.updatedAt || 0
            };
        }
        return { activeEntryId: null, entries: [], sections: [], updatedAt: 0 };
    } catch (error) {
        return { activeEntryId: null, entries: [], sections: [], updatedAt: 0 };
    }
}

let appState = loadAppState();
const urlParams = new URLSearchParams(window.location.search);

function getActiveEntry() {
    if (!appState.entries || appState.entries.length === 0) {
        appState.activeEntryId = null;
        return createNewEntryTemplate("Sin entrada activa");
    }

    const paramId = urlParams.get("id");
    if (paramId) {
        const byParam = appState.entries.find(e => e.id === paramId);
        if (byParam) {
            appState.activeEntryId = byParam.id;
            localStorage.setItem(getStorageBucketKey(), JSON.stringify(appState));
            return byParam;
        }
    }

    let found = appState.entries.find(e => e.id === appState.activeEntryId);
    if (!found) {
        found = appState.entries[0];
        appState.activeEntryId = found.id;
    }
    return found;
}

let currentEntry = getActiveEntry();
