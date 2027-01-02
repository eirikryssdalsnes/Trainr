// Øktdetaljer, logging, ark og bekreftelser.
import { sickSheet } from './illness.js';
import { PLAN_AHEAD, S, activeTemplates, formFields, formIcon, formSport, canKeep, titleOf, currentOf, isFavorite, live, freeToPair, nextExercise, pauseOf, planClashes, planOf, shownExercise, templateIcon, validDraft, validTemplate, validForm, validSet } from '../state.js';
import { flatPace } from '../form.js';
import { byLift, hasSpeed, lapBars, movingSec, speed, speedText, lastDone, previous, suggest, working } from '../calc.js';
import { pairOf, partnerOf, placeOf, shift, turn } from '../superset.js';
import { MONTHS, addDays, dayDate, daysBetween, weekStart, parts, longDate, timeOf } from '../dates.js';
import { I } from '../data/icons.js';
import { EXERCISES, MUSCLES, choices, contrast, exercise, likeness, matches, shortName } from '../data/program.js';
import { entry, isCardio, sportOrder } from '../data/sports.js';
import { clock, pace, parse } from '../format.js';
import { CLASH, D, bigMins, STAR, esc, fig, headline, line, mins, nameField, minutesOf, num, pic, round, block, setsText, sheet, when, workoutIcon, zoneBars, colorOf } from './ui.js';
import { trained } from './exercise.js';
import { above, columns, points, poles } from './graph.js';

/** Pulsen gjennom økten, nederst i feltet. @param {import('../calc.js').Workout} w */
function heart(w) {
  if (!w.hr || w.hr.length < 3) return '';
  const v = w.hr.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), end = Math.max(w.durationSec, w.hr[w.hr.length - 1][0]), step = Math.max(1, Math.ceil(w.hr.length / 80));
  // Snittet av noen målinger om gangen, så kurven blir rolig nok til å leses.
  /** @type {number[][]} */ const pts = [];
  for (let i = 0; i < w.hr.length; i += step) { const p = w.hr.slice(i, i + step), m = (/** @type {number} */ k) => p.reduce((t, x) => t + x[k], 0) / p.length; pts.push([m(0) / end * 390, 70 - (m(1) - lo) / (hi - lo || 1) * 62]); }
  const d = `0 ${pts[0][1].toFixed(1)}L${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}L390 ${pts[pts.length - 1][1].toFixed(1)}`;
  return `<div class="hero-p"><svg viewBox="0 0 390 110" preserveAspectRatio="none" role="img" aria-label="Puls gjennom økten, fra ${lo} til ${hi}"><path class="hero-a" d="M${d}L390 110L0 110Z"></path><path class="hero-l" d="M${d}" vector-effect="non-scaling-stroke"></path></svg><span aria-hidden="true">Puls${w.maxHr ? '' : ` ${lo}–${hi}`}</span></div>`;
}
/** Rundene som søyler, med tallene under. Jo høyere, jo raskere. @param {import('../calc.js').Workout} w */
function laps(w) {
  if (!w.laps?.length || !(w.type === 'lop' || hasSpeed(w))) return '';
  const kmh = w.type !== 'lop', bar = lapBars(w.laps);
  const say = (/** @type {number} */ i) => { const [km, s] = w.laps?.[i] ?? [0, 0]; return !bar[i] ? '–' : kmh ? speedText(km / s * 3600) : pace(s / km); }, run = w.laps.map((l, i) => i).filter((i) => bar[i] && !w.laps?.[i][3]), low = Math.min(...run.map((i) => bar[i])), base = Math.min(low - 0.06, 0.8);
  // Søylene starter ikke på null, for da ser alle rundene like ut. Pausene er lave og grå.
  const c = columns(bar.map((b, i) => (w.laps?.[i][3] || !b ? 0.02 : Math.max(0.02, (b - base) / (1 - base)))), 326, 24, 116), fast = run.length > 1 ? run.reduce((a, i) => (bar[i] > bar[a] ? i : a), run[0]) : -1;
  // Tempoet står over hver søyle når det er plass. Ellers står det over dragene når det er pauser mellom dem, raskest først, og på en jevn tur bare over den raskeste.
  const at = (/** @type {number} */ i) => c.xy[i][0], rests = w.laps.some((l) => l[3]), room = run.every((i, k) => !k || at(i) - at(run[k - 1]) >= 34), /** @type {number[]} */ tops = [];
  for (const i of [...run].sort((p, q) => bar[q] - bar[p])) if (room || (rests ? tops.every((j) => Math.abs(at(i) - at(j)) >= 34) : !tops.length)) tops.push(i);
  const over = above(c.xy, bar.map((_, i) => (tops.includes(i) ? say(i) : '')));
  const graph = run.length < 2 ? '' : `<div class="card nt-g"><div class="spread"><b>${kmh ? 'Fart' : 'Tempo'}</b><span class="delta"></span></div><svg class="chart" width="100%" viewBox="0 0 326 118" ${points(c.xy, w.laps.map((l, i) => `${say(i)} ${kmh ? 'km/t' : '/km'}, runde ${i + 1}`))} role="img" aria-label="Rundene, raskest ${say(fast)}">${poles(w.laps.map((l, i) => ({ d: c.all[i], v: l[3] ? 0 : 1 })), 'c', 'var(--s3)')}${over}</svg></div>`;
  return `<div class="laps"><h2>Runder</h2>${graph}<div class="card nt"><div class="nt-r nt-h" aria-hidden="true"><span>Runde</span><span>${kmh ? 'Km/t' : 'Tempo'}</span><span>Puls</span></div>${w.laps.map(([km, s, hr, rest], i) => `<div class="nt-r${rest ? ' off' : ''}${i === fast ? ' quick' : ''}"><span>${i + 1}${Math.abs(km - 1) < 0.005 ? '' : `<small>${num(km)} km, ${clock(s)}</small>`}</span><b>${say(i)}</b><b>${hr ?? '–'}</b></div>`).join('')}</div></div>`;
}
export function detail() {
  const w = S.log.find((x) => x.id === S.detail); if (!w) return '';
  const [big, unit] = headline(w), st = w.type === 'styrke', g = w.gm ?? {}, n = w.exercises.length, from = w.localStart || (w.start ? timeOf(w.start) : ''), curve = heart(w);
  /** @type {string[]} */ const stats = [];
  /** @param {string} l @param {string|number} v @param {string} [u] @param {string} [c] */
  const stat = (l, v, u = '', c = '') => stats.push(`<div><span>${l}</span><b class="${c}">${v}<small>${u}</small></b></div>`);
  if (w.type === 'lop' && w.km) stat('Tempo', clock(Math.round(w.durationSec / w.km)), '/km');
  if (hasSpeed(w)) stat('Fart', speedText(speed(w)), 'km/t');
  if (!(st && n) && unit !== 'min') { if (w.start || (w.type === 'lop' && w.durationSec % 60)) stat('Tid', clock(w.durationSec)); else stat('Tid', minutesOf(w), 'min'); }
  // Farten er regnet uten pauser, så tiden den bygger på, vises når pausene var lange.
  if (hasSpeed(w) && movingSec(w) < w.durationSec * 0.95) stat('I bevegelse', clock(movingSec(w)));
  if (w.avgHr) stat('Snittpuls', w.avgHr);
  if (w.maxHr) stat('Høyeste puls', w.maxHr);
  // Bakkejustert tempo vises bare når det skiller seg fra det vanlige.
  if (g.gap && w.km && Math.abs(w.durationSec / w.km - flatPace(w).v) >= 5) stat('På flat vei', pace(g.gap), '/km');
  if (g.runs) stat('Nedkjøringer', g.runs);
  if (g.fast) stat('Toppfart', g.fast, 'km/t');
  if (g.elev && !st && !byLift(w)) stat(g.down ? 'Meter opp' : 'Høydemeter', num(g.elev), 'm');
  if (g.down) stat('Meter ned', num(g.down), 'm');
  if (g.top) stat('Høyeste punkt', num(g.top), 'm');
  if (typeof g.temp === 'number') stat('Temperatur', num(g.temp), '°C');
  const origin = w.source === 'polar' ? ', fra Polar' : w.source === 'whoop' ? ', fra WHOOP' : '';
  return `<div class="full detail hd page t-${colorOf(w)}" data-key="${w.id}" data-back="close-detail">
  <div class="hero"><div class="bar84">${round('close-detail', 'Tilbake', D.left)}<span></span><button class="pill" data-act="edit:${w.id}">Rediger</button></div>
  <div class="hero-t"><h1><button data-act="rename:workout:${w.id}" aria-label="${esc(titleOf(w))}. Trykk for å endre navnet">${esc(titleOf(w))}</button></h1><div>${dayDate(w.date, S.today)}${from ? ` ${from}` : ''}${origin}</div></div>
  <div class="hero-n${big.length > 4 && unit !== 'min' ? ' far' : ''}"><div><b>${unit === 'min' ? bigMins(minutesOf(w), 100) : `${big}<small>${unit}</small>`}</b>${st && n ? `<span>${n} ${n === 1 ? 'øvelse' : 'øvelser'} på ${mins(minutesOf(w))}</span>` : ''}</div>${w.type === 'lop' ? '' : pic(workoutIcon(w), 100)}</div>${curve}</div>
  ${stats.length ? `<div class="d-stats">${stats.join('')}</div>` : ''}
  ${st && !n ? `<button class="main b52" data-act="fill:${w.id}">Legg til øvelser</button>` : ''}${w.note ? `<button class="said-n" data-act="rename:note:${w.id}" aria-label="Endre notatet">${esc(w.note)}</button>` : ''}${g.zones ? `<div class="line"><h2>Pulssoner</h2>${zoneBars(g.zones)}</div>` : ''}${laps(w)}${st && n ? `${trained(w)}<div><h2>Øvelser</h2>${w.exercises.map((e, i) => `<button class="ex-line d${placeOf(w.exercises, i) === 2 ? ' ss-b' : ''}" data-act="page:${e.id}">${pic(I[e.id], 38)}<span class="grow">${esc(exercise(e.id).name)}</span><span class="sub2">${setsText(e.sets, exercise(e.id).kind)}</span></button>`).join('')}</div>` : ''}${canKeep(w) ? `<button class="wide" data-act="keep:${w.id}">Lagre som fast økt</button>` : ''}${w.note ? '' : `<button class="txt dim2 note-a" data-act="rename:note:${w.id}">Legg til notat</button>`}</div>`;
}

