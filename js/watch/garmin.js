// Henter fra Garmin med brukerens egen nøkkel. Kjøres på telefonen. Samme oversettelse som serveren bruker for Eirik.
import { addMetrics, blanks, dailyRows, heartRate, lacksMetrics, lapsOf, needLaps, needTemp, planWorkouts, weatherUrl } from '../../supabase/functions/garmin/map.js';
import { fitLaps, unzip } from '../../supabase/functions/garmin/fit.js';
import { Problem } from './problem.js';
/** @typedef {import('../calc.js').Workout} Workout */
/** @typedef {import('../health.js').Day} Day */
/** @typedef {{request:(o:{method?:string, path:string, headers:Record<string,string>}) => Promise<{status:number, body:Uint8Array<ArrayBuffer>}>}} Line */

const DAY = 864e5, HR_DAYS = 30, HR_MAX = 20, LAPS_MAX = 10, LAPS_DAYS = 365, TEMP_MAX = 120, TEMP_AT_ONCE = 4;
let pause = 350;
/** Bare for tester. @param {number} ms */
export const setPause = (ms) => { pause = ms; };
const wait = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));
const day = (/** @type {number} */ ms) => new Date(ms).toISOString().slice(0, 10);

/** Økter fra en tidligere klokke hører ikke til Garmin. @param {Workout} w */
const own = (w) => w.source !== 'polar' && w.source !== 'whoop';
/** Fjerner det som lett blir med når nøkkelen kopieres. null når det ikke kan være en nøkkel. @param {string} raw */
export function cleanKey(raw) {
  const s = raw.replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, ''), m = s.match(/ApiKey[\s:]+["']?([^\s"']+)/i), key = m ? m[1] : s.replace(/[\s"']/g, '');
  return /^[\x21-\x7e]{20,500}$/.test(key) ? key : null;
}
/** Bytter nøkkelen i en tilgang som varer et døgn. @param {Line} line @param {string} key */
export async function login(line, key) {
  const r = await line.request({ method: 'POST', path: '/personalapitoken-service/personal-api/personal-api-key/token', headers: { Authorization: `ApiKey ${key}` } }), token = new TextDecoder().decode(r.body).trim();
  if (r.status !== 200 || !token) throw new Problem([400, 401, 403].includes(r.status) ? 'key' : r.status === 429 ? 'rate' : 'service', `token ${r.status}`);
  /** @param {string} path @param {boolean} [file] @returns {Promise<any>} */
  return async (path, file) => {
    for (let n = 0; ; n++) {
      await wait(pause);
      const x = await line.request({ path, headers: { Authorization: `Bearer ${token}`, Accept: file ? '*/*' : 'application/json' } });
      if (x.status === 200) { if (file) return x.body; const t = new TextDecoder().decode(x.body); return t ? JSON.parse(t) : null; }
      if (x.status === 204) return null;
      if (x.status === 429 && n < 2) { await wait(pause * 14 * (n + 1)); continue; }
      throw new Problem(x.status === 429 ? 'rate' : x.status === 404 ? 'missing' : 'service', `${path.split('?')[0]} ${x.status}`);
    }
  };
}
/** De andre har bare sagt ja til å sende stedet for løpeturer, så langrenn er ikke med her. @param {Workout[]} list @returns {Workout[]} */
const coldRuns = (list) => needTemp(list.filter((w) => w.type === 'lop'));
/** Temperaturen til turene som mangler den. Feiler det, prøves det igjen neste gang.
 * @param {any[]} activities @param {Workout[]} mine @param {(q:{url:string, at:number}) => Promise<number|null>} ask @param {(list:Workout[]) => Promise<void>} save @param {number} now @param {number} [max] @param {number} [rest] pause mellom hver runde, så værtjenesten ikke får for mange kall i minuttet */
export async function temps(activities, mine, ask, save, now, max = TEMP_MAX, rest = 0) {
  const by = new Map(activities.map((a) => [String(a.activityId), a])), list = coldRuns(mine).filter((w) => by.has(String(w.garminActivityId))).slice(0, max);
  for (let i = 0; i < list.length; i += TEMP_AT_ONCE) {
    /** @type {Workout[]} */ const done = []; let stop = false;
    await Promise.all(list.slice(i, i + TEMP_AT_ONCE).map(async (w) => {
      const q = weatherUrl(by.get(String(w.garminActivityId)), now); let temp = null;
      if (q) { try { temp = await ask(q); } catch { stop = true; return; } if (temp === null && now - q.at < 14 * DAY) return; }
      done.push({ ...w, gm: { ...w.gm, temp }, updatedAt: w.updatedAt + 1 });
    }));
    await save(done); if (stop) return; if (rest) await wait(rest);
  }
}
/** Første gang hentes ett år med helsedata og alle økter, siden de ti siste dagene.
 * @param {(path:string, file?:boolean) => Promise<any>} get @param {boolean} first
 * @param {{health:(rows:Day[]) => Promise<void>, workouts:() => Promise<Workout[]>, save:(list:Workout[]) => Promise<void>, history:() => Promise<void>, temp?:((q:{url:string, at:number}) => Promise<number|null>)|null, year?:boolean, nights?:boolean}} store year: dagene hentes for et helt år, så eldre skritt kommer med. nights: nettene hentes for ti uker, så eldre puls i søvn kommer med @param {number} [now] */
