/* Folio · motor común de Videojuegos, Películas y Series. Cada página define <body data-kind>. */
const KINDS = {
    games: { store: "folio_games", list: "games", prefix: "game:", param: "game", icon: "🎮", one: "videojuego", title: "Videojuegos", extra: "Plataforma", st: ["Jugando", "Completado", "Pendiente", "Abandonado"] },
    movies: { store: "folio_movies", list: "items", prefix: "movie:", param: "movie", icon: "🎬", one: "película", title: "Películas", extra: "Director", st: ["Vista", "Pendiente", "Favorita", "Abandonada"] },
    series: { store: "folio_series", list: "items", prefix: "series:", param: "serie", icon: "📺", one: "serie", title: "Series", extra: "Plataforma", st: ["Viendo", "Terminada", "Pendiente", "Abandonada"] }
};
const KIND = document.body.dataset.kind, C = KINDS[KIND];
const $ = (id) => document.getElementById(id);
const esc = escapeHtml;
const url = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const state = (() => {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(C.store)) || {}; } catch (e) {}
    return { [C.list]: Array.isArray(d[C.list]) ? d[C.list] : [], updatedAt: Number(d.updatedAt) || 0 };
})();
const all = () => state[C.list].filter((x) => !x.deleted);
const find = (id) => all().find((x) => x.id === id);
const yearOf = (x) => String(x.year || "Sin año");
const byOrder = (a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || (b.updatedAt || 0) - (a.updatedAt || 0);
const group = (y) => all().filter((x) => yearOf(x) === y).sort(byOrder);
const rated = (x) => x.rating !== "" && x.rating != null && !isNaN(x.rating);
const stars = (x) => (rated(x) ? `★ ${String(x.rating).replace(".", ",")}` : "");
const progress = (x) => (KIND === "series" && (x.season || x.episode) ? `T${x.season || 1} · E${x.episode || 0}` : "");
const cover = (x) => `<div class="cover"><span>${C.icon}</span>${url(x.cover) ? `<img src="${esc(x.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</div>`;

document.body.insertAdjacentHTML("afterbegin", `
<div class="wrap">
 <header class="navbar"><a href="index.html?switch=portal" class="brand">✦ FOLIO</a>
  <nav class="nav-links"><button type="button" class="nav-admin-link" onclick="openFolioGlobalSearch()">🔍 Buscar</button>
  <a href="index.html?switch=portal" class="nav-admin-link">← Menú</a><div id="cloud-sync-widget"></div></nav></header>
 <nav class="tabs">${Object.entries({ games: "juegos", movies: "peliculas", series: "series" }).map(([k, p]) => `<a href="${p}.html" ${k === KIND ? 'aria-current="page"' : ""}>${KINDS[k].icon} ${KINDS[k].title}</a>`).join("")}</nav>
 <main><h1>${C.title}</h1><div id="show"></div><div id="stats"></div>
  <div class="tools"><button type="button" id="new" class="main-btn">+ Añadir ${C.one}</button>
   <input type="search" id="q" placeholder="Buscar..." aria-label="Buscar">
   <select id="fy" aria-label="Año"></select>
   <select id="fs" aria-label="Estado"><option value="">Todos los estados</option>${C.st.map((s) => `<option>${s}</option>`).join("")}</select>
   <button type="button" id="view"></button><button type="button" id="export">⇩ Exportar</button></div>
  <div id="list"></div></main>
</div>
<dialog id="detail"></dialog>
<dialog id="edit"><form id="form">
 <h2 id="form-title"></h2>
 <label>Título<input name="title" required></label>
 <label>${C.extra}<input name="platform"></label>
 <label>Año<input name="year" type="number" min="1880" max="2100"></label>
 <label>Estado<select name="status">${C.st.map((s) => `<option>${s}</option>`).join("")}</select></label>
 ${KIND === "series" ? '<label>Temporada<input name="season" type="number" min="1"></label><label>Episodio<input name="episode" type="number" min="0"></label>' : ""}
 <label>Nota (0 a 10)<input name="rating" inputmode="decimal" pattern="\\s*(10([.,]0)?|[0-9]([.,][0-9])?)\\s*"></label>
 <label>Portada (enlace de imagen)<input name="cover" type="url"></label>
 <label>Notas<textarea name="notes" rows="3"></textarea></label>
 <div class="row"><button class="main-btn">Guardar</button><button type="button" data-close>Cancelar</button></div>
</form></dialog>
<div id="save-message" class="save-message" role="status"></div>`);

function render() {
    const years = [...new Set(all().map(yearOf))].sort((a, b) => (parseInt(b) || 0) - (parseInt(a) || 0));
    const fy = $("fy").value;
    $("fy").innerHTML = `<option value="">Todos los años</option>` + years.map((y) => `<option>${esc(y)}</option>`).join("");
    $("fy").value = years.includes(fy) ? fy : "";
    const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = norm($("q").value.trim()), fs = $("fs").value;
    const ok = (x) => (!fs || x.status === fs) && norm(`${x.title} ${x.platform} ${x.year}`).includes(q);
    const r = all().filter(rated);
    const nums = [["Total", all().length], [C.st[0], all().filter((x) => x.status === C.st[0]).length], [C.st[1], all().filter((x) => x.status === C.st[1]).length],
        ["Promedio", r.length ? (r.reduce((s, x) => s + Number(x.rating), 0) / r.length).toFixed(1).replace(".", ",") : "—"]];
    $("stats").innerHTML = nums.map(([l, n]) => `<div><b>${n}</b><span>${l}</span></div>`).join("");

    let featured = null;
    $("list").innerHTML = years.filter((y) => !$("fy").value || y === $("fy").value).map((y) => {
        const g = group(y), shown = g.filter(ok);
        if (!shown.length) return "";
        featured ||= shown.find((x) => x.status === C.st[0]) || shown[0];
        return `<section><h3>${esc(y)} <small>${shown.length}</small></h3><div class="shelf">${shown.map((x) => `
<article class="card" draggable="true" data-id="${esc(x.id)}">
 <button type="button" class="open" data-act="open">${cover(x)}<strong>${esc(x.title)}</strong></button>
 <p><span class="badge">${esc(x.status)}</span> <span>${stars(x)}</span></p>
 <p class="sub">${esc([x.platform, progress(x)].filter(Boolean).join(" · "))}</p>
 <div class="row">
  <button type="button" data-act="-1" aria-label="Mover antes" ${g[0].id === x.id ? "disabled" : ""}>←</button>
  <button type="button" data-act="1" aria-label="Mover después" ${g[g.length - 1].id === x.id ? "disabled" : ""}>→</button>
  <button type="button" data-act="edit" aria-label="Editar">✎</button>
  ${KIND === "series" ? '<button type="button" data-act="next" aria-label="Sumar un episodio">+1 ep</button>' : ""}
 </div></article>`).join("")}</div></section>`;
    }).join("") || `<p class="empty">${all().length ? "Nada coincide con tu búsqueda." : `Aún no hay nada aquí. Pulsa «+ Añadir ${C.one}».`}</p>`;

    $("show").innerHTML = featured ? `<button type="button" class="feat" data-id="${esc(featured.id)}" data-act="open">${cover(featured)}<span><span class="badge">${esc(featured.status)}</span><b>${esc(featured.title)}</b><em>${esc([featured.year, featured.platform, progress(featured), stars(featured)].filter(Boolean).join(" · "))}</em></span></button>` : "";
}

function commit(msg) { saveData(msg); render(); }

function move(id, to) {
    const x = find(id);
    if (!x) return;
    const g = group(yearOf(x)), from = g.indexOf(x);
    const target = typeof to === "number" ? from + to : g.findIndex((i) => i.id === to);
    if (target < 0 || target >= g.length || target === from) return;
    g.splice(target, 0, g.splice(from, 1)[0]);
    g.forEach((i, n) => { i.order = n; });
    commit("Orden actualizado");
}

function openDetail(id) {
    const x = find(id);
    if (!x) return;
    $("detail").innerHTML = `${cover(x)}<div><span class="badge">${esc(x.status)}</span> ${stars(x)}<h2>${esc(x.title)}</h2>
<p class="sub">${esc([x.year, x.platform, progress(x)].filter(Boolean).join(" · "))}</p><p class="notes">${esc(x.notes || "Sin notas todavía.")}</p>
<div class="row" data-id="${esc(x.id)}"><button type="button" class="main-btn" data-act="edit">✎ Editar</button><button type="button" data-act="del">🗑 Eliminar</button><button type="button" data-close>Cerrar</button></div></div>`;
    $("detail").showModal();
}

function openForm(id) {
    const x = find(id), f = $("form");
    f.reset();
    f.dataset.id = x ? x.id : "";
    $("form-title").textContent = `${x ? "Editar" : "Añadir"} ${C.one}`;
    if (x) [...f.elements].forEach((el) => { if (el.name) el.value = x[el.name] ?? ""; });
    $("edit").showModal();
}

document.addEventListener("click", (e) => {
    if (e.target.matches("dialog") || e.target.closest("[data-close]")) return e.target.closest("dialog").close();
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const id = b.closest("[data-id]").dataset.id, act = b.dataset.act;
    if (act === "open") openDetail(id);
    else if (act === "edit") { $("detail").close(); openForm(id); }
    else if (act === "del") {
        if (!confirm("¿Eliminar definitivamente?")) return;
        state[C.list] = state[C.list].filter((x) => x.id !== id);
        $("detail").close();
        commit("Eliminado");
    } else if (act === "next") {
        const x = find(id);
        Object.assign(x, { season: x.season || "1", episode: String(Number(x.episode || 0) + 1), status: C.st[0], updatedAt: Date.now() });
        commit(`${x.title}: ${progress(x)}`);
    } else move(id, Number(act));
});

let dragged = null;
document.addEventListener("dragstart", (e) => { dragged = e.target.closest?.(".card")?.dataset.id; if (dragged) e.dataTransfer.setData("text/plain", dragged); });
document.addEventListener("dragover", (e) => { if (dragged && e.target.closest(".card")) e.preventDefault(); });
document.addEventListener("drop", (e) => { const c = e.target.closest(".card"); if (dragged && c) { e.preventDefault(); move(dragged, c.dataset.id); } });
document.addEventListener("dragend", () => { dragged = null; });

function setView(grid) {
    document.body.classList.toggle("grid-view", grid);
    $("view").textContent = grid ? "Ver en fila" : "Ver en cuadrícula";
    localStorage.setItem(`folio_${KIND}_view`, grid ? "grid" : "row");
}

registerModule({
    name: KIND,
    init() {
        $("new").onclick = () => openForm();
        $("q").oninput = $("fy").onchange = $("fs").onchange = render;
        $("view").onclick = () => setView(!document.body.classList.contains("grid-view"));
        $("export").onclick = () => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
            a.download = `${C.title.toLowerCase()}-${new Date().toLocaleDateString("sv")}.json`;
            a.click();
        };
        $("form").onsubmit = (e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.target));
            Object.keys(d).forEach((k) => { d[k] = d[k].trim(); });
            d.rating = d.rating.replace(",", ".");
            let x = find(e.target.dataset.id);
            const isNew = !x;
            if (isNew) state[C.list].push(x = { id: `${KIND[0]}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` });
            if (isNew || yearOf(x) !== yearOf(d)) x.order = Math.min(0, ...group(yearOf(d)).map((i) => i.order || 0)) - 1;
            Object.assign(x, d, { updatedAt: Date.now() });
            $("edit").close();
            commit(isNew ? "Añadido" : "Actualizado");
        };
        setView(localStorage.getItem(`folio_${KIND}_view`) === "grid");
        render();
        const wanted = new URLSearchParams(location.search).get(C.param);
        if (wanted) openDetail(wanted);
    },
    sync: {
        syncId: KIND,
        owns: (key) => key.startsWith(C.prefix),
        storageKey: () => C.store,
        getState: () => state,
        listRecords: () => state[C.list].map((x) => ({ key: C.prefix + x.id, data: x })),
        applyRecords(upserts, deletes) {
            const drop = new Set([...deletes, ...upserts.map((u) => u.key)].map((k) => k.slice(C.prefix.length)));
            state[C.list] = state[C.list].filter((x) => !drop.has(x.id)).concat(upserts.map((u) => u.data));
        },
        refresh: render
    }
});
