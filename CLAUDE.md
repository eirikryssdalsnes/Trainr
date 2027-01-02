Les denne før du svarer eller koder i prosjektet. Appen heter Trainr.

## Mål

En treningslogg for Eirik og noen få i familien og nære bekjente, på iPhone og Android (utvidet 28. desember 2026). Den skal vise treningsøkter i en kalender, gjøre det raskt å logge styrke manuelt, og hente søvn, skritt, hvilepuls, HRV og aktiviteter fra klokka.

Utenfor omfanget: måltider, merker, streaks og deling av økter mellom brukere. Ikke foreslå dette uten at Eirik spør.

En treningstrener er planlagt, men ikke bygget. Se «Treneren» nederst. Ikke begynn på den før Eirik sier fra.

## Slik jobber du med Eirik

- Svar på norsk, kort og enkelt. Forklar teknisk stoff uten sjargong.
- Vær kritisk. Velg det som er best for appen, også når det betyr å si imot instruksen eller Eirik.
- Si tydelig hva som er usikkert. Ikke kom med ideer som ikke er gjennomtenkt.
- Ta små tekniske valg selv, og nevn dem i én setning. Spør først når valget koster penger, sletter data eller endrer funksjon eller utseende.
- Si hva du har testet og hva du ikke har testet.
- Ber Eirik om at noe fikses, legges det ut i appen, med mindre han sier noe annet. Kommenterer han ikke et forslag, er han enig.
- Alt som lages til Trainr, lagres i GitHub, også koden bak filmene.
- Større endringer i utseende vises først som bilder fra appen eller skisser, så Eirik kan velge før noe legges ut. Skriver han «ikke endre noe», skal ingenting legges ut.
- Når noe må gjøres av Eirik (GitHub, Supabase, Garmin), gi nøyaktige steg, ett om gangen.

## Kilder, i prioritert rekkefølge

1. Det Eirik sier i chatten
2. Denne instruksen. `CLAUDE.md` i repoet er alltid den nyeste utgaven. Er teksten i Claude-prosjektet en annen, gjelder `CLAUDE.md`. Instruksen oppdateres og sendes bare når Eirik ber om det, ikke etter hver endring (bestemt av Eirik 28. desember 2026). Er den og koden uenige, gjelder koden og det Eirik har sagt sist.
3. `prototype-mono.html` i Claude-prosjektet: utgangspunktet for layout, tekster, ikoner og oppførsel. Layouten i appen er bygget om flere ganger siden 29. desember 2026, så for skjermene gjelder denne instruksen og koden
4. Klikkbar prototype, siden «Appen»: https://claude.ai/artifact/5ZtEY4PGCvBgbxudFpbPmH

Prototypen er bare bakgrunn nå. Alle tall i den er eksempeldata og skal ikke inn i appen.

## Teknisk oppsett

- App: PWA i vanlig HTML, CSS og JavaScript-moduler, uten rammeverk, biblioteker eller nedlastede pakker (bestemt 27. desember 2026, i stedet for Vite, React og TypeScript). Typer skrives som JSDoc og kontrolleres med TypeScript. Legges på hjemskjermen på iPhone.
- Kode: GitHub-repoet eirikryssdalsnes/Trainr, adskilt fra Fristet. Publiseres med GitHub Pages fra `main` under `/Trainr/`, med stor T.
- Database: eget Supabase-prosjekt, Trainr (`cvhzlaeuzomjfazuzcza`, Stockholm, gratisplan), med innlogging og Row Level Security på alle tabeller. Gratisplanen pauser prosjektet ved lite bruk i en uke; det gjenåpnes i Supabase, og appen virker lokalt imens. Sjekk kostnad og få ja fra Eirik før du oppretter noe.
- Lokalt først: økter lagres på telefonen (IndexedDB) med en gang og synkes etterpå. Logging må virke uten nett.
- Eiriks Garmin hentes av en Supabase Edge Function på tidsplan. For alle andre hentes klokka av telefonen deres, se «Klokker for andre brukere».

Filer:

- `js/data/program.js`: øvelsene, egne øvelser og egne navn (`useMine`), søk og likhet. `js/data/muscles.js`: musklene og rådet for hver øvelse. `js/data/body.js`: kroppsfiguren
- `js/data/how.js`: stegene under «Slik gjør du». `js/data/film.js`: hvilke øvelser som har film. `film/`: filmene. `tools/film/`: koden som lager dem
- `js/data/sports.js`: idrettene, hvilke tall de har, hvilke som er kondisjon, og rekkefølgen i lista
- `js/superset.js`: supersett. `js/views/strength.js`: Styrke og resultatene på øvelsessiden. `js/views/graph.js`: grafene
- `js/place.js`: snur navnene fra klokka, og velger «i» eller «på»
- `js/views/exercise.js`: muskelfiguren, øvelsessiden og skjemaet for egne øvelser
- `js/data/icons.js`: figurene fra prototypen, og nye i samme stil
- `js/state.js`: tilstand og handlinger. `js/db.js`: lagring. `js/calc.js`, `js/dates.js`, `js/format.js`: beregninger, datoer og tall
- `js/form.js`: løpeformen (tempoet på en vanlig tur, justert). `js/vo2.js`: egne estimater på VO2-maks og 5 km. `js/insight.js`: setningen etter økten og kollisjoner i ukeplanen
- `js/views/`: skjermene. `js/morph.js`: oppdaterer siden. `css/app.css`: fargene ligger øverst
- `js/health.js`: utvalg, snitt og perioder for helsedata
- `js/gestures.js`: alle bevegelser: ark, sveip, grafer, holde inne, dra planlagte økter og øvelser, og flatene som vokser. `js/device.js`: lyd og skjerm som holder seg på
- `js/pause.js`: varselet når pausen er over. `supabase/pause.sql` og `supabase/functions/pause`: serverdelen
- `js/account.js` og `js/views/account.js`: bruker, som i Fristet. `js/sync/`: innlogging og synk. `supabase/schema.sql` og `supabase/garmin.sql`: databasen
- `js/watch/`: klokkene til andre brukere. `watch.js`: valg, tilkobling og henting. `tls.js` og `tunnel.js`: den krypterte veien til Garmin. `garmin.js` og `brands.js`: oversettelse. `weather.js`: temperatur til dem som har sagt ja. `js/views/watch.js`: klokkevalg og veiledninger
- `js/platform.js`: iPhone, Android eller PC, og om appen er installert. `js/back.js`: tilbakeknappen på Android. `js/intro.js` og `js/views/intro.js`: introen. `js/views/install.js`: velkomst i nettleseren
- `personvern/`: personvernsiden, som Polar krever
- `sw.js`: lages av `tools/build-sw.mjs` og gjør at appen virker uten nett. Verktøyet skriver også lista over moduler i `index.html`, så alt hentes samtidig ved oppstart

