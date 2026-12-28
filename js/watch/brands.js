// Oversetter svarene fra Polar og WHOOP til samme form som Garmin bruker, så resten av appen er lik for alle klokker. Rene funksjoner, dekket av tests/watch.test.js.
import { planWorkouts } from '../../supabase/functions/garmin/map.js';
/** @typedef {import('../calc.js').Workout} Workout */
/** @typedef {import('../health.js').Day} Day */
/** @typedef {Record<string, any>} Raw */

const num = (/** @type {any} */ v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const int = (/** @type {any} */ v) => { const n = num(v); return n === null ? null : Math.round(n); };
/** Polar skriver feltnavn både med bindestrek og understrek. @param {Raw|null|undefined} o @param {string} key */
const pick = (o, key) => o?.[key] ?? o?.[key.replace(/_/g, '-')] ?? null;
/** PT1H2M3.5S i sekunder. @param {any} v */
export function seconds(v) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(String(v ?? ''));
  return m ? (+(m[1] ?? 0) * 24 + +(m[2] ?? 0)) * 3600 + +(m[3] ?? 0) * 60 + +(m[4] ?? 0) : 0;
}
/** Fast tall-id per økt, så ingenting lagres dobbelt. 80 biter. @param {string} text */
export function idOf(text) {
  let out = '';
  for (let k = 0; k < 3; k++) { let h = (0x811c9dc5 ^ (k * 0x9e3779b1)) >>> 0; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; h = (h ^ (h >>> 15)) >>> 0; } h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0; out += ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, '0'); }
  return BigInt('0x' + out.slice(0, 20)).toString();
}
/** @type {[RegExp, string, string][]} idrett, nøkkel som hos Garmin, navn */
const SPORTS = [[/running|jogging/, 'running', 'Løpetur'], [/strength|weight ?lifting|powerlifting|functional.fitness|bodybuilding/, 'strength_training', 'Styrke'], [/ski|snowboard/, '', 'Ski'], [/cycl|bik|spinning/, '', 'Sykkel'], [/swim/, '', 'Svømming'], [/hik/, '', 'Fjelltur'], [/walk/, '', 'Gåtur'], [/paddle?_?tennis|padel/, 'padel', 'Padel'], [/tennis/, '', 'Tennis'], [/football|soccer/, '', 'Fotball'], [/yoga/, '', 'Yoga'], [/row/, '', 'Roing']];
/** @param {any} raw */
function sport(raw) {
  const key = String(raw || 'other').toLowerCase().replace(/[\s-]+/g, '_'), hit = SPORTS.find(([r]) => r.test(key));
  return { typeKey: hit?.[1] || key, name: hit?.[2] ?? (key === 'other' || key === 'activity' ? 'Økt' : key[0].toUpperCase() + key.slice(1).replace(/_/g, ' ')) };
}
const stamp = (/** @type {number} */ ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
/** @param {string} id @param {number} utc @param {number} offset minutter @param {number} duration @param {any} kind @param {Raw} more */
const activity = (id, utc, offset, duration, kind, more) => { const s = sport(kind); return { activityId: idOf(id), activityName: s.name, activityType: { typeKey: s.typeKey }, startTimeGMT: stamp(utc), startTimeLocal: stamp(utc + offset * 60000), duration, ...more }; };
/** @param {(number|null)[]} z sekunder i sone 1 til 5 */
const zones = (z) => Object.fromEntries(z.map((s, i) => [`hrTimeInZone_${i + 1}`, s]));
/** @param {string} date @param {Partial<Day>} v @returns {Day} */
const dayRow = (date, v) => ({ date, sleep_s: null, deep_s: null, light_s: null, rem_s: null, awake_s: null, sleep_score: null, stress: null, resting_hr: null, hrv: null, body_battery: null, vo2max: null, ...v });

/** @param {{exercises?:Raw[]|null, sleep?:{nights?:Raw[]}|null, recharge?:{recharges?:Raw[]}|null, physical?:any}} d @param {string} today */
export function fromPolar({ exercises, sleep, recharge, physical }, today) {
  const activities = (exercises ?? []).flatMap((e) => {
    const local = String(pick(e, 'start_time') ?? ''), offset = Number(pick(e, 'start_time_utc_offset') ?? 0), utc = Date.parse(local.slice(0, 19) + 'Z') - offset * 60000, hr = pick(e, 'heart_rate') ?? {}, pro = pick(e, 'training_load_pro');
    if (!e.id || !Number.isFinite(utc)) return [];
    const list = pick(e, 'heart_rate_zones'), z = [1, 2, 3, 4, 5].map((n) => { const x = Array.isArray(list) ? list.find((/** @type {Raw} */ q) => q.index === n) : null; return x ? seconds(pick(x, 'in_zone')) : null; });
    const detailed = pick(e, 'detailed_sport_info');
    return [activity('polar:' + e.id, utc, offset, seconds(e.duration), detailed && detailed !== 'OTHER' ? detailed : e.sport, { distance: e.distance, averageHR: hr.average, maxHR: hr.maximum, activityTrainingLoad: pick(pro, 'cardio_load'), ...zones(z) })];
  });
  /** @type {Map<string, Day>} */ const rows = new Map();
  const put = (/** @type {any} */ date, /** @type {Partial<Day>} */ v) => { if (/^\d{4}-\d\d-\d\d$/.test(date)) rows.set(date, { ...(rows.get(date) ?? dayRow(date, {})), ...v }); };
  for (const n of sleep?.nights ?? []) {
    const deep = pick(n, 'deep_sleep') ?? 0, light = pick(n, 'light_sleep') ?? 0, rem = pick(n, 'rem_sleep') ?? 0, sum = deep + light + rem + (pick(n, 'unrecognized_sleep_stage') ?? 0);
    if (sum > 0) put(n.date, { sleep_s: Math.round(sum), deep_s: Math.round(deep), light_s: Math.round(light), rem_s: Math.round(rem), awake_s: Math.round(pick(n, 'total_interruption_duration') ?? 0), sleep_score: int(pick(n, 'sleep_score')) });
  }
  for (const r of recharge?.recharges ?? []) put(r.date, { hrv: int(pick(r, 'heart_rate_variability_avg')) });
  const info = Array.isArray(physical) ? physical[physical.length - 1] : physical, vo2 = num(pick(info, 'vo2_max'));
  if (vo2) put(String(info.created ?? today).slice(0, 10), { vo2max: vo2 });
  return { activities, rows: [...rows.values()] };
}
/** @param {any} v «+01:00» i minutter */
const minutes = (v) => { const m = /^([+-])(\d\d):?(\d\d)$/.exec(String(v ?? '')); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0; };
/** @param {{workouts:Raw[], sleep:Raw[], recovery:Raw[]}} d @param {number} now */
export function fromWhoop({ workouts, sleep, recovery }, now) {
  const activities = workouts.flatMap((w) => {
    const start = Date.parse(w.start), end = Date.parse(w.end), s = w.score, z = s?.zone_durations;
    // Ferske økter regnes ut hos WHOOP først. De kommer med neste gang.
    if (!w.id || !(end > start) || (!s && end > now - 864e5)) return [];
    return [activity('whoop:' + w.id, start, minutes(w.timezone_offset), (end - start) / 1000, w.sport_name, { distance: s?.distance_meter, averageHR: s?.average_heart_rate, maxHR: s?.max_heart_rate, elevationGain: s?.altitude_gain_meter, ...(z ? zones(['one', 'two', 'three', 'four', 'five'].map((n) => (z[`zone_${n}_milli`] ?? 0) / 1000)) : {}) })];
  });
  /** @type {Map<string, Day>} */ const rows = new Map(); /** @type {Map<string, string>} */ const nights = new Map();
  for (const n of sleep) {
    const g = n.score?.stage_summary; if (n.nap || !g) continue;
    const date = new Date(Date.parse(n.end) + minutes(n.timezone_offset) * 60000).toISOString().slice(0, 10), s = (/** @type {string} */ k) => Math.round((g[k] ?? 0) / 1000);
    const deep = s('total_slow_wave_sleep_time_milli'), light = s('total_light_sleep_time_milli'), rem = s('total_rem_sleep_time_milli'), old = rows.get(date);
    nights.set(n.id, date);
    if (deep + light + rem > 0 && (old?.sleep_s ?? 0) < deep + light + rem) rows.set(date, dayRow(date, { sleep_s: deep + light + rem, deep_s: deep, light_s: light, rem_s: rem, awake_s: s('total_awake_time_milli'), sleep_score: int(n.score.sleep_performance_percentage) }));
  }
  for (const r of recovery) { const date = nights.get(r.sleep_id), row = date && rows.get(date); if (row && r.score) { row.resting_hr = int(r.score.resting_heart_rate); row.hrv = int(r.score.hrv_rmssd_milli); } }
  return { activities, rows: [...rows.values()] };
}
/** Øktene som skal lagres. Regler for sammenslåing og sletting er de samme som for Garmin. @param {any[]} activities @param {Workout[]} existing @param {'polar'|'whoop'} brand @param {number} now @returns {Workout[]} */
export const planBrand = (activities, existing, brand, now) => /** @type {any[]} */ (planWorkouts(activities, existing, now)).map((w) => (w.source === 'garmin' ? { ...w, source: brand } : w));
/** Nye verdier legges over de gamle. @param {Day[]} old @param {Day[]} next @param {string} oldest @returns {Day[]} */
export function mergeDays(old, next, oldest) {
  /** @type {Map<string, any>} */ const m = new Map(old.map((r) => [r.date, r]));
  for (const r of next) m.set(r.date, { ...m.get(r.date), ...Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null || !m.has(r.date) || !(k in m.get(r.date)))) });
  return [...m.values()].filter((r) => r.date >= oldest).sort((a, b) => (a.date < b.date ? -1 : 1));
}
