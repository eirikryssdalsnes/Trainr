// Øktdetaljer, logging, ark og bekreftelser.
import { S, activeTemplates, isFavorite, live, templateIcon, validTemplate, validForm, validSet } from '../state.js';
import { previous, volume } from '../calc.js';
import { DAYS, dayDate, longDate, timeOf, weekday } from '../dates.js';
import { I } from '../data/icons.js';
import { EXERCISES, MUSCLES, exercise } from '../data/program.js';
import { clock, parse } from '../format.js';
import { D, esc, headline, line, num, pic, round, setCount, setsText, workoutIcon } from './ui.js';

/** Puls gjennom økten, som i prototypen. @param {import('../calc.js').Workout} w */
function heart(w) {
  if (!w.hr || w.hr.length < 3) return '';
  const v = w.hr.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), end = Math.max(w.durationSec, w.hr[w.hr.length - 1][0]);
  const d = w.hr.map(([s, b]) => `M${(4 + s / end * 350).toFixed(1)} ${(90 - (b - lo) / (hi - lo || 1) * 84).toFixed(1)}h.01`).join('');
  return `<div class="line"><div class="spread"><span>Puls</span><span class="s14">${lo}–${hi}</span></div><svg class="hr" width="100%" viewBox="0 0 358 96" role="img" aria-label="Puls gjennom økten, fra ${lo} til ${hi}"><path d="M.5 0V96M119 0V96M238 0V96M357 0V96" stroke="var(--s2)"></path><path d="${d}" stroke="var(--str)" stroke-width="4.2" stroke-linecap="round"></path></svg></div>`;
}
export function detail() {
  const w = S.log.find((x) => x.id === S.detail); if (!w) return '';
  const [big, unit] = headline(w), min = Math.max(1, Math.round(w.durationSec / 60)), st = w.type === 'styrke';
  /** @param {string} l @param {string|number} v @param {string} [u] @param {string} [c] */
  const stat = (l, v, u = '', c = '') => `<div><span>${l}</span><b class="${c}">${v}<small>${u}</small></b></div>`;
  const stats = [w.start ? stat('Tid', clock(w.durationSec)) : stat('Tid', min, 'MIN')];
  if (st && w.exercises.length) stats.push(...(volume(w.exercises) ? [stat('Volum', big, unit, 'type')] : []), stat('Sett', setCount(w)));
  else if (w.km) stats.push(stat('Distanse', big, unit, 'type'), stat('Tempo', clock(Math.round(w.durationSec / w.km)), '/KM'));
  if (w.avgHr) stats.push(stat('Snittpuls', w.avgHr, 'BPM', 'stress'));
  const from = w.localStart || (w.start ? timeOf(w.start) : ''), to = from && timeOf(Date.UTC(2026, 0, 1, +from.slice(0, 2) - 1, +from.slice(3)) + w.durationSec * 1000);
  const time = from ? ` ${from}–${to}` : ', logget manuelt';
  return `<div class="full detail t-${w.type}" data-key="${w.id}">
  <div class="bar84">${round('close-detail', 'Tilbake', D.left)}<span class="mid">${longDate(w.date, S.today)}</span><button class="pill" data-act="edit:${w.id}">Rediger</button></div>
  <div class="d-head"><span class="disc big">${pic(workoutIcon(w), 48)}</span><div class="grow"><h1>${esc(w.name)}</h1><div class="dim15">${DAYS[weekday(w.date)]}${time}</div></div></div>
  <div class="d-stats line">${stats.join('')}</div>
  ${heart(w)}${st && w.exercises.length ? `<div class="line"><h2>Øvelser</h2>${w.exercises.map((e) => `<div class="ex-line d">${pic(I[e.id], 38)}<span class="grow">${esc(exercise(e.id).name)}</span><span class="sub2">${setsText(e.sets, exercise(e.id).kind)}</span></div>`).join('')}</div>` : ''}</div>`;
}

/** @param {string} act @param {string} field @param {string|number} v @param {string} label @param {string} less @param {string} more @param {string} mode */
const stepper = (act, field, v, label, less, more, mode) => `<button class="step" data-act="${act}:-1" aria-label="${less}">−</button><input class="${String(v).length > 4 ? 'long' : ''}" data-input="${field}" aria-label="${label}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" maxlength="7" placeholder="–" value="${esc(v)}"><button class="step" data-act="${act}:1" aria-label="${more}">+</button>`;
const show = (/** @type {string|number|null} */ v) => (v === null ? '' : typeof v === 'number' ? num(v) : v);

