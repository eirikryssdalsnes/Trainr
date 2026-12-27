// De fire fanene.
import { S, activeTemplates, templateIcon } from '../state.js';
import { totals, history } from '../calc.js';
import { DAYS, MONTHS, addDays, timeOf, dateKey, dayDate, daysBetween, daysInMonth, longDate, makeKey, parts, shortDate, weekStart, weekday } from '../dates.js';
import { I } from '../data/icons.js';
import { exercise } from '../data/program.js';
import { lastDays, latest, mean, stressWord, weekTrend } from '../health.js';
import { me } from './account.js';
import { D, esc, line, num, pic, play, round, row, setsText, when, workoutIcon } from './ui.js';

/** @param {string} id */
const lastOf = (id) => S.log.filter((w) => w.templateId === id).pop();
/** @param {import('../data/program.js').Template} t */
const templateSub = (t) => { const l = lastOf(t.id); return `${t.exercises.length} ${t.exercises.length === 1 ? 'øvelse' : 'øvelser'}${l ? ', sist ' + longDate(l.date, S.today) : ''}`; };
/** Den faste økten det er lengst siden sist. */
const nextTemplate = () => activeTemplates().sort((a, b) => (lastOf(a.id)?.date ?? '').localeCompare(lastOf(b.id)?.date ?? ''))[0];
/** @param {string} text */
const empty = (text) => `<div class="empty">${text}</div>`;
/** @param {string} label @param {string} act @param {boolean} on @param {string} [cls] */
const choice = (label, act, on, cls = '') => `<button class="${cls}${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}">${label}</button>`;

/** Søyler, én per dag. Dager uten data står tomme. @param {(number|null)[]} v @param {number} W @param {number} H @param {number} w @param {string} color @param {string} label */
function bars(v, W, H, w, color, label) {
  const nums = v.filter((x) => x !== null), hi = Math.max(...nums), lo = Math.min(...nums) * 0.55;
  const d = v.map((x, i) => (x === null ? '' : `M${(W / v.length * (i + 0.5)).toFixed(1)} ${H - w / 2}V${(H - w / 2 - Math.max(0.05, (x - lo) / (hi - lo || 1)) * (H - w)).toFixed(1)}`)).join('');
  return `<svg class="bars" width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><path d="${d}" stroke="var(--${color})" stroke-width="${w}" stroke-linecap="round"></path></svg>`;
}
/** @param {number} s */
const hm = (s) => { const m = Math.round(s / 60); return `${Math.floor(m / 60)}<small>T</small> ${m % 60}<small>MIN</small>`; };
const rows = () => S.health?.rows ?? [];
/** 'i dag', 'i går', ukedag eller dato. @param {string} d */
const dayName = (d) => { const n = daysBetween(d, S.today); return n === 0 ? 'i dag' : n === 1 ? 'i går' : n < 7 ? DAYS[weekday(d)].toLowerCase() : longDate(d, S.today); };
function tiles() {
  const R = rows(), sl = latest(R, 'sleep_s', S.today, 6), st = latest(R, 'stress', addDays(S.today, -1), 5);
  /** @param {string} title @param {string} color @param {ReturnType<typeof latest>} old */
  const none = (title, color, old) => `<button class="card tile" data-act="health"><b>${title}</b>${old ? `<span class="tile-s">Sist ${longDate(old.date, S.today)}</span>` : ''}<span class="tile-v ${color}${old ? ' near' : ''}">–</span></button>`;
  return (sl ? `<button class="card tile" data-act="health"><b>Søvn</b><span class="tile-s">${sl.date === S.today ? (sl.row.sleep_score ? 'Score ' + sl.row.sleep_score : 'I natt') : 'Natt til ' + dayName(sl.date)}</span><span class="tile-v near sleep">${hm(sl.v)}</span>${bars(lastDays(R, 'sleep_s', S.today, 7), 146, 56, 9, 'rec', 'Søvn siste 7 netter')}<span class="tile-f">Siste 7 netter</span></button>` : none('Søvn', 'sleep', latest(R, 'sleep_s', S.today)))
    + (st ? `<button class="card tile" data-act="health"><b>Stress</b><span class="tile-s">Snitt ${dayName(st.date)}</span><span class="tile-v near stress">${st.v}<small class="word">${stressWord(st.v)}</small></span>${bars(lastDays(R, 'stress', addDays(S.today, -1), 7), 146, 56, 9, 'str', 'Stress siste 7 dager')}<span class="tile-f">Siste 7 dager</span></button>` : none('Stress', 'stress', latest(R, 'stress', S.today)));
}
export function today() {
  const mon = weekStart(S.today), n = nextTemplate();
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), w = S.log.find((x) => x.date === d), now = d === S.today;
    return `<button data-act="day:${d}" aria-label="${DAYS[weekday(d)]}: ${w ? esc(w.name) : 'ingen økt'}"><span>${'MTOTFLS'[i]}</span><span class="wk ${w ? 'has t-' + w.type : now ? 'now' : ''}">${pic(w ? workoutIcon(w) : now ? I.tom : I.hvile, 28)}</span></button>`;
  }).join('');
  const count = S.log.filter((w) => w.date >= mon && w.date <= addDays(mon, 6)).length;
  return `<div class="screen" data-key="idag">
  <div class="top"><div><div class="date">${dayDate(S.today, S.today)}</div><h1>I dag</h1></div>${me()}</div>
  <div class="card week"><div class="spread base"><b>Denne uka</b><span class="week-n">${count} ${count === 1 ? 'økt' : 'økter'}</span></div><div class="seven">${week}</div></div>
  ${n ? `<div class="card next">${pic(I[templateIcon(n)], 46)}<div class="grow"><div class="next-name">${esc(n.name)}</div><div class="sub">${templateSub(n)}</div></div><button class="play" data-act="begin:${n.id}" aria-label="Start ${esc(n.name)}">${play}</button></div>` : ''}
  <div class="two">${tiles()}</div>
  <div class="spread head"><h2>Siste økter</h2>${S.log.length ? '<button class="link" data-act="tab:kalender">Vis alle</button>' : ''}</div>
  ${S.log.slice(-4).reverse().map((w) => row(w, when(w.date, S.today))).join('') || empty('Ingen økter ennå')}
</div>`;
}

