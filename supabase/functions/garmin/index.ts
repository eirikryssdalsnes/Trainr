// Henter egne data fra Garmin og legger dem i databasen. Kalles av tidsplanen hver time, og av appen når den åpnes.
// Garmin-nøkkelen ligger bare som hemmeligheten GARMIN_API_KEY. Den skrives aldri til logg eller svar.
import { addMetrics, dailyRows, heartRate, lacksMetrics, lapsOf, needLaps, needTemp, planWorkouts, tempAt, weatherUrl } from './map.js';
import { fitLaps, unzip } from './fit.js';

const HOST = 'https://personal.connectapi.garmin.com';
const DB = Deno.env.get('SUPABASE_URL')!, SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const APP = 'https://eirikryssdalsnes.github.io';
const CORS = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin' };
const DAY = 864e5, FRESH = 60000;
const LAPS_FROM = Date.UTC(2025, 0, 1), LAPS_MAX = 20; // runder hentes for noen turer om gangen
const TEMP_MAX = 60, TEMP_AT_ONCE = 4; // værtjenesten tar bare noen få kall samtidig
// deno-lint-ignore no-explicit-any
type Any = any;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Feil som skal vises i appen: key, rate eller garmin. */
class Problem extends Error { constructor(public code: string, detail = '') { super(`${code} ${detail}`); } }