export function logging() {
  const b = live(); if (!b) return '';
  const d = S.draft, tot = b.exercises.reduce((a, e) => a + e.sets.length, 0), done = b.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const cards = b.exercises.map((e, i) => {
    const x = exercise(e.id), time = x.kind === 'time', open = b.open === i, p = previous(S.log, e.id, b.date, d?.editId), n = e.sets.filter((s) => s.done).length, act = e.sets.findIndex((s) => !s.done);
    const sets = !open ? '' : e.sets.map((s, j) => {
      const q = p?.sets[j], active = d ? d.sel?.[0] === i && d.sel[1] === j : j === act;
      if (active) return `<div class="set-on" data-key="on${j}"><div class="spread set-top"><span>Sett ${j + 1}</span><span>${q ? `Forrige: ${setsText([q], x.kind)}` : 'Ikke gjort før'}</span></div><div class="set-in${time ? ' one' : ''}">${time ? '' : `<div><div class="lab">${x.kind ? 'Ekstra kg' : 'Kg'}</div><div class="stepper">${stepper(`step:kg:${i}:${j}`, `kg:${i}:${j}`, show(s.kg), x.kind ? 'Ekstra kg' : 'Kg', 'Mindre vekt', 'Mer vekt', 'decimal')}</div></div>`}<div><div class="lab">${time ? 'Sekunder' : 'Reps'}</div><div class="stepper">${stepper(`step:reps:${i}:${j}`, `reps:${i}:${j}`, show(s.reps), time ? 'Sekunder' : 'Reps', time ? 'Kortere tid' : 'Færre reps', time ? 'Lengre tid' : 'Flere reps', 'numeric')}</div></div></div><button class="main" data-act="done:${i}:${j}"${validSet(s) ? '' : ' disabled'}>${d ? 'Ferdig' : 'Sett fullført'}</button></div>`;
      const now = validSet(s) ? setsText([{ kg: Number(parse(s.kg)), reps: Number(parse(s.reps)) }], x.kind) : `${parse(s.kg) === null ? '–' : num(Number(parse(s.kg)))} kg × ${show(s.reps) || '–'}`;
      return `<button class="set${s.done ? ' ok' : ''}" data-key="s${j}" data-act="set:${i}:${j}" aria-label="Sett ${j + 1}, ${now}${s.done || d ? '. Trykk for å endre' : ''}"><span class="no">${j + 1}</span><span class="prev">${q ? setsText([q], x.kind).replace(' kg', '') : '–'}</span><span class="now">${now}</span><span class="ring">${line(D.check, 14, 4)}</span></button>`;
    }).join('');
    return `<div class="ex" data-key="${e.id}"><button class="ex-top" data-act="exercise:${i}" aria-expanded="${open}">${pic(I[e.id], 38)}<span class="grow"><span class="ex-name">${esc(x.name)}</span><span class="ex-last">${!p ? 'Ingen tidligere sett' : open ? 'Sist ' + longDate(p.date, S.today) : 'Sist: ' + setsText(p.sets, x.kind)}</span></span><span class="ex-n${!d && act < 0 ? ' all' : ''}">${d ? e.sets.length + ' sett' : n + '/' + e.sets.length}</span></button>
    ${open ? `<div class="sets"><div class="set-h"><span>Sett</span><span>Forrige</span><span>Nå</span></div>${sets}<div class="two6"><button class="txt" data-act="add-set:${i}">Legg til sett</button><button class="txt dim2" data-act="rem-set:${i}">${e.sets.length > 1 ? 'Fjern sett' : 'Fjern øvelse'}</button></div></div>` : ''}</div>`;
  }).join('');
  const until = S.session && !d && !S.picking ? S.session.restUntil : 0, rest = until > Date.now();
  return `<div class="full log" data-key="${d ? 'draft' : 'session'}">
  <div class="bar44">${d ? round('close-draft', 'Lukk', D.close, 's2') : round('minimize', 'Minimer økten', D.down, 's2')}<div class="mid"><div class="s-name">${esc(b.name)}</div><div class="s-time"${d ? '' : ' data-clock'}>${d ? longDate(b.date, S.today) : clock((Date.now() - (S.session?.start ?? 0)) / 1000)}</div></div><button class="round ac" data-act="finish" aria-label="${d ? 'Lagre økten' : 'Fullfør økten'}">${line(D.check, 22, 3)}</button></div>
  <div class="prog"><div style="width:${tot ? done / tot * 100 : 0}%"></div></div>
  <div class="log-body">${d ? `<div class="card mins"><b>Varighet <span class="dim">min</span></b>${stepper('min', 'minutes', d.minutes, 'Varighet i minutter', 'Kortere', 'Lengre', 'numeric')}</div>` : ''}${cards}
  <button class="add-ex" data-act="picker">Legg til øvelse</button>${!d || d.editId ? `<button class="danger" data-act="${d ? 'delete:' + d.editId : 'discard'}">${d ? 'Slett økten' : 'Forkast økten'}</button>` : ''}</div>
  ${rest ? `<div class="rest"><span>Pause</span><b data-rest>${clock(Math.ceil((until - Date.now()) / 1000))}</b><button data-act="skip">Hopp over</button></div>` : ''}
</div>`;
}

