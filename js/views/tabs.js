// De fire fanene.
import { S, activeTemplates, fiveNow, formOf, insightOf, isFavorite, planOf, planOfWeek, templateIcon, vo2Now, vo2Of } from '../state.js';
import { totals, history, perWeek, planDone, runSum, runWeeks, setsPerMuscle, zoneSum } from '../calc.js';
import { DAYS, MONTHS, addDays, timeOf, dateKey, dayDate, daysBetween, daysInMonth, longDate, makeKey, parts, shortDate, weekStart, weekday } from '../dates.js';
import { I } from '../data/icons.js';
import { EXERCISES, MUSCLES, exercise, shortName } from '../data/program.js';
import { clock, pace } from '../format.js';
import { CLOSED } from '../watch/watch.js';
import { getStatus } from '../sync/sync.js';
import { lastDays, lastWhole, latest, mean, nightTrend, spans, trusted } from '../health.js';
import { me } from './account.js';
import { watchHealth } from './watch.js';
import { D, esc, headline, line, num, pic, play, round, row, setsText, when, workoutIcon, zoneBars } from './ui.js';

/** @param {string} id */
const lastOf = (id) => S.log.filter((w) => w.templateId === id).pop();
/** @param {import('../data/program.js').Template} t */
const templateSub = (t) => { const l = lastOf(t.id); return `${t.exercises.length} ${t.exercises.length === 1 ? 'øvelse' : 'øvelser'}${l ? ', sist ' + longDate(l.date, S.today) : ''}`; };
/** @param {string} text */
const empty = (text) => `<div class="empty">${text}</div>`;
/** @param {string} label @param {string} act @param {boolean} on @param {string} [cls] */
const choice = (label, act, on, cls = '') => `<button class="${cls}${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}">${label}</button>`;

/** Søyler, én per dag. Dager uten data står tomme. @param {(number|null)[]} v @param {number} W @param {number} H @param {number} w @param {string} color @param {string} label @param {number} [base] andelen av laveste verdi søylene starter på. 0 for antall */
function bars(v, W, H, w, color, label, base = 0.55) {
  const nums = v.filter((x) => x !== null), hi = Math.max(...nums), lo = Math.min(...nums) * base;
  const d = v.map((x, i) => (x === null ? '' : `M${(W / v.length * (i + 0.5)).toFixed(1)} ${H - w / 2}V${(H - w / 2 - Math.max(0.05, (x - lo) / (hi - lo || 1)) * (H - w)).toFixed(1)}`)).join('');
  return `<svg class="bars" width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><path d="${d}" stroke="var(--${color})" stroke-width="${w}" stroke-linecap="round"></path></svg>`;
}
/** @param {number} s */
const hm = (s) => { const m = Math.round(s / 60); return `${Math.floor(m / 60)}<small>T</small> ${m % 60}<small>MIN</small>`; };
/** @type {import('../health.js').Day[]} */ const NONE = [];
const rows = () => trusted(S.health?.rows ?? NONE);
/** 'i dag', 'i går', ukedag eller dato. @param {string} d */
const dayName = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : longDate(d, S.today); };
/** Dagene under sju søyler. */
const letters = (/** @type {string} */ end) => `<div class="seven days7">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<span>${'SMTOTFL'[weekday(addDays(end, -i))]}</span>`).join('')}</div>`;
/** Siste økt: det viktigste om den, og setningen når den har noe å si. @param {import('../calc.js').Workout} w */
function latestCard(w) {
  const [big, unit] = headline(w), min = Math.max(1, Math.round(w.durationSec / 60)), st = w.type === 'styrke' && w.exercises.length > 0, said = insightOf(w);
  /** @param {string} l @param {string|number} v @param {string} u @param {string} [c] */
  const stat = (l, v, u, c = '') => `<div><span>${l}</span><b class="${c}">${v}<small>${u}</small></b></div>`;
  const time = min < 60 ? [min, 'MIN'] : [`${Math.floor(min / 60)}<small>T</small> ${min % 60}`, 'MIN'];
  const s = st ? [stat('Sett', big, '', 'type'), stat('Øvelser', w.exercises.length, ''), stat('Tid', time[0], String(time[1]))] : w.km ? [stat('Distanse', big, unit, 'type'), w.type === 'lop' ? stat('Tempo', clock(Math.round(w.durationSec / w.km)), '/KM') : stat('Tid', time[0], String(time[1]))] : [stat('Tid', time[0], String(time[1]), 'type')];
  if (!st && w.avgHr) s.push(stat('Snittpuls', w.avgHr, 'BPM', 'stress'));
  return `<button class="card last t-${w.type}" data-act="open:${w.id}"><span class="last-h"><span class="disc">${pic(workoutIcon(w), 36)}</span><span class="grow"><b class="row-name">${esc(w.name)}</b><span class="tile-s">${when(w.date, S.today)}${!st && w.type === 'lop' && w.km ? `, ${min < 60 ? min : `${Math.floor(min / 60)} t ${min % 60}`} min` : ''}</span></span></span><span class="last-s${s.length < 3 ? ' few' : ''}">${s.join('')}</span>${said ? `<span class="said">${esc(said)}</span>` : ''}</button>`;
}
function tiles() {
  const R = rows(), sl = latest(R, 'sleep_s', S.today, 6), mon = weekStart(S.today);
  const week = S.log.filter((w) => w.date >= mon && w.date <= S.today).length;
  const mins = [6, 5, 4, 3, 2, 1, 0].map((i) => { const d = addDays(S.today, -i); return Math.round(S.log.reduce((t, w) => t + (w.date === d ? w.durationSec : 0), 0) / 60) || null; });
  /** @param {string} title @param {string} color @param {ReturnType<typeof latest>} old */
  const none = (title, color, old) => `<button class="card tile" data-act="health"><b>${title}</b>${old ? `<span class="tile-s">Sist ${longDate(old.date, S.today)}</span>` : ''}<span class="tile-v ${color}${old ? ' near' : ''}">–</span></button>`;
  return (sl ? `<button class="card tile" data-act="health"><b>Søvn</b><span class="tile-s">${sl.date === S.today ? (sl.row.sleep_score ? 'Score ' + sl.row.sleep_score : 'I natt') : 'Natt til ' + dayName(sl.date)}</span><span class="tile-v near sleep">${hm(sl.v)}</span>${bars(lastDays(R, 'sleep_s', S.today, 7), 146, 56, 9, 'rec', 'Søvn siste 7 netter')}${letters(S.today)}</button>` : none('Søvn', 'sleep', latest(R, 'sleep_s', S.today)))
    + `<button class="card tile" data-act="list:alle"><b>Økter</b><span class="tile-s">Denne uka</span><span class="tile-v near week-n">${week}</span>${bars(mins, 146, 56, 9, 'ac', 'Minutter trent per dag, siste 7 dager', 0)}${letters(S.today)}</button>`;
}
export function today() {
  const mon = weekStart(S.today), last = S.log[S.log.length - 1];
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), w = S.log.find((x) => x.date === d), now = d === S.today;
    return `<button data-act="day:${d}" aria-label="${DAYS[weekday(d)]}: ${w ? esc(w.name) : 'ingen økt'}"><span>${'MTOTFLS'[i]}</span><span class="wk ${w ? 'has t-' + w.type : now ? 'now' : ''}">${pic(w ? workoutIcon(w) : now ? I.tom : I.hvile, 28)}</span></button>`;
  }).join('');
  return `<div class="screen" data-key="idag">
  <div class="top"><div><div class="date">${dayDate(S.today, S.today)}</div><h1>Oversikt</h1></div>${me()}</div>
  <div class="card week"><b>Denne uka</b><div class="seven">${week}</div></div>
  <div class="two">${tiles()}</div>
  <h2 class="h-last">Siste økt</h2>
  ${last ? latestCard(last) : empty('Ingen økter ennå')}
