// Supersett: to øvelser som gjøres annenhver gang, med pause når begge er gjort. De to har samme tall i pair, og ligger alltid etter hverandre.
/** @typedef {{id:string, pair?:number, sets:{done?:boolean, warm?:boolean}[]}} Item */

/** Plassen til den andre øvelsen i supersettet, eller -1. @param {{pair?:number}[]} list @param {number} i */
export const partnerOf = (list, i) => { const p = list[i]?.pair; return p === undefined ? -1 : list.findIndex((e, k) => k !== i && e.pair === p); };
/** Hvor øvelsen står i supersettet: 1 er først, 2 er sist, og 0 er ingen av delene. @param {{pair?:number}[]} list @param {number} i */
export const placeOf = (list, i) => { const k = partnerOf(list, i); return k < 0 ? 0 : i < k ? 1 : 2; };
/** Kobler to øvelser, og flytter den andre rett etter den første. @template {{pair?:number}} T @param {T[]} list @param {number} i @param {number} k */
export function join(list, i, k) {
  const a = list[i], b = list[k]; if (!a || !b || a === b) return;
  a.pair = b.pair = Math.max(0, ...list.map((e) => e.pair ?? 0)) + 1;
  list.splice(k, 1); list.splice(list.indexOf(a) + 1, 0, b);
}
/** Er den andre øvelsen borte, er det ikke et supersett lenger. @param {{pair?:number}[]} list */
export function tidy(list) { list.filter((_, i) => partnerOf(list, i) < 0).forEach((e) => { delete e.pair; }); }
/** Flytter en øvelse ett hakk. Et supersett flyttes samlet, og ingenting havner mellom de to. @template {{pair?:number}} T @param {T[]} list @param {number} i @param {number} dir @returns {T[]|null} null når den alt står ytterst */
export function shift(list, i, dir) {
  /** @type {T[][]} */ const units = [];
  list.forEach((e, k) => { const last = units[units.length - 1]; if (placeOf(list, k) === 2 && last?.[0].pair === e.pair) last.push(e); else units.push([e]); });
  const at = units.findIndex((u) => u.includes(list[i])), to = at + dir; if (at < 0 || !units[to]) return null;
  units.splice(to, 0, ...units.splice(at, 1)); return units.flat();
}
/** Hva som kommer etter sett j i øvelse i, når den er i et supersett: hvilken øvelse, og om det er pause først. null når alt i supersettet er gjort, eller øvelsen står alene.
 * Oppvarmingen til begge gjøres først, med vanlig pause. Etter det første settet er det rett over til den andre. @param {Item[]} list @param {number} i @param {number} j @param {boolean} [again] settet ble bare rettet */
export function turn(list, i, j, again) {
  const k = partnerOf(list, i); if (k < 0) return null;
  const left = (/** @type {number} */ n, warm = false) => list[n].sets.some((s, x) => !(n === i && x === j) && !s.done && (!warm || !!s.warm)), done = (/** @type {number} */ n) => list[n].sets.filter((s, x) => !s.warm && (s.done || (n === i && x === j))).length;
  const first = Math.min(i, k), last = Math.max(i, k); if (!left(i) && !left(k)) return null;
  if (again) return { to: left(k) && (!left(i) || (i === first && done(k) < done(i))) ? k : i, rest: false };
  if (list[i].sets[j].warm) return { to: left(i, true) ? i : left(k, true) ? k : left(first) ? first : last, rest: true };
  if (i === first && left(last)) return { to: last, rest: false };
  return { to: left(first) ? first : last, rest: true };
}

// ---------- i en fast økt, der øvelsene bare er id-er ----------
/** @typedef {[string, string][]} Pairs */
/** @param {Pairs|undefined} pairs @param {string} id */
export const pairOf = (pairs, id) => pairs?.find((p) => p.includes(id));
/** De to i et supersett samles når noe er flyttet. Den som ble flyttet, tar den andre med seg. @param {string[]} ids @param {Pairs} pairs @param {string} [moved] */
export function gather(ids, pairs, moved) {
  const out = [...ids];
  for (const p of pairs) {
    const [a, b] = p, i = out.indexOf(a), k = out.indexOf(b); if (i < 0 || k < 0 || Math.abs(i - k) === 1) continue;
    const stay = moved === b ? b : moved === a ? a : i < k ? a : b, go = stay === a ? b : a;
    out.splice(out.indexOf(go), 1); out.splice(out.indexOf(stay) + (moved === stay ? Number(stay === a) : 1), 0, go);
  }
  return out;
}
/** Supersettene der begge øvelsene fortsatt er med, og i rekkefølgen de står. @param {Pairs|undefined} pairs @param {string[]} ids @returns {Pairs} */
export const kept = (pairs, ids) => (pairs ?? []).filter((p) => p.every((id) => ids.includes(id))).map(([a, b]) => (ids.indexOf(a) < ids.indexOf(b) ? [a, b] : [b, a]));
/** Merker øvelsene i en økt etter supersettene i den faste økten. @template {{id:string, pair?:number}} T @param {T[]} list @param {Pairs|undefined} pairs @returns {T[]} */
export function mark(list, pairs) {
  (pairs ?? []).forEach(([a, b], n) => { const x = list.find((e) => e.id === a && !e.pair), y = list.find((e) => e.id === b && !e.pair); if (x && y && x !== y) x.pair = y.pair = n + 1; });
  return list;
}
/** Supersettene i en økt som er gjort. @param {{id:string, pair?:number}[]} list @returns {Pairs} */
export const pairsIn = (list) => list.flatMap((e, i) => { const k = partnerOf(list, i); return k > i && list[k].id !== e.id ? [/** @type {[string, string]} */ ([e.id, list[k].id])] : []; });
