// Klokkevalg, veiledning per klokke og status.
import { S } from '../state.js';
import { NAMES, STEPS, closed, isBusy } from '../watch/watch.js';
import { getStatus } from '../sync/sync.js';
import { ANDROID } from '../platform.js';
import { dateKey, daysBetween, shortDate, timeOf } from '../dates.js';
import { D, esc, line, round, stack } from './ui.js';
/** @typedef {import('../watch/watch.js').Brand} Brand */

const WATCH = 'M8 7.500a5.500 5.500 0 0 1 8 0a6.500 6.500 0 0 1 0 9a5.500 5.500 0 0 1-8 0a6.500 6.500 0 0 1 0-9ZM8.800 6.500L9.500 2.500h5l.7 4M8.800 17.500l.7 4h5l.7-4M12 9.500V12l1.700 1.200', SQUARE = 'M8 6.500h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8.500 6.500l.7-4h5.600l.7 4M8.500 17.500l.7 4h5.600l.7-4M18.500 10.500v2.500', BAND = 'M8.500 8h7v8h-7ZM8.500 8V2.500h7V8M8.500 16v5.500h7V16M8.500 12h7', NONE = 'M5 19L19 5M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16Z', LOCK = 'M6.500 11h11v8.500h-11ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3';
/** @type {[Brand, string][]} */
const BRANDS = [['garmin', WATCH], ['apple', SQUARE], ['polar', WATCH], ['whoop', BAND], ['none', NONE]];

function pick() {
  return `<div class="shade" data-outside="watch-close"><div class="sheet" data-close="watch-close" role="dialog" aria-modal="true" aria-label="Hvilken klokke har du?"><div class="bar44 p0">${round('watch-close', 'Lukk', D.close, 's3')}<span class="mid t17">Hvilken klokke har du?</span></div>
  ${BRANDS.filter(([b]) => b !== 'apple' || !ANDROID).map(([b, d]) => `<button class="opt" data-act="watch-pick:${b}"><span class="w-ic">${line(d, 28, 1.9)}</span><b class="grow">${b === 'none' ? 'Ingen av disse' : NAMES[b]}</b>${S.brand === b && !S.server ? line(D.check, 20, 2.8) : ''}</button>`).join('')}</div></div>`;
}

// Tegningene. Knappen som lyser, er den man skal trykke på, og fører videre i veiledningen.
const hot = (/** @type {string} */ label, cls = '') => `<button class="m-hot ${cls}" data-act="watch-step:1">${label}</button>`;
/** @param {string} bar @param {string} body */
const phone = (bar, body) => `<div class="mock"><div class="m-phone"><div class="m-bar">${bar}</div><div class="m-body">${body}</div></div></div>`;
const web = (/** @type {string} */ body) => phone(`${line(LOCK, 13, 2.4)}connect.garmin.com`, body), field = (/** @type {string} */ l) => `<div class="m-field">${l}</div>`, bones = '<i class="m-line"></i><i class="m-line short"></i>';
/** @param {string} name */
const consent = (name) => phone(`${line(LOCK, 13, 2.4)}${name}`, `<b>Trainr vil hente</b><div class="m-row">Økter${line(D.check, 16, 3)}</div><div class="m-row">Søvn${line(D.check, 16, 3)}</div><div class="m-hot fake">Godta</div>`);
/** @param {string} app */
const flow = (app) => phone(app, `<div class="m-sync"><span class="disc big">${line(app === 'WHOOP' ? BAND : WATCH, 34, 1.9)}</span>${line('M4 12h16M14 6l6 6-6 6', 26, 2.4)}<span class="m-dev"></span></div>${bones}${hot('Synkronisert')}`);