const TYPES = [['alle', 'Alle'], ['styrke', 'Styrke'], ['lop', 'Løping'], ['kondisjon', 'Annen kondisjon'], ['annet', 'Annet']];
/** Filteret følger fargene: løping for seg, de andre blå idrettene sammen, og de grønne for seg. @param {import('../calc.js').Workout} w */
const groupOf = (w) => (w.type === 'annet' && colorOf(w) === 'lop' ? 'kondisjon' : w.type);
export function list() {
  const l = S.list; if (!l) return '';
  const all = S.log.filter((w) => l.type === 'alle' || groupOf(w) === l.type).reverse(), shown = all.slice(0, l.n);
  let month = '';
  const rows = shown.map((w) => {
    const { y, m } = parts(w.date), key = w.date.slice(0, 7), head = key === month ? '' : `<h2 class="l-month">${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)} <span class="dim">${y}</span></h2>`;
    month = key; return head + block(w, `<span class="b-when">${when(w.date, S.today)}</span>`);
  }).join('');
  return `<div class="full detail page list" data-key="list" data-back="close-list"><div class="bar84">${round('close-list', 'Tilbake', D.left)}<span class="mid t17">Alle økter</span></div>
  <div class="chips bleed">${TYPES.map(([k, t]) => `<button class="chip${k === l.type ? ' on' : ''}" data-act="list:${k}" aria-pressed="${k === l.type}">${t}</button>`).join('')}</div>
  <div class="l-rows" data-key="${l.type}">${rows || '<div class="empty">Ingen økter</div>'}${all.length > l.n ? '<button class="wide" data-act="list-more">Vis flere</button>' : ''}</div></div>`;
}

/** @param {string} act @param {string} field @param {string|number} v @param {string} label @param {string} less @param {string} more @param {string} mode */
const stepper = (act, field, v, label, less, more, mode) => `<button class="step" data-act="${act}:-1" aria-label="${less}">${line(D.minus)}</button><input class="${String(v).length > 4 ? 'long' : ''}" data-input="${field}" aria-label="${label}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" maxlength="7" placeholder="–" value="${esc(v)}"><button class="step" data-act="${act}:1" aria-label="${more}">${line(D.plus)}</button>`;
const show = (/** @type {string|number|null} */ v) => (v === null ? '' : typeof v === 'number' ? num(v) : v);

