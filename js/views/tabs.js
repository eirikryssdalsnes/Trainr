// De fire fanene.
import { S, activeTemplates, titleOf, fiveNow, formOf, insightOf, isFavorite, planClashes, planMoves, planOf, planOfWeek, vo2Now, vo2Of } from '../state.js';
import { hasSpeed, totals, history, lastWeek, planDone, runSum, runWeeks, speed, speedText, zoneSum } from '../calc.js';
import { DAYS, MONTHS, addDays, timeOf, dateKey, dayDate, daysBetween, daysInMonth, greeting, longDate, makeKey, parts, shortDate, weekStart, weekday } from '../dates.js';
import { pairOf } from '../superset.js';
import { I } from '../data/icons.js';
import { choices, exercise, shortName } from '../data/program.js';
import { clock, pace } from '../format.js';
import { CLOSED } from '../watch/watch.js';
import { getStatus } from '../sync/sync.js';
import { lastDays, lastWhole, latest, mean, periodsOf, spans, trusted, whySleep } from '../health.js';
import { me } from './account.js';
import { crop, trainedWeek } from './exercise.js';
import { watchHealth } from './watch.js';
import { CLASH, D, bigMins, block, esc, fig, headline, line, mins, minutesOf, num, pic, play, round, setsText, when, words, workoutIcon, zoneBars } from './ui.js';

/** @param {string} id */
const lastOf = (id) => S.log.filter((w) => w.templateId === id).pop();
/** @param {string} text */
const empty = (text) => `<div class="empty">${text}</div>`;
/** @param {string} label @param {string} act @param {boolean} on @param {string} [cls] */
const choice = (label, act, on, cls = '') => `<button class="${cls}${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}">${label}</button>`;

/** Brede søyler side om side, som på Oversikt. Uten verdi står det igjen en strek. Svarer med søylene, strekene og punktene fingeren kan lese av.
 * @param {(number|null)[]} v @param {number} W @param {number} top der den høyeste søylen slutter @param {number} base der de står */
