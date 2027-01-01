// Introen: en forside og seks steg der man prøver appen med eksempeltall. Ingenting av dette lagres.
import { isCardio } from '../data/sports.js';
import { S } from '../state.js';
import { getStatus } from '../sync/sync.js';
import { FILM, STEPS, days } from '../intro.js';
import { I } from '../data/icons.js';
import { look, lookWords } from './exercise.js';
import { D, fig, line, logo, num, pic, stack } from './ui.js';

/** @typedef {NonNullable<typeof S.intro>} Intro */
/** Samme bilde som under en økt, med eksempeltall. @param {Intro} t */
function log(t) {
  const n = t.done.length, all = n === 3, bn = (/** @type {string} */ f, /** @type {string} */ v, /** @type {string} */ unit, /** @type {string} */ less, /** @type {string} */ more) => `<div class="bn"><button class="step" data-act="intro-${f}:-1" aria-label="${less}">${line(D.minus, 24)}</button><div class="bn-v"><b>${v}</b><small>${unit}</small></div><button class="step" data-act="intro-${f}:1" aria-label="${more}">${line(D.plus, 24)}</button></div>`;
  const chips = [0, 1, 2].map((i) => `<div class="${t.done[i] ? 'ok' : i === n ? 'on' : ''}${i === n - 1 ? ' just' : ''}" data-key="c${i}"><span class="fc-n">${t.done[i] ? line(D.check, 13, 4) : ''}${i + 1}</span><b>${(t.done[i] ?? `${num(t.kg)} × ${t.reps}`).replace(' kg', '')}</b></div>`).join('');
  return `<div class="i-log"><div class="fx-h"><div class="grow"><h2>Benkpress</h2><div>Forrige gang: 60&nbsp;kg&nbsp;×&nbsp;8</div></div>${pic(I.benk, 64)}</div>
  ${all ? '<div class="fx-none">Alle sett er gjort</div>' : `${bn('kg', num(t.kg), 'kg', 'Mindre vekt', 'Mer vekt')}${bn('reps', String(t.reps), 'reps', 'Færre reps', 'Flere reps')}<button class="main b52" data-act="intro-set">Sett ${n + 1} fullført</button>`}
  <div class="fc n3">${chips}</div></div>`;
}
/** @param {Intro} t */
function calendar(t) {
  const d = days[t.day];
  return `<div class="card cal"><div class="seven names">${days.map((x) => `<span>${x.name[0]}</span>`).join('')}</div><div class="seven cells">${days.map((x, i) => `<button data-act="intro-day:${i}" class="${i === t.day ? 'sel' : ''}" aria-pressed="${i === t.day}" aria-label="${x.name}"><span class="num">${i + 7}</span><span class="marks">${x.type ? `<i class="t-${isCardio(x.icon) ? 'lop' : x.type}">${pic(I[x.icon], 26)}</i>` : ''}</span></button>`).join('')}</div></div>
  ${d.type ? `<div class="block done t-${isCardio(d.icon) ? 'lop' : d.type}" data-key="d${t.day}">${fig(I[d.icon])}<span class="grow"><b>${d.title}</b><span>${d.big} ${d.unit}</span></span></div>` : `<div class="empty" data-key="d${t.day}">Ingen økter denne dagen</div>`}`;
}
/** @param {Intro} t */
function plan(t) {
  const mark = `<span class="mark">${line(D.check, 22, 3)}</span>`, day = (/** @type {number} */ n, /** @type {string} */ l, /** @type {string} */ body) => `<div class="wd"><div class="wd-d"><b>${n}</b><span>${l}</span></div><div class="wd-l">${body}</div></div>`;
  const run = `${fig(I.lop)}<span class="grow"><b>Løpetur</b><span>6 km rolig</span></span>`, wed = t.plan === 2 ? `<div class="block done t-lop" data-key="gjort">${run}${mark}</div>` : t.plan ? `<div class="block todo t-lop" data-key="plan"><button class="todo-b" data-act="intro-plan">${run}</button></div>` : `<button class="wd-0 i-hot" data-key="tom" data-act="intro-plan" aria-label="Planlegg onsdag">${line(D.plus, 20, 3)}</button>`;
  return `<div class="wk-l">${day(8, 'tir', `<div class="block done t-styrke">${fig(I.overkropp)}<span class="grow"><b>Overkropp</b><span>16 sett</span></span>${mark}</div>`)}${day(9, 'ons', wed)}${day(10, 'tor', `<div class="wd-0">${line(D.plus, 18)}</div>`)}</div>`;
}
const PTS = [[8, 112], [70, 102], [132, 106], [194, 76], [256, 54], [318, 32]];
const graph = () => { const s = PTS.map((p) => `${p[0]} ${p[1]}`).join('L'), band = `M${PTS.map((p) => `${p[0]} ${p[1] - 14}`).join('L')}L${[...PTS].reverse().map((p) => `${p[0]} ${p[1] + 14}`).join('L')}Z`; return `<div class="card runs"><div class="form-top"><div><span>5 km</span><b class="run">25:10</b><em>Fra 14. nov</em></div><div><span>Vanlig tur</span><b>5:20<small>/km</small></b><em>desember</em></div></div><div class="spread form-l i-form"><span class="dim15 at">Løpeform</span></div><svg class="chart" width="100%" viewBox="0 0 326 150" role="img" aria-label="Eksempel på løpeform som blir bedre fra juli til desember"><path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path><path d="${band}" fill="var(--run)" fill-opacity="0.14"></path><path d="M${s}" fill="none" stroke="var(--run)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="318" cy="32" r="5.5" fill="var(--run)" stroke="var(--s1)" stroke-width="2.5"></circle></svg><div class="spread axis"><span>Juli</span><span>Desember</span></div></div>`; };
const PULSE = 'M3 12h4l2.500-6 5 12 2.500-6h4', MOON = 'M19 14.500a7.500 7.500 0 1 1-9.500-9.500a6 6 0 0 0 9.500 9.500Z';
const watch = () => `<div class="two i-watch"><div class="card"><span class="disc">${line(PULSE, 26, 2.2)}</span><b>Økter og puls</b></div><div class="card sleep"><span class="disc">${line(MOON, 26, 2.2)}</span><b>Søvn</b></div></div>`;

