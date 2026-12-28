// Tilstanden i introen. Vises én gang per telefon, og kan åpnes igjen fra Bruker.
import { S, redraw, set } from './state.js';
import * as db from './db.js';
import { num } from './format.js';
/** Forsiden og fem steg. */
export const STEPS = 6;
/** Eksempeluka i kalendersteget. @type {{name:string, icon:string, type?:'styrke'|'lop'|'annet', title?:string, big?:string, unit?:string}[]} */
export const days = [{ name: 'Mandag', icon: 'lop', type: 'lop', title: 'Rolig løpetur', big: '6,2', unit: 'KM' }, { name: 'Tirsdag', icon: 'overkropp', type: 'styrke', title: 'Overkropp', big: '4 180', unit: 'KG' }, { name: 'Onsdag', icon: 'hvile' }, { name: 'Torsdag', icon: 'bein', type: 'styrke', title: 'Bein', big: '6 340', unit: 'KG' }, { name: 'Fredag', icon: 'hvile' }, { name: 'Lørdag', icon: 'ski', type: 'annet', title: 'Skitur', big: '14', unit: 'KM' }, { name: 'Søndag', icon: 'hvile' }];
export const open = () => set({ account: null, intro: { step: 0, dir: 1, kg: 60, reps: 8, rir: null, done: [], day: 1, plan: 0 } });
export function close() { S.intro = null; db.saveKv('introSeen', true).catch(() => {}); redraw(); }
/** @param {number} n */
export function step(n) { const t = S.intro, to = (t?.step ?? 0) + n; if (!t || to < 0 || to >= STEPS) return; t.step = to; t.dir = n; redraw(); }
/** @param {(t: NonNullable<typeof S.intro>) => void} fn */
const edit = (fn) => { if (S.intro) { fn(S.intro); redraw(); } };
/** @param {number} d */
export const kg = (d) => edit((t) => { t.kg = Math.min(200, Math.max(20, t.kg + d * 2.5)); });
/** @param {number} d */
export const reps = (d) => edit((t) => { t.reps = Math.min(30, Math.max(1, t.reps + d)); });
/** @param {number} n */
export const rir = (n) => edit((t) => { t.rir = t.rir === n ? null : n; });
export const complete = () => edit((t) => { if (t.done.length < 3) t.done.push(`${num(t.kg)} kg × ${t.reps}`); t.rir = null; });
/** @param {number} i */
export const pickDay = (i) => edit((t) => { t.day = i; });
export const plan = () => edit((t) => { t.plan = Math.min(2, t.plan + 1); });
