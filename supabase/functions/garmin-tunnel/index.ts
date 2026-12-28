// Sender krypterte pakker mellom telefonen og Garmin, og ingen andre steder. Innholdet er kryptert med TLS fra telefonen, så serveren kan ikke lese nøkkelen eller svarene. Ingenting logges eller lagres.
const HOST = 'personal.connectapi.garmin.com', APP = 'https://eirikryssdalsnes.github.io', MAX = 25_000_000, LIFE = 130_000;
const DB = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function known(token: string) {
  const r = await fetch(`${DB}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${token}` } }); await r.body?.cancel(); return r.ok;
}
Deno.serve((req) => {
  if (req.headers.get('origin') !== APP || req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('nei', { status: 403 });
  const { socket, response } = Deno.upgradeWebSocket(req); socket.binaryType = 'arraybuffer';
  let conn: Deno.Conn | null = null, total = 0, asked = false, chain: Promise<unknown> = Promise.resolve();
  const stop = (code = 1000) => { try { conn?.close(); } catch { /* alt lukket */ } try { socket.close(code); } catch { /* alt lukket */ } };
  const patience = setTimeout(() => { if (!asked) stop(4001); }, 10_000), life = setTimeout(stop, LIFE);
  const over = new Promise<void>((ok) => { socket.onclose = () => { clearTimeout(patience); clearTimeout(life); stop(); ok(); }; });
  // Første melding er innloggingen til Trainr. Først når den er godkjent, åpnes linjen.
  const begin = async (token: string) => {
    if (!(await known(token))) return stop(4001);
    const c = conn = await Deno.connect({ hostname: HOST, port: 443 });
    socket.send('ok');
    (async () => {
      const b = new Uint8Array(16384);
      for (;;) { const n = await c.read(b); if (n === null) break; total += n; if (total > MAX || socket.readyState !== 1) break; socket.send(b.slice(0, n)); }
    })().catch(() => {}).finally(() => stop());
  };
  socket.onmessage = (e) => {
    if (!asked) { asked = true; if (typeof e.data !== 'string' || e.data.length > 5000) return stop(4001); chain = begin(e.data).catch((x) => { console.error('tunnel', String(x)); stop(4000); }); return; }
    if (typeof e.data === 'string') return stop(4002);
    chain = chain.then(async () => { let d = new Uint8Array(e.data); while (d.length) { if (!conn) return; d = d.subarray(await conn.write(d)); } }).catch(() => stop());
  };
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil(over);
  return response;
});