export function template() {
  const t = S.tpl; if (!t) return '';
  return `<div class="full log" data-key="tpl"><div class="bar44">${round('tpl-close', 'Lukk', D.close, 's2')}<div class="mid t17">${t.id ? 'Rediger fast økt' : 'Ny fast økt'}</div><button class="round ac" data-act="tpl-save" aria-label="Lagre"${validTemplate() ? '' : ' disabled'}>${line(D.check, 22, 3)}</button></div>
  <div class="log-body"><label class="name">Navn<input data-input="tpl-name" maxlength="30" autocomplete="off" enterkeyhint="done" value="${esc(t.name)}"></label>
  ${t.exercises.length ? `<div class="ex tpl-ex">${t.exercises.map((id, i) => `<div class="ex-line">${pic(I[id], 38)}<span class="grow">${esc(exercise(id).name)}</span><button class="step" data-act="tpl-up:${i}" aria-label="Flytt ${esc(exercise(id).name)} opp"${i ? '' : ' disabled'}>${line('M5 15l7-7 7 7')}</button><button class="step" data-act="tpl-drop:${i}" aria-label="Fjern ${esc(exercise(id).name)}">${line(D.close)}</button></div>`).join('')}</div>` : ''}
  <button class="add-ex" data-act="picker">Legg til øvelse</button>${t.id ? '<button class="danger" data-act="tpl-delete">Slett fast økt</button>' : ''}</div></div>`;
}

export function picker() {
  const chosen = S.tpl ? S.tpl.exercises : live()?.exercises.map((e) => e.id); if (!chosen || !S.picking) return '';
  // Søk går gjennom alle øvelsene når favorittene vises, så ingenting ser ut til å mangle.
  const words = S.query.toLowerCase().split(/[\s-]+/).filter(Boolean), fav = S.muscle === 'Favoritter';
  const hits = Object.keys(EXERCISES).filter((id) => { const x = EXERCISES[id], text = `${x.name} ${x.also || ''}`.toLowerCase(); return !chosen.includes(id) && (fav ? words.length > 0 || isFavorite(id) : S.muscle === 'Alle' || x.muscle === S.muscle) && words.every((w) => text.includes(w)); });
  const star = 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z';
  const row = (/** @type {string} */ id) => { const on = isFavorite(id); return `<div class="f-row"><button class="f-pick" data-act="pick:${id}"><span class="sq">${pic(I[id], 38)}</span><span class="grow f-n">${esc(EXERCISES[id].name)}</span></button><button class="star${on ? ' on' : ''}" data-act="favorite:${id}" aria-pressed="${on}" aria-label="Favoritt: ${esc(EXERCISES[id].name)}">${line(star, 24, 1.9)}</button></div>`; };
  const groups = MUSCLES.map((m) => { const h = hits.filter((id) => EXERCISES[id].muscle === m); return h.length ? `<h3>${m}</h3>${h.map(row).join('')}` : ''; }).join('');
  return `<div class="full pick" role="dialog" aria-modal="true" aria-label="Velg øvelse"><div class="pick-in"><div class="bar44 p">${round('close-picker', 'Lukk', D.close, 's3')}<span class="mid t17">Velg øvelse</span></div>
  <div class="search"><input data-input="query" type="search" aria-label="Søk etter øvelse" placeholder="Søk" autocomplete="off" enterkeyhint="search" value="${esc(S.query)}"></div>
  <div class="chips">${['Favoritter', 'Alle', ...MUSCLES].map((m) => `<button class="chip${m === S.muscle ? ' on' : ''}" data-act="muscle:${m}" aria-pressed="${m === S.muscle}">${m}</button>`).join('')}</div>
  <div class="found" data-key="${S.muscle}">${groups || `<div class="none">${fav && !words.length ? 'Ingen favoritter' : 'Ingen treff'}</div>`}</div></div></div>`;
}

