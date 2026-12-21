/* === Folio · Controlador del carrusel Coverflow, paletas y sincronización en la nube === */
(function () {
    const OVERRIDES_KEY = "folio_module_overrides";
    const META_SYNC_KEY = "folio_module_overrides_updated";

    function loadOverrides() {
        try { return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}"); } catch (e) { return {}; }
    }

    function saveOverrides(map, pushToCloud = true) {
        try {
            localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
            localStorage.setItem(META_SYNC_KEY, String(Date.now()));
        } catch (e) {}
        if (pushToCloud) pushOverridesToCloud(map);
    }

    function getSyncUrl() {
        const url = (window.APPS_SCRIPT_SYNC_URL || "").trim();
        if (!url || url.includes("PEGA_AQUI")) return null;
        return url;
    }

    async function pushOverridesToCloud(map) {
        const url = getSyncUrl();
        if (!url) return;
        try {
            await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                    action: "put",
                    changes: [{ key: "folio:module_overrides", value: map, deleted: false }]
                })
            });
        } catch (e) {
            console.warn("No se pudo sincronizar los nombres de módulos:", e);
        }
    }

    async function pullOverridesFromCloud(onUpdate) {
        const url = getSyncUrl();
        if (!url) return;
        try {
            const res = await fetch(url + (url.includes("?") ? "&" : "?") + "action=get&since=0");
            if (!res.ok) return;
            const data = await res.json();
            const records = data.records || data.changes || [];
            const found = records.find((r) => r.key === "folio:module_overrides" && r.value);
            if (found && typeof found.value === "object") {
                localStorage.setItem(OVERRIDES_KEY, JSON.stringify(found.value));
                if (typeof onUpdate === "function") onUpdate(found.value);
            }
        } catch (e) {
            console.warn("No se pudo descargar los nombres de módulos:", e);
        }
    }

    function getGreeting() {
        const h = new Date().getHours();
        if (h < 12) return "Buenos días, Allan";
        if (h < 19) return "Buenas tardes, Allan";
        return "Buenas noches, Allan";
    }

    function initCoverflow() {
        const stage = document.getElementById("coverflow-stage");
        const ambient = document.getElementById("folio-ambient-bg");
        const greetingEl = document.getElementById("folio-greeting-title");
        const enterBtn = document.getElementById("cf-enter-btn");
        const editBtn = document.getElementById("cf-edit-btn");
        const prevBtn = document.getElementById("cf-prev-btn");
        const nextBtn = document.getElementById("cf-next-btn");
        if (!stage || !Array.isArray(window.PERSONAL_MODULES)) return;

        if (greetingEl) greetingEl.textContent = getGreeting();

        const palettes = Array.isArray(window.FOLIO_PALETTES) ? window.FOLIO_PALETTES : [];
        let overrides = loadOverrides();
        let items = [];

        function buildItems(ovMap) {
            return window.PERSONAL_MODULES.map((m) => {
                const ov = ovMap[m.id] || {};
                const pal = ov.paletteId ? palettes.find((p) => p.id === ov.paletteId) : null;
                return {
                    ...m,
                    title: ov.title || m.title,
                    subtitle: ov.subtitle || m.subtitle,
                    badge: ov.badge || m.badge,
                    icon: ov.icon || m.icon,
                    paletteId: ov.paletteId || null,
                    gradient: pal ? pal.gradient : (ov.gradient || m.gradient),
                    glow: pal ? pal.glow : (ov.glow || m.glow)
                };
            });
        }

        items = buildItems(overrides);

        let activeIndex = items.findIndex((m) => m.id === "canon");
        if (activeIndex < 0) activeIndex = Math.floor(items.length / 2);

        const cards = items.map((m, idx) => {
            const el = document.createElement("div");
            el.className = "cf-card";
            el.setAttribute("role", "button");
            el.setAttribute("tabindex", "0");
            el.style.background = m.gradient;
            fillCard(el, m);

            el.addEventListener("click", () => {
                if (idx === activeIndex) openModule(items[idx]);
                else { activeIndex = idx; render(); }
            });
            el.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (idx === activeIndex) openModule(items[idx]);
                    else { activeIndex = idx; render(); }
                }
            });
            stage.appendChild(el);
            return el;
        });

        function fillCard(el, m) {
            el.style.background = m.gradient;
            el.setAttribute("aria-label", `${m.title} — ${m.subtitle}`);
            el.innerHTML = `
                <span class="cf-badge">${m.badge}</span>
                <div class="cf-watermark">${m.icon}</div>
                <div class="cf-ghost-title">${m.title}</div>
                <div class="cf-footer">
                    <h2 class="cf-title">${m.title}</h2>
                    <p class="cf-subtitle">${m.subtitle}</p>
                </div>
            `;
        }

        function openModule(m) {
            if (!m.href) return;
            if (m.href === "#nuevo-modulo") {
                const modal = document.getElementById("new-module-info-modal");
                if (modal) modal.classList.add("open");
                return;
            }
            window.location.href = m.href;
        }

        function circularOffset(idx, active, total) {
            let diff = idx - active;
            if (diff > total / 2) diff -= total;
            if (diff < -total / 2) diff += total;
            return diff;
        }

        function render() {
            const total = items.length;
            const mobile = window.innerWidth <= 680;
            const step1 = mobile ? 112 : 178;
            const step2 = mobile ? 190 : 322;

            cards.forEach((el, idx) => {
                const offset = circularOffset(idx, activeIndex, total);
                const abs = Math.abs(offset);
                el.classList.toggle("is-active", offset === 0);

                if (offset === 0) {
                    el.style.transform = `translateX(0px) scale(1)`;
                    el.style.zIndex = 10;
                    el.style.opacity = "1";
                    el.style.filter = "brightness(1)";
                } else if (abs === 1) {
                    el.style.transform = `translateX(${offset * step1}px) scale(0.86)`;
                    el.style.zIndex = 7;
                    el.style.opacity = "0.92";
                    el.style.filter = "brightness(0.76)";
                } else if (abs === 2) {
                    el.style.transform = `translateX(${offset * (step2 / 2)}px) scale(0.74)`;
                    el.style.zIndex = 4;
                    el.style.opacity = "0.68";
                    el.style.filter = "brightness(0.55)";
                } else {
                    el.style.transform = `translateX(${offset > 0 ? step2 : -step2}px) scale(0.6)`;
                    el.style.zIndex = 1;
                    el.style.opacity = "0";
                    el.style.filter = "brightness(0.4)";
                }
            });

            const current = items[activeIndex];
            if (ambient && current.glow) ambient.style.background = current.glow;
            if (enterBtn) enterBtn.textContent = `Abrir ${current.title} →`;
        }

        const goPrev = () => { activeIndex = (activeIndex - 1 + items.length) % items.length; render(); };
        const goNext = () => { activeIndex = (activeIndex + 1) % items.length; render(); };

        if (prevBtn) prevBtn.addEventListener("click", goPrev);
        if (nextBtn) nextBtn.addEventListener("click", goNext);
        if (enterBtn) enterBtn.addEventListener("click", () => openModule(items[activeIndex]));

        // Modal de edición de nombre/subtítulo/etiqueta/ícono/paleta
        const editModal = document.getElementById("edit-module-modal");
        const editForm = document.getElementById("edit-module-form");
        const closeEdit = document.getElementById("close-edit-module-modal");
        const cancelEdit = document.getElementById("cancel-edit-module-modal");
        const paletteContainer = document.getElementById("mod-edit-palettes");
        let selectedPaletteId = null;

        function renderPalettes(activeId) {
            if (!paletteContainer) return;
            paletteContainer.innerHTML = palettes.map((p) => `
                <button type="button" class="folio-palette-swatch ${p.id === activeId ? "is-selected" : ""}"
                    data-palette-id="${p.id}" title="${p.name}"
                    style="background:${p.swatch};"></button>
            `).join("");
            paletteContainer.querySelectorAll(".folio-palette-swatch").forEach((btn) => {
                btn.addEventListener("click", () => {
                    selectedPaletteId = btn.dataset.paletteId;
                    paletteContainer.querySelectorAll(".folio-palette-swatch").forEach((b) =>
                        b.classList.toggle("is-selected", b === btn)
                    );
                });
            });
        }

        const openEditModal = () => {
            if (!editModal || !editForm) return;
            const current = items[activeIndex];
            document.getElementById("mod-edit-title").value = current.title;
            document.getElementById("mod-edit-subtitle").value = current.subtitle;
            document.getElementById("mod-edit-badge").value = current.badge;
            document.getElementById("mod-edit-icon").value = current.icon;
            selectedPaletteId = current.paletteId || null;
            renderPalettes(selectedPaletteId);
            editModal.classList.add("open");
        };
        const closeEditModal = () => editModal && editModal.classList.remove("open");

        if (editBtn) editBtn.addEventListener("click", openEditModal);
        if (closeEdit) closeEdit.addEventListener("click", closeEditModal);
        if (cancelEdit) cancelEdit.addEventListener("click", closeEditModal);
        if (editModal) editModal.addEventListener("click", (e) => { if (e.target === editModal) closeEditModal(); });

        if (editForm) {
            editForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const current = items[activeIndex];
                const title = document.getElementById("mod-edit-title").value.trim() || current.title;
                const subtitle = document.getElementById("mod-edit-subtitle").value.trim() || current.subtitle;
                const badge = document.getElementById("mod-edit-badge").value.trim() || current.badge;
                const icon = document.getElementById("mod-edit-icon").value.trim() || current.icon;

                current.title = title;
                current.subtitle = subtitle;
                current.badge = badge;
                current.icon = icon;

                const map = loadOverrides();
                const entry = { title, subtitle, badge, icon };
                if (selectedPaletteId) {
                    const pal = palettes.find((p) => p.id === selectedPaletteId);
                    if (pal) {
                        current.paletteId = pal.id;
                        current.gradient = pal.gradient;
                        current.glow = pal.glow;
                        entry.paletteId = pal.id;
                        entry.gradient = pal.gradient;
                        entry.glow = pal.glow;
                    }
                }
                map[current.id] = entry;
                saveOverrides(map, true);

                fillCard(cards[activeIndex], current);
                render();
                closeEditModal();
                if (typeof showMessage === "function") showMessage(`Módulo actualizado y sincronizado: "${title}"`);
            });
        }

        // Descargar cambios remotos al abrir el portal
        pullOverridesFromCloud((remoteMap) => {
            items = buildItems(remoteMap);
            items.forEach((m, idx) => fillCard(cards[idx], m));
            render();
        });

        window.addEventListener("keydown", (e) => {
            const gateway = document.getElementById("welcome-gateway");
            if (!gateway || gateway.style.display === "none") return;
            if (editModal && editModal.classList.contains("open")) return;
            if (e.key === "ArrowLeft") goPrev();
            if (e.key === "ArrowRight") goNext();
        });

        let touchStartX = 0;
        stage.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
        stage.addEventListener("touchend", (e) => {
            const dx = e.changedTouches[0].screenX - touchStartX;
            if (Math.abs(dx) > 40) (dx < 0 ? goNext : goPrev)();
        }, { passive: true });

        window.addEventListener("resize", render);

        const closeInfo = document.getElementById("close-new-module-info");
        const modalInfo = document.getElementById("new-module-info-modal");
        if (closeInfo && modalInfo) {
            closeInfo.addEventListener("click", () => modalInfo.classList.remove("open"));
            modalInfo.addEventListener("click", (e) => {
                if (e.target === modalInfo) modalInfo.classList.remove("open");
            });
        }

        render();
    }

    document.addEventListener("DOMContentLoaded", initCoverflow);
})();
