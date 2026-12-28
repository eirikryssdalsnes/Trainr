// Øktdetaljer, logging, ark og bekreftelser.
import { S, activeTemplates, titleOf, currentOf, insightOf, isFavorite, live, planClashes, planMoves, planOf, planOfWeek, restOf, templateIcon, validTemplate, validForm, validSet } from '../state.js';
import { flatPace } from '../form.js';
import { lastDone, planDone, previous, suggest, working } from '../calc.js';
import { DAYS, MONTHS, addDays, dayDate, daysBetween, parts, longDate, shortDate, timeOf, weekStart, weekday } from '../dates.js';
import { I } from '../data/icons.js';
import { EXERCISES, MUSCLES, choices, exercise, likeness, matches, shortName } from '../data/program.js';
import { clock, pace, parse } from '../format.js';
import { D, STAR, esc, fig, headline, line, noteField, num, pic, play, round, row, setsText, sheet, when, workoutIcon, zoneBars } from './ui.js';
import { trained } from './exercise.js';

/** Puls gjennom økten, som i prototypen. @param {import('../calc.js').Workout} w */
function heart(w) {
  if (!w.hr || w.hr.length < 3) return '';
  const v = w.hr.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), end = Math.max(w.durationSec, w.hr[w.hr.length - 1][0]);
  const d = w.hr.map(([s, b]) => `M${(4 + s / end * 350).toFixed(1)} ${(90 - (b - lo) / (hi - lo || 1) * 84).toFixed(1)}h.01`).join('');
  return `<div class="line"><div class="spread"><span>Puls</span><span class="s14">${lo}–${hi}</span></div><svg class="hr" width="100%" viewBox="0 0 358 96" role="img" aria-label="Puls gjennom økten, fra ${lo} til ${hi}"><path d="M.5 0V96M119 0V96M238 0V96M357 0V96" stroke="var(--s2)"></path><path d="${d}" stroke="var(--str)" stroke-width="4.2" stroke-linecap="round"></path></svg></div>`;
}
/** @param {import('../calc.js').Workout} w */
function laps(w) {
  if (!w.laps?.length) return '';
  return `<div class="line"><h2>Runder</h2><div class="laps"><div class="lap lap-h"><span></span><span>Km</span><span>Tid</span><span>Tempo</span><span>Puls</span></div>${w.laps.map(([km, s, hr, rest], i) => `<div class="lap${rest ? ' off' : ''}"><span class="dim">${i + 1}</span><span>${num(km)}</span><span>${clock(s)}</span><b>${km && s / km < 1200 ? pace(s / km) : '–'}</b><span class="stress">${hr ?? '–'}</span></div>`).join('')}</div></div>`;
}
export function detail() {
  const w = S.log.find((x) => x.id === S.detail); if (!w) return '';
  const [big, unit] = headline(w), min = Math.max(1, Math.round(w.durationSec / 60)), st = w.type === 'styrke';
  /** @param {string} l @param {string|number} v @param {string} [u] @param {string} [c] */
  const stat = (l, v, u = '', c = '') => `<div><span>${l}</span><b class="${c}">${v}<small>${u}</small></b></div>`;
  const stats = [w.start ? stat('Tid', clock(w.durationSec)) : stat('Tid', min, 'MIN')];
  if (st && w.exercises.length) stats.push(stat('Sett', big, '', 'type'));
  else if (w.km) stats.push(stat('Distanse', big, unit, 'type'), stat('Tempo', clock(Math.round(w.durationSec / w.km)), '/KM'));
  if (w.avgHr) stats.push(stat('Snittpuls', w.avgHr, 'BPM', 'stress'));
  const g = w.gm ?? {};
  // Bakkejustert tempo vises bare når det skiller seg fra det vanlige.
  if (g.gap && w.km && Math.abs(w.durationSec / w.km - flatPace(w).v) >= 5) stats.push(stat('På flat vei', pace(g.gap), '/KM'));
  if (g.elev && w.type !== 'styrke') stats.push(stat('Høydemeter', num(g.elev), 'M'));
  if (typeof g.temp === 'number') stats.push(stat('Temperatur', num(g.temp), '°C'));
  if (g.cad && w.type === 'lop') stats.push(stat('Kadens', g.cad, 'STEG/MIN'));
  const from = w.localStart || (w.start ? timeOf(w.start) : '');
  const time = from ? ` ${from}` : ', logget manuelt', origin = w.source === 'polar' ? ', fra Polar' : w.source === 'whoop' ? ', fra WHOOP' : '';
  const said = insightOf(w);
  return `<div class="full detail page t-${w.type}" data-key="${w.id}" data-back="close-detail">
  <div class="bar84">${round('close-detail', 'Tilbake', D.left)}<span class="mid">${longDate(w.date, S.today)}</span><button class="pill" data-act="edit:${w.id}">Rediger</button></div>
  <div class="d-head">${fig(workoutIcon(w), 56)}<div class="grow"><h1><button data-act="rename:workout:${w.id}" aria-label="${esc(titleOf(w))}. Trykk for å endre navnet">${esc(titleOf(w))}</button></h1><div class="dim15">${DAYS[weekday(w.date)]}${time}${origin}</div></div></div>
  ${said ? `<p class="said">${esc(said)}</p>` : ''}<div class="d-stats line">${stats.join('')}</div>
  ${w.note ? `<div class="line"><span class="dim15">Notat</span><div class="note-t">${esc(w.note)}</div></div>` : ''}${heart(w)}${g.zones ? `<div class="line"><h2>Pulssoner</h2>${zoneBars(g.zones)}</div>` : ''}${laps(w)}${st && w.exercises.length ? `${trained(w)}<div class="line"><h2>Øvelser</h2>${w.exercises.map((e) => `<div class="ex-line d">${pic(I[e.id], 38)}<span class="grow">${esc(exercise(e.id).name)}</span><span class="sub2">${setsText(e.sets, exercise(e.id).kind)}</span></div>`).join('')}</div>` : ''}</div>`;
}