Før hver publisering:

```
node tools/build-sw.mjs
node --test tests/*.test.js
tsc -p jsconfig.json
```

Uten det første steget får ikke telefonen den nye versjonen. En test sier fra hvis det er glemt.

## Sikkerhet

- Eiriks Garmin-nøkkel ligger bare som hemmelighet i Supabase. Aldri i kode, repo, logger eller chat. Be aldri Eirik lime den inn i chatten.
- Bare Supabases offentlige nøkkel får ligge i appen. Service role-nøkkelen brukes kun på serveren.
- Ingen ekte trenings- eller helsedata i repoet, heller ikke som testdata.
- Garmin-nøklene til andre skal aldri til serveren, databasen eller Eirik. Garmins vilkår forbyr å dele nøkkelen. De ligger bare på telefonen til den enkelte (`kv` → `watch`), og sendes bare kryptert til Garmin.
- Søvn, stress og andre helsedata fra andres klokker ligger bare på telefonen deres (`kv` → `health`) og synkes aldri. Veiledningen lover dette, så det må ikke endres uten at teksten der og i `personvern/` endres.
- Nøkkelen som signerer varsler, er laget på serveren og ligger bare i databasen (`private.config`). Den hentes aldri ut.
- Registreringen er åpen mens familien lager brukere, og stenges i Supabase etterpå.

## Design: Leire

Moderne, minimalistisk og bare mørkt tema. Skal ikke se KI-laget ut: ingen gradientflater, emojier, pynt eller forklarende småtekst, og ingen skjemaer med grå bokser og etikett over hvert felt. Skal heller ikke herme etter Strava og Garmin. Fargene ligger øverst i `css/app.css`.

| Bruk | Farge |
| --- | --- |
| Bakgrunn | `#141110` |
| Kort | `#211c1a` |
| Felt i kort og bunnmeny | `#2f2826` |
| Knapper og valgt segment | `#4a403c` |
| Hovedfarge, styrke, hovedknapp | `#d9a08b` (tekst på: `#16100e`) |
| Brunt felt: faste økter og styrke | `#3e312c` |
| Knapp i brunt felt, valgt fane | `#513e37` |
| Kondisjon: løping, langrenn, sykling, svømming, gange, fjelltur, topptur | `#9db8c4` |
| Andre idretter: tennis, padel, squash, alpint, yoga og lignende | `#b6bd8d` |
| Helse | `#d9c6a8` (sand) |
| Tekst: vanlig, dempet, svak | `#ffffff`, `#cac9c8`, `#a2a09f` |
| Slett og forkast | `#ff7089` tekst, `#ff4f6e` knapp |

- Tre farger på økter (bestemt av Eirik 1. januar 2027): kondisjon er blå, styrke er oransje, og resten er grønt. `colorOf` i `js/views/ui.js` og `isCardio` i `js/data/sports.js` avgjør. Ingen nye farger uten at Eirik har valgt dem.
- **Alt som hører til en økt, har fargen til økten**, også pulssoner, runder og grafer. Pulssonene har fem toner av fargen, lysere jo høyere sone (`.zones` i `css/app.css`, rettet 2. januar 2027). På Løping er alt blått.
- Helse er i sand, både felt, faser og grafer.
- Fylt farge er en økt som er gjort. En økt som er planlagt, har bare kant, og svak figur i månedskalenderen.
- Søyler er brede og nesten kant i kant, med samme form overalt (`columns` i `js/views/tabs.js`, liggende i `.lap-b`). Ingen tynne, runde søyler. Søyler brukes til mengde (tid, km, skritt). Hvilepuls, HRV og vekt vises som kurve.
- Store tall og korte ord bærer sidene. Ord øverst bytter innhold (Måned/Uke, Styrke/Løping/Helse).
- Tekst og tall i skjemaer rettes rett på, uten bokser. Datoen er vanlig tekst som åpner telefonens kalender.
- Skrift: systemskrift (-apple-system, deretter Inter), med like brede tall.
- Avrunding: kort 22 px, rader 18 px, knapper helt runde. Trykkflater minst 44 px. Skrift i felt minst 16 px, så iPhone ikke zoomer.
- Ta hensyn til trygge soner øverst og nederst på iPhone.
- Ingen av nettleserens egne effekter: ingen firkantet ramme, blå markering eller hvite flater.
- Trykk utenfor et ark eller et spørsmål er det samme som lukkeknappen. Er tastaturet oppe, lukkes bare det først.
- Tall skrives på norsk: 82,5 kg, 2 480 kg. Enheter har små bokstaver (6 t 48 min), unntatt BPM. Timer og minutter som stort tall har store tall og små enheter (`bigMins` i `js/views/ui.js`).
- Datoer under et halvt år unna står uten årstall (`nearDate` i `js/dates.js`).
- Personvernsiden holdes kort. Det brukerne trenger å vite, skal stå i appen.

### Språk

- Enkelt og naturlig norsk. Vær på vakt mot setninger som er oversatt rett fra engelsk.
- Ingen generiske beskrivelser, og ikke gjenta det som alt står på siden.
- Appen gjetter ikke på grunner. Er grunnen tydelig i dataene, skrives den. Ellers skrives ingenting.
- Nøkkeltall som ikke kan stoles på, skal ikke være med.

