// Introen: en forside og fem steg der man prøver appen med eksempeltall. Ingenting av dette lagres.
import { S } from '../state.js';
import { getStatus } from '../sync/sync.js';
import { STEPS, days } from '../intro.js';
import { I } from '../data/icons.js';
import { D, line, logo, num, pic, round, stack } from './ui.js';

const ring = `<span class="ring">${line(D.check, 14, 4)}</span>`;
/** @typedef {NonNullable<typeof S.intro>} Intro */
/** @param {Intro} t */
function log(t) {
  const step = (/** @type {string} */ f, /** @type {string} */ v, /** @type {string} */ less, /** @type {string} */ more) => `<div class="stepper"><button class="step" data-act="intro-${f}:-1" aria-label="${less}">${line(D.minus)}</button><b class="i-num">${v}</b><button class="step" data-act="intro-${f}:1" aria-label="${more}">${line(D.plus)}</button></div>`;
  const sets = [0, 1, 2].map((i) => (i === t.done.length
    ? `<div class="set-on${i ? ' in' : ''}" data-key="on${i}"><div class="spread set-top"><span>Sett ${i + 1}</span><span>Forrige: 60 kg × 8</span></div><div class="set-in"><div><div class="lab">Kg</div>${step('kg', num(t.kg), 'Mindre vekt', 'Mer vekt')}</div><div><div class="lab">Reps</div>${step('reps', String(t.reps), 'Færre reps', 'Flere reps')}</div></div><div class="rir"><span>Reps igjen</span>${[0, 1, 2, 3, 4].map((n) => `<button class="${t.rir === n ? 'on' : ''}" data-act="intro-rir:${n}" aria-pressed="${t.rir === n}" aria-label="${n === 4 ? '4+' : n} reps igjen"><i>${n === 4 ? '4+' : n}</i></button>`).join('')}</div><button class="main" data-act="intro-set">Sett fullført</button></div>`
    : `<div class="set${t.done[i] ? ' ok' : ''}${i === t.done.length - 1 ? ' just' : ''}" data-key="s${i}"><span class="no">${i + 1}</span><span class="prev">60 × 8</span><span class="now">${t.done[i] ?? `${num(t.kg)} kg × ${t.reps}`}</span>${ring}</div>`)).join('');
  return `<div class="ex"><div class="ex-top">${pic(I.benk, 38)}<span class="grow"><span class="ex-name">Benkpress</span><span class="ex-last">${t.done.length ? 'Pausen er i gang' : 'Sist torsdag'}</span></span><span class="ex-n${t.done.length === 3 ? ' all' : ''}">${t.done.length}/3</span></div><div class="sets">${sets}</div></div>`;
}
/** @param {Intro} t */
function calendar(t) {
  const d = days[t.day];
  return `<div class="card week"><div class="seven">${days.map((x, i) => `<button data-act="intro-day:${i}" aria-pressed="${i === t.day}" aria-label="${x.name}"><span>${x.name[0]}</span><span class="wk${x.type ? ` has t-${x.type}` : ''}${i === t.day ? ' i-sel' : ''}">${pic(I[x.icon], 28)}</span></button>`).join('')}</div></div>
  <div class="row${d.type ? ` t-${d.type}` : ''}" data-key="d${t.day}">${d.type ? `<span class="disc">${pic(I[d.icon], 36)}</span><span class="grow"><span class="row-name">${d.title}</span><span class="row-big">${d.big}<small>${d.unit}</small></span></span>` : '<span class="grow dim">Ingen økter denne dagen</span>'}<span class="row-when">${d.name}</span></div>`;
}
/** @param {Intro} t */
function plan(t) {
  const item = `<div class="pl-row t-lop"><button class="pl-item" data-act="intro-plan"${t.plan === 2 ? ' disabled' : ''} style="opacity:1"><span class="disc s42">${pic(I.lop, 34)}</span><span class="grow"><b>Løpetur</b><span class="s14">6 km rolig</span></span></button>${t.plan === 2 ? `<span class="pl-ok">${line(D.check, 18, 3.4)}</span>` : ''}</div>`;
  return `<div class="card pl"><div class="pl-day"><div class="spread"><b>Tirsdag</b></div><div class="pl-row t-styrke"><div class="pl-item"><span class="disc s42">${pic(I.overkropp, 34)}</span><span class="grow"><b>Overkropp</b></span></div><span class="pl-ok">${line(D.check, 18, 3.4)}</span></div></div>
  <div class="pl-day"><div class="spread"><b>Onsdag</b>${t.plan ? '' : `<button class="round i-hot" data-act="intro-plan" aria-label="Planlegg onsdag">${line(D.plus)}</button>`}</div>${t.plan ? item : ''}</div><div class="pl-day"><div class="spread"><b>Torsdag</b></div></div></div>`;
}
const PTS = [[8, 112, '6:12 /km, juli'], [70, 102, '6:05 /km, august'], [132, 106, '6:08 /km, september'], [194, 76, '5:46 /km, oktober'], [256, 54, '5:34 /km, november'], [318, 32, '5:20 /km, desember']];
const graph = () => { const s = PTS.map((p) => `${p[0]} ${p[1]}`).join('L'), band = `M${PTS.map((p) => `${p[0]} ${Number(p[1]) - 14}`).join('L')}L${[...PTS].reverse().map((p) => `${p[0]} ${Number(p[1]) + 14}`).join('L')}Z`; return `<div class="card runs"><div class="form-top"><div><span>5 km i dag</span><b class="run">25:10</b></div><div><span>Vanlig tur</span><b>5:20<small>/KM</small></b></div></div><div class="spread form-l i-form"><span class="dim15 at">Løpeform</span><span class="delta"></span></div><svg class="chart" width="100%" viewBox="0 0 326 150" data-graph='${JSON.stringify(PTS)}' role="img" aria-label="Eksempel på løpeform som blir bedre fra juli til desember"><path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path><path d="${band}" fill="var(--run)" fill-opacity="0.14"></path><path d="M${s}" fill="none" stroke="var(--run)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="318" cy="32" r="5.5" fill="var(--run)" stroke="var(--s1)" stroke-width="2.5"></circle><g class="cur"><path stroke="var(--fg3)" stroke-width="1.5"></path><circle r="6" fill="var(--run)" stroke="var(--s1)" stroke-width="2.5"></circle></g></svg><div class="spread axis"><span>Juli</span><span>Desember</span></div></div>`; };
const PULSE = 'M3 12h4l2.500-6 5 12 2.500-6h4', MOON = 'M19 14.500a7.500 7.500 0 1 1-9.500-9.500a6 6 0 0 0 9.500 9.500Z';
const watch = () => `<div class="two i-watch"><div class="card"><span class="disc">${line(PULSE, 26, 2.2)}</span><b>Økter og puls</b></div><div class="card sleep"><span class="disc">${line(MOON, 26, 2.2)}</span><b>Søvn</b></div></div>`;