const TYPES = [['alle', 'Alle'], ['styrke', 'Styrke'], ['lop', 'Løping'], ['annet', 'Annet']];
export function list() {
  const l = S.list; if (!l) return '';
  const all = S.log.filter((w) => l.type === 'alle' || w.type === l.type).reverse(), shown = all.slice(0, l.n);
  let month = '';
  const rows = shown.map((w) => {
    const { y, m } = parts(w.date), key = w.date.slice(0, 7), head = key === month ? '' : `<h2 class="l-month">${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)} <span class="dim">${y}</span></h2>`;
    month = key; return head + row(w, when(w.date, S.today));
  }).join('');
  return `<div class="full detail page list" data-key="list" data-back="close-list"><div class="bar84">${round('close-list', 'Tilbake', D.left)}<span class="mid t17">Alle økter</span></div>
  <div class="chips bleed">${TYPES.map(([k, t]) => `<button class="chip${k === l.type ? ' on' : ''}" data-act="list:${k}" aria-pressed="${k === l.type}">${t}</button>`).join('')}</div>
  <div class="l-rows" data-key="${l.type}">${rows || '<div class="empty">Ingen økter</div>'}${all.length > l.n ? '<button class="wide" data-act="list-more">Vis flere</button>' : ''}</div></div>`;
}