// Figurene som glir forbi på forsiden. Hver rad står to ganger etter hverandre, så den kan gå rundt uten skjøt.
const PARADE = [['lop', 'kneboy', 'tennis', 'pullup', 'ski', 'planke'], ['sykkel', 'mark', 'lop', 'svom', 'militar', 'tur'], ['utfall', 'padel', 'benk', 'lop', 'alpint', 'curl']], SPORT = new Set(['tennis', 'ski', 'sykkel', 'svom', 'tur', 'padel', 'alpint']);
const parade = () => `<div class="i-par" aria-hidden="true">${PARADE.map((r) => `<div>${[...r, ...r].map((k) => `<i class="t-${isCardio(k) ? 'lop' : SPORT.has(k) ? 'annet' : 'styrke'}">${pic(I[k], 60)}</i>`).join('')}</div>`).join('')}</div>`;
const next = (l = 'Neste') => `<button class="main b52" data-act="intro-step:1">${l}</button>`;
/** @param {Intro} t @param {number} i @returns {{art:string, title:string, text:string, main:string}} */
function part(t, i) {
  if (i === 1) return { art: log(t), title: 'Logg sett for sett', text: t.done.length === 3 ? 'Vil du veksle mellom to øvelser, lager du et supersett under «Mer».' : t.done.length ? 'I appen starter pausen av seg selv.' : 'Prøv: Trykk på «Sett 1 fullført».', main: next() };
  if (i === 2) return { art: calendar(t), title: 'Alt i én kalender', text: 'Trykk på en dag for å se økten.', main: next() };
  if (i === 3) return { art: plan(t), title: 'Planlegg uka', text: ['Planen ligger under «Uke» i Kalender. Trykk på pluss for å legge inn en økt.', 'Trykk på løpeturen når den er gjort.', 'I appen kommer haken av seg selv. En planlagt økt flyttes ved å holde den inne og dra.'][t.plan], main: next() };
  if (i === 4) return { art: graph(), title: 'Følg framgangen', text: 'Tallene er justert for bakker, varme og puls, så du ser den egentlige formen din.', main: next() };
  if (i === FILM) return { art: `<div class="card trained"><div class="looks">${lookWords([['film', 'Bevegelse'], ['muskler', 'Muskler']], S.look === 'film' ? 'film' : 'muskler')}${look('benk')}</div></div>`, title: 'Usikker på en øvelse?', text: 'Under «Mer» i en økt ser du hvordan den gjøres, og hvilke muskler den trener.', main: next() };
  const on = getStatus().signedIn, has = S.server || S.link || S.brand;
  return { art: watch(), title: 'Koble til klokka', text: on ? (has ? 'Du kan bytte klokke under Bruker.' : 'Da kommer økter og søvn av seg selv.') : 'Lag en bruker, så kommer økter og søvn av seg selv.', main: on && has ? '<button class="main b52" data-act="intro-close">Kom i gang</button>' : `<button class="main b52" data-act="${on ? 'intro-watch' : 'intro-signup'}">${on ? 'Velg klokke' : 'Registrer deg'}</button><button class="no-btn" data-act="intro-later">Ikke nå</button>` };
}
export function intro() {
  const t = S.intro; if (!t) return '';
  return stack({ key: 'intro', step: t.step, count: STEPS, dir: t.dir, back: 'intro-step:-1', close: 'intro-close', first: false, cover: true, swipe: true }, (i) => {
    if (!i) return `<div class="i-hello">${logo()}<div class="g-text"><h1>Velkommen til Trainr</h1><p>Du trener. Trainr husker resten.</p></div></div>${parade()}<div class="g-end">${next('Ta en titt')}<button class="no-btn" data-act="intro-close">Hopp over</button></div>`;
    const p = part(t, i); return `<div class="i-art">${p.art}</div><div class="g-text"><h1>${p.title}</h1><p>${p.text}</p></div><div class="g-end">${p.main}</div>`; });
}