/** @param {string} title @param {string} sub @param {string} close @param {string} body @param {string} cls */
const sheet = (title, sub, close, body, cls) => `<div class="shade" data-outside="${close}"><div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p0">${round(close, 'Lukk', D.close, 's3')}<div class="mid"><div class="t17">${title}</div><div class="s14">${sub}</div></div></div>${body}</div></div>`;
export function sheets() {
  if (S.adding) {
    /** @param {string} l @param {string} sub @param {string} type @param {string} icon @param {string} act */
    const o = (l, sub, type, icon, act) => `<button class="opt t-${type}" data-act="${act}"><span class="disc s42">${pic(I[icon], 34)}</span><span><b>${esc(l)}</b><span class="s14">${sub}</span></span></button>`;
    return sheet('Legg til økt', dayDate(S.day, S.today), 'close-add', activeTemplates().map((t) => o(t.name, 'Styrke', 'styrke', templateIcon(t), 'add-strength:' + t.id)).join('') + o('Tom styrkeøkt', 'Velg øvelser selv', 'styrke', 'curl', 'add-strength:') + o('Løping', 'Distanse og tid', 'lop', 'lop', 'add-cardio:lop') + o('Annet', 'Ski, sykling og lignende', 'annet', 'ski', 'add-cardio:annet'), '');
  }
  const f = S.form; if (!f) return '';
  /** @param {string} l @param {'name'|'km'|'min'} k @param {string} mode */
  const field = (l, k, mode) => `<label>${l}<input data-input="form:${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" maxlength="${k === 'name' ? 60 : 7}" value="${esc(f[k])}"></label>`;
  return sheet(f.id ? 'Rediger økt' : 'Legg til økt', longDate(f.date, S.today), 'close-form', field('Navn', 'name', 'text') + field(f.type === 'annet' ? 'Distanse i km (valgfritt)' : 'Distanse i km', 'km', 'decimal') + field('Tid i minutter', 'min', 'numeric') + `<button class="main b52" data-act="save-form"${validForm(f) ? '' : ' disabled'}>Lagre</button>${f.id ? `<button class="danger" data-act="delete:${f.id}">Slett økten</button>` : ''}`, 'form');
}
export function ask() {
  const a = S.ask; if (!a) return '';
  return `<div class="shade pad" data-outside="no"><div class="ask" role="alertdialog" aria-modal="true" aria-label="${esc(a.title)}"><div class="ask-t">${esc(a.title)}</div><button class="main b52${a.bad ? ' bad' : ''}" data-act="yes">${a.yes}</button><button class="no-btn" data-act="no">${a.no}</button></div></div>`;
}
export function mini() {
  const s = S.session; if (!s || !s.min) return '';
  const e = s.exercises.find((x) => x.sets.some((y) => !y.done));
  return `<button class="mini" data-act="expand" aria-label="Åpne økten"><span class="grow"><b>${esc(s.name)}</b><span class="s14m">${e ? esc(exercise(e.id).name) + ', sett ' + (e.sets.findIndex((y) => !y.done) + 1) : s.exercises.length ? 'Klar til å fullføres' : 'Ingen øvelser ennå'}</span></span><span class="mini-t" data-clock>${clock((Date.now() - s.start) / 1000)}</span></button>`;
}
