// @ts-nocheck
// Oversetter svarene fra Garmin til det appen bruker. Rene funksjoner, dekket av tests/garmin.test.js.

/** Positivt tall, ellers null. Garmin bruker 0, -1 og -2 når noe mangler. */
const pos = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const int = (v) => (pos(v) === null ? null : Math.round(v));
/** Null er en ekte verdi for faser, men bare når natten er målt. */
const phase = (v) => (typeof v === 'number' && v >= 0 ? Math.round(v) : null);

/** Garmins vurdering av hver del av natta: P, F, G eller E (dårlig til svært bra), med - eller + når tallet er under eller over det Garmin anbefaler. */
export function sleepParts(s) {
  const c = s.sleepScores; if (!c) return null;
  const of = (x, v) => { const q = /^(POOR|FAIR|GOOD|EXCELLENT)$/.test(x?.qualifierKey) ? x.qualifierKey[0] : null; return q && q + (typeof v !== 'number' ? '' : v < x.optimalStart ? '-' : v > x.optimalEnd ? '+' : ''); };
  const p = Object.entries({ len: of(c.totalDuration, s.sleepTimeSeconds), deep: of(c.deepPercentage, c.deepPercentage?.value), rem: of(c.remPercentage, c.remPercentage?.value), awake: of(c.awakeCount), calm: of(c.restlessness), stress: of(c.stress) }).filter(([, v]) => v);
  return p.length ? Object.fromEntries(p) : null;
}
/** Slår sammen svarene til én rad per dato. */
export function dailyRows({ days = [], sleep = [], hrv = [], vo2 = [] }) {
  const rows = new Map();
  const put = (date, v) => { if (!/^\d{4}-\d\d-\d\d/.test(date ?? '')) return; const k = date.slice(0, 10); rows.set(k, { ...(rows.get(k) ?? { date: k, sleep_s: null, deep_s: null, light_s: null, rem_s: null, awake_s: null, sleep_score: null, sleep_parts: null, sleep_hr: null, breath: null, resting_hr: null, hrv: null, vo2max: null, steps: null }), ...v }); };
  for (const d of days) put(d.calendarDate, { resting_hr: int(d.heartRate?.restingValue), steps: int(d.movement?.steps?.value) });
  for (const s of sleep) if (pos(s.sleepTimeSeconds)) put(s.calendarDate, { sleep_s: int(s.sleepTimeSeconds), deep_s: phase(s.deepSleepSeconds), light_s: phase(s.lightSleepSeconds), rem_s: phase(s.remSleepSeconds), awake_s: phase(s.awakeSleepSeconds), sleep_score: int(s.sleepScores?.overall?.value), sleep_parts: sleepParts(s), sleep_hr: int(s.avgHeartRate), breath: int(s.averageRespirationValue) });
  for (const h of hrv) put(h.calendarDate, { hrv: int(h.lastNightAvg) });
  for (const v of vo2) { const g = v.generic; if (g) put(g.calendarDate, { vo2max: pos(g.vo2MaxPreciseValue) ?? pos(g.vo2MaxValue) }); }
  // Dager helt uten målinger lagres ikke.
  return [...rows.values()].filter((r) => Object.entries(r).some(([k, v]) => k !== 'date' && v !== null)).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Fast id per aktivitet, så ingenting lagres dobbelt. */
export const recordId = (activityId) => { const h = BigInt(activityId).toString(16).padStart(20, '0').slice(-20); return `9a7c0de0-${h.slice(0, 4)}-4${h.slice(5, 8)}-8${h.slice(4, 5)}00-${h.slice(8, 20)}`; };
const utc = (s) => Date.parse(String(s).replace(' ', 'T').slice(0, 19) + 'Z');
/** Økter med øvelser og sett: styrke, sirkeltrening, crossfit, kjernetrening og lignende. */
const LIFTING = /strength|weight_?lift|powerlift|bodybuild|functional|circuit|cross_?fit|calisthenic|^core(_|$)/;
export const typeOf = (key = '') => (key.includes('running') ? 'lop' : LIFTING.test(key) ? 'styrke' : 'annet');

/** Det Garmin har regnet ut om økten: høydemeter, belastning, kadens, treningseffekt og sekunder i pulssone 1–5. Mangler noe, er feltet borte. */
export function metrics(a) {
  const v = { elev: int(a.elevationGain), load: int(a.activityTrainingLoad), cad: int(a.averageRunningCadenceInStepsPerMinute), effect: a.trainingEffectLabel && a.trainingEffectLabel !== 'UNKNOWN' ? a.trainingEffectLabel : null };
  const zones = [1, 2, 3, 4, 5].map((n) => int(a[`hrTimeInZone_${n}`]) ?? 0);
  const out = Object.fromEntries(Object.entries({ ...v, zones: zones.some((z) => z) ? zones : null }).filter(([, x]) => x !== null)), key = a.activityType?.typeKey ?? '';
  if (typeOf(key) !== 'lop') return { ...out, ...(hasSpeed(key) ? { mv: int(a.movingDuration) } : {}), ...(liftSport(key) ? runsDown(a) : isClimb(key) ? { down: int(a.elevationLoss), top: int(a.maxElevation) } : {}) };
  // Bakkejustert tempo i sekunder per km, og sekunder i bevegelse. null når klokka ikke har regnet det ut, så det ikke letes etter igjen.
  const gap = pos(a.avgGradeAdjustedSpeed); return { ...out, gap: gap ? Math.round(1000 / gap) : null, mv: int(a.movingDuration), ...(/treadmill|indoor|virtual/.test(key) ? { in: 1 } : {}) };
}
const plain = (key) => String(key ?? '').toLowerCase().replace(/[\s_-]+/g, ' ');
/** «Skøyteski» eller «Langrenn» når idretten er langrenn, ellers null. Klokkene skriver det på ulike måter. */
export function skiWord(key) {
  const k = plain(key); if (/roller|rulle|biathlon/.test(k)) return null;
  return /skate ski|skøyteski|freestyle (xc|cross country)|(xc|cross country) ski\w* (freestyle|skat)/.test(k) ? 'Skøyteski' : /langrenn|cross country ski|xc ski|nordic ski/.test(k) ? 'Langrenn' : null;
}
/** Idretter der farten i km/t sier noe: langrenn, rulleski og gange. */
export const hasSpeed = (key) => !!skiWord(key) || /walk|\bhik|\bgange|gåtur|fottur|fjelltur|turgåing|rulleski|roller ski/.test(plain(key));
/** Alpint og snowboard, der heisen er med i distansen og høydemeterne fra klokka. */
export const liftSport = (key) => { const k = plain(key); return /resort|snowboard|alpin|slalom|downhill|telemark/.test(k) && !/backcountry|topptur|bik|cycl|sykkel/.test(k); };
/** Fjelltur og topptur. */
export const isClimb = (key) => /\bhik|fottur|fjelltur|topptur|backcountry|randon/.test(plain(key));
/** Ballspill, der GPS og skritt ikke gir en distanse å stole på. «Paddling» er noe annet enn padel. */
export const isCourt = (key) => /tennis|squash|racquet|badminton|pickle|padd?el(?!ing)|volley|basketball|handball|håndball|floorball|innebandy/.test(plain(key));
/** Bare nedkjøringene i en alpintur: antall, km, høydemeter og toppfart i km/t. Uten inndeling fra klokka er bare høydemeterne og farten til å stole på. */
function runsDown(a) {
  const s = (Array.isArray(a.splitSummaries) ? a.splitSummaries : []).find((x) => x?.splitType === 'SKI_RUN_SPLIT'), fast = pos(s?.maxSpeed) ?? pos(a.maxSpeed), m = pos(s?.distance);
  return { down: int(s?.elevationLoss) ?? int(a.elevationLoss), ...(int(s?.noOfSplits) ? { runs: int(s.noOfSplits) } : {}), ...(m ? { runKm: Math.round(m / 10) / 100 } : {}), ...(fast ? { fast: Math.round(fast * 3.6) } : {}) };
}
/** Tallene som skal stå som null når klokka ikke har dem, så det ikke letes etter dem igjen. */
export const blanks = (w) => (w.type === 'lop' ? { gap: null, mv: null } : w.type === 'annet' ? { ...(hasSpeed(w.sport) ? { mv: null } : {}), ...(liftSport(w.sport) || isClimb(w.sport) ? { down: null } : {}) } : {});
/** Mangler økten tall fra Garmin? */
export const lacksMetrics = (w) => !w.deletedAt && !!w.garminActivityId && (!w.gm || Object.keys(blanks(w)).some((k) => w.gm[k] === undefined));
/** Løpeturer, langrenn og fjellturer som mangler temperatur, nyeste først. */
export const needTemp = (workouts) => workouts.filter((w) => !w.deletedAt && (w.type === 'lop' || skiWord(w.sport) || (w.type === 'annet' && isClimb(w.sport))) && w.garminActivityId && w.gm && !w.gm.in && w.gm.temp === undefined).sort((a, b) => b.start - a.start);
/** Adressen til været midt i turen, eller null uten sted. Stedet rundes av til omtrent 10 km. Ferske turer ligger bare i varselet. På fjellturer sendes høyden midt på turen også, til nærmeste 100 m, ellers kan temperaturen gjelde dalen. */
export function weatherUrl(a, now) {
  const { startLatitude: la, startLongitude: lo } = a; if (typeof la !== 'number' || typeof lo !== 'number') return null;
  const at = utc(a.startTimeGMT) + (a.duration ?? 0) * 500, day = new Date(at).toISOString().slice(0, 10);
  const { minElevation: lo2, maxElevation: hi } = a, up = isClimb(a.activityType?.typeKey) && typeof lo2 === 'number' && typeof hi === 'number' ? `&elevation=${Math.round((lo2 + hi) / 200) * 100}` : '';
  return { at, url: `https://${now - at < 60 * 864e5 ? 'api.open-meteo.com/v1/forecast' : 'archive-api.open-meteo.com/v1/archive'}?latitude=${la.toFixed(1)}&longitude=${lo.toFixed(1)}&start_date=${day}&end_date=${day}&hourly=temperature_2m&timezone=GMT${up}` };
}
/** Temperaturen i nærmeste time, i hele grader. */
export function tempAt(data, at) { const v = data?.hourly?.temperature_2m?.[Math.min(23, Math.round((at % 864e5) / 36e5))]; return typeof v === 'number' ? Math.round(v) : null; }
/** Runder som [km, sekunder, snittpuls, 1 ved pause]. Tom liste når det bare er én. Korte rester på under fem sekunder tas ikke med. */
export function lapsOf(list) {
  const l = list.filter((x) => x.s >= 5).map((x) => [Math.round((x.m ?? 0) / 10) / 100, Math.round(x.s), int(x.hr), ...(x.rest ? [1] : [])]);
  return l.length > 1 ? l.slice(0, 200) : [];
}
/** Legger tall fra Garmin på økter som mangler dem. updatedAt økes med ett, så det Eirik endrer på telefonen alltid vinner. Tall økten har fra før, røres ikke. */
export const addMetrics = (activities, workouts) => {
  const by = new Map(activities.map((a) => [String(a.activityId), a]));
  return workouts.flatMap((w) => { const a = lacksMetrics(w) ? by.get(w.garminActivityId) : null; return a ? [{ ...w, gm: { ...blanks(w), ...metrics(a), ...w.gm }, updatedAt: w.updatedAt + 1 }] : []; });
};
/** Løpeturer og langrenn som mangler runder, nyeste først. */
export const needLaps = (workouts, from) => workouts.filter((w) => !w.deletedAt && (w.type === 'lop' || skiWord(w.sport)) && w.garminActivityId && !w.laps && w.start >= from).sort((a, b) => b.start - a.start);

/** En aktivitet som økt i appen, eller null når den mangler tid. */
export function toWorkout(a, now) {
  const start = utc(a.startTimeGMT), sec = Math.round(a.duration ?? 0), type = typeOf(a.activityType?.typeKey);
  if (!Number.isFinite(start) || sec < 1) return null;
  const km = pos(a.distance) === null || type === 'styrke' ? null : Math.round(a.distance / 10) / 100;
  return {
    id: recordId(a.activityId), date: a.startTimeLocal.slice(0, 10), start, localStart: a.startTimeLocal.slice(11, 16), durationSec: sec, type,
    name: String(a.activityName || (type === 'lop' ? 'Løpetur' : type === 'styrke' ? 'Styrke' : 'Aktivitet')).slice(0, 60), templateId: null, km: km || null, exercises: [],
    source: 'garmin', garminActivityId: String(a.activityId), avgHr: int(a.averageHR), maxHr: int(a.maxHR), gm: metrics(a), ...(type === 'annet' ? { sport: a.activityType?.typeKey ?? 'other' } : {}), createdAt: start, updatedAt: now,
  };
}
/** Puls gjennom økten som [sekunder fra start, slag]. Dagens målinger kommer med noen minutters mellomrom. */
export function heartRate(day, start, sec) {
  const idx = (key, or) => day?.heartRateValueDescriptors?.find((d) => d.key === key)?.index ?? or, t = idx('timestamp', 0), h = idx('heartrate', 1);
  const list = (day?.heartRateValues ?? []).filter((v) => pos(v?.[h]) && v[t] >= start && v[t] <= start + sec * 1000).map((v) => [Math.round((v[t] - start) / 1000), v[h]]);
  return list.length >= 3 ? list : null;
}

/** Den manuelle økten en styrkeøkt fra klokka hører til: den som overlapper, eller den eneste uten klokkeslett samme dag. */
export function manualMatch(garmin, all) {
  if (garmin.type !== 'styrke') return null;
  const free = all.filter((w) => !w.deletedAt && w.source === 'manual' && w.type === 'styrke' && (!w.garminActivityId || w.garminActivityId === garmin.garminActivityId));
  const end = garmin.start + garmin.durationSec * 1000;
  const hit = free.find((w) => w.start && w.start < end && w.start + w.durationSec * 1000 > garmin.start);
  if (hit) return hit;
  const same = free.filter((w) => !w.start && w.date === garmin.date);
  return same.length === 1 ? same[0] : null;
}

/** Hvilke poster som skal skrives. Det Eirik har endret eller slettet i appen, røres ikke. */
export function planWorkouts(activities, existing, now) {
  const byId = new Map(existing.map((w) => [w.id, w])), out = [], taken = new Set(existing.filter((w) => w.source === 'manual' && !w.deletedAt && w.garminActivityId).map((w) => w.garminActivityId));
  for (const a of activities) {
    const g = toWorkout(a, now); if (!g) continue;
    const old = byId.get(g.id); if (taken.has(g.garminActivityId)) continue;
    if (old?.deletedAt && !old.mergedInto) continue; // slettet i appen
    // Har klokkeøkten fått øvelser i appen, er den ferdig, og slås ikke sammen med en annen.
    const m = g.type === 'styrke' && !old?.exercises?.length ? manualMatch(g, [...byId.values()]) : null;
    if (m && (!old?.mergedInto || old.mergedInto === m.id)) {
      // Sett og vekt fra appen gjelder, puls og varighet fra Garmin.
      const merged = { ...m, durationSec: g.durationSec, start: m.start ?? g.start, localStart: g.localStart, garminActivityId: g.garminActivityId, avgHr: g.avgHr, maxHr: g.maxHr, gm: g.gm, updatedAt: now };
      byId.set(m.id, merged); taken.add(g.garminActivityId); out.push(merged);
      const gone = { id: g.id, deletedAt: now, updatedAt: now, mergedInto: m.id }; byId.set(g.id, gone); out.push(gone);
    } else if (!old) { byId.set(g.id, g); out.push(g); }
  }
  return out;
}