### Ikoner

Hver øvelse har sin egen figur. Utstyret har samme farge som figuren med 62 % dekkevne. Bunnmenyen bruker `M` og skal ikke endres. Nye øvelser får ikon i samme stil, og øvelser brukeren lager selv, får `egen`. Figuren til en økt står uten sirkel i hele appen. Idretter får figur etter idretten (`sportIcon` i `js/data/sports.js`), og `klokke` når den er ukjent. Ingen avatarer av idrettsutøvere. Dyreavatarene for brukeren beholdes.

### Bevegelser

Bare der de forklarer noe eller sparer trykk. Ikke konfetti, tall som teller opp eller animasjon mellom fanene. Alt slås av når telefonen er satt til redusert bevegelse.

- Ark glir opp og kan dras ned. Sider glir inn fra høyre, og sveip fra venstre kant går tilbake. Måneder, uker, delene av Statistikk og stegene i introen sveipes.
- Grafer leses av med fingeren, og søylen under fingeren lyser opp.
- «Sett fullført» vokser til pausen (`grow`), og pausen synker mens tiden går. Økter vokser fram fra søylen eller blokken man trykker på, og krymper tilbake (`openBar`, `closeBar`).
- Musklene lyser opp øvelse for øvelse når en styrkeøkt er fullført (`toneSteps`).
- Sveip til siden går til forrige eller neste øvelse under en økt.
- Pluss og minus kan holdes inne, og tallet løper (`REPEAT`).
- Planlagte økter holdes inne og dras til en annen dag i uka, men ikke til en dag som er over.
- Øvelser i en fast økt dras i håndtaket til høyre. Med tastatur brukes pil opp og ned.
- Nye klassenavn må ikke finnes fra før i `css/app.css`. To like navn har ødelagt andre skjermer to ganger.

Appen skal gå glatt:

- Bare lag som er endret, tegnes på nytt (`renderSlots`). Fanene blir liggende når de er tegnet én gang, og det som har samme `data-key`, bygges aldri på nytt.
- I veiledninger og intro står toppen stille, og stegene glir side om side (`stack`).
- Bare `transform` og `opacity` skal bevege seg. Sider og ark er egne lag hele tiden (`will-change`), så teksten ikke hopper.
- Ikke bruk `inert` på hele lag på telefon. Laget merkes med `aria-hidden`, og `app.js` stopper trykk på det.
- Et trykk mens noe glir ut, skal aldri gå tapt.
- Unngå gjennomsiktige grupper i ikoner, `:has()` og store skygger, som er tunge for Safari.

### iPhone og Android

Samme utseende, men tilpasset. `<html>` får klassen `ios`, `android` eller `desktop`, og `installed` eller `browser`.

- Android: tilbakeknappen lukker ett lag om gangen, og går til Oversikt før appen lukkes. Nye lag må inn i `layers()` i `js/back.js`. Ikke eget kantsveip. Apple Watch vises ikke i klokkevalget. Mindre luft øverst. Tastaturet skyver arkene opp (`interactive-widget`).
- iPhone: kantsveip.
- Ingen vibrasjon i selve appen. Varselet når pausen er over, kan vibrere.

## Skjermer og funksjon

Fire faner i en flytende bunnmeny: Oversikt, Kalender, Trening, Statistikk. I koden heter den første `idag` og den siste `utvikling`.

**Hjemskjerm:** nye som åpner appen i nettleseren på telefon, møter bare en velkomst som ber dem følge meldingen fra Eirik og åpne Trainr fra hjemskjermen. «Fortsett i nettleseren» slipper dem videre til introen. Vises ikke fra hjemskjermen, på PC, eller for dem som er logget inn eller har data i nettleseren (`init` i `js/state.js`). På iPhone har hjemskjermen egen lagring, så man må logge inn på nytt der.

**Intro:** velkomstside med figurer som glir forbi, og så seks steg man prøver selv: sett, kalender, ukeplan, løpeform, film av en øvelse og klokke. Kryss hele veien. Vises én gang per telefon, og kan åpnes igjen fra Bruker. Helst én setning per steg. Steget om framgang sier at tallene er justert for bakker, varme og puls, og nevner ikke at de kan avvike fra klokka. Øvelsesfilmene er bare en hjelp og skal ikke komme tidlig. Tallene er eksempler og lagres ikke.

**Oversikt:** ikke fyll på med mer. Søvn skal ikke stå her.

- Hilsen, samlet tid og «4 økter siste 7 dager», som åpner alle øktene.
- Sju dager med én søyle per økt, med figur og minutter. Lengden er tiden, og alt over 150 minutter er like høyt.
- Under: siste økt, med musklene når det er styrke, og setningen om økten når den har noe å si.
- Ingen økter siste 7 dager: tom graf med «Ingen økter denne uka», og siste økt under. Ikke vis lengre perioder.
- Ingen økter i det hele tatt: «Kom i gang» med tre valg.

**Alle økter:** samme fylte blokker som i Kalender, delt i måneder. Filteret er Alle, Styrke, Løping, Annen kondisjon (de andre blå) og Annet (de grønne).

**Kalender:** to visninger, Måned og Uke.

- Måned: figurer per dag i fargen til økten, og sum av økter, tid og løpte km. Trykk på en dag for å se øktene, også de som er planlagt. Planlagte økter som ikke er gjort, har svak figur fra og med i dag. Man kan bla fram til den siste måneden det kan planlegges for (`lastMonth`).
- Uke: én rad per dag. Økter som er gjort, er fylt, og de som er planlagt, har kant.
- Pluss på en dag legger til en økt, eller planlegger når dagen ikke har vært.

**Legg til og planlegg:** én liste med alle idrettene, med det som er lagt inn for hånd oftest, øverst (`sportOrder`). Styrke har faste økter under seg. «Annen kondisjon» og «Annet» står nederst. Samme liste brukes når man planlegger og når man bytter idrett.