async function db(path: string, method = 'GET', body?: unknown, prefer = 'return=minimal'): Promise<Any> {
  const r = await fetch(DB + path, { method, headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json', Prefer: prefer }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`database ${r.status} ${path.split('?')[0]} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}
const upsert = async (table: string, key: string, rows: unknown[]) => { for (let i = 0; i < rows.length; i += 100) await db(`/rest/v1/${table}?on_conflict=${key}`, 'POST', rows.slice(i, i + 100), 'resolution=merge-duplicates,return=minimal'); };

async function caller(req: Request): Promise<{ user: string; cron: boolean } | null> {
  const secret = req.headers.get('x-cron-secret');
  if (secret) { const user = await db('/rest/v1/rpc/garmin_caller', 'POST', { secret }); return user ? { user, cron: true } : null; }
  const auth = req.headers.get('authorization'); if (!auth) return null;
  const r = await fetch(`${DB}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: auth } });
  const id = r.ok ? (await r.json()).id : (await r.body?.cancel(), null);
  return id && id === (await db('/rest/v1/rpc/garmin_owner', 'POST', {})) ? { user: id, cron: false } : null;
}

async function garmin(key: string) {
  const r = await fetch(`${HOST}/personalapitoken-service/personal-api/personal-api-key/token`, { method: 'POST', headers: { Authorization: `ApiKey ${key}` } });
  const token = (await r.text()).trim();
  if (!r.ok) throw new Problem([400, 401, 403].includes(r.status) ? 'key' : r.status === 429 ? 'rate' : 'garmin', `token ${r.status}`);
  return async (path: string, file = false): Promise<Any> => {
    for (let n = 0; ; n++) {
      await wait(350);
      const x = await fetch(HOST + path, { headers: { Authorization: `Bearer ${token}`, Accept: file ? '*/*' : 'application/json' } });
      if (file && x.ok) return new Uint8Array(await x.arrayBuffer());
      const text = await x.text();
      if (x.status === 429 && n < 2) { await wait(5000 * (n + 1)); continue; }
      if (!x.ok) throw new Problem(x.status === 429 ? 'rate' : 'garmin', `${path.split('?')[0]} ${x.status}`);
      return text ? JSON.parse(text) : null;
    }
  };
}

async function run(user: string, state: Any) {
  const key = (Deno.env.get('GARMIN_API_KEY') ?? '').trim(); if (!key) throw new Problem('key', 'mangler');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const get = await garmin(key), now = Date.now(), first = !state?.history_done;
  const key_expires = await db('/rest/v1/rpc/garmin_key_seen', 'POST', { fingerprint: hash });
  // Klokka kan synke sent, så de siste dagene hentes på nytt hver gang. Første gang hentes ett år.
  const to = day(now + DAY), from = day(now - (first ? 363 : 10) * DAY);
  const days = (await get(`/usersummary-service/v2/dailysummaries?startDate=${from}&endDate=${day(now)}`))?.data ?? [];
  const sleep: Any[] = [];
  for (let a = Date.parse(from); a <= now; a += 28 * DAY) sleep.push(...((await get(`/sleep-service/sleep/dailySleepSummariesByDate?startDate=${day(a)}&endDate=${day(Math.min(a + 27 * DAY, now))}`)) ?? []));
  const hrv = (await get(`/hrv-service/hrv/daily/${from}/${day(now)}`))?.hrvSummaries ?? [];
  const vo2 = (await get(`/metrics-service/metrics/maxmet/daily/${from}/${day(now)}`)) ?? [];
  const activities: Any[] = [];
  for (let start = 0; ; start += 100) {
    const page = (await get(`/activitylist-service/activities/search/activities?start=${start}&limit=100${first ? '' : `&startDate=${from}&endDate=${to}`}`)) ?? [];
    activities.push(...page); if (page.length < 100 || start > 3000) break;
  }
  const raw = (kind: string, list: Any[], id: (x: Any) => string) => list.filter((x) => id(x)).map((data) => ({ user_id: user, kind, key: String(id(data)), data, fetched_at: new Date(now).toISOString() }));
  await upsert('garmin_raw', 'user_id,kind,key', [...raw('day', days, (x) => x.calendarDate), ...raw('sleep', sleep, (x) => x.calendarDate), ...raw('hrv', hrv, (x) => x.calendarDate), ...raw('vo2', vo2, (x) => x.generic?.calendarDate), ...raw('activity', activities, (x) => x.activityId)]);
  await upsert('daily_health', 'user_id,date', dailyRows({ days, sleep, hrv, vo2 }).map((r) => ({ ...r, user_id: user })));

  const existing: Any[] = [];
  for (let o = 0; ; o += 1000) { const page = await db(`/rest/v1/records?select=data&user_id=eq.${user}&store=eq.workouts&order=id&limit=1000&offset=${o}`); existing.push(...page.map((x: Any) => x.data)); if (page.length < 1000) break; }
  const plan = planWorkouts(activities, existing, now), cache = new Map<string, Any>();
  for (const w of plan) {
    if (w.deletedAt || !w.avgHr || w.start < now - 60 * DAY) continue; // pulskurven hentes for de siste to månedene
    if (!cache.has(w.date)) cache.set(w.date, await get(`/wellness-service/wellness/dailyHeartRate?date=${w.date}`).catch(() => null));
    const a = activities.find((x) => String(x.activityId) === w.garminActivityId), hr = heartRate(cache.get(w.date), Date.parse(a.startTimeGMT.replace(' ', 'T') + 'Z'), w.durationSec);
    if (hr) w.hr = hr;
  }
  // Eldre økter får tallene fra rådataene som alt er lagret.
  const all = new Map<string, Any>(existing.map((w) => [w.id, w])), out = new Map<string, Any>(), put = (w: Any) => { all.set(w.id, w); out.set(w.id, w); };
  plan.forEach(put);
  const lack = [...all.values()].filter(lacksMetrics).map((w) => w.garminActivityId);
  for (let i = 0; i < lack.length; i += 100) {
    const rows = await db(`/rest/v1/garmin_raw?select=data&user_id=eq.${user}&kind=eq.activity&key=in.(${lack.slice(i, i + 100).join(',')})`);
    addMetrics(rows.map((x: Any) => x.data), [...all.values()]).forEach(put);
  }
  // Temperaturen under løpeturene. Feiler det, prøves det igjen neste gang.
  const cold = needTemp([...all.values()]).slice(0, TEMP_MAX), places = new Map<string, Any>(); let temps = 0;
  if (cold.length) (await db(`/rest/v1/garmin_raw?select=data&user_id=eq.${user}&kind=eq.activity&key=in.(${cold.map((w) => w.garminActivityId).join(',')})`)).forEach((x: Any) => places.set(String(x.data.activityId), x.data));
  for (let i = 0, stop = false; i < cold.length && !stop; i += TEMP_AT_ONCE) {
    await Promise.all(cold.slice(i, i + TEMP_AT_ONCE).map(async (w) => {
      const a = places.get(w.garminActivityId), q = a && weatherUrl(a, now); let temp: number | null = null; if (!a) return;
      if (q) {
        const r = await fetch(q.url, { signal: AbortSignal.timeout(10000) }).catch(() => null);
        if (!r?.ok) { stop = true; await r?.body?.cancel(); console.error('vær', r?.status ?? 'ingen kontakt'); return; }
        temp = tempAt(await r.json(), q.at); if (temp === null && now - q.at < 14 * DAY) return; // kommer senere
      }
      put({ ...w, gm: { ...w.gm, temp }, updatedAt: out.has(w.id) ? w.updatedAt : w.updatedAt + 1 }); temps++;
    }));
  }
  // Rundene finnes bare i øktfilen. Mangler filen, lagres en tom liste, så det ikke prøves igjen.
  let laps = 0;
  for (const w of needLaps([...all.values()], LAPS_FROM).slice(0, LAPS_MAX)) {
    let list: Any[] = [], file: Uint8Array | null = null;
    try { file = await get(`/download-service/files/activity/${w.garminActivityId}`, true); } catch (e) {
      console.error('runder', String(e)); if (!/ 40[04]$/.test(String(e))) break; // resten lagres likevel, og rundene prøves igjen neste gang
    }
    try { const f = file && await unzip(file); if (f) list = lapsOf(fitLaps(f)); } catch (e) { console.error('runder', String(e)); }
    put({ ...w, laps: list, updatedAt: out.has(w.id) ? w.updatedAt : w.updatedAt + 1 }); laps++;
  }
  await upsert('records', 'user_id,store,id', [...out.values()].map((w) => ({ user_id: user, store: 'workouts', id: w.id, data: w, updated_at: new Date(w.updatedAt).toISOString() })));
  await upsert('garmin_sync', 'user_id', [{ user_id: user, synced_at: new Date().toISOString(), tried_at: new Date().toISOString(), error: null, key_expires, history_done: true }]);
  return { days: days.length, workouts: out.size, laps, temps };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });
  try {
    const who = req.method === 'POST' ? await caller(req) : null; if (!who) return reply({ error: 'nei' }, 401);
    const [state] = await db(`/rest/v1/garmin_sync?user_id=eq.${who.user}`);
    if (!who.cron && state?.tried_at && Date.now() - Date.parse(state.tried_at) < FRESH) return reply({ fresh: true });
    await upsert('garmin_sync', 'user_id', [{ user_id: who.user, tried_at: new Date().toISOString() }]);
    try { return reply(await run(who.user, state)); } catch (e) {
      console.error(String(e));
      await db(`/rest/v1/garmin_sync?user_id=eq.${who.user}`, 'PATCH', { error: e instanceof Problem ? e.code : 'garmin' });
      return reply({ error: e instanceof Problem ? e.code : 'garmin' }, 502);
    }
  } catch (e) { console.error(String(e)); return reply({ error: 'server' }, 500); }
});
