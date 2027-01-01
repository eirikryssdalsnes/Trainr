// Navnene på øktene fra klokka. Garmin skriver «Asker Tennis», appen viser «Tennis i Asker». Navnet i databasen endres ikke.

/** Aktivitetene slik Garmin skriver dem, og ordet appen bruker. Lengste treff gjelder. @type {Record<string, string>} */
const SPORTS = {
  løping: 'Løping', løpetur: 'Løpetur', running: 'Løping', run: 'Løping', terrengløping: 'Terrengløping', stiløping: 'Stiløping', 'trail running': 'Terrengløping', gateløping: 'Løping', 'street running': 'Løping', baneløping: 'Baneløping', 'track running': 'Baneløping',
  gåtur: 'Gåtur', gåturer: 'Gåtur', gange: 'Gåtur', fottur: 'Gåtur', fotturer: 'Gåtur', walking: 'Gåtur', walk: 'Gåtur', hiking: 'Gåtur', hike: 'Gåtur', fjelltur: 'Fjelltur', turgåing: 'Gåtur',
  sykling: 'Sykling', sykkeltur: 'Sykkeltur', cycling: 'Sykling', biking: 'Sykling', ride: 'Sykling', landeveissykling: 'Landeveissykling', 'road cycling': 'Landeveissykling', 'road biking': 'Landeveissykling', terrengsykling: 'Terrengsykling', 'mountain biking': 'Terrengsykling', grussykling: 'Grussykling', 'gravel cycling': 'Grussykling',
  ski: 'Ski', skitur: 'Skitur', skiing: 'Ski', langrenn: 'Langrenn', 'cross country skiing': 'Langrenn', skøyteski: 'Skøyteski', alpint: 'Alpint', 'resort skiing': 'Alpint', 'resort skiing/snowboarding': 'Alpint', snowboard: 'Snowboard', snowboarding: 'Snowboard', topptur: 'Topptur', randonnee: 'Topptur', 'backcountry skiing': 'Topptur', skøyter: 'Skøyter', 'ice skating': 'Skøyter',
  tennis: 'Tennis', padel: 'Padel', squash: 'Squash', badminton: 'Badminton', bordtennis: 'Bordtennis', pickleball: 'Pickleball', golf: 'Golf', fotball: 'Fotball', soccer: 'Fotball', basketball: 'Basketball', basket: 'Basketball', håndball: 'Håndball', volleyball: 'Volleyball', sandvolleyball: 'Sandvolleyball', ishockey: 'Ishockey', klatring: 'Klatring', climbing: 'Klatring', buldring: 'Buldring', bouldering: 'Buldring', yoga: 'Yoga',
  svømming: 'Svømming', swimming: 'Svømming', swim: 'Svømming', 'open water swimming': 'Svømming', roing: 'Roing', rowing: 'Roing', padling: 'Padling', kajakk: 'Kajakk', kayaking: 'Kajakk', surfing: 'Surfing', utholdenhet: 'Utholdenhet', kondisjon: 'Kondisjon', styrke: 'Styrke', styrketrening: 'Styrke', strength: 'Styrke', 'strength training': 'Styrke',
};
const LONGEST = Math.max(...Object.keys(SPORTS).map((k) => k.split(' ').length));
/** Ord foran aktiviteten som ikke er steder: «Rolig Løping» skal stå som det er. */
const NOT_PLACE = new Set('rolig rolige lang langt kort korte rask raske lett lette tung hard harde min mitt første siste ny god fin morgen formiddag lunsj ettermiddag kveld natt mandag tirsdag onsdag torsdag fredag lørdag søndag intervall intervaller terskel tempo fartlek restitusjon base anaerob anaerobic sprint test konkurranse trening økt innendørs utendørs innendørsbane mølle tredemølle virtuell virtual indoor outdoor treadmill trail road street open easy long short recovery threshold morning afternoon evening lunch night race my the garmin zwift strava polar whoop'.split(' '));

