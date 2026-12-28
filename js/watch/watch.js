// Klokka til brukeren: valg, tilkobling og henting. Nøkkel, innlogging og helsedata ligger bare på telefonen og synkes aldri.
// Eirik har sin egen henting på serveren (S.server). Da gjøres ingenting herfra.
import { S, redraw, reload, set } from '../state.js';
import * as db from '../db.js';
import * as sync from '../sync/sync.js';
import * as api from '../sync/api.js';
import { cleanKey, login, pull, temps } from './garmin.js';
import { temperature } from './weather.js';
import { garminLine } from './tunnel.js';
import { fromPolar, fromPolar4, fromWhoop, polarDays, polarDetails, polarId, mergeDays, planBrand } from './brands.js';
import { Problem } from './problem.js';
import { addDays, dateKey, daysBetween } from '../dates.js';
/** @typedef {'garmin'|'polar'|'whoop'|'apple'|'none'} Brand */
/** @typedef {{brand:Brand, v4?:boolean, steps?:boolean, key?:string, access?:string, refresh?:string|null, expiresAt?:number|null, user?:string|null, connectedAt:number, expires?:string|null, syncedAt:number|null, triedAt:number, error:string|null, done:boolean}} Link */

const AGE = 30 * 60000, SOON = 60000;
/** Bygget, men ikke åpnet ennå. Fjernes når det er prøvd med en ekte bruker. @type {Brand[]} */
export const CLOSED = ['polar'];
/** Stengt for nye. Den som alt er koblet til, kan koble til på nytt, og Eirik kan prøve innloggingen. @param {Brand} b */
export const closed = (b) => CLOSED.includes(b) && !S.server && S.link?.brand !== b;
/** Hvor mange steg veiledningen har. @type {Record<Brand, number>} */
export const STEPS = { garmin: 6, polar: 2, whoop: 2, apple: 3, none: 0 };
/** @type {Record<Brand, string>} */
export const NAMES = { garmin: 'Garmin', polar: 'Polar', whoop: 'WHOOP', apple: 'Apple Watch', none: 'Ingen klokke' };
const MESSAGE = { key: 'Tilgangen virker ikke lenger. Koble til på nytt.', rate: 'For mange forsøk. Vent litt og prøv igjen.', service: 'Fikk ikke hentet. Prøv igjen senere.', missing: 'Fikk ikke hentet. Prøv igjen senere.' };
/** @param {unknown} e */
const codeOf = (e) => (e instanceof Problem ? e.code : e instanceof api.ApiError && e.status === 0 ? 'net' : 'service');
/** @param {string} code */
const say = (code) => (code === 'net' ? 'Får ikke kontakt. Sjekk nettet og prøv igjen.' : MESSAGE[/** @type {keyof typeof MESSAGE} */ (code)] ?? MESSAGE.service);

/** @returns {Promise<Link|null>} */
const link = () => db.getKv('watch');
/** Endrer koblingen, hvis den ikke er fjernet eller byttet imens. @param {Link} l @param {Partial<Link>} v */
async function patch(l, v) { const now = await link(); if (now?.connectedAt !== l.connectedAt) return; await db.saveKv('watch', { ...now, ...v }); await reload(); }
/** @param {any} body @returns {Promise<any>} */
const ask = (body) => sync.withToken((t) => api.watch(t, body));

