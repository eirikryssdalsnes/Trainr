// Innlogging hos Polar og WHOOP, og henting av brukerens data derfra. Tilgangen og helsedataene sendes rett til telefonen. De lagres ikke her og skrives aldri til logg.
// Hemmeligheter: POLAR_CLIENT_ID, POLAR_CLIENT_SECRET, WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET.
const DB = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const APP = 'https://eirikryssdalsnes.github.io', BACK = `${APP}/Trainr/`;
const CORS = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin' };
const POLAR = 'https://www.polaraccesslink.com/v3', POLAR4 = 'https://www.polaraccesslink.com/v4/data', WHOOP = 'https://api.prod.whoop.com';
// deno-lint-ignore no-explicit-any
type Any = any;
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
/** Bare disse adressene kan hentes. */
const PATHS: Record<string, Record<string, string>> = {
  polar: { exercises: `${POLAR}/exercises?zones=true`, sleep: `${POLAR}/users/sleep`, recharge: `${POLAR}/users/nightly-recharge`, physical: `${POLAR}/users/physical-info`, exercise: `${POLAR}/exercises/` },
  whoop: { workouts: `${WHOOP}/developer/v2/activity/workout`, sleep: `${WHOOP}/developer/v2/activity/sleep`, recovery: `${WHOOP}/developer/v2/recovery` },
};
/** Lista i svaret. Noen svar er en ren liste, selv om beskrivelsen fra Polar sier noe annet. */
const rows = (d: Any, list: Any): Any[] => (Array.isArray(d) ? d : Array.isArray(list) ? list : []);
const mean = (v: Any[]): number | null => { const l = v.filter((x) => typeof x === 'number' && x > 0); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };
/** Polars nye løsning (v4), som henter for en valgt periode. Med features kan det bare hentes én dag om gangen. */
const V4: Record<string, { path: string; features?: string[]; dates?: boolean; slim: (d: Any) => Any }> = {
  sessions: { path: '/training-sessions/list', dates: true, slim: (d) => (d?.trainingSessions ?? []).map(session) },
  day: { path: '/training-sessions/list', dates: true, features: ['samples', 'zones', 'laps', 'statistics', 'training-load-report'], slim: (d) => (d?.trainingSessions ?? []).map(session) },
  night: { path: '/sleeps', dates: true, features: ['sleep-evaluation', 'sleep-score'], slim: (d) => rows(d, d?.nightSleeps).map((n: Any) => ({ date: n.sleepDate, asleep: n.sleepEvaluation?.asleepDuration, phases: n.sleepEvaluation?.phaseDurations, score: n.sleepScore?.sleepScore })) },
  recharge: { path: '/nightly-recharge-results', dates: true, slim: (d) => rows(d, d?.nightlyRechargeResults?.nightlyRechargeResults ?? d?.nightlyRechargeResults).map((r: Any) => ({ date: r.sleepResultDate, rmssd: r.meanNightlyRecoveryRmssd, rri: r.meanNightlyRecoveryRri, resp: r.meanNightlyRecoveryRespirationInterval, breaths: mean((r.breathingRateSamples ?? []).flatMap((s: Any) => s?.breathingRateValues ?? [])) })) },
  sports: { path: '/sports/list', slim: (d) => Object.fromEntries(rows(d, d?.sports).map((s: Any) => [String(s.id?.id ?? s.id), s.name ?? s.localizedNames?.en?.longName ?? '']).filter((x: Any) => x[1])) },
};
const tenth = (v: number) => Math.round(v * 10) / 10;
/** Bare det appen bruker. Ruten, notatet og nøyaktig sted stopper her. Telefonen får omtrentlig startsted, til været. */
function session(s: Any): Any {
  const here = typeof s.latitude === 'number' && typeof s.longitude === 'number' && (s.latitude || s.longitude), parts = s.exercises ?? [];
  return {
    id: s.identifier?.id, start: s.startTime, offset: s.timezoneOffsetMinutes ?? 0, ms: s.durationMillis, m: s.distanceMeters, hr: s.hrAvg, max: s.hrMax, sport: String(s.sport?.id ?? parts[0]?.sport?.id ?? ''), place: here ? [tenth(s.latitude), tenth(s.longitude)] : null,
    load: s.trainingLoadReport?.cardioLoad ?? parts[0]?.trainingLoadReport?.cardioLoad ?? null,
    exercises: parts.map((e: Any) => ({ zones: e.zones, samples: (e.samples?.samples ?? []).filter((x: Any) => ['HEART_RATE', 'ALTITUDE', 'DISTANCE', 'CADENCE'].includes(x.type)), laps: (e.laps?.laps?.length ? e.laps.laps : e.laps?.autoLaps ?? []).map((l: Any) => ({ ms: l.durationMillis, m: l.distanceMeters, hr: l.statistics?.statistics?.find((x: Any) => x.type === 'STATISTICS_TYPE_HEART_RATE')?.avg ?? null })) })),
  };
}
const text = (v: unknown, max = 4000) => (typeof v === 'string' && v.length > 0 && v.length <= max && !/[\r\n]/.test(v) ? v : null);
/** Svar fra tjenesten: status og JSON. Selve innholdet logges aldri. */
async function call(url: string, init: RequestInit = {}): Promise<{ status: number; data: Any }> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(25000) }), t = await r.text();
  let data = null; try { data = t ? JSON.parse(t) : null; } catch { /* ikke JSON */ }
  if (!r.ok) console.error('svar', r.status, new URL(url).pathname);
  return { status: r.status, data: r.ok ? data : null };
}
async function userOf(req: Request): Promise<string | null> {
  const auth = req.headers.get('authorization'); if (!auth) return null;
  const r = await fetch(`${DB}/auth/v1/user`, { headers: { apikey: KEY, Authorization: auth } });
  if (!r.ok) { await r.body?.cancel(); return null; }
  return (await r.json()).id ?? null;
}
const form = (v: Record<string, string>) => ({ method: 'POST', body: new URLSearchParams(v).toString() });
const whoopToken = (v: Record<string, string>) => call(`${WHOOP}/oauth/oauth2/token`, { ...form({ ...v, client_id: env('WHOOP_CLIENT_ID'), client_secret: env('WHOOP_CLIENT_SECRET') }), headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } });
const polarToken = (v: Record<string, string>) => call('https://auth.polar.com/oauth/token', { ...form(v), headers: { Authorization: `Basic ${btoa(`${env('POLAR_CLIENT_ID')}:${env('POLAR_CLIENT_SECRET')}`)}`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } });
const pass = (d: Any) => ({ access: d.access_token, refresh: d.refresh_token ?? null, expiresIn: d.expires_in ?? null, user: d.x_user_id ?? null });

