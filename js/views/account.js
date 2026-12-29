// Arket for bruker: registrering, innlogging og profil.
import { S } from '../state.js';
import { AVATARS } from '../data/avatars.js';
import { dateKey, shortDate, timeOf } from '../dates.js';
import { getStatus } from '../sync/sync.js';
import { D, esc, round } from './ui.js';
import { watchRow } from './watch.js';
import { pauseAlert } from '../pause.js';

const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
/** @param {string} paths @param {number} size */
const draw = (paths, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const PERSON = '<circle cx="12" cy="8.5" r="4"/><path d="M4.500 20a7.500 7.500 0 0 1 15 0"/>', CAMERA = '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4Z"/><circle cx="12" cy="13" r="3.200"/>';
/** @param {string|undefined} v @param {number} size */
const face = (v, size) => (PHOTO.test(v || '') ? `<img src="${v}" alt="">` : draw(AVATARS[v || '']?.svg ?? PERSON, size));
/** Knappen øverst på Oversikt. */
export const me = () => `<button class="me" data-act="account" aria-label="Bruker">${face(S.profile?.avatar, 24)}</button>`;

function saved() {
  const { phase, syncedAt, waiting } = getStatus(), left = waiting ? ` ${waiting} ${waiting === 1 ? 'endring' : 'endringer'} venter.` : '';
  if (phase === 'syncing') return 'Lagrer …';
  if (phase === 'offline') return 'Får ikke kontakt.' + left;
  if (phase === 'error') return 'Siste lagring feilet.' + left;
  if (!syncedAt) return 'Ikke sikkerhetskopiert ennå';
  const day = dateKey(syncedAt);
  return `Sikkerhetskopiert ${day === dateKey() ? '' : shortDate(day) + ' '}kl. ${timeOf(syncedAt)}`;
}
const PRIVACY = '<a class="link" href="personvern/" target="_blank" rel="noopener">Personvern</a>';
/** @param {string} label @param {string} name @param {string} attrs @param {string} [value] */
const field = (label, name, attrs, value = '') => `<label>${label}<input data-free name="${name}" ${attrs} value="${esc(value)}"></label>`;
/** Av til man slår det på. */
function pauseRow() {
  const p = pauseAlert();
  return `<button class="opt" type="button" role="switch" aria-checked="${p.on}" data-act="pause-alert"${p.busy ? ' disabled' : ''}><span class="grow"><b>Varsel når pausen er over</b><span class="s14">${p.error ? `<span role="alert">${p.error}</span>` : 'Når Trainr ikke er åpen'}</span></span><span class="switch${p.on ? ' on' : ''}"></span></button>`;
}
/** Spørsmålet om varselet, første gang man er logget inn på telefonen. */
export function pauseAsk() {
  if (!S.pauseAsk) return '';
  const { busy, error } = pauseAlert(), title = 'Varsel når pausen er over?';
  return `<div class="shade" data-outside="pause-no"><div class="sheet form" data-close="pause-no" role="dialog" aria-modal="true" aria-label="${title}"><div class="bar44 p0">${round('pause-no', 'Lukk', D.close, 's3')}<span class="mid t17">${title}</span></div>
  <p>Er du i en annen app når pausen er over, sier telefonen fra. Det kan endres under Bruker.</p>${error ? `<p class="form-error" role="alert">${error}</p>` : ''}
  <button class="main b52" data-act="pause-yes"${busy ? ' disabled' : ''}>Ja, varsle meg</button><button class="no-btn" data-act="pause-no">Nei takk</button></div></div>`;
}
export function account() {
  const a = S.account; if (!a) return '';
  const st = getStatus(), profile = a.view === 'profile' || a.view === 'signup', p = S.profile;
  const title = { start: 'Bruker', signup: 'Registrer deg', login: 'Logg inn', profile: p?.firstName || 'Profil' }[a.view];
  const own = PHOTO.test(a.avatar);
  const pick = () => `<div class="avatars" role="group" aria-label="Avatar">${Object.entries(AVATARS).map(([k, x]) => `<button type="button" class="${k === a.avatar ? 'on' : ''}" data-act="avatar:${k}" aria-pressed="${k === a.avatar}" aria-label="${x.label}">${draw(x.svg, 34)}</button>`).join('')}<label class="${own ? 'on' : ''}" aria-label="Eget bilde">${own ? face(a.avatar, 34) : draw(CAMERA, 28)}<input data-free data-photo type="file" accept="image/*"></label></div>`;
  const names = () => `<div class="two">${field('Fornavn', 'firstName', 'maxlength="40" autocomplete="given-name"', p?.firstName)}${field('Etternavn', 'lastName', 'maxlength="60" autocomplete="family-name"', p?.lastName)}</div>`;
  const login = () => field('E-post', 'email', 'type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false"', st.email || '') + field('Passord', 'password', `type="password" autocomplete="${a.view === 'signup' ? 'new-password" placeholder="Minst 8 tegn' : 'current-password'}"`);
  const button = a.copy ? 'Kopier og fortsett' : a.view === 'profile' ? 'Lagre' : title;
  const body = a.view === 'start'
    ? (st.configured ? '<p>Med en bruker blir øktene sikkerhetskopiert, og du har dem med deg hvis du bytter telefon.</p><button class="main b52" data-act="account-view:signup">Registrer deg</button><button class="no-btn" data-act="account-view:login">Logg inn</button><button class="link" data-act="intro">Gjennomgang av appen</button>' + PRIVACY : '<p>Innlogging er ikke koblet til ennå.</p>')
    : `<form data-key="${a.view}" data-form novalidate>${profile ? pick() + names() : ''}${a.view === 'profile' ? watchRow() + pauseRow() : ''}${a.view === 'profile' ? '' : login()}<p class="form-error" role="alert">${esc(a.error)}</p><button class="main b52" type="submit"${a.busy ? ' disabled' : ''}>${button}</button>${a.view === 'profile' ? '<button class="link" type="button" data-act="intro">Gjennomgang av appen</button>' + PRIVACY + '<button class="danger" type="button" data-act="log-out">Logg ut</button>' : `<button class="link" type="button" data-act="account-view:${a.view === 'signup' ? 'login' : 'signup'}">${a.view === 'signup' ? 'Jeg har bruker' : 'Registrer deg'}</button>`}</form>`;
  return `<div class="shade" data-outside="account-close"><div class="sheet form" data-close="account-close" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="bar44 p0">${round('account-close', 'Lukk', D.close, 's3')}<div class="mid"><div class="t17">${esc(title)}</div>${a.view === 'profile' ? `<div class="s14">${esc(st.email)}</div><div class="s14">${saved()}</div>` : ''}</div></div>${body}</div></div>`;
}