**Løping og andre idretter** legges inn på en side i fargen til typen, med store tall. Hvilke tall som vises, følger idretten (`FIELDS` i `js/data/sports.js`): løping har km, minutter og sekunder, svømming har meter, og fjelltur og topptur kan få høydemeter.

**Idretten** velges av brukeren og følger ikke navnet på økten (bestemt av Eirik 1. januar 2027). På økter fra klokka legges valget i `pick`, og `sport` røres ikke. Vet ikke klokka idretten, brukes navnet klokka ga, aldri det brukeren skriver (`sportOf` i `js/calc.js`).

**Øktdetaljer:** et felt øverst i fargen til typen, med ett stort tall: sett, km eller tid. For løpeturer ligger pulsen gjennom turen i feltet. Det som mangler, vises ikke.

- Løping: tempo, tid, snittpuls, høyeste puls, høydemeter, temperatur, og «På flat vei» når det skiller minst 5 sekunder. Kadens vises ikke.
- Langrenn og gange: fart i km/t uten pauser, og «I bevegelse» når pausene var lange. Langrenn har runder som løping.
- Ballspill: tiden er hovedtallet, og km fra klokka vises ikke. Det brukeren skriver selv, vises alltid.
- Alpint: km uten heis, nedkjøringer, toppfart og meter ned.
- Fjelltur og topptur: meter opp og ned, høyeste punkt og temperatur.
- Så notat, pulssoner og runder som liggende søyler.
- Bare starttidspunktet vises, og det står ikke at en økt er logget manuelt. Navn, dato, idrett og tall kan endres. Sletting må bekreftes.
- Styrkeøkter fra klokka får «Legg til øvelser», og andre økter kan gjøres om til styrke i redigeringen. Øvelser, sett og vekt fylles inn etterpå.

**Muskler trent:** i øktdetaljene for styrke. Kroppen forfra og bakfra med tre faste toner fra lyst til mørkt: «Aktivert» (under 2 sett), «Trent» (2–3,5) og «Godt trent» (4 eller mer). Tallene vises aldri for brukeren. Et trykk på en muskel viser navnet og øvelsene som traff den. Øvelsene under kan åpnes.

**Navn fra klokka:** «Asker Tennis» vises som «Tennis i Asker» (`titleOf`). Navnet i databasen endres ikke. «På» kommer fra en liste og fra endelser som «-øya». Retter brukeren «i» til «på», gjelder det alle økter fra stedet (`settings` → `*` → `word`). Skriver brukeren et eget navn, ligger navnet fra klokka i `raw`, og kommer tilbake når feltet tømmes.

**Setning om økten:** bare på siste økt på Oversikt, høyst én, og bare når den sier noe tallene ikke viser. Vises ikke når økten er mer enn to dager gammel (`current` i `js/insight.js`).

- Styrke: vekten gikk opp etter minst tre økter på samme vekt, eller den har vært lik i fem økter uten flere reps (sies én gang). Aldri om rekorder eller enkeltsett.
- Løping: bakker og varme kostet minst 20 sekunder per km. Varme nevnes aldri under 15 grader.
- Høy puls nevnes bare når treningen viser hvorfor: lite løping i det siste, eller en lang eller hard tur dagen før. Gjelder ikke intervaller.
- Aldri en påstand om formen ut fra én tur.

«Reps igjen» per sett og «Hvordan føltes økten?» er fjernet. Ikke foreslå dem uten at Eirik spør. Eldre svar (`rir` og `feel`) kan ligge i dataene, men brukes ikke.

**Trening:** øverst «Start økt», den tydeligste knappen i appen. Den er stor med figur når det ikke finnes faste økter, og en smalere rad når det gjør det. Skjules mens en økt er i gang. Under: faste økter i brunt felt, med figurene, sett × reps og egen startknapp. Nederst «Øvelser». «Ny fast økt» står øverst til høyre. Faste økter lages, endres og slettes i appen (navn, øvelser, rekkefølge, sett, reps og supersett). Sett og reps som er valgt der, gjelder foran forrige gang. En styrkeøkt som ikke er startet fra en fast økt, kan lagres som en. Appen starter uten faste økter. Sletting må bekreftes og rører ikke loggede økter.

**Øvelser:** favorittene med vekten man tar nå. Den kan også legges inn her, utenom øktene (`own`).

**Øvelsesside:** åpnes fra Øvelser, Statistikk, øktdetaljene, listen der man velger øvelse, og «Mer» under en økt.

- Tre ord øverst: Resultat, Bevegelse (filmen) og Muskler. Fra Statistikk åpnes Resultat.
- Resultat: sist og gangen før, rekord, graf (3 mnd, 6 mnd, 1 år) når øvelsen er gjort tre ganger, og historikk.
- Rekord legges inn for hånd og står bare her. Appen regner den ikke ut og sier aldri noe om den. Det er en svært liten tilleggsfunksjon.
- «Slik gjør du» er tre korte steg (`js/data/how.js`), med et råd under. Rådene handler om hvordan øvelsen gjøres eller hva som endrer effekten, aldri generelle beskrivelser.
- Muskelfordelingen («Primært» og «Sekundært») bygger på forskning, se `claude/muskelfordeling.json` i Claude-prosjektet.
- Alle øvelser kan få eget navn, og søket finner fortsatt det gamle.

**Øvelsesfilmene:** ligger i `film/` og lages av koden i `tools/film/` (se README der). Samme figur i alle: uten ansikt, med formen fra muskelfiguren og musklene farget. Filmen hentes først når den skal vises, så appen ikke blir treg. Nye øvelser skal ha film, figur, steg, råd og muskler.

**Egne øvelser:** navn, muskler og om de logges med kg, kroppsvekt eller tid. Ligger i `settings` med id `egen-…`. Slettes de, beholder gamle økter navnet. «Brede armhevinger» er tatt ut (`gone`), men finnes for gamle økter.

