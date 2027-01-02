// Oversetter svarene fra Polar og WHOOP til samme form som Garmin bruker, så resten av appen er lik for alle klokker. Rene funksjoner, dekket av tests/watch.test.js.
import { lapsOf, planWorkouts, recordId } from '../../supabase/functions/garmin/map.js';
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
const SPORTS = [[/running|jogging/, 'running', 'Løpetur'], [/roller_ski/, '', 'Rulleski'], [/backcountry/, '', 'Topptur'], [/downhill|snowboard|telemark/, '', 'Alpint'], [/biathlon/, '', 'Skiskyting'], [/strength|weight ?lifting|powerlifting|functional.fitness|bodybuilding/, 'strength_training', 'Styrke'], [/ski|snowboard/, '', 'Ski'], [/cycl|bik|spinning/, '', 'Sykkel'], [/swim/, '', 'Svømming'], [/hik/, '', 'Fjelltur'], [/walk/, '', 'Gåtur'], [/paddle?_?tennis|padel/, 'padel', 'Padel'], [/tennis/, '', 'Tennis'], [/football|soccer/, '', 'Fotball'], [/yoga/, '', 'Yoga'], [/row/, '', 'Roing'], [/skat/, '', 'Skøyter'], [/cross_trainer/, '', 'Ellipse'], [/circuit/, '', 'Sirkeltrening'], [/functional/, '', 'Funksjonell trening'], [/^core$/, '', 'Kjernetrening'], [/mobility|stretching/, '', 'Bevegelighet'], [/group_exercise/, '', 'Gruppetime'], [/climbing/, '', 'Klatring'], [/orienteering/, '', 'Orientering'], [/handball/, '', 'Håndball'], [/floorball/, '', 'Innebandy'], [/kayak|canoe/, '', 'Padling'], [/snowshoe/, '', 'Truger'], [/^other_(in|out)door$/, 'other', 'Økt']];
/** @param {any} raw */
function sport(raw) {
  const key = String(raw || 'other').toLowerCase().replace(/[\s-]+/g, '_'), hit = SPORTS.find(([r]) => r.test(key));
  return { typeKey: hit?.[1] === 'running' && /treadmill|indoor/.test(key) ? 'treadmill_running' : hit?.[1] || key, name: hit?.[2] ?? (key === 'other' || key === 'activity' ? 'Økt' : key[0].toUpperCase() + key.slice(1).replace(/_/g, ' ')) };
}
const stamp = (/** @type {number} */ ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
/** @param {string} id @param {number} utc @param {number} offset minutter @param {number} duration @param {any} kind @param {Raw} more */
const activity = (id, utc, offset, duration, kind, more) => { const s = sport(kind); return { activityId: idOf(id), activityName: s.name, activityType: { typeKey: s.typeKey }, startTimeGMT: stamp(utc), startTimeLocal: stamp(utc + offset * 60000), duration, ...more }; };
/** @param {(number|null)[]} z sekunder i sone 1 til 5 */
const zones = (z) => Object.fromEntries(z.map((s, i) => [`hrTimeInZone_${i + 1}`, s]));
/** @param {string} date @param {Partial<Day>} v @returns {Day} */
const dayRow = (date, v) => ({ date, sleep_s: null, deep_s: null, light_s: null, rem_s: null, awake_s: null, sleep_score: null, resting_hr: null, hrv: null, vo2max: null, steps: null, ...v });

/** Hva stigning og fall koster, mot flat vei (Minetti 2002). @param {number} g */
const slope = (g) => (((((155.4 * g - 30.4) * g - 43.3) * g + 46.3) * g + 19.5) * g + 3.6) / 3.6;
/** Polars faste nummer på idrettene, til når lista fra Polar mangler eller er ufullstendig. */
const NUMBERS = '1 Running,2 Cycling,3 Walking,4 Jogging,5 Mountain biking,6 Skiing,7 Downhill skiing,8 Rowing,9 Nordic walking,10 Skating,11 Hiking,12 Tennis,13 Squash,14 Badminton,15 Strength training,16 Other outdoor,17 Treadmill running,18 Indoor cycling,19 Road running,20 Circuit training,22 Snowboarding,23 Swimming,24 Freestyle XC skiing,25 Classic XC skiing,27 Trail running,28 Ice skating,29 Inline skating,30 Roller skating,32 Group exercise,33 Yoga,34 Crossfit,35 Golf,36 Track&field running,38 Road cycling,39 Soccer,41 Basketball,45 Volleyball,46 Ice hockey,47 Football,48 Handball,51 Floorball,52 Dancing,55 Cross-trainer,57 Functional training,58 Bootcamp,59 Freestyle roller skiing,60 Classic roller skiing,61 Aerobics,65 Pilates,66 Stretching,68 Triathlon,69 Duathlon,83 Other indoor,84 Orienteering,85 Ski orienteering,87 Biathlon,92 Ultra running,94 Climbing (indoor),95 Kayaking,96 Canoeing,103 Pool swimming,105 Open water swimming,109 Boxing,111 Mobility (dynamic),112 Telemark skiing,113 Backcountry skiing,116 Snowshoe trekking,117 Indoor rowing,118 Spinning,126 Core,127 Mobility (static)';
/** @type {Record<string, string>} */
export const POLAR_SPORTS = Object.fromEntries(NUMBERS.split(',').map((x) => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]));
/** Glatter ut høyden, så småfeil i målingen ikke blir til bakker. @param {number[]} v @param {number} r */
const smooth = (v, r) => v.map((_, i) => { const p = v.slice(Math.max(0, i - r), i + r + 1); return p.reduce((a, b) => a + b, 0) / p.length; });
/** Summen av stigningene på minst to meter. @param {number[]} h */
function climbed(h) {
  let up = 0, low = h[0], top = h[0];
  for (const x of h) { if (x > top) top = x; if (top - low >= 2 && (x < top - 1 || x === h[h.length - 1])) { up += top - low; low = x; top = x; } if (x < low) { low = x; top = x; } }
  return up;
}
/** Det målingene gjennom en Polar-økt gir: puls, høydemeter, bakkejustert fart og kadens, med Garmins navn på feltene. @param {Raw} e */
export function polarDetails(e) {
  const read = (/** @type {number} */ type) => { const s = (e.samples ?? []).find((/** @type {Raw} */ x) => Number(pick(x, 'sample_type')) === type), rate = Number(pick(s, 'recording_rate')) || 1; return s?.data ? { rate, v: String(s.data).split(',').map((x) => (x.trim() === '' || x.trim().toUpperCase() === 'NULL' ? NaN : Number(x))) } : null; };
  const hr = read(0), alt = read(3), dist = read(10), cad = read(8), run = /RUN|JOG/i.test(String(pick(e, 'detailed_sport_info') ?? e.sport)); 
  /** @type {Raw} */
  const more = {};
  /** @type {[number, number][]} */
  let curve = [];
  // Hvert punkt er snittet for sin del av økten, rundt 60 i alt. Enkeltmålinger ville hoppet mye mer enn pulsen gjør.
  if (hr) { const step = Math.max(1, Math.ceil(hr.v.length / 60)); for (let i = 0; i < hr.v.length; i += step) { const p = hr.v.slice(i, i + step).filter((b) => b > 0); if (p.length) curve.push([Math.round((i + step / 2) * hr.rate), Math.round(p.reduce((a, b) => a + b, 0) / p.length)]); } }
  const steps = cad?.v.filter((x) => x > 0) ?? []; if (steps.length) more.averageRunningCadenceInStepsPerMinute = steps.reduce((a, b) => a + b, 0) / steps.length;
  if (alt && alt.v.every(Number.isFinite) && alt.v.length > 10) {
    const h = smooth(alt.v, Math.ceil(15 / alt.rate)); more.elevationGain = climbed(h); more.elevationLoss = climbed(h.map((x) => -x)); more.maxElevation = Math.max(...h);
    if (run && dist && dist.rate === alt.rate && dist.v.length === alt.v.length && dist.v.every(Number.isFinite)) {
      const n = Math.max(1, Math.round(30 / alt.rate)); let even = 0, sec = 0;
      for (let i = 0; i + n < h.length; i += n) { const d = dist.v[i + n] - dist.v[i]; if (d < 5) continue; even += d * slope(Math.max(-0.3, Math.min(0.3, (h[i + n] - h[i]) / d))); sec += n * alt.rate; }
      if (sec > 300) more.avgGradeAdjustedSpeed = even / sec;
    }
  }
  if (Array.isArray(e.place)) [more.startLatitude, more.startLongitude] = e.place;
  return { more, curve };
}
/** Id-en økten får i appen. @param {any} id */
export const polarId = (id) => recordId(idOf('polar:' + id));
/** Pust i minuttet. Tall utenfor det et menneske puster i søvn, brukes ikke. @param {...any} v den første som er mulig, gjelder */
const breathOf = (...v) => { const x = v.map(Number).find((n) => n >= 6 && n <= 30); return x ? Math.round(x * 10) / 10 : null; };
/** @param {{exercises?:Raw[]|null, sleep?:{nights?:Raw[]}|null, recharge?:{recharges?:Raw[]}|null}} d */
export function fromPolar({ exercises, sleep, recharge }) {
  const activities = (exercises ?? []).flatMap((e) => {
    const local = String(pick(e, 'start_time') ?? ''), offset = Number(pick(e, 'start_time_utc_offset') ?? 0), utc = Date.parse(local.slice(0, 19) + 'Z') - offset * 60000, hr = pick(e, 'heart_rate') ?? {}, pro = pick(e, 'training_load_pro');
    if (!e.id || !Number.isFinite(utc)) return [];
    const list = pick(e, 'heart_rate_zones'), z = [1, 2, 3, 4, 5].map((n) => { const x = Array.isArray(list) ? list.find((/** @type {Raw} */ q) => q.index === n) : null; return x ? seconds(pick(x, 'in_zone')) : null; });
    const detailed = pick(e, 'detailed_sport_info');
    return [activity('polar:' + e.id, utc, offset, seconds(e.duration), detailed && detailed !== 'OTHER' ? detailed : e.sport, { distance: e.distance, averageHR: hr.average, maxHR: hr.maximum, activityTrainingLoad: pick(pro, 'cardio_load'), ...zones(z), ...(e.samples || e.place ? polarDetails(e).more : {}) })];
  });
  /** @type {Map<string, Day>} */ const rows = new Map();
  const put = (/** @type {any} */ date, /** @type {Partial<Day>} */ v) => { if (/^\d{4}-\d\d-\d\d$/.test(date)) rows.set(date, { ...(rows.get(date) ?? dayRow(date, {})), ...v }); };
  for (const n of sleep?.nights ?? []) {
    const deep = pick(n, 'deep_sleep') ?? 0, light = pick(n, 'light_sleep') ?? 0, rem = pick(n, 'rem_sleep') ?? 0, sum = deep + light + rem + (pick(n, 'unrecognized_sleep_stage') ?? 0);
    if (sum > 0) put(n.date, { sleep_s: Math.round(sum), deep_s: Math.round(deep), light_s: Math.round(light), rem_s: Math.round(rem), awake_s: Math.round(pick(n, 'total_interruption_duration') ?? 0), sleep_score: int(pick(n, 'sleep_score')) });
  }
  for (const r of recharge?.recharges ?? []) put(r.date, { hrv: int(pick(r, 'heart_rate_variability_avg')), resting_hr: int(pick(r, 'heart_rate_avg')), breath: breathOf(pick(r, 'breathing_rate_avg')) }); // målt de første fire timene av søvnen. Hvilepulsen i profilen er bare et tall man skriver inn
  return { activities, rows: [...rows.values()] };
}
const secs = (/** @type {any} */ v) => { const m = /^([\d.]+)s$/.exec(String(v ?? '')); return m ? Math.round(+m[1]) : 0; };
const TYPES = /** @type {Record<string, number>} */ ({ HEART_RATE: 0, ALTITUDE: 3, CADENCE: 8, DISTANCE: 10 });
/** Øktene fra Polars nye løsning (v4), slik serveren gir dem. sports er navnet på idrettene etter nummer.
 * @param {Raw[]} sessions @param {Record<string, string>} sports @returns {{id:string, activity:any, curve:[number, number][], laps:any[]}[]} */
