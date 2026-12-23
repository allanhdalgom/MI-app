/* === Sincronización por registros con Google Apps Script. Núcleo común. ===
   (Script clásico: comparte el ámbito global con los demás archivos.)

   Cómo funciona:
   - Cada ficha y cada sección es un "registro" con una clave ("entry:ID", "section:ID").
   - El servidor numera cada cambio con una revisión (rev). Este dispositivo recuerda,
     por registro, la rev que vio y un "hash" de su contenido (worldCodex_syncstate).
   - Para saber qué cambió basta comparar el hash actual con el recordado: no hace falta
     avisar desde cada botón de la app. Se suben solo los registros cambiados.
   - Si dos dispositivos editan registros DISTINTOS, se conservan ambos.
     Si editan el MISMO, gana el que llegó primero al servidor y el otro recibe un aviso.
   - Nada depende de los relojes de los dispositivos.
*/

function getSyncEndpoint() {
    if (!syncAdapter) return null;
    const url = (window.APPS_SCRIPT_SYNC_URL || "").trim();
    if (!url || url.includes("PEGA_AQUI")) return null;
    return url;
}

function updateCloudWidgetUI(state = "idle") {
    const widget = document.getElementById("cloud-sync-widget");
    if (!widget) return;

    const endpoint = getSyncEndpoint();
    if (!endpoint) {
        widget.innerHTML = `<span class="roster-group-tag" title="Agrega tu URL en apps-script-config.js">💾 Solo local</span>`;
        return;
    }

    const { text, pending } = syncStatus(state);
    widget.innerHTML = `
        <button type="button" id="manual-cloud-sync-btn" class="cloud-status-pill" title="Haz clic para sincronizar ahora con Google Drive">
            <span class="cloud-dot ${state === "syncing" ? "syncing" : ""} ${pending ? "pending" : ""}"></span>
            <span>${text}</span>
        </button>
    `;

    document.getElementById("manual-cloud-sync-btn")?.addEventListener("click", () => {
        syncNow(true);
    });
}

const lastSyncKey = () => syncStateKey().replace("syncstate", "lastsync");

function syncStatus(state) {
    if (state === "syncing") return { text: "Sincronizando..." };
    const st = getSyncState();
    const pending = st.bootstrapped ? diffLocal(st, localRecordMap()).length : 0;
    if (pending) return { text: `⚠ ${pending} sin subir`, pending };
    const last = Number(localStorage.getItem(lastSyncKey()));
    if (!last) return { text: "☁ Sin sincronizar aún" };
    const date = new Date(last);
    const when = date.toDateString() === new Date().toDateString()
        ? date.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })
        : date.toLocaleDateString("es", { day: "numeric", month: "short" });
    return { text: `☁ Al día · ${when}` };
}

/* ---------- Estado de sincronización de este dispositivo ---------- */
// Cada módulo (y cada cuaderno) lleva su propio estado de sincronización: syncId lo distingue.
const syncStateKey = () => "worldCodex_syncstate" + (syncAdapter && syncAdapter.syncId ? "_" + syncAdapter.syncId : "");
const getSyncState = () => {
    try {
        const s = JSON.parse(localStorage.getItem(syncStateKey()) || "null");
        if (s && s.recs) return s;
    } catch (e) {}
    return { since: 0, bootstrapped: false, recs: {} };
};
const putSyncState = (s) => localStorage.setItem(syncStateKey(), JSON.stringify(s));

function logSync(msg) {
    try { localStorage.setItem("worldCodex_syncLog", new Date().toLocaleString() + " — " + msg); } catch (e) {}
}

function persistState() {
    localStorage.setItem(syncAdapter.storageKey(), JSON.stringify(syncAdapter.getState()));
}

/* ---------- Hash estable de un registro ---------- */
function stableStringify(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
    return "{" + Object.keys(v).filter(k => v[k] !== undefined).sort()
        .map(k => JSON.stringify(k) + ":" + stableStringify(v[k])).join(",") + "}";
}
function hashOf(v) {
    const s = stableStringify(v);
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 2654435761);
        h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + "." + s.length;
}

function localRecordMap() {
    const map = {};
    syncAdapter.listRecords().forEach(r => { map[r.key] = r.data; });
    return map;
}

/* Registros que cambiaron en este dispositivo desde la última sincronización */
function diffLocal(st, local) {
    const changes = [];
    Object.keys(local).forEach(key => {
        const known = st.recs[key];
        if (!known || known.hash !== hashOf(local[key])) {
            changes.push({ key, baseRev: known ? known.rev : 0, data: local[key] });
        }
    });
    Object.keys(st.recs).forEach(key => {
        if (!(key in local)) changes.push({ key, baseRev: st.recs[key].rev, deleted: true });
    });
    return changes;
}

async function callServer(endpoint, body, since) {
    let res;
    if (body) {
        res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(body)
        });
    } else {
        res = await fetch(endpoint + (endpoint.includes("?") ? "&" : "?") + "since=" + since, { cache: "no-store" });
    }
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || "Error del servidor");
    if (!json.records) throw new Error("El servidor no es la versión nueva: vuelve a implementar el script.");
    return json;
}

