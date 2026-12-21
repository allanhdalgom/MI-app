/*=== Compendio · ficha individual (entry.html). ===
   (Parte de World Codex. Script clásico: comparte el ámbito global con los demás archivos;
   el orden de carga está en los HTML.) */

// =========================================
// 3. FICHA INDIVIDUAL (entry.html)
// =========================================

function initEntryPage() {
    if (!document.getElementById("entry-name")) return;

    if (appState.entries.length === 0) {
        window.location.href = buildPageUrl("index.html");
        return;
    }

    document.title = `${currentEntry.name} | World Codex`;

    const secMeta = getSectionMeta(currentEntry.type);
    const backLink = document.getElementById("back-to-section-link");
    const heroBackBtn = document.getElementById("hero-back-section-btn");
    if (backLink) {
        backLink.href = buildPageUrl("section.html", { type: currentEntry.type });
        backLink.textContent = `← ${secMeta.name}`;
    }
    if (heroBackBtn) {
        heroBackBtn.href = buildPageUrl("section.html", { type: currentEntry.type });
        heroBackBtn.textContent = `← Ver todos en ${secMeta.name}`;
    }

    const editUrl = buildPageUrl("admin.html", { id: currentEntry.id });
    document.getElementById("nav-edit-this-link")?.setAttribute("href", editUrl);
    document.getElementById("hero-edit-btn")?.setAttribute("href", editUrl);

    document.getElementById("entry-type-label").textContent = secMeta.name.toUpperCase();
    document.getElementById("entry-group-badge").textContent = `🗂 ${currentEntry.group || "General"}`;
    document.getElementById("entry-canon-badge").textContent = currentEntry.canonStatus || "Canon Definitivo";
    document.getElementById("entry-status-badge").textContent = currentEntry.status || "Activo";
    document.getElementById("entry-name").textContent = currentEntry.name;
    document.getElementById("entry-epithet").textContent = currentEntry.epithet || "Sin epíteto";

    document.getElementById("entry-origin").innerHTML = formatWikiText(currentEntry.origin || "—");
    document.getElementById("entry-role").innerHTML = formatWikiText(currentEntry.role || "—");
    document.getElementById("entry-faction").innerHTML = formatWikiText(currentEntry.faction || "—");
    document.getElementById("entry-essence").innerHTML = formatWikiText(currentEntry.essence || "Ninguna");

    const emblemImg = document.getElementById("entry-emblem");
    if (emblemImg) {
        emblemImg.src = currentEntry.emblem?.trim() ? currentEntry.emblem.trim() : getDefaultEmblem();
        emblemImg.onerror = function() { this.onerror = null; this.src = getDefaultEmblem(); };
    }

    const portraitImg = document.getElementById("entry-portrait");
    if (portraitImg) {
        portraitImg.src = currentEntry.portrait?.trim() ? currentEntry.portrait.trim() : getDefaultPortrait(currentEntry.type);
        portraitImg.onerror = function() { this.onerror = null; this.src = getDefaultPortrait(currentEntry.type); };
    }

    document.getElementById("portrait-code-tag").textContent = currentEntry.eraCode || "✦";
    document.getElementById("hero-watermark").textContent = currentEntry.eraCode || "✦";

    const journeyBar = document.getElementById("journey-bar");
    const journeyList = document.getElementById("journey-list");
    if (journeyBar && journeyList) {
        const locations = [];
        (currentEntry.timeline || []).forEach(ev => {
            const loc = (ev.location || "").trim();
            if (loc && locations[locations.length - 1] !== loc) locations.push(loc);
        });
        if (locations.length > 0) {
            journeyBar.style.display = "flex";
            journeyList.innerHTML = locations.map(l => `<span>${formatWikiText(l)}</span>`).join(`<span class="journey-arrow">→</span>`);
        } else {
            journeyBar.style.display = "none";
        }
    }

    document.getElementById("entry-summary").innerHTML = currentEntry.summary?.trim()
        ? formatWikiText(currentEntry.summary)
        : "Aún no se ha redactado esta sección.";

    document.getElementById("entry-history").innerHTML = currentEntry.history?.trim()
        ? formatWikiText(currentEntry.history)
        : "Aún no se ha redactado esta sección.";

    document.getElementById("entry-notes").innerHTML = currentEntry.notes?.trim()
        ? formatWikiText(currentEntry.notes)
        : "Sin notas al margen todavía.";

    const attrSection = document.getElementById("attributes");
    if (attrSection) {
        attrSection.style.display = currentEntry.showAttributes ? "block" : "none";
    }

    if (currentEntry.showAttributes) {
        const attrs = currentEntry.attributes || [];
        attrs.forEach((attr, idx) => {
            const numEl = document.getElementById(`attr-${idx + 1}-val`);
            const lblEl = document.getElementById(`attr-${idx + 1}-label`);
            if (numEl) numEl.textContent = attr.value;
            if (lblEl) lblEl.textContent = attr.name.toUpperCase();
        });

        const barsContainer = document.getElementById("attribute-bars-container");
        if (barsContainer) {
            barsContainer.innerHTML = attrs.map(attr => `
                <div class="attr-bar-row">
                    <div class="attr-bar-meta">
                        <span>${escapeHtml(attr.name)}</span>
                        <span>${attr.value} / 100</span>
                    </div>
                    <div class="attr-bar-track">
                        <div class="attr-bar-fill" style="width: ${Math.min(100, Math.max(0, Number(attr.value) || 0))}%"></div>
                    </div>
                </div>
            `).join("");
        }
    }

    renderEntryGallery();
    renderEntryTimeline();
    renderEntryHonors();
}

