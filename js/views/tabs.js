// De fire fanene.
import { S, activeTemplates, titleOf, fiveNow, formOf, insightOf, isFavorite, planClashes, planMoves, lastMonth, planOf, planOfWeek, vo2Now, vo2Of } from '../state.js';
import { hasSpeed, totals, lastWeek, planDone, runSum, runWeeks, speed, speedText, zoneSum } from '../calc.js';
import { DAYS, MONTHS, addDays, timeOf, dateKey, dayDate, daysBetween, daysInMonth, greeting, longDate, makeKey, nearDate, parts, shortDate, weekStart, weekday } from '../dates.js';
import { pairOf } from '../superset.js';
import { I } from '../data/icons.js';
import { choices, exercise, shortName } from '../data/program.js';
import { clock, pace } from '../format.js';
import { CLOSED } from '../watch/watch.js';
import { getStatus } from '../sync/sync.js';
import { PERIODS, lastDays, lastWhole, latest, mean, spans, trusted, whySleep } from '../health.js';
import { me } from './account.js';
import { crop } from './exercise.js';
import { GRID, above, chart, columns, cursor, poles, points, smooth, spark } from './graph.js';
import { strength } from './strength.js';
import { sickCard, sickPage } from './illness.js';
import { watchHealth } from './watch.js';
import { CLASH, D, bigMins, block, colorOf, esc, fig, headline, line, mins, minutesOf, num, pic, play, round, setsText, soft, when, words, workoutIcon, zoneBars } from './ui.js';

/** @param {string} id */
const lastOf = (id) => S.log.filter((w) => w.templateId === id).pop();
/** @param {string} text */
const empty = (text) => `<div class="empty">${text}</div>`;
/** @param {string} label @param {string} act @param {boolean} on @param {string} [cls] */
const choice = (label, act, on, cls = '') => `<button class="${cls}${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}">${label}</button>`;