/** Steder som tar «på»: innlandsbyer, øyer og enkelte tettsteder. Byer i utlandet tar «i». */
const ON = new Set([
  // Byer og tettsteder i innlandet
  'Hamar', 'Lillehammer', 'Gjøvik', 'Elverum', 'Kongsberg', 'Kongsvinger', 'Hønefoss', 'Notodden', 'Rjukan', 'Voss', 'Vossevangen', 'Røros', 'Otta', 'Dombås', 'Dokka', 'Raufoss', 'Reinsvoll', 'Skreia', 'Lena', 'Moelv', 'Rena', 'Koppang', 'Tynset', 'Tolga', 'Oppdal', 'Støren', 'Geilo', 'Gol', 'Nesbyen', 'Fagernes', 'Beitostølen', 'Leira', 'Vinstra', 'Ringebu', 'Skeikampen', 'Sjusjøen', 'Bjorli', 'Hovden', 'Gaustablikk', 'Haukeli', 'Finse', 'Myrdal', 'Ustaoset', 'Haugastøl', 'Bardufoss', 'Setermoen', 'Andselv',
  // Steder på Østlandet og ellers som tar «på»
  'Jessheim', 'Gardermoen', 'Kløfta', 'Årnes', 'Skotterud', 'Magnor', 'Kolbotn', 'Nesodden', 'Nesoddtangen', 'Fornebu', 'Lysaker', 'Stabekk', 'Bekkestua', 'Kolsås', 'Sollihøgda', 'Hadeland', 'Toten', 'Ringerike', 'Romerike', 'Hedmarken', 'Helgeland', 'Jæren', 'Nordmøre', 'Sunnmøre', 'Vestlandet', 'Østlandet', 'Sørlandet', 'Bryne', 'Nærbø', 'Varhaug', 'Vigrestad', 'Klepp', 'Åndalsnes', 'Finnsnes', 'Andenes', 'Leknes', 'Svalbard',
  // Bydeler
  'Majorstuen', 'Majorstua', 'Grünerløkka', 'Frogner', 'Skøyen', 'Bislett', 'Ullern', 'Røa', 'Grorud', 'Stovner', 'Furuset', 'Manglerud', 'Ekeberg', 'Tøyen', 'Bygdøy', 'Sinsen', 'Storo', 'Laksevåg', 'Nesttun', 'Landås', 'Byåsen', 'Lade', 'Moholt',
  // Øyer
  'Askøy', 'Sotra', 'Stord', 'Bømlo', 'Tysnes', 'Karmøy', 'Osterøy', 'Radøy', 'Holsnøy', 'Bjorøy', 'Hitra', 'Frøya', 'Smøla', 'Averøy', 'Senja', 'Kvaløya', 'Hinnøya', 'Andøya', 'Langøya', 'Vestvågøya', 'Moskenesøya', 'Austvågøya', 'Dønna', 'Vega', 'Røst', 'Værøy', 'Nøtterøy', 'Tjøme', 'Hvaler', 'Jeløy', 'Jeløya', 'Tromøy', 'Tromøya', 'Hisøy', 'Justøya', 'Flekkerøy', 'Island', 'Færøyene', 'Grønland', 'Gotland', 'Öland', 'Bornholm', 'Sjælland', 'Fyn', 'Åland',
  'Kreta', 'Crete', 'Rhodos', 'Kos', 'Korfu', 'Corfu', 'Santorini', 'Mykonos', 'Naxos', 'Paros', 'Zakynthos', 'Karpathos', 'Samos', 'Lesvos', 'Kypros', 'Cyprus', 'Malta', 'Gozo', 'Mallorca', 'Menorca', 'Ibiza', 'Formentera', 'Gran Canaria', 'Tenerife', 'Lanzarote', 'Fuerteventura', 'La Palma', 'La Gomera', 'El Hierro', 'Madeira', 'Azorene', 'Sicilia', 'Sicily', 'Sardinia', 'Korsika', 'Corsica', 'Elba', 'Capri', 'Hvar', 'Krk', 'Bali', 'Lombok', 'Java', 'Phuket', 'Koh Samui', 'Ko Samui', 'Koh Phangan', 'Ko Pha Ngan', 'Koh Tao', 'Ko Tao', 'Koh Lanta', 'Ko Lanta', 'Boracay', 'Palawan', 'Siargao', 'Hainan', 'Hokkaido', 'Honshu', 'Kyushu', 'Okinawa', 'Jeju', 'Sri Lanka', 'Maldivene', 'Maldives', 'Zanzibar', 'Mauritius', 'Seychellene', 'Seychelles', 'Madagaskar', 'Kapp Verde', 'Cuba', 'Jamaica', 'Barbados', 'Aruba', 'Hawaii', 'Maui', 'Oahu', 'Kauai', 'Manhattan', 'Lantau', 'New Zealand', 'Tasmania',
].map((p) => p.toLowerCase()));
/** Endelser som nesten alltid tar «på»: øyer, fjell, vidder og nes. Byer på -ås, -sund, -vik og -dal tar «i». */
const ON_END = /(?:.øy|.øya|.øyene|.øyane|holmen|.fjell|.fjellet|.vidda|.vidden|.kollen|.toppen|.åsen|.heia|.moen|.neset|.odden|.sletta|.stølen|.setra|.platået| island| islands)$/;

const OFF = new Set(['hafjell', 'kvitfjell', 'narvikfjellet', 'rhode island']);