// ---------- skjermene ----------
let offered = false;
/** Venter med spørsmålet til neste gang appen åpnes. */
export const later = () => { offered = true; };
/** Spør om klokke én gang når den mangler, og aldri mens noe annet er åpent. */
export function offer() {
  // De som koblet til Garmin før spørsmålet om været fantes, får det én gang.
  const weather = (S.link?.brand === 'garmin' || S.link?.brand === 'polar') && S.weather === null && !!S.link.syncedAt;
  if (offered || S.server !== false || (!weather && (S.brand || S.watchAsked)) || S.watchUi || !sync.getStatus().signedIn) return;
  if (S.session || S.draft || S.form || S.ask || S.adding || S.detail || S.list || S.tpl || S.account || S.planWeek || S.picking || S.intro || S.install) return;
  offered = true; set({ watchUi: { view: weather ? 'weather' : 'pick', brand: weather ? S.link?.brand ?? null : null, step: 0, busy: false, error: '', config: null } });
}
export function open() {
  const b = S.server ? 'garmin' : S.link?.brand;
  S.account = null; set({ watchUi: { view: b ? 'status' : 'pick', brand: b ?? null, step: 0, busy: false, error: '', config: null } });
}
export function close() { if (S.watchUi?.view === 'weather') return answerWeather(false); const first = !S.brand && !S.server; set({ watchUi: null, watchAsked: S.watchAsked || first }); db.saveKv('guide', null); if (first) db.saveKv('watchAsked', true); }
export const choose = () => set({ watchUi: { view: 'pick', brand: null, step: 0, busy: false, error: '', config: null } });
/** @param {Brand} brand */
export function pick(brand) {
  // Uten synk skal ikke nøkkelen til den gamle klokka bli liggende.
  if (S.link && (brand === 'apple' || brand === 'none')) return leave(() => pick(brand));
  if (!S.server) { S.brand = brand; saveChoice(brand).then(() => reload()).catch(() => {}); }
  if (brand === 'none') return close();
  set({ watchUi: { view: 'guide', brand, step: 0, dir: 1, busy: false, error: '', config: null } }); remember();
  if (brand === 'polar' || brand === 'whoop') loadConfig();
}
async function loadConfig() {
  const u = S.watchUi; if (!u) return;
  try { u.config = await ask({ action: 'config' }); } catch (e) { u.error = say(codeOf(e)); }
  redraw();
}
/** Husker steget, siden iPhone kan starte appen på nytt når man er innom en annen side. */
const remember = () => { const u = S.watchUi; if (u?.view === 'guide') db.saveKv('guide', { brand: u.brand, step: u.step, at: Date.now() }); };
/** @param {number} n */
export function step(n) {
  const u = S.watchUi; if (!u?.brand || u.busy) return;
  const to = u.step + n; if (to < 0) return choose(); if (to >= STEPS[u.brand]) return close();
  u.step = to; u.dir = n; u.error = ''; remember(); redraw();
}