export async function pull(get, first, store, now = Date.now()) {
  const from = day(now - (first ? 363 : 10) * DAY), today = day(now), to = day(now + DAY);
  const days = (await get(`/usersummary-service/v2/dailysummaries?startDate=${store.year ? day(now - 363 * DAY) : from}&endDate=${today}`))?.data ?? [];
  /** @type {any[]} */ const sleep = [];
  for (let a = Date.parse(store.nights && !first ? day(now - 70 * DAY) : from); a <= now; a += 28 * DAY) sleep.push(...((await get(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${day(a)}&endDate=${day(Math.min(a + 27 * DAY, now))}`)) ?? []));
  // Ikke alle klokker har HRV og VO2-maks. Da hentes resten likevel.
  const extra = (/** @type {string} */ path) => get(path).catch((e) => { if (e instanceof Problem && e.code === 'rate') throw e; return null; });
  const hrv = (await extra(`/hrv-service/hrv/daily/${from}/${today}`))?.hrvSummaries ?? [], vo2 = (await extra(`/metrics-service/metrics/maxmet/daily/${from}/${today}`)) ?? [];
  await store.health(/** @type {Day[]} */ (/** @type {any} */ (dailyRows)({ days, sleep, hrv, vo2 })));

  // Mangler eldre turer bakkejustert tempo, hentes hele lista én gang til.
  const before = (await store.workouts()).filter(own), whole = first || before.some(lacksMetrics) || (!!store.temp && coldRuns(before).some((w) => Number(w.start) < now - 10 * DAY));
  /** @type {any[]} */ const activities = [];
  for (let start = 0; ; start += 100) {
    const page = (await get(`/activitylist-service/activities/search/activities?start=${start}&limit=100${whole ? '' : `&startDate=${from}&endDate=${to}`}`)) ?? [];
    activities.push(...page); if (page.length < 100 || start > 3000) break;
  }
  await store.save(/** @type {Workout[]} */ (planWorkouts(activities, await store.workouts(), now)));
  await store.history();
  if (whole) {
    const had = await store.workouts(), next = /** @type {Workout[]} */ (addMetrics(activities, had)), got = new Set(next.map((w) => w.id));
    // Turer som ikke lenger finnes hos Garmin, merkes, så det ikke letes igjen hver gang.
    await store.save([...next, ...had.filter((w) => own(w) && lacksMetrics(w) && !got.has(w.id)).map((w) => ({ ...w, gm: { ...blanks(w), ...w.gm }, updatedAt: w.updatedAt + 1 }))]);
  }

  if (store.temp) await temps(activities, (await store.workouts()).filter(own), store.temp, store.save, now);

  // Puls gjennom økten og runder tar flere kall, så de hentes for noen økter om gangen, nyeste først.
  const mine = (await store.workouts()).filter((w) => own(w) && !w.deletedAt && w.garminActivityId && w.start).sort((a, b) => Number(b.start) - Number(a.start));
  /** @type {Map<string, any>} */ const cache = new Map();
  for (const w of mine.filter((x) => x.avgHr && !x.hr && Number(x.start) > now - HR_DAYS * DAY)) {
    if (!cache.has(w.date)) { if (cache.size >= HR_MAX) break; cache.set(w.date, await extra(`/wellness-service/wellness/dailyHeartRate?date=${w.date}`)); }
    await store.save([{ ...w, hr: heartRate(cache.get(w.date), w.start, w.durationSec) ?? [], updatedAt: w.updatedAt + 1 }]);
  }
  const fresh = (await store.workouts()).filter(own);
  for (const w of needLaps(fresh, now - LAPS_DAYS * DAY).slice(0, LAPS_MAX)) {
    /** @type {any} */ let laps = [];
    try { const f = await unzip(await get(`/download-service/files/activity/${w.garminActivityId}`, true)); if (f) laps = lapsOf(fitLaps(f)); } catch (e) { if (e instanceof Problem && e.code !== 'missing') break; }
    await store.save([{ ...w, laps, updatedAt: w.updatedAt + 1 }]);
  }
}