/** Favorittøvelsene med vekten man tar nå. Den kan også legges inn her, utenom øktene. */
export function lifts() {
  if (!S.lifts) return '';
  const rows = choices().filter(isFavorite).map((id) => {
    const x = exercise(id), c = currentOf(id);
    return `<div class="lift" data-key="${id}"><button class="ex-line lift-p" data-act="page:${id}">${pic(I[id], 38)}<span class="grow"><span class="lift-n">${esc(x.name)}</span>${c ? `<span class="s14">${c.own ? 'Lagt inn' : 'Trent'} ${when(c.date, S.today).toLowerCase()}</span>` : ''}</span></button><button class="lift-v" data-act="own:${id}" aria-label="${c ? `Endre ${setsText([c], x.kind)}` : 'Legg inn vekt'}, ${esc(x.name)}">${c ? `<b>${setsText([c], x.kind)}</b>` : '<span class="link">Legg inn</span>'}</button></div>`;
  }).join('');
  return `<div class="full detail page" data-key="lifts" data-back="lifts-close"><div class="bar84">${round('lifts-close', 'Tilbake', D.left)}<span class="mid t17">Øvelser</span><button class="round end" data-act="picker" aria-label="Legg til favoritt">${line(D.plus)}</button></div>
  ${rows ? `<div class="card pl lifts">${rows}</div>` : '<div class="empty">Ingen favoritter</div>'}</div>`;
}
function own() {
  const o = S.own; if (!o) return '';
  const x = exercise(o.id), c = currentOf(o.id);
  return sheet(esc(shortName(o.id)), c ? `Nå: ${setsText([c], x.kind)}` : '', 'own-close', `${setFields('own', o)}<button class="main b52" data-act="own-save"${validSet({ kg: o.kg, reps: o.reps, done: false }) ? '' : ' disabled'}>Lagre</button><button class="danger" data-act="own-drop">Fjern fra favoritter</button>`, 'form own');
}
function rec() {
  const o = S.rec; if (!o) return '';
  return sheet('Rekord', esc(shortName(o.id)), 'rec-close', `${setFields('rec', o)}<div class="rec-when">${dateField('rec:date', o.date, S.today)}</div><button class="main b52" data-act="rec-save"${validSet({ kg: o.kg, reps: o.reps, done: false }) ? '' : ' disabled'}>Lagre</button>${S.settings[o.id]?.rec ? '<button class="danger" data-act="rec-drop">Slett rekorden</button>' : ''}`, 'form own');
}
/** Kg og reps med pluss og minus. Brukes for vekten man tar nå, og for rekorden. @param {string} act @param {{id:string, kg:number|string|null, reps:number|string|null}} o */
function setFields(act, o) {
  const x = exercise(o.id), time = x.kind === 'time', kg = x.kind ? 'Ekstra kg' : 'Kg', reps = time ? 'Sekunder' : 'Reps';
  return `<div class="set-in${time ? ' one' : ''}">${time ? '' : `<div><div class="lab">${kg}</div><div class="stepper">${stepper(`${act}-step:kg`, `${act}:kg`, show(o.kg), kg, 'Mindre vekt', 'Mer vekt', 'decimal')}</div></div>`}<div><div class="lab">${reps}</div><div class="stepper">${stepper(`${act}-step:reps`, `${act}:reps`, show(o.reps), reps, time ? 'Kortere tid' : 'Færre reps', time ? 'Lengre tid' : 'Flere reps', 'numeric')}</div></div></div>`;
}