const next = (l = 'Neste') => `<button class="main b52" data-act="intro-step:1">${l}</button>`;
/** @param {Intro} t @param {number} i @returns {{art:string, title:string, text:string, main:string}} */
function part(t, i) {
  if (i === 1) return { art: log(t), title: 'Logg sett for sett', text: t.done.length ? 'Pausen starter av seg selv. Neste gang ser du om samme vekt gikk lettere.' : 'Juster vekt og reps, og velg hvor mange reps du hadde igjen. Trykk så på Sett fullført.', main: next() };
  if (i === 2) return { art: calendar(t), title: 'Alt i én kalender', text: 'Trykk på en dag for å se hva du gjorde. Glemte du å logge, legger du økten inn etterpå.', main: next() };
  if (i === 3) return { art: plan(t), title: 'Planlegg uka', text: ['Trykk på pluss for å legge inn en økt.', 'Trykk på løpeturen for å se hva som skjer når den er gjort.', 'Økten får hake av seg selv når du har gjort den.'][t.plan], main: next() };
  if (i === 4) return { art: graph(), title: 'Følg framgangen', text: 'Bakker, varme og puls er regnet inn, så du ser om det er formen som blir bedre. Dra fingeren over grafen for å lese av.', main: next() };
  const on = getStatus().signedIn, has = S.server || S.link || S.brand;
  return { art: watch(), title: 'Koble til klokka', text: on ? (has ? 'Du kan bytte klokke når som helst under Bruker.' : 'Da kan øktene og søvnen komme av seg selv.') : 'Med en bruker kan øktene og søvnen komme av seg selv, og alt blir med hvis du bytter telefon.', main: on && has ? '<button class="main b52" data-act="intro-close">Kom i gang</button>' : `<button class="main b52" data-act="${on ? 'intro-watch' : 'intro-signup'}">${on ? 'Velg klokke' : 'Registrer deg'}</button><button class="no-btn" data-act="intro-later">Ikke nå</button>` };
}
export function intro() {
  const t = S.intro; if (!t) return '';
  return stack({ key: 'intro', step: t.step, count: STEPS, dir: t.dir, back: 'intro-step:-1', close: 'intro-close', first: false, cover: true }, (i) => {
    if (!i) return `<div class="i-hello">${logo()}<div class="g-text"><h1>Velkommen til Trainr</h1><p>Alle øktene dine på ett sted. Bli med på en kort gjennomgang.</p></div></div><div class="g-end">${next('Vis meg appen')}<button class="no-btn" data-act="intro-close">Hopp over</button></div>`;
    const p = part(t, i); return `<div class="i-art">${p.art}</div><div class="g-text"><h1>${p.title}</h1><p>${p.text}</p></div><div class="g-end">${p.main}</div>`; });
}
