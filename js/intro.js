// Tilstanden i introen. Vises én gang per telefon, og kan åpnes igjen fra Bruker.
import { S, redraw, set } from './state.js';
import * as db from './db.js';
import { num } from './format.js';
/** Forsiden og seks steg. */
export const STEPS = 7;
/** Steget med filmen av en øvelse. Den spilles bare mens steget vises. */
export const FILM = 5;
/** Eksempeluka i kalendersteget. @type {{name:string, icon:string, type?:'styrke'|'lop'|'annet', title?:string, big?:string, unit?:string}[]} */
export const days = [{ name: 'Mandag', icon: 'lop', type: 'lop', title: 'Rolig løpetur', big: '6,2', unit: 'km' }, { name: 'Tirsdag', icon: 'overkropp', type: 'styrke', title: 'Overkropp', big: '16', unit: 'sett' }, { name: 'Onsdag', icon: 'hvile' }, { name: 'Torsdag', icon: 'bein', type: 'styrke', title: 'Bein', big: '14', unit: 'sett' }, { name: 'Fredag', icon: 'hvile' }, { name: 'Lørdag', icon: 'ski', type: 'annet', title: 'Skitur', big: '14', unit: 'km' }, { name: 'Søndag', icon: 'hvile' }];
export const open = () => set({ account: null, look: 'film', intro: { step: 0, dir: 1, kg: 60, reps: 8, done: [], day: 1, plan: 0 } });
export function close() { S.intro = null; db.saveKv('introSeen', true).catch(() => {}); redraw(); }
/** Forsiden er bare en velkomst, og man går ikke tilbake til den. @param {number} n */
export function step(n) { const t = S.intro, to = (t?.step ?? 0) + n; if (!t || to < 1 || to >= STEPS) return; t.step = to; t.dir = n; redraw(); }
/** Etter et sveip er steget alt på plass, og skal ikke gli inn en gang til. @param {number} n */
export function turn(n) { step(n); if (S.intro && n > 0) { S.intro.dir = 0; redraw(); } }
/** @param {(t: NonNullable<typeof S.intro>) => void} fn */
const edit = (fn) => { if (S.intro) { fn(S.intro); redraw(); } };
/** @param {number} d */
export const kg = (d) => edit((t) => { t.kg = Math.min(200, Math.max(20, t.kg + d * 2.5)); });
/** @param {number} d */
export const reps = (d) => edit((t) => { t.reps = Math.min(30, Math.max(1, t.reps + d)); });
export const complete = () => edit((t) => { if (t.done.length < 3) t.done.push(`${num(t.kg)} kg × ${t.reps}`); });
/** @param {number} i */
export const pickDay = (i) => edit((t) => { t.day = i; });
export const plan = () => edit((t) => { t.plan = Math.min(2, t.plan + 1); });
