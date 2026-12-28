// Testside: henter siste økt rett fra Garmin. Nøkkelen ligger bare i minnet mens kallet går, og ingenting lagres.
import { overSocket, request } from './tls.js';
const HOST = 'personal.connectapi.garmin.com', TUNNEL = 'wss://cvhzlaeuzomjfazuzcza.supabase.co/functions/v1/garmin-tunnel-test?t=';
// GTS Root R4, roten Garmins sertifikat bygger på. Gyldig til 2036.
const ROOTS = ['MIICCTCCAY6gAwIBAgINAgPlwGjvYxqccpBQUjAKBggqhkjOPQQDAzBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjQwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAwMDAwWjBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjQwdjAQBgcqhkjOPQIBBgUrgQQAIgNiAATzdHOnaItgrkO4NcWBMHtLSZ37wWHO5t5GvWvVYRg1rkDdc/eJkTBa6zzuhXyiQHY7qca4R9gq55KRanPpsXI5nymfopjTX15YhmUPoYRlBtHci8nHc8iMai/lxKvRHYqjQjBAMA4GA1UdDwEB/wQEAwIBhjAPBgNVHRMBAf8EBTADAQH/MB0GA1UdDgQWBBSATNbrdP9JNqPV2Py1PsVq8JQdjDAKBggqhkjOPQQDAwNpADBmAjEA6ED/g94D9J+uHXqnLrmvT/aDHQ4thQEd0dlq7A/Cr8deVl5c1RxYIigL9zC2L7F8AjEA8GE8p/SgguMh1YQdc4acLa/KNJvxn7kjNuK8YAOdgLOaVsjh4rsUecrNIdSUtUlD'].map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const $ = (id) => document.getElementById(id), code = new URLSearchParams(location.hash.slice(1)).get('t') ?? '';

async function call(o) {
  const chan = await overSocket(TUNNEL + encodeURIComponent(code)); let timer;
  try {
    const r = await Promise.race([request(chan, HOST, { ...o, roots: ROOTS }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('Garmin svarte ikke i tide')), 25000); })]);
    return { status: r.status, text: new TextDecoder().decode(r.body).trim() };
  } finally { clearTimeout(timer); chan.close(); }
}
const el = (tag, text, ...kids) => { const e = document.createElement(tag); if (text) e.textContent = text; e.append(...kids); return e; };
const show = (...kids) => { const c = el('div', '', ...kids); c.className = 'card'; $('out').replaceChildren(c); };
/** Fjerner det som lett blir med når nøkkelen kopieres: linjeskift, mellomrom, usynlige tegn, anførselstegn og «Authorization: ApiKey». */
const clean = (raw) => { const s = raw.replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, ''), m = s.match(/ApiKey[\s:]+["']?([^\s"']+)/i); return m ? m[1] : s.replace(/[\s"']/g, ''); };
const pad = (n) => String(n).padStart(2, '0');
const clock = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`; };

$('f').addEventListener('submit', async (e) => {
  e.preventDefault(); const raw = $('k').value, key = clean(raw); if (!key) { $('k').focus(); return; }
  if (!/^[\x21-\x7e]+$/.test(key)) { show(el('h2', 'Dette ser ikke ut som en nøkkel'), el('p', 'Feltet inneholder tegn som ikke finnes i en Garmin-nøkkel. Kopier bare selve nøkkelen.')); return; }
  $('k').blur(); $('b').disabled = true; show(el('p', 'Henter …'));
  let step = 'innlogging';
  try {
    const t = await call({ method: 'POST', path: '/personalapitoken-service/personal-api/personal-api-key/token', headers: { Authorization: `ApiKey ${key}` } });
    if ([400, 401, 403].includes(t.status)) { show(el('h2', 'Garmin godtok ikke nøkkelen'), el('p', `Den er på ${key.length} tegn (svar ${t.status}). Kontroller at hele nøkkelen er med, og at den ikke er slettet eller utløpt.`)); return; }
    if (t.status !== 200 || !t.text) throw new Error(`Garmin svarte ${t.status}`);
    step = 'økter';
    const a = await call({ path: '/activitylist-service/activities/search/activities?start=0&limit=1', headers: { Authorization: `Bearer ${t.text}`, Accept: 'application/json' } });
    if (a.status !== 200) throw new Error(`Garmin svarte ${a.status}`);
    const w = JSON.parse(a.text)?.[0]; $('k').value = '';
    if (!w) { show(el('h2', 'Det virker'), el('p', 'Garmin godtok nøkkelen, men fant ingen økter.')); return; }
    const rows = [['Tid', w.duration > 0 ? clock(w.duration) : '–'], ['Distanse', w.distance > 0 ? `${(w.distance / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 2 })} km` : '–'], ['Snittpuls', w.averageHR > 0 ? String(Math.round(w.averageHR)) : '–']];
    const [y, m, d] = String(w.startTimeLocal ?? '').slice(0, 10).split('-').map(Number);
    show(el('h2', w.activityName || 'Uten navn'), el('p', y ? new Date(y, m - 1, d).toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' }) : ''), el('dl', '', ...rows.flatMap(([k, v]) => [el('dt', k), el('dd', v)])));
  } catch (x) { show(el('h2', 'Det virket ikke'), el('p', `Stoppet ved ${step}: ${x instanceof Error ? x.message : x}`)); }
  finally { $('b').disabled = false; }
});
if (!code) show(el('h2', 'Lenken mangler testkoden'), el('p', 'Åpne hele lenken du fikk i chatten.'));
