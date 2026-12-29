// Synk med databasen. Appen leser og skriver alltid lokalt først. Her hentes det som er nytt, og det som venter sendes.
import * as db from '../db.js';
import * as api from './api.js';
/** @typedef {import('./api.js').Auth} Auth */
/** @typedef {'idle'|'syncing'|'offline'|'error'|'expired'} Phase */

const PULL = 500, PUSH = 100, DELAY = 1500, RETRY = 60000;
// Innloggingen fornyes i god tid, så den aldri er i ferd med å gå ut når appen forlates og noe må sendes fort.
const MARGIN = 10 * 60000;
/** @type {Auth|null} */ let auth = null;
/** @type {Promise<void>|null} */ let running = null;
let again = false, stale = false, /** @type {any} */ timer = 0;
/** @type {{phase:Phase, email:string|null, syncedAt:number|null, waiting:number}} */
const status = { phase: 'idle', email: null, syncedAt: null, waiting: 0 };
/** @type {{status:() => void, data:() => Promise<void>}} */
let tell = { status() {}, async data() {} };

export const getStatus = () => ({ ...status, garmin: asking ? 'busy' : failed ? 'failed' : '', signedIn: !!auth, configured: api.configured });
/** @param {Partial<typeof status>} v */
const setStatus = (v) => { Object.assign(status, v); tell.status(); };
/** @param {number} ms */
const later = (ms) => { clearTimeout(timer); timer = setTimeout(sync, ms); };

