// Lokal lagring i IndexedDB. Skrivinger går i kø, så rekkefølgen alltid stemmer.
// Alt som skal synkes, noteres i «outbox» i samme operasjon, så ingenting går tapt uten nett.
/** @typedef {import('./calc.js').Workout} Workout */
/** @typedef {'favorites'|'profile'|'templates'|'settings'|'plan'|'watch'} DocName */
/** @typedef {{store:string, id:string, data:any}} Change */

const VERSION = 2;
/** Enkeltposter har fast id, så de er den samme på alle enheter. @type {Record<DocName, string>} */
const DOCS = { favorites: '6b1f0c1e-0d0a-4c55-9a51-000000000001', profile: '6b1f0c1e-0d0a-4c55-9a51-000000000002', templates: '6b1f0c1e-0d0a-4c55-9a51-000000000003', settings: '6b1f0c1e-0d0a-4c55-9a51-000000000004', plan: '6b1f0c1e-0d0a-4c55-9a51-000000000005', watch: '6b1f0c1e-0d0a-4c55-9a51-000000000006' };
const ALL = ['workouts', 'kv', 'docs', 'outbox'];
/** @param {string} store */
const table = (store) => (store === 'workouts' ? 'workouts' : 'docs');

/** @type {Promise<IDBDatabase>|null} */
let opening = null;
function open() {
  opening ??= new Promise((ok, no) => {
    const r = indexedDB.open('trainr', VERSION);
    r.onupgradeneeded = (e) => {
      const db = r.result, t = /** @type {IDBTransaction} */ (r.transaction);
      if (e.oldVersion < 1) { db.createObjectStore('workouts', { keyPath: 'id' }); db.createObjectStore('kv'); }
      if (e.oldVersion < 2) {
        const docs = db.createObjectStore('docs', { keyPath: 'id' }); db.createObjectStore('outbox', { keyPath: 'key' });
        // Favorittene lå i kv i versjon 1.
        const old = t.objectStore('kv').get('favorites');
        old.onsuccess = () => { if (old.result) { docs.put({ id: DOCS.favorites, marks: old.result, updatedAt: Date.now() }); t.objectStore('kv').delete('favorites'); } };
      }
    };
    r.onsuccess = () => { const db = r.result; db.onclose = () => { opening = null; }; db.onversionchange = () => { db.close(); opening = null; }; ok(db); };
    r.onerror = () => { opening = null; no(r.error); };
    r.onblocked = () => { opening = null; no(new Error('blokkert')); };
  });
  return opening;
}
/** @template T @param {IDBRequest<T>} r @returns {Promise<T>} */
const result = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** @param {IDBTransactionMode} mode @param {(t: IDBTransaction) => void} fn */
async function transact(mode, fn) {
  const run = async () => {
    const db = await open();
    await new Promise((ok, no) => {
      const t = db.transaction(ALL, mode);
      t.oncomplete = () => ok(null); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
      fn(t);
    });
  };
  // iOS kan lukke databasen i bakgrunnen. Da åpnes den på nytt og forsøket gjentas én gang.
  try { await run(); } catch { opening = null; await run(); }
}
let queue = Promise.resolve();
/** @param {(t: IDBTransaction) => void} fn */
const enqueue = (fn) => { const p = queue.then(() => transact('readwrite', fn)); queue = p.catch(() => {}); return p; };

/** @type {() => void} */
let changed = () => {};
/** Kalles når noe som skal synkes er lagret. @param {() => void} fn */
export const onLocalChange = (fn) => { changed = fn; };
/** @param {IDBTransaction} t @param {string} store @param {string} id */
const wait = (t, store, id) => t.objectStore('outbox').put({ key: `${store}:${id}`, store, id });