async function handle(user: string, q: Any): Promise<{ status: number; body: Any }> {
  if (q.action === 'config') { const id = (b: string) => (env(`${b}_CLIENT_ID`) && env(`${b}_CLIENT_SECRET`) ? env(`${b}_CLIENT_ID`) : null); return { status: 200, body: { polar: id('POLAR'), whoop: id('WHOOP') } }; }
  const brand = q.brand === 'polar' || q.brand === 'whoop' ? q.brand : null; if (!brand) return { status: 400, body: { error: 'ukjent' } };
  const fail = (s: number) => ({ status: 200, body: { status: s } }); // status fra tjenesten, ikke fra oss
  if (q.action === 'code') {
    const code = text(q.code); if (!code) return { status: 400, body: { error: 'ugyldig' } };
    if (brand === 'whoop') { const r = await whoopToken({ grant_type: 'authorization_code', code, redirect_uri: BACK }); return r.data?.access_token ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(r.status); }
    const r = await polarToken({ grant_type: 'authorization_code', code, redirect_uri: BACK }); return r.data?.access_token ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(r.status);
  }
  if (q.action === 'refresh') {
    const refresh = text(q.refresh); if (!refresh) return { status: 400, body: { error: 'ugyldig' } };
    const r = brand === 'polar' ? await polarToken({ grant_type: 'refresh_token', refresh_token: refresh }) : await whoopToken({ grant_type: 'refresh_token', refresh_token: refresh, scope: 'offline' }); return r.data?.access_token ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(r.status);
  }
  const access = text(q.access); if (!access) return { status: 400, body: { error: 'ugyldig' } };
  const headers = { Authorization: `Bearer ${access}`, Accept: 'application/json' };
  if (q.action === 'get' && brand === 'polar' && q.v === 4) {
    const w = Object.hasOwn(V4, q.what) ? V4[q.what] : null, ok = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v); if (!w || (w.dates && !(ok(q.from) && ok(q.to)))) return { status: 400, body: { error: 'ukjent' } };
    // Datoen må ha klokkeslett for økter. Beskrivelsen fra Polar sier ikke det, så blir den ene måten avvist, prøves den andre.
    let r = { status: 400, data: null as Any };
    for (const [clock, comma] of [['T00:00:00', false], ['', false], ['T00:00:00', true]] as [string, boolean][]) {
      if (r.status !== 400) break;
      const url = new URL(POLAR4 + w.path); if (w.dates) { url.searchParams.set('from', q.from + clock); url.searchParams.set('to', q.to + clock); }
      if (comma && w.features) url.searchParams.set('features', w.features.join(',')); else for (const f of w.features ?? []) url.searchParams.append('features', f);
      r = await call(url.href, { headers });
    }
    if (r.status === 404 || r.status === 204) return { status: 200, body: { status: 204 } };
    return { status: 200, body: { status: r.status, data: r.data === null ? null : w.slim(r.data) } };
  }
  if (q.action === 'get') {
    const path = PATHS[brand][q.what]; if (!path) return { status: 400, body: { error: 'ukjent' } };
    const id = brand === 'polar' && q.what === 'exercise' ? text(q.id, 40) : ''; if (id === null || (id && !/^[A-Za-z0-9_-]+$/.test(id)) || (q.what === 'exercise' && !id)) return { status: 400, body: { error: 'ugyldig' } };
    const url = new URL(path + (id ? `${id}?samples=true&zones=true&route=true` : ''));
    if (brand === 'whoop') { url.searchParams.set('limit', '25'); for (const k of ['start', 'nextToken']) { const v = text(q[k], 500); if (v) url.searchParams.set(k, v); } }
    const r = await call(url.href, { headers });
    // Ruten stopper her. Telefonen får bare omtrentlig startsted, til været.
    if (id && r.data) { const p = r.data.route?.[0], ok = typeof p?.latitude === 'number' && typeof p?.longitude === 'number'; r.data = { ...r.data, route: undefined, place: ok ? [Math.round(p.latitude * 10) / 10, Math.round(p.longitude * 10) / 10] : null }; }
    return { status: 200, body: { status: r.status, data: r.data } };
  }
  if (q.action === 'leave' && brand === 'polar' && q.v === 4) return { status: 200, body: { status: 204 } }; // v4 har ingen måte å melde fra på. Tilgangen fjernes hos Polar
  if (q.action === 'leave') {
    const id = String(q.user ?? ''); if (brand === 'polar' && !/^\d{1,20}$/.test(id)) return { status: 400, body: { error: 'ugyldig' } };
    const r = await call(brand === 'polar' ? `${POLAR}/users/${id}` : `${WHOOP}/developer/v2/user/access`, { method: 'DELETE', headers }); return { status: 200, body: { status: r.status } };
  }
  return { status: 400, body: { error: 'ukjent' } };
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });
  try {
    const user = req.method === 'POST' ? await userOf(req) : null; if (!user) return reply({ error: 'nei' }, 401);
    const { status, body } = await handle(user, await req.json()); return reply(body, status);
  } catch (e) { console.error('klokke', e instanceof Error ? e.name : 'feil'); return reply({ error: 'server' }, 500); }
});
