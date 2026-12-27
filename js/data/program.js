// Øvelsene, og de faste øktene appen starter med.
// Behold id-ene: historikken er knyttet til dem.

/** kind: 'body' er kroppsvekt (kg er ekstra vekt), 'time' er sekunder i stedet for reps. favorite: favoritt fra start. also: andre navn søket finner. short: navnet i loggingen når det fulle er for langt.
 * @typedef {{kind?:'body'|'time', favorite?:boolean, also?:string, short?:string}} Extra */
/** @typedef {{name:string, muscle:string, step:number, first:number, sets:number, reps:number} & Extra} Exercise */
/** icon settes bare på de to første. Ellers brukes ikonet til første øvelse. deleted: beholdes så gamle økter får riktig ikon.
 * @typedef {{id:string, name:string, icon?:string, exercises:string[], plan?:Record<string, {sets:number, reps:number}>, deleted?:boolean}} Template */

/**
 * step: hvor mye pluss og minus endrer vekten.
 * first: vekten første trykk på pluss gir når øvelsen aldri er gjort (tom stang er 20 kg).
 * @returns {Exercise}
 */
const x = (/** @type {string} */ name, /** @type {string} */ muscle, /** @type {number} */ step, /** @type {number} */ first, /** @type {number} */ sets, /** @type {number} */ reps, /** @type {Extra} */ extra = {}) => ({ name, muscle, step, first, sets, reps, ...extra });

