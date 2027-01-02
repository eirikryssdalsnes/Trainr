// Varsel når pausen er over mens Trainr ikke er åpen. Telefonen kan ikke varsle selv når appen ligger i bakgrunnen, så serveren får beskjed når appen forlates midt i en pause, og sender varselet.
import { S, redraw, set } from './state.js';
import * as db from './db.js';
import * as api from './sync/api.js';
import * as sync from './sync/sync.js';
import { pending } from './watch/watch.js';
import { ANDROID, IOS, INSTALLED } from './platform.js';

/** Adressen til denne telefonen når varselet er på. @type {string|null} */ let device = null;
let busy = false, error = '', armed = false, ready = false, asked = false, /** @type {Promise<unknown>} */ queue = Promise.resolve();
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const pauseAlert = () => ({ on: !!device, busy, error });

/** @param {string|null} v */
async function keep(v) { device = v; await db.saveKv('pauseAlert', v); }
/** Melder på telefonen, eller fornyer påmeldingen. */
async function join() {
  const key = await sync.withToken(api.pauseKey), reg = await navigator.serviceWorker.ready;
  const had = await reg.pushManager.getSubscription(), sub = had ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = sub.toJSON(); if (!endpoint || !keys) throw new Error();
  await sync.withToken((t) => api.pauseDevice(t, endpoint, keys.p256dh, keys.auth)); await keep(endpoint);
}
async function leave() {
  const old = device; await keep(null);
  if (old) await sync.withToken((t) => api.pauseOff(t, old)).catch(() => {});
  if (can()) await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().then((s) => s?.unsubscribe()).catch(() => {});
}
/** Bryteren under Bruker. Spørsmålet om lov må komme rett etter trykket, ellers vises det ikke på iPhone. */
export async function togglePauseAlert() {
  if (busy) return;
  error = '';
  if (!device && !can()) { error = IOS && !INSTALLED ? 'Åpne Trainr fra hjemskjermen for å slå på varselet.' : 'Telefonen støtter ikke varsler fra Trainr.'; return redraw(); }
  const answer = device ? null : Notification.requestPermission(); busy = true; done(); redraw();
  try {
    if (device) await leave();
    else if ((await answer) !== 'granted') error = 'Varsler fra Trainr er slått av på telefonen. Slå dem på i innstillingene, og prøv igjen.';
    else await join();
  } catch { error = 'Fikk ikke slått på varselet. Sjekk nettet og prøv igjen.'; }
  busy = false; redraw();
}
/** Spørsmålet kommer én gang per telefon. */
function done() { if (!asked) { asked = true; db.saveKv('pauseAsked', true).catch(() => {}); } }
/** Spør om varselet første gang man er logget inn, etter spørsmålene om klokke og vær, og aldri mens noe annet er åpent. Bare der varsler virker, så den som åpner appen i nettleseren på iPhone, får spørsmålet fra hjemskjermen. */
export function offerPauseAlert() {
  if (!ready || asked || device || !(IOS || ANDROID) || !can() || Notification.permission === 'denied' || document.visibilityState !== 'visible') return;
  if (!sync.getStatus().signedIn || pending() || S.watchUi || S.pauseAsk) return;
  if (S.session || S.draft || S.form || S.ask || S.adding || S.detail || S.list || S.vital || S.sickAsk || S.lifts || S.page || S.make || S.tpl || S.account || S.planAdd || S.planForm || S.picking || S.intro || S.install) return;
  error = ''; set({ pauseAsk: true });
}
export async function acceptPauseAlert() { await togglePauseAlert(); if (device) set({ pauseAsk: false }); }
export function declinePauseAlert() { done(); error = ''; set({ pauseAsk: false }); }
/** Før utlogging, mens innloggingen fortsatt gjelder. */
export const stopPauseAlert = () => (device ? leave().catch(() => {}) : Promise.resolve());

/** Beskjedene sendes i rekkefølge, så en avlysning aldri kommer før varselet den gjelder. @param {number|null} ms */
function tell(ms) {
  const d = device; if (!d) return;
  const at = Date.now(), send = () => sync.withToken((t) => api.pauseSet(t, d, ms === null ? null : Math.max(0, ms - (Date.now() - at))));
  // Kjenner ikke serveren telefonen lenger, meldes den på igjen.
  queue = queue.then(send).then(async (ok) => { if (ok === false && ms !== null) { await join(); await send(); } }).catch(() => {});
}
function changed() {
  const left = (S.session?.restUntil ?? 0) - Date.now();
  if (document.visibilityState === 'hidden') { if (device && left > 2000) { armed = true; tell(left); } return; }
  if (armed) { armed = false; tell(null); }
  // Et varsel som ligger igjen, har gjort jobben sin.
  if (device) navigator.serviceWorker.ready.then((r) => r.getNotifications()).then((l) => l.forEach((n) => n.close())).catch(() => {});
}
export async function startPauseAlert() {
  device = await db.getKv('pauseAlert') ?? null; asked = !!device || !!(await db.getKv('pauseAsked')); ready = true;
  document.addEventListener('visibilitychange', changed);
  if (!device) return;
  // Ble appen lukket midt i pausen, kan et varsel fortsatt vente.
  if (document.visibilityState === 'visible' && (S.session?.restUntil ?? 0) > Date.now()) tell(null);
  // Telefonen kan ha byttet adresse, eller varslene kan være slått av i innstillingene.
  if (!can() || Notification.permission !== 'granted') return leave();
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub?.endpoint !== device) await join().catch(() => {});
}