**Ukeplan:** er Uke i Kalender. Én uke om gangen, tolv uker tilbake og åtte fram. En planlagt økt har idrett, dag og én linje om hva man skal gjøre («6 km rolig»), likt for alle idretter. Den får hake når en økt av samme type er gjort samme dag. For andre idretter enn løping og styrke må også idretten stemme, så planlagt tennis ikke får hake av en skitur (`planDone`). Styrkeøkter i dag kan startes derfra. En tom uke kan fylles med «Kopier uka før». Planen vises ikke på Oversikt. «Tung beinøkt dagen før» vises på en hard løpetur når dagen før har en beinøkt, planlagt eller gjort. Det er bare et varsel, og ingenting flyttes av seg selv.

**Logging:** én øvelse om gangen fyller skjermen, med store tall for kg og reps.

- Streken øverst viser alle settene i økten. «Vis alle» åpner lista over øvelsene, med «Legg til øvelse», notat og «Forkast økten».
- Settene ligger som brikker under knappen, og et fullført sett rettes ved å trykke på det. Nederst står neste øvelse.
- Pausen fyller skjermen i hovedfargen, med tiden som er igjen og neste sett. «+ 30 sek», «Hopp over» og «Vis sett».
- Kg og reps er fylt ut fra forrige gang, og forrige resultat vises for hvert sett. Er øvelsen aldri gjort, er vekten tom til den er skrevet inn.
- Endrer du vekt, følger de neste ufullførte settene med. Reps gjør ikke det.
- «Sett fullført» starter pausen. Den er 90 sekunder til noe annet er valgt for øvelsen. Lyd når den er over mens appen er åpen, ellers et varsel.
- «Mer» på en øvelse: pause, «Om øvelsen», oppvarmingssett, supersett, bytt, flytt og fjern. Pausetid hører til øvelsen og synkes.
- Supersett (`js/superset.js`): to øvelser annenhver gang, med pause når begge er gjort. De har samme tall i `pair` og ligger alltid etter hverandre.
- Oppvarmingssett (`warm`) teller ikke i framgang eller antall sett.
- Skjermen holdes på under økten, til det har gått 30 minutter uten et sett.
- Etter tre timer spør appen om økten er glemt. Den regnes da som ferdig ett minutt etter siste sett.
- Øvelser velges med søk, favoritter og muskelgruppe. I en muskelgruppe står det som ble gjort sist, øverst. «Bytt øvelse» viser det som ligner mest først blant dem som ikke er gjort. Søk går alltid gjennom alle øvelsene.
- Øvelser med kroppsvekt logges med reps og ev. ekstra kg, planker i sekunder.
- Økten kan minimeres til en linje over menyen. I pausen viser linja hvor mye som er igjen.
- Etterregistrering og redigering av styrke bruker siden med alle øvelsene under hverandre, i samme stil som under økten.
- Hvert sett lagres straks. Lukkes appen, fortsetter økten der den var. Tiden regnes fra starttidspunktet. Bare én økt kan være i gang.
- Appen spør før en økt starter, før den avsluttes med ufullførte sett, og før et fullført sett fjernes.

**Statistikk:** trening vises for 3 mnd, 6 mnd eller 1 år, og helse for 1 uke, 1 mnd eller 1 år.

- **Styrke** handler om vekten man trener med, ikke om rekorder (bestemt av Eirik 1. januar 2027). 1RM og volum vises ikke noe sted.
  - Øverst: musklene de siste sju dagene. «Trent» fra 4 sett og «Godt trent» fra 10 (`WEEK` i `calc.js`). Et trykk på en muskel viser øvelsene for den.
  - Under: én flis per øvelse, sist trent først, med vekten, repsene og kurven for de siste åtte øktene. Flisen åpner øvelsessiden.
- **Løping**, alt i blått:
  - Øverst bare km og antall turer siste 7 dager. Graf med km per uke, der en uke uten løping vises som en strek. Snittempo og snittpuls over uker vises ikke.
  - Løpeform: ett kort med 5 km, vanlig tur og én graf, «Siste 12 mnd» eller «Året før». Ikke kalenderår. Begge har samme skala. Feltet rundt linja er usikkerheten. Appen skriver ikke «ingen tydelig endring». Under står utgangspunktet, for eksempel «Ut fra puls 160, 8 km, 15 °C».
  - Pulssoner siste 30 dager, og siste turer.
- **Helse**, alt i sand: siste natt øverst, med timer, faser og score. Under: fliser for hvilepuls, HRV, skritt og VO2-maks. Stress og Body Battery vises ikke.
  - Er siste målte natt mer enn to dager gammel, krymper søvnfeltet til en rad. Kurver og søyler i flisene, og snittet på skritt, trenger minst tre målinger. Snittet på hvilepuls og HRV trenger minst fem netter.
  - Hvilepuls og HRV brukes bare når søvnen er målt i minst fem timer den natta (`trusted` i `js/health.js`).
  - Søvn, hvilepuls, HRV og skritt kan åpnes (`vital`). Nettene er liggende søyler som kan åpnes, med én setning om hvorfor scoren ble som den ble (`whySleep`). Setningen sier aldri antall poeng.
  - Mangler det målinger over tid, brytes linja, så den aldri viser noe som ikke er målt.
  - Dagen i dag teller ikke i snittet for skritt. «Hent nå» henter fra klokka med en gang (høyst én gang i minuttet).
  - Eirik har brukt klokka lite om natten siden november 2026, så alt i Helse må se riktig ut med få målinger.

**Vurdert og lagt bort:** tilpasset økt (ligger i `claude/tilpasset-okt.md`), linje ved ny vektrekord under økten, forslag til neste vekt, fast notat på øvelsen, skiver per side, kommentar til økta i øktdetaljene, og lys sand i hele appen. Ikke foreslå dem på nytt uten at Eirik spør.

## Varsel når pausen er over