/* Un ciclo completo: subir lo cambiado + bajar lo nuevo. Devuelve cuántos registros llegaron. */
async function syncCycle(manual) {
    const endpoint = getSyncEndpoint();
    const st = getSyncState();
    let local = localRecordMap();

    let changes = st.bootstrapped ? diffLocal(st, local) : [];

    // Protección: si este dispositivo quedó vacío pero Drive tenía datos, no se borra Drive sin preguntar.
    const deletions = changes.filter(c => c.deleted).length;
    const known = Object.keys(st.recs).length;
    if (deletions > 0 && deletions === known && known >= 3) {
        const ok = typeof confirm === "function" &&
            confirm("Este dispositivo no tiene ninguna ficha ni sección.\n¿Borrar también TODO en Google Drive?\n\n(Cancelar = volver a descargar lo de Drive)");
        if (!ok) {
            putSyncState({ since: 0, bootstrapped: false, recs: {} });
            logSync("cuaderno vacío detectado: se restaura desde Drive");
            return syncCycle(manual);
        }
    }

    const res = changes.length
        ? await callServer(endpoint, { since: st.since, changes })
        : await callServer(endpoint, null, st.since);

    // 1) Registros nuestros que el servidor aceptó
    const acceptedKeys = new Set();
    (res.accepted || []).forEach(a => {
        acceptedKeys.add(a.key);
        const sent = changes.find(c => c.key === a.key);
        if (sent && sent.deleted) delete st.recs[a.key];
        else if (sent) st.recs[a.key] = { rev: a.rev, hash: hashOf(sent.data) };
    });

    // 2) Registros que llegan de Drive (conflictos + cambios de otros dispositivos)
    const conflictKeys = new Set((res.conflicts || []).map(c => c.key));
    const incoming = {};
    [...(res.conflicts || []), ...(res.records || [])].forEach(r => {
        if (acceptedKeys.has(r.key)) return;
        if (syncAdapter.owns && !syncAdapter.owns(r.key)) return; // registros de otros módulos/cuadernos
        if (!incoming[r.key] || r.rev > incoming[r.key].rev) incoming[r.key] = r;
    });

    const upserts = [], deletes = [];
    let backedUp = false;
    Object.values(incoming).forEach(r => {
        const cur = local[r.key];
        const known = st.recs[r.key];
        const pendingLocal = cur !== undefined && (!known || hashOf(cur) !== known.hash);

        if (!st.bootstrapped) {
            // Primera vez en este dispositivo: lo igual se adopta; lo distinto, gana Drive (con copia de seguridad).
            if (cur !== undefined && !r.deleted && hashOf(cur) === hashOf(r.data)) {
                st.recs[r.key] = { rev: r.rev, hash: hashOf(cur) };
                return;
            }
            if (cur !== undefined && !backedUp) {
                try { localStorage.setItem("worldCodex_backup_premigration", JSON.stringify(syncAdapter.getState())); } catch (e) {}
                backedUp = true;
            }
        } else if (pendingLocal && !conflictKeys.has(r.key)) {
            return; // se editó mientras sincronizaba: se resuelve en el próximo ciclo
        }

        if (r.deleted) { deletes.push(r.key); delete st.recs[r.key]; }
        else { upserts.push({ key: r.key, data: r.data }); st.recs[r.key] = { rev: r.rev, hash: null }; }
    });

    if (upserts.length || deletes.length) {
        syncAdapter.applyRecords(upserts, deletes);
        persistState();
        const after = localRecordMap();
        upserts.forEach(u => {
            if (u.key in after) st.recs[u.key].hash = hashOf(after[u.key]);
            else delete st.recs[u.key];
        });
    }

    st.since = Math.max(st.since, Number(res.rev) || 0);
    st.bootstrapped = true;
    putSyncState(st);

    const received = upserts.length + deletes.length;
    if (received) syncAdapter.refresh();

    if ((res.conflicts || []).length) {
        showMessage("Algunos cambios chocaron con ediciones más nuevas de otro dispositivo; se conservó la versión de Drive.", true);
        logSync(`conflicto en ${res.conflicts.length} registro(s)`);
    } else if (backedUp) {
        showMessage("Primera sincronización: se descargó lo de Drive (copia previa guardada en este dispositivo).");
        logSync("primera sincronización con diferencias");
    } else if (received) {
        showMessage("☁ Actualizado desde Google Drive");
        logSync(`bajada aplicada (${received} registros)`);
    } else if (changes.length) {
        logSync(`subida correcta (${changes.length} registros)`);
    } else if (manual) {
        showMessage("☁ Ya estás al día con Drive");
    }
    return received;
}

let isSyncing = false, syncAgain = false;
async function syncNow(manual = false) {
    if (!getSyncEndpoint()) return;
    if (navigator.onLine === false) {
        logSync("sin conexión: los cambios se subirán al volver internet");
        updateCloudWidgetUI("idle");
        if (manual) showMessage("Sin conexión: tus cambios se guardan aquí y se subirán al volver internet.", true);
        return;
    }
    if (isSyncing) { syncAgain = true; return; }
    isSyncing = true;
    try {
        let rounds = 0;
        do {
            syncAgain = false;
            updateCloudWidgetUI("syncing");
            await syncCycle(manual);
            // ¿quedaron cambios locales pendientes (p. ej. editados durante la subida)?
            if (diffLocal(getSyncState(), localRecordMap()).length) syncAgain = true;
        } while (syncAgain && ++rounds < 5);
        localStorage.setItem(lastSyncKey(), String(Date.now()));
    } catch (err) {
        console.error("Error de sincronización:", err);
        logSync("ERROR: " + err.message);
        showMessage("No se pudo sincronizar con Drive: " + err.message, true);
    } finally {
        isSyncing = false;
        updateCloudWidgetUI("idle");
    }
}

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncNow(false);
});
window.addEventListener("online", () => syncNow(false));

function saveData(customMessage = "¡Cambios guardados!") {
    syncAdapter.getState().updatedAt = Date.now();
    try {
        persistState();
        if (customMessage) showMessage(customMessage);
    } catch (error) {
        showMessage("Memoria local llena: usa URLs para imágenes o exporta un respaldo .json.", true);
    }
    syncNow(false);
}
