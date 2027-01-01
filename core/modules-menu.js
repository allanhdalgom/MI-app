/* === Menú modular de Folio === */
window.PERSONAL_MODULES = [
    {
        id: "canon",
        title: "Sol Verde",
        subtitle: "Compendio del libro",
        badge: "MUNDO",
        href: "index.html?universe=canon",
        gradient: "linear-gradient(155deg, #1b3d2f 0%, #2e5a44 48%, #0f1f18 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(46, 90, 68, 0.72), rgba(14, 22, 20, 0.96) 72%)",
        icon: "☀️"
    },
    {
        id: "free",
        title: "Ideas Libres",
        subtitle: "Relatos y notas",
        badge: "ESCRITURA",
        href: "index.html?universe=free",
        gradient: "linear-gradient(155deg, #3c1e26 0%, #7c2f3b 50%, #1a0d11 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(124, 47, 59, 0.68), rgba(18, 13, 16, 0.96) 72%)",
        icon: "❖"
    },
    {
        id: "reads",
        title: "Lecturas",
        subtitle: "Biblioteca personal",
        badge: "LIBROS",
        href: "lecturas.html",
        gradient: "linear-gradient(155deg, #182117 0%, #344430 48%, #0d120c 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(72, 92, 62, 0.68), rgba(12, 16, 11, 0.96) 72%)",
        icon: "📖"
    },
    {
        id: "games",
        title: "Videojuegos",
        subtitle: "Jugando y pendientes",
        badge: "OCIO",
        href: "juegos.html",
        gradient: "linear-gradient(155deg, #1b2838 0%, #325573 48%, #0f1722 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(50, 85, 115, 0.72), rgba(12, 18, 26, 0.96) 72%)",
        icon: "🎮"
    },
    {
        id: "movies",
        title: "Películas",
        subtitle: "Vistas y pendientes",
        badge: "OCIO",
        href: "peliculas.html",
        gradient: "linear-gradient(155deg, #14110f 0%, #7a1f30 50%, #100c0c 100%)",
        glow: "radial-gradient(circle at 50% 45%, #7a1f30, #0e0c0d 72%)",
        icon: "🎬"
    },
    {
        id: "series",
        title: "Series",
        subtitle: "Temporadas y episodios",
        badge: "OCIO",
        href: "series.html",
        gradient: "linear-gradient(155deg, #14110f 0%, #1c655d 50%, #100c0c 100%)",
        glow: "radial-gradient(circle at 50% 45%, #1c655d, #0e0c0d 72%)",
        icon: "📺"
    },
    {
        id: "graph",
        title: "Grafo",
        subtitle: "Mapa de conexiones",
        badge: "CONEXIONES",
        href: "grafo.html",
        gradient: "linear-gradient(155deg, #272219 0%, #5a4b32 48%, #14110c 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(114, 92, 54, 0.65), rgba(16, 13, 9, 0.96) 72%)",
        icon: "◎"
    },
    {
        id: "editor",
        title: "Editor",
        subtitle: "Fichas y respaldo",
        badge: "SISTEMA",
        href: "admin.html",
        gradient: "linear-gradient(155deg, #27222b 0%, #4b4156 50%, #141217 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(75, 65, 86, 0.65), rgba(14, 13, 17, 0.96) 72%)",
        icon: "✎"
    },
    {
        id: "notes",
        title: "Escritorio",
        subtitle: "Notas, diario e ideas",
        badge: "CUADERNO",
        href: "notas.html",
        gradient: "linear-gradient(155deg, #213629 0%, #3d5a46 48%, #151d17 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(61, 90, 70, 0.7), rgba(16, 20, 17, 0.96) 72%)",
        icon: "✒"
    },
    {
        id: "new-mod",
        title: "Próximo",
        subtitle: "Añadir nuevo módulo",
        badge: "EXTENSIÓN",
        href: "#nuevo-modulo",
        gradient: "linear-gradient(155deg, #1f2428 0%, #343d44 50%, #111417 100%)",
        glow: "radial-gradient(circle at 50% 45%, rgba(52, 61, 68, 0.65), rgba(13, 16, 19, 0.96) 72%)",
        icon: "+"
    }
];

/* Paletas predefinidas para personalizar cualquier tarjeta */
window.FOLIO_PALETTES = [
    { id: "forest", name: "Bosque", swatch: "#2e5a44", gradient: "linear-gradient(155deg, #1b3d2f 0%, #2e5a44 48%, #0f1f18 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(46, 90, 68, 0.72), rgba(14, 22, 20, 0.96) 72%)" },
    { id: "olive", name: "Rueda", swatch: "#485c3e", gradient: "linear-gradient(155deg, #182117 0%, #344430 48%, #0d120c 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(72, 92, 62, 0.68), rgba(12, 16, 11, 0.96) 72%)" },
    { id: "crimson", name: "Carmesí", swatch: "#7c2f3b", gradient: "linear-gradient(155deg, #3c1e26 0%, #7c2f3b 50%, #1a0d11 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(124, 47, 59, 0.68), rgba(18, 13, 16, 0.96) 72%)" },
    { id: "slate", name: "Acero", swatch: "#325573", gradient: "linear-gradient(155deg, #1b2838 0%, #325573 48%, #0f1722 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(50, 85, 115, 0.72), rgba(12, 18, 26, 0.96) 72%)" },
    { id: "bronze", name: "Bronce", swatch: "#725c36", gradient: "linear-gradient(155deg, #272219 0%, #5a4b32 48%, #14110c 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(114, 92, 54, 0.65), rgba(16, 13, 9, 0.96) 72%)" },
    { id: "plum", name: "Ciruela", swatch: "#4b4156", gradient: "linear-gradient(155deg, #27222b 0%, #4b4156 50%, #141217 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(75, 65, 86, 0.65), rgba(14, 13, 17, 0.96) 72%)" },
    { id: "obsidian", name: "Obsidiana", swatch: "#343d44", gradient: "linear-gradient(155deg, #1f2428 0%, #343d44 50%, #111417 100%)", glow: "radial-gradient(circle at 50% 45%, rgba(52, 61, 68, 0.65), rgba(13, 16, 19, 0.96) 72%)" }
];
