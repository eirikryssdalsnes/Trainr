// Lokal lagring i IndexedDB. Skrivinger går i kø, så rekkefølgen alltid stemmer.
/** @type {Promise<IDBDatabase>|null} */
let opening = null;
function open() {
  opening ??= new Promise((ok, no) => {
    const r = indexedDB.open('trainr', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('workouts', { keyPath: 'id' }); r.result.createObjectStore('kv'); };
    r.onsuccess = () => { r.result.onclose = () => { opening = null; }; ok(r.result); };
    r.onerror = () => { opening = null; no(r.error); };
    r.onblocked = () => no(new Error('blokkert'));
  });
  return opening;
}
/** @param {(t: IDBTransaction) => void} fn */
async function write(fn) {
  const run = async () => {
    const db = await open();
    await new Promise((ok, no) => {
      const t = db.transaction(['workouts', 'kv'], 'readwrite');
      t.oncomplete = () => ok(null); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
      fn(t);
    });
  };
  // iOS kan lukke databasen i bakgrunnen. Da åpnes den på nytt og skrivingen prøves én gang til.
  try { await run(); } catch { opening = null; await run(); }
}
let queue = Promise.resolve();
/** @param {(t: IDBTransaction) => void} fn */
const enqueue = (fn) => { const p = queue.then(() => write(fn)); queue = p.catch(() => {}); return p; };

export async function load() {
  const db = await open();
  const t = db.transaction(['workouts', 'kv']);
  /** @param {IDBRequest} r @returns {Promise<any>} */
  const get = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const [workouts, session, draft, favorites] = await Promise.all([get(t.objectStore('workouts').getAll()), get(t.objectStore('kv').get('session')), get(t.objectStore('kv').get('draft')), get(t.objectStore('kv').get('favorites'))]);
  return { workouts, session: session || null, draft: draft || null, favorites: favorites || {} };
}
/** @param {'session'|'draft'|'favorites'} key @param {any} value */
const setKv = (key, value) => (/** @type {IDBTransaction} */ t) => { if (value) t.objectStore('kv').put(value, key); else t.objectStore('kv').delete(key); };
/** @param {'session'|'draft'|'favorites'} key @param {any} value */
export const saveKv = (key, value) => { const copy = value && structuredClone(value); return enqueue(setKv(key, copy)); };
/** Lagrer økten og fjerner kladden i samme operasjon, så ingenting kan bli halvveis. @param {any} workout @param {'session'|'draft'} [clear] */
export const saveWorkout = (workout, clear) => { const copy = structuredClone(workout); return enqueue((t) => { t.objectStore('workouts').put(copy); if (clear) t.objectStore('kv').delete(clear); }); };
