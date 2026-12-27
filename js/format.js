// Norske tall: desimalkomma og hardt mellomrom som tusenskille.
/** @param {number} n @param {number} [dec] høyst så mange desimaler */
export function num(n, dec = 2) {
  const r = Math.round((n + Number.EPSILON) * 10 ** dec) / 10 ** dec;
  const [a, b] = String(Math.abs(r)).split('.');
  return (r < 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (b ? ',' + b : '');
}
/** Leser et tall skrevet for hånd. null når det ikke er et gyldig tall. @param {string|number|null|undefined} v */
export function parse(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v ?? '').replace(/[\s\u00a0]/g, '').replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
/** '12:34' eller '1:02:03' @param {number} sec */
export function clock(sec) {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}
/** '80 kg × 8, 8, 7', '80–85 kg × …', '12, 10 reps', '+10 kg × 8' eller '45, 40 sek' Oppvarming vises ikke når det finnes andre sett. @param {{kg:number, reps:number, warm?:boolean}[]} all @param {'body'|'time'} [kind] */
export function setsText(all, kind) {
  const real = all.filter((s) => !s.warm), sets = real.length ? real : all;
  const k = sets.map((s) => s.kg), lo = Math.min(...k), hi = Math.max(...k), r = sets.map((s) => s.reps).join(', ');
  if (kind === 'time') return r + ' sek';
  if (kind === 'body' && !hi) return r + ' reps';
  if (kind === 'body' && !lo) return sets.map((s) => s.reps + (s.kg ? ` (+${num(s.kg)} kg)` : '')).join(', ');
  return `${kind ? '+' : ''}${lo === hi ? num(lo) : num(lo) + '–' + num(hi)} kg × ${r}`;
}
/** @param {unknown} s */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Tempo, '5:30' @param {number} secPerKm */
export const pace = (secPerKm) => clock(Math.round(secPerKm));
