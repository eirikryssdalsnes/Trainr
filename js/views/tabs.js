// De fire fanene.
import { S, activeTemplates, titleOf, fiveNow, formOf, insightOf, isFavorite, planClashes, planMoves, planOf, planOfWeek, vo2Now, vo2Of } from '../state.js';
import { totals, history, lastWeek, planDone, runSum, runWeeks, zoneSum } from '../calc.js';
import { DAYS, MONTHS, addDays, timeOf, dateKey, dayDate, daysBetween, daysInMonth, longDate, makeKey, parts, shortDate, weekStart, weekday } from '../dates.js';
import { I } from '../data/icons.js';
import { choices, exercise, shortName } from '../data/program.js';
import { clock, pace } from '../format.js';
import { CLOSED } from '../watch/watch.js';
import { getStatus } from '../sync/sync.js';
import { lastDays, lastWhole, latest, mean, spans, trusted } from '../health.js';
import { me } from './account.js';
import { crop, trainedWeek } from './exercise.js';
import { watchHealth } from './watch.js';
import { CLASH, D, block, esc, fig, headline, line, mins, minutesOf, num, pic, play, round, row, setsText, when, words, workoutIcon, zoneBars } from './ui.js';

/** @param {string} id */
const lastOf = (id) => S.log.filter((w) => w.templateId === id).pop();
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
const hm = (s) => { const m = Math.round(s / 60); return `${Math.floor(m / 60)}<small>t</small> ${m % 60}<small>min</small>`; };
/** @type {import('../health.js').Day[]} */ const NONE = [];
const rows = () => trusted(S.health?.rows ?? NONE);
/** 'i dag', 'i går', ukedag eller dato. @param {string} d */
const dayName = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : longDate(d, S.today); };
/** Dagene under sju søyler. */
const letters = (/** @type {string} */ end) => `<div class="seven days7">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<span>${'SMTOTFL'[weekday(addDays(end, -i))]}</span>`).join('')}</div>`;
/** Siste økt: det viktigste om den, musklene når det er styrke, og setningen når den har noe å si. @param {import('../calc.js').Workout} w @param {boolean} old når den er eldre enn grafen over */
function latestCard(w, old) {
  const [big, unit] = headline(w), min = minutesOf(w), st = w.type === 'styrke', said = insightOf(w), body = st ? crop(w) : '';
  const facts = [unit === 'min' ? '' : `${big} ${unit}`, w.type === 'lop' && w.km ? `${pace(w.durationSec / w.km)} /km` : '', mins(min), !st && w.avgHr ? `puls ${w.avgHr}` : ''].filter((x) => x).join(', ');
  return `<button class="last t-${w.type}" data-act="open:${w.id}"><span class="grow"><span class="last-d">${old ? `Siste økt, ${longDate(w.date, S.today)}` : when(w.date, S.today)}</span><b class="last-n">${esc(titleOf(w))}</b><span class="last-f">${facts}</span>${said ? `<span class="last-s">${esc(said).replace(/(\d\.) (?=[a-z])/g, '$1&nbsp;')}</span>` : ''}</span>${body || fig(workoutIcon(w), 72)}</button>`;
}
/** De siste sju dagene. Hver økt er en søyle, og lengden er tiden. Alt over to og en halv time er like høyt, så én lang tur ikke gjør resten små. @param {ReturnType<typeof lastWeek>} W */
function week(W) {
  const top = Math.max(60, Math.min(150, Math.max(...W.days.map((d) => d.minutes))));
  return `<div class="w7${W.count ? '' : ' idle'}">${W.days.map(({ date, list, minutes }) => {
    const now = date === S.today, bars = list.slice(-4).map((w) => { const m = minutesOf(w), h = m / Math.max(top, minutes); return `<button class="w7-b t-${w.type}" style="--h:${h.toFixed(3)}" data-act="open:${w.id}" aria-label="${DAYS[weekday(date)]}: ${esc(titleOf(w))}, ${mins(m)}">${pic(workoutIcon(w), 34)}${h >= 0.36 ? `<b>${m}</b>` : ''}</button>`; }).join('');
    return `<div class="w7-d${now ? ' now' : ''}"${bars ? '' : ` role="img" aria-label="${DAYS[weekday(date)]}: ingen økt"`}><div class="w7-s">${bars || '<i></i>'}</div><span aria-hidden="true">${'SMTOTFL'[weekday(date)]}</span></div>`;
  }).join('')}${W.count ? '' : '<p>Ingen økter denne uka</p>'}</div>`;
}
/** Før den første økten: tre veier inn. */
function begin() {
  const st = getStatus(), linked = S.link || S.server;
  // Rett etter innlogging er øktene på vei fra databasen.
  if (st.signedIn && !st.syncedAt && st.phase === 'syncing') return `<div class="top"><h1 class="total">Henter økter</h1>${me()}</div>`;
  /** @param {string} type @param {string} act @param {string} name @param {string} text @param {string} icon */
  const way = (type, act, name, text, icon) => `<button class="last way t-${type}" data-act="${act}"><span class="grow"><b class="last-n">${name}</b><span class="last-f">${text}</span></span>${fig(I[icon], 80)}</button>`;
  return `<div class="top"><h1 class="total">Kom i gang</h1>${me()}</div>
  ${way('styrke', 'begin:', 'Styrkeøkt', 'Velg øvelser og logg sett for sett', 'overkropp')}
  ${way('lop', `add-on:${S.today}`, 'Legg til økt', 'Løping, ski eller noe annet du har gjort', 'lop')}
  ${linked ? '' : way('annet', st.signedIn ? 'watch' : 'account-view:signup', 'Koble til klokka', st.signedIn ? 'Da kommer øktene av seg selv' : 'Lag en bruker, så kommer øktene av seg selv', 'klokke')}`;
}
export function today() {
  const W = lastWeek(S.log, S.today), last = S.log[S.log.length - 1];
  if (!last) return `<div class="screen" data-key="idag">${begin()}</div>`;
  const [title, sub] = W.count ? [mins(Math.max(1, W.minutes), 60), `${W.count} ${W.count === 1 ? 'økt' : 'økter'} siste 7 dager`] : ['Siste 7 dager', 'Alle økter'];
  return `<div class="screen" data-key="idag">
  <div class="top"><div><h1 class="total">${title}</h1><button class="all" data-act="list:alle" aria-label="Alle økter">${sub}${line(D.right, 14, 3)}</button></div>${me()}</div>
  ${week(W)}
  ${latestCard(last, !W.count)}
