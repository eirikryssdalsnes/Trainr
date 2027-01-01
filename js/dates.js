// Datoer lagres som 'ÅÅÅÅ-MM-DD' i norsk tid. Regning skjer på datoen alene, så sommertid ikke gir feil.
export const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
export const DAYS = ['Søndag', 'Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag'];

const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Norsk dato for et tidspunkt. @param {number} [ms] */
export function dateKey(ms = Date.now()) {
  const p = Object.fromEntries(dateFmt.formatToParts(ms).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
/** Norsk klokkeslett, 'TT:MM'. @param {number} ms */
export const timeOf = (ms) => timeFmt.format(ms);
/** Hilsenen øverst på Oversikt, etter norsk tid. Natten er kveld fram til klokka fire. @param {number} ms @param {string} [name] */
export const greeting = (ms, name) => { const h = Number(timeOf(ms).slice(0, 2)); return `God ${h < 4 || h >= 18 ? 'kveld' : h < 10 ? 'morgen' : h < 12 ? 'formiddag' : 'ettermiddag'}${name ? `, ${name}` : ''}`; };

/** @param {string} key */
const utc = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
/** @param {number} y @param {number} m måned 1–12 @param {number} d */
export const makeKey = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
/** @param {string} key */
export const parts = (key) => { const [y, m, d] = key.split('-').map(Number); return { y, m, d }; };
/** @param {string} key @param {number} n */
export const addDays = (key, n) => new Date(utc(key) + n * 864e5).toISOString().slice(0, 10);
/** Antall dager fra a til b. @param {string} a @param {string} b */
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
/** 0 = søndag. @param {string} key */
export const weekday = (key) => new Date(utc(key)).getUTCDay();
/** Mandagen i samme uke. @param {string} key */
export const weekStart = (key) => addDays(key, -((weekday(key) + 6) % 7));
/** @param {number} y @param {number} m måned 1–12 */
export const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** @param {string} ym 'ÅÅÅÅ-MM' @param {number} n */
export function addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); }

/** Flytter et tidspunkt til en ny dato, med samme norske klokkeslett også over sommertid. @param {number} ms @param {string} date */
export function moveTo(ms, date) {
  const t = ms + daysBetween(dateKey(ms), date) * 864e5, want = timeOf(ms);
  return [t, t - 36e5, t + 36e5].find((x) => timeOf(x) === want && dateKey(x) === date) ?? t;
}
/** '27. desember', med årstall når det ikke er i år. @param {string} key @param {string} [today] */
export function longDate(key, today = dateKey()) { const { y, m, d } = parts(key); return `${d}. ${MONTHS[m - 1]}${y === parts(today).y ? '' : ' ' + y}`; }
/** Som longDate, men uten årstall når dagen er mindre enn et halvt år unna. I januar er «23. desember» tydelig nok. @param {string} key @param {string} today */
export const nearDate = (key, today) => longDate(key, Math.abs(daysBetween(key, today)) < 183 ? key : today);
/** '27. des' @param {string} key */
export const shortDate = (key) => `${parts(key).d}. ${MONTHS[parts(key).m - 1].slice(0, 3)}`;
/** 'Søndag 27. desember' @param {string} key @param {string} [today] */
export const dayDate = (key, today) => `${DAYS[weekday(key)]} ${longDate(key, today)}`;