/** Et stort tall med pluss og minus. Teksten bak feltet holder bredden, så enheten står rett ved siden av. @param {'kg'|'reps'} f @param {number} i @param {number} j @param {string|number} v @param {string} unit @param {string} label @param {[string, string]} says */
const bigNum = (f, i, j, v, unit, label, says) => { const t = String(v) || '–', n = t.length; return `<div class="bn${n > 5 ? ' l6' : n > 4 ? ' l5' : ''}"><button class="step" data-act="step:${f}:${i}:${j}:-1" aria-label="${says[0]}">${line(D.minus, 26)}</button><div class="bn-v"><span class="bn-f"><span aria-hidden="true">${esc(t)}</span><input data-input="${f}:${i}:${j}" aria-label="${label}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" maxlength="7" placeholder="–" value="${esc(v)}"></span><small>${unit}</small></div><button class="step" data-act="step:${f}:${i}:${j}:1" aria-label="${says[1]}">${line(D.plus, 26)}</button></div>`; };
/** Økten mens den er i gang: én øvelse om gangen, og pausen mellom settene. */
function focus() {
  const s = S.session; if (!s) return '';
  const list = s.exercises, i = shownExercise(s), e = list[i], resting = s.restUntil > Date.now(), rest = resting && !S.peek && !S.picking, all = !!list.length && list.every((x) => x.sets.every((q) => q.done)), next = nextExercise(s, i);
  const top = `<div class="bar44">${round('minimize', 'Minimer økten', D.down, 's2')}<div class="mid"><div class="s-time" data-clock>${clock((Date.now() - s.start) / 1000)}</div></div><button class="round ac" data-act="finish" aria-label="Fullfør økten">${line(D.check, 22, 3)}</button></div>`;
  const wrap = (/** @type {string} */ body) => `<div class="full log rise" data-key="session" data-exit="minimize">${top}${body}</div>`;
  if (!e) return wrap(`<div class="fx"><div class="fx-m"><div class="fx-none">Ingen øvelser ennå</div></div><button class="main big" data-act="picker">Legg til øvelse</button><button class="danger" data-act="discard">Forkast økten</button></div>`);
  const x = exercise(e.id), time = x.kind === 'time', p = previous(S.log, e.id, s.date), j = e.sets.findIndex((q) => !q.done), real = working(e.sets), n = real.filter((q) => q.done).length;
  const nth = (/** @type {number} */ k) => e.sets.slice(0, k).filter((o) => !o.warm === !e.sets[k].warm).length, name = (/** @type {number} */ k) => (e.sets[k].warm ? 'Oppvarming' : `Sett ${nth(k) + 1}`);
  const show2 = (/** @type {import('../state.js').LiveSet} */ q) => (validSet(q) ? setsText([{ kg: Number(parse(q.kg)), reps: Number(parse(q.reps)) }], x.kind) : `${parse(q.kg) === null ? '–' : num(Number(parse(q.kg)))} kg × ${show(q.reps) || '–'}`);
  const bar = `<button class="ov" data-act="over" aria-label="Øvelse ${i + 1} av ${list.length}. Vis hele økten"><span class="ov-b">${list.map((o, k) => `<span class="ov-e${k === i ? ' on' : ''}" style="flex:${o.sets.length}">${o.sets.map((q) => `<i class="${q.done ? 'ok' : ''}"></i>`).join('')}</span>`).join('')}</span><span class="ov-t"><span>Øvelse ${i + 1} av ${list.length}</span><span>Vis alle${line(D.down, 14, 3)}</span></span></button>`;
  const title = (/** @type {string} */ sub, /** @type {string} */ right) => `<div class="fx-h"><div class="grow"><h1>${esc(shortName(e.id))}</h1><div>${sub}</div></div>${right}</div>`;
  if (rest && j >= 0) {
    const left = Math.min(1, (s.restUntil - Date.now()) / (s.restMs || 90000)), fresh = !e.sets.some((q) => q.done), sec = Math.ceil((s.restUntil - Date.now()) / 1000);
    const text = `<div class="ps-t"><b class="${sec >= 600 ? 'long' : ''}" data-rest>${clock(sec)}</b><span>${e.sets[j].warm ? 'Oppvarming' : 'Neste sett'}</span><strong>${show2(e.sets[j])}</strong></div>`;
    return wrap(`${bar}${title(fresh ? 'Neste øvelse' : `${n} av ${real.length} sett gjort`, '<button class="pill" data-act="peek">Vis sett</button>')}
    <div class="ps" data-key="pause">${text}<div class="ps-f" data-fall style="transform:translateY(${((1 - left) * 100).toFixed(2)}%)" aria-hidden="true"><div class="ps-c" data-hold style="transform:translateY(${((left - 1) * 100).toFixed(2)}%)">${text}</div></div><div class="ps-b"><button data-act="rest-more">+ 30 sek</button><button data-act="skip">Hopp over</button></div></div>`);
  }
  const old = j < 0 ? null : p?.sets.filter((o) => !o.warm === !e.sets[j].warm)[nth(j)];
  const chips = `<div class="fc${e.sets.some((q) => show2(q).replace(' kg', '').length > 9) ? ' tight' : ''} n${Math.min(5, Math.max(4, e.sets.length <= 5 ? e.sets.length : 4))}">${e.sets.map((q, k) => { const l = `<span class="fc-n">${q.done ? line(D.check, 13, 4) : ''}${q.warm ? 'Oppv.' : nth(k) + 1}</span><b>${show2(q).replace(' kg', '').replace(' reps', '')}</b>`; return q.done ? `<button class="ok${S.justDone === `${i}:${k}` ? ' just' : ''}" data-key="c${k}" data-act="set:${i}:${k}" aria-label="${name(k)}, ${show2(q)}. Trykk for å rette">${l}</button>` : `<div class="${k === j ? 'on' : ''}" data-key="c${k}">${l}</div>`; }).join('')}</div>`;
  const mid = j < 0 ? `<div class="fx-m"><div class="fx-none">${all ? 'Alle sett er gjort' : 'Øvelsen er ferdig'}</div></div>${all ? '<button class="main big" data-act="finish">Fullfør økten</button>' : `<button class="main big" data-act="go:${next}">Neste øvelse</button>`}`
    : `<div class="fx-m">${time ? '' : bigNum('kg', i, j, show(e.sets[j].kg), x.kind ? 'ekstra kg' : 'kg', x.kind ? 'Ekstra kg' : 'Kg', ['Mindre vekt', 'Mer vekt'])}${bigNum('reps', i, j, show(e.sets[j].reps), time ? 'sek' : 'reps', time ? 'Sekunder' : 'Reps', time ? ['Kortere tid', 'Lengre tid'] : ['Færre reps', 'Flere reps'])}</div><button class="main big" data-act="done:${i}:${j}"${validSet(e.sets[j]) ? '' : ' disabled'}>${name(j)} fullført</button>`;
  // I et supersett står den andre øvelsen nederst, så lenge den har sett igjen.
  const mate = partnerOf(list, i), then = j >= 0 && next === mate ? turn(list, i, j) : null;
  const foot = resting ? `<button class="rest" data-act="peek" aria-label="Vis pausen"><i data-rest-line style="transform:scaleX(${Math.min(1, (s.restUntil - Date.now()) / (s.restMs || 90000)).toFixed(4)})"></i><span>Pause</span><b data-rest>${clock(Math.ceil((s.restUntil - Date.now()) / 1000))}</b></button>`
    : next >= 0 && j >= 0 ? `<button class="nx" data-act="go:${next}">${pic(I[list[next].id], 40)}<span class="grow"><span>${next === mate ? 'Supersett' : 'Neste øvelse'}</span><b>${esc(shortName(list[next].id))}</b></span><span>${next !== mate ? `${working(list[next].sets).filter((q) => !q.done).length} sett` : then?.to !== mate ? '' : then.rest ? 'Etter pausen' : 'Uten pause'}</span></button>` : `<button class="nx" data-act="picker"><span class="nx-p">${line(D.plus, 22)}</span><b class="grow">Legg til øvelse</b></button>`;
  return wrap(`${bar}<div class="fx${S.exDir > 0 ? ' in-r' : S.exDir < 0 ? ' in-l' : ''}" data-key="x${i}" data-steps="${(i < list.length - 1 ? 1 : 0) + (i ? 2 : 0)}">${title(j < 0 ? `${real.length} sett gjort` : old ? `Forrige gang: ${setsText([old], x.kind)}` : e.sets[j].warm ? 'Oppvarming' : p ? 'Ikke gjort sist' : 'Ikke gjort før', pic(I[e.id], 84))}
  ${mid}${chips}<div class="two6 three"><button class="txt" data-act="add-set:${i}">Legg til sett</button><button class="txt dim2" data-act="rem-set:${i}">${e.sets.length > 1 ? 'Fjern sett' : 'Fjern øvelse'}</button><button class="txt dim2" data-act="more:${i}" aria-label="Mer om ${esc(x.name)}">Mer</button></div></div>${foot}`);
}
/** Hele økten: gå til en øvelse, legg til flere, og skriv notat. */
function whole() {
  const s = S.session; if (!s) return ''; const at = shownExercise(s), sum = (/** @type {boolean} */ d) => s.exercises.reduce((a, e) => a + working(e.sets).filter((q) => !d || q.done).length, 0);
  return sheet(esc(s.name), `${sum(true)} av ${sum(false)} sett gjort`, 'over-close', `<div class="acts wh">${s.exercises.map((e, i) => { const r = working(e.sets), n = r.filter((q) => q.done).length; return `<button class="${i === at ? 'on' : ''}${placeOf(s.exercises, i) === 2 ? ' ss-b' : ''}" data-act="go:${i}">${pic(I[e.id], 38)}<span class="grow">${esc(shortName(e.id))}</span><span class="${n === r.length ? 'all' : ''}">${n}/${r.length}</span></button>`; }).join('')}</div><button class="wide" data-act="picker">Legg til øvelse</button><button class="danger" data-act="discard">Forkast økten</button>`, 'form');
}
/** Datoen som vanlig tekst. Telefonens egen kalender åpnes når man trykker. @param {string} field @param {string} v @param {string} max */
const dateField = (field, v, max) => `<label class="when">${v === S.today ? 'I dag' : dayDate(v, S.today)}${line(D.down, 14, 3)}<input type="date" aria-label="Dato" data-input="${field}" max="${max}" value="${v}"></label>`;
export function logging() {
  if (!S.draft && live()) return focus();
  const d = S.draft; if (!d) return '';
  const cards = d.exercises.map((e, i) => {
    const x = exercise(e.id), time = x.kind === 'time', open = d.open === i, p = previous(S.log, e.id, d.date, d.editId), real = working(e.sets);
    const sets = !open ? '' : e.sets.map((s, j) => {
      const nth = e.sets.slice(0, j).filter((o) => !o.warm === !s.warm).length, q = p?.sets.filter((o) => !o.warm === !s.warm)[nth], title = s.warm ? 'Oppvarming' : `Sett ${nth + 1}`, active = d.sel?.[0] === i && d.sel[1] === j;
      if (active) return `<div class="set-on" data-key="on${j}"><div class="spread set-top"><span>${title}</span><span>${q ? `Forrige: ${setsText([q], x.kind)}` : 'Ikke gjort før'}</span></div><div class="set-in${time ? ' one' : ''}">${time ? '' : `<div><div class="lab">${x.kind ? 'Ekstra kg' : 'Kg'}</div><div class="stepper">${stepper(`step:kg:${i}:${j}`, `kg:${i}:${j}`, show(s.kg), x.kind ? 'Ekstra kg' : 'Kg', 'Mindre vekt', 'Mer vekt', 'decimal')}</div></div>`}<div><div class="lab">${time ? 'Sekunder' : 'Reps'}</div><div class="stepper">${stepper(`step:reps:${i}:${j}`, `reps:${i}:${j}`, show(s.reps), time ? 'Sekunder' : 'Reps', time ? 'Kortere tid' : 'Færre reps', time ? 'Lengre tid' : 'Flere reps', 'numeric')}</div></div></div><button class="main" data-act="done:${i}:${j}"${validSet(s) ? '' : ' disabled'}>Ferdig</button></div>`;
      const now = validSet(s) ? setsText([{ kg: Number(parse(s.kg)), reps: Number(parse(s.reps)) }], x.kind) : `${parse(s.kg) === null ? '–' : num(Number(parse(s.kg)))} kg × ${show(s.reps) || '–'}`;
      return `<button class="set${s.done ? ' ok' : ''}" data-key="s${j}" data-act="set:${i}:${j}" aria-label="${title}, ${now}. Trykk for å endre"><span class="no${s.warm ? ' warm' : ''}">${s.warm ? 'Oppv.' : nth + 1}</span><span class="now">${now}</span><span class="ring">${line(D.check, 14, 4)}</span></button>`;
    }).join('');
    return `<div class="ex" data-key="${e.id}"><button class="ex-top" data-act="exercise:${i}" aria-expanded="${open}">${pic(I[e.id], 38)}<span class="grow"><span class="ex-name">${esc(shortName(e.id))}</span></span><span class="ex-n">${real.length} sett</span></button>
    ${open ? `<div class="sets">${sets}<div class="two6 three"><button class="txt" data-act="add-set:${i}">Legg til sett</button><button class="txt dim2" data-act="rem-set:${i}">${e.sets.length > 1 ? 'Fjern sett' : 'Fjern øvelse'}</button><button class="txt dim2" data-act="more:${i}" aria-label="Mer om ${esc(x.name)}">Mer</button></div></div>` : ''}</div>`;
  }).join('');
  return `<div class="full log rise" data-key="draft"${d.dirty ? '' : ' data-exit="close-draft"'}>
  <div class="bar44">${round('close-draft', 'Lukk', D.close, 's2')}<span></span><button class="round ac" data-act="finish" aria-label="Lagre økten"${validDraft() ? '' : ' disabled'}>${line(D.check, 22, 3)}</button></div>
  <div class="log-body"><div class="dr-h">${nameField('draft:name', d.name, 60)}<div>${dateField('draft:date', d.date, S.today)}<label class="when"><span class="nf"><span aria-hidden="true">${esc(d.minutes) || '–'}</span><input data-input="minutes" aria-label="Varighet i minutter" inputmode="numeric" enterkeyhint="done" autocomplete="off" maxlength="4" placeholder="–" value="${esc(d.minutes)}"></span> min${line(D.down, 14, 3)}</label></div></div>${cards}
  <div class="spread dr-f"><button class="txt" data-act="picker">Legg til øvelse</button>${d.editId ? `<button class="txt danger" data-act="delete:${d.editId}">Slett</button>` : ''}</div></div></div>`;
}