</div>`;
}

export function calendar() {
  const { y, m } = parts(S.month + '-01'), first = makeKey(y, m, 1), t = totals(S.log.filter((w) => w.date.startsWith(S.month)));
  const name = MONTHS[m - 1], isNow = S.month === S.today.slice(0, 7);
  const cells = '<span></span>'.repeat((weekday(first) + 6) % 7) + Array.from({ length: daysInMonth(y, m) }, (_, i) => {
    const d = makeKey(y, m, i + 1), ws = S.log.filter((w) => w.date === d), figs = [...new Map(ws.map((w) => [workoutIcon(w), w])).values()];
    return `<button data-act="pick-day:${d}" class="${d === S.day ? 'sel' : ''}${d === S.today ? ' now' : ''}${d > S.today ? ' fut' : ''}" aria-pressed="${d === S.day}" aria-label="${i + 1}. ${name}${ws.map((w) => ', ' + esc(w.name)).join('')}"><span class="num">${i + 1}</span><span class="marks">${figs.slice(0, 3).map((w) => `<i class="t-${w.type}">${pic(workoutIcon(w), figs.length > 2 ? 16 : figs.length > 1 ? 21 : 26)}</i>`).join('')}</span></button>`;
  }).join('');
  const day = S.log.filter((w) => w.date === S.day), ahead = S.day >= S.today ? S.plan.filter((p) => p.date === S.day) : [];
  return `<div class="screen" data-key="kalender">
  <div class="spread cal-top"><h1>${name[0].toUpperCase() + name.slice(1)} <span class="dim">${y}</span></h1><div class="gap8">${round('month:-1', 'Forrige måned', D.left)}<button class="round" data-act="month:1" aria-label="Neste måned"${isNow ? ' disabled' : ''}>${line(D.right)}</button></div></div>
  <div class="sums"><div><span>Økter</span><b>${t.count}</b></div><div><span>Tid</span><b>${Math.floor(t.minutes / 60)}<small>T</small> ${t.minutes % 60}<small>MIN</small></b></div><div><span>Løping</span><b class="run">${num(t.runKm, 1)}<small>KM</small></b></div></div>
  <div class="card cal"><div class="seven names"><span>M</span><span>T</span><span>O</span><span>T</span><span>F</span><span>L</span><span>S</span></div><div class="seven cells${S.monthDir > 0 ? ' in-r' : S.monthDir < 0 ? ' in-l' : ''}" data-key="${S.month}">${cells}</div>
  <div class="legend"><span><i class="t-styrke">${pic(I.overkropp, 24)}</i>Styrke</span><span><i class="t-lop">${pic(I.lop, 24)}</i>Løping</span><span><i class="t-annet">${pic(I.klokke, 24)}</i>Annet</span></div></div>
  ${planCard()}
  <div class="spread day-head"><h2>${dayDate(S.day, S.today)}</h2>${S.day <= S.today ? `<button class="round" data-act="add" aria-label="Legg til økt denne dagen">${line(D.plus, 22)}</button>` : ''}</div>
  ${day.map((w) => row(w, headline(w)[1] === 'MIN' ? '' : Math.max(1, Math.round(w.durationSec / 60)) + ' min')).join('') || empty(ahead.length ? `Planlagt: ${ahead.map((p) => esc(activeTemplates().find((t) => t.id === p.templateId)?.name ?? p.name) + (p.detail ? `, ${esc(p.detail)}` : '')).join('<br>')}` : 'Ingen økter denne dagen')}