function columns(v, W, top, base) {
  const step = W / v.length, gap = Math.max(1.4, Math.min(6, step * 0.16)), w = step - gap, hi = Math.max(...v.map((x) => x ?? 0));
  const one = (/** @type {number} */ i, /** @type {number} */ h) => { const r = Math.min(w * 0.3, h / 2, 9), n = (/** @type {number} */ x) => x.toFixed(1); return `M${n(i * step + gap / 2 + r)} ${n(base - h)}h${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2 * r - w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2 * r - h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}z`; };
  const tall = (/** @type {number} */ x) => Math.max(5, x / (hi || 1) * (base - top));
  return { bars: v.map((x, i) => (x ? one(i, tall(x)) : '')), stubs: v.map((x, i) => (x ? '' : one(i, 3))).join(''), all: v.map((x, i) => one(i, x ? tall(x) : 3)), xy: v.map((x, i) => [step * (i + 0.5), base - (x ? tall(x) : 3)]) };
}
/** En myk linje gjennom punktene, som aldri går over eller under dem. @param {number[][]} xy */
const smooth = (xy) => xy.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = xy[i - 1], m = ((a + x) / 2).toFixed(1); return `C${m} ${b.toFixed(1)} ${m} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
/** @param {number} s */
const hm = (s) => bigMins(Math.round(s / 60));
/** @type {import('../health.js').Day[]} */ const NONE = [];
const rows = () => trusted(S.health?.rows ?? NONE);
/** 'i dag', 'i går', ukedag eller dato. @param {string} d */
const dayName = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : longDate(d, S.today); };
/** Siste økt: det viktigste om den, musklene når det er styrke, og setningen når den har noe å si. @param {import('../calc.js').Workout} w @param {boolean} old når den er eldre enn grafen over @param {boolean} timed når søylen over viser minuttene */
function latestCard(w, old, timed) {
  const [big, unit] = headline(w), min = minutesOf(w), st = w.type === 'styrke', said = insightOf(w), body = st ? crop(w) : '';
  const facts = [unit === 'min' ? '' : `${big} ${unit}`, w.type === 'lop' && w.km ? `${pace(w.durationSec / w.km)} /km` : hasSpeed(w) ? `${speedText(speed(w))} km/t` : '', mins(min), !st && w.avgHr ? `puls ${w.avgHr}` : ''];
  // Fire tall får ikke plass på én linje. Da går minuttene ut, hvis de står i søylen.
  if (timed && facts.every((x) => x)) facts[2] = '';
  return `<button class="last t-${w.type}" data-act="open:${w.id}"><span class="grow"><span class="last-d">${old ? `Siste økt, ${longDate(w.date, S.today)}` : when(w.date, S.today)}</span><b class="last-n">${esc(titleOf(w))}</b><span class="last-f">${facts.filter((x) => x).map((x) => x.replace(/ /g, '&nbsp;')).join(', ')}</span>${said ? `<span class="last-s">${esc(said).replace(/(\d\.) (?=[a-z])/g, '$1&nbsp;')}</span>` : ''}</span>${body || fig(workoutIcon(w), 72)}</button>`;
}
/** Minuttene den høyeste søylen står for. @param {ReturnType<typeof lastWeek>} W */
const topOf = (W) => Math.max(60, Math.min(150, Math.max(...W.days.map((d) => d.minutes))));
/** Høyden på søylen til en økt, fra 0 til 1. @param {ReturnType<typeof lastWeek>} W @param {import('../calc.js').Workout} w @param {number} minutes alle øktene den dagen */
const tallOf = (W, w, minutes) => minutesOf(w) / Math.max(topOf(W), minutes);
/** Lavere søyler har ikke plass til minuttene. */
const ROOM = 0.36;
/** De siste sju dagene. Hver økt er en søyle, og lengden er tiden. Alt over to og en halv time er like høyt, så én lang tur ikke gjør resten små. @param {ReturnType<typeof lastWeek>} W */
function week(W) {
  return `<div class="w7${W.count ? '' : ' idle'}">${W.days.map(({ date, list, minutes }) => {
    const now = date === S.today, bars = list.slice(-4).map((w) => { const m = minutesOf(w), h = tallOf(W, w, minutes); return `<button class="w7-b t-${w.type}" style="--h:${h.toFixed(3)}" data-act="open:${w.id}" aria-label="${DAYS[weekday(date)]}: ${esc(titleOf(w))}, ${mins(m)}">${pic(workoutIcon(w), 34)}${h >= ROOM ? `<b>${m}</b>` : ''}</button>`; }).join('');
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
  const [title, sub] = W.count ? [bigMins(Math.max(1, W.minutes)), `${W.count} ${W.count === 1 ? 'økt' : 'økter'} siste 7 dager`] : ['Siste 7 dager', 'Alle økter'];
  const day = W.days.find((d) => d.date === last.date);
  return `<div class="screen" data-key="idag">
  <div class="top"><div class="grow"><h1 class="hi">${esc(greeting(Date.now(), S.profile?.firstName))}</h1><div class="total">${title}</div><button class="all" data-act="list:alle" aria-label="Alle økter">${sub}${line(D.right, 14, 3)}</button></div>${me()}</div>
  ${week(W)}
  ${latestCard(last, !W.count, !!day && tallOf(W, last, day.minutes) >= ROOM)}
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
  <button class="tpl-x" data-act="tpl-edit:${t.id}" tabindex="-1">${t.exercises.map((id, i) => { const x = exercise(id), p = planOf(t, id), two = t.exercises[i + 1] !== undefined && pairOf(t.pairs, id)?.includes(t.exercises[i + 1]) && i % 4 < 3; return `<span class="${two ? 'ss-l' : i % 4 && pairOf(t.pairs, id)?.includes(t.exercises[i - 1]) ? 'ss-r' : ''}">${pic(I[id], 44)}<span class="tpl-l">${esc(shortName(id))}</span><b>${p.sets} × ${p.reps}${x.kind === 'time' ? ' s' : ''}</b></span>`; }).join('')}</button></div>`;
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
/** Søylene fingeren kan lese av. Den som leses, lyser opp, og de andre dempes. Rekkefølgen er den samme som i points. @param {{d:string, v:number|null, now?:boolean}[]} l @param {string} color @param {string} low fargen på en tom søyle */
const poles = (l, color, low) => `<g style="color:var(--${color})">${l.map((p) => `<path class="pole${p.v ? '' : ' nil'}" d="${p.d}" fill="${p.v ? 'currentColor' : low}"${p.v && p.now === false ? ' fill-opacity="0.45"' : ''}></path>`).join('')}</g>`;
const GRID = '<path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path>';
/** @param {{from:string, to:string}} w */
const weekName = (w) => (w.from.slice(0, 7) === w.to.slice(0, 7) ? `${parts(w.from).d}.–${shortDate(w.to)}` : `${shortDate(w.from)}–${shortDate(w.to)}`);
/** 'november 2026' @param {string} d */
const monthName = (d) => `${MONTHS[parts(d).m - 1]} ${parts(d).y}`;
/** Løpeform: 5 km ut fra siste harde tur, og tempoet på en vanlig tur måned for måned. Feltet rundt linja er usikkerheten. */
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
  return `<h2 class="h-hist">Løpeform</h2><div class="card runs"><div class="form-top"><div><span>5 km</span><b class="run">${five ? clock(round5(five.time)) : '–'}</b><em>${five ? `Fra ${shortDate(five.date)}, ± ${round5(five.off)} sek` : 'Krever en hard tur'}</em></div><div><span>Vanlig tur</span><b>${last ? pace(last.pace) + '<small>/km</small>' : '–'}</b><em>${last ? monthName(last.date) : ''}</em></div></div>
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
  const W = runWeeks(S.log, S.today, S.runPeriod), now = runSum(S.log.filter((w) => w.date > addDays(S.today, -7) && w.date <= S.today)), all = runSum(S.log.filter((w) => w.date >= W[0].from));
  const zones = zoneSum(S.log.filter((w) => w.date > addDays(S.today, -28) && w.date <= S.today));
  const hi = Math.max(...W.map((w) => w.km)), c = columns(W.map((w) => w.km), 326, 14, 142);
  return `<div class="run-top"><b class="total run"><i class="tm">${num(now.km, 1)}<small>km</small></i></b><span>${now.count ? `${now.count} ${now.count === 1 ? 'tur' : 'turer'}` : 'Ingen turer'} siste 7 dager</span></div>
  <div class="card runs"><div class="spread"><b>Km per uke</b><span class="delta">Snitt ${num(all.km / W.length, 1)} km</span></div>
  <svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, W.map((x) => `${num(x.km, 1)} km, ${weekName(x)}`))} role="img" aria-label="Løpte km per uke, mest ${num(hi, 1)}">${poles(W.map((w, i) => ({ d: c.all[i], v: w.km })), 'run', 'var(--s3)')}</svg>
  <div class="spread axis"><span>${shortDate(W[0].from)}</span><span>${hi ? `Mest ${num(hi, 1)} km` : ''}</span><span>Denne uka</span></div>
  <div class="periods">${[[13, '3 mnd'], [26, '6 mnd'], [52, '1 år']].map(([n, l]) => choice(String(l), 'run-period:' + n, S.runPeriod === n)).join('')}</div></div>
  ${runningForm()}${zones ? `<h2 class="h-hist">Pulssoner siste 4 uker</h2><div class="card">${zoneBars(zones)}</div>` : ''}
  <div class="spread head"><h2>Siste turer</h2><button class="link" data-act="list:lop">Vis alle</button></div>
  ${S.log.filter((w) => w.type === 'lop').slice(-5).reverse().map((w) => block(w, `<span class="b-when">${w.km ? pace(w.durationSec / w.km) + ' /km<br>' : ''}${when(w.date, S.today)}</span>`)).join('')}`;
}
function strength() {
  // Det som ble trent sist, kommer først.
  const planned = activeTemplates().flatMap((t) => t.exercises), ids = [...new Set([...[...S.log].reverse().flatMap((w) => w.exercises.map((e) => e.id)), ...planned])];
  if (!ids.length) return empty('Ingen styrkeøkter ennå');
  const id = S.lift && ids.includes(S.lift) ? S.lift : ids[0], H = history(S.log, id), last = H[H.length - 1], rm = S.metric === 'rm', kind = exercise(id).kind, unit = kind === 'time' ? 'sek' : kind ? 'reps' : 'kg';
  // Kroppsvekt og tid har ikke 1RM og volum. Da vises beste sett og sum i stedet.
  const best = (/** @type {typeof H[number]} */ h) => (kind ? Math.max(...h.sets.map((s) => s.reps)) : h.rm), sum = (/** @type {typeof H[number]} */ h) => (kind ? h.sets.reduce((a, s) => a + s.reps, 0) : h.vol);
  const pts = H.filter((h) => h.date > addDays(S.today, -S.period) && (!rm || kind || h.rm)).map((h) => ({ date: h.date, v: Math.round(rm ? best(h) : sum(h)) })), c = pts.length ? chart(pts) : null;
  const delta = pts.length > 1 ? pts[pts.length - 1].v - pts[0].v : null;
  /** @param {string} l @param {string|null} v @param {string} s */
  const stat = (l, v, s) => `<div><span>${l}</span><b>${v === null ? '–' : v + '<small>' + unit + '</small>'}</b><em>${s}</em></div>`;
  return `<div class="chips bleed">${ids.map((k) => choice(esc(shortName(k)), 'lift:' + k, k === id, 'chip')).join('')}</div>
  <div class="stats3">${kind ? stat('Beste sett', last ? num(best(last)) : null, 'siste økt') + stat('Totalt', last ? num(sum(last)) : null, 'siste økt') : stat('Sist', last ? num(last.kg) : null, last ? last.sets.map((s) => s.reps).join(', ') + ' reps' : '') + stat('1RM', last?.rm ? num(last.rm, 0) : null, last && !last.rm ? 'over 10 reps' : 'beregnet') + stat('Volum', last ? num(last.vol, 0) : null, 'siste økt')}</div>
  <div class="card"><div class="spread"><div class="metric">${choice(kind ? 'Beste sett' : 'Beregnet 1RM', 'metric:rm', rm)}${choice(kind ? 'Totalt' : 'Volum', 'metric:vol', !rm)}</div><span class="delta">${delta === null ? '' : (delta > 0 ? '+' : '') + num(delta, 0) + ' ' + unit}</span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, pts.map((q) => `${num(q.v, 0)} ${unit}, ${shortDate(q.date)}`))} role="img" aria-label="${esc(exercise(id).name)} fra ${pts[0].v} til ${pts[pts.length - 1].v} ${unit}">${GRID}<path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)" stroke="var(--s1)" stroke-width="2.5"></circle>${cursor('ac')}</svg>
  <div class="spread axis"><span>${shortDate(pts[0].date)}</span><span>${c.lo === c.hi ? num(c.lo, 0) : num(c.lo, 0) + '–' + num(c.hi, 0)} ${unit}</span><span>${pts.length > 1 ? shortDate(pts[pts.length - 1].date) : ''}</span></div>` : `<div class="chart-empty">${!H.length ? 'Ingen økter ennå' : rm && !kind && H.some((h) => h.date > addDays(S.today, -S.period)) ? 'Ingen sett med 10 reps eller færre' : 'Ingen økter i perioden'}</div>`}
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([k, l]) => choice(String(l), 'period:' + k, S.period === k)).join('')}</div></div>
  ${H.length ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${[...H].reverse().slice(0, S.allHistory ? undefined : 5).map((h) => `<div class="spread"><span class="sub2">${longDate(h.date, S.today)}</span><span>${setsText(h.sets, kind)}</span></div>`).join('')}${H.length > 5 && !S.allHistory ? '<button class="txt" data-act="all-history">Vis alle</button>' : ''}</div>` : ''}${S.log.some((w) => w.exercises.length) ? trainedWeek() : ''}`;
}
/** Fasene i én natt: en søyle delt etter tid, og tallene under. @param {import('../health.js').Day} r */
function phases(r) {
  const p = /** @type {[string, number|null, string][]} */ ([['Dyp', r.deep_s, 'deep'], ['Lett', r.light_s, 'light'], ['REM', r.rem_s, 'rem'], ['Våken', r.awake_s, 'awake']]).filter((x) => x[1] !== null);
  return p.some((x) => x[1]) ? `<span class="phases" aria-hidden="true">${p.filter((x) => x[1]).map((x) => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join('')}</span><span class="phase-l">${p.map((x) => `<span>${x[0]}<b>${long(Number(x[1]))}</b></span>`).join('')}</span>` : '';
}
/** Hvorfor scoren ble som den ble. @param {import('../health.js').Day} r */
const why = (r) => { const t = whySleep(r); return t && `<span class="why">${t}</span>`; };
/** '7 t 12 min' @param {number} s */
const long = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} min` : `${m} min`; };
/** 'i natt' eller 'natt til lørdag' @param {string} d */
const night = (d) => (d === S.today ? 'i natt' : `natt til ${dayName(d)}`);
/** Kurven i en flis. Med færre enn tre målinger er det ingen kurve å vise. @param {(number|null)[]} v @param {number} W @param {number} least minste spenn */
function spark(v, W, least) {
  const P = v.flatMap((x, i) => (x === null ? [] : [[i, x]])); if (P.length < 3) return '';
  const n = P.map((p) => p[1]), pad = Math.max(0, least - (Math.max(...n) - Math.min(...n))) / 2, lo = Math.min(...n) - pad, hi = Math.max(...n) + pad;
  const xy = P.map(([i, x]) => [3 + i / (v.length - 1) * (W - 9), 46 - (x - lo) / (hi - lo || 1) * 40]), e = xy[xy.length - 1];
  return `<svg class="tile-g" viewBox="0 0 ${W} 52" fill="none" aria-hidden="true"><path d="${smooth(xy)}" stroke="var(--ac)" stroke-width="2.8" stroke-linecap="round"></path><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--ac)"></circle></svg>`;
}
function health() {
  const R = rows(), G = S.health;
  /** Siste sju dager fram til i dag, eller fram til siste måling når den er gammel. @param {import('../health.js').Key} key @param {string} last */
  const week7 = (key, last) => lastDays(R, key, daysBetween(last, S.today) < 7 ? S.today : last, 7);
  // Siste natt får plassen øverst så lenge den er fersk.
  const sl = latest(R, 'sleep_s', S.today); let sleep = '<div class="card go"><b class="grow">Søvn</b><span>–</span></div>';
  if (sl) sleep = daysBetween(sl.date, S.today) <= 2 ? `<button class="hs" data-act="vital:sleep_s"><span class="spread"><b>Søvn ${night(sl.date)}</b><span>${sl.row.sleep_score ? `Score ${sl.row.sleep_score}` : ''}${line(D.right, 18)}</span></span><span class="hs-n">${hm(sl.v)}</span>${phases(sl.row)}</button>`
    : `<button class="card go" data-act="vital:sleep_s"><span class="grow"><b>Søvn</b><span class="s14">Sist målt ${dayName(sl.date)}</span></span><span class="nw">${long(sl.v)}</span>${line(D.right, 18)}</button>`;
  /** @type {((W:number) => string)[]} */ const tiles = [];
  /** @param {string|null} act @param {string} name @param {string} v @param {string} sub @param {(W:number) => string} [g] */
  const tile = (act, name, v, sub, g = () => '') => tiles.push((W) => { const top = `<span class="tile-t"><b>${name}</b>${act ? line(D.right, 16) : ''}</span><span class="tile-n">${v}</span><span class="tile-s">${sub}</span>${g(W)}`; return act ? `<button class="tile" data-act="${act}">${top}</button>` : `<div class="tile">${top}</div>`; });
  /** Hvilepuls og HRV måles om natta. Snittet vises når det er nok netter å regne på. @param {'resting_hr'|'hrv'} key @param {string} name @param {string} unit @param {number} least */
  const nightly = (key, name, unit, least) => {
    const l = latest(R, key, S.today); if (!l) return key === 'resting_hr' && tile(null, name, '–', '');
    const all = lastDays(R, key, l.date, 28), avg = mean(all), text = night(l.date);
    tile(`vital:${key}`, name, `${num(l.v, 0)}<small>${unit}</small>`, l.date === S.today && avg !== null && all.filter((x) => x !== null).length > 4 ? `Snitt ${num(avg, 0)}` : text[0].toUpperCase() + text.slice(1), (W) => spark(week7(key, l.date), W, least));
  };
  nightly('resting_hr', 'Hvilepuls', 'BPM', 8); nightly('hrv', 'HRV', 'ms', 20);
  const sk = latest(R, 'steps', S.today);
  if (sk) {
    const avg = mean(lastDays(R, 'steps', sk.date < S.today ? sk.date : lastWhole('steps', S.today), 7));
    tile('vital:steps', `Skritt ${dayName(sk.date)}`, num(sk.v), avg === null ? '' : `Snitt ${num(avg, 0)}`, (W) => { const v = week7('steps', sk.date), c = columns(v, W, 0, 52); let last = 6; while (last && !v[last]) last--; return `<svg class="tile-g" viewBox="0 0 ${W} 52" aria-hidden="true"><path d="${c.stubs}" fill="var(--s3)"></path><path d="${c.bars.filter((_, i) => i !== last).join('')}" fill="var(--ac)" fill-opacity="0.42"></path><path d="${c.bars[last]}" fill="var(--ac)"></path></svg>`; });
  }
  // Vårt eget tall, ikke klokkas. Det er for usikkert til å vises med desimal.
  const vo = soon() ? null : vo2Now(S.today), V = vo2Of().filter((e, i) => i >= 5 && e.date > addDays(S.today, -183)).map((e) => ({ date: e.date, v: e.v })).filter((e, i, l) => i === l.length - 1 || l[i + 1].date !== e.date);
  tile(null, 'VO2-maks', vo ? num(vo.v, 0) : '–', soon() ? 'Kommer snart for Polar' : vo ? 'Beregnet' : 'Beregnes av løpeturer', (W) => {
    if (!vo || V.length < 2) return '';
    const c = chart(V, 52, 6, 44, 5), k = (W - 10) / 310, xy = c.xy.map(([x, y]) => [3 + (x - 8) * k, y]), e = xy[xy.length - 1];
    return `<svg class="tile-g" viewBox="0 0 ${W} 52" fill="none" role="img" aria-label="Fra ${num(V[0].v, 0)} ${shortDate(V[0].date)} til ${num(vo.v, 0)}"><path d="M${xy.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}" stroke="var(--ac)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--ac)"></circle></svg>`;
  });
  const left = G?.expires ? daysBetween(S.today, G.expires) : null;
  const foot = !G ? 'Garmin er ikke koblet til' : G.error === 'key' ? 'Garmin-nøkkelen virker ikke. Lag en ny, og legg den inn i Supabase.' : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}. Lag en ny, og legg den inn i Supabase.` : '';
  const got = G?.syncedAt ? `Hentet fra Garmin ${dateKey(G.syncedAt) === S.today ? '' : shortDate(dateKey(G.syncedAt)) + ' '}kl. ${timeOf(G.syncedAt)}` : '';
  const st8 = getStatus(), fetchBtn = G && st8.signedIn ? `<button class="txt" data-act="fetch-garmin"${st8.garmin === 'busy' ? ' disabled' : ''}>${st8.garmin === 'busy' ? 'Henter …' : 'Hent nå'}</button>` : '', miss = st8.garmin === 'failed' ? 'Fikk ikke hentet. Prøv igjen.' : '';
  const mine = S.server === false ? watchHealth() : null;
  return `${mine ? (mine.warn ? `<div class="empty warn" role="alert">${mine.warn}</div>` : '') : foot && G ? `<div class="empty warn" role="alert">${foot}</div>` : ''}${sleep}<div class="tiles">${tiles.map((t, i) => t(tiles.length % 2 && i === tiles.length - 1 ? 318 : 146)).join('')}</div>
  <div class="foot">${mine ? mine.foot : G ? got + (G.error && G.error !== 'key' ? `${got ? '. ' : ''}Siste henting feilet, prøver igjen` : '') : foot}${!mine && miss ? `<div role="alert">${miss}</div>` : ''}${mine ? '' : fetchBtn}</div>`;
}
/** Én måling over tid, åpnet fra Helse. */
export function vital() {
  const k = S.vital; if (!k) return '';
  const R = rows(), until = lastWhole(k, S.today), last = latest(R, k, S.today), sleep = k === 'sleep_s', steps = k === 'steps', [title, unit] = { steps: ['Skritt', ''], sleep_s: ['Søvn', ''], resting_hr: ['Hvilepuls', 'BPM'], hrv: ['HRV', 'ms'] }[k];
  const about = k === 'hrv' ? 'HRV er variasjonen mellom hjerteslagene. Høyere enn vanlig tyder på at du er uthvilt.' : k === 'resting_hr' ? 'Er den høyere enn vanlig i flere dager, kan du være sliten eller i ferd med å bli syk.' : '';
  const plain = (/** @type {number} */ v) => (sleep ? long(v) : num(v, 0));
  const P = spans(R, k, S.today, S.vitalPeriod), day = S.vitalPeriod <= 30, year = S.vitalPeriod === 365, V = P.map((p) => p.v), nums = V.flatMap((v) => v ?? []), hi = Math.max(...nums), lo = Math.min(...nums);
  const name = (/** @type {{from:string, to:string}} */ p) => (day ? shortDate(p.from) : year ? monthName(p.from) : weekName(p));
  // Snittet regnes av dagene, ikke av ukene eller månedene.
  const avg = (/** @type {number} */ n, /** @type {string} */ l) => { const d = lastDays(R, k, until, n), v = mean(d), c = d.filter((x) => x !== null).length; return `<div><span>Snitt ${l}</span><b>${v === null ? '–' : hm(v)}</b>${v !== null && c < n * 0.7 ? `<em>${c} ${c === 1 ? 'natt' : 'netter'} målt</em>` : ''}</div>`; };
  let graph = '', list = '';
  const about1 = (/** @type {import('../health.js').Day|undefined} */ r) => { const t = r && phases(r) + why(r); return `<div class="night-o" data-key="o-${r?.date}">${t || '<span class="sub2">Fasene er ikke målt</span>'}</div>`; };
  if (sleep) {
    // Nettene som liggende søyler, som rundene på en løpetur. Netter uten måling er ikke med.
    list = nums.length ? `<div>${P.map((p) => (p.v === null ? '' : `<${day ? `button class="lap nights tap" data-act="night:${p.from}" aria-expanded="${S.night === p.from}"` : 'div class="lap nights"'}><span class="dim">${day ? `${DAYS[weekday(p.from)].slice(0, 3).toLowerCase()} ${parts(p.from).d}.` : year ? MONTHS[parts(p.from).m - 1].slice(0, 3) : shortDate(p.from)}</span><div><div class="lap-b" style="width:${Math.round(Math.max(0.34, p.v / hi) * 100)}%"><b>${long(p.v)}</b></div></div><span class="sub2">${(day && R.find((r) => r.date === p.from)?.sleep_score) || ''}</span></${day ? 'button' : 'div'}>${day && S.night === p.from ? about1(R.find((r) => r.date === p.from)) : ''}`)).reverse().join('')}</div>` : '<div class="empty">Ingen netter målt i perioden</div>';
  } else if (!nums.length) graph = '<div class="chart-empty">Ingen data i perioden</div>';
  else {
    const pad = Math.max(0, (k === 'hrv' ? 24 : 10) - (hi - lo)) / 2, c = columns(V, 294, 12, 112), at = (/** @type {number} */ v) => 100 - (v - lo + pad) / (hi - lo + 2 * pad || 1) * 82;
    const on = P.flatMap((p, i) => (p.v === null ? [] : [{ x: steps ? 16 + c.xy[i][0] : 5 + i / (P.length - 1) * 316, y: steps ? c.xy[i][1] : at(p.v), i, t: `${plain(p.v)}, ${name(p)}` }])), xy = on.map((p) => [p.x, p.y]), e = xy[xy.length - 1];
    // Mangler det målinger over tid, brytes linja, så den ikke viser noe som ikke er målt. Flaten under er bare med når både første og siste dag er målt.
    /** @type {number[][][]} */ const runs = []; on.forEach((p, j) => { if (j && p.i - on[j - 1].i <= 3) runs[runs.length - 1].push([p.x, p.y]); else runs.push([[p.x, p.y]]); });
    const full = runs.length === 1 && !on[0].i && on[on.length - 1].i === P.length - 1, a = [[-4, xy[0][1]], ...xy, [330, e[1]]];
    const body = steps ? `<g transform="translate(16 0)"><path class="hero-a" d="${P.map((p, i) => (p.v === null ? c.all[i] : '')).join('')}"></path>${poles(on.map((p) => ({ d: c.all[p.i], v: V[p.i], now: p.i === P.length - 1 })), 'on', 'color-mix(in srgb, var(--c) 18%, transparent)')}</g>` : `${full ? `<path class="hero-a" d="${smooth(a)}V180H-4Z"></path>` : ''}${runs.map((l) => (l.length > 1 ? `<path d="${smooth(l)}" fill="none" stroke="var(--on)" stroke-width="2.5" stroke-linecap="round"></path>` : `<circle cx="${l[0][0].toFixed(1)}" cy="${l[0][1].toFixed(1)}" r="3" fill="var(--on)"></circle>`)).join('')}<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--on)"></circle>`;
    graph = `<svg class="chart" width="100%" viewBox="0 0 326 150" data-low="118" ${points(xy, on.map((p) => p.t))} role="img" aria-label="${title}, fra ${plain(lo)} til ${plain(hi)}">${body}${steps ? '' : cursor('on')}</svg><div class="spread vt-x"><span>${year ? monthName(P[0].from) : shortDate(P[0].from)}</span><span>${lo === hi ? plain(lo) : steps ? `Mest ${plain(hi)}` : `${plain(lo)}–${plain(hi)}`}</span><span>${day ? (steps ? 'I dag' : 'I natt') : year ? 'Denne måneden' : 'Denne uka'}</span></div>`;
  }
  const whole = mean(lastDays(R, k, until, daysBetween(P[0].from, until) + 1));
  return `<div class="full detail hd page vt" data-key="vital-${k}" data-back="close-vital">
  <div class="hero"><div class="bar84">${round('close-vital', 'Tilbake', D.left)}<span></span><span></span></div>
  <div class="spread vt-t"><b>${title}${last ? ` ${steps ? dayName(last.date) : night(last.date)}` : ''}</b><span class="delta">${sleep ? (last?.row.sleep_score ? `Score ${last.row.sleep_score}` : '') : whole === null || nums.length < 2 ? '' : `Snitt ${plain(whole)}`}</span></div>
  <div class="hero-n"><div><b>${last ? (sleep ? hm(last.v) : `${num(last.v, 0)}<small>${unit}</small>`) : '–'}</b></div></div>${sleep ? (last ? `<div class="vt-p">${phases(last.row)}${why(last.row)}</div>` : '') : graph}</div>
  <div class="periods">${periodsOf(k).map(([n, l]) => choice(l, 'vital-period:' + n, S.vitalPeriod === n)).join('')}</div>
${sleep ? `<div class="d-stats">${avg(7, '7 netter')}${avg(28, '4 uker')}</div>` : ''}
  ${list}${about ? `<p class="about">${about}</p>` : ''}</div>`;
}
export function progress() {
  const k = S.dev;
  return `<div class="screen dev" data-key="utvikling">${words([['Styrke', 'dev:styrke', k === 'styrke'], ['Løping', 'dev:lop', k === 'lop'], ['Helse', 'dev:helse', k === 'helse']])}<div class="dev-body ${k === 'styrke' ? '' : 'tight'}${S.devDir > 0 ? ' in-r' : S.devDir < 0 ? ' in-l' : ''}" data-key="${k}" data-steps="${k === 'styrke' ? 1 : k === 'lop' ? 3 : 2}">${k === 'styrke' ? strength() : k === 'lop' ? running() : health()}</div></div>`;
}