/** @param {NonNullable<typeof S.tpl>} t @param {string} id @param {number} i */
function plan(t, id, i) {
  const p = planOf(t, id), n = esc(exercise(id).name), time = exercise(id).kind === 'time';
  /** @param {string} f @param {string} v @param {string} l */
  const one = (f, v, l) => `<div class="plan-s"><button class="step" data-act="tpl-plan:${i}:${f}:-1" aria-label="Færre ${l}, ${n}">${line(D.minus)}</button><span>${v}</span><button class="step" data-act="tpl-plan:${i}:${f}:1" aria-label="Flere ${l}, ${n}">${line(D.plus)}</button></div>`;
  return `<div class="plan">${one('sets', p.sets + ' sett', 'sett')}${one('reps', p.reps + (time ? ' sek' : ' reps'), time ? 'sekunder' : 'reps')}</div>`;
}
export function template() {
  const t = S.tpl; if (!t) return '';
  return `<div class="full log rise" data-key="tpl"${t.dirty ? '' : ' data-exit="tpl-close"'}><div class="bar44">${round('tpl-close', 'Lukk', D.close, 's2')}<div class="mid t17">${t.id ? 'Rediger fast økt' : 'Ny fast økt'}</div><button class="round ac" data-act="tpl-save" aria-label="Lagre"${validTemplate() ? '' : ' disabled'}>${line(D.check, 22, 3)}</button></div>
  <div class="log-body"><div class="dr-h">${nameField('tpl-name', t.name, 30, 'Navn på økten')}</div>
  ${t.exercises.length ? `<div class="ex tpl-ex">${t.exercises.map((id, i) => { const two = pairOf(t.pairs, id); return `<div class="tpl-i${two?.[1] === id ? ' ss-j' : ''}" data-sort="${i}" data-key="${id}-${t.exercises.slice(0, i).filter((x) => x === id).length}">${two?.[0] === id ? `<div class="ss-h"><span>Supersett</span><button class="txt" data-act="tpl-unpair:${id}">Løs opp</button></div>` : ''}<div class="ex-line">${pic(I[id], 38)}<span class="grow">${esc(exercise(id).name)}</span><button class="step" data-act="tpl-drop:${i}" aria-label="Fjern ${esc(exercise(id).name)}">${line(D.close)}</button>${t.exercises.length > 1 ? `<button class="grab" data-grab aria-label="Flytt ${esc(exercise(id).name)}. Dra, eller bruk pil opp og ned">${line('M4 8.500h16M4 15.500h16', 22, 2.4)}</button>` : ''}</div>${plan(t, id, i)}</div>`; }).join('')}</div>` : ''}
  <button class="add-ex" data-act="picker">Legg til øvelse</button>${freeToPair().length > 1 ? '<button class="add-ex" data-act="pair">Lag supersett</button>' : ''}${t.id ? '<button class="danger" data-act="tpl-delete">Slett fast økt</button>' : ''}</div></div>`;
}