export async function load() {
  await queue;
  const t = (await open()).transaction(ALL);
  const [workouts, session, draft, favorites, profile, templates, health, settings, plan, unrated, watch, link, server, watchAsked, introSeen, installSkipped] = await Promise.all([result(t.objectStore('workouts').getAll()), result(t.objectStore('kv').get('session')), result(t.objectStore('kv').get('draft')), result(t.objectStore('docs').get(DOCS.favorites)), result(t.objectStore('docs').get(DOCS.profile)), result(t.objectStore('docs').get(DOCS.templates)), result(t.objectStore('kv').get('health')), result(t.objectStore('docs').get(DOCS.settings)), result(t.objectStore('docs').get(DOCS.plan)), result(t.objectStore('kv').get('unrated')), result(t.objectStore('docs').get(DOCS.watch)), result(t.objectStore('kv').get('watch')), result(t.objectStore('kv').get('server')), result(t.objectStore('kv').get('watchAsked')), result(t.objectStore('kv').get('introSeen')), result(t.objectStore('kv').get('installSkipped'))]);
  return { workouts, session: session || null, draft: draft || null, favorites: favorites?.marks || {}, profile: profile || null, templates: templates?.list || null, health: health || null, settings: settings?.map || {}, plan: plan?.list || [], unrated: unrated || [], brand: watch?.brand || null, weather: watch?.weather ?? null, link: link ? { brand: link.brand, syncedAt: link.syncedAt, triedAt: link.triedAt, error: link.error, expires: link.expires ?? null } : null, server: server ?? null, watchAsked: !!watchAsked, introSeen: !!introSeen, installSkipped: !!installSkipped };
}
/** @param {string} key @returns {Promise<any>} */
export async function getKv(key) { await queue; return (await result((await open()).transaction('kv').objectStore('kv').get(key))) ?? null; }
/** Ting som bare gjelder denne telefonen. @param {string} key @param {any} value */
export const saveKv = (key, value) => {
  const copy = value && structuredClone(value);
  return enqueue((t) => { if (copy === null || copy === undefined) t.objectStore('kv').delete(key); else t.objectStore('kv').put(copy, key); });
};
/** Lagrer økten og fjerner kladden i samme operasjon, så ingenting kan bli halvveis. @param {any} workout @param {'session'|'draft'} [clear] */
export const saveWorkout = (workout, clear) => {
  const copy = structuredClone(workout);
  return enqueue((t) => { t.objectStore('workouts').put(copy); wait(t, 'workouts', copy.id); if (clear) t.objectStore('kv').delete(clear); }).then(() => changed());
};
/** Økter fra klokka. Er en økt endret i appen imens, beholdes endringen. @param {any[]} list */
export const saveWorkouts = (list) => {
  if (!list.length) return Promise.resolve();
  const copy = structuredClone(list);
  return enqueue((t) => { const s = t.objectStore('workouts'); for (const w of copy) { const r = s.get(w.id); r.onsuccess = () => { if (r.result && r.result.updatedAt >= w.updatedAt) return; s.put(w); wait(t, 'workouts', w.id); }; } }).then(() => changed());
};
/** @param {DocName} store @param {any} data */
export const saveDoc = (store, data) => {
  const copy = { ...structuredClone(data), id: DOCS[store], updatedAt: Date.now() };
  return enqueue((t) => { t.objectStore('docs').put(copy); wait(t, store, copy.id); }).then(() => changed());
};

// ---------- synk ----------
/** Tar imot poster fra databasen. Den nyeste utgaven vinner. @param {{store:string, data:any}[]} rows @param {number} cursor @returns {Promise<boolean>} om noe ble endret */
export async function applyRemote(rows, cursor) {
  let news = false;
  await enqueue((t) => {
    news = false;
    for (const { store, data } of rows) {
      if (store !== 'workouts' && !(store in DOCS)) continue; // fra en nyere versjon av appen
      const s = t.objectStore(table(store)), r = s.get(data.id);
      r.onsuccess = () => {
        if (r.result && r.result.updatedAt > data.updatedAt) return; // den lokale sendes etterpå
        t.objectStore('outbox').delete(`${store}:${data.id}`);
        if (r.result?.updatedAt === data.updatedAt) return;
        s.put(data); news = true;
        // Økten fra klokka er slått sammen med den fra appen. Følelse og notat følger med.
        const old = r.result; if (!data.mergedInto || !(old?.feel || old?.note)) return;
        const m = s.get(data.mergedInto);
        m.onsuccess = () => {
          const w = m.result; if (!w || w.deletedAt || (w.feel || !old.feel) && (w.note || !old.note)) return;
          s.put({ ...w, feel: w.feel ?? old.feel, note: w.note ?? old.note, updatedAt: Math.max(Date.now(), w.updatedAt + 1) }); wait(t, store, w.id);
        };
      };
    }
    t.objectStore('kv').put(cursor, 'syncCursor');
  });
  return news;
}
/** @param {number} limit @returns {Promise<Change[]>} */
export async function waiting(limit) {
  await queue;
  const t = (await open()).transaction(ALL), rows = await result(t.objectStore('outbox').getAll(null, limit));
  const out = await Promise.all(rows.map(async (/** @type {any} */ q) => ({ store: q.store, id: q.id, data: await result(t.objectStore(table(q.store)).get(q.id)) })));
  return out.filter((c) => c.data);
}
export async function countWaiting() { await queue; return result((await open()).transaction('outbox').objectStore('outbox').count()); }
/** Tar sendte endringer ut av køen, unntatt dem som er endret igjen imens. @param {Change[]} list */
export const markSent = (list) => enqueue((t) => {
  for (const { store, id, data } of list) { const r = t.objectStore(table(store)).get(id); r.onsuccess = () => { if (r.result?.updatedAt === data.updatedAt) t.objectStore('outbox').delete(`${store}:${id}`); }; }
});
/** Ny innlogging: alt lokalt legges i kø, og alt i databasen hentes på nytt. @param {string} userId */
export const joinUser = (userId) => enqueue((t) => {
  const kv = t.objectStore('kv'), owner = kv.get('syncUser');
  owner.onsuccess = () => {
    // Profilen og klokka til en tidligere bruker skal ikke havne hos denne.
    if (owner.result && owner.result !== userId) { t.objectStore('docs').delete(DOCS.profile); t.objectStore('outbox').delete(`profile:${DOCS.profile}`); t.objectStore('docs').delete(DOCS.watch); t.objectStore('outbox').delete(`watch:${DOCS.watch}`); for (const k of ['health', 'watch', 'server', 'watchAsked', 'pending', 'guide']) kv.delete(k); }
    const w = t.objectStore('workouts').getAllKeys(); w.onsuccess = () => w.result.forEach((id) => wait(t, 'workouts', String(id)));
    for (const [store, id] of Object.entries(DOCS)) { const r = t.objectStore('docs').get(id); r.onsuccess = () => { if (r.result) wait(t, store, id); }; }
    kv.put(userId, 'syncUser'); kv.put(0, 'syncCursor');
  };
});
