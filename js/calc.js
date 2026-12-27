// Beregninger. Alt her er dekket av tester.
/** @typedef {{kg:number, reps:number}} DoneSet */
/** @typedef {{id:string, sets:DoneSet[]}} DoneExercise */
/**
 * @typedef {Object} Workout
 * @property {string} id
 * @property {string} date dato i norsk tid
 * @property {number|null} start tidspunkt i ms, null når økten er etterregistrert
 * @property {number} durationSec
 * @property {'styrke'|'lop'|'annet'} type
 * @property {string} name
 * @property {string|null} templateId
 * @property {number|null} km
 * @property {DoneExercise[]} exercises
 * @property {'manual'|'garmin'} source
 * @property {string|null} garminActivityId
 * @property {string} [localStart] klokkeslett der økten ble gjort, fra Garmin
 * @property {string} [sport] Garmins navn på aktiviteten
 * @property {number|null} [avgHr]
 * @property {number|null} [maxHr]
 * @property {[number, number][]} [hr] sekunder fra start, slag i minuttet
 * @property {number} createdAt
 * @property {number} updatedAt
 * @property {number} [deletedAt]
 */

/** Sum av kg × reps. @param {DoneSet[]} sets */
export const setsVolume = (sets) => sets.reduce((a, s) => a + s.kg * s.reps, 0);
/** @param {DoneExercise[]} exercises */
export const volume = (exercises) => exercises.reduce((a, e) => a + setsVolume(e.sets), 0);
/** Beregnet 1RM etter Epley. @param {number} kg @param {number} reps */
export const epley = (kg, reps) => (reps > 0 ? kg * (1 + reps / 30) : 0);
/** Høyeste beregnede 1RM blant settene. @param {DoneSet[]} sets */
export const bestOneRm = (sets) => sets.reduce((a, s) => Math.max(a, epley(s.kg, s.reps)), 0);

/** Eldst først. Samme dag: rekkefølgen de ble startet eller lagt inn. @param {Workout} a @param {Workout} b */
export const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start ?? a.createdAt) - (b.start ?? b.createdAt));

/**
 * Forrige gang øvelsen ble gjort. Når en gammel økt redigeres, telles bare økter før den.
 * @param {Workout[]} log sortert @param {string} exerciseId @param {string} date @param {string|null} [editingId]
 */
export function previous(log, exerciseId, date, editingId) {
  const at = editingId ? log.findIndex((w) => w.id === editingId) : -1;
  for (let i = (at >= 0 ? at : log.length) - 1; i >= 0; i--) {
    if (log[i].date > date) continue;
    const e = log[i].exercises.find((x) => x.id === exerciseId);
    if (e && e.sets.length) return { sets: e.sets, date: log[i].date };
  }
  return null;
}

/** Resultat per økt for én øvelse, eldst først. @param {Workout[]} log @param {string} exerciseId */
export const history = (log, exerciseId) => log.flatMap((w) => {
  const e = w.exercises.find((x) => x.id === exerciseId);
  return e && e.sets.length ? [{ date: w.date, sets: e.sets, kg: Math.max(...e.sets.map((s) => s.kg)), rm: bestOneRm(e.sets), vol: setsVolume(e.sets) }] : [];
});

/** Antall, tid og løpte km. @param {Workout[]} list */
export const totals = (list) => ({
  count: list.length,
  minutes: Math.round(list.reduce((a, w) => a + w.durationSec, 0) / 60),
  runKm: list.filter((w) => w.type === 'lop').reduce((a, w) => a + (w.km || 0), 0),
});
