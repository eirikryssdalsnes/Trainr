// Grafene som leses av med fingeren.
import { daysBetween } from '../dates.js';
import { esc } from './ui.js';

/** @param {{date:string, v:number}[]} pts @param {number} [H] @param {number} [t] @param {number} [b] @param {number} [least] minste spenn, så små utslag ikke ser store ut */
export function chart(pts, H = 150, t = 14, b = 126, least = 0) {
  const W = 326, vs = pts.map((p) => p.v), pad = Math.max(0, least - (Math.max(...vs) - Math.min(...vs))) / 2, lo = Math.min(...vs) - pad, hi = Math.max(...vs) + pad, span = daysBetween(pts[0].date, pts[pts.length - 1].date);
  const xy = pts.map((p) => [span ? 8 + daysBetween(pts[0].date, p.date) / span * (W - 16) : W / 2, hi > lo ? b - (p.v - lo) / (hi - lo) * (b - t) : (t + b) / 2]);
  const s = 'M' + xy.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), e = xy[xy.length - 1];
  return { xy, s, area: span ? `${s}L${e[0]} ${b + 10}L8 ${b + 10}Z` : 'M0 0', x: e[0], y: e[1], lo, hi };
}
/** Punktene fingeren kan lese av, og markøren. @param {number[][]} xy @param {string[]} labels */
export const points = (xy, labels) => `data-graph="${esc(JSON.stringify(xy.map((q, i) => [+q[0].toFixed(1), +q[1].toFixed(1), labels[i]])))}"`;
/** @param {string} color */
export const cursor = (color) => `<g class="cur"><path stroke="var(--fg3)" stroke-width="1.5"></path><circle r="6" fill="var(--${color})" stroke="var(--s1)" stroke-width="2.5"></circle></g>`;
export const GRID = '<path d="M0 14H326M0 75H326M0 136H326" stroke="var(--s3)" stroke-dasharray="2 5"></path>';
/** En myk linje gjennom punktene, som aldri går over eller under dem. @param {number[][]} xy */
export const smooth = (xy) => xy.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = xy[i - 1], m = ((a + x) / 2).toFixed(1); return `C${m} ${b.toFixed(1)} ${m} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
/** Kurven i en flis. Med færre enn tre målinger er det ingen kurve å vise. @param {(number|null)[]} v @param {number} W @param {number} least minste spenn */
export function spark(v, W, least) {
  const P = v.flatMap((x, i) => (x === null ? [] : [[i, x]])); if (P.length < 3) return '';
  const n = P.map((p) => p[1]), pad = Math.max(0, least - (Math.max(...n) - Math.min(...n))) / 2, lo = Math.min(...n) - pad, hi = Math.max(...n) + pad;
  const xy = P.map(([i, x]) => [3 + i / (v.length - 1) * (W - 9), 46 - (x - lo) / (hi - lo || 1) * 40]), e = xy[xy.length - 1];
  return `<svg class="tile-g" viewBox="0 0 ${W} 52" fill="none" aria-hidden="true"><path d="${smooth(xy)}" stroke="var(--ac)" stroke-width="2.8" stroke-linecap="round"></path><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="5" fill="var(--ac)"></circle></svg>`;
}
/** Brede søyler side om side, som på Oversikt. Uten verdi står det igjen en strek. Svarer med søylene, strekene og punktene fingeren kan lese av.
 * @param {(number|null)[]} v @param {number} W @param {number} top der den høyeste søylen slutter @param {number} base der de står @param {number} [max] verdien en søyle i full høyde står for */
export function columns(v, W, top, base, max = 0) {
  const step = W / v.length, gap = Math.max(1.4, Math.min(6, step * 0.16)), w = step - gap, hi = Math.max(max, ...v.map((x) => x ?? 0));
  const one = (/** @type {number} */ i, /** @type {number} */ h) => { const r = Math.min(w * 0.3, h / 2, 9), n = (/** @type {number} */ x) => x.toFixed(1); return `M${n(i * step + gap / 2 + r)} ${n(base - h)}h${n(w - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h - 2 * r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2 * r - w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2 * r - h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}z`; };
  const tall = (/** @type {number} */ x) => Math.max(5, x / (hi || 1) * (base - top));
  return { bars: v.map((x, i) => (x ? one(i, tall(x)) : '')), stubs: v.map((x, i) => (x ? '' : one(i, 3))).join(''), all: v.map((x, i) => one(i, x ? tall(x) : 3)), xy: v.map((x, i) => [step * (i + 0.5), base - (x ? tall(x) : 3)]) };
}
/** Søylene fingeren kan lese av. Den som leses, lyser opp, og de andre dempes. Rekkefølgen er den samme som i points. @param {{d:string, v:number|null, now?:boolean}[]} l @param {string} color @param {string} low fargen på en tom søyle */
export const poles = (l, color, low) => `<g style="color:var(--${color})">${l.map((p) => `<path class="pole${p.v ? '' : ' nil'}" d="${p.d}" fill="${p.v ? 'currentColor' : low}"${p.v && p.now === false ? ' fill-opacity="0.45"' : ''}></path>`).join('')}</g>`;
/** Tall rett over søylene. @param {number[][]} xy @param {string[]} labels tom der det ikke skal stå noe */
export const above = (xy, labels) => xy.map(([x, y], i) => (labels[i] ? `<text class="nt-v" x="${Math.max(17, Math.min(309, x)).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle">${labels[i]}</text>` : '')).join('');
