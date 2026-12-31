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
