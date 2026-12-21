/* === Registro de módulos ===
   Cada módulo (compendio, notas, diario…) se registra con registerModule({...}).
   Un módulo puede ofrecer:
     name   → nombre
     init() → se ejecuta al abrir la página
     sync   → "adaptador" para que el núcleo guarde y sincronice sus datos por registros:
        syncId                     (opcional) nombre del estado de sincronización; vacío = el del compendio
        owns(key)                  true si ese registro de Drive es de este módulo (los demás se ignoran)
        storageKey()               clave de localStorage donde se guardan sus datos
        getState()                 objeto con los datos (se le añade .updatedAt)
        listRecords()              [{key, data}] con TODOS sus registros actuales
                                   (key único, p. ej. "entry:abc123"; data = objeto serializable)
        applyRecords(upserts, deletes)
                                   upserts: [{key, data}] a crear o reemplazar; deletes: [key] a borrar
        refresh()                  vuelve a dibujar la pantalla tras recibir datos
*/

const CODEX_MODULES = [];
let syncAdapter = null; // por ahora solo un módulo sincroniza (el último que lo declare)

function registerModule(mod) {
    CODEX_MODULES.push(mod);
    if (mod.sync) syncAdapter = mod.sync;
}