const CLASH = `<span class="clash">${line('M12 7v6.500M12 17v.01', 16, 3)}Tung beinøkt dagen før</span>`;
/** Ukeplanen: én linje per dag, med hake på det som er gjort. */
export function weekPlan() {
  const mon = S.planWeek; if (!mon) return '';
  const mine = planOfWeek(mon), done = planDone(mine, S.log), clash = planClashes(), end = addDays(mon, 6), off = daysBetween(weekStart(S.today), mon) / 7;
  const range = `${mon.slice(0, 7) === end.slice(0, 7) ? parts(mon).d + '.' : shortDate(mon)}–${shortDate(end)}`, title = off === 0 ? 'Denne uka' : off === 1 ? 'Neste uke' : off === -1 ? 'Forrige uke' : range;
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), items = mine.filter((p) => p.date === d);
    return `<div class="pl-day"><div class="spread"><span class="${d === S.today ? 'pl-now' : ''}"><b>${DAYS[weekday(d)]}</b> <span class="dim">${shortDate(d)}</span></span>${d >= S.today ? `<button class="round" data-act="plan-add:${d}" aria-label="Planlegg ${DAYS[weekday(d)].toLowerCase()}">${line(D.plus)}</button>` : ''}</div>
    ${items.map((p) => { const ok = done.has(p.id), name = activeTemplates().find((t) => t.id === p.templateId)?.name ?? p.name, w = /** @type {import('../calc.js').Workout} */ (/** @type {unknown} */ (p)), go = !ok && d === S.today && p.type === 'styrke' && !S.session; return `<div class="pl-row t-${p.type}"><button class="pl-item" data-act="plan-edit:${p.id}" aria-label="${esc(name)}${ok ? ', gjort' : ''}">${fig(workoutIcon(w))}<span class="grow"><b>${esc(name)}</b>${p.detail ? `<span class="s14">${esc(p.detail)}</span>` : ''}${!ok && d >= S.today && clash.has(p.id) ? CLASH : ''}</span></button>${go ? `<button class="play" data-act="begin:${activeTemplates().some((t) => t.id === p.templateId) ? p.templateId : ''}" aria-label="Start ${esc(name)}">${play}</button>` : ok ? `<span class="pl-ok">${line(D.check, 18, 3.4)}</span>` : ''}</div>`; }).join('')}</div>`;
  }).join('');
  return `<div class="full detail page" data-key="plan" data-back="plan-close"><div class="bar84">${round('plan-close', 'Tilbake', D.left)}<span class="mid t17">Ukeplan</span></div>
  <div class="spread pl-top"><div><h1>${title}</h1><div class="dim15">${title === range ? '' : range + (mine.length ? ', ' : '')}${mine.length ? `${done.size} av ${mine.length} gjort` : ''}</div></div><div class="gap8"><button class="round" data-act="plan-week:-1" aria-label="Forrige uke"${planMoves(-1) ? '' : ' disabled'}>${line(D.left)}</button><button class="round" data-act="plan-week:1" aria-label="Neste uke"${planMoves(1) ? '' : ' disabled'}>${line(D.right)}</button></div></div>
  <div class="card pl" data-key="${mon}">${days}</div>${off >= 0 && !mine.length && planOfWeek(addDays(mon, -7)).length ? '<button class="wide" data-act="plan-copy">Kopier uka før</button>' : ''}</div>`;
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
  const x = exercise(o.id), time = x.kind === 'time', c = currentOf(o.id), kg = x.kind ? 'Ekstra kg' : 'Kg', reps = time ? 'Sekunder' : 'Reps';
  return sheet(esc(shortName(o.id)), c ? `Nå: ${setsText([c], x.kind)}` : '', 'own-close', `<div class="set-in${time ? ' one' : ''}">${time ? '' : `<div><div class="lab">${kg}</div><div class="stepper">${stepper('own-step:kg', 'own:kg', show(o.kg), kg, 'Mindre vekt', 'Mer vekt', 'decimal')}</div></div>`}<div><div class="lab">${reps}</div><div class="stepper">${stepper('own-step:reps', 'own:reps', show(o.reps), reps, time ? 'Kortere tid' : 'Færre reps', time ? 'Lengre tid' : 'Flere reps', 'numeric')}</div></div></div><button class="main b52" data-act="own-save"${validSet({ kg: o.kg, reps: o.reps, done: false }) ? '' : ' disabled'}>Lagre</button><button class="danger" data-act="own-drop">Fjern fra favoritter</button>`, 'form own');
}