/** @param {number} s */
const hm = (s) => bigMins(Math.round(s / 60));
/** @type {import('../health.js').Day[]} */ const NONE = [];
const rows = () => trusted(S.health?.rows ?? NONE);
/** 'i dag', 'i går', ukedag eller dato. @param {string} d */
const dayName = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : nearDate(d, S.today); };
/** Siste økt: det viktigste om den, musklene når det er styrke, og setningen når den har noe å si. @param {import('../calc.js').Workout} w @param {boolean} old når den er eldre enn grafen over @param {boolean} timed når søylen over viser minuttene */
function latestCard(w, old, timed) {
  const [big, unit] = headline(w), min = minutesOf(w), st = w.type === 'styrke', said = insightOf(w), body = st ? crop(w) : '';
  const facts = [unit === 'min' ? '' : `${big} ${unit}`, w.type === 'lop' && w.km ? `${pace(w.durationSec / w.km)} /km` : hasSpeed(w) ? `${speedText(speed(w))} km/t` : '', mins(min), !st && w.avgHr ? `puls ${w.avgHr}` : ''];
  // Fire tall får ikke plass på én linje. Da går minuttene ut, hvis de står i søylen.
  if (timed && facts.every((x) => x)) facts[2] = '';
  return `<button class="last t-${colorOf(w)}" data-act="open:${w.id}"><span class="grow"><span class="last-d">${old ? `Siste økt, ${nearDate(w.date, S.today)}` : when(w.date, S.today)}</span><b class="last-n">${esc(titleOf(w))}</b><span class="last-f">${facts.filter((x) => x).map((x) => x.replace(/ /g, '&nbsp;')).join(', ')}</span>${said ? `<span class="last-s">${esc(said).replace(/(\d\.) (?=[a-z])/g, '$1&nbsp;')}</span>` : ''}</span>${body || fig(workoutIcon(w), 72)}</button>`;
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
    const now = date === S.today, bars = list.slice(-4).map((w) => { const m = minutesOf(w), h = tallOf(W, w, minutes); return `<button class="w7-b t-${colorOf(w)}" style="--h:${h.toFixed(3)}" data-act="open:${w.id}" aria-label="${DAYS[weekday(date)]}: ${esc(titleOf(w))}, ${mins(m)}">${pic(workoutIcon(w), 34)}${h >= ROOM ? `<b>${m}</b>` : ''}</button>`; }).join('');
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
  return `<div class="block todo t-${colorOf(w)}${p.date < S.today ? ' gone' : ''}"${drag ? ` data-plan="${p.id}" data-key="p${p.id}"` : ''}><button class="todo-b" data-act="plan-edit:${p.id}">${fig(workoutIcon(w))}<span class="grow"><b>${esc(name)}</b>${p.detail ? `<span>${esc(p.detail)}</span>` : ''}${p.date >= S.today && clash.has(p.id) ? CLASH : ''}</span></button>${go ? `<button class="play" data-act="begin:${t ? t.id : ''}" aria-label="Start ${esc(name)}">${play}</button>` : ''}</div>`;
}
/** @param {boolean} wk @param {string} act @param {boolean} back @param {boolean} on */
const head = (wk, act, back, on) => `<div class="spread cal-top">${words([['Måned', 'calendar:maned', !wk], ['Uke', 'calendar:uke', wk]])}<div class="gap8"><button class="round" data-act="${act}:-1" aria-label="Forrige ${wk ? 'uke' : 'måned'}"${back ? '' : ' disabled'}>${line(D.left)}</button><button class="round" data-act="${act}:1" aria-label="Neste ${wk ? 'uke' : 'måned'}"${on ? '' : ' disabled'}>${line(D.right)}</button></div></div>`;
const slide = () => (S.monthDir > 0 ? ' in-r' : S.monthDir < 0 ? ' in-l' : '');
export const calendar = () => `<div class="screen cal-s" data-key="kalender">${S.planWeek ? weekView(S.planWeek) : monthView()}</div>`;
/** Det som bytter når man går mellom Måned og Uke, med ordene eller et sveip. Ordene og pilene står stille. @param {string} key @param {number} steps @param {string} html */
const calBody = (key, steps, html) => `<div class="cal-b${S.calDir > 0 ? ' in-r' : S.calDir < 0 ? ' in-l' : ''}" data-key="${key}" data-steps="${steps}">${html}</div>`;
function monthView() {
  const { y, m } = parts(S.month + '-01'), first = makeKey(y, m, 1), t = totals(S.log.filter((w) => w.date.startsWith(S.month)));
  const name = MONTHS[m - 1], isNow = S.month === S.today.slice(0, 7);
  const doneAll = planDone(S.plan, S.log), cells = '<span></span>'.repeat((weekday(first) + 6) % 7) + Array.from({ length: daysInMonth(y, m) }, (_, i) => {
    const d = makeKey(y, m, i + 1), ws = S.log.filter((w) => w.date === d), todo = /** @type {import('../calc.js').Workout[]} */ (/** @type {unknown} */ (d >= S.today ? S.plan.filter((p) => p.date === d && !doneAll.has(p.id)) : [])), figs = [...new Map([...ws, ...todo].map((w) => [workoutIcon(w) + (todo.includes(w) ? 'p' : ''), w])).values()];
    return `<button data-act="pick-day:${d}" class="${d === S.day ? 'sel' : ''}${d === S.today ? ' now' : ''}${d > S.today ? ' fut' : ''}" aria-pressed="${d === S.day}" aria-label="${i + 1}. ${name}${ws.map((w) => ', ' + esc(titleOf(w))).join('')}${todo.map((p) => `, planlagt ${esc(activeTemplates().find((x) => x.id === p.templateId)?.name ?? p.name)}`).join('')}"><span class="num">${i + 1}</span><span class="marks">${figs.slice(0, 3).map((w) => `<i class="t-${colorOf(w)}${todo.includes(w) ? ' mk-p' : ''}">${pic(workoutIcon(w), figs.length > 2 ? 16 : figs.length > 1 ? 21 : 26)}</i>`).join('')}</span></button>`;
  }).join('');
  const ahead0 = S.plan.filter((p) => p.date.startsWith(S.month)).length, day = S.log.filter((w) => w.date === S.day), ahead = S.day >= S.today, mine = ahead ? S.plan.filter((p) => p.date === S.day) : [], done = planDone(mine, S.log), left = mine.filter((p) => !done.has(p.id)), clash = left.length ? planClashes() : new Set();
  const sums = t.count ? [`${t.count} ${t.count === 1 ? 'økt' : 'økter'}`, mins(t.minutes, 60), t.runKm ? `${num(t.runKm, 1)} km løping` : ''].filter((x) => x).join(', ') : S.month > S.today.slice(0, 7) ? (ahead0 ? `${ahead0} ${ahead0 === 1 ? 'planlagt økt' : 'planlagte økter'}` : 'Ingenting planlagt') : 'Ingen økter';
  return `${head(false, 'month', true, S.month < lastMonth())}${calBody('maned', 1, `
  <div class="cal-h"><h2>${name[0].toUpperCase() + name.slice(1)} ${y}</h2><div>${sums}</div></div>
  <div class="card cal"><div class="seven names"><span>M</span><span>T</span><span>O</span><span>T</span><span>F</span><span>L</span><span>S</span></div><div class="seven cells${slide()}" data-key="${S.month}">${cells}</div></div>
  <div class="spread day-head"><h2>${dayDate(S.day, S.today)}</h2><button class="round" data-act="${S.day <= S.today ? 'add' : `plan-add:${S.day}`}" aria-label="${S.day <= S.today ? 'Legg til økt' : 'Planlegg'} denne dagen">${line(D.plus, 22)}</button></div>
  ${day.map((w) => block(w, CHEVRON)).join('')}${left.map((p) => planned(p, clash)).join('')}${day.length || left.length ? '' : empty(ahead && S.day > S.today ? 'Ingenting planlagt' : 'Ingen økter denne dagen')}`)}`;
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
  return `${head(true, 'plan-week', planMoves(-1), planMoves(1))}${calBody('uke', 2, `
  <div class="cal-h"><h2>${range}</h2>${mine.length ? `<div>${done.size} av ${mine.length} gjort</div>` : ''}</div>
  <div class="wk-v"><div class="wk-l${slide()}" data-key="${mon}">${days}</div></div>${copy ? '<button class="wide" data-act="plan-copy">Kopier uka før</button>' : ''}`)}`;
}