/** @param {Auth|null} next */
const saveAuth = async (next) => { auth = next; await db.saveKv('auth', next); };
async function renew() {
  try { await saveAuth(await api.refresh(/** @type {Auth} */ (auth))); } catch (e) {
    // Økten er avvist. Det som venter, blir liggende til neste innlogging.
    if (e instanceof api.ApiError && [400, 401, 403].includes(e.status)) { await saveAuth(null); await db.saveKv('expired', true); setStatus({ phase: 'expired' }); }
    throw e;
  }
}
/** @template T @param {(token:string) => Promise<T>} request @returns {Promise<T>} */
async function authorized(request) {
  if (/** @type {Auth} */ (auth).expiresAt - MARGIN < Date.now()) await renew();
  try { return await request(/** @type {Auth} */ (auth).accessToken); } catch (e) {
    if (!(e instanceof api.ApiError) || e.status !== 401) throw e;
    await renew(); return request(/** @type {Auth} */ (auth).accessToken);
  }
}
/** Et kall som krever innlogging, fra andre deler av appen. @template T @param {(token:string) => Promise<T>} request @returns {Promise<T>} */
export const withToken = async (request) => { auth ??= await db.getKv('auth'); if (!auth) throw new api.ApiError(401, 'ikke logget inn'); return authorized(request); };
async function exchange() {
  try {
    for (let cursor = (await db.getKv('syncCursor')) ?? 0; ;) {
      const from = cursor, rows = await authorized((t) => api.fetchAfter(t, from, PULL));
      if (!rows.length) break;
      cursor = rows[rows.length - 1].rev;
      if (await db.applyRemote(rows, cursor)) stale = true;
      if (rows.length < PULL) break;
    }
  } finally { if (stale) { stale = false; await tell.data(); } }
  for (;;) {
    const list = await db.waiting(PUSH);
    if (!list.length) return;
    await authorized((t) => api.push(t, list));
    await db.markSent(list);
  }
}
// Så gamle får tallene være før nye hentes. TICK er litt lengre, så hver runde rekker å bli gammel nok.
const GARMIN_AGE = 5 * 60000, TICK = GARMIN_AGE + 30000;
/** Helsedata går bare én vei. De hentes når serveren har noe nyere enn det telefonen har. */
async function garmin() {
  const have = await db.getKv('health'), st = await authorized(api.garminStatus);
  // Bare Eirik hentes av serveren. For andre henter telefonen selv, se js/watch.
  if ((await db.getKv('server')) !== !!st) { await db.saveKv('server', !!st); await tell.data(); }
  served = !!st; if (!st) return;
  const info = { syncedAt: st.synced_at ? Date.parse(st.synced_at) : null, error: st.error, expires: st.key_expires };
  if (!have || have.syncedAt !== info.syncedAt || have.error !== info.error) {
    const rows = have && have.syncedAt === info.syncedAt ? have.rows : await authorized((t) => api.dailyHealth(t, new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)));
    await db.saveKv('health', { ...info, rows }); await tell.data();
  }
  // Er det en stund siden, bes serveren hente nytt. Svaret kommer med ny synk.
  if (document.visibilityState === 'visible' && !asking && Date.now() - (info.syncedAt ?? 0) > GARMIN_AGE && Date.now() - askedAt > GARMIN_AGE) {
    asking = true; askedAt = Date.now(); tell.status();
    authorized(api.askGarmin).catch(() => {}).finally(() => { asking = false; tell.status(); later(0); });
  }
}
let served = false, asking = false, askedAt = 0, failed = false;
/** Henter fra Garmin med en gang. */
export async function fetchGarmin() {
  if (asking || !auth) return;
  asking = true; failed = false; askedAt = Date.now(); tell.status();
  try { await authorized(api.askGarmin); } catch { failed = true; }
  await sync(); asking = false; tell.status();
}
async function run() {
  auth = await db.getKv('auth'); // en annen fane kan ha fornyet økten eller logget ut
  if (!auth) return;
  setStatus({ phase: 'syncing', email: auth.email });
  try {
    await exchange();
    await garmin().catch(() => {}); // helsedata skal aldri stoppe sikkerhetskopien
    const syncedAt = Date.now(); await db.saveKv('syncedAt', syncedAt);
    setStatus({ phase: 'idle', syncedAt, waiting: 0 });
  } catch (e) {
    const waiting = await db.countWaiting().catch(() => 0);
    if (!auth) return setStatus({ waiting });
    setStatus({ phase: e instanceof api.ApiError && e.status === 0 ? 'offline' : 'error', waiting });
    later(RETRY);
  }
}
/** Bare én fane synker om gangen. @param {() => Promise<void>} fn @returns {Promise<void>} */
const exclusive = async (fn) => { if (navigator.locks) await navigator.locks.request('trainr-sync', fn); else await fn(); };
/** Kalles den mens en synk pågår, kjøres én til etterpå. */
export function sync() {
  clearTimeout(timer);
  if (!api.configured) return Promise.resolve();
  if (running) { again = true; return running; }
  running = exclusive(run).catch(() => setStatus({ phase: 'error' })).finally(() => { running = null; if (again) { again = false; later(0); } });
  return running;
}
/** Har telefonen data fra en annen bruker? @param {string} userId */
export const belongsToOther = async (userId) => { const o = await db.getKv('syncUser'); return !!o && o !== userId; };
/** Kobler telefonen til brukeren. @param {Auth} next */
export async function connect(next) {
  if (running) await running;
  await exclusive(async () => { await db.joinUser(next.userId); await db.saveKv('expired', null); await saveAuth(next); });
  await tell.data();
  setStatus({ phase: 'syncing', email: next.email, syncedAt: null });
}
/** Dataene blir liggende på telefonen. */
export async function signOut() {
  if (running) await running;
  const old = auth;
  await exclusive(() => saveAuth(null));
  setStatus({ phase: 'idle', email: null, syncedAt: null, waiting: 0 });
  if (old) api.signOut(old).catch(() => {}); // uten nett utløper økten av seg selv
}
/** @param {typeof tell} listeners */
export async function start(listeners) {
  tell = listeners;
  auth = await db.getKv('auth');
  setStatus({ phase: !auth && (await db.getKv('expired')) ? 'expired' : 'idle', email: auth?.email ?? null, syncedAt: await db.getKv('syncedAt') });
  db.onLocalChange(() => { if (auth) later(DELAY); });
  window.addEventListener('online', () => sync());
  // Send det som venter før iOS fryser appen, og hent nytt når den åpnes igjen.
  document.addEventListener('visibilitychange', () => { if (auth) sync(); });
  // Står appen åpen, holdes tallene fra klokka ferske.
  setInterval(() => { if (auth && served && document.visibilityState === 'visible') sync(); }, TICK);
  sync();
}