Bestemt av Eirik 29. desember 2026. Av til man slår det på, og kommer bare når Trainr ikke er åpen. Appen spør én gang per telefon når man er logget inn, også hos dem som alt hadde bruker (`offerPauseAlert`). Spørsmålet kommer etter klokke og vær, aldri under en økt, og ikke på PC eller der varsler ikke virker. Etterpå endres det under Bruker. Krever innlogging og nett, og på iPhone at appen er åpnet fra hjemskjermen (iOS 16.4 eller nyere).

- En nettapp kan ikke varsle selv fra bakgrunnen. Forlates appen med mer enn to sekunder igjen av pausen, sender `js/pause.js` tiden som er igjen til `pause_set`. Åpnes appen igjen, avlyses det.
- `pg_cron` kjører `private.pause_tick` hvert sekund mens noe venter, og jobben sletter seg selv når det er tomt. Den kaller funksjonen `pause`, som krypterer og signerer varselet og sender det til Apple eller Google.
- Databasen har bare adressen til telefonen (`private.push_devices`) og tidspunktet (`private.pause_alerts`). Varselet sier bare «Pausen er over». Adressen slettes når varselet slås av, ved utlogging, og når Apple eller Google sier at den ikke finnes.
- iPhone krever at et varsel alltid vises når det er sendt. Derfor avlyses det på serveren, ikke i `sw.js`.
- Innloggingen fornyes ti minutter før den går ut (`MARGIN` i `js/sync/sync.js`), så beskjeden kan sendes med en gang.
- Målt på serveren: ett til to sekunder fra pausen er over til Apple har svart. Ikke prøvd på en ekte telefon per 29. desember 2026.
- Kryptering og signering er dekket av `tests/push.test.js`. Endres funksjonen eller SQL-en, må det legges ut i Supabase på nytt.

## Beregninger

- Arbeidsvekt (`workWeight`): vekten flest sett ble gjort på, og den tyngste når det er likt. Ett tungt sett på slutten endrer den ikke. Kroppsvekt og planker måles i reps eller sekunder i alt.
- Muskler (`muscleSets`): et sett teller 1 for primære muskler og ½ for sekundære.
- Løpeform (`runForm`): alle turer regnes om til samme tenkte tur på flat vei, så det er formen som skiller dem. Hvor mye puls, distanse og grader over 15 betyr, læres av egne turer, med et forsiktig utgangspunkt. Varme starter på null. Pulsen er brukerens vanlige (nærmeste 10), distansen 8 km, eller 10 km når snittet er minst 9. Bygger på de siste tre årene. Nye turer teller mer enn gamle, og turer som skiller seg mye ut, teller mindre. Trenger seks turer, og vises ikke når siste tur er over 90 dager gammel. Mølle, turer under 2 km og turer uten puls er ikke med.
- VO2-maks og 5 km (`js/vo2.js`): egne estimater. Klokkas tall brukes aldri (bestemt av Eirik 28. desember 2026). Formlene er Daniels og Gilbert. Harde turer (nær makspuls i 12–75 minutter) måler farten rett fram og teller mest. Vanlige turer regnes om med løpeformen og måles mot puls, og appen lærer hvor mye de bommer for den enkelte. 5 km bygger på den siste harde turen og vises ikke når den er over 120 dager gammel. VO2-maks vises uten desimal, og ingen av dem vises når usikkerheten er for stor.
- Prøvd på Eiriks turer: uten hardturen 12. september gjettet modellen 49,0, og turen målte 49,1. Tallene i `TUNE` er valgt på hans turer alene, så de bør sjekkes når andre har løpt noe hardt.
- Uka starter mandag. Datoer følger norsk tid, ikke UTC.
- Skriv tester for beregningene. Feil tall ødelegger tilliten til appen.

## Datamodell

Samme oppskrift som i Fristet: én tabell, `records`, med én rad per post. `data` er posten slik den ligger på telefonen, så nye felter i appen ikke krever endringer i databasen. `rev` er et løpenummer databasen setter, og appen henter alt med høyere nummer enn det siste den har sett. Er en post endret to steder, vinner den nyeste.

- `watch`: klokkevalget og svaret om været
- `workouts`: dato, start, varighet, type (styrke, lop eller annet), navn, `sport`, `pick` (idretten brukeren har valgt på en klokkeøkt), km, `ownKm` (km er skrevet inn av brukeren), kilde (manual, garmin, polar eller whoop), garminActivityId, øvelser med sett og `pair`, og `note`. Fra Garmin: `gm` (høydemeter, belastning, kadens, treningseffekt, sekunder i pulssone 1–5, og for løping `gap` bakkejustert tempo i sekunder per km, `temp` temperatur, `in` for mølle, `mv` sekunder i bevegelse, `down`, `top`, og for alpint `runs`, `runKm` og `fast`; `null` betyr at det ikke finnes) og `laps` (km, sekunder, snittpuls, 1 ved pause). En slettet økt beholder bare id og tidspunkt, så slettingen kan synkes.
- `favorites`, `profile`, `settings` (pausetid, egen vekt, rekord, egne navn og egne øvelser per øvelse), `templates` (faste økter) og `plan` (ukeplanen): én post hver, med fast id. En post kan høyst være 20 000 tegn, så `trimPlan` fjerner de eldste planene
- Pågående økt og kladd ligger bare på telefonen.
- Alt som endres, noteres i `outbox` på telefonen og sendes når det er nett.

Garmin, skrevet av serveren og bare lesbart for eieren:

- `daily_health`: dato, søvn og faser, søvnscore, `sleep_parts` (hvordan klokka vurderte delene av natta), stress, HRV, hvilepuls, Body Battery, VO2-maks, skritt
- `garmin_sync`: når det sist ble hentet, feil, og når nøkkelen går ut
- `garmin_raw`: rådata som JSON, så feil kan rettes uten ny henting. Appen når ikke denne.
- Aktiviteter legges i `records` som økter med `source: garmin`, og synkes som andre økter.

Mangler data, vis «–», aldri 0.

## Klokker for andre brukere