/** @param {string} text */
const secret = (text) => `<div class="secret">${line(LOCK, 22, 2)}<span>${text}<a href="personvern/" target="_blank" rel="noopener">Personvern</a></span></div>`;
/** @typedef {{art:string, title:string, text:string, more?:string, main:string}} Step */
const next = (label = 'Neste') => `<button class="main b52" data-act="watch-step:1">${label}</button>`;
/** @param {'polar'|'whoop'} b @returns {string} */
function join(b) {
  const u = S.watchUi, c = u?.config; if (!u) return '';
  return closed(b) || (c && !c[b]) ? '<button class="main b52" disabled>Kommer snart</button>' : `<button class="main b52" data-act="watch-join"${u.busy || !c ? ' disabled' : ''}>${u.busy ? 'Kobler til …' : `Koble til ${NAMES[b]}`}</button>`;
}
/** @param {Brand} b @returns {Step[]} */
function steps(b) {
  const u = S.watchUi, busy = !!u?.busy;
  if (b === 'garmin') return [
    { art: web(`<b>Innstillinger</b>${bones}${hot('Personal API Key')}`), title: 'Garmins nettside', text: 'Trainr trenger en nøkkel fra Garmin. Den lages i nettleseren og finnes ikke i Garmin-appen. Du finner den nesten nederst i Innstillinger.', main: next() },
    { art: web(`<b>Personal API Key</b>${bones}${hot('Create Key')}`), title: 'Lag en nøkkel', text: 'Trykk på Create Key og godta vilkårene.', main: next() },
    { art: web(`<b>Expiration</b><div class="m-pills"><span>30 days</span><span>90 days</span><span>180 days</span>${hot('1 year')}</div>${bones}`), title: 'Velg ett år', text: 'Da trenger du bare å gjøre dette én gang i året. Trykk så på Create.', main: next() },
    { art: web(`<b>Your key</b>${field('k7Qx2…9fRt')}${hot('Copy')}`), title: 'Kopier nøkkelen', text: 'Garmin viser den bare én gang, så kopier hele før du lukker siden.', main: next() },
    { art: web(`<b>Garmin Connect</b>${field('E-post')}${field('Passord')}<div class="m-hot fake">Logg inn</div>`), title: 'Nå er det din tur', text: 'Åpne Garmin og logg inn med samme bruker som i Garmin-appen. Lag nøkkelen, kopier den og kom tilbake hit.', more: `<div class="opt g-tip"><span class="w-ic">${line('M4 7h16M4 12h16M4 17h16', 26, 2.2)}</span><span class="grow"><b>Havner du på forsiden?</b><span class="s14">Åpne menyen, velg Innstillinger og så Personal API Key.</span></span></div>`, main: `<a class="main b52" href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noopener noreferrer">Åpne Garmin</a><button class="no-btn" data-act="watch-step:1">Jeg har kopiert nøkkelen</button>` },
    { art: '', title: 'Lim inn nøkkelen', text: '', more: `<form data-watch data-key="key" novalidate><label class="name">Garmin-nøkkel<input data-free name="key" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"${busy ? ' disabled' : ''}></label><p class="form-error" role="alert">${esc(u?.error)}</p><button class="main b52" type="submit"${busy ? ' disabled' : ''}>${busy ? 'Kobler til …' : 'Koble til'}</button></form>${secret('Eirik kan ikke se nøkkelen din eller helsedata som søvn og hvilepuls. De lagres bare på telefonen din.')}`, main: '' },
  ];
  if (b === 'polar') return [
    { art: flow('Polar Flow'), title: 'Synk klokka først', text: 'Åpne Polar Flow og synk klokka, slik du pleier.', main: next() },
    { art: consent('flow.polar.com'), title: 'Koble til Polar', text: 'Logg inn hos Polar og godkjenn. Trainr henter økter, puls og søvn.', more: secret('Eirik kan ikke se innloggingen din eller helsedata som søvn og HRV. De lagres bare på telefonen din.'), main: join('polar') },
  ];
  if (b === 'whoop') return [
    { art: flow('WHOOP'), title: 'Synk WHOOP først', text: 'Åpne WHOOP-appen og vent til den er oppdatert.', main: next() },
    { art: consent('whoop.com'), title: 'Koble til WHOOP', text: 'Logg inn hos WHOOP og godkjenn. Trainr henter økter, søvn, HRV og hvilepuls.', more: secret('Eirik kan ikke se innloggingen din eller helsedata som søvn, HRV og hvilepuls. De lagres bare på telefonen din.'), main: join('whoop') },
  ];
  return [
    { art: `<div class="mock flat"><span class="disc big">${line(SQUARE, 34, 1.9)}</span></div>`, title: 'Du legger inn øktene selv', text: 'Apple Watch kan ikke kobles til Trainr ennå. Apple lar ikke nettapper hente data fra klokka.', main: next('Se hvordan') },
    { art: phone('Kalender', `<div class="m-days">${[21, 22, 23, 24, 25, 26, 27].map((n) => `<span class="${n === 24 ? 'on' : ''}">${n}</span>`).join('')}</div><div class="m-row"><b>Torsdag 24.</b>${hot(line(D.plus, 18, 3), 'dot')}</div>`), title: 'Trykk på pluss', text: 'Åpne Kalender, velg dagen og trykk på pluss. Velg så hva slags økt det var.', main: next() },
    { art: phone('Løpetur', `<div class="m-two">${field('5,2 km')}${field('31 min')}</div>${hot('Lagre')}`), title: 'Skriv inn tallene', text: 'Ta distanse og tid fra klokka. Tempoet regnes ut for deg.', main: next('Ferdig') },
  ];
}
function guide() {
  const u = S.watchUi, b = u?.brand; if (!u || !b) return '';
  return stack({ key: 'guide-' + b, step: u.step, count: STEPS[b], dir: u.dir ?? 0, back: 'watch-step:-1', close: 'watch-close', first: true }, (i) => {
    const s = steps(b)[i], error = i === u.step && u.error && !(b === 'garmin' && i === 5);
    return `${s.art}<div class="g-text"><h1>${s.title}</h1>${s.text ? `<p>${s.text}</p>` : ''}</div>${s.more ?? ''}${error ? `<p class="form-error" role="alert">${esc(u.error)}</p>` : ''}<div class="g-end">${s.main}</div>`;
  });
}
/** @param {number} ms */
const clockOf = (ms) => { const d = dateKey(ms); return `${d === S.today ? '' : shortDate(d) + ' '}kl. ${timeOf(ms)}`; };
function status() {
  const l = S.link, own = S.server, b = own ? 'garmin' : l?.brand; if (!b) return pick();
  const at = own ? S.health?.syncedAt : l?.syncedAt, busy = own ? getStatus().garmin === 'busy' : isBusy(), bad = own ? S.health?.error : l?.error;
  const old = !own && b === 'polar' && !l?.v4; // koblet til på Polars gamle måte
  const text = busy ? (l && !l.syncedAt ? 'Henter for første gang. La appen være åpen i et par minutter.' : 'Henter …') : bad === 'key' ? 'Tilgangen virker ikke lenger. Koble til på nytt.' : bad ? 'Siste henting feilet.' : at ? `Hentet ${clockOf(at)}` : '';
  return `<div class="shade" data-outside="watch-close"><div class="sheet" data-close="watch-close" role="dialog" aria-modal="true" aria-label="${NAMES[b]}"><div class="bar44 p0">${round('watch-close', 'Lukk', D.close, 's3')}<div class="mid"><div class="t17">${NAMES[b]}</div><div class="s14" role="status">${S.watchUi?.note ?? text}</div></div></div>
  ${(bad === 'key' || old) && !own ? `<button class="main b52" data-act="watch-pick:${b}">Koble til på nytt</button>${old && bad !== 'key' ? `<button class="no-btn" data-act="fetch-watch"${busy ? ' disabled' : ''}>Hent nå</button>` : ''}` : `<button class="main b52" data-act="fetch-watch"${busy ? ' disabled' : ''}>Hent nå</button>`}<button class="no-btn" data-act="watch-choose">${own ? 'Velg klokke' : 'Bytt klokke'}</button>${own || b === 'whoop' ? '' : `<button class="opt" data-act="weather:${S.weather ? 0 : 1}" role="switch" aria-checked="${!!S.weather}"><span class="grow"><b>Ta hensyn til været</b><span class="s14">Gjør løpeformen riktigere</span></span><i class="switch${S.weather ? ' on' : ''}"></i></button>`}${own ? '' : '<button class="danger" data-act="watch-leave">Koble fra</button>'}</div></div>`;
}
/** Spørsmålet om været. Lukkes det, er svaret nei. */
const weather = () => `<div class="shade" data-outside="watch-close"><div class="sheet form" data-close="watch-close" role="dialog" aria-modal="true" aria-label="Ta hensyn til været?"><div class="bar44 p0">${round('watch-close', 'Lukk', D.close, 's3')}<span class="mid t17">Ta hensyn til været?</span></div>
  <p>Varme gjør deg tregere. Med temperaturen blir løpeformen riktigere. Dato og omtrentlig sted for turene sendes til en værtjeneste, og høyden på fjellturer. <a href="personvern/" target="_blank" rel="noopener">Personvern</a></p>
  <button class="main b52" data-act="weather:1">Ja, gjerne</button><button class="no-btn" data-act="weather:0">Nei takk</button></div></div>`;
