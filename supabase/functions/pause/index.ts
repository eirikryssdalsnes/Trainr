// Sender «Pausen er over» til telefoner som har slått på varselet. Kalles bare av databasen, med hemmeligheten som ligger der.
import { encrypt, newKeys, vapid } from './push.js';

const DB = Deno.env.get('SUPABASE_URL')!, SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, APP = 'https://eirikryssdalsnes.github.io/Trainr/';
// iPhone viser dette rett fra meldingen (Declarative Web Push). Andre telefoner bruker sw.js.
const TEXT = JSON.stringify({ web_push: 8030, notification: { title: 'Pausen er over', navigate: APP, tag: 'pause', silent: false } });
type Device = { endpoint: string; p256dh: string; auth: string };

async function rpc(name: string, body: unknown) {
  const r = await fetch(`${DB}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), text = await r.text();
  if (!r.ok) throw new Error(`database ${r.status} ${name}`);
  return text ? JSON.parse(text) : null;
}
let known: { secret: string; pub: string; priv: string } | null = null;
/** Nøkkelen huskes så lenge funksjonen er varm. Finnes den ikke, lages den, og den private delen forlater aldri serveren. */
async function keysFor(secret: string) {
  if (known?.secret === secret) return known;
  const a = await rpc('pause_vapid', { secret }); if (!a) return null;
  if (a.pub) return known = { secret, pub: a.pub, priv: a.priv };
  const k = await newKeys(), b = await rpc('pause_vapid', { secret, ...k });
  return known = { secret, pub: b.pub, priv: b.priv };
}
Deno.serve(async (req) => {
  const secret = req.headers.get('x-cron-secret'), keys = secret ? await keysFor(secret).catch(() => null) : null;
  if (!keys || req.method !== 'POST') return new Response(null, { status: 401 });
  const { list = [] } = await req.json() as { list?: Device[] };
  const out = await Promise.all(list.map(async (d) => {
    try {
      const r = await fetch(d.endpoint, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: await vapid(d.endpoint, keys, APP, Date.now()), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '60', Urgency: 'high', Topic: 'pause' }, body: await encrypt(TEXT, d.p256dh, d.auth) });
      const text = r.ok ? '' : (await r.text()).slice(0, 80); if (r.ok) await r.body?.cancel();
      // Appen er slettet, eller varslene er slått av i innstillingene.
      if (r.status === 404 || r.status === 410 || text.includes('BadWebPushToken')) await rpc('pause_gone', { device: d.endpoint });
      return `${r.status} ${text}`.trim();
    } catch (e) { return e instanceof Error ? e.name : 'feil'; }
  }));
  return Response.json(out);
});