export function picker() {
  const b = live(), chosen = S.lifts ? [] : S.tpl ? S.tpl.exercises : b?.exercises.map((e) => e.id); if (!chosen || !S.picking) return '';
  // Søk går gjennom alle øvelsene, så ingenting ser ut til å mangle. Den valgte muskelgruppa kommer først.
  const q = S.query.trim(), fav = S.muscle === 'Favoritter', from = S.swap !== null ? b?.exercises[S.swap]?.id : undefined, first = S.pairPick !== null ? b?.exercises[S.pairPick]?.id : undefined, done = lastDone(S.log), one = !q && MUSCLES.includes(S.muscle);
  const hits = choices().filter((id) => !chosen.includes(id) && (!!q || S.muscle === 'Alle' || (fav ? isFavorite(id) : exercise(id).muscle === S.muscle)) && matches(id, q));
  const row = (/** @type {string} */ id) => { const on = isFavorite(id), n = esc(exercise(id).name), last = one && done.get(id); return `<div class="f-row"><button class="f-pick" data-act="pick:${id}"><span class="sq">${pic(I[id], 38)}</span><span class="grow f-n">${n}${last ? `<span class="s14">${when(last, S.today)}</span>` : ''}</span></button><button class="star more" data-act="page:${id}" aria-label="Om ${n}">${line('M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17M12 11v5M12 7.800v.01', 22, 1.9)}</button><button class="star${on ? ' on' : ''}" data-act="favorite:${id}" aria-pressed="${on}" aria-label="Favoritt: ${n}">${line(STAR, 24, 1.9)}</button></div>`; };
  // I én muskelgruppe står det som er gjort sist, øverst. Under kommer det som aldri er gjort, likest først når noe byttes ut.
  const sorted = one ? suggest(hits, done, from ? (id) => likeness(id, from) : undefined) : [];
  // I et supersett kommer det som passer best sammen, først.
  if (first) sorted.sort((a, c) => contrast(first, c) - contrast(first, a));
  const was = sorted.filter((id) => done.has(id)), never = sorted.filter((id) => !done.has(id));
  const part = (/** @type {string} */ title, /** @type {string[]} */ l) => (l.length ? `<h3>${title}</h3>${l.map(row).join('')}` : '');
  const groups = one ? part('Gjort før', was) + part(was.length ? 'Ikke gjort før' : S.muscle, never) : [...new Set([...MUSCLES.filter((m) => m === S.muscle), ...MUSCLES, ''])].map((m) => part(m || 'Annet', hits.filter((id) => (exercise(id).muscle || '') === m))).join('');
  const title = S.lifts ? 'Favoritter' : from ? `Bytt ut ${esc(shortName(from))}` : first ? 'Velg til supersett' : 'Velg øvelse';
  return `<div class="full pick" data-outside="close-picker"><div class="pick-in" data-close="close-picker" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p">${round('close-picker', 'Lukk', D.close, 's3')}<span class="mid t17">${title}</span></div>
  <div class="search"><input data-input="query" type="search" aria-label="Søk etter øvelse" placeholder="Søk" autocomplete="off" enterkeyhint="search" value="${esc(S.query)}"></div>
  <div class="chips">${[...(S.lifts ? [] : ['Favoritter']), 'Alle', ...MUSCLES].map((m) => `<button class="chip${m === S.muscle ? ' on' : ''}" data-act="muscle:${m}" aria-pressed="${m === S.muscle}">${m}</button>`).join('')}</div>
  <div class="found" data-key="${S.muscle}">${groups || `<div class="none">${fav && !q ? 'Ingen favoritter' : 'Ingen treff'}</div>`}<button class="add-ex" data-act="make:">Lag egen øvelse</button></div></div></div>`;
}

