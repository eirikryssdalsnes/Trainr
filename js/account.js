// Registrering, innlogging og profil.
import { S, redraw, reload } from './state.js';
import * as db from './db.js';
import * as api from './sync/api.js';
import * as sync from './sync/sync.js';
import { stopPauseAlert } from './pause.js';
/** @typedef {{firstName:string, lastName:string, avatar:string}} Profile */

const MIN = 8;
/** @type {Record<string, string>} */
const ERRORS = {
  signup_disabled: 'Det er stengt for nye brukere.', user_already_exists: 'E-posten er i bruk. Logg inn i stedet.', email_exists: 'E-posten er i bruk. Logg inn i stedet.',
  weak_password: 'Passordet er for enkelt. Prøv et lengre.', email_address_invalid: 'E-postadressen kan ikke brukes.', validation_failed: 'E-postadressen er ikke gyldig.',
  email_not_confirmed: 'Bekreft e-posten først. Du har fått en lenke.', invalid_credentials: 'Feil e-post eller passord.',
  email_address_not_authorized: 'E-posten må bekreftes, men kan ikke sendes. Slå av «Confirm email» i Supabase.', over_email_send_rate_limit: 'For mange forsøk. Prøv igjen om en time.',
};
/** @param {unknown} e */
function message(e) {
  if (!(e instanceof api.ApiError)) return e instanceof Error ? e.message : 'Det virker ikke nå. Prøv igjen senere.';
  if (e.code && ERRORS[e.code]) return ERRORS[e.code];
  return e.status === 0 ? 'Får ikke kontakt. Sjekk nettet og prøv igjen.' : e.status === 400 ? 'Feil e-post eller passord.' : e.status === 429 ? 'For mange forsøk. Vent litt og prøv igjen.' : 'Det virker ikke nå. Prøv igjen senere.';
}
/** Økten som venter på at man bekrefter å bruke data fra en annen bruker. @type {import('./sync/api.js').Auth|null} */
let asked = null;

/** @param {'start'|'signup'|'login'|'profile'} view */
export function show(view) { asked = null; S.account = { view, avatar: S.profile?.avatar || 'katt', busy: false, error: '', copy: false }; redraw(); }
export const open = () => show(sync.getStatus().signedIn ? 'profile' : sync.getStatus().phase === 'expired' ? 'login' : 'start');
export const close = () => { S.account = null; asked = null; redraw(); };
/** @param {string} avatar */
export const setAvatar = (avatar) => { if (S.account) { S.account.avatar = avatar; redraw(); } };
/** @param {string} text */
export const setError = (text) => { if (S.account && S.account.error !== text) { S.account.error = text; redraw(); } };
/** En annen e-post er en annen bruker, så bekreftelsen gjelder ikke lenger. */
export const edited = () => { asked = null; if (S.account?.copy) S.account.copy = false; setError(''); };

/** @param {FormData} f @returns {Profile} */
function readProfile(f) {
  const p = { firstName: String(f.get('firstName') || '').trim(), lastName: String(f.get('lastName') || '').trim(), avatar: S.account?.avatar || 'katt' };
  if (!p.firstName) throw new Error('Skriv fornavnet ditt.');
  return p;
}
/** @param {FormData} f */
export async function submit(f) {
  const a = S.account; if (!a || a.busy) return;
  a.busy = true; a.error = ''; redraw();
  try {
    const profile = a.view === 'login' ? null : readProfile(f);
    if (a.view !== 'profile') {
      const email = String(f.get('email') || '').trim(), password = String(f.get('password') || '');
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Skriv e-postadressen din.');
      if (!password) throw new Error('Skriv passordet.');
      if (a.view === 'signup' && password.length < MIN) throw new Error(`Passordet må ha minst ${MIN} tegn.`);
      const auth = asked ?? (a.view === 'login' ? await api.signIn(email, password) : await api.signUp(email, password));
      if (!auth) { if (profile) await db.saveDoc('profile', profile); await reload(); show('login'); return setError(`Bekreft e-posten sendt til ${email}, og logg inn.`); }
      if (!asked && await sync.belongsToOther(auth.userId)) { asked = auth; a.copy = true; throw new Error('Øktene på telefonen hører til en annen bruker. Går du videre, kopieres de til denne.'); }
      await sync.connect(auth);
    }
    if (profile) { await db.saveDoc('profile', profile); await reload(); }
    if (S.account === a) close();
    sync.sync();
  } catch (e) { a.busy = false; a.error = message(e); redraw(); }
}
export async function logOut() { close(); await stopPauseAlert(); await sync.signOut(); }

/** Beskjærer et bilde til et lite kvadrat. @param {File} file */
export async function photo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 160;
    c.getContext('2d')?.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 160, 160);
    for (let q = 0.85; q > 0.1; q -= 0.15) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 14000) return setAvatar(d); } // en post kan være på 20 000 tegn
    throw new Error();
  } catch { setError('Bildet kunne ikke brukes. Prøv et annet.'); } finally { URL.revokeObjectURL(url); }
}