export function logging() {
  const b = live(); if (!b) return '';
  const d = S.draft, sum = (/** @type {(s: import('../state.js').LiveSet) => boolean} */ f) => b.exercises.reduce((a, e) => a + working(e.sets).filter(f).length, 0), tot = sum(() => true), done = sum((s) => s.done);
  const cards = b.exercises.map((e, i) => {
    const x = exercise(e.id), time = x.kind === 'time', open = b.open === i, p = previous(S.log, e.id, b.date, d?.editId), real = working(e.sets), n = real.filter((s) => s.done).length, act = e.sets.findIndex((s) => !s.done);
    const sets = !open ? '' : e.sets.map((s, j) => {
      const nth = e.sets.slice(0, j).filter((o) => !o.warm === !s.warm).length, q = p?.sets.filter((o) => !o.warm === !s.warm)[nth], title = s.warm ? 'Oppvarming' : `Sett ${nth + 1}`, active = d ? d.sel?.[0] === i && d.sel[1] === j : j === act;
      if (active) return `<div class="set-on${S.justDone.startsWith(i + ':') ? ' in' : ''}" data-key="on${j}"><div class="spread set-top"><span>${title}</span><span>${q ? `Forrige: ${setsText([q], x.kind)}` : 'Ikke gjort før'}</span></div><div class="set-in${time ? ' one' : ''}">${time ? '' : `<div><div class="lab">${x.kind ? 'Ekstra kg' : 'Kg'}</div><div class="stepper">${stepper(`step:kg:${i}:${j}`, `kg:${i}:${j}`, show(s.kg), x.kind ? 'Ekstra kg' : 'Kg', 'Mindre vekt', 'Mer vekt', 'decimal')}</div></div>`}<div><div class="lab">${time ? 'Sekunder' : 'Reps'}</div><div class="stepper">${stepper(`step:reps:${i}:${j}`, `reps:${i}:${j}`, show(s.reps), time ? 'Sekunder' : 'Reps', time ? 'Kortere tid' : 'Færre reps', time ? 'Lengre tid' : 'Flere reps', 'numeric')}</div></div></div><button class="main" data-act="done:${i}:${j}"${validSet(s) ? '' : ' disabled'}>${d ? 'Ferdig' : 'Sett fullført'}</button></div>`;
      const now = validSet(s) ? setsText([{ kg: Number(parse(s.kg)), reps: Number(parse(s.reps)) }], x.kind) : `${parse(s.kg) === null ? '–' : num(Number(parse(s.kg)))} kg × ${show(s.reps) || '–'}`;
      return `<button class="set${s.done ? ' ok' : ''}${S.justDone === i + ':' + j ? ' just' : ''}" data-key="s${j}" data-act="set:${i}:${j}" aria-label="${title}, ${now}${s.done || d ? '. Trykk for å endre' : ''}"><span class="no${s.warm ? ' warm' : ''}">${s.warm ? 'Oppv.' : nth + 1}</span><span class="prev">${q ? setsText([q], x.kind).replace(' kg', '') : '–'}</span><span class="now">${now}</span><span class="ring">${line(D.check, 14, 4)}</span></button>`;
    }).join('');
    return `<div class="ex" data-key="${e.id}"><button class="ex-top" data-act="exercise:${i}" aria-expanded="${open}">${pic(I[e.id], 38)}<span class="grow"><span class="ex-name">${esc(shortName(e.id))}</span><span class="ex-last">${!p ? 'Ingen tidligere sett' : open ? 'Sist ' + longDate(p.date, S.today) : 'Sist: ' + setsText(p.sets, x.kind)}</span></span><span class="ex-n${!d && act < 0 ? ' all' : ''}">${d ? real.length + ' sett' : n + '/' + real.length}</span></button>
    ${open ? `<div class="sets"><div class="set-h"><span>Sett</span><span>Forrige</span><span>Nå</span></div>${sets}<div class="two6 three"><button class="txt" data-act="add-set:${i}">Legg til sett</button><button class="txt dim2" data-act="rem-set:${i}">${e.sets.length > 1 ? 'Fjern sett' : 'Fjern øvelse'}</button><button class="txt dim2" data-act="more:${i}" aria-label="Mer om ${esc(x.name)}">Mer</button></div></div>` : ''}</div>`;
  }).join('');
  const until = S.session && !d && !S.picking ? S.session.restUntil : 0, rest = until > Date.now();
  return `<div class="full log rise" data-key="${d ? 'draft' : 'session'}"${d ? (d.dirty ? '' : ' data-exit="close-draft"') : ' data-exit="minimize"'}>
  <div class="bar44">${d ? round('close-draft', 'Lukk', D.close, 's2') : round('minimize', 'Minimer økten', D.down, 's2')}<div class="mid"><div class="s-name">${esc(b.name)}</div><div class="s-time"${d ? '' : ' data-clock'}>${d ? longDate(b.date, S.today) : clock((Date.now() - (S.session?.start ?? 0)) / 1000)}</div></div><button class="round ac" data-act="finish" aria-label="${d ? 'Lagre økten' : 'Fullfør økten'}">${line(D.check, 22, 3)}</button></div>
  <div class="prog"><div style="width:${tot ? done / tot * 100 : 0}%"></div></div>
  <div class="log-body">${d ? `<div class="two"><label class="name">Navn<input data-input="draft:name" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(d.name)}"></label><label class="name">Dato<input type="date" data-input="draft:date" max="${S.today}" value="${d.date}"></label></div><div class="card mins"><b>Varighet <span class="dim">min</span></b>${stepper('min', 'minutes', d.minutes, 'Varighet i minutter', 'Kortere', 'Lengre', 'numeric')}</div>` : ''}${cards}
  <button class="add-ex" data-act="picker">Legg til øvelse</button>${noteField('note', b.note)}${!d || d.editId ? `<button class="danger" data-act="${d ? 'delete:' + d.editId : 'discard'}">${d ? 'Slett økten' : 'Forkast økten'}</button>` : ''}</div>
  ${rest ? `<div class="rest"><i data-rest-line style="transform:scaleX(${Math.min(1, (until - Date.now()) / (S.session?.restMs || 90000)).toFixed(4)})"></i><span>Pause</span><b data-rest>${clock(Math.ceil((until - Date.now()) / 1000))}</b><button data-act="skip">Hopp over</button></div>` : ''}