/** @type {Record<string, Exercise>} */
export const EXERCISES = {
  // Bryst
  benk: x('Benkpress', 'Bryst', 2.5, 20, 4, 8, { favorite: true, also: 'bench press' }),
  benkmanual: x('Benkpress med manualer', 'Bryst', 2, 10, 3, 10, { favorite: true, also: 'dumbbell press' }),
  skra: x('Skråbenkpress med manualer', 'Bryst', 2, 10, 3, 10, { favorite: true, also: 'skråbenk incline', short: 'Skråbenk, manualer' }),
  skrastang: x('Skråbenkpress med stang', 'Bryst', 2.5, 20, 3, 8, { also: 'incline' }),
  decline: x('Decline benkpress', 'Bryst', 2.5, 20, 3, 8, { also: 'nedoverbenk' }),
  brystpress: x('Brystpress i maskin', 'Bryst', 5, 20, 3, 10, { favorite: true, also: 'chest press' }),
  pecdeck: x('Flyes i maskin', 'Bryst', 5, 20, 3, 12, { favorite: true, also: 'pec deck butterfly' }),
  kabelflyes: x('Kabelflyes', 'Bryst', 2.5, 10, 3, 12, { favorite: true, also: 'superman cable crossover fly' }),
  flyes: x('Flyes med manualer', 'Bryst', 1, 5, 3, 12, { also: 'dumbbell fly' }),
  pushup: x('Armhevinger', 'Bryst', 2.5, 5, 3, 12, { kind: 'body', favorite: true, also: 'push ups pushups' }),
  pushupbred: x('Brede armhevinger', 'Bryst', 2.5, 5, 3, 12, { kind: 'body', favorite: true, also: 'push ups pushups wide' }),
  dips: x('Dips', 'Bryst', 2.5, 5, 3, 8, { kind: 'body' }),

  // Rygg
  nedtrekk: x('Nedtrekk', 'Rygg', 2.5, 20, 3, 10, { favorite: true, also: 'lat pull down pulldown' }),
  nedtrekksmal: x('Nedtrekk med smalt grep', 'Rygg', 2.5, 20, 3, 10, { also: 'lat pull down close grip' }),
  pullup: x('Pull-ups', 'Rygg', 2.5, 5, 3, 6, { kind: 'body', favorite: true, also: 'pull ups pullups kroppsheving' }),
  chinup: x('Chin-ups', 'Rygg', 2.5, 5, 3, 6, { kind: 'body', also: 'chin ups chins kroppsheving' }),
  roing: x('Sittende kabelroing', 'Rygg', 2.5, 20, 3, 10, { favorite: true, also: 'sittende roing seated cable row' }),
  roingmaskin: x('Roing i maskin', 'Rygg', 5, 20, 3, 10, { favorite: true, also: 'machine row seated row' }),
  stangroing: x('Foroverbøyd roing med stang', 'Rygg', 2.5, 20, 3, 8, { also: 'barbell row bent over', short: 'Roing med stang' }),
  manualroing: x('Enarms roing med manual', 'Rygg', 2, 10, 3, 10, { also: 'dumbbell row' }),
  tbar: x('T-bar-roing', 'Rygg', 2.5, 10, 3, 10, { also: 't bar row' }),
  strakenedtrekk: x('Nedtrekk med strake armer', 'Rygg', 2.5, 10, 3, 12, { also: 'straight arm pulldown', short: 'Nedtrekk, strake armer' }),
  mark: x('Markløft', 'Rygg', 2.5, 20, 3, 5, { also: 'deadlift' }),
  rygghev: x('Rygghev', 'Rygg', 2.5, 5, 3, 12, { kind: 'body', also: 'back extension' }),
  shrugs: x('Shrugs med manualer', 'Rygg', 2, 10, 3, 12, { also: 'skuldertrekk trapezius' }),

  // Skuldre
  skulder: x('Skulderpress med manualer', 'Skuldre', 2, 10, 3, 9, { also: 'shoulder press', short: 'Skulderpress, manualer' }),
  militar: x('Militærpress', 'Skuldre', 2.5, 20, 3, 6, { also: 'overhead press military' }),
  skuldermaskin: x('Skulderpress i maskin', 'Skuldre', 5, 10, 3, 10, { also: 'shoulder press' }),
  arnold: x('Arnoldpress', 'Skuldre', 2, 10, 3, 10, { also: 'arnold press' }),
  sidehev: x('Sidehev med manualer', 'Skuldre', 1, 5, 3, 14, { also: 'lateral raise' }),
  sidehevkabel: x('Sidehev i kabel', 'Skuldre', 1.25, 2.5, 3, 14, { also: 'lateral raise cable' }),
  fronthev: x('Fronthev', 'Skuldre', 1, 5, 3, 12, { also: 'front raise' }),
  omvendtkabel: x('Omvendt flyes i kabel', 'Skuldre', 1.25, 2.5, 3, 12, { favorite: true, also: 'reverse fly rear delt bakside skulder' }),
  omvendtmanual: x('Omvendt flyes med manualer', 'Skuldre', 1, 5, 3, 12, { also: 'reverse fly rear delt bakside skulder', short: 'Omvendt flyes, manualer' }),
  omvendtmaskin: x('Omvendt flyes i maskin', 'Skuldre', 5, 10, 3, 12, { also: 'reverse pec deck rear delt bakside skulder' }),
  facepull: x('Face pull', 'Skuldre', 2.5, 10, 3, 15),

  // Biceps
  hammer: x('Sittende hammercurl', 'Biceps', 1, 5, 3, 10, { favorite: true, also: 'hammer curl' }),
  sittcurl: x('Sittende bicepscurl', 'Biceps', 1, 5, 3, 10, { favorite: true, also: 'bicep curl' }),
  curl: x('Stående bicepscurl', 'Biceps', 1, 5, 3, 10, { also: 'bicep curl' }),
  stangcurl: x('Bicepscurl med stang', 'Biceps', 2.5, 10, 3, 10, { also: 'barbell curl ez' }),
  kabelcurl: x('Bicepscurl i kabel', 'Biceps', 2.5, 10, 3, 12, { also: 'cable curl' }),
  skracurl: x('Bicepscurl på skråbenk', 'Biceps', 1, 5, 3, 10, { also: 'incline curl' }),
  scottcurl: x('Scottcurl', 'Biceps', 2.5, 10, 3, 10, { also: 'preacher curl' }),
  konsentrasjon: x('Konsentrasjonscurl', 'Biceps', 1, 5, 3, 10, { also: 'concentration curl' }),

  // Triceps
  triceps: x('Triceps pushdown', 'Triceps', 2.5, 10, 3, 12, { favorite: true, also: 'pulldown pressdown' }),
  tricepsmanual: x('Sittende tricepspress over hodet', 'Triceps', 2, 8, 3, 10, { favorite: true, also: 'manual fransk press overhead extension', short: 'Tricepspress, manual' }),
  tricepskabel: x('Tricepspress over hodet i kabel', 'Triceps', 2.5, 10, 3, 12, { favorite: true, also: 'overhead extension', short: 'Tricepspress, kabel' }),
  fransk: x('Liggende fransk press', 'Triceps', 2.5, 10, 3, 10, { favorite: true, also: 'skull crusher' }),
  smalbenk: x('Smal benkpress', 'Triceps', 2.5, 20, 3, 8, { also: 'close grip bench' }),
  kickback: x('Triceps kickback', 'Triceps', 1, 5, 3, 12),
  benkdips: x('Benkdips', 'Triceps', 2.5, 5, 3, 12, { kind: 'body', also: 'bench dips' }),

  // Bein
  kneboy: x('Knebøy', 'Bein', 2.5, 20, 4, 6, { also: 'squat' }),
  frontboy: x('Frontbøy', 'Bein', 2.5, 20, 3, 6, { also: 'front squat' }),
  goblet: x('Goblet-knebøy', 'Bein', 2, 10, 3, 10, { also: 'goblet squat' }),
  hack: x('Hack squat', 'Bein', 5, 20, 3, 10),
  beinpress: x('Beinpress', 'Bein', 5, 20, 3, 10, { also: 'leg press' }),
  utfall: x('Utfall med manualer', 'Bein', 2, 10, 3, 10, { also: 'lunges' }),
  bulgarsk: x('Bulgarske utfall', 'Bein', 2, 10, 3, 10, { also: 'bulgarian split squat' }),
  rumensk: x('Rumensk markløft', 'Bein', 2.5, 20, 3, 8, { also: 'romanian deadlift rdl' }),
  hipthrust: x('Hip thrust', 'Bein', 5, 20, 3, 10),
  legextension: x('Leg extension', 'Bein', 2.5, 10, 3, 12, { also: 'kneekstensjon' }),
  legcurl: x('Liggende leg curl', 'Bein', 2.5, 10, 3, 12, { also: 'lårcurl' }),
  legcurlsitt: x('Sittende leg curl', 'Bein', 2.5, 10, 3, 12, { also: 'lårcurl' }),
  abduksjon: x('Hofteabduksjon i maskin', 'Bein', 5, 20, 3, 15, { also: 'hip abduction utside' }),
  adduksjon: x('Hofteadduksjon i maskin', 'Bein', 5, 20, 3, 15, { also: 'hip adduction innside' }),
  tahev: x('Stående tåhev', 'Bein', 5, 10, 3, 12, { also: 'calf raise legghev' }),
  tahevsitt: x('Sittende tåhev', 'Bein', 5, 10, 3, 15, { also: 'calf raise legghev' }),

  // Mage
  planke: x('Planke', 'Mage', 0, 0, 3, 45, { kind: 'time', also: 'plank' }),
  sideplanke: x('Sideplanke', 'Mage', 0, 0, 3, 30, { kind: 'time', also: 'side plank' }),
  situps: x('Sit-ups', 'Mage', 2.5, 5, 3, 15, { kind: 'body', also: 'sit ups situps' }),
  crunch: x('Crunches', 'Mage', 2.5, 5, 3, 15, { kind: 'body' }),
  kabelcrunch: x('Kabelcrunch', 'Mage', 2.5, 10, 3, 12, { also: 'cable crunch' }),
  beinhevheng: x('Hengende beinhev', 'Mage', 2.5, 5, 3, 10, { kind: 'body', also: 'leg raise hanging' }),
  beinhevligg: x('Liggende beinhev', 'Mage', 2.5, 5, 3, 12, { kind: 'body', also: 'leg raise lying' }),
  russisk: x('Russian twist', 'Mage', 2.5, 5, 3, 20, { kind: 'body' }),
  magehjul: x('Magehjul', 'Mage', 2.5, 5, 3, 8, { kind: 'body', also: 'ab wheel' }),
  sykkelcrunch: x('Sykkelcrunch', 'Mage', 2.5, 5, 3, 20, { kind: 'body', also: 'bicycle crunch' }),
  kabelrotasjon: x('Kabelrotasjon', 'Mage', 2.5, 5, 3, 12, { also: 'woodchop' }),
};

/** Startoppsettet. Endres i appen under Trening, og lagres da på brukeren. @type {Template[]} */
export const TEMPLATES = [
  { id: 'overkropp', name: 'Overkropp', icon: 'overkropp', exercises: ['benk', 'skra', 'nedtrekk', 'skulder', 'curl'] },
  { id: 'bein', name: 'Bein', icon: 'kneboy', exercises: ['kneboy', 'beinpress', 'legcurl', 'tahev'] },
];

export const MUSCLES = ['Bryst', 'Rygg', 'Skuldre', 'Biceps', 'Triceps', 'Bein', 'Mage'];

/** Tåler at en øvelse er fjernet fra lista, så gammel historikk fortsatt vises. @param {string} id @returns {Exercise} */
export const exercise = (id) => EXERCISES[id] || { name: id, muscle: '', step: 2.5, first: 5, sets: 3, reps: 10 };
/** @param {string} id */
export const shortName = (id) => { const x = exercise(id); return x.short || x.name; };
