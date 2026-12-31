// Øvelsene, og de faste øktene appen starter med.
// Behold id-ene: historikken er knyttet til dem.

import { GROUP, OPPOSITE, WORK } from './muscles.js';
/** @typedef {import('./muscles.js').Work} Work */

/** kind: 'body' er kroppsvekt (kg er ekstra vekt), 'time' er sekunder i stedet for reps. favorite: favoritt fra start. also: andre navn søket finner. short: navnet i loggingen når det fulle er for langt. gone: kan ikke velges lenger, men vises i gamle økter.
 * @typedef {{kind?:'body'|'time', favorite?:boolean, also?:string, short?:string, gone?:boolean}} Extra */
/** @typedef {{name:string, muscle:string, step:number, first:number, sets:number, reps:number} & Extra} Exercise */
/** icon settes bare på de to første. Ellers brukes ikonet til første øvelse. pairs: supersettene. deleted: beholdes så gamle økter får riktig ikon.
 * @typedef {{id:string, name:string, icon?:string, exercises:string[], plan?:Record<string, {sets:number, reps:number}>, pairs?:[string, string][], deleted?:boolean}} Template */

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
  benkmanual: x('Benkpress med manualer', 'Bryst', 2, 10, 3, 10, { also: 'dumbbell press' }),
  skra: x('Skråbenkpress med manualer', 'Bryst', 2, 10, 3, 10, { also: 'skråbenk incline', short: 'Skråbenk, manualer' }),
  skrastang: x('Skråbenkpress med stang', 'Bryst', 2.5, 20, 3, 8, { also: 'incline' }),
  decline: x('Decline benkpress', 'Bryst', 2.5, 20, 3, 8, { also: 'nedoverbenk' }),
  brystpress: x('Brystpress i maskin', 'Bryst', 5, 20, 3, 10, { also: 'chest press' }),
  skramaskin: x('Skrå brystpress i maskin', 'Bryst', 5, 20, 3, 10, { also: 'incline chest press', short: 'Skrå brystpress' }),
  pecdeck: x('Flyes i maskin', 'Bryst', 5, 20, 3, 12, { also: 'pec deck butterfly' }),
  kabelflyes: x('Kabelflyes', 'Bryst', 2.5, 10, 3, 12, { also: 'superman cable crossover fly' }),
  kabelflyesned: x('Kabelflyes nedenfra', 'Bryst', 2.5, 5, 3, 12, { also: 'low to high cable fly crossover' }),
  flyes: x('Flyes med manualer', 'Bryst', 1, 5, 3, 12, { also: 'dumbbell fly' }),
  pullover: x('Pullover med manual', 'Bryst', 2, 10, 3, 12, { also: 'dumbbell pullover' }),
  pushup: x('Armhevinger', 'Bryst', 2.5, 5, 3, 12, { kind: 'body', also: 'push ups pushups brede wide hjemme' }),
  pushupbred: x('Brede armhevinger', 'Bryst', 2.5, 5, 3, 12, { kind: 'body', gone: true }),
  diamant: x('Smale armhevinger', 'Bryst', 2.5, 5, 3, 10, { kind: 'body', also: 'diamant diamond push ups pushups hjemme' }),
  dips: x('Dips', 'Bryst', 2.5, 5, 3, 8, { kind: 'body' }),
  gulvpress: x('Gulvpress med manualer', 'Bryst', 2, 10, 3, 10, { also: 'floor press hjemme' }),

  // Rygg
  nedtrekk: x('Nedtrekk', 'Rygg', 2.5, 20, 3, 10, { favorite: true, also: 'lat pull down pulldown' }),
  nedtrekksmal: x('Nedtrekk med smalt grep', 'Rygg', 2.5, 20, 3, 10, { also: 'lat pull down close grip' }),
  nedtrekkunder: x('Nedtrekk med omvendt grep', 'Rygg', 2.5, 20, 3, 10, { also: 'undergrep lat pull down reverse grip', short: 'Nedtrekk, omvendt grep' }),
  pullup: x('Pull-ups', 'Rygg', 2.5, 5, 3, 6, { kind: 'body', also: 'pull ups pullups kroppshev kroppsheving hang ups hangups' }),
  ringpull: x('Pull-ups i ringer', 'Rygg', 2.5, 5, 3, 5, { kind: 'body', also: 'pull ups pullups kroppshev kroppsheving ring turnringer' }),
  chinup: x('Chin-ups', 'Rygg', 2.5, 5, 3, 6, { kind: 'body', also: 'chin ups chins kroppshev kroppsheving' }),
  roing: x('Sittende kabelroing', 'Rygg', 2.5, 20, 3, 10, { also: 'sittende roing seated cable row' }),
  roingmaskin: x('Roing i maskin', 'Rygg', 5, 20, 3, 10, { also: 'machine row seated row' }),
  stangroing: x('Foroverbøyd roing med stang', 'Rygg', 2.5, 20, 3, 8, { also: 'barbell row bent over', short: 'Roing med stang' }),
  manualroing: x('Enarms roing med manual', 'Rygg', 2, 10, 3, 10, { also: 'dumbbell row' }),
  brystroing: x('Roing med brystet mot benk', 'Rygg', 2, 10, 3, 10, { also: 'chest supported row brystroing manualer', short: 'Roing mot benk' }),
  tbar: x('T-bar-roing', 'Rygg', 2.5, 10, 3, 10, { also: 't bar row' }),
  omvendtroing: x('Inverted row', 'Rygg', 2.5, 5, 3, 10, { kind: 'body', also: 'omvendt roing kroppsroing australian pull up' }),
  strakenedtrekk: x('Nedtrekk med strake armer', 'Rygg', 2.5, 10, 3, 12, { also: 'straight arm pulldown', short: 'Nedtrekk, strake armer' }),
  mark: x('Markløft', 'Rygg', 2.5, 20, 3, 5, { favorite: true, also: 'deadlift' }),
  rygghev: x('Rygghev', 'Rygg', 2.5, 5, 3, 12, { kind: 'body', also: 'back extension' }),
  shrugs: x('Shrugs med manualer', 'Rygg', 2, 10, 3, 12, { also: 'skuldertrekk trapezius' }),
  shrugsstang: x('Shrugs med stang', 'Rygg', 2.5, 20, 3, 12, { also: 'skuldertrekk trapezius barbell' }),
  ryggstrekk: x('Ryggstrekk på gulv', 'Rygg', 2.5, 5, 3, 12, { kind: 'body', also: 'superman back extension hjemme' }),

  // Skuldre
  skulder: x('Skulderpress med manualer', 'Skuldre', 2, 10, 3, 9, { also: 'shoulder press', short: 'Skulderpress, manualer' }),
  militar: x('Militærpress', 'Skuldre', 2.5, 20, 3, 6, { also: 'overhead press military' }),
  skuldermaskin: x('Skulderpress i maskin', 'Skuldre', 5, 10, 3, 10, { also: 'shoulder press' }),
  arnold: x('Arnoldpress', 'Skuldre', 2, 10, 3, 10, { also: 'arnold press' }),
  sidehev: x('Sidehev med manualer', 'Skuldre', 1, 5, 3, 14, { also: 'lateral raise' }),
  sidehevkabel: x('Sidehev i kabel', 'Skuldre', 1.25, 2.5, 3, 14, { also: 'lateral raise cable' }),
  fronthev: x('Fronthev', 'Skuldre', 1, 5, 3, 12, { also: 'front raise' }),
  omvendtkabel: x('Omvendt flyes i kabel', 'Skuldre', 1.25, 2.5, 3, 12, { also: 'reverse fly rear delt bakside skulder' }),
  omvendtmanual: x('Omvendt flyes med manualer', 'Skuldre', 1, 5, 3, 12, { also: 'reverse fly rear delt bakside skulder', short: 'Omvendt flyes, manualer' }),
  omvendtmaskin: x('Omvendt flyes i maskin', 'Skuldre', 5, 10, 3, 12, { also: 'reverse pec deck rear delt bakside skulder' }),
  facepull: x('Face pull', 'Skuldre', 2.5, 10, 3, 15),
  opptrekk: x('Upright row', 'Skuldre', 2.5, 10, 3, 12, { also: 'stående opptrekk roing' }),
  pike: x('Pike push-ups', 'Skuldre', 2.5, 5, 3, 8, { kind: 'body', also: 'pike push ups pushups hjemme' }),
  kbpress: x('Skulderpress med kettlebell', 'Skuldre', 4, 8, 3, 8, { also: 'kettlebell press kb overhead hjemme', short: 'Skulderpress, kettlebell' }),

  // Biceps
  hammer: x('Sittende hammercurl', 'Biceps', 1, 5, 3, 10, { favorite: true, also: 'hammer curl' }),
  hammerkabel: x('Hammercurl i kabel', 'Biceps', 2.5, 10, 3, 12, { also: 'hammer curl tau rope' }),
  sittcurl: x('Sittende bicepscurl', 'Biceps', 1, 5, 3, 10, { also: 'bicep curl' }),
  curl: x('Stående bicepscurl', 'Biceps', 1, 5, 3, 10, { also: 'bicep curl' }),
  stangcurl: x('Bicepscurl med stang', 'Biceps', 2.5, 10, 3, 10, { also: 'barbell curl ez' }),
  kabelcurl: x('Bicepscurl i kabel', 'Biceps', 2.5, 10, 3, 12, { also: 'cable curl' }),
  skracurl: x('Bicepscurl på skråbenk', 'Biceps', 1, 5, 3, 10, { also: 'incline curl' }),
  scottcurl: x('Scottcurl', 'Biceps', 2.5, 10, 3, 10, { also: 'preacher curl' }),
  konsentrasjon: x('Konsentrasjonscurl', 'Biceps', 1, 5, 3, 10, { also: 'concentration curl' }),
  omvendtcurl: x('Reverse curl', 'Biceps', 2.5, 10, 3, 12, { also: 'omvendt curl underarm' }),
  handledd: x('Håndleddscurl', 'Biceps', 2.5, 10, 3, 15, { also: 'wrist curl underarm' }),

  // Triceps
  triceps: x('Triceps pushdown', 'Triceps', 2.5, 10, 3, 12, { also: 'pulldown pressdown' }),
  tricepsmanual: x('Sittende tricepspress over hodet', 'Triceps', 2, 8, 3, 10, { also: 'manual fransk press overhead extension', short: 'Tricepspress, manual' }),
  tricepskabel: x('Tricepspress over hodet i kabel', 'Triceps', 2.5, 10, 3, 12, { also: 'overhead extension', short: 'Tricepspress, kabel' }),
  fransk: x('Liggende fransk press', 'Triceps', 2.5, 10, 3, 10, { also: 'skull crusher' }),
  smalbenk: x('Smal benkpress', 'Triceps', 2.5, 20, 3, 8, { also: 'close grip bench' }),
  kickback: x('Triceps kickback', 'Triceps', 1, 5, 3, 12),
  benkdips: x('Benkdips', 'Triceps', 2.5, 5, 3, 12, { kind: 'body', also: 'bench dips' }),

  // Bein
  kneboy: x('Knebøy', 'Bein', 2.5, 20, 4, 6, { favorite: true, also: 'squat' }),
  frontboy: x('Frontbøy', 'Bein', 2.5, 20, 3, 6, { also: 'front squat' }),
  goblet: x('Goblet-knebøy', 'Bein', 2, 10, 3, 10, { also: 'goblet squat' }),
  smithboy: x('Knebøy i Smith-maskin', 'Bein', 2.5, 20, 3, 8, { also: 'smith machine squat', short: 'Knebøy, Smith' }),
  hack: x('Hack squat', 'Bein', 5, 20, 3, 10),
  beinpress: x('Beinpress', 'Bein', 5, 20, 3, 10, { also: 'leg press' }),
  utfall: x('Utfall med manualer', 'Bein', 2, 10, 3, 10, { also: 'lunges' }),
  bulgarsk: x('Bulgarske utfall', 'Bein', 2, 10, 3, 10, { also: 'bulgarian split squat' }),
  stepup: x('Step-ups', 'Bein', 2, 10, 3, 10, { also: 'step up kasse' }),
  rumensk: x('Rumensk markløft', 'Bein', 2.5, 20, 3, 8, { also: 'romanian deadlift rdl' }),
  ettbeinsrdl: x('Ettbeins rumensk markløft', 'Bein', 2, 10, 3, 10, { also: 'single leg romanian deadlift rdl', short: 'Ettbeins rumensk' }),
  sumomark: x('Sumomarkløft', 'Bein', 2.5, 20, 3, 5, { also: 'sumo deadlift' }),
  trapbar: x('Markløft med trapbar', 'Bein', 2.5, 20, 3, 6, { also: 'trap bar hex bar deadlift' }),
  kbsving: x('Kettlebell swing', 'Bein', 4, 12, 3, 15, { also: 'kettlebellsving kb russisk sving' }),
  hipthrust: x('Hip thrust', 'Bein', 5, 20, 3, 10),
  seteloft: x('Glute bridge', 'Bein', 5, 10, 3, 12, { also: 'seteløft hofteløft bekkenløft hjemme' }),
  setekabel: x('Glute kickback i kabel', 'Bein', 1.25, 5, 3, 12, { also: 'cable kickback sete', short: 'Glute kickback' }),
  legextension: x('Leg extension', 'Bein', 2.5, 10, 3, 12, { also: 'kneekstensjon' }),
  legcurl: x('Liggende leg curl', 'Bein', 2.5, 10, 3, 12, { also: 'lårcurl' }),
  legcurlsitt: x('Sittende leg curl', 'Bein', 2.5, 10, 3, 12, { also: 'lårcurl' }),
  nordic: x('Nordic hamstring curl', 'Bein', 2.5, 5, 3, 6, { kind: 'body', also: 'nordic curl hamstring lårcurl', short: 'Nordic curl' }),
  abduksjon: x('Hofteabduksjon i maskin', 'Bein', 5, 20, 3, 15, { also: 'hip abduction utside' }),
  adduksjon: x('Hofteadduksjon i maskin', 'Bein', 5, 20, 3, 15, { also: 'hip adduction innside' }),
  tahev: x('Stående tåhev', 'Bein', 5, 10, 3, 12, { also: 'calf raise legghev hjemme' }),
  tahevsitt: x('Sittende tåhev', 'Bein', 5, 10, 3, 15, { also: 'calf raise legghev' }),
  tahevpress: x('Tåhev i beinpress', 'Bein', 5, 20, 3, 12, { also: 'calf press legghev' }),
  kneboyfri: x('Knebøy uten vekt', 'Bein', 2.5, 5, 3, 15, { kind: 'body', also: 'air squat bodyweight squat kroppsvekt hjemme' }),
  splittboy: x('Splittknebøy uten vekt', 'Bein', 2.5, 5, 3, 12, { kind: 'body', also: 'split squat utfall kroppsvekt hjemme', short: 'Splittknebøy' }),
  ettbeinsbro: x('Ettbeins glute bridge', 'Bein', 2.5, 5, 3, 12, { kind: 'body', also: 'single leg glute bridge seteløft hofteløft hjemme' }),
  glidecurl: x('Leg curl med håndkle', 'Bein', 2.5, 5, 3, 8, { kind: 'body', also: 'sliding leg curl lårcurl hjemme' }),

  // Mage
  planke: x('Planke', 'Mage', 0, 0, 3, 45, { kind: 'time', also: 'plank hjemme' }),
  sideplanke: x('Sideplanke', 'Mage', 0, 0, 3, 30, { kind: 'time', also: 'side plank hjemme' }),
  situps: x('Sit-ups', 'Mage', 2.5, 5, 3, 15, { kind: 'body', also: 'sit ups situps hjemme' }),
  crunch: x('Crunches', 'Mage', 2.5, 5, 3, 15, { kind: 'body', also: 'hjemme' }),
  kabelcrunch: x('Kabelcrunch', 'Mage', 2.5, 10, 3, 12, { also: 'cable crunch' }),
  beinhevheng: x('Hengende beinhev', 'Mage', 2.5, 5, 3, 10, { kind: 'body', also: 'leg raise hanging' }),
  knehev: x('Hengende knehev', 'Mage', 2.5, 5, 3, 12, { kind: 'body', also: 'hanging knee raise' }),
  beinhevligg: x('Liggende beinhev', 'Mage', 2.5, 5, 3, 12, { kind: 'body', also: 'leg raise lying hjemme' }),
  russisk: x('Russian twist', 'Mage', 2.5, 5, 3, 20, { kind: 'body', also: 'hjemme' }),
  magehjul: x('Magehjul', 'Mage', 2.5, 5, 3, 8, { kind: 'body', also: 'ab wheel' }),
  deadbug: x('Dead bug', 'Mage', 2.5, 5, 3, 10, { kind: 'body', also: 'hjemme' }),
  sykkelcrunch: x('Sykkelcrunch', 'Mage', 2.5, 5, 3, 20, { kind: 'body', also: 'bicycle crunch hjemme' }),
  kabelrotasjon: x('Kabelrotasjon', 'Mage', 2.5, 5, 3, 12, { also: 'woodchop' }),
  pallof: x('Pallof press', 'Mage', 2.5, 5, 3, 12, { also: 'antirotasjon' }),
};