</div>`;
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
  <div class="log-body"><label class="name">Navn<input data-input="tpl-name" maxlength="30" autocomplete="off" enterkeyhint="done" value="${esc(t.name)}"></label>
  ${t.exercises.length ? `<div class="ex tpl-ex">${t.exercises.map((id, i) => `<div class="ex-line">${pic(I[id], 38)}<span class="grow">${esc(exercise(id).name)}</span><button class="step" data-act="tpl-up:${i}" aria-label="Flytt ${esc(exercise(id).name)} opp"${i ? '' : ' disabled'}>${line('M5 15l7-7 7 7')}</button><button class="step" data-act="tpl-drop:${i}" aria-label="Fjern ${esc(exercise(id).name)}">${line(D.close)}</button></div>${plan(t, id, i)}`).join('')}</div>` : ''}
  <button class="add-ex" data-act="picker">Legg til øvelse</button>${t.id ? '<button class="danger" data-act="tpl-delete">Slett fast økt</button>' : ''}</div></div>`;
}

export function picker() {
  const b = live(), chosen = S.lifts ? [] : S.tpl ? S.tpl.exercises : b?.exercises.map((e) => e.id); if (!chosen || !S.picking) return '';
  // Søk går gjennom alle øvelsene, så ingenting ser ut til å mangle. Den valgte muskelgruppa kommer først.
  const q = S.query.trim(), fav = S.muscle === 'Favoritter', from = S.swap !== null ? b?.exercises[S.swap]?.id : undefined, done = lastDone(S.log), one = !q && MUSCLES.includes(S.muscle);
  const hits = choices().filter((id) => !chosen.includes(id) && (!!q || S.muscle === 'Alle' || (fav ? isFavorite(id) : exercise(id).muscle === S.muscle)) && matches(id, q));
  const row = (/** @type {string} */ id) => { const on = isFavorite(id), n = esc(exercise(id).name), last = one && done.get(id); return `<div class="f-row"><button class="f-pick" data-act="pick:${id}"><span class="sq">${pic(I[id], 38)}</span><span class="grow f-n">${n}${last ? `<span class="s14">${when(last, S.today)}</span>` : ''}</span></button><button class="star more" data-act="page:${id}" aria-label="Om ${n}">${line('M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17M12 11v5M12 7.800v.01', 22, 1.9)}</button><button class="star${on ? ' on' : ''}" data-act="favorite:${id}" aria-pressed="${on}" aria-label="Favoritt: ${n}">${line(STAR, 24, 1.9)}</button></div>`; };
  // I én muskelgruppe står det som er gjort sist, øverst. Under kommer det som aldri er gjort, likest først når noe byttes ut.
  const sorted = one ? suggest(hits, done, from ? (id) => likeness(id, from) : undefined) : [], was = sorted.filter((id) => done.has(id)), never = sorted.filter((id) => !done.has(id));
  const part = (/** @type {string} */ title, /** @type {string[]} */ l) => (l.length ? `<h3>${title}</h3>${l.map(row).join('')}` : '');
  const groups = one ? part('Gjort før', was) + part(was.length ? 'Ikke gjort før' : S.muscle, never) : [...new Set([...MUSCLES.filter((m) => m === S.muscle), ...MUSCLES, ''])].map((m) => part(m || 'Annet', hits.filter((id) => (exercise(id).muscle || '') === m))).join('');
  const title = S.lifts ? 'Favoritter' : from ? `Bytt ut ${esc(shortName(from))}` : 'Velg øvelse';
  return `<div class="full pick" data-outside="close-picker"><div class="pick-in" data-close="close-picker" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p">${round('close-picker', 'Lukk', D.close, 's3')}<span class="mid t17">${title}</span></div>
  <div class="search"><input data-input="query" type="search" aria-label="Søk etter øvelse" placeholder="Søk" autocomplete="off" enterkeyhint="search" value="${esc(S.query)}"></div>
  <div class="chips">${[...(S.lifts ? [] : ['Favoritter']), 'Alle', ...MUSCLES].map((m) => `<button class="chip${m === S.muscle ? ' on' : ''}" data-act="muscle:${m}" aria-pressed="${m === S.muscle}">${m}</button>`).join('')}</div>
  <div class="found" data-key="${S.muscle}">${groups || `<div class="none">${fav && !q ? 'Ingen favoritter' : 'Ingen treff'}</div>`}<button class="add-ex" data-act="make:">Lag egen øvelse</button></div></div></div>`;
}