export function calendar() {
  const { y, m } = parts(S.month + '-01'), first = makeKey(y, m, 1), t = totals(S.log.filter((w) => w.date.startsWith(S.month)));
  const name = MONTHS[m - 1], isNow = S.month === S.today.slice(0, 7);
  const cells = '<span></span>'.repeat((weekday(first) + 6) % 7) + Array.from({ length: daysInMonth(y, m) }, (_, i) => {
    const d = makeKey(y, m, i + 1), ws = S.log.filter((w) => w.date === d), types = [...new Set(ws.map((w) => w.type))];
    return `<button data-act="pick-day:${d}" class="${d === S.day ? 'sel' : ''}${d === S.today ? ' now' : ''}${d > S.today ? ' fut' : ''}" aria-pressed="${d === S.day}" aria-label="${i + 1}. ${name}${ws.map((w) => ', ' + esc(w.name)).join('')}"><span class="num">${i + 1}</span><span class="marks">${types.map((x) => `<i class="m-${x}"></i>`).join('')}</span></button>`;
  }).join('');
  const day = S.log.filter((w) => w.date === S.day);
  return `<div class="screen" data-key="kalender">
  <div class="spread cal-top"><h1>${name[0].toUpperCase() + name.slice(1)} <span class="dim">${y}</span></h1><div class="gap8">${round('month:-1', 'Forrige måned', D.left)}<button class="round" data-act="month:1" aria-label="Neste måned"${isNow ? ' disabled' : ''}>${line(D.right)}</button></div></div>
  <div class="sums"><div><span>Økter</span><b>${t.count}</b></div><div><span>Tid</span><b>${Math.floor(t.minutes / 60)}<small>T</small> ${t.minutes % 60}<small>MIN</small></b></div><div><span>Løping</span><b class="run">${num(t.runKm, 1)}<small>KM</small></b></div></div>
  <div class="card cal"><div class="seven names"><span>M</span><span>T</span><span>O</span><span>T</span><span>F</span><span>L</span><span>S</span></div><div class="seven cells">${cells}</div>
  <div class="legend"><span><i class="m-styrke"></i>Styrke</span><span><i class="m-lop"></i>Løping</span><span><i class="m-annet"></i>Annet</span></div></div>
  <div class="spread day-head"><h2>${dayDate(S.day, S.today)}</h2>${S.day <= S.today ? `<button class="round" data-act="add" aria-label="Legg til økt denne dagen">${line(D.plus, 22)}</button>` : ''}</div>
  ${day.map((w) => row(w, Math.max(1, Math.round(w.durationSec / 60)) + ' min')).join('') || empty('Ingen økter denne dagen')}
</div>`;
}

