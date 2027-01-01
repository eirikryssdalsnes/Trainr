// Idrettene man kan legge inn selv, og hvilke tall som hører til hver av dem. Rene funksjoner, dekket av tests/sports.test.js.
/** km: distansen skrives i kilometer eller meter. h: tiden deles i timer og minutter. up: høydemeter kan legges til. @typedef {{km?:'km'|'m', h?:boolean, up?:boolean}} Fields */
/** Navn hos Garmin først, ellers det økten heter. Rekkefølgen teller. @type {[RegExp, string][]} */
const WORDS = [[/tennis/, 'tennis'], [/squash|racquetball|badminton|pickle/, 'squash'], [/padd?el/, 'padel'], [/backcountry|topptur|randon/, 'topptur'], [/resort|snowboard|alpin|slalom/, 'alpint'], [/ski|langrenn/, 'ski'], [/gåtur/, 'ga'], [/hiking|fjell|tur\b/, 'tur'], [/walk|gange/, 'ga'], [/cycl|bik|syk[kl]|spinning/, 'sykkel'], [/swim|svøm/, 'svom']];
/** Figuren til en idrett, klokke når den er ukjent. @param {string} s */
export const sportIcon = (s) => WORDS.find(([r]) => r.test(s.toLowerCase()))?.[1] ?? 'klokke';

const CARDIO = new Set(['lop', 'kondisjon', 'ski', 'topptur', 'tur', 'ga', 'sykkel', 'svom']);
/** Kondisjon er blå som løping, og resten er grønt. Har idretten egen figur, avgjør den. Ellers går det på navnet klokka bruker på idretten. @param {string} icon @param {string} [text] idretten */
export const isCardio = (icon, text = '') => CARDIO.has(icon) || (icon === 'klokke' && /cardio|kondis|utholden|\brow|roing|ellip|kajakk|kayak|padling|paddling|hiit|stair|trapp|skat|skøyt|mølle|treadmill|running|jogg|løp|multisport|triat|aerob/i.test(text));

/** Lista man velger fra: figur, navn og Garmins navn på idretten. */
/** @type {[string, string, string][]} */
export const SPORTS = [['tennis', 'Tennis', 'tennis'], ['padel', 'Padel', 'padel'], ['squash', 'Squash', 'squash'], ['ski', 'Langrenn', 'cross_country_skiing'], ['tur', 'Fjelltur', 'hiking'], ['ga', 'Gåtur', 'walking'], ['sykkel', 'Sykling', 'cycling'], ['svom', 'Svømming', 'swimming'], ['alpint', 'Alpint', 'resort_skiing'], ['topptur', 'Topptur', 'backcountry_skiing']];
/** Det man velger når idretten ikke står i lista. @type {[string, string, string][]} */
const REST = [['lop', 'Løping', 'running'], ['kondisjon', 'Annen kondisjon', 'other_cardio'], ['klokke', 'Annet', 'other']];
/** Raden i lista. @param {string} k */
export const entry = (k) => [...SPORTS, ...REST].find((s) => s[0] === k) ?? REST[2];
/** @type {Record<string, Fields>} */
const FIELDS = { lop: { km: 'km' }, ski: { km: 'km', h: true }, ga: { km: 'km', h: true }, sykkel: { km: 'km', h: true }, tur: { km: 'km', h: true, up: true }, topptur: { km: 'km', h: true, up: true }, alpint: { h: true }, svom: { km: 'm' } };
/** @param {string} icon @returns {Fields} */
export const fieldsOf = (icon) => FIELDS[icon] ?? {};

/** Rekkefølgen i lista: det som er lagt inn for hånd oftest, øverst. Øktene fra klokka teller ikke, siden de kommer av seg selv. Styrke og løping står først til det er noe å gå etter, og «Annet» alltid nederst.
 * @param {{type:string, source:string, name:string, sport?:string}[]} log @returns {string[]} */
export function sportOrder(log) {
  /** @type {Map<string, number>} */ const n = new Map();
  for (const w of log) if (w.source === 'manual') { const k = w.type === 'annet' ? sportIcon(w.sport ?? w.name) : w.type; n.set(k, (n.get(k) ?? 0) + 1); }
  return [...['styrke', 'lop', ...SPORTS.map((s) => s[0])].sort((a, b) => (n.get(b) ?? 0) - (n.get(a) ?? 0)), 'kondisjon', 'klokke'];
}