/** Valg for én øvelse i økten. */
function more() {
  const b = live(), i = S.more, e = b && i !== null ? b.exercises[i] : null; if (!b || !e || i === null) return '';
  const rest = pauseOf(b.exercises, i), two = partnerOf(b.exercises, i) >= 0, btn = (/** @type {string} */ act, /** @type {string} */ l, off = false) => `<button data-act="${act}"${off ? ' disabled' : ''}>${l}</button>`;
  return sheet(esc(shortName(e.id)), `Øvelse ${i + 1} av ${b.exercises.length}`, 'close-more', `${S.draft ? '' : `<div class="opt rest-set"><b class="grow">Pause</b><button class="step" data-act="rest:-1" aria-label="Kortere pause">${line(D.minus)}</button><span>${rest ? clock(rest) : 'Ingen'}</span><button class="step" data-act="rest:1" aria-label="Lengre pause">${line(D.plus)}</button></div>`}
  <div class="acts">${btn('page:' + e.id, 'Om øvelsen')}${btn('warm-add', 'Legg til oppvarmingssett')}${e.sets.some((s) => s.warm) && e.sets.length > 1 ? btn('warm-drop', 'Fjern oppvarmingssett') : ''}${two ? btn('unpair', 'Løs opp supersett') : !S.draft && e.sets.some((s) => !s.done) ? btn('pair', 'Lag supersett') : ''}${btn('swap', 'Bytt øvelse')}${btn('move:-1', 'Flytt opp', !shift(b.exercises, i, -1))}${btn('move:1', 'Flytt ned', !shift(b.exercises, i, 1))}</div><button class="danger" data-act="drop-exercise">Fjern øvelse</button>`, 'form');
}
/** Velg hvilke to øvelser som skal gjøres annenhver gang. Det som passer best med den første, står øverst. */
function pair() {
  const p = S.pair, ids = S.tpl ? S.tpl.exercises : S.session?.exercises.map((e) => e.id); if (!p || !ids) return '';
  const a = p.a, free = freeToPair().filter((i) => S.tpl || i !== a); if (!S.tpl && a !== null) free.sort((x, y) => contrast(ids[a], ids[y]) - contrast(ids[a], ids[x]));
  return sheet('Lag supersett', S.tpl ? (a === null ? 'Velg to øvelser' : 'Velg én til') : `Sammen med ${esc(shortName(ids[a ?? 0]))}`, 'pair-close', `<div class="acts wh">${free.map((i) => `<button class="${i === a ? 'on' : ''}" data-act="pair-pick:${i}"${S.tpl ? ` aria-pressed="${i === a}"` : ''}>${pic(I[ids[i]], 38)}<span class="grow">${esc(shortName(ids[i]))}</span>${i === a ? line(D.check, 20, 3) : ''}</button>`).join('')}</div>${S.tpl ? '' : '<button class="wide" data-act="pair-list">Velg en annen øvelse</button>'}`, 'form');
}
export function sheets() {
  if (S.sickAsk) return sickSheet();
  if (S.pair) return pair();
  if (S.more !== null) return more();
  if (S.over && S.session && !S.session.min && !S.draft) return whole();
  if (S.own) return own();
  if (S.rec) return rec();
  const n = S.rename;
  if (n?.what === 'note') return sheet('Notat', '', 'rename-close', `<textarea class="note-w" data-input="rename" aria-label="Notat" rows="3" maxlength="500" placeholder="Skriv noe om økten">\n${esc(n.name)}</textarea><button class="main b52" data-act="rename-save">Lagre</button>`, 'form');
  if (n) { const app = n.what === 'exercise' ? EXERCISES[n.id]?.name ?? '' : ''; return sheet(n.what === 'template' ? 'Lagre som fast økt' : 'Endre navn', app && app !== exercise(n.id).name ? esc(app) : '', 'rename-close', `<div class="dr-h">${nameField('rename', n.name, { workout: 60, exercise: 40, template: 30 }[n.what], app || 'Navn')}</div><button class="main b52" data-act="rename-save"${n.name.trim() || app ? '' : ' disabled'}>Lagre</button>`, 'form'); }
  if (S.addTo) {
    const o = (/** @type {string} */ l, /** @type {string} */ sub, /** @type {string} */ icon, /** @type {string} */ id) => `<button class="opt t-styrke" data-act="fill-with:${id}">${fig(I[icon])}<span><b>${esc(l)}</b><span class="s14">${sub}</span></span></button>`;
    return sheet('Legg til øvelser', '', 'close-add', activeTemplates().map((t) => o(t.name, 'Fast økt', templateIcon(t), t.id)).join('') + o('Velg øvelser selv', 'Én og én', 'curl', ''), '');
  }
  return S.planForm ? planSheet(S.planForm) : '';
}
/** En planlagt økt: dagen og én linje om hva man skal gjøre. Likt for alle idretter. @param {import('../calc.js').Planned} p */
function planSheet(p) {
  const first = weekStart(p.date < S.today ? p.date : S.today), weeks = Math.floor(daysBetween(first, addDays(weekStart(S.today), 7 * PLAN_AHEAD)) / 7) + 1, t = activeTemplates().find((x) => x.id === p.templateId), name = t?.name ?? p.name, w = /** @type {import('../calc.js').Workout} */ (/** @type {unknown} */ (p));
  const days = Array.from({ length: weeks }, (_, k) => `<div class="wks-w">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(first, k * 7 + i), on = d === p.date; return `<button class="${on ? 'on' : ''}${d === S.today ? ' now' : ''}" data-act="plan-day:${d}" aria-label="${dayDate(d, S.today)}" aria-pressed="${on}"${d < S.today && !on ? ' disabled' : ''}><span>${'MTOTFLS'[i]}</span><b>${parts(d).d}</b></button>`; }).join('')}</div>`).join('');
  return `<div class="shade" data-outside="plan-form-close"><div class="sheet form pl-s t-${colorOf(w)}" data-close="plan-form-close" role="dialog" aria-modal="true" aria-label="${p.id ? 'Planlagt økt' : 'Planlegg økt'}"><div class="bar44">${round('plan-form-close', 'Lukk', D.close, 's3')}<span></span>${fig(workoutIcon(w), 64)}</div>
  <div class="dr-h">${p.templateId ? `<b class="pl-n">${esc(name)}</b>` : nameField('plan:name', p.name, 40, 'Hva skal du gjøre?')}<div>${dayDate(p.date, S.today)}</div></div>
  <div class="wks">${days}</div>
  <input class="pl-d" data-input="plan:detail" aria-label="Beskrivelse, valgfritt" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${p.type === 'lop' ? 'For eksempel 6 km rolig' : 'Beskrivelse, hvis du vil'}" value="${esc(p.detail)}">
  ${p.date >= S.today && planClashes(p).has(p.id) ? CLASH : ''}<button class="main big" data-act="plan-save"${p.name.trim() ? '' : ' disabled'}>${p.id ? 'Lagre' : 'Legg i planen'}</button>${p.id ? '<button class="danger" data-act="plan-drop">Fjern fra planen</button>' : ''}</div></div>`;
}