export function training() {
  return `<div class="screen" data-key="trening"><h1 class="alone">Trening</h1>
  ${activeTemplates().map((t) => { const open = S.openTemplate === t.id; return `<div class="card tpl"><div class="tpl-top">${pic(I[templateIcon(t)], 46)}<div class="grow"><div class="tpl-name">${esc(t.name)}</div><div class="sub">${templateSub(t)}</div></div><button class="play" data-act="begin:${t.id}" aria-label="Start ${esc(t.name)}">${play}</button></div>
  <div class="tpl-btns"><button class="tpl-btn" data-act="template:${open ? '' : t.id}" aria-expanded="${open}">${open ? 'Skjul øvelser' : 'Vis øvelser'}</button><button class="tpl-btn" data-act="tpl-edit:${t.id}" aria-label="Rediger ${esc(t.name)}">Rediger</button></div>
  ${open ? `<div class="tpl-list">${t.exercises.map((id) => { const x = exercise(id); return `<div class="ex-line">${pic(I[id], 38)}<span class="grow">${esc(x.name)}</span><span class="sub">${x.sets} × ${x.reps}${x.kind === 'time' ? ' sek' : ''}</span></div>`; }).join('')}</div>` : ''}</div>`; }).join('')}
  <button class="wide" data-act="begin:">Start tom økt</button>
  <button class="wide" data-act="tpl-edit:">Lag fast økt</button></div>`;
}