export const watch = () => { const v = S.watchUi?.view; return v === 'pick' ? pick() : v === 'guide' ? guide() : v === 'status' ? status() : v === 'weather' ? weather() : ''; };
/** Linjen på profilen. */
export const watchRow = () => { const b = S.server ? 'garmin' : S.link?.brand ?? S.brand, on = S.server || !!S.link; return `<button class="opt" type="button" data-act="watch"><span class="grow"><b>Klokke</b><span class="s14">${b && b !== 'none' ? NAMES[b] + (on || b === 'apple' ? '' : ', ikke koblet til') : 'Ikke valgt'}</span></span>${line(D.right, 18)}</button>`; };
/** Varsel og fot på helsesiden når klokka hentes av telefonen. */
export function watchHealth() {
  const l = S.link, b = l?.brand;
  if (!l || !b) { const n = S.brand && !['none', 'apple'].includes(S.brand) ? NAMES[S.brand] : ''; return { warn: '', foot: `${S.brand === 'apple' ? '' : n ? `${n} er ikke koblet til` : 'Ingen klokke er koblet til'}${S.brand === 'apple' || !getStatus().signedIn ? '' : `<button class="txt" data-act="${n ? `watch-pick:${S.brand}` : 'watch'}">Koble til</button>`}` }; }
  const left = l.expires ? daysBetween(S.today, l.expires) : null, busy = isBusy();
  const warn = l.error === 'key' ? `Tilgangen til ${NAMES[b]} virker ikke lenger.` : left !== null && left <= 14 ? `Garmin-nøkkelen går ut ${left <= 0 ? 'nå' : 'om ' + left + (left === 1 ? ' dag' : ' dager')}.` : '';
  return { warn: warn && `${warn}<button class="txt" data-act="watch-pick:${b}">Koble til på nytt</button>`, foot: `${l.syncedAt ? `Hentet fra ${NAMES[b]} ${clockOf(l.syncedAt)}` : ''}${l.error && l.error !== 'key' ? `<div role="alert">Fikk ikke hentet fra klokka.</div>` : ''}<button class="txt" data-act="fetch-watch"${busy ? ' disabled' : ''}>${busy ? 'Henter …' : 'Hent nå'}</button>` };
}