export function fromPolar4(sessions, sports) {
  return sessions.flatMap((s) => {
    const utc = Date.parse(String(s.start ?? '').slice(0, 19) + 'Z') - (Number(s.offset) || 0) * 60000; if (!s.id || !Number.isFinite(utc) || !num(s.ms)) return [];
    const parts = /** @type {Raw[]} */ (s.exercises ?? []), name = sports[s.sport] ?? POLAR_SPORTS[s.sport] ?? '', z = [0, 0, 0, 0, 0];
    for (const e of parts) { const h = (e.zones ?? []).find((/** @type {Raw} */ x) => x.type === 'ZONE_TYPE_HEART_RATE')?.zones ?? []; [...h].sort((a, b) => a.lowerLimit - b.lowerLimit).slice(-5).forEach((q, i) => { z[i] += (Number(q.inZone) || 0) / 1000; }); }
    // Målingene gjøres om til samme form som i den gamle løsningen, så regnestykkene er de samme. Har økten flere deler, brukes de ikke.
    const samples = parts.length === 1 ? (parts[0].samples ?? []).filter((/** @type {Raw} */ x) => x.type in TYPES && num(x.intervalMillis)).map((/** @type {Raw} */ x) => ({ sample_type: TYPES[x.type], recording_rate: x.intervalMillis / 1000, data: (x.values ?? []).map((/** @type {any} */ v) => (typeof v === 'number' ? v : '')).join(',') })) : [];
    const d = polarDetails({ sport: name, samples, place: s.place }), cad = d.more.averageRunningCadenceInStepsPerMinute; if (cad && cad < 120) d.more.averageRunningCadenceInStepsPerMinute = cad * 2; // skritt med én fot
    const laps = parts.length === 1 ? lapsOf((parts[0].laps ?? []).map((/** @type {Raw} */ l) => ({ m: l.m, s: (l.ms ?? 0) / 1000, hr: l.hr }))) : [];
    return [{ id: polarId(s.id), curve: d.curve, laps, activity: activity('polar:' + s.id, utc, Number(s.offset) || 0, s.ms / 1000, name, { distance: s.m, averageHR: s.hr, maxHR: s.max, activityTrainingLoad: s.load, ...zones(z), ...d.more }) }];
  });
}
/** Søvn, HRV, puls og pust i søvn fra v4. @param {{nights:Raw[], recharge:Raw[]|null}} d @returns {Day[]} */
export function polarDays({ nights, recharge }) {
  /** @type {Map<string, Day>} */ const rows = new Map(), put = (/** @type {any} */ date, /** @type {Partial<Day>} */ v) => { const k = String(date ?? '').slice(0, 10); if (/^\d{4}-\d\d-\d\d$/.test(k)) rows.set(k, { ...(rows.get(k) ?? dayRow(k, {})), ...v }); };
  for (const n of nights) { const p = n.phases ?? {}, deep = secs(p.deep), light = secs(p.light), rem = secs(p.rem), all = secs(n.asleep) || deep + light + rem; if (all) put(n.date, { sleep_s: all, deep_s: deep, light_s: light, rem_s: rem, awake_s: secs(p.wake), sleep_score: int(n.score) }); }
  for (const r of recharge ?? []) { const hr = 60000 / r.rri; if (r.rmssd >= 5 && r.rmssd <= 300) put(r.date, { hrv: int(r.rmssd) }); if (hr >= 25 && hr <= 120) put(r.date, { resting_hr: int(hr) }); const breath = breathOf(60000 / r.resp, r.breaths); if (breath) put(r.date, { breath }); } // rri er tiden mellom slagene i millisekunder. Polar sier ikke enheten for resp, men den er trolig den samme. breaths er snittet av målingene gjennom natta
  return [...rows.values()];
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
