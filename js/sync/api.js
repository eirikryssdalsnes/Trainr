// Kallene til Supabase: innlogging, og henting og lagring av poster. Ingenting lagres her.
import { SUPABASE_KEY, SUPABASE_URL } from './config.js';
/** @typedef {{accessToken:string, refreshToken:string, expiresAt:number, userId:string, email:string}} Auth */

export const configured = !!SUPABASE_URL;
/** status er 0 når serveren ikke kunne nås. code er feilkoden fra Supabase. */
export class ApiError extends Error {
  /** @param {number} status @param {string} message @param {string|null} [code] */
  constructor(status, message, code = null) { super(message); this.status = status; this.code = code; }
}
/** @param {string} path @param {{method?:string, token?:string, ms?:number, body?:any, headers?:Record<string,string>, keepalive?:boolean}} [o] keepalive: kallet fullføres selv om appen forlates @returns {Promise<any>} */
async function call(path, { method = 'GET', token, ms = 20000, body, headers = {}, keepalive = false } = {}) {
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), ms);
  try {
    const r = await fetch(SUPABASE_URL + path, { method, keepalive, cache: 'no-store', signal: abort.signal, headers: { apikey: SUPABASE_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body && JSON.stringify(body) });
    const text = await r.text();
    if (!r.ok) { let code = null; try { code = JSON.parse(text).error_code ?? null; } catch { /* ikke JSON */ } throw new ApiError(r.status, text.slice(0, 200), code); }
    return text ? JSON.parse(text) : null;
  } catch (e) { throw e instanceof ApiError ? e : new ApiError(0, String(e)); } finally { clearTimeout(timer); }
}
/** @param {any} a @returns {Auth} */
const toAuth = (a) => ({ accessToken: a.access_token, refreshToken: a.refresh_token, expiresAt: Date.now() + a.expires_in * 1000, userId: a.user.id, email: a.user.email });
/** @param {string} email @param {string} password */
export const signIn = async (email, password) => toAuth(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
/** null når e-posten må bekreftes før innlogging. @param {string} email @param {string} password */
export const signUp = async (email, password) => { const a = await call('/auth/v1/signup', { method: 'POST', body: { email, password } }); return a.access_token ? toAuth(a) : null; };
/** @param {Auth} auth */
export const refresh = async (auth) => toAuth(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: auth.refreshToken } }));
/** @param {Auth} auth */
export const signOut = (auth) => call('/auth/v1/logout?scope=local', { method: 'POST', token: auth.accessToken });
/** Poster med høyere løpenummer, i rekkefølge. @param {string} token @param {number} rev @param {number} limit */
export const fetchAfter = (token, rev, limit) => call(`/rest/v1/records?select=store,data,rev&rev=gt.${rev}&order=rev.asc&limit=${limit}`, { token });
/** Ber serveren hente nytt fra Garmin. @param {string} token */
export const askGarmin = (token) => call('/functions/v1/garmin', { method: 'POST', token, ms: 90000, body: {} });
/** Innlogging hos Polar og WHOOP, og henting derfra. @param {string} token @param {any} body */
export const watch = (token, body) => call('/functions/v1/klokke', { method: 'POST', token, ms: 45000, body });
/** @param {string} token */
export const garminStatus = async (token) => (await call('/rest/v1/garmin_sync?select=synced_at,error,key_expires', { token }))[0] ?? null;
/** @param {string} token @param {string} from */
export const dailyHealth = (token, from) => call(`/rest/v1/daily_health?select=date,sleep_s,deep_s,light_s,rem_s,awake_s,sleep_score,sleep_parts,sleep_hr,breath,resting_hr,hrv,vo2max,steps&date=gte.${from}&order=date`, { token });
/** Har databasen en nyere utgave av en post, beholder den sin egen. @param {string} token @param {import('../db.js').Change[]} list */
export const push = (token, list) => call('/rest/v1/records?on_conflict=user_id,store,id', { method: 'POST', token, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: list.map((c) => ({ store: c.store, id: c.id, data: c.data, updated_at: new Date(c.data.updatedAt).toISOString() })) });
// ---------- varsel når pausen er over, se js/pause.js ----------
/** @param {string} token @param {string} name @param {any} [body] */
const rpc = (token, name, body = {}) => call('/rest/v1/rpc/' + name, { method: 'POST', token, body, keepalive: true });
/** @param {string} token @returns {Promise<string>} */
export const pauseKey = (token) => rpc(token, 'pause_key');
/** @param {string} token @param {string} device @param {string} p256dh @param {string} auth */
export const pauseDevice = (token, device, p256dh, auth) => rpc(token, 'pause_device', { device, p256dh, auth });
/** @param {string} token @param {string} device */
export const pauseOff = (token, device) => rpc(token, 'pause_off', { device });
/** Varsel om ms millisekunder, eller avlys når ms er null. Svarer nei når telefonen ikke er påmeldt. @param {string} token @param {string} device @param {number|null} ms @returns {Promise<boolean>} */
export const pauseSet = (token, device, ms) => rpc(token, 'pause_set', { device, ms: ms === null ? null : Math.round(ms) });