export const MUSCLES = ['Bryst', 'Rygg', 'Skuldre', 'Biceps', 'Triceps', 'Bein', 'Mage'];

/** Det brukeren har endret på en øvelse. name: eget navn på en av appens øvelser. make: en øvelse brukeren har laget selv.
 * @typedef {{name:string, kind?:'body'|'time', main:string[], help:string[], gone?:boolean}} Made */
/** @typedef {{name?:string, make?:Made}} Mine */
/** Øvelsene slik denne brukeren ser dem. @type {Record<string, Exercise>} */ let shown = EXERCISES;
/** @type {Record<string, Work>} */ let own = {};
/** Tar i bruk egne øvelser og egne navn. @param {Record<string, Mine>} map */
export function useMine(map) {
  shown = { ...EXERCISES }; own = {};
  for (const [id, { name, make }] of Object.entries(map)) {
    if (make) {
      shown[id] = { ...x(make.name, GROUP[make.main[0]] ?? '', 2.5, 5, 3, 10), ...(make.kind ? { kind: make.kind, reps: make.kind === 'time' ? 45 : 10 } : {}), ...(make.gone ? { gone: true } : {}) };
      own[id] = { main: make.main, help: make.help, tip: '' };
    } else if (name && EXERCISES[id]) shown[id] = { ...EXERCISES[id], name, short: undefined, also: `${EXERCISES[id].name} ${EXERCISES[id].also ?? ''}` };
  }
}
/** Øvelsene som kan velges. */
export const choices = () => Object.keys(shown).filter((id) => !shown[id].gone);
/** Tåler at en øvelse er fjernet fra lista, så gammel historikk fortsatt vises. @param {string} id @returns {Exercise} */
export const exercise = (id) => shown[id] || { name: id, muscle: '', step: 2.5, first: 5, sets: 3, reps: 10 };
/** @type {Work} */ const NONE = { main: [], help: [], tip: '' };
/** Musklene øvelsen trener. @param {string} id @returns {Work} */
export const workOf = (id) => own[id] ?? WORK[id] ?? NONE;
/** Små bokstaver uten æ, ø og å, så «kneboy» også finner knebøy. @param {string} s */
const plain = (s) => s.toLowerCase().replace(/ø/g, 'o').replace(/å/g, 'a').replace(/æ/g, 'ae');
/** Alle ordene i søket må finnes i navnet eller de andre navnene. @param {string} id @param {string} query */
export function matches(id, query) { const e = exercise(id), text = plain(`${e.name} ${e.also ?? ''}`); return plain(query).split(/[\s-]+/).every((w) => text.includes(w)); }
/** Hvor like to øvelser er, ut fra musklene. @param {string} a @param {string} b */
export function likeness(a, b) {
  const p = workOf(a), q = workOf(b), both = (/** @type {string[]} */ l, /** @type {string[]} */ m) => l.filter((k) => m.includes(k)).length;
  const apart = [...p.main, ...p.help].filter((k) => !q.main.includes(k) && !q.help.includes(k)).length + [...q.main, ...q.help].filter((k) => !p.main.includes(k) && !p.help.includes(k)).length;
  return 3 * both(p.main, q.main) + both(p.help, q.help) + both(p.main, q.help) + both(p.help, q.main) - apart + (exercise(a).kind === exercise(b).kind ? 0.5 : 0);
}
/** Hvor godt to øvelser passer i et supersett: motsatte muskler best, og de samme musklene dårligst. @param {string} a @param {string} b */
export function contrast(a, b) {
  const p = workOf(a), q = workOf(b), against = p.main.some((m) => q.main.some((n) => OPPOSITE[m]?.includes(n) || OPPOSITE[n]?.includes(m)));
  return (against ? 4 : 0) - 4 * p.main.filter((m) => q.main.includes(m)).length - p.main.filter((m) => q.help.includes(m)).length - p.help.filter((m) => q.main.includes(m)).length;
}
/** Muskelgruppa der motsatt muskel ligger, eller favorittene. @param {string} id */
export const oppositeGroup = (id) => GROUP[OPPOSITE[workOf(id).main[0]]?.[0] ?? ''] ?? 'Favoritter';
/** Er mer enn halvparten av øvelsene for bein? @param {string[]} ids */
export const mostlyLegs = (ids) => ids.filter((id) => exercise(id).muscle === 'Bein').length * 2 > ids.length;
/** @param {string} id */
export const shortName = (id) => { const x = exercise(id); return x.short || x.name; };