/** @param {{date:string, v:number}[]} pts @param {number} [H] @param {number} [t] @param {number} [b] */
function chart(pts, H = 150, t = 14, b = 126) {
  const W = 326, vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = daysBetween(pts[0].date, pts[pts.length - 1].date);
  const xy = pts.map((p) => [span ? 8 + daysBetween(pts[0].date, p.date) / span * (W - 16) : W / 2, hi > lo ? b - (p.v - lo) / (hi - lo) * (b - t) : (t + b) / 2]);
  const s = 'M' + xy.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), e = xy[xy.length - 1];
  return { s, area: span ? `${s}L${e[0]} ${b + 10}L8 ${b + 10}Z` : 'M0 0', x: e[0], y: e[1], lo, hi };
}
function strength() {
  const planned = activeTemplates().flatMap((t) => t.exercises), ids = [...new Set([...planned, ...S.log.flatMap((w) => w.exercises.map((e) => e.id))])];
  const id = ids.includes(S.lift) ? S.lift : ids[0], H = history(S.log, id), last = H[H.length - 1], rm = S.metric === 'rm', kind = exercise(id).kind, unit = kind === 'time' ? 'sek' : kind ? 'reps' : 'kg';
  // Kroppsvekt og tid har ikke 1RM og volum. Da vises beste sett og sum i stedet.
  const best = (/** @type {typeof H[number]} */ h) => (kind ? Math.max(...h.sets.map((s) => s.reps)) : h.rm), sum = (/** @type {typeof H[number]} */ h) => (kind ? h.sets.reduce((a, s) => a + s.reps, 0) : h.vol);
  const pts = H.filter((h) => h.date > addDays(S.today, -S.period)).map((h) => ({ date: h.date, v: Math.round(rm ? best(h) : sum(h)) })), c = pts.length ? chart(pts) : null;
  const delta = pts.length > 1 ? pts[pts.length - 1].v - pts[0].v : null;
  /** @param {string} l @param {string|null} v @param {string} s */
  const stat = (l, v, s) => `<div><span>${l}</span><b>${v === null ? '–' : v + '<small>' + unit.toUpperCase() + '</small>'}</b><em>${s}</em></div>`;
  return `<div class="chips bleed">${ids.map((k) => choice(esc(exercise(k).name), 'lift:' + k, k === id, 'chip')).join('')}</div>
  <div class="stats3">${kind ? stat('Beste sett', last ? num(best(last)) : null, 'siste økt') + stat('Totalt', last ? num(sum(last)) : null, 'siste økt') : stat('Sist', last ? num(last.kg) : null, last ? last.sets.map((s) => s.reps).join(', ') + ' reps' : '') + stat('1RM', last ? num(last.rm, 0) : null, 'beregnet') + stat('Volum', last ? num(last.vol, 0) : null, 'siste økt')}</div>
  <div class="card"><div class="spread"><div class="metric">${choice(kind ? 'Beste sett' : 'Beregnet 1RM', 'metric:rm', rm)}${choice(kind ? 'Totalt' : 'Volum', 'metric:vol', !rm)}</div><span class="delta">${delta === null ? '' : (delta > 0 ? '+' : '') + num(delta, 0) + ' ' + unit}</span></div>
  ${c ? `<svg class="chart" width="100%" viewBox="0 0 326 150" role="img" aria-label="${esc(exercise(id).name)} fra ${pts[0].v} til ${pts[pts.length - 1].v} ${unit}"><path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path><path d="${c.area}" fill="var(--ac)" fill-opacity="0.12"></path><path d="${c.s}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--ac)" stroke="var(--s1)" stroke-width="2.5"></circle></svg>
  <div class="spread axis"><span>${shortDate(pts[0].date)}</span><span>${c.lo === c.hi ? num(c.lo, 0) : num(c.lo, 0) + '–' + num(c.hi, 0)} ${unit}</span><span>${pts.length > 1 ? shortDate(pts[pts.length - 1].date) : ''}</span></div>` : `<div class="chart-empty">${H.length ? 'Ingen økter i perioden' : 'Ingen økter ennå'}</div>`}
  <div class="periods">${[[28, '4 uker'], [91, '3 mnd'], [365, '1 år']].map(([k, l]) => choice(String(l), 'period:' + k, S.period === k)).join('')}</div></div>
  ${H.length ? `<h2 class="h-hist">Historikk</h2><div class="card hist">${[...H].reverse().map((h) => `<div class="spread"><span class="sub2">${longDate(h.date, S.today)}</span><span>${setsText(h.sets, kind)}</span></div>`).join('')}</div>` : ''}`;
}
function health() {
  const mon = weekStart(S.today), R = rows(), G = S.health;
  /** @param {string} from @param {string} type */
  const wk = (from, type) => S.log.filter((w) => w.type === type && w.date >= from && w.date < addDays(from, 7));
  const km = (/** @type {string} */ d) => wk(d, 'lop').reduce((a, w) => a + (w.km || 0), 0), n = (/** @type {string} */ d) => wk(d, 'styrke').length, prev = addDays(mon, -7);
  /** @param {string} l @param {string|null} v @param {string} u @param {string} c @param {number} k */
  const trend = (l, v, u, c, k) => (v === null ? `<div class="trend off"><span class="arrow">${line('M5 12h14', 20, 3.4)}</span><span><span class="trend-l">${l}</span><b>–</b></span></div>` : `<div class="trend ${c}"><span class="arrow" role="img" aria-label="${k > 0 ? 'Opp' : k < 0 ? 'Ned' : 'Uendret'}">${line(k > 0 ? 'M5 15l7-7 7 7' : k < 0 ? 'M5 9l7 7 7-7' : 'M5 12h14', 20, 3.4)}</span><span><span class="trend-l">${l}</span><b>${v}<small>${u}</small></b></span></div>`);
  /** @param {string} l @param {string} c */
  const none = (l, c) => `<div class="card spread health"><b>${l}</b><span class="${c}">–</span></div>`;
  const letters = (/** @type {string} */ end) => `<div class="seven days7">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<span>${'SMTOTFL'[weekday(addDays(end, -i))]}</span>`).join('')}</div>`;
  /** Dagene fram til i dag, eller fram til siste måling når den er gammel. @param {string} last @param {string} end */
  const until = (last, end) => (daysBetween(last, end) < 7 ? end : last);

  const sl = latest(R, 'sleep_s', S.today);
  let sleep = none('Søvn', 'sleep');
  if (sl) {
    const r = sl.row, end = until(sl.date, S.today), avg = mean(lastDays(R, 'sleep_s', end, 7));
    const ph = /** @type {[string, number|null, string][]} */ ([['Dyp', r.deep_s, 'deep'], ['Lett', r.light_s, 'light'], ['REM', r.rem_s, 'rem'], ['Våken', r.awake_s, 'awake']]).filter((p) => p[1] !== null);
    const t = (/** @type {number} */ x) => { const m = Math.round(x / 60); return m >= 60 ? `${Math.floor(m / 60)} t ${m % 60} m` : `${m} m`; };
    sleep = `<div class="card"><div class="spread"><b>${sl.date === S.today ? 'Søvn i natt' : `Søvn natt til ${dayName(sl.date)}`}</b>${r.sleep_score ? `<span class="dim">Score ${r.sleep_score}</span>` : ''}</div><div class="h-big sleep">${hm(sl.v)}</div>
    ${ph.length ? `<div class="phases">${ph.filter((p) => p[1]).map((p) => `<i class="${p[2]}" style="flex:${p[1]}"></i>`).join('')}</div><div class="phase-l">${ph.map((p) => `<span><span class="${p[2]}">${p[0]}</span>${t(Number(p[1]))}</span>`).join('')}</div>` : ''}
    ${bars(lastDays(R, 'sleep_s', end, 7), 326, 80, 22, 'rec', 'Søvn siste 7 netter')}${letters(end)}${avg ? `<div class="h-foot">Snitt 7 netter: ${t(avg)}</div>` : ''}</div>`;
  }
  const st = latest(R, 'stress', addDays(S.today, -1));
  let stress = none('Stress', 'stress');
  if (st) { const end = until(st.date, addDays(S.today, -1)); stress = `<div class="card"><b>Stress ${dayName(st.date)}</b><div class="h-big stress">${st.v}<small class="word">${stressWord(st.v)}</small></div>${bars(lastDays(R, 'stress', end, 7), 326, 80, 22, 'str', 'Stress siste 7 dager')}${letters(end)}</div>`; }
  const V = R.filter((r) => r.vo2max !== null && r.date > addDays(S.today, -183)).map((r) => ({ date: r.date, v: Number(r.vo2max) })), vo = V[V.length - 1];
  let vo2 = none('VO2-maks', '');
  if (vo) {
    const c = chart(V, 80, 14, 66);
    vo2 = `<div class="card"><div class="spread"><b>VO2-maks</b><span class="dim">Løping</span></div><div class="h-big">${num(vo.v, 1)}</div><svg class="bars" width="100%" viewBox="0 0 326 80" role="img" aria-label="VO2-maks fra ${num(V[0].v, 1)} til ${num(vo.v, 1)}"><path d="${c.s}" stroke="var(--fg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"></path><circle cx="${c.x}" cy="${c.y}" r="5.5" fill="var(--fg)" stroke="var(--s1)" stroke-width="2.5"></circle></svg><div class="spread axis"><span>${V.length > 1 ? `${shortDate(V[0].date)}, ${num(V[0].v, 1)}` : ''}</span><span>${shortDate(vo.date)}, ${num(vo.v, 1)}</span></div></div>`;
  }
  const rhr = weekTrend(R, 'resting_hr', S.today), hrv = weekTrend(R, 'hrv', S.today), bb = weekTrend(R, 'body_battery', S.today);
  const before = vo && [...V].reverse().find((x) => x.date <= addDays(vo.date, -28)), voNow = vo && daysBetween(vo.date, S.today) <= 28 ? vo : null;
  const left = G?.expires ? daysBetween(S.today, G.expires) : null;
  const foot = !G ? 'Garmin er ikke koblet til' : G.error === 'key' ? 'Garmin-nøkkelen virker ikke. Lag en ny, og legg den inn i Supabase.' : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}. Lag en ny, og legg den inn i Supabase.` : '';
  const got = G?.syncedAt ? `Hentet fra Garmin ${dateKey(G.syncedAt) === S.today ? '' : shortDate(dateKey(G.syncedAt)) + ' '}kl. ${timeOf(G.syncedAt)}` : '';
  return `${foot && G ? `<div class="empty warn" role="alert">${foot}</div>` : ''}${sleep}${stress}${vo2}
  <h2 class="h-trend">Trender</h2><div class="card trends">${trend('Hvilepuls', rhr && String(Math.round(rhr.v)), 'BPM', 'stress', rhr?.dir ?? 0)}${trend('HRV', hrv && String(Math.round(hrv.v)), 'MS', 'sleep', hrv?.dir ?? 0)}${trend('VO2-maks', voNow && num(voNow.v, 1), '', '', voNow && before ? Math.sign(Math.round((voNow.v - before.v) * 10)) : 0)}${trend('Body Battery', bb && String(Math.round(bb.v)), '', 'sleep', bb?.dir ?? 0)}${trend('Løping', num(km(mon), 1), 'KM/UKE', 'run', km(mon) - km(prev))}${trend('Styrke', String(n(mon)), 'ØKTER/UKE', '', n(mon) - n(prev))}</div>
  <div class="foot">${G ? got + (G.error && G.error !== 'key' ? `${got ? '. ' : ''}Siste henting feilet, prøver igjen` : '') : foot}</div>`;
}
export function progress() {
  const s = S.dev === 'styrke';
  return `<div class="screen dev" data-key="utvikling"><h1 class="alone">Utvikling</h1><div class="seg">${choice('Styrke', 'dev:styrke', s)}${choice('Helse', 'dev:helse', !s)}</div><div class="dev-body ${s ? '' : 'tight'}" data-key="${S.dev}">${s ? strength() : health()}</div></div>`;
}