/** @param {import('../data/program.js').Template} t */
function templateCard(t) {
  const l = lastOf(t.id), n = t.exercises.length, ago = l ? daysBetween(l.date, S.today) : 0;
  return `<div class="tpl"><div class="tpl-top"><button class="grow" data-act="tpl-edit:${t.id}" aria-label="Rediger ${esc(t.name)}"><b class="tpl-name">${esc(t.name)}</b><span class="sub">${l ? (ago ? `Sist ${when(l.date, S.today).toLowerCase()}` : 'Gjort i dag') : `${n} ${n === 1 ? 'øvelse' : 'øvelser'}`}</span></button><button class="play" data-act="begin:${t.id}" aria-label="Start ${esc(t.name)}">${play}</button></div>
  <button class="tpl-x" data-act="tpl-edit:${t.id}" tabindex="-1">${t.exercises.map((id, i) => { const x = exercise(id), p = planOf(t, id), two = t.exercises[i + 1] !== undefined && pairOf(t.pairs, id)?.includes(t.exercises[i + 1]) && i % 4 < 3; return `<span class="${two ? 'ss-l' : i % 4 && pairOf(t.pairs, id)?.includes(t.exercises[i - 1]) ? 'ss-r' : ''}">${pic(I[id], 44)}<span class="tpl-l">${soft(shortName(id))}</span><b>${p.sets} × ${p.reps}${x.kind === 'time' ? ' s' : ''}</b></span>`; }).join('')}</button></div>`;
}
export function training() {
  const n = choices().filter(isFavorite).length, T = activeTemplates();
  // Mens en økt er i gang, er linja over menyen veien inn.
  const start = S.session ? '' : `<button class="st${T.length ? '' : ' st-l'}" data-act="begin:"><span class="grow"><b>Start økt</b><span>Velg øvelser underveis</span></span>${T.length ? '' : pic(I.overkropp, 132)}<i>${play}</i></button>`;
  return `<div class="screen" data-key="trening"><div class="spread tr-top"><h1>Trening</h1><button class="pill" data-act="tpl-edit:">Ny fast økt</button></div>
  ${start}${T.map(templateCard).join('')}
  <button class="card go" data-act="lifts"><b class="grow">Øvelser</b><span class="s14">${n ? `${n} ${n === 1 ? 'favoritt' : 'favoritter'}` : 'Ingen favoritter'}</span>${line(D.right, 18)}</button></div>`;
}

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
  const zones = zoneSum(S.log.filter((w) => w.date > addDays(S.today, -30) && w.date <= S.today));
  const hi = Math.max(...W.map((w) => w.km)), c = columns(W.map((w) => w.km), 326, 14, 142);
  return `<div class="run-top"><b class="total run"><i class="tm">${num(now.km, 1)}<small>km</small></i></b><span>${now.count ? `${now.count} ${now.count === 1 ? 'tur' : 'turer'}` : 'Ingen turer'} siste 7 dager</span></div>
  <div class="card runs"><div class="spread"><b>Km per uke</b><span class="delta">Snitt ${num(all.km / W.length, 1)} km</span></div>
  <svg class="chart" width="100%" viewBox="0 0 326 150" ${points(c.xy, W.map((x) => `${num(x.km, 1)} km, ${weekName(x)}`))} role="img" aria-label="Løpte km per uke, mest ${num(hi, 1)}">${poles(W.map((w, i) => ({ d: c.all[i], v: w.km })), 'run', 'var(--s3)')}</svg>
  <div class="spread axis"><span>${shortDate(W[0].from)}</span><span>${hi ? `Mest ${num(hi, 1)} km` : ''}</span><span>Denne uka</span></div>
  <div class="periods">${[[13, '3 mnd'], [26, '6 mnd'], [52, '1 år']].map(([n, l]) => choice(String(l), 'run-period:' + n, S.runPeriod === n)).join('')}</div></div>
  ${runningForm()}${zones ? `<h2 class="h-hist">Pulssoner siste 30 dager</h2><div class="card t-lop">${zoneBars(zones)}</div>` : ''}
  <div class="spread head"><h2>Siste turer</h2><button class="link" data-act="list:lop">Vis alle</button></div>
  ${S.log.filter((w) => w.type === 'lop').slice(-5).reverse().map((w) => block(w, `<span class="b-when">${w.km ? pace(w.durationSec / w.km) + ' /km<br>' : ''}${when(w.date, S.today)}</span>`)).join('')}`;
}
/** Fasene i én natt: en søyle delt etter tid, og tallene under. @param {import('../health.js').Day} r */
function phases(r) {
  const p = /** @type {[string, number|null, string][]} */ ([['Dyp', r.deep_s, 'deep'], ['Lett', r.light_s, 'light'], ['REM', r.rem_s, 'rem'], ['Våken', r.awake_s, 'awake']]).filter((x) => x[1] !== null);
  return p.some((x) => x[1]) ? `<span class="phases" aria-hidden="true">${p.filter((x) => x[1]).map((x) => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join('')}</span><span class="phase-l">${p.map((x) => `<span><span class="ph"><i class="${x[2]}"></i>${x[0]}</span><b>${long(Number(x[1]))}</b></span>`).join('')}</span>` : '';
}
/** Hvorfor scoren ble som den ble. @param {import('../health.js').Day} r */
const why = (r) => { const t = whySleep(r); return t && `<span class="why">${t}</span>`; };
/** '7 t 12 min' @param {number} s */
const long = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} min` : `${m} min`; };
/** 'i natt' eller 'natt til lørdag' @param {string} d */
const night = (d) => (d === S.today ? 'i natt' : `natt til ${dayName(d)}`);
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
    const all = lastDays(R, key, l.date, 30), avg = mean(all), text = night(l.date);
    tile(`vital:${key}`, name, `${num(l.v, 0)}<small>${unit}</small>`, l.date === S.today && avg !== null && all.filter((x) => x !== null).length > 4 ? `Snitt ${num(avg, 0)}` : text[0].toUpperCase() + text.slice(1), (W) => spark(week7(key, l.date), W, least));
  };
  nightly('resting_hr', 'Hvilepuls', 'BPM', 8); nightly('hrv', 'HRV', 'ms', 20);
  const sk = latest(R, 'steps', S.today);
  if (sk) {
    // Snittet og søylene trenger minst tre dager, som kurvene i de andre flisene.
    const days = lastDays(R, 'steps', sk.date < S.today ? sk.date : lastWhole('steps', S.today), 7), avg = days.filter((x) => x !== null).length > 2 ? mean(days) : null;
    tile('vital:steps', `Skritt ${dayName(sk.date)}`, num(sk.v), avg === null ? '' : `Snitt ${num(avg, 0)}`, (W) => { const v = week7('steps', sk.date); if (v.filter((x) => x !== null).length < 3) return ''; const c = columns(v, W, 0, 52); let last = 6; while (last && !v[last]) last--; return `<svg class="tile-g" viewBox="0 0 ${W} 52" aria-hidden="true"><path d="${c.stubs}" fill="var(--s3)"></path><path d="${c.bars.filter((_, i) => i !== last).join('')}" fill="var(--ac)" fill-opacity="0.42"></path><path d="${c.bars[last]}" fill="var(--ac)"></path></svg>`; });
  }
  // Vårt eget tall, ikke klokkas. Det er for usikkert til å vises med desimal.
  const vo = soon() ? null : vo2Now(S.today), V = vo2Of().filter((e, i) => i >= 5 && e.date > addDays(S.today, -183)).map((e) => ({ date: e.date, v: e.v })).filter((e, i, l) => i === l.length - 1 || l[i + 1].date !== e.date);
  tile(null, 'VO2-maks', vo ? num(vo.v, 0) : '–', soon() ? 'Kommer snart for Polar' : vo ? 'Beregnet' : 'Regnes ut fra løpeturer', (W) => {
    if (!vo || V.length < 2) return '';
    const c = chart(V, 52, 6, 44, 5), k = (W - 10) / 310, xy = c.xy.map(([x, y]) => [3 + (x - 8) * k, y]), e = xy[xy.length - 1];
    return `<svg class="tile-g" viewBox="0 0 ${W} 52" fill="none" role="img" aria-label="Fra ${num(V[0].v, 0)} ${shortDate(V[0].date)} til ${num(vo.v, 0)}"><path d="M${xy.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}" stroke="var(--ac)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--ac)"></circle></svg>`;
  });
  const left = G?.expires ? daysBetween(S.today, G.expires) : null;
  const foot = !G ? 'Garmin er ikke koblet til' : G.error === 'key' ? 'Garmin-nøkkelen virker ikke. Lag en ny, og legg den inn i Supabase.' : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}. Lag en ny, og legg den inn i Supabase.` : '';
  const got = G?.syncedAt ? `Hentet fra Garmin ${dateKey(G.syncedAt) === S.today ? '' : shortDate(dateKey(G.syncedAt)) + ' '}kl. ${timeOf(G.syncedAt)}` : '';
  const st8 = getStatus(), fetchBtn = G && st8.signedIn ? `<button class="txt" data-act="fetch-garmin"${st8.garmin === 'busy' ? ' disabled' : ''}>${st8.garmin === 'busy' ? 'Henter …' : 'Hent nå'}</button>` : '', miss = st8.garmin === 'failed' ? 'Fikk ikke hentet. Prøv igjen.' : '';
  // Før det er sjekket hvem som henter, og for dem som ikke er logget inn, skal det ikke stå Garmin.
  const mine = S.server === false || (!S.server && !G) ? watchHealth() : null;
  return `${mine ? (mine.warn ? `<div class="empty warn" role="alert">${mine.warn}</div>` : '') : foot && G ? `<div class="empty warn" role="alert">${foot}</div>` : ''}${sleep}${sickCard()}<div class="tiles">${tiles.map((t, i) => t(tiles.length % 2 && i === tiles.length - 1 ? 318 : 146)).join('')}</div>
  <div class="foot">${mine ? mine.foot : G ? got + (G.error && G.error !== 'key' ? `${got ? '. ' : ''}Siste henting feilet, prøver igjen` : '') : foot}${!mine && miss ? `<div role="alert">${miss}</div>` : ''}${mine ? '' : fetchBtn}</div>`;
}
/** Én måling over tid, åpnet fra Helse. */
export function vital() {
  const k = S.vital; if (!k) return ''; if (k === 'syk') return sickPage();
  const R = rows(), until = lastWhole(k, S.today), last = latest(R, k, S.today), sleep = k === 'sleep_s', steps = k === 'steps', [title, unit] = { steps: ['Skritt', ''], sleep_s: ['Søvn', ''], resting_hr: ['Hvilepuls', 'BPM'], hrv: ['HRV', 'ms'] }[k];
  const about = k === 'hrv' ? 'HRV er hvor mye tiden mellom hjerteslagene varierer. Høyere enn vanlig tyder på at du er uthvilt.' : k === 'resting_hr' ? 'Er den høyere enn vanlig i flere dager, kan du være sliten eller i ferd med å bli syk.' : '';
  const plain = (/** @type {number} */ v) => (sleep ? long(v) : num(v, 0));
  const P = spans(R, k, S.today, S.vitalPeriod), day = S.vitalPeriod <= 30, V = P.map((p) => p.v), nums = V.flatMap((v) => v ?? []), hi = Math.max(...nums), lo = Math.min(...nums);
  const name = (/** @type {{from:string, to:string}} */ p) => (day ? shortDate(p.from) : monthName(p.from));
  // Snittet regnes av dagene, ikke av månedene.
  const avg = (/** @type {number} */ n, /** @type {string} */ l) => { const d = lastDays(R, k, until, n), v = mean(d), c = d.filter((x) => x !== null).length; return `<div><span>Snitt ${l}</span><b>${v === null ? '–' : hm(v)}</b>${v !== null && c < n * 0.7 ? `<em>${c} ${c === 1 ? 'natt' : 'netter'} målt</em>` : ''}</div>`; };
  let graph = '', list = '';
  const about1 = (/** @type {import('../health.js').Day|undefined} */ r) => { const t = r && phases(r) + why(r); return `<div class="night-o" data-key="o-${r?.date}">${t || '<span class="sub2">Fasene er ikke målt</span>'}</div>`; };
  if (sleep) {
    // Nettene som stående søyler, og tallene i faste kolonner under. Netter uten måling er ikke med i lista.
    const score = (/** @type {string} */ d) => R.find((r) => r.date === d)?.sleep_score, any = day && P.some((p) => p.v !== null && score(p.from));
    // I en uke står timene over hver søyle. Med flere søyler er det ikke plass, og da viser to linjer hvor høyt 4 og 8 timer er.
    const wk = S.vitalPeriod === 7, mo = S.vitalPeriod === 30, left = wk ? 0 : 30, max = wk ? hi : Math.max(hi, 8 * 3600), top = wk ? 24 : 12, c = columns(V, 326 - left, top, 116, max), xy = c.xy.map(([x, y]) => [x + left, y]);
    const over = wk ? above(xy, V.map((v) => { const m = Math.round((v ?? 0) / 60); return v === null ? '' : `${Math.floor(m / 60)} t ${m % 60}`; })) : '', lines = wk ? '' : [4, 8].map((h) => { const y = (116 - h * 3600 / max * (116 - top)).toFixed(1); return `<path d="M${left} ${y}H326" stroke="var(--btn)" stroke-width="1.5"></path><text class="nt-x" x="0" y="${y}" dy="4.5">${h} t</text>`; }).join('');
    const under = mo ? '' : P.map((p, n) => `<text class="nt-x" x="${xy[n][0].toFixed(1)}" y="135" text-anchor="middle">${day ? 'SMTOTFL'[weekday(p.from)] : MONTHS[parts(p.from).m - 1][0].toUpperCase()}</text>`).join('');
    const bars = nums.length < 2 ? '' : `<div class="card nt-g"><div class="spread"><b>Timer søvn</b><span class="delta"></span></div><svg class="chart" width="100%" viewBox="0 0 326 ${mo ? 118 : 138}" ${points(xy, P.map((p) => (p.v === null ? `Ikke målt, ${name(p)}` : `${plain(p.v)}, ${name(p)}`)))} role="img" aria-label="Søvn, fra ${plain(lo)} til ${plain(hi)}">${lines}<g transform="translate(${left} 0)">${poles(P.map((p, n) => ({ d: c.all[n], v: p.v })), 'ac', 'var(--s3)')}</g>${over}${under}</svg>${mo ? `<div class="spread axis nt-a"><span>${name(P[0])}</span><span>I natt</span></div>` : ''}</div>`;
    list = nums.length ? `${bars}<div class="card nt"><div class="nt-r nt-h${day ? '' : ' two-c'}" aria-hidden="true"><span>${day ? 'Natt til' : 'Måned'}</span><span>Søvn</span>${day ? `<span>${any ? 'Score' : ''}</span>` : ''}</div>${P.map((p) => (p.v === null ? '' : `<${day ? `button class="nt-r" data-act="night:${p.from}" aria-expanded="${S.night === p.from}"` : 'div class="nt-r two-c"'}><span>${day ? `${DAYS[weekday(p.from)].toLowerCase()} ${parts(p.from).d}.` : MONTHS[parts(p.from).m - 1]}</span><b>${long(p.v)}</b>${day ? `<b>${score(p.from) || (any ? '–' : '')}</b>` : ''}</${day ? 'button' : 'div'}>${day && S.night === p.from ? about1(R.find((r) => r.date === p.from)) : ''}`)).reverse().join('')}</div>` : '<div class="empty">Ingen netter målt i perioden</div>';
  } else if (!nums.length) graph = '<div class="chart-empty">Ingen data i perioden</div>';
  else {
    const pad = Math.max(0, (k === 'hrv' ? 24 : 10) - (hi - lo)) / 2, c = columns(V, 294, 12, 112), at = (/** @type {number} */ v) => 100 - (v - lo + pad) / (hi - lo + 2 * pad || 1) * 82;
    const on = P.flatMap((p, i) => (p.v === null ? [] : [{ x: steps ? 16 + c.xy[i][0] : 5 + i / (P.length - 1) * 316, y: steps ? c.xy[i][1] : at(p.v), i, t: `${plain(p.v)}, ${name(p)}` }])), xy = on.map((p) => [p.x, p.y]), e = xy[xy.length - 1];
    // Mangler det målinger over tid, brytes linja, så den ikke viser noe som ikke er målt. Flaten under er bare med når både første og siste dag er målt.
    /** @type {number[][][]} */ const runs = []; on.forEach((p, j) => { if (j && p.i - on[j - 1].i <= 3) runs[runs.length - 1].push([p.x, p.y]); else runs.push([[p.x, p.y]]); });
    const full = runs.length === 1 && !on[0].i && on[on.length - 1].i === P.length - 1, a = [[-4, xy[0][1]], ...xy, [330, e[1]]];
    const body = steps ? `<g transform="translate(16 0)"><path class="hero-a" d="${P.map((p, i) => (p.v === null ? c.all[i] : '')).join('')}"></path>${poles(on.map((p) => ({ d: c.all[p.i], v: V[p.i], now: p.i === P.length - 1 })), 'on', 'color-mix(in srgb, var(--c) 18%, transparent)')}</g>` : `${full ? `<path class="hero-a" d="${smooth(a)}V180H-4Z"></path>` : ''}${runs.map((l) => (l.length > 1 ? `<path d="${smooth(l)}" fill="none" stroke="var(--on)" stroke-width="2.5" stroke-linecap="round"></path>` : `<circle cx="${l[0][0].toFixed(1)}" cy="${l[0][1].toFixed(1)}" r="3" fill="var(--on)"></circle>`)).join('')}<circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--on)"></circle>`;
    graph = `<svg class="chart" width="100%" viewBox="0 0 326 150" data-low="118" ${points(xy, on.map((p) => p.t))} role="img" aria-label="${title}, fra ${plain(lo)} til ${plain(hi)}">${body}${steps ? '' : cursor('on')}</svg><div class="spread vt-x"><span>${name(P[0])}</span><span>${lo === hi ? plain(lo) : steps ? `Mest ${plain(hi)}` : `${plain(lo)}–${plain(hi)}`}</span><span>${day ? (steps ? 'I dag' : 'I natt') : 'Denne måneden'}</span></div>`;
  }
  const whole = mean(lastDays(R, k, until, daysBetween(P[0].from, until) + 1));
  return `<div class="full detail hd page vt" data-key="vital-${k}" data-back="close-vital">
  <div class="hero"><div class="bar84">${round('close-vital', 'Tilbake', D.left)}<span></span><span></span></div>
  <div class="spread vt-t"><b>${title}${last ? ` ${steps ? dayName(last.date) : night(last.date)}` : ''}</b><span class="delta">${sleep ? (last?.row.sleep_score ? `Score ${last.row.sleep_score}` : '') : whole === null || nums.length < 2 ? '' : `Snitt ${plain(whole)}`}</span></div>
  <div class="hero-n"><div><b>${last ? (sleep ? hm(last.v) : `${num(last.v, 0)}<small>${unit}</small>`) : '–'}</b></div></div>${sleep ? (last ? `<div class="vt-p">${phases(last.row)}${why(last.row)}</div>` : '') : graph}</div>
  <div class="periods">${PERIODS.map(([n, l]) => choice(l, 'vital-period:' + n, S.vitalPeriod === n)).join('')}</div>
${sleep ? `<div class="d-stats">${avg(7, '7 netter')}${avg(30, '30 netter')}</div>` : ''}
  ${list}${about ? `<p class="about">${about}</p>` : ''}</div>`;
}
export function progress() {
  const k = S.dev;
  return `<div class="screen dev" data-key="utvikling">${words([['Styrke', 'dev:styrke', k === 'styrke'], ['Løping', 'dev:lop', k === 'lop'], ['Helse', 'dev:helse', k === 'helse']])}<div class="dev-body tight${S.devDir > 0 ? ' in-r' : S.devDir < 0 ? ' in-l' : ''}" data-key="${k}" data-steps="${k === 'styrke' ? 1 : k === 'lop' ? 3 : 2}">${k === 'styrke' ? strength() : k === 'lop' ? running() : health()}</div></div>`;
}