/** Valg for én øvelse i økten. */
function more() {
  const b = live(), i = S.more, e = b && i !== null ? b.exercises[i] : null; if (!b || !e || i === null) return '';
  const rest = restOf(e.id), btn = (/** @type {string} */ act, /** @type {string} */ l, off = false) => `<button data-act="${act}"${off ? ' disabled' : ''}>${l}</button>`;
  return sheet(esc(shortName(e.id)), `Øvelse ${i + 1} av ${b.exercises.length}`, 'close-more', `${S.draft ? '' : `<div class="opt rest-set"><b class="grow">Pause</b><button class="step" data-act="rest:-1" aria-label="Kortere pause">${line(D.minus)}</button><span>${rest ? clock(rest) : 'Ingen'}</span><button class="step" data-act="rest:1" aria-label="Lengre pause">${line(D.plus)}</button></div>`}
  <div class="acts">${btn('page:' + e.id, 'Om øvelsen')}${btn('warm-add', 'Legg til oppvarmingssett')}${e.sets.some((s) => s.warm) && e.sets.length > 1 ? btn('warm-drop', 'Fjern oppvarmingssett') : ''}${btn('swap', 'Bytt øvelse')}${btn('move:-1', 'Flytt opp', !i)}${btn('move:1', 'Flytt ned', i === b.exercises.length - 1)}</div><button class="danger" data-act="drop-exercise">Fjern øvelse</button>`, 'form');
}
/** Kort om målingene i Trender. @type {[string, string, string][]} */
const ABOUT = [
  ['Hvilepuls', 'stress', 'Pulsen når kroppen er helt i ro. Den synker gjerne når kondisen blir bedre. Er den høyere enn vanlig i flere dager, kan du være sliten eller i ferd med å bli syk.'],
  ['HRV', 'sleep', 'Hvor mye tiden mellom hjerteslagene varierer. Høyere enn vanlig tyder på at du er uthvilt. Hard trening, dårlig søvn og stress gir lavere tall.'],
];
export function sheets() {
  if (S.more !== null) return more();
  if (S.own) return own();
  if (S.explain === 'sett') return sheet('Hvordan settene telles', '', 'close-explain', '<p class="about1">Et sett teller som 1 for primære muskler og ½ for sekundære. Fire sett benkpress gir 4 til bryst og 2 til triceps. Oppvarming teller ikke.</p>', 'form');
  if (S.explain) return sheet('Trender', '', 'close-explain', `<div class="about">${ABOUT.map(([t, c, s]) => `<div><b class="${c}">${t}</b><p>${s}</p></div>`).join('')}</div><p class="s14">Tallene er snitt for siste uke, og måles når du sover minst fem timer med klokka på. Sammenlign med deg selv, ikke med andre.</p>`, 'form');
  const n = S.rename;
  if (n) { const app = n.what === 'exercise' ? EXERCISES[n.id]?.name ?? '' : ''; return sheet('Endre navn', app && app !== exercise(n.id).name ? esc(app) : '', 'rename-close', `<label>Navn<input data-input="rename" maxlength="${n.what === 'workout' ? 60 : 40}" autocomplete="off" enterkeyhint="done" placeholder="${esc(app)}" value="${esc(n.name)}"></label><button class="main b52" data-act="rename-save"${n.name.trim() || app ? '' : ' disabled'}>Lagre</button>`, 'form'); }
  if (S.adding) {
    /** @param {string} l @param {string} sub @param {string} type @param {string} icon @param {string} act */
    const o = (l, sub, type, icon, act) => `<button class="opt t-${type}" data-act="${act}">${fig(I[icon])}<span><b>${esc(l)}</b><span class="s14">${sub}</span></span></button>`;
    return sheet('Legg til økt', dayDate(S.day, S.today), 'close-add', activeTemplates().map((t) => o(t.name, 'Styrke', 'styrke', templateIcon(t), 'add-strength:' + t.id)).join('') + o('Tom styrkeøkt', 'Velg øvelser selv', 'styrke', 'curl', 'add-strength:') + o('Løping', 'Distanse og tid', 'lop', 'lop', 'add-cardio:lop') + o('Annet', 'Ski, sykling og lignende', 'annet', 'ski', 'add-cardio:annet'), '');
  }
  if (S.planAdd) {
    /** @param {string} l @param {string} sub @param {string} type @param {string} icon @param {string} act */
    const o = (l, sub, type, icon, act) => `<button class="opt t-${type}" data-act="${act}">${fig(I[icon])}<span><b>${esc(l)}</b><span class="s14">${sub}</span></span></button>`;
    return sheet('Planlegg økt', dayDate(S.planAdd, S.today), 'plan-add-close', activeTemplates().map((t) => o(t.name, 'Fast økt', 'styrke', templateIcon(t), 'plan-new:styrke:' + t.id)).join('') + o('Styrkeøkt', 'Skriv selv hva', 'styrke', 'curl', 'plan-new:styrke:') + o('Løping', 'Rolig, langtur eller intervaller', 'lop', 'lop', 'plan-new:lop:') + o('Annet', 'Ski, sykling og lignende', 'annet', 'ski', 'plan-new:annet:'), '');
  }
  const p = S.planForm;
  if (p) return sheet(p.id ? 'Planlagt økt' : 'Planlegg økt', dayDate(p.date, S.today), 'plan-form-close', `${p.templateId ? '' : `<label>Navn<input data-input="plan:name" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(p.name)}"></label>`}<label>Beskrivelse (valgfritt)<input data-input="plan:detail" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="${p.type === 'lop' ? '6 km rolig' : ''}" value="${esc(p.detail)}"></label><label>Dato<input type="date" data-input="plan:date" value="${p.date}"></label>${p.date >= S.today && planClashes(p).has(p.id) ? CLASH : ''}<button class="main b52" data-act="plan-save"${p.name.trim() ? '' : ' disabled'}>Lagre</button>${p.id ? '<button class="danger" data-act="plan-drop">Fjern fra planen</button>' : ''}`, 'form');
  const f = S.form; if (!f) return '';
  /** @param {string} l @param {'name'|'km'|'min'} k @param {string} mode */
  const field = (l, k, mode) => `<label>${l}<input data-input="form:${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" maxlength="${k === 'name' ? 60 : 7}" value="${esc(f[k])}"></label>`;
  return sheet(f.id ? 'Rediger økt' : 'Legg til økt', longDate(f.date, S.today), 'close-form', field('Navn', 'name', 'text') + `<label>Dato<input type="date" data-input="form:date" max="${S.today}" value="${f.date}"></label>` + field(f.type === 'annet' ? 'Distanse i km (valgfritt)' : 'Distanse i km', 'km', 'decimal') + field('Tid i minutter', 'min', 'numeric') + noteField('form:note', f.note) + `<button class="main b52" data-act="save-form"${validForm(f) ? '' : ' disabled'}>Lagre</button>${f.id ? `<button class="danger" data-act="delete:${f.id}">Slett økten</button>` : ''}`, 'form');
}
export function ask() {
  const a = S.ask; if (!a) return '';
  return `<div class="shade pad" data-outside="no"><div class="ask" role="alertdialog" aria-modal="true" aria-label="${esc(a.title)}"><div class="ask-t">${esc(a.title)}</div><button class="main b52${a.bad ? ' bad' : ''}" data-act="yes">${a.yes}</button><button class="no-btn" data-act="no">${a.no}</button></div></div>`;
}
export function mini() {
  const s = S.session; if (!s || !s.min) return '';
  const e = s.exercises.find((x) => x.sets.some((y) => !y.done));
  return `<button class="mini" data-act="expand" aria-label="Åpne økten"><span class="grow"><b>${esc(s.name)}</b><span class="s14m">${e ? esc(shortName(e.id)) + (e.sets.find((y) => !y.done)?.warm ? ', oppvarming' : ', sett ' + (working(e.sets).findIndex((y) => !y.done) + 1)) : s.exercises.length ? 'Klar til å fullføres' : 'Ingen øvelser ennå'}</span></span><span class="mini-t" data-clock>${clock((Date.now() - s.start) / 1000)}</span></button>`;
}