/** «på» eller «i» foran et sted. learned er det brukeren har rettet selv. @param {string} place @param {Record<string, string>} [learned] */
export function wordFor(place, learned = {}) { const p = place.toLowerCase(); return learned[p] ?? (ON.has(p) || (ON_END.test(p) && !OFF.has(p)) ? 'på' : 'i'); }

/** Steder skrives med stor forbokstav og uten tall og tegn. Alt annet er noe noen har skrevet selv. @param {string[]} place */
const isPlace = (place) => /^\p{Lu}/u.test(place[0]) && place.length <= 5 && !place.some((w) => NOT_PLACE.has(w.toLowerCase()) || !/^[\p{L}.'’-]+$/u.test(w) || w === '-' || (SPORTS[w.toLowerCase()] && !(place.length === 1 && w === 'Ski'))) && place.every((w, i) => !i || /^\p{Lu}/u.test(w) || /^(de|del|della|di|da|do|dos|das|la|le|les|el|al|an|am|und|og|and|of|the|i|på|ved|sur|en)$/.test(w));
/** Ordene klokkene bruker om langrenn. */
const SKI = /^(ski|skiing|skitur|skigåing|langrenn|langrennsski|skøyteski|skøyting|skøyte|skate|skating|klassisk|classic|fristil|freestyle|cross|country|cross-country|xc|nordic|nordisk|[([]?(skøyting|klassisk|skate|classic)[)\]])$/i;

/** Deler «Hakuba Goryu Ski» i sted og aktivitet, eller null når navnet ikke er skrevet slik. Uten sted er det tomt.
 * @param {string} name @param {string|null} [ski] ordet som brukes når klokka sier at det er langrenn @returns {{place:string, sport:string}|null} */
export function split(name, ski) {
  const words = name.trim().split(/\s+/);
  if (ski) {
    let n = words.length; while (n && SKI.test(words[n - 1])) n--;
    if (!n && words[0] === 'Ski' && /^(langrenn|skøyteski)$/i.test(words[1] ?? '')) n = 1; // byen Ski
    return n === words.length ? null : !n ? { place: '', sport: ski } : isPlace(words.slice(0, n)) ? { place: words.slice(0, n).join(' '), sport: ski } : null;
  }
  for (let n = Math.min(LONGEST, words.length - 1); n > 0; n--) {
    const sport = SPORTS[words.slice(-n).join(' ').toLowerCase()], place = words.slice(0, -n); if (!sport) continue;
    return isPlace(place) ? { place: place.join(' '), sport } : null;
  }
  return null;
}
/** Navnet slik appen viser det. @param {string} name @param {Record<string, string>} [learned] @param {string|null} [ski] */
export function turned(name, learned, ski) { const s = split(name, ski); return s ? (s.place ? `${s.sport} ${wordFor(s.place, learned)} ${s.place}` : s.sport) : name; }
/** Har brukeren rettet «i» til «på», eller omvendt? Da gjelder det alle økter fra stedet. @param {string} raw navnet fra klokka @param {string} text det brukeren skrev @param {string|null} [ski] @returns {{place:string, word:string}|null} */
export function lesson(raw, text, ski) {
  const s = split(raw, ski), t = text.trim().toLowerCase(), p = s?.place.toLowerCase(); if (!p) return null;
  const word = ['på', 'i'].find((w) => t.endsWith(` ${w} ${p}`)); return word ? { place: p, word } : null;
}
/** Navn klokka bruker når den ikke vet hva økten er. */
const VAGUE = new Set(['økt', 'cardio', 'multisport', 'workout', 'annet', 'other', 'aktivitet', 'activity']);
/** Ordet appen bruker for idretten klokka oppga, hvis den kjenner det. @param {string} key @returns {string|undefined} */
export const sportWord = (key) => SPORTS[key.toLowerCase().replace(/_v\d+$/, '').replace(/_/g, ' ')];
/** Navnet fra klokka med en annen idrett: «Asker Cardio» blir «Tennis i Asker», og «Økt» blir «Tennis». Et navn noen har skrevet selv, blir stående. @param {string} name @param {string} sport @param {Record<string, string>} [learned] */
export function swapped(name, sport, learned) {
  const words = name.trim().split(/\s+/), known = (/** @type {string[]} */ l) => { const t = l.join(' ').toLowerCase(); return !!SPORTS[t] || VAGUE.has(t) || VAGUE.has(t.replace(/^free /, '')); };
  for (let n = Math.min(LONGEST, words.length); n > 0; n--) {
    if (!known(words.slice(-n))) continue;
    const place = words.slice(0, -n); return !place.length ? sport : isPlace(place) ? `${sport} ${wordFor(place.join(' '), learned)} ${place.join(' ')}` : name;
  }
  return name;
}