// ---------- koble til ----------
/** @param {FormData} f */
export async function submitKey(f) {
  const u = S.watchUi; if (!u || u.busy) return;
  const key = cleanKey(String(f.get('key') || ''));
  if (!key) { u.error = 'Dette ser ikke ut som en Garmin-nøkkel. Kopier hele nøkkelen og prøv igjen.'; return redraw(); }
  u.busy = true; u.error = ''; redraw();
  const line = garminLine(() => sync.withToken(async (t) => t));
  try {
    await login(line, key);
    if (S.server) { u.busy = false; set({ watchUi: { ...u, view: 'status', busy: false, note: 'Nøkkelen virker på denne enheten. Den er ikke lagret.' } }); return; } // Eirik hentes av serveren, så nøkkelen lagres ikke
    await connected({ brand: 'garmin', key, expires: addDays(dateKey(), 365) });
  } catch (e) { u.busy = false; u.error = codeOf(e) === 'key' ? 'Garmin godtok ikke nøkkelen. Kontroller at hele er med.' : say(codeOf(e)); redraw(); } finally { line.close(); }
}
/** @param {Brand} brand @param {boolean|null} [weather] */
const saveChoice = (brand, weather = S.weather) => db.saveDoc('watch', { brand, ...(weather === null ? {} : { weather }) });
/** Svaret på om været kan hentes. Det kan endres under Klokke. @param {boolean} yes */
export async function answerWeather(yes) {
  const u = S.watchUi, asked = u?.view === 'weather'; S.weather = yes;
  set({ watchUi: asked && !S.link?.syncedAt && u ? { ...u, view: 'status' } : asked ? null : u });
  await saveChoice(S.brand ?? 'garmin', yes); await reload();
  if (yes || !S.link?.syncedAt) fetchNow();
}
/** @param {Partial<Link> & {brand:Brand}} v */
async function connected(v) {
  // Helsedata fra en annen klokke blandes ikke inn.
  if (S.health?.brand !== v.brand) await db.saveKv('health', null);
  await db.saveKv('watch', { connectedAt: Date.now(), syncedAt: null, triedAt: 0, error: null, done: false, ...v });
  await db.saveKv('guide', null); if (S.brand !== v.brand) await saveChoice(v.brand);
  // Været spørres det om før første henting, så turene slipper å hentes to ganger.
  const ask = (v.brand === 'garmin' || v.brand === 'polar') && S.weather === null;
  await reload(); set({ watchUi: { view: ask ? 'weather' : 'status', brand: v.brand, step: 0, busy: false, error: '', config: null } });
  if (!ask) fetchNow();
}
const back = () => new URL('./', location.href.split(/[?#]/)[0]).href;
const AUTH = { polar: ['https://auth.polar.com/oauth/authorize', 'training_sessions:read sleep:read nightly_recharge:read sports:read profile:read'], whoop: ['https://api.prod.whoop.com/oauth/oauth2/auth', 'offline read:workout read:sleep read:recovery'] };
/** Sender brukeren til Polar eller WHOOP for å logge inn der. */
export async function authorize() {
  const u = S.watchUi, b = u?.brand; if (!u || u.busy || (b !== 'polar' && b !== 'whoop')) return;
  const id = u.config?.[b]; if (!id) return;
  u.busy = true; redraw();
  const state = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => 'abcdefghijklmnopqrstuvwxyz234567'[x & 31]).join('');
  await db.saveKv('pending', { brand: b, state, at: Date.now() });
  location.assign(`${AUTH[b][0]}?${new URLSearchParams({ response_type: 'code', client_id: id, redirect_uri: back(), scope: AUTH[b][1], state })}`);
}
/** Fullfører når brukeren kommer tilbake. Kalles ved oppstart. @param {string} search */
export async function returned(search) {
  const q = new URLSearchParams(search), state = q.get('state'), code = q.get('code'); if (!state || !(code || q.get('error'))) return;
  const p = await db.getKv('pending'); await db.saveKv('pending', null);
  const b = /** @type {'polar'|'whoop'|null} */ (p?.brand ?? null), ok = p?.state === state && Date.now() - p.at < 15 * 60000; if (!b) return;
  const ui = { view: /** @type {const} */ ('guide'), brand: b, step: 1, busy: !!(ok && code), error: '', config: null };
  if (!ok || !code) { set({ watchUi: { ...ui, error: ok ? 'Tilgangen ble ikke godkjent.' : 'Tilkoblingen ble ikke fullført. Prøv igjen.' } }); return loadConfig(); }
  set({ watchUi: ui });
  try {
    const r = await ask({ action: 'code', brand: b, code });
    if (r.status !== 200) throw new Problem('service', String(r.status));
    if (S.server) { set({ watchUi: { ...ui, view: 'status', busy: false, note: `Innloggingen hos ${NAMES[b]} virker. Den er ikke lagret.` } }); return; }
    await connected({ brand: b, ...(b === 'polar' ? { v4: true } : {}), access: r.access, refresh: r.refresh, user: r.user === null ? null : String(r.user), expiresAt: r.expiresIn ? Date.now() + r.expiresIn * 1000 : null });
  } catch (e) { const u = S.watchUi; if (u) { await loadConfig(); u.busy = false; u.error = codeOf(e) === 'net' ? say('net') : 'Tilkoblingen ble ikke fullført. Prøv igjen.'; redraw(); } }
}
/** Fjerner nøkkel, innlogging og helsedata fra telefonen. Øktene blir. */
const leave = (/** @type {() => void} */ then) => set({ ask: { title: `Koble fra ${NAMES[S.link?.brand ?? 'none']}?`, yes: 'Koble fra', no: 'Behold', bad: true, fn: async () => {
  const l = await link(); await db.saveKv('watch', null); await db.saveKv('health', null); await reload(); then();
  if (l?.access) ask({ action: 'leave', brand: l.brand, access: l.access, user: l.user, ...(l.v4 ? { v: 4 } : {}) }).catch(() => {});
} } });
export const disconnect = () => leave(choose);

// ---------- hente ----------
let busy = false;
export const isBusy = () => busy;
/** @param {import('../health.js').Day[]} rows @param {Brand} brand */
async function saveHealth(rows, brand) {
  const h = await db.getKv('health'), old = h?.brand === brand ? h.rows : [];
  await db.saveKv('health', { rows: mergeDays(old, rows, addDays(dateKey(), -400)), syncedAt: h?.brand === brand ? h.syncedAt : null, error: null, expires: null, brand });
}
const workouts = async () => (await db.load()).workouts;
/** @param {Link} l */
async function fromGarmin(l) {
  const line = garminLine(() => sync.withToken(async (t) => t));
  try {
    await pull(await login(line, l.key ?? ''), !l.done, { health: (rows) => saveHealth(rows, 'garmin'), workouts, save: db.saveWorkouts, year: !l.steps, history: async () => { await patch(l, { done: true, steps: true }); }, temp: S.weather ? temperature : null });
  } finally { line.close(); }
}
/** @param {Link} l @param {any} q @returns {Promise<any>} */
async function get(l, q) {
  const r = await ask({ action: 'get', brand: l.brand, access: l.access, ...q });
  if (r.status === 200) return r.data; if (r.status === 204) return null;
  throw new Problem(r.status === 401 ? 'key' : r.status === 429 ? 'rate' : 'service', `${q.what} ${r.status}`);
}
/** Henter ny tilgang når den gamle går ut. @param {Link} l @returns {Promise<Link>} */
async function renew(l) {
  if ((l.expiresAt ?? 0) - SOON >= Date.now()) return l;
  if (!l.refresh) throw new Problem('key');
  const r = await ask({ action: 'refresh', brand: l.brand, refresh: l.refresh });
  if (r.status !== 200) throw new Problem([400, 401, 403].includes(r.status) ? 'key' : 'service', String(r.status));
  // Den gamle kan være ugyldig nå, så den nye lagres før noe annet skjer.
  const n = { access: r.access, refresh: r.refresh ?? l.refresh, expiresAt: Date.now() + (r.expiresIn ?? 3600) * 1000 }; await patch(l, n); return { ...l, ...n };
}
const SPAN = 89, EMPTY = 4, DETAIL_DAYS = 60, NIGHTS = 28;
/** Polars nye løsning. Første gang hentes øktene bakover til det har vært tomt i et år, og målingene gjennom økten for de siste to månedene. @param {Link} l */
async function polar4(l) {
  l = await renew(l); const today = dateKey(), next = addDays(today, 1), first = !l.done;
  const v4 = (/** @type {string} */ what, /** @type {any} */ more = {}) => get(l, { v: 4, what, ...more }), soft = (/** @type {string} */ what, /** @type {any} */ more = {}) => v4(what, more).catch((e) => { if (codeOf(e) !== 'service') throw e; return null; });
  /** @type {any[]} */ const list = [];
  for (let to = next, none = 0, n = 0; n < (first ? 50 : 1) && none < EMPTY; n++) { const from = addDays(to, first ? -SPAN : -14), got = (await v4('sessions', { from, to })) ?? []; list.push(...got); none = got.length ? 0 : none + 1; to = from; }
  let sports = (await db.getKv('sports')) ?? {};
  // Uten navnet på idretten ville løpeturer blitt lagret som noe annet, så da ventes det heller.
  if (list.some((s) => s.sport && !(s.sport in sports))) { sports = (await v4('sports')) ?? {}; await db.saveKv('sports', sports); }
  // En økt som alt er hentet på den gamle måten, har en annen id. Den kjennes igjen på starten.
  const log = await workouts(), have = new Set(log.map((w) => w.id)), starts = log.filter((w) => w.source === 'polar').map((w) => ({ id: w.id, start: Number(w.start) }));
  const known = (/** @type {{id:string, activity:any}} */ x) => starts.some((q) => q.id !== x.id && Math.abs(q.start - Date.parse(x.activity.startTimeGMT.replace(' ', 'T') + 'Z')) < 60000);
  let all = fromPolar4(list, sports).filter((x) => !known(x));
  const days = [...new Set(all.filter((x) => !have.has(x.id)).map((x) => String(x.activity.startTimeLocal).slice(0, 10)))].filter((d) => daysBetween(d, today) <= DETAIL_DAYS).sort().reverse();
  const save = async (/** @type {typeof all} */ some) => { const by = new Map(some.map((x) => [x.id, x])); await db.saveWorkouts(planBrand(some.map((x) => x.activity), await workouts(), 'polar', Date.now()).map((w) => { const x = by.get(w.id); return !x || w.deletedAt ? w : { ...w, ...(x.curve.length > 2 ? { hr: x.curve } : {}), ...(x.laps.length ? { laps: x.laps } : {}) }; })); };
  /** @type {typeof all} */ const full = [];
  for (const d of days) { const got = await soft('day', { from: d, to: addDays(d, 1) }); if (got) full.push(...fromPolar4(got, sports)); }
  const rich = new Map(full.map((x) => [x.id, x])); all = all.map((x) => rich.get(x.id) ?? x); await save(all);

  /** @type {any[]} */ const nights = [];
  for (let i = 0; i < (first ? NIGHTS : 4); i++) { const d = addDays(today, -i), got = await soft('night', { from: d, to: addDays(d, 1) }); if (got === null && i === 0 && first) { const again = await soft('night', { from: addDays(d, -1), to: d }); if (again === null) break; nights.push(...again); continue; } nights.push(...(got ?? [])); }
  await saveHealth(polarDays({ nights, recharge: await soft('recharge', { from: addDays(today, first ? -26 : -9), to: next }), account: await soft('account') }, today), 'polar');
  if (S.weather) await temps(all.map((x) => x.activity), (await workouts()).filter((w) => w.source === 'polar'), temperature, db.saveWorkouts, Date.now());
}
/** Den gamle løsningen, til den som koblet til før v4. Gir bare økter synket etter tilkoblingen. @param {Link} l */
async function polar(l) {
  const soft = (/** @type {string} */ what, /** @type {any} */ more = {}) => get(l, { what, ...more }).catch((e) => { if (codeOf(e) !== 'service') throw e; return null; }); // ikke alle klokker måler søvn og restitusjon
  // Målingene gjennom økten hentes bare for nye økter.
  /** @type {any[]} */ const list = (await get(l, { what: 'exercises' })) ?? [], have = new Set((await workouts()).map((w) => w.id)), full = [];
  for (const e of list) full.push(e.id && !have.has(polarId(e.id)) ? { ...e, ...((await soft('exercise', { id: String(e.id) })) ?? {}) } : e);
  const d = fromPolar({ exercises: full, sleep: await soft('sleep'), recharge: await soft('recharge'), physical: await soft('physical') }, dateKey()), curves = new Map(full.map((e) => [polarId(e.id), e.samples ? polarDetails(e).curve : []]));
  await saveHealth(d.rows, 'polar');
  await db.saveWorkouts(planBrand(d.activities, await workouts(), 'polar', Date.now()).map((w) => { const hr = curves.get(w.id); return hr && hr.length > 2 && !w.deletedAt ? { ...w, hr } : w; }));
  if (S.weather) await temps(d.activities, (await workouts()).filter((w) => w.source === 'polar'), temperature, db.saveWorkouts, Date.now());
}
/** @param {Link} l */
async function whoop(l) {
  l = await renew(l);
  const now = Date.now(), start = new Date(now - (l.done ? 10 : 180) * 864e5).toISOString();
  const all = async (/** @type {string} */ what) => { /** @type {any[]} */ const out = []; let nextToken = ''; for (let n = 0; n < 12; n++) { const r = await get(l, { what, start, ...(nextToken ? { nextToken } : {}) }); out.push(...(r?.records ?? [])); nextToken = r?.next_token ?? ''; if (!nextToken) break; } return out; };
  const d = fromWhoop({ workouts: await all('workouts'), sleep: await all('sleep'), recovery: await all('recovery') }, now);
  await saveHealth(d.rows, 'whoop'); await db.saveWorkouts(planBrand(d.activities, await workouts(), 'whoop', now));
}
/** Bare én fane henter om gangen. @param {() => Promise<void>} fn */
const alone = async (fn) => { if (navigator.locks) await navigator.locks.request('trainr-watch', { ifAvailable: true }, async (lock) => { if (lock) await fn(); }); else await fn(); };
/** Henter når det er en stund siden sist. */
export async function refresh() { const l = S.link; if (l && !S.server && l.error !== 'key' && Date.now() - Math.max(l.syncedAt ?? 0, l.triedAt) > AGE) await fetchNow(); }
export async function fetchNow() {
  if (busy || !sync.getStatus().signedIn) return;
  busy = true; redraw();
  try {
    await alone(async () => {
      const l = await link(); if (!l || S.server) return;
      await patch(l, { triedAt: Date.now() });
      try {
        await (l.brand === 'garmin' ? fromGarmin(l) : l.brand === 'polar' ? (l.v4 ? polar4(l) : polar(l)) : whoop(l));
        const syncedAt = Date.now(), h = await db.getKv('health'); if (h && (await link())?.connectedAt === l.connectedAt) await db.saveKv('health', { ...h, syncedAt });
        await patch(l, { syncedAt, error: null, done: true });
      } catch (e) { await patch(l, { error: codeOf(e) }); }
    });
  } catch { /* prøves igjen neste gang appen åpnes */ } finally { busy = false; await reload().catch(() => {}); }
}
/** Kalles når synken melder fra. */
export function check() { offer(); refresh().catch(() => {}); }
/** Fortsetter veiledningen hvis iPhone startet appen på nytt underveis. */
export async function start() {
  const search = location.search;
  if (/[?&](code|error)=/.test(search)) { history.replaceState(null, '', location.pathname); await returned(search); return; }
  const g = await db.getKv('guide'); if (!g) return;
  if (Date.now() - g.at > 36e5 || !(g.brand in STEPS)) { await db.saveKv('guide', null); return; }
  set({ watchUi: { view: 'guide', brand: g.brand, step: Math.min(g.step, STEPS[/** @type {Brand} */ (g.brand)] - 1), busy: false, error: '', config: null } });
  if (g.brand === 'polar' || g.brand === 'whoop') loadConfig();
}