Bestemt av Eirik 28. desember 2026. Garmin tillater ikke kall fra nettlesere, og nøkkelen kan ikke deles. Derfor går kallene gjennom en tunnel der serveren bare ser krypterte pakker.

- Valg: appen spør «Hvilken klokke har du?» etter registrering, og én gang hos dem som alt har bruker. Lukkes spørsmålet, kommer det ikke igjen. Det kan åpnes fra Bruker → Klokke og fra Helse. Eirik får ikke spørsmålet, men kan se veiledningene derfra. Limer han inn nøkkelen sin der, testes den uten å lagres.
- Veiledning per klokke, med tegninger der knappen som lyser fører videre. Steget huskes i en time, siden iPhone kan starte appen på nytt.
- Garmin-nøkkelen lages bare på Garmins nettside, ikke i Garmin-appen. Veiledningen sier det i første steg, og viser veien videre hvis man havner på forsiden etter innlogging, fordi en bruker strevde med å finne den.
- Garmin: `garmin-tunnel` (WebSocket) sender bytes til `personal.connectapi.garmin.com` og ingen andre steder, bare for innloggede. Telefonen gjør TLS 1.3 selv (`tls.js`) og kontrollerer sertifikatet mot GTS Root R4 og R1. Bytter Garmin sertifikatutsteder, stopper henting til `ROOTS` i `tunnel.js` er oppdatert.
- Polar og WHOOP: OAuth. `klokke` bytter koden i tilgang og henter data, men lagrer og logger ingenting. Tilgangen ligger på telefonen. Hemmeligheter i Supabase: `POLAR_CLIENT_ID`, `POLAR_CLIENT_SECRET`, `WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET`. Mangler de, viser knappen «Kommer snart». Adressen for retur er `https://eirikryssdalsnes.github.io/Trainr/`. WHOOP tillater ti brukere uten godkjenning.
- Polar er åpen for alle (bestemt av Eirik 28. desember 2026). Skal en klokke stenges, legges den i `CLOSED` i `js/watch/watch.js`, og da står det «Kommer snart».
- Polar hentes med Polars nye løsning, v4 (`polar4`). Første gang hentes øktene bakover til det har vært tomt i omtrent et år. Puls gjennom økten, høyde, kadens og runder tar ett kall per dag, og fylles på litt etter litt: løpeturer fra de siste tre årene, andre økter fra de siste 60 dagene. Bakkejustert tempo regnes ut fra høyden (Minetti 2002). Ruten stopper på serveren, og telefonen får bare avrundet startsted. Skritt hentes ikke.
- Den som koblet til Polar på den gamle måten, får bare økter synket etter tilkoblingen, og ser «Koble til på nytt» under Klokke. Polar skal nevnes som kilde i øktdetaljene.
- Apple Watch: kan ikke hentes av en nettapp. Veiledningen viser manuell logging.
- Hentes når appen åpnes, og jevnlig mens den står åpen, når det er over 5 minutter siden sist (bestemt av Eirik 29. desember 2026), eller med «Hent nå». Mens en økt er i gang, er grensen 30 minutter. Første gang fra Garmin: ett år helsedata og alle økter.
- Øktene lagres i `records` som vanlig, med `source` garmin, polar eller whoop. `garminActivityId` er da et fast tall laget av id-en hos Polar eller WHOOP.
- Klokkevalget (`watch`) synkes. Nøkkel, tilgang og helsedata gjør det ikke, og slettes når en annen bruker logger inn på telefonen.

En bruker koblet til Garmin fra mobilen 28. desember 2026, og en annen koblet til Polar samme dag og fikk økter tilbake til 2018. Begge virket. Ikke testet per 29. desember 2026: ekte innlogging hos WHOOP, Garmin-nøkkel på iPhone, og appen på en ekte Android-telefon.

## Garmin Personal API

Offisielt API for egne data. Nøkkelen lages på Garmin Connect på web: Settings → Personal API Key. Den varer 30, 90 eller 180 dager eller ett år.

Token: `POST https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token` med `Authorization: ApiKey <nøkkel>`. Svaret er ren tekst, ikke JSON, og varer 24 timer. Deretter GET mot samme vert med `Authorization: Bearer <token>`.

| Data | Sti | Maks periode |
| --- | --- | --- |
| Søvn per dag | `/sleep-service/sleep/dailySleep?date=` | 1 dag |
| Søvn, periode | `/sleep-service/sleep/dailySleepSummariesByDate?startDate=&endDate=` | 31 dager |
| Stress | `/usersummary-service/stats/stress/daily/{fra}/{til}` | 28 dager |
| Dagssammendrag | `/usersummary-service/v2/dailysummaries?startDate=&endDate=` | 1 år |
| HRV | `/hrv-service/hrv/daily/{fra}/{til}` | ukjent |
| Body Battery | `/wellness-service/wellness/bodyBattery/reports/daily?startDate=&endDate=` | 31 dager |
| Puls | `/wellness-service/wellness/dailyHeartRate?date=` | 1 dag |
| VO2-maks | `/metrics-service/metrics/maxmet/daily/{fra}/{til}` | ukjent |
| Aktiviteter | `/activitylist-service/activities/search/activities?start=&limit=&startDate=&endDate=` | sidevis |

Stiene er bekreftet mot Garmins egen klient (`garmin/connect-personal-api-python`) og ekte svar 27. desember 2026:

- Stress finnes bare som snitt per dag. Det hentes, men vises ikke i appen.
- VO2-maks kommer med desimal (`vo2MaxPreciseValue`).
- Stress, hvilepuls og Body Battery hentes fra dagssammendraget. Manglende verdier kommer som -1, -2 eller tomt.
- Aktivitetene går tilbake til 2021. Ett år med helsedata er hentet.
- Puls gjennom en økt klippes ut av dagens pulsmålinger, for økter fra de siste 60 dagene.
- Sett fra klokka brukes ikke.

