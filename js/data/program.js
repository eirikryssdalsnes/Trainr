// Øvelser og faste økter. Dette er stedet å endre når de endelige øktene er bestemt.
// Behold id-ene: historikken er knyttet til dem.

/** @typedef {{name:string, muscle:string, step:number, first:number, sets:number, reps:number}} Exercise */
/** @typedef {{id:string, name:string, icon:string, exercises:string[]}} Template */

/**
 * step: hvor mye pluss og minus endrer vekten.
 * first: vekten første trykk på pluss gir når øvelsen aldri er gjort (tom stang er 20 kg).
 * @returns {Exercise}
 */
const x = (/** @type {string} */ name, /** @type {string} */ muscle, /** @type {number} */ step, /** @type {number} */ first, /** @type {number} */ sets, /** @type {number} */ reps) => ({ name, muscle, step, first, sets, reps });

/** @type {Record<string, Exercise>} */
export const EXERCISES = {
  kneboy: x('Knebøy', 'Bein', 2.5, 20, 4, 6),
  beinpress: x('Beinpress', 'Bein', 5, 20, 3, 10),
  legcurl: x('Leg curl', 'Bein', 2.5, 10, 3, 12),
  tahev: x('Tåhev', 'Bein', 5, 10, 3, 12),
  benk: x('Benkpress', 'Bryst', 2.5, 20, 4, 8),
  skra: x('Skråbenk', 'Bryst', 2, 10, 3, 10),
  skulder: x('Skulderpress', 'Skuldre', 2, 10, 3, 9),
  sidehev: x('Sidehev', 'Skuldre', 1, 5, 3, 14),
  triceps: x('Triceps pushdown', 'Armer', 2.5, 10, 3, 12),
  mark: x('Markløft', 'Rygg', 2.5, 20, 3, 5),
  nedtrekk: x('Nedtrekk', 'Rygg', 2.5, 20, 3, 10),
  roing: x('Sittende roing', 'Rygg', 2.5, 20, 3, 10),
  curl: x('Bicepscurl', 'Armer', 1, 5, 3, 10),
};

/** @type {Template[]} */
export const TEMPLATES = [
  { id: 'overkropp', name: 'Overkropp', icon: 'overkropp', exercises: ['benk', 'skra', 'nedtrekk', 'skulder', 'curl'] },
  { id: 'bein', name: 'Bein', icon: 'kneboy', exercises: ['kneboy', 'beinpress', 'legcurl', 'tahev'] },
];

export const MUSCLES = ['Alle', 'Bryst', 'Rygg', 'Bein', 'Skuldre', 'Armer'];

/** @param {string|null|undefined} id */
export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;
/** Tåler at en øvelse er fjernet fra lista, så gammel historikk fortsatt vises. @param {string} id @returns {Exercise} */
export const exercise = (id) => EXERCISES[id] || { name: id, muscle: '', step: 2.5, first: 5, sets: 3, reps: 10 };