/** @param {string} k @param {string} act */
const sportRow = (k, act) => `<button class="sp-r t-${isCardio(k) ? 'lop' : 'annet'}" data-act="${act}"><b>${entry(k)[1]}</b>${fig(I[k] ?? I.klokke, 60)}</button>`;
/** Hva slags økt? Alle idrettene i én liste, både når noe er gjort og når det skal planlegges. */
export function choose() {
  const plan = !!S.planAdd; if (!plan && (!S.adding || S.addTo)) return '';
  const close = plan ? 'plan-add-close' : 'close-add', act = (/** @type {string} */ k) => (plan ? `plan-new:${k}:` : `add-cardio:${k}`), str = plan ? 'plan-new:styrke:' : 'add-strength:';
  const rows = sportOrder(S.log).map((k) => {
    if (k !== 'styrke') return sportRow(k, act(k));
    return `<button class="sp-r t-styrke" data-act="${str}"><b>Styrke</b>${fig(I.overkropp, 60)}</button><div class="chips sp-c"><button class="chip on" data-act="${str}">${plan ? 'Styrkeøkt' : 'Velg øvelser'}</button>${activeTemplates().map((t) => `<button class="chip" data-act="${str}${t.id}">${esc(t.name)}</button>`).join('')}</div>`;
  }).join('');
  return `<div class="full log rise" data-key="${close}" data-exit="${close}"><div class="bar44">${round(close, 'Lukk', D.close, 's2')}<div class="mid t17">${dayDate(S.planAdd ?? S.day, S.today)}</div><span></span></div><div class="log-body sp">${rows}</div></div>`;
}
/** Bytt idrett på økten i skjemaet. Styrke har sin egen knapp der, siden den trenger øvelser. */
export function sportPick() {
  if (!S.form || !S.sporting) return '';
  return `<div class="full log rise" data-key="sport-close" data-exit="sport-close"><div class="bar44">${round('sport-close', 'Lukk', D.close, 's2')}<div class="mid t17">Velg idrett</div><span></span></div><div class="log-body sp">${sportOrder(S.log).filter((k) => k !== 'styrke').map((k) => sportRow(k, `sport-set:${k}`)).join('')}</div></div>`;
}
/** Løping og andre idretter fyller skjermen med fargen til typen, og tallene rettes rett på. */
export function cardio() {
  const f = S.form; if (!f) return '';
  const icon = formIcon(f), F = formFields(f), has = (/** @type {string} */ k) => f.more.includes(k);
  /** @param {'km'|'h'|'min'|'sec'|'up'} k @param {string} label @param {string} [hint] */
  const one = (k, label, hint = '–') => `<span class="bn-f"><span aria-hidden="true">${esc(f[k]) || hint}</span><input data-input="form:${k}" aria-label="${label}" inputmode="${k === 'km' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" maxlength="${k === 'sec' ? 2 : 6}" placeholder="${hint}" value="${esc(f[k])}"></span>`;
  /** @param {string} k @param {string} body @param {number} n antall tegn @param {string} label */
  const row = (k, body, n, label) => `<div class="bn${n > 4 ? ' l6' : n > 3 ? ' l5' : ''}"><button class="step" data-act="form-step:${k}:-1" aria-label="Mindre ${label}">${line(D.minus, 26)}</button><div class="bn-v">${body}</div><button class="step" data-act="form-step:${k}:1" aria-label="Mer ${label}">${line(D.plus, 26)}</button></div>`;
  const unit = F.km ?? 'km', km = F.km || has('km') ? row('km', `${one('km', unit === 'm' ? 'Meter' : 'Kilometer')}<small>${unit}</small>`, f.km.length, 'distanse') : '';
  const time = f.type === 'lop' ? row('tid', `${one('min', 'Minutter')}<span class="fm-s">:${one('sec', 'Sekunder', '00')}</span>`, f.min.length + 2, 'tid') : F.h ? row('tid', `${one('h', 'Timer')}<small>t</small>${one('min', 'Minutter')}<small>min</small>`, 3 + f.h.length + f.min.length, 'tid') : row('tid', `${one('min', 'Minutter')}<small>min</small>`, f.min.length, 'tid');
  const up = has('up') ? row('up', `${one('up', 'Høydemeter')}<small>m opp</small>`, f.up.length + 2, 'høydemeter') : '';
  const add = [km ? '' : ['km', 'Legg til km'], F.up && !up ? ['up', 'Legg til høydemeter'] : ''].flatMap((x) => (x ? [`<button class="fm-a" data-act="form-more:${x[0]}">${x[1]}</button>`] : [])).join('');
  return `<div class="full detail page fm t-${f.type === 'annet' && isCardio(icon, f.sport) ? 'lop' : f.type}" data-key="form" data-back="close-form"><div class="fm-in"><div class="fm-t">${round('close-form', 'Lukk', D.close)}${pic(I[icon], 88)}</div>
  <div class="dr-h">${nameField('form:name', f.name, 60, f.id ? 'Navn' : 'Hva gjorde du?')}<div><button class="when" data-act="sport" aria-label="Idrett: ${esc(formSport(f))}. Trykk for å bytte">${esc(formSport(f))}${line(D.down, 14, 3)}</button>${dateField('form:date', f.date, S.today)}</div></div>
  <div class="fx-m">${km}${time}${up}${add}</div>
  ${f.id ? `<div class="spread">${f.type === 'annet' ? `<button class="fm-a" data-act="fill:${f.id}">Gjør om til styrke</button>` : '<span></span>'}<button class="fm-a" data-act="delete:${f.id}">Slett</button></div>` : ''}<button class="main big" data-act="save-form"${validForm(f) ? '' : ' disabled'}>Lagre</button></div></div>`;
}
export function ask() {
  const a = S.ask; if (!a) return '';
  return `<div class="shade pad" data-outside="no"><div class="ask" role="alertdialog" aria-modal="true" aria-label="${esc(a.title)}"><div class="ask-t">${esc(a.title)}</div><button class="main b52${a.bad ? ' bad' : ''}" data-act="yes">${a.yes}</button><button class="no-btn" data-act="no">${a.no}</button></div></div>`;
}
export function mini() {
  const s = S.session; if (!s || !s.min) return '';
  const e = s.exercises[shownExercise(s)], q = e?.sets.find((y) => !y.done), at = q && e ? esc(shortName(e.id)) + (q.warm ? ', oppvarming' : `, sett ${working(e.sets).findIndex((y) => !y.done) + 1}`) : s.exercises.length ? 'Klar til å fullføres' : 'Ingen øvelser ennå', left = s.restUntil - Date.now();
  if (left > 0) return `<button class="mini resting" data-act="expand" aria-label="Åpne økten. Pause"><i data-rest-line style="transform:scaleX(${Math.min(1, left / (s.restMs || 90000)).toFixed(4)})"></i><span class="grow"><b>Pause</b><span class="s14m">${at}</span></span><span class="mini-t" data-rest>${clock(Math.ceil(left / 1000))}</span></button>`;
  return `<button class="mini" data-act="expand" aria-label="Åpne økten"><span class="grow"><b>${esc(s.name)}</b><span class="s14m">${at}</span></span><span class="mini-t" data-clock>${clock((Date.now() - s.start) / 1000)}</span></button>`;
}