function renderEntryGallery() {
    const container = document.getElementById("gallery-container");
    if (!container) return;

    const refs = currentEntry.references || [];
    if (refs.length === 0) {
        container.innerHTML = `<p style="color: var(--muted);">Aún no hay mapas o imágenes de referencia en este tablero. Añádelas desde <strong>✎ Editar esta hoja</strong>.</p>`;
        return;
    }

    container.innerHTML = refs.map((ref, index) => `
        <div class="gallery-card">
            <div class="gallery-img-wrapper" data-ref-index="${index}">
                <img src="${ref.src}" alt="${escapeHtml(ref.title)}" onerror="this.onerror=null; this.src=getDefaultPortrait();">
                <span class="gallery-category-badge">${escapeHtml(ref.category || "Referencia")}</span>
            </div>
            <div class="gallery-card-body">
                <h3>${escapeHtml(ref.title)}</h3>
                <p>${escapeHtml(ref.caption || "Sin nota al pie.")}</p>
                <button type="button" class="delete-trophy" data-del-ref="${index}">Quitar imagen</button>
            </div>
        </div>
    `).join("");

    container.onclick = (e) => {
        const imgWrapper = e.target.closest("[data-ref-index]");
        if (imgWrapper) {
            const ref = currentEntry.references[Number(imgWrapper.dataset.refIndex)];
            if (ref) {
                document.getElementById("lightbox-img").src = ref.src;
                document.getElementById("lightbox-title").textContent = ref.title;
                document.getElementById("lightbox-desc").textContent = `${ref.category} — ${ref.caption || ""}`;
                document.getElementById("lightbox-modal").classList.add("open");
            }
        }
        const delRef = e.target.closest("[data-del-ref]")?.dataset.delRef;
        if (delRef !== undefined) {
            currentEntry.references.splice(Number(delRef), 1);
            saveData("Imagen eliminada");
            renderEntryGallery();
        }
    };

    document.getElementById("close-lightbox-btn")?.addEventListener("click", () => {
        document.getElementById("lightbox-modal").classList.remove("open");
    });
    document.getElementById("lightbox-modal")?.addEventListener("click", (e) => {
        if (e.target.id === "lightbox-modal") e.target.classList.remove("open");
    });
}

function renderEntryTimeline() {
    const container = document.getElementById("timeline-container");
    if (!container) return;

    const events = currentEntry.timeline || [];
    if (events.length === 0) {
        container.innerHTML = `<p style="color: var(--muted);">Aún no hay eventos registrados.</p>`;
        return;
    }

    container.innerHTML = events.map((ev, idx) => `
        <div class="season-card">
            <span class="timeline-era-badge">${escapeHtml(ev.year)} · ${escapeHtml(ev.impact || "Hito")}</span>
            <h3>${escapeHtml(ev.title)}</h3>
            <div class="season-stats">📍 ${formatWikiText(ev.location)}</div>
            <p class="timeline-desc">${formatWikiText(ev.description)}</p>
            <div><button type="button" class="delete-trophy" data-del-event="${idx}">Eliminar</button></div>
        </div>
    `).join("");

    container.onclick = (e) => {
        const idx = e.target.closest("[data-del-event]")?.dataset.delEvent;
        if (idx !== undefined) {
            currentEntry.timeline.splice(Number(idx), 1);
            saveData("Evento eliminado");
            renderEntryTimeline();
        }
    };
}

function renderEntryHonors() {
    const container = document.getElementById("honors-container");
    if (!container) return;

    const honors = currentEntry.honors || [];
    if (honors.length === 0) {
        container.innerHTML = `<p style="color: var(--muted);">Aún no hay títulos, hazañas o posesiones registradas.</p>`;
        return;
    }

    container.innerHTML = honors.map((h, idx) => {
        const iconSrc = h.image?.trim() ? h.image.trim() : getDefaultHonorIcon();
        return `
            <div class="trophy-card">
                <img src="${iconSrc}" alt="${escapeHtml(h.name)}" class="trophy-image" onerror="this.onerror=null; this.src=getDefaultHonorIcon();">
                <h3>${escapeHtml(h.name)}</h3>
                <p class="trophy-years-list">${escapeHtml(h.year)}</p>
                <p class="trophy-clubs-list">${formatWikiText(h.context)}</p>
                <button type="button" class="delete-trophy" data-del-honor="${idx}">Eliminar</button>
            </div>
        `;
    }).join("");

    container.onclick = (e) => {
        const idx = e.target.closest("[data-del-honor]")?.dataset.delHonor;
        if (idx !== undefined) {
            currentEntry.honors.splice(Number(idx), 1);
            saveData("Registro eliminado");
            renderEntryHonors();
        }
    };
}
