// Innlogging hos Polar og WHOOP, og henting av brukerens data derfra. Tilgangen og helsedataene sendes rett til telefonen. De lagres ikke her og skrives aldri til logg.
// Hemmeligheter: POLAR_CLIENT_ID, POLAR_CLIENT_SECRET, WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET.
const DB = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const APP = 'https://eirikryssdalsnes.github.io', BACK = `${APP}/Trainr/`;
const CORS = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin' };
const POLAR = 'https://www.polaraccesslink.com/v3', WHOOP = 'https://api.prod.whoop.com';
// deno-lint-ignore no-explicit-any
type Any = any;
const env = (k: string) => (Deno.env.get(k) ?? '').trim();
/** Bare disse adressene kan hentes. */
const PATHS: Record<string, Record<string, string>> = {
  polar: { exercises: `${POLAR}/exercises?zones=true`, sleep: `${POLAR}/users/sleep`, recharge: `${POLAR}/users/nightly-recharge`, physical: `${POLAR}/users/physical-info`, exercise: `${POLAR}/exercises/` },
  whoop: { workouts: `${WHOOP}/developer/v2/activity/workout`, sleep: `${WHOOP}/developer/v2/activity/sleep`, recovery: `${WHOOP}/developer/v2/recovery` },
};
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
const pass = (d: Any) => ({ access: d.access_token, refresh: d.refresh_token ?? null, expiresIn: d.expires_in ?? null, user: d.x_user_id ?? null });

async function handle(user: string, q: Any): Promise<{ status: number; body: Any }> {
  if (q.action === 'config') { const id = (b: string) => (env(`${b}_CLIENT_ID`) && env(`${b}_CLIENT_SECRET`) ? env(`${b}_CLIENT_ID`) : null); return { status: 200, body: { polar: id('POLAR'), whoop: id('WHOOP') } }; }
  const brand = q.brand === 'polar' || q.brand === 'whoop' ? q.brand : null; if (!brand) return { status: 400, body: { error: 'ukjent' } };
  const fail = (s: number) => ({ status: 200, body: { status: s } }); // status fra tjenesten, ikke fra oss
  if (q.action === 'code') {
    const code = text(q.code); if (!code) return { status: 400, body: { error: 'ugyldig' } };
    if (brand === 'whoop') { const r = await whoopToken({ grant_type: 'authorization_code', code, redirect_uri: BACK }); return r.data?.access_token ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(r.status); }
    const r = await call('https://polarremote.com/v2/oauth2/token', { ...form({ grant_type: 'authorization_code', code, redirect_uri: BACK }), headers: { Authorization: `Basic ${btoa(`${env('POLAR_CLIENT_ID')}:${env('POLAR_CLIENT_SECRET')}`)}`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json;charset=UTF-8' } });
    if (!r.data?.access_token) return fail(r.status);
    // Polar krever at brukeren registreres én gang. 409 betyr at det alt er gjort.
    const reg = await call(`${POLAR}/users`, { method: 'POST', headers: { Authorization: `Bearer ${r.data.access_token}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ 'member-id': user }) });
    return reg.status < 300 || reg.status === 409 ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(reg.status);
  }
  if (q.action === 'refresh' && brand === 'whoop') {
    const refresh = text(q.refresh); if (!refresh) return { status: 400, body: { error: 'ugyldig' } };
    const r = await whoopToken({ grant_type: 'refresh_token', refresh_token: refresh, scope: 'offline' }); return r.data?.access_token ? { status: 200, body: { status: 200, ...pass(r.data) } } : fail(r.status);
  }
  const access = text(q.access); if (!access) return { status: 400, body: { error: 'ugyldig' } };
  const headers = { Authorization: `Bearer ${access}`, Accept: 'application/json' };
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