</div>`;
}

const CHECK = `<span class="mark">${line(D.check, 22, 3)}</span>`, CHEVRON = `<span class="mark">${line(D.right)}</span>`;
/** En planlagt økt som ikke er gjort. I uka kan den dras til en annen dag. @param {import('../calc.js').Planned} p @param {Set<string>} clash @param {boolean} [drag] */
function planned(p, clash, drag) {
  const t = activeTemplates().find((x) => x.id === p.templateId), name = t?.name ?? p.name, w = /** @type {import('../calc.js').Workout} */ (/** @type {unknown} */ (p)), go = p.date === S.today && p.type === 'styrke' && !S.session;
  return `<div class="block todo t-${p.type}${p.date < S.today ? ' gone' : ''}"${drag ? ` data-plan="${p.id}" data-key="p${p.id}"` : ''}><button class="todo-b" data-act="plan-edit:${p.id}">${fig(workoutIcon(w))}<span class="grow"><b>${esc(name)}</b>${p.detail ? `<span>${esc(p.detail)}</span>` : ''}${p.date >= S.today && clash.has(p.id) ? CLASH : ''}</span></button>${go ? `<button class="play" data-act="begin:${t ? t.id : ''}" aria-label="Start ${esc(name)}">${play}</button>` : ''}</div>`;
}
/** @param {boolean} wk @param {string} act @param {boolean} back @param {boolean} on */
const head = (wk, act, back, on) => `<div class="spread cal-top">${words([['Måned', 'calendar:maned', !wk], ['Uke', 'calendar:uke', wk]])}<div class="gap8"><button class="round" data-act="${act}:-1" aria-label="Forrige ${wk ? 'uke' : 'måned'}"${back ? '' : ' disabled'}>${line(D.left)}</button><button class="round" data-act="${act}:1" aria-label="Neste ${wk ? 'uke' : 'måned'}"${on ? '' : ' disabled'}>${line(D.right)}</button></div></div>`;
const slide = () => (S.monthDir > 0 ? ' in-r' : S.monthDir < 0 ? ' in-l' : '');
export const calendar = () => `<div class="screen cal-s" data-key="kalender">${S.planWeek ? weekView(S.planWeek) : monthView()}</div>`;
function monthView() {
  const { y, m } = parts(S.month + '-01'), first = makeKey(y, m, 1), t = totals(S.log.filter((w) => w.date.startsWith(S.month)));
  const name = MONTHS[m - 1], isNow = S.month === S.today.slice(0, 7);
  const cells = '<span></span>'.repeat((weekday(first) + 6) % 7) + Array.from({ length: daysInMonth(y, m) }, (_, i) => {
    const d = makeKey(y, m, i + 1), ws = S.log.filter((w) => w.date === d), figs = [...new Map(ws.map((w) => [workoutIcon(w), w])).values()];
    return `<button data-act="pick-day:${d}" class="${d === S.day ? 'sel' : ''}${d === S.today ? ' now' : ''}${d > S.today ? ' fut' : ''}" aria-pressed="${d === S.day}" aria-label="${i + 1}. ${name}${ws.map((w) => ', ' + esc(titleOf(w))).join('')}"><span class="num">${i + 1}</span><span class="marks">${figs.slice(0, 3).map((w) => `<i class="t-${w.type}">${pic(workoutIcon(w), figs.length > 2 ? 16 : figs.length > 1 ? 21 : 26)}</i>`).join('')}</span></button>`;
  }).join('');
  const day = S.log.filter((w) => w.date === S.day), ahead = S.day >= S.today, mine = ahead ? S.plan.filter((p) => p.date === S.day) : [], done = planDone(mine, S.log), left = mine.filter((p) => !done.has(p.id)), clash = left.length ? planClashes() : new Set();
  const sums = t.count ? [`${t.count} ${t.count === 1 ? 'økt' : 'økter'}`, mins(t.minutes, 60), t.runKm ? `${num(t.runKm, 1)} km løping` : ''].filter((x) => x).join(', ') : 'Ingen økter';
  return `${head(false, 'month', true, !isNow)}
  <div class="cal-h"><h2>${name[0].toUpperCase() + name.slice(1)} ${y}</h2><div>${sums}</div></div>
  <div class="card cal" data-swipe><div class="seven names"><span>M</span><span>T</span><span>O</span><span>T</span><span>F</span><span>L</span><span>S</span></div><div class="seven cells${slide()}" data-swiped data-key="${S.month}">${cells}</div></div>
  <div class="spread day-head"><h2>${dayDate(S.day, S.today)}</h2><button class="round" data-act="${S.day <= S.today ? 'add' : `plan-add:${S.day}`}" aria-label="${S.day <= S.today ? 'Legg til økt' : 'Planlegg'} denne dagen">${line(D.plus, 22)}</button></div>
  ${day.map((w) => block(w, CHEVRON)).join('')}${left.map((p) => planned(p, clash)).join('')}${day.length || left.length ? '' : empty(ahead && S.day > S.today ? 'Ingenting planlagt' : 'Ingen økter denne dagen')}`;
}
/** Uka: det som er gjort er fylt, det som er planlagt har bare kant. @param {string} mon */
function weekView(mon) {
  const mine = planOfWeek(mon), done = planDone(mine, S.log), clash = planClashes(), end = addDays(mon, 6), copy = mon >= weekStart(S.today) && !mine.length && planOfWeek(addDays(mon, -7)).length;
  const near = parts(mon).y === parts(S.today).y || parts(end).y === parts(S.today).y ? end : S.today, range = mon.slice(0, 7) === end.slice(0, 7) ? `${parts(mon).d}.–${longDate(end, near)}` : `${longDate(mon, mon)}–${longDate(end, near)}`;
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), ws = S.log.filter((w) => w.date === d), left = mine.filter((p) => p.date === d && !done.has(p.id)), past = d < S.today, act = `${past ? 'add-on' : 'plan-add'}:${d}`, label = `${past ? 'Legg til økt' : 'Planlegg'} ${DAYS[weekday(d)].toLowerCase()}`, full = ws.length + left.length;
    const date = `<b>${parts(d).d}</b><span>${d === S.today ? 'i dag' : DAYS[weekday(d)].slice(0, 3).toLowerCase()}</span>`;
    return `<div class="wd${d === S.today ? ' now' : ''}" data-day="${past ? '' : d}">${full ? `<button class="wd-d" data-act="${act}" aria-label="${label}">${date}${line(D.plus, 16, 3)}</button>` : `<div class="wd-d">${date}</div>`}<div class="wd-l">${ws.map((w) => block(w, CHECK)).join('')}${left.map((p) => planned(p, clash, true)).join('')}${full ? '' : `<button class="wd-0" data-act="${act}" aria-label="${label}">${line(D.plus, 18)}</button>`}</div></div>`;
  }).join('');
  return `${head(true, 'plan-week', planMoves(-1), planMoves(1))}
  <div class="cal-h"><h2>${range}</h2>${mine.length ? `<div>${done.size} av ${mine.length} gjort</div>` : ''}</div>
  <div class="wk-v" data-swipe><div class="wk-l${slide()}" data-swiped data-key="${mon}">${days}</div></div>${copy ? '<button class="wide" data-act="plan-copy">Kopier uka før</button>' : ''}`;
}

/** @param {import('../data/program.js').Template} t */
function templateCard(t) {
  const l = lastOf(t.id), n = t.exercises.length, ago = l ? daysBetween(l.date, S.today) : 0;
  return `<div class="tpl"><div class="tpl-top"><button class="grow" data-act="tpl-edit:${t.id}" aria-label="Rediger ${esc(t.name)}"><b class="tpl-name">${esc(t.name)}</b><span class="sub">${l ? (ago ? `Sist ${when(l.date, S.today).toLowerCase()}` : 'Gjort i dag') : `${n} ${n === 1 ? 'øvelse' : 'øvelser'}`}</span></button><button class="play" data-act="begin:${t.id}" aria-label="Start ${esc(t.name)}">${play}</button></div>
  <button class="tpl-x" data-act="tpl-edit:${t.id}" tabindex="-1">${t.exercises.map((id) => { const x = exercise(id), p = planOf(t, id); return `<span>${pic(I[id], 44)}<span class="tpl-l">${esc(shortName(id))}</span><b>${p.sets} × ${p.reps}${x.kind === 'time' ? ' s' : ''}</b></span>`; }).join('')}</button></div>`;
}
export function training() {
  const n = choices().filter(isFavorite).length, T = activeTemplates();
  // Mens en økt er i gang, er linja over menyen veien inn.
  const start = S.session ? '' : `<button class="st${T.length ? '' : ' st-l'}" data-act="begin:"><span class="grow"><b>Start økt</b><span>Velg øvelser underveis</span></span>${T.length ? '' : pic(I.overkropp, 132)}<i>${play}</i></button>`;
  return `<div class="screen" data-key="trening"><div class="spread tr-top"><h1>Trening</h1><button class="pill" data-act="tpl-edit:">Ny fast økt</button></div>
  ${start}${T.map(templateCard).join('')}
  <button class="card go" data-act="lifts"><b class="grow">Øvelser</b><span class="s14">${n ? `${n} ${n === 1 ? 'favoritt' : 'favoritter'}` : 'Ingen favoritter'}</span>${line(D.right, 18)}</button></div>`;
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
  return `<h2 class="h-hist">Løpeform</h2><div class="card runs"><div class="form-top"><div><span>5 km i dag</span><b class="run">${five ? clock(round5(five.time)) : '–'}</b><em>${five ? `± ${round5(five.off)} sek` : 'Trenger en ny tur'}</em></div><div><span>Vanlig tur</span><b>${last ? pace(last.pace) + '<small>/km</small>' : '–'}</b><em>${last ? monthName(last.date) : ''}</em></div></div>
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
  return `<div class="stats3 runs">${stat('Denne uka', num(now.km, 1), 'km', now.count === 1 ? '1 tur' : now.count + ' turer', 'run')}${stat('Tempo', four.pace ? pace(four.pace) : null, '/km', 'snitt 4 uker')}${stat('Puls', four.hr ? String(Math.round(four.hr)) : null, 'BPM', 'snitt 4 uker')}</div>
  <div class="card runs"><div class="spread"><div class="metric">${choice('Km', 'run-metric:km', k === 'km')}${choice('Tempo', 'run-metric:pace', k === 'pace')}${choice('Puls', 'run-metric:hr', k === 'hr')}</div><span class="delta">${head}</span></div>
  ${graph ? `${graph}<div class="spread axis"><span>${shortDate(W[0].from)}</span><span>${mid}</span><span>Denne uka</span></div>` : '<div class="chart-empty">Ingen data i perioden</div>'}
  <div class="periods">${[[13, '3 mnd'], [26, '6 mnd'], [52, '1 år']].map(([n, l]) => choice(String(l), 'run-period:' + n, S.runPeriod === n)).join('')}</div></div>
  ${runningForm()}${zones ? `<h2 class="h-hist">Pulssoner siste 4 uker</h2><div class="card">${zoneBars(zones)}</div>` : ''}
  <div class="spread head"><h2>Siste turer</h2><button class="link" data-act="list:lop">Vis alle</button></div>
  ${S.log.filter((w) => w.type === 'lop').slice(-5).reverse().map((w) => row(w, `${w.km ? pace(w.durationSec / w.km) + ' /km<br>' : ''}${when(w.date, S.today)}`)).join('')}`;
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
  const stat = (l, v, s) => `<div><span>${l}</span><b>${v === null ? '–' : v + '<small>' + unit + '</small>'}</b><em>${s}</em></div>`;
  return `<div class="chips bleed">${ids.map((k) => choice(esc(shortName(k)), 'lift:' + k, k === id, 'chip')).join('')}</div>
  <div class="stats3">${kind ? stat('Beste sett', last ? num(best(last)) : null, 'siste økt') + stat('Totalt', last ? num(sum(last)) : null, 'siste økt') : stat('Sist', last ? num(last.kg) : null, last ? last.sets.map((s) => s.reps).join(', ') + ' reps' : '') + stat('1RM', last ? num(last.rm, 0) : null, 'beregnet') + stat('Volum', last ? num(last.vol, 0) : null, 'siste økt')}</div>
  <div class="card"><div class="spread"><div class="metric">${choice(kind ? 'Beste sett' : 'Beregnet 1RM', 'metric:rm', rm)}${choice(kind ? 'Totalt' : 'Volum', 'metric:vol', !rm)}</div><span class="delta">${delta === null ? '' : (delta > 0 ? '+' : '') + num(delta, 0) + ' ' + unit}</span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, pts.map((q) => `${num(q.v, 0)} ${unit}, ${shortDate(q.date)}`))} role="img" aria-label="${esc(exercise(id).name)} fra ${pts[0].v} til ${pts[pts.length - 1].v} ${unit}">${GRID}<path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)" stroke="var(--s1)" stroke-width="2.5"></circle>${cursor('ac')}</svg>
  <div class="spread axis"><span>${shortDate(pts[0].date)}</span><span>${c.lo === c.hi ? num(c.lo, 0) : num(c.lo, 0) + '–' + num(c.hi, 0)} ${unit}</span><span>${pts.length > 1 ? shortDate(pts[pts.length - 1].date) : ''}</span></div>` : `<div class="chart-empty">${H.length ? 'Ingen økter i perioden' : 'Ingen økter ennå'}</div>`}
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([k, l]) => choice(String(l), 'period:' + k, S.period === k)).join('')}</div></div>
  ${H.length ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${[...H].reverse().slice(0, S.allHistory ? undefined : 5).map((h) => `<div class="spread"><span class="sub2">${longDate(h.date, S.today)}</span><span>${setsText(h.sets, kind)}</span></div>`).join('')}${H.length > 5 && !S.allHistory ? '<button class="txt" data-act="all-history">Vis alle</button>' : ''}</div>` : ''}${S.log.some((w) => w.exercises.length) ? trainedWeek() : ''}`;
}
function health() {
  const R = rows(), G = S.health;
  /** @param {string} l @param {string} c */
  const none = (l, c) => `<div class="card spread health"><b>${l}</b><span class="${c}">–</span></div>`;
  /** Dagene fram til i dag, eller fram til siste måling når den er gammel. @param {string} last @param {string} end */
  const until = (last, end) => (daysBetween(last, end) < 7 ? end : last);

  const sl = latest(R, 'sleep_s', S.today);
  let sleep = none('Søvn', 'sleep');
  if (sl) {
    const r = sl.row, end = until(sl.date, S.today), avg = mean(lastDays(R, 'sleep_s', end, 7));
    const ph = /** @type {[string, number|null, string][]} */ ([['Dyp', r.deep_s, 'deep'], ['Lett', r.light_s, 'light'], ['REM', r.rem_s, 'rem'], ['Våken', r.awake_s, 'awake']]).filter((p) => p[1] !== null);
    const t = (/** @type {number} */ x) => { const m = Math.round(x / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} min` : `${m} min`; };
    sleep = `<button class="card vit" data-act="vital:sleep_s"><div class="spread"><b>${sl.date === S.today ? 'Søvn i natt' : `Søvn natt til ${dayName(sl.date)}`}</b><span class="vit-r dim">${r.sleep_score ? `Score ${r.sleep_score}` : ''}${line(D.right, 16)}</span></div><div class="h-big sleep">${hm(sl.v)}</div>
    ${ph.length ? `<div class="phases">${ph.filter((p) => p[1]).map((p) => `<i class="${p[2]}" style="flex:${p[1]}"></i>`).join('')}</div><div class="phase-l">${ph.map((p) => `<span><span class="${p[2]}">${p[0]}</span>${t(Number(p[1]))}</span>`).join('')}</div>` : ''}
    ${bars(lastDays(R, 'sleep_s', end, 7), 326, 80, 22, 'rec', 'Søvn siste 7 netter')}${letters(end)}${avg ? `<div class="h-foot">Snitt 7 netter: ${t(avg)}</div>` : ''}</button>`;
  }
  /** Hvilepuls og HRV måles om natta. @param {'resting_hr'|'hrv'} key @param {string} name @param {string} unit @param {string} color @param {string} cls @param {number} base */
  const nightly = (key, name, unit, color, cls, base) => { const l = latest(R, key, S.today); if (!l) return ''; const end = until(l.date, S.today); return `<button class="card vit" data-act="vital:${key}"><div class="spread"><b>${name} ${l.date === S.today ? 'i natt' : `natt til ${dayName(l.date)}`}</b><span class="vit-r dim">${line(D.right, 16)}</span></div><div class="h-big ${cls}">${num(l.v, 0)}<small>${unit}</small></div>${bars(lastDays(R, key, end, 7), 326, 80, 22, color, `${name} siste 7 netter`, base)}${letters(end)}</button>`; };
  const rest = nightly('resting_hr', 'Hvilepuls', 'BPM', 'str', 'stress', 0.85) || none('Hvilepuls', 'stress'), hrv = nightly('hrv', 'HRV', 'ms', 'rec', 'sleep', 0.55);
  const sk = latest(R, 'steps', S.today); let steps = '';
  if (sk) { const end = until(sk.date, S.today); steps = `<button class="card vit" data-act="vital:steps"><div class="spread"><b>Skritt ${dayName(sk.date)}</b><span class="vit-r dim">${line(D.right, 16)}</span></div><div class="h-big steps">${num(sk.v)}</div>${bars(lastDays(R, 'steps', end, 7), 326, 80, 22, 'oth', 'Skritt siste 7 dager', 0)}${letters(end)}</button>`; }
  // Vårt eget tall, ikke klokkas. Det er for usikkert til å vises med desimal.
  const vo = soon() ? null : vo2Now(S.today), V = vo2Of().filter((e, i) => i >= 5 && e.date > addDays(S.today, -183)).map((e) => ({ date: e.date, v: e.v })).filter((e, i, l) => i === l.length - 1 || l[i + 1].date !== e.date);
  let vo2 = soon() ? '<div class="card spread health"><b>VO2-maks</b><em class="dim">Kommer snart for Polar</em></div>' : none('VO2-maks', '');
  if (vo) {
    const c = V.length ? chart(V, 80, 14, 66, 5) : null;
    vo2 = `<div class="card"><div class="spread"><b>VO2-maks</b><span class="dim">Beregnet fra løpeturene</span></div><div class="h-big">${num(vo.v, 0)}</div>${c ? `<svg class="bars" width="100%" viewBox="0 0 326 80" role="img" aria-label="VO2-maks fra ${num(V[0].v, 0)} til ${num(vo.v, 0)}"><path d="${c.s}" stroke="var(--fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--fg)" stroke="var(--s1)" stroke-width="2.5"></circle></svg><div class="spread axis"><span>${V.length > 1 ? `${shortDate(V[0].date)}, ${num(V[0].v, 0)}` : ''}</span><span>${shortDate(V[V.length - 1].date)}, ${num(V[V.length - 1].v, 0)}</span></div>` : ''}</div>`;
  }
  const left = G?.expires ? daysBetween(S.today, G.expires) : null;
  const foot = !G ? 'Garmin er ikke koblet til' : G.error === 'key' ? 'Garmin-nøkkelen virker ikke. Lag en ny, og legg den inn i Supabase.' : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}. Lag en ny, og legg den inn i Supabase.` : '';
  const got = G?.syncedAt ? `Hentet fra Garmin ${dateKey(G.syncedAt) === S.today ? '' : shortDate(dateKey(G.syncedAt)) + ' '}kl. ${timeOf(G.syncedAt)}` : '';
  const st8 = getStatus(), fetchBtn = G && st8.signedIn ? `<button class="txt" data-act="fetch-garmin"${st8.garmin === 'busy' ? ' disabled' : ''}>${st8.garmin === 'busy' ? 'Henter …' : 'Hent nå'}</button>` : '', miss = st8.garmin === 'failed' ? 'Fikk ikke hentet. Prøv igjen.' : '';
  const mine = S.server === false ? watchHealth() : null;
  return `${mine ? (mine.warn ? `<div class="empty warn" role="alert">${mine.warn}</div>` : '') : foot && G ? `<div class="empty warn" role="alert">${foot}</div>` : ''}${sleep}${rest}${hrv}${steps}${vo2}
  <div class="foot">${mine ? mine.foot : G ? got + (G.error && G.error !== 'key' ? `${got ? '. ' : ''}Siste henting feilet, prøver igjen` : '') : foot}${!mine && miss ? `<div role="alert">${miss}</div>` : ''}${mine ? '' : fetchBtn}</div>`;
}
/** Én måling over tid, åpnet fra Helse. */
export function vital() {
  const k = S.vital; if (!k) return '';
  const R = rows(), until = lastWhole(k, S.today), last = latest(R, k, S.today), [title, color, cls] = /** @type {Record<string, string[]>} */ ({ steps: ['Skritt', 'oth', 'steps'], sleep_s: ['Søvn', 'rec', 'sleep'], resting_hr: ['Hvilepuls', 'str', 'stress'], hrv: ['HRV', 'rec', 'sleep'] })[k], night = k !== 'steps', about = k === 'hrv' ? 'HRV er variasjonen mellom hjerteslagene. Høyere enn vanlig tyder på at du er uthvilt.' : k === 'resting_hr' ? 'Er den høyere enn vanlig i flere dager, kan du være sliten eller i ferd med å bli syk.' : '';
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
  <div class="spread axis"><span>${year ? monthName(P[0].from) : shortDate(P[0].from)}</span><span>${on.length ? `Mest ${plain(hi)}` : ''}</span><span>${day ? (night ? 'I natt' : 'I dag') : year ? 'Denne måneden' : 'Denne uka'}</span></div>
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([n, l]) => choice(String(l), 'vital-period:' + n, S.vitalPeriod === n)).join('')}</div></div>${about ? `<p class="about">${about}</p>` : ''}</div>`;
}
export function progress() {
  const k = S.dev;
  return `<div class="screen dev" data-key="utvikling">${words([['Styrke', 'dev:styrke', k === 'styrke'], ['Løping', 'dev:lop', k === 'lop'], ['Helse', 'dev:helse', k === 'helse']])}<div class="dev-body ${k === 'styrke' ? '' : 'tight'}" data-key="${k}">${k === 'styrke' ? strength() : k === 'lop' ? running() : health()}</div></div>`;
}
