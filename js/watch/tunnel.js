// Veien til Garmin. Nettlesere får ikke snakke med Garmin direkte, så serveren sender krypterte pakker videre uten å kunne åpne dem.
import { SUPABASE_URL } from '../sync/config.js';
import { session } from './tls.js';
export const HOST = 'personal.connectapi.garmin.com';
// Røttene Garmins sertifikat kan bygge på: GTS Root R4 og R1, gyldige til 2036. Kommer svaret fra noen andre, stopper det før nøkkelen sendes.
const ROOTS = [
  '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',
].map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

/** Åpner tunnelen. Innloggingen sendes som første melding, så den ikke havner i logger. @param {string} token */
const channel = (token) => new Promise((/** @type {(c:{send:(d:Uint8Array<ArrayBuffer>) => void, read:() => Promise<Uint8Array|null>, close:() => void}) => void} */ ok, no) => {
  const ws = new WebSocket(SUPABASE_URL.replace('https', 'wss') + '/functions/v1/garmin-tunnel');
  /** @type {Uint8Array[]} */
  const queue = [];
  /** @type {((d:Uint8Array|null) => void)[]} */
  const waiting = [];
  let closed = false; ws.binaryType = 'arraybuffer';
  const timer = setTimeout(() => { ws.close(); no(new Error('tunnel: tidsavbrudd')); }, 15000);
  ws.onopen = () => ws.send(token);
  ws.onmessage = (e) => {
    if (typeof e.data === 'string') {
      clearTimeout(timer);
      ok({ send: (d) => ws.send(d), read: () => (queue.length ? Promise.resolve(/** @type {Uint8Array} */ (queue.shift())) : closed ? Promise.resolve(null) : new Promise((r) => waiting.push(r))), close: () => ws.close() });
      return;
    }
    const d = new Uint8Array(e.data), w = waiting.shift(); if (w) w(d); else queue.push(d);
  };
  ws.onclose = () => { clearTimeout(timer); closed = true; for (const w of waiting.splice(0)) w(null); no(new Error('tunnel: lukket')); };
});
/** @template T @param {Promise<T>} p @param {number} ms @returns {Promise<T>} */
const within = (p, ms) => {
  /** @type {any} */
  let t;
  return Promise.race([p, new Promise((/** @type {(v:T) => void} */ _, no) => { t = setTimeout(() => no(new Error('tidsavbrudd')), ms); })]).finally(() => clearTimeout(t)); };

/** En linje til Garmin som åpnes når den trengs, og på nytt når den er lukket. @param {() => Promise<string>} login */
export function garminLine(login) {
  /** @type {any} */
  let chan = null;
  /** @type {any} */
  let call = null;
  const close = () => { chan?.close(); chan = call = null; };
  return {
    close,
    /** @param {{method?:string, path:string, headers:Record<string,string>}} o @returns {Promise<{status:number, body:Uint8Array<ArrayBuffer>}>} */
    async request(o) {
      for (let n = 0; ; n++) {
        try {
          if (!call) { chan = await channel(await login()); call = await within(session(chan, HOST, ROOTS), 20000); }
          const r = await within(call(o), 30000);
          if (r.status) return r;
          throw new Error('lukket');
        } catch (e) { close(); if (n >= 1 || /sertifikat/.test(String(e))) throw e; }
      }
    },
  };
}