</div>`;
}

function planCard() {
  const mine = planOfWeek(weekStart(S.today)), n = planDone(mine, S.log).size;
  return `<button class="row plan-link" data-act="plan"><span class="grow"><b>Ukeplan</b><span class="s14">${mine.length ? `${n} av ${mine.length} gjort denne uka` : 'Ingenting planlagt denne uka'}</span></span>${line(D.right)}</button>`;
}
function liftCard() {
  const n = Object.keys(EXERCISES).filter(isFavorite).length;
  return `<button class="row plan-link" data-act="lifts"><span class="grow"><b>Øvelser</b><span class="s14">${n ? `${n} ${n === 1 ? 'favoritt' : 'favoritter'}` : 'Ingen favoritter'}</span></span>${line(D.right)}</button>`;
}
export function training() {
  return `<div class="screen" data-key="trening"><h1 class="alone">Trening</h1>
  ${liftCard()}
  ${activeTemplates().map((t) => { const open = S.openTemplate === t.id; return `<div class="card tpl"><div class="tpl-top">${pic(I[templateIcon(t)], 46)}<div class="grow"><div class="tpl-name">${esc(t.name)}</div><div class="sub">${templateSub(t)}</div></div><button class="play" data-act="begin:${t.id}" aria-label="Start ${esc(t.name)}">${play}</button></div>
  <div class="tpl-btns"><button class="tpl-btn" data-act="template:${open ? '' : t.id}" aria-expanded="${open}">${open ? 'Skjul øvelser' : 'Vis øvelser'}</button><button class="tpl-btn" data-act="tpl-edit:${t.id}" aria-label="Rediger ${esc(t.name)}">Rediger</button></div>
  ${open ? `<div class="tpl-list">${t.exercises.map((id) => { const x = exercise(id), n = planOf(t, id); return `<div class="ex-line">${pic(I[id], 38)}<span class="grow">${esc(x.name)}</span><span class="sub">${n.sets} × ${n.reps}${x.kind === 'time' ? ' sek' : ''}</span></div>`; }).join('')}</div>` : ''}</div>`; }).join('')}
  <button class="wide" data-act="begin:">Start tom økt</button>
  <button class="wide" data-act="tpl-edit:">Lag fast økt</button></div>`;
}

/** @param {{date:string, v:number}[]} pts @param {number} [H] @param {number} [t] @param {number} [b] @param {number} [least] minste spenn, så små utslag ikke ser store ut */
function chart(pts, H = 150, t = 14, b = 126, least = 0) {
  const W = 326, vs = pts.map((p) => p.v), pad = Math.max(0, least - (Math.max(...vs) - Math.min(...vs))) / 2, lo = Math.min(...vs) - pad, hi = Math.max(...vs) + pad, span = daysBetween(pts[0].date, pts[pts.length - 1].date);
  const xy = pts.map((p) => [span ? 8 + daysBetween(pts[0].date, p.date) / span * (W - 16) : W / 2, hi > lo ? b - (p.v - lo) / (hi - lo) * (b - t) : (t + b) / 2]);
  const s = 'M' + xy.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), e = xy[xy.length - 1];
  return { xy, s, area: span ? `${s}L${e[0]} ${b + 10}L8 ${b + 10}Z` : 'M0 0', x: e[0], y: e[1], lo, hi };
}
/** Punktene fingeren kan lese av, og markøren. @param {number[][]} xy @param {string[]} labels */
const points = (xy, labels) => `data-graph="${esc(JSON.stringify(xy.map((q, i) => [+q[0].toFixed(1), +q[1].toFixed(1), labels[i]])))}"`;
/** @param {string} color */
const cursor = (color) => `<g class="cur"><path stroke="var(--fg3)" stroke-width="1.5"></path><circle r="6" fill="var(--${color})" stroke="var(--s1)" stroke-width="2.5"></circle></g>`;
const GRID = '<path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path>';
/** @param {{from:string, to:string}} w */
const weekName = (w) => (w.from.slice(0, 7) === w.to.slice(0, 7) ? `${parts(w.from).d}.–${shortDate(w.to)}` : `${shortDate(w.from)}–${shortDate(w.to)}`);
/** 'november 2026' @param {string} d */
const monthName = (d) => `${MONTHS[parts(d).m - 1]} ${parts(d).y}`;
/** Løpeform: 5 km i dag, og tempoet på en vanlig tur måned for måned. Feltet rundt linja er usikkerheten. */
function runningForm() {
  if (soon()) return `<h2 class="h-hist">Løpeform</h2><div class="empty">Kommer snart for Polar</div>`;
  if (!S.log.some((w) => w.type === 'lop' && w.avgHr && !w.gm?.in)) return '';
  const f = formOf(); if (!f) return '<h2 class="h-hist">Løpeform</h2><div class="empty">Vises når du har løpt seks turer med puls</div>';
  const { y, m } = parts(S.today), ends = Array.from({ length: 24 }, (_, i) => (i === 23 ? S.today : monthEnd(y, m - 23 + i)));
  const year = (/** @type {number} */ k) => ends.slice(k ? 0 : 12, k ? 12 : 24).map((d, i) => { const p = f.at(d); return p && { ...p, i }; }), both = [year(0), year(1)].map((l) => l.flatMap((p) => p ?? []));
  const k = S.formYear, P = both[k], all = both.flat(), R = 1.6, lo = Math.min(...all.map((p) => p.pace - R * p.se)), hi = Math.max(...all.map((p) => p.pace + R * p.se)), at = (/** @type {number} */ v) => 14 + (v - lo) / (hi - lo || 1) * 122, X = (/** @type {{i:number}} */ p) => 8 + p.i / 11 * 310;
  const xy = P.map((p) => [X(p), at(p.pace)]), end = xy[xy.length - 1], five = fiveNow(), last = both[0][both[0].length - 1], path = (/** @type {number[][]} */ l) => l.map((c) => c.map((n) => n.toFixed(1)).join(' ')).join('L');
  const band = P.length > 1 ? `M${path(P.map((p) => [X(p), at(p.pace - R * p.se)]))}L${path([...P].reverse().map((p) => [X(p), at(p.pace + R * p.se)]))}Z` : '';
  const round5 = (/** @type {number} */ s) => Math.round(s / 5) * 5, names = ends.slice(k ? 0 : 12, k ? 12 : 24);
  return `<h2 class="h-hist">Løpeform</h2><div class="card runs"><div class="form-top"><div><span>5 km i dag</span><b class="run">${five ? clock(round5(five.time)) : '–'}</b><em>${five ? `± ${round5(five.off)} sek` : 'Trenger en ny tur'}</em></div><div><span>Vanlig tur</span><b>${last ? pace(last.pace) + '<small>/KM</small>' : '–'}</b><em>${last ? monthName(last.date) : ''}</em></div></div>
  <div class="spread form-l"><span class="dim15 at">Tempo på en vanlig tur for deg, justert for ${f.weather && f.flat ? 'puls, bakker og varme' : f.flat ? 'puls og bakker' : 'puls'}</span><span class="delta"></span></div>
  ${P.length ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(xy, P.map((p) => `${pace(p.pace)} /km, ${monthName(p.date)}`))} role="img" aria-label="Løpeform fra ${pace(P[0].pace)} til ${pace(P[P.length - 1].pace)} per km">${GRID}<path d="${band}" fill="var(--run)" fill-opacity="0.14"></path><path d="M${path(xy)}" fill="none" stroke="var(--run)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${end[0]}" cy="${end[1].toFixed(1)}" r="5.5" fill="var(--run)" stroke="var(--s1)" stroke-width="2.5"></circle>${cursor('run')}</svg>` : '<div class="chart-empty form">For få turer i perioden</div>'}
  <div class="spread axis"><span>${monthName(names[0])}</span><span>${monthName(names[11])}</span></div>
  <div class="periods two2">${choice('Siste 12 mnd', 'form-year:0', !k)}${choice('Året før', 'form-year:1', !!k)}</div>
  <div class="form-f">Ut fra puls ${f.hr}, ${f.km} km${f.weather ? ', 15\u00a0°C' : ''}</div></div>`;
}
/** Polar er bygget, men ikke åpnet ennå. */
const soon = () => !S.server && !S.link && !!S.brand && CLOSED.includes(S.brand);
/** Siste dag i måneden. m kan være 0 eller mindre, og er da i et tidligere år. @param {number} y @param {number} m */
const monthEnd = (y, m) => { const n = y * 12 + m - 1, yy = Math.floor(n / 12), mm = n % 12 + 1; return makeKey(yy, mm, daysInMonth(yy, mm)); };
function running() {
  if (!S.log.some((w) => w.type === 'lop' && w.km)) return empty('Ingen løpeturer ennå');
  const W = runWeeks(S.log, S.today, S.runPeriod), now = W[W.length - 1], four = runSum(S.log.filter((w) => w.date > addDays(S.today, -28) && w.date <= S.today)), all = runSum(S.log.filter((w) => w.date >= W[0].from)), k = S.runMetric;
  /** @param {string} l @param {string|null} v @param {string} u @param {string} s @param {string} [c] */
  const stat = (l, v, u, s, c = '') => `<div><span>${l}</span><b class="${c}">${v === null ? '–' : v + '<small>' + u + '</small>'}</b><em>${s}</em></div>`;
  const zones = zoneSum(S.log.filter((w) => w.date > addDays(S.today, -28) && w.date <= S.today));
  let graph = '', head = '', mid = '';
  if (k === 'km') {
    const hi = Math.max(...W.map((w) => w.km)), step = 326 / W.length, w = Math.min(14, step * 0.62), y = (/** @type {number} */ km) => 136 - w / 2 - km / (hi || 1) * (122 - w), xy = W.map((x, i) => [step * (i + 0.5), x.km ? y(x.km) : 136]);
    graph = `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(xy, W.map((x) => `${num(x.km, 1)} km, ${weekName(x)}`))} role="img" aria-label="Løpte km per uke, mest ${num(hi, 1)}">${GRID}<path d="${W.map((x, i) => (x.km ? `M${xy[i][0].toFixed(1)} ${(136 - w / 2).toFixed(1)}V${y(x.km).toFixed(1)}` : '')).join('')}" stroke="var(--run)" stroke-width="${w.toFixed(1)}" stroke-linecap="round"></path>${cursor('run')}</svg>`;
    head = `Snitt ${num(all.km / W.length, 1)} km`; mid = hi ? `Mest ${num(hi, 1)} km` : '';
  } else {
    // Raskere tempo vises høyere oppe.
    const P = W.flatMap((x) => { const v = k === 'pace' ? x.pace : x.hr; return v === null ? [] : [{ date: x.from, v: k === 'pace' ? -v : v, w: x }]; }), t = (/** @type {number} */ v) => (k === 'pace' ? pace(Math.abs(v)) + ' /km' : Math.round(v) + ' bpm'), avg = k === 'pace' ? all.pace : all.hr;
    if (P.length) {
      const c = chart(P), bare = (/** @type {number} */ v) => t(v).split(' ')[0];
      graph = `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, P.map((x) => `${t(x.v)}, ${weekName(x.w)}`))} role="img" aria-label="${k === 'pace' ? 'Tempo' : 'Puls'} per uke">${GRID}<path d="${c.s}" fill="none" stroke="var(--run)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--run)" stroke="var(--s1)" stroke-width="2.5"></circle>${cursor('run')}</svg>`;
      mid = c.lo === c.hi ? t(c.lo) : `${bare(k === 'pace' ? c.hi : c.lo)}–${t(k === 'pace' ? c.lo : c.hi)}`; head = avg ? `Snitt ${t(avg)}` : '';
    }
  }
  return `<div class="stats3 runs">${stat('Denne uka', num(now.km, 1), 'KM', now.count === 1 ? '1 tur' : now.count + ' turer', 'run')}${stat('Tempo', four.pace ? pace(four.pace) : null, '/KM', 'snitt 4 uker')}${stat('Puls', four.hr ? String(Math.round(four.hr)) : null, 'BPM', 'snitt 4 uker')}</div>
  <div class="card runs"><div class="spread"><div class="metric">${choice('Km', 'run-metric:km', k === 'km')}${choice('Tempo', 'run-metric:pace', k === 'pace')}${choice('Puls', 'run-metric:hr', k === 'hr')}</div><span class="delta">${head}</span></div>
  ${graph ? `${graph}<div class="spread axis"><span>${shortDate(W[0].from)}</span><span>${mid}</span><span>Denne uka</span></div>` : '<div class="chart-empty">Ingen data i perioden</div>'}
  <div class="periods">${[[13, '3 mnd'], [26, '6 mnd'], [52, '1 år']].map(([n, l]) => choice(String(l), 'run-period:' + n, S.runPeriod === n)).join('')}</div></div>
  ${runningForm()}${zones ? `<h2 class="h-hist">Pulssoner siste 4 uker</h2><div class="card">${zoneBars(zones)}</div>` : ''}
  <div class="spread head"><h2>Siste turer</h2><button class="link" data-act="list:lop">Vis alle</button></div>
  ${S.log.filter((w) => w.type === 'lop').slice(-5).reverse().map((w) => row(w, `${w.km ? pace(w.durationSec / w.km) + ' /km<br>' : ''}${when(w.date, S.today)}`)).join('')}`;
}
/** Hver øvelse teller for hovedmuskelen sin. */
function muscles() {
  const mon = weekStart(S.today), of = (/** @type {string} */ id) => exercise(id).muscle, now = setsPerMuscle(S.log, of, mon, S.today), before = setsPerMuscle(S.log, of, addDays(mon, -28), addDays(mon, -1));
  const R = MUSCLES.map((m) => ({ m, n: now[m] || 0, avg: (before[m] || 0) / 4 })), hi = Math.max(1, ...R.flatMap((r) => [r.n, r.avg]));
  return `<h2 class="h-hist">Sett per muskelgruppe</h2><div class="card muscles"><div class="mus mus-h"><span></span><span></span><span>Nå</span><span>Snitt 4 uker</span></div>${R.map((r) => `<div class="mus"><span>${r.m}</span><span class="mus-b"><i style="width:${(r.n / hi * 100).toFixed(1)}%"></i>${r.avg ? `<u style="left:${(r.avg / hi * 100).toFixed(1)}%"></u>` : ''}</span><b>${r.n}</b><span class="dim">${num(r.avg, 1)}</span></div>`).join('')}</div>`;
}
function strength() {
  // Det som ble trent sist, kommer først.
  const planned = activeTemplates().flatMap((t) => t.exercises), ids = [...new Set([...[...S.log].reverse().flatMap((w) => w.exercises.map((e) => e.id)), ...planned])];
  if (!ids.length) return empty('Ingen styrkeøkter ennå');
  const id = S.lift && ids.includes(S.lift) ? S.lift : ids[0], H = history(S.log, id), last = H[H.length - 1], rm = S.metric === 'rm', kind = exercise(id).kind, unit = kind === 'time' ? 'sek' : kind ? 'reps' : 'kg';
  // Kroppsvekt og tid har ikke 1RM og volum. Da vises beste sett og sum i stedet.
  const best = (/** @type {typeof H[number]} */ h) => (kind ? Math.max(...h.sets.map((s) => s.reps)) : h.rm), sum = (/** @type {typeof H[number]} */ h) => (kind ? h.sets.reduce((a, s) => a + s.reps, 0) : h.vol);
  const pts = H.filter((h) => h.date > addDays(S.today, -S.period)).map((h) => ({ date: h.date, v: Math.round(rm ? best(h) : sum(h)) })), c = pts.length ? chart(pts) : null;
  const delta = pts.length > 1 ? pts[pts.length - 1].v - pts[0].v : null;
  /** @param {string} l @param {string|null} v @param {string} s */
  const stat = (l, v, s) => `<div><span>${l}</span><b>${v === null ? '–' : v + '<small>' + unit.toUpperCase() + '</small>'}</b><em>${s}</em></div>`;
  return `<div class="chips bleed">${ids.map((k) => choice(esc(shortName(k)), 'lift:' + k, k === id, 'chip')).join('')}</div>
  <div class="stats3">${kind ? stat('Beste sett', last ? num(best(last)) : null, 'siste økt') + stat('Totalt', last ? num(sum(last)) : null, 'siste økt') : stat('Sist', last ? num(last.kg) : null, last ? last.sets.map((s) => s.reps).join(', ') + ' reps' : '') + stat('1RM', last ? num(last.rm, 0) : null, 'beregnet') + stat('Volum', last ? num(last.vol, 0) : null, 'siste økt')}</div>
  <div class="card"><div class="spread"><div class="metric">${choice(kind ? 'Beste sett' : 'Beregnet 1RM', 'metric:rm', rm)}${choice(kind ? 'Totalt' : 'Volum', 'metric:vol', !rm)}</div><span class="delta">${delta === null ? '' : (delta > 0 ? '+' : '') + num(delta, 0) + ' ' + unit}</span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, pts.map((q) => `${num(q.v, 0)} ${unit}, ${shortDate(q.date)}`))} role="img" aria-label="${esc(exercise(id).name)} fra ${pts[0].v} til ${pts[pts.length - 1].v} ${unit}">${GRID}<path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)" stroke="var(--s1)" stroke-width="2.5"></circle>${cursor('ac')}</svg>
  <div class="spread axis"><span>${shortDate(pts[0].date)}</span><span>${c.lo === c.hi ? num(c.lo, 0) : num(c.lo, 0) + '–' + num(c.hi, 0)} ${unit}</span><span>${pts.length > 1 ? shortDate(pts[pts.length - 1].date) : ''}</span></div>` : `<div class="chart-empty">${H.length ? 'Ingen økter i perioden' : 'Ingen økter ennå'}</div>`}
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([k, l]) => choice(String(l), 'period:' + k, S.period === k)).join('')}</div></div>
  ${H.length ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${[...H].reverse().slice(0, S.allHistory ? undefined : 5).map((h) => `<div class="spread"><span class="sub2">${longDate(h.date, S.today)}</span><span>${setsText(h.sets, kind)}</span></div>`).join('')}${H.length > 5 && !S.allHistory ? '<button class="txt" data-act="all-history">Vis alle</button>' : ''}</div>` : ''}${S.log.some((w) => w.exercises.length) ? muscles() : ''}`;
}
function health() {
  const R = rows(), G = S.health;
  /** @param {string} l @param {string|null} v @param {string} u @param {string} c @param {number} k @param {string} [over] perioden snittet gjelder */
  const trend = (l, v, u, c, k, over = '') => (v === null ? `<div class="trend off"><span class="arrow">${line('M5 12h14', 20, 3.4)}</span><span><span class="trend-l">${l}</span><b>–</b></span></div>` : `<div class="trend ${c}"><span class="arrow" role="img" aria-label="${k > 0 ? 'Opp' : k < 0 ? 'Ned' : 'Uendret'}">${line(k > 0 ? 'M5 15l7-7 7 7' : k < 0 ? 'M5 9l7 7 7-7' : 'M5 12h14', 20, 3.4)}</span><span><span class="trend-l">${l}</span><b>${v}<small>${u}</small></b>${over ? `<em>${over}</em>` : ''}</span></div>`);
  /** @param {string} l @param {string} c */
  const none = (l, c) => `<div class="card spread health"><b>${l}</b><span class="${c}">–</span></div>`;
  /** Dagene fram til i dag, eller fram til siste måling når den er gammel. @param {string} last @param {string} end */
  const until = (last, end) => (daysBetween(last, end) < 7 ? end : last);

  const sl = latest(R, 'sleep_s', S.today);
  let sleep = none('Søvn', 'sleep');
  if (sl) {
    const r = sl.row, end = until(sl.date, S.today), avg = mean(lastDays(R, 'sleep_s', end, 7));
    const ph = /** @type {[string, number|null, string][]} */ ([['Dyp', r.deep_s, 'deep'], ['Lett', r.light_s, 'light'], ['REM', r.rem_s, 'rem'], ['Våken', r.awake_s, 'awake']]).filter((p) => p[1] !== null);
    const t = (/** @type {number} */ x) => { const m = Math.round(x / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} m` : `${m} m`; };
    sleep = `<button class="card vit" data-act="vital:sleep_s"><div class="spread"><b>${sl.date === S.today ? 'Søvn i natt' : `Søvn natt til ${dayName(sl.date)}`}</b><span class="vit-r dim">${r.sleep_score ? `Score ${r.sleep_score}` : ''}${line(D.right, 16)}</span></div><div class="h-big sleep">${hm(sl.v)}</div>
    ${ph.length ? `<div class="phases">${ph.filter((p) => p[1]).map((p) => `<i class="${p[2]}" style="flex:${p[1]}"></i>`).join('')}</div><div class="phase-l">${ph.map((p) => `<span><span class="${p[2]}">${p[0]}</span>${t(Number(p[1]))}</span>`).join('')}</div>` : ''}
    ${bars(lastDays(R, 'sleep_s', end, 7), 326, 80, 22, 'rec', 'Søvn siste 7 netter')}${letters(end)}${avg ? `<div class="h-foot">Snitt 7 netter: ${t(avg)}</div>` : ''}</button>`;
  }
  const hp = latest(R, 'resting_hr', S.today);
  let rest = none('Hvilepuls', 'stress');
  if (hp) { const end = until(hp.date, S.today); rest = `<button class="card vit" data-act="vital:resting_hr"><div class="spread"><b>Hvilepuls ${hp.date === S.today ? 'i natt' : `natt til ${dayName(hp.date)}`}</b><span class="vit-r dim">${line(D.right, 16)}</span></div><div class="h-big stress">${hp.v}<small class="word">BPM</small></div>${bars(lastDays(R, 'resting_hr', end, 7), 326, 80, 22, 'str', 'Hvilepuls siste 7 netter', 0.85)}${letters(end)}</button>`; }
  const sk = latest(R, 'steps', S.today); let steps = '';
  if (sk) { const end = until(sk.date, S.today); steps = `<button class="card vit" data-act="vital:steps"><div class="spread"><b>Skritt ${dayName(sk.date)}</b><span class="vit-r dim">${line(D.right, 16)}</span></div><div class="h-big steps">${num(sk.v)}</div>${bars(lastDays(R, 'steps', end, 7), 326, 80, 22, 'oth', 'Skritt siste 7 dager', 0)}${letters(end)}</button>`; }
  // Vårt eget tall, ikke klokkas. Det er for usikkert til å vises med desimal.
  const vo = soon() ? null : vo2Now(S.today), V = vo2Of().filter((e, i) => i >= 5 && e.date > addDays(S.today, -183)).map((e) => ({ date: e.date, v: e.v })).filter((e, i, l) => i === l.length - 1 || l[i + 1].date !== e.date);
  let vo2 = soon() ? '<div class="card spread health"><b>VO2-maks</b><em class="dim">Kommer snart for Polar</em></div>' : none('VO2-maks', '');
  if (vo) {
    const c = V.length ? chart(V, 80, 14, 66, 5) : null;
    vo2 = `<div class="card"><div class="spread"><b>VO2-maks</b><span class="dim">Beregnet fra løpeturene</span></div><div class="h-big">${num(vo.v, 0)}</div>${c ? `<svg class="bars" width="100%" viewBox="0 0 326 80" role="img" aria-label="VO2-maks fra ${num(V[0].v, 0)} til ${num(vo.v, 0)}"><path d="${c.s}" stroke="var(--fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--fg)" stroke="var(--s1)" stroke-width="2.5"></circle></svg><div class="spread axis"><span>${V.length > 1 ? `${shortDate(V[0].date)}, ${num(V[0].v, 0)}` : ''}</span><span>${shortDate(V[V.length - 1].date)}, ${num(V[V.length - 1].v, 0)}</span></div>` : ''}</div>`;
  }
  const rhr = nightTrend(R, 'resting_hr', S.today), hrv = nightTrend(R, 'hrv', S.today);
  const before = vo && vo2Now(addDays(S.today, -56)), run = perWeek(S.log, S.today, (w) => (w.type === 'lop' ? w.km ?? 0 : 0)), lift = perWeek(S.log, S.today, (w) => (w.type === 'styrke' ? 1 : 0));
  const left = G?.expires ? daysBetween(S.today, G.expires) : null;
  const foot = !G ? 'Garmin er ikke koblet til' : G.error === 'key' ? 'Garmin-nøkkelen virker ikke. Lag en ny, og legg den inn i Supabase.' : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}. Lag en ny, og legg den inn i Supabase.` : '';
  const got = G?.syncedAt ? `Hentet fra Garmin ${dateKey(G.syncedAt) === S.today ? '' : shortDate(dateKey(G.syncedAt)) + ' '}kl. ${timeOf(G.syncedAt)}` : '';
  const st8 = getStatus(), fetchBtn = G && st8.signedIn ? `<button class="txt" data-act="fetch-garmin"${st8.garmin === 'busy' ? ' disabled' : ''}>${st8.garmin === 'busy' ? 'Henter …' : 'Hent nå'}</button>` : '', miss = st8.garmin === 'failed' ? 'Fikk ikke hentet. Prøv igjen.' : '';
  const mine = S.server === false ? watchHealth() : null;
  return `${mine ? (mine.warn ? `<div class="empty warn" role="alert">${mine.warn}</div>` : '') : foot && G ? `<div class="empty warn" role="alert">${foot}</div>` : ''}${sleep}${rest}${steps}${vo2}
  <div class="h-trend spread"><h2>Trender</h2><button class="info" data-act="explain" aria-label="Forklaring">${line('M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17M12 11v5M12 7.800v.01', 22, 2)}</button></div><div class="card trends">${trend('Hvilepuls', rhr && String(Math.round(rhr.v)), 'BPM', 'stress', rhr?.dir ?? 0, 'snitt 7 netter')}${trend('HRV', hrv && String(Math.round(hrv.v)), 'MS', 'sleep', hrv?.dir ?? 0, 'snitt 7 netter')}${trend('VO2-maks', vo && num(vo.v, 0), '', '', vo && before && Math.abs(vo.v - before.v) >= 1 ? Math.sign(vo.v - before.v) : 0)}${trend('Løping', num(run.v, 1), 'KM/UKE', 'run', run.dir, 'snitt 4 uker')}${trend('Styrke', num(lift.v, 1), lift.v === 1 ? 'ØKT/UKE' : 'ØKTER/UKE', '', lift.dir, 'snitt 4 uker')}</div>
  <div class="foot">${mine ? mine.foot : G ? got + (G.error && G.error !== 'key' ? `${got ? '. ' : ''}Siste henting feilet, prøver igjen` : '') : foot}${!mine && miss ? `<div role="alert">${miss}</div>` : ''}${mine ? '' : fetchBtn}</div>`;
}
/** Én måling over tid, åpnet fra Helse. */
export function vital() {
  const k = S.vital; if (!k) return '';
  const R = rows(), until = lastWhole(k, S.today), last = latest(R, k, S.today), [title, color, cls] = /** @type {Record<string, string[]>} */ ({ steps: ['Skritt', 'oth', 'steps'], sleep_s: ['Søvn', 'rec', 'sleep'], resting_hr: ['Hvilepuls', 'str', 'stress'] })[k], night = k === 'sleep_s' || k === 'resting_hr';
  const age = last ? daysBetween(last.date, S.today) : 0, small = (/** @type {number|null} */ v) => (v === null ? '–' : k === 'sleep_s' ? hm(v) : num(v, 0)), plain = (/** @type {number} */ v) => (k === 'sleep_s' ? small(v).replace(/<small>/g, ' ').replace(/<\/small>/g, '').toLowerCase() : num(v, 0));
  const P = spans(R, k, S.today, S.vitalPeriod), day = S.vitalPeriod === 28, year = S.vitalPeriod === 365, nums = P.flatMap((p) => p.v ?? []), hi = Math.max(...nums), lo = k === 'steps' ? 0 : Math.min(...nums) * (k === 'resting_hr' ? 0.85 : 0.55);
  // Snittet regnes av dagene, ikke av ukene eller månedene.
  const avg = (/** @type {number} */ n) => mean(lastDays(R, k, until, n)), whole = avg(day ? 28 : daysBetween(P[0].from, until) + 1);
  const step = 326 / P.length, w = Math.min(14, step * 0.62), y = (/** @type {number} */ v) => 136 - w / 2 - Math.max(0.02, (v - lo) / (hi - lo || 1)) * (122 - w), on = P.flatMap((p, i) => (p.v === null ? [] : [{ x: step * (i + 0.5), y: y(p.v), t: `${plain(p.v)}, ${day ? shortDate(p.from) : year ? monthName(p.from) : weekName(p)}` }]));
  const stat = (/** @type {string} */ l, /** @type {string} */ v, /** @type {string} */ s, c = '') => `<div><span>${l}</span><b class="${c}">${v}</b><em>${s}</em></div>`;
  return `<div class="full detail page" data-key="vital-${k}" data-back="close-vital"><div class="bar84">${round('close-vital', 'Tilbake', D.left)}<span class="mid t17">${title}</span></div>
  <div class="stats3 vits">${stat(!last || age > 1 || (age && night) ? 'Sist' : age ? 'I går' : night ? 'I natt' : 'I dag', small(last && last.v), last && (age > 1 || (age && night)) ? shortDate(last.date) : '', cls)}${stat('Snitt', small(avg(7)), night ? 'siste 7 netter' : 'siste 7 dager')}${stat('Snitt', small(avg(28)), 'siste 4 uker')}</div>
  <div class="card ${cls}"><div class="spread"><b class="at">${night ? (day ? 'Per natt' : 'Snitt per natt') : day ? 'Per dag' : 'Snitt per dag'}</b><span class="delta">${whole === null ? '' : `Snitt ${plain(whole)}`}</span></div>
  ${on.length ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(on.map((p) => [p.x, p.y]), on.map((p) => p.t))} role="img" aria-label="${title}, mest ${plain(hi)}">${GRID}<path d="${on.map((p) => `M${p.x.toFixed(1)} ${(136 - w / 2).toFixed(1)}V${p.y.toFixed(1)}`).join('')}" stroke="var(--${color})" stroke-width="${w.toFixed(1)}" stroke-linecap="round"></path>${cursor(color)}</svg>` : '<div class="chart-empty">Ingen data i perioden</div>'}
  <div class="spread axis"><span>${year ? monthName(P[0].from) : shortDate(P[0].from)}</span><span>${on.length ? `Mest ${plain(hi)}` : ''}</span><span>${day ? 'I dag' : year ? 'Denne måneden' : 'Denne uka'}</span></div>
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([n, l]) => choice(String(l), 'vital-period:' + n, S.vitalPeriod === n)).join('')}</div></div></div>`;
}
export function progress() {
  const k = S.dev;
  return `<div class="screen dev" data-key="utvikling"><h1 class="alone">Statistikk</h1><div class="seg three">${choice('Styrke', 'dev:styrke', k === 'styrke')}${choice('Løping', 'dev:lop', k === 'lop')}${choice('Helse', 'dev:helse', k === 'helse')}</div><div class="dev-body ${k === 'styrke' ? '' : 'tight'}" data-key="${k}">${k === 'styrke' ? strength() : k === 'lop' ? running() : health()}</div></div>`;
}