Tall om hver økt (`gm`) kommer fra aktivitetslista og ligger på alle økter fra Garmin. Pulssoner, belastning og treningseffekt finnes på nesten alle løpeturer fra 2025, og bare unntaksvis før.

Temperaturen hentes av serveren fra Open-Meteo for Eiriks løpeturer, skiturer, fjellturer og toppturer (godkjent av ham 28. desember 2026). Startstedet rundes av til én desimal, omtrent 10 km, og sendes med dato. For fjellturer og toppturer sendes også omtrentlig høyde, så temperaturen ikke gjelder dalen. Endres det som sendes, må personvernsiden og spørsmålet i appen endres også. Stedet lagres ikke på økten. Gratis til privat bruk, men kilden må oppgis (CC BY 4.0). Den står under «Kilder» på personvernsiden, som åpnes fra Bruker, og ikke ellers i appen (bestemt av Eirik 28. desember 2026). Open-Meteo ber om lenke ved siden av tallene, så skal appen brukes av flere enn familie og kjente, må dette vurderes på nytt. Høyst fire kall samtidig, ellers svarer den 429. Andre spørres én gang, etter tilkobling eller neste gang de åpner appen (`weather` i klokkevalget, `null` til det er besvart). Lukkes spørsmålet, er svaret nei. Det kan endres under Bruker → Klokke. Ved ja sender telefonen avrundet sted og dato rett til Open-Meteo, og stedet er aldri innom databasen.

Runder (`laps`) hentes for løpeturer fra og med 2025, høyst 20 turer per henting. De finnes ikke i API-svarene (`/activity-service/activity/{id}/splits` gir 404), men leses fra øktfilen: `/download-service/files/activity/{id}` gir en zip med en FIT-fil, som `fit.js` leser (dekket av `tests/fit.test.js`).

Dette ligger i `garmin_raw`, men brukes ikke: steglengde, watt, raskeste 1, 5 og 10 km, leggetid og oppvåkning, søvnbehov, pust, HRV-status og normalområde, etasjer og intensitetsminutter. Søvn og HRV finnes for 138 netter det siste året, men bare én de siste 30 dagene (sjekket 29. desember 2026), så det er lite å bygge på der ennå.

Slik henger det sammen: `supabase/functions/garmin` henter og oversetter (`map.js`, dekket av `tests/garmin.test.js`). `pg_cron` kaller den hver time på dagtid, og appen ber om henting når den åpnes, og jevnlig mens den står åpen, når det er over 5 minutter siden sist (endret fra 30 den 29. desember 2026). En henting tar rundt 4 sekunder. Tallene er aldri nyere enn det klokka sist sendte til Garmin Connect. Endres funksjonen, må den legges ut i Supabase på nytt.

Regler for henting:

- Hent de siste 10 dagene hver gang, i så få kall som mulig, med pause mellom kallene. Ved 429, vent og prøv igjen.
- Hent de siste dagene på nytt hver gang, siden klokka kan synke sent.
- Bruk garmin_activity_id, så ingenting lagres dobbelt.
- Notatet på en klokkeøkt flyttes med når den slås sammen med en manuell økt (`applyRemote` i `js/db.js`).
- Styrke, sirkeltrening, funksjonell trening, crossfit og kjernetrening fra klokka regnes som styrke (`LIFTING` i `map.js`).
- Styrkeøkt fra klokka som overlapper med en manuell økt: slå dem sammen. Sett og vekt fra appen gjelder, puls og varighet fra Garmin. Mangler den manuelle økten klokkeslett, slås de sammen bare når den er den eneste styrkeøkten den dagen.
- Aktiviteter Eirik har endret eller slettet i appen, hentes ikke på nytt. Mangler en økt `gm` eller `laps`, legges de på med `updatedAt` økt med ett, så det han endrer på telefonen alltid vinner.
- Vis når data sist ble hentet. Varsle i appen 14 dager før nøkkelen utløper, og når henting feiler.

## Status

Oppdatert 2. januar 2027.

Ferdig: appen på telefonen, innlogging og synk, Garmin for Eirik, klokker for andre brukere, varsel når pausen er over, film av øvelsene, supersett, alle idrettene, og ny Styrke, Løping og Helse. Seks brukere er registrert.

Ikke prøvd på ekte telefon eller konto: WHOOP, og appen på Android. Trainr er ikke registrert hos WHOOP. Spør Eirik før du antar at varselet i pausen er prøvd.

Åtte hjemmeøvelser til er beskrevet i `claude/treningsanalyse.md`, men venter.

## Treneren

Skal være god på både løping og styrke, og gi råd som bygger på Eiriks egne data. Ikke bygget. Prinsipper når den skal lages:

- Koden regner, KI-en forklarer. Løpsmengde, styrkeutvikling, antall sett og restitusjon mot eget normalnivå regnes ut i kode med tester. KI-en får ferdige tall.
- En profil med mål, dager i uka, tid, utstyr, skader og erfaring.
- Løping og styrke ses i sammenheng, blant annet hvor tett de ligger.
- Faste grenser i koden for hvor fort vekt og løpsmengde kan øke. Ved smerte skal den ikke presse videre.
- Hvert råd viser til Eiriks tall, gir én konkret endring og sier hvor sikkert det er. Mangler det data, skal den si det eller spørre.
- Råd lagres med hva som var ventet, og sjekkes mot resultatet etter noen uker.
- Forslag til økter legges i ukeplanen, og bare når Eirik godtar dem.
- KI-en kalles fra serveren, aldri fra appen, og nøkkelen er en hemmelighet i Supabase. Pris og hvilke data som sendes ut, må Eirik godkjenne først.

## Når noe er ferdig

- Bygg og tester går gjennom.
- Skjermen er sett på i 390 × 844 og på små skjermer (320 px), og passer med resten av appen, også i farger. Andre skjermer som deler kode eller klasser, er også sett på.
- Det er trykket gjennom, også med tomme, få og gamle data, lange navn og uten nett.
- Endringen er publisert, og Eirik får lenken og én setning om hva han bør teste.
