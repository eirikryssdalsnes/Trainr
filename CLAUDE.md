Les denne før du svarer eller koder i prosjektet. Appen heter Trainr.

## Mål

En treningslogg for Eirik og noen få i familien og nære bekjente, på iPhone og Android (utvidet 28. desember 2026). Den skal vise treningsøkter i en kalender, gjøre det raskt å logge styrke manuelt, og hente søvn, stress, VO2-maks, puls og aktiviteter fra Garmin.

Utenfor omfanget: måltider, merker, streaks og deling av økter mellom brukere. Ikke foreslå dette uten at Eirik spør.

En treningstrener er planlagt, men ikke bygget. Se «Treneren» nederst. Ikke begynn på den før Eirik sier fra.

## Slik jobber du med Eirik

- Svar på norsk, kort og enkelt. Forklar teknisk stoff uten sjargong.
- Vær kritisk. Velg det som er best for appen, også når det betyr å si imot instruksen eller Eirik.
- Si tydelig hva som er usikkert. Ikke kom med ideer som ikke er gjennomtenkt.
- Ta små tekniske valg selv, og nevn dem i én setning. Spør først når valget koster penger, sletter data eller endrer funksjon eller utseende.
- Si hva du har testet og hva du ikke har testet.
- Når noe må gjøres av Eirik (GitHub, Supabase, Garmin), gi nøyaktige steg, ett om gangen.

## Kilder, i prioritert rekkefølge

1. Det Eirik sier i chatten
2. Denne instruksen. `CLAUDE.md` i repoet er alltid den nyeste utgaven. Er teksten i Claude-prosjektet en annen, gjelder `CLAUDE.md`. Instruksen oppdateres og sendes bare når Eirik ber om det, ikke etter hver endring (bestemt av Eirik 28. desember 2026). Er den og koden uenige, gjelder koden og det Eirik har sagt sist.
3. `prototype-mono.html` i Claude-prosjektet: utgangspunktet for layout, tekster, ikoner og oppførsel. Appen har fått mye som ikke finnes der, og da gjelder denne instruksen
4. Klikkbar prototype, siden «Appen»: https://claude.ai/artifact/5ZtEY4PGCvBgbxudFpbPmH

Prototypen er laget i et eget designformat (`<x-dc>`, `sc-if`, `{{ }}`). Gjenskap den i ordentlig kode, ikke kopier formatet. Fargene er `PAL.leire`, ikke mono. Alle tall i den er eksempeldata og skal ikke inn i appen.

## Teknisk oppsett

- App: PWA i vanlig HTML, CSS og JavaScript-moduler, uten rammeverk, biblioteker eller nedlastede pakker (bestemt 27. desember 2026, i stedet for Vite, React og TypeScript). Typer skrives som JSDoc og kontrolleres med TypeScript. Legges på hjemskjermen på iPhone.
- Kode: GitHub-repoet eirikryssdalsnes/Trainr, adskilt fra Fristet. Publiseres med GitHub Pages fra `main` under `/Trainr/`, med stor T.
- Database: eget Supabase-prosjekt, Trainr (`cvhzlaeuzomjfazuzcza`, Stockholm, gratisplan), med innlogging og Row Level Security på alle tabeller. Gratisplanen pauser prosjektet ved lite bruk i en uke; det gjenåpnes i Supabase, og appen virker lokalt imens. Sjekk kostnad og få ja fra Eirik før du oppretter noe.
- Lokalt først: økter lagres på telefonen (IndexedDB) med en gang og synkes etterpå. Logging må virke uten nett.
- Eiriks Garmin hentes av en Supabase Edge Function på tidsplan. For alle andre hentes klokka av telefonen deres, se «Klokker for andre brukere».

Filer:

- `js/data/program.js`: øvelsene, egne øvelser og egne navn (`useMine`), søk og likhet. `js/data/muscles.js`: musklene og rådet for hver øvelse. `js/data/body.js`: kroppsfiguren
- `js/place.js`: snur navnene fra klokka, og velger «i» eller «på»
- `js/views/exercise.js`: muskelfiguren, øvelsessiden og skjemaet for egne øvelser
- `js/data/icons.js`: figurene fra prototypen, og nye i samme stil
- `js/state.js`: tilstand og handlinger. `js/db.js`: lagring. `js/calc.js`, `js/dates.js`, `js/format.js`: beregninger, datoer og tall
- `js/form.js`: løpeformen (tempoet på en vanlig tur, justert). `js/vo2.js`: egne estimater på VO2-maks og 5 km. `js/insight.js`: setningen etter økten og kollisjoner i ukeplanen
- `js/views/`: skjermene. `js/morph.js`: oppdaterer siden. `css/app.css`: fargene ligger øverst
- `js/health.js`: utvalg, snitt og perioder for helsedata
- `js/gestures.js`: dra ned ark, sveip mellom måneder, lese av grafer. `js/device.js`: lyd og skjerm som holder seg på
- `js/account.js` og `js/views/account.js`: bruker, som i Fristet. `js/sync/`: innlogging og synk. `supabase/schema.sql`: databasen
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
- Registreringen er åpen mens familien lager brukere, og stenges i Supabase etterpå.

## Design: Leire

Valgt av Eirik 27. desember 2026, i stedet for mono. Moderne, minimalistisk og bare mørkt tema. Skal ikke se KI-laget ut: ingen gradientflater, emojier, pynt eller forklarende småtekst. Fargene ligger øverst i `css/app.css` og kommer fra `PAL.leire` i prototypen.

| Bruk | Farge |
| --- | --- |
| Bakgrunn | `#141110` |
| Kort | `#211c1a` |
| Felt i kort og bunnmeny | `#2f2826` |
| Knapper og valgt segment | `#4a403c` |
| Hovedfarge, styrke, hovedknapp | `#d9a08b` (tekst på: `#16100e`) |
| Kort for øktstart | `#3e312c` |
| Knapp i øktstart-kort, valgt fane | `#513e37` |
| Løping | `#9db8c4` |
| Søvn, HRV, Body Battery | `#b7c2a0` |
| Andre økter og skritt | `#c4cad4` |
| Stress og puls | `#c9788a` |
| Tekst: vanlig, dempet, svak | `#ffffff`, `#cac9c8`, `#a2a09f` |
| Slett og forkast | `#ff7089` tekst, `#ff4f6e` knapp |

- Hver type data har sin faste farge. Hovedfargen brukes til styrke, knapper og det som kan trykkes på.
- Typer skilles også på form. I kalenderen vises figuren for aktiviteten under datoen, i fargen til typen (valgt av Eirik i stedet for strek, prikk og ring).
- Skrift: systemskrift (-apple-system, deretter Inter), med like brede tall.
- Avrunding: kort 22 px, rader 18 px, knapper helt runde. Trykkflater minst 44 px. Skrift i felt minst 16 px, så iPhone ikke zoomer.
- Ta hensyn til trygge soner øverst og nederst på iPhone.
- Ingen av nettleserens egne effekter: ingen firkantet ramme, blå markering eller hvite flater. Aktivt felt får tynn kant i hovedfargen, aktivt tall får hovedfargen.
- Trykk utenfor et ark eller et spørsmål er det samme som lukkeknappen. Er tastaturet oppe, lukkes bare det først.
- Tall skrives på norsk: 82,5 kg, 2 480 kg. Enheter har små bokstaver (6 t 48 min), unntatt BPM.
- Personvernsiden holdes kort. De færreste leser den, så det brukerne trenger å vite, skal stå i appen.

### Ikoner

Hver øvelse har sin egen figur. I lista under en fast økt i Trening står bare navnene, men økten selv har figur. Under en økt vises figurene (bestemt av Eirik 28. desember 2026). Utstyret har samme farge som figuren med 62 % dekkevne, aldri en egen farge. Bunnmenyen bruker `M` og skal ikke endres. Nye øvelser får ikon i samme stil. Øvelser brukeren lager selv, får `egen`. Figuren til en økt står uten sirkel i hele appen (bestemt av Eirik 28. desember 2026). Aktiviteter får ikon etter Garmins navn på idretten, ellers etter navnet på økten (`SPORTS` i `js/views/ui.js`).

### Bevegelser

Bare der de forklarer noe eller sparer trykk: ark glir opp og kan dras ned, sider glir inn fra høyre og ut igjen, sveip fra venstre kant går tilbake (øktdetaljer, øktliste, ukeplan, veiledninger og intro), månedene sveipes, pausen tømmes, haken fylles, og grafer leses av med fingeren. Ikke konfetti, tall som teller opp eller animasjon mellom fanene. Alt slås av når iPhone er satt til redusert bevegelse.

Appen skal gå glatt (bestemt av Eirik 28. desember 2026):

- Bare lag som er endret, tegnes på nytt (`renderSlots`). Fanene blir liggende når de er tegnet én gang, og det som har samme `data-key`, bygges aldri på nytt.
- I veiledninger og intro står toppen stille, og stegene glir side om side (`stack`).
- Bare `transform` og `opacity` skal bevege seg. Farger og skygger som endres bilde for bilde, gjør at Safari tegner alt på nytt. Sider og ark er egne lag hele tiden (`will-change`), så teksten ikke hopper.
- Ikke bruk `inert` på hele lag på telefon. Laget merkes med `aria-hidden`, og `app.js` stopper trykk på det.
- Et trykk mens noe glir ut, skal aldri gå tapt.
- Unngå gjennomsiktige grupper i ikoner, `:has()` og store skygger, som er tunge for Safari.

### iPhone og Android

Bestemt av Eirik 28. desember 2026. Samme utseende, men tilpasset. `<html>` får klassen `ios`, `android` eller `desktop`, og `installed` eller `browser`.

- Android: tilbakeknappen lukker ett lag om gangen, og går til I dag før appen lukkes. Nye lag må inn i `layers()` i `js/back.js`. Ikke eget kantsveip, siden Android har sitt. Apple Watch vises ikke i klokkevalget. Chrome viser sitt eget tilbud om å installere. Mindre luft øverst, siden statuslinja ligger utenfor appen. Tastaturet skyver arkene opp (`interactive-widget`).
- iPhone: kantsveip.
- Vibrasjon på Android er vurdert og valgt bort.

## Skjermer og funksjon

Fire faner i en flytende bunnmeny: Oversikt, Kalender, Trening, Statistikk. I denne teksten og i koden heter den første også «I dag» og den siste «Utvikling».

**Hjemskjerm:** nye som åpner appen i nettleseren på telefon, møter bare en velkomst som ber dem følge meldingen fra Eirik og åpne Trainr fra hjemskjermen (bestemt av Eirik 28. desember 2026). Stegene står i meldingen, ikke i appen. «Fortsett i nettleseren» slipper dem videre, og da kommer introen. Vises ikke fra hjemskjermen, på PC, eller for dem som er logget inn eller har data i nettleseren (`init` i `js/state.js`). På iPhone har hjemskjermen egen lagring, så man må logge inn på nytt der.

**Intro:** velkomstside med merket, og så fem steg man prøver selv (sett, kalender, ukeplan, løpeform, klokke), med kryss hele veien. Vises én gang per telefon for alle, også dem som alt brukte appen, og kan åpnes igjen fra Bruker med «Gjennomgang av appen». Teksten er kort, helst én setning per steg. Steget om framgang sier at tallene er justert for bakker, varme og puls, som noe positivt, og nevner ikke at de kan avvike fra klokka (bestemt av Eirik 28. desember 2026). Tallene er eksempler og lagres ikke. Klokkespørsmålet kommer etterpå.

**I dag:** denne uka, søvn, stress og siste økter. Ikke fyll på med mer. Forslaget til neste faste økt er fjernet etter ønske fra Eirik. «Vis alle» åpner en liste over alle øktene, med filter på type.

**Kalender:** måned med aktivitetsfigurer per dag, sum av økter, tid og løpte km. Trykk på en dag for å se økter, og på pluss for å etterregistrere (faste økter, tom styrkeøkt, løping, annet). Ikke mulig på datoer fram i tid.

**Øktdetaljer:** tid, volum, sett, distanse, tempo og puls der det finnes, og notat. Fra Garmin også høydemeter, kadens, belastning, hva økten trente mest, pulssoner (én delt søyle, lysere jo høyere sone) og runder. For løping også temperatur, og tempo på flat vei når det skiller minst 5 sekunder. Det som mangler, vises ikke. Bare starttidspunktet vises, ikke slutten. Kan redigeres (også navn og dato) og slettes, og sletting må bekreftes. Navnet kan også endres ved å trykke rett på det.

**Muskler trent:** i øktdetaljene for styrke, også gamle økter. Kroppen forfra og bakfra med tre faste toner: «Aktivert» (under 2 sett), «Trent» (2–3,5) og «Godt trent» (4 eller mer). Ordene er valgt av Eirik 28. desember 2026. Tallene og halve sett vises aldri for brukeren. Ingen liste over musklene under figuren. Et trykk på en muskel viser navnet og øvelsene som traff den, med settene som ble gjort. Kommentar til økta er vurdert og lagt bort.

**Navn fra klokka:** «Asker Tennis» vises som «Tennis i Asker» (`titleOf`). Navnet i databasen endres ikke. «På» kommer fra en liste og fra endelser som «-øya». Retter brukeren «i» til «på», gjelder det alle økter fra stedet (`settings` → `*` → `word`). Skriver brukeren et eget navn, ligger navnet fra klokka i `raw`, og kommer tilbake når feltet tømmes.

**Setning etter økten:** øverst i øktdetaljene, og bare når den sier noe tallene ikke viser (bestemt av Eirik 28. desember 2026). Høyst én.

- Styrke: beste sett som bryter en stillstand eller er det beste på minst seks uker, ellers fire økter uten framgang (sies én gang). Vanlig framgang nevnes ikke.
- Løping: når bakker og varme kostet minst 20 sekunder per km, eller når pulsen var klart høyere enn vanlig for tempoet. Det siste gjelder ikke intervaller. Aldri en påstand om formen ut fra én tur.

«Reps igjen» per sett og «Hvordan føltes økten?» er fjernet (bestemt av Eirik 28. desember 2026). Følelsen ble ikke brukt i noen beregning. Ikke foreslå dem på nytt uten at han spør. Eldre svar (`rir` og `feel`) kan ligge i dataene, men brukes ikke.

**Trening:** ukeplan, faste økter og tom økt. Faste økter lages, endres og slettes i appen (navn, øvelser, rekkefølge, sett og reps). Sett og reps som er valgt der, gjelder foran forrige gang. Er de ikke valgt, brukes øvelsens standard. En styrkeøkt som ikke er startet fra en fast økt, kan lagres som en fra øktdetaljene, med øvelser, sett og reps. Appen starter uten faste økter (bestemt av Eirik 28. desember 2026). Sletting må bekreftes og rører ikke loggede økter.

**Øvelsesside:** åpnes fra Øvelser, fra listen der man velger øvelse, og fra «Mer» under en økt. Viser musklene («Primært» og «Sekundært»), et råd og historikken, men ikke vekten man tar nå. Rådene skal handle om hvordan øvelsen gjøres eller hva som endrer effekten, aldri generelle beskrivelser. Fordelingen bygger på forskning, se `claude/muskelfordeling.json` i Claude-prosjektet. Alle øvelser kan få eget navn, og søket finner fortsatt det gamle.

**Egne øvelser:** navn, muskler og om de logges med kg, kroppsvekt eller tid. Ligger i `settings` med id `egen-…`. Slettes de, beholder gamle økter navnet. «Brede armhevinger» er tatt ut (`gone`), men finnes for gamle økter.

**Ukeplan:** egen side, åpnes fra Kalender. Én uke om gangen, tolv uker tilbake og åtte fram. Planlegges med pluss på dagen: en fast økt, styrkeøkt, løping eller annet, med valgfri beskrivelse («6 km rolig»). En planlagt økt får hake når en økt av samme type er gjort samme dag. Styrkeøkter i dag kan startes derfra. En tom uke kan fylles med «Kopier uka før». Planen vises ikke på I dag eller i Kalender. «Tung beinøkt dagen før» vises på en hard løpetur når dagen før har en beinøkt, planlagt eller gjort. Tung er minst fem sett for bein eller markløft, uten tåhev, hofteøvelser og kickback. Hard kjennes igjen på teksten (intervall, terskel, langtur, 6 × 800 og lignende). Det er bare et varsel, og ingenting flyttes.

**Logging:**

- Kg og reps er fylt ut fra forrige gang. Forrige resultat vises for hvert sett. Er øvelsen aldri gjort, er vekten tom til den er skrevet inn.
- Pluss og minus, og mulighet til å skrive tall direkte. Vektsteg per øvelse.
- Endrer du vekt, følger de neste ufullførte settene med. Reps gjør ikke det.
- «Sett fullført» starter pausen, som kan hoppes over. Den er 90 sekunder til noe annet er valgt for øvelsen. Lyd når den er over, bare mens appen er åpen (iPhone støtter ikke vibrasjon her).
- Notatet hører til økten (`note`), ikke øvelsen. Det skrives under øvelsene, i skjemaet for løping og annet, og ved redigering.
- «Mer» på en øvelse: pausetid, oppvarmingssett, bytt, flytt og fjern. Pausetid hører til øvelsen og synkes (`settings`).
- Oppvarmingssett (`warm`) teller ikke i volum, 1RM eller antall sett.
- Skjermen holdes på under økten, til det har gått 30 minutter uten et sett.
- Etter tre timer spør appen om økten er glemt. Den regnes da som ferdig ett minutt etter siste sett.
- Sett og øvelser kan legges til og fjernes. Øvelser velges med søk, favoritter og muskelgruppe. I en muskelgruppe står det som ble gjort sist, øverst, og det som aldri er gjort, under. «Bytt øvelse» åpner samme muskelgruppe, med det som ligner mest først blant dem som ikke er gjort. Søk går alltid gjennom alle øvelsene.
- Favoritter merkes med stjerne i øvelseslista. Startfavorittene står i `program.js`, og det Eirik endrer lagres på brukeren.
- Øvelser med kroppsvekt logges med reps og ev. ekstra kg, planker i sekunder. De får beste sett og sum i Utvikling i stedet for 1RM og volum.
- Økten kan minimeres til en linje over menyen mens klokka går.
- Hvert sett lagres straks. Lukkes appen, fortsetter økten der den var.
- Tiden regnes fra starttidspunktet, ikke fra en teller som stopper i bakgrunnen.
- Bare én økt kan være i gang.
- Appen spør før en økt starter, så den ikke startes ved et feiltrykk.
- Appen spør før økten avsluttes med ufullførte sett, og før et fullført sett fjernes.

**Utvikling:**

- Styrke: siste resultat, beregnet 1RM, volum, graf (4 uker, 3 måneder, 1 år) og historikk per øvelse. Øvelsen som ble trent sist, står først. Under: «Muskler siste 7 dager», samme figur og ord som etter en økt, men med høyere grenser: «Trent» fra 4 sett og «Godt trent» fra 10 (`WEEK` i `calc.js`). Sju dager i stedet for kalenderuka, som er tom hver mandag.
- Løping: km, tempo og puls per uke (3 mnd, 6 mnd, 1 år), og siste turer. Tempo er samlet tid delt på samlet distanse, og raskere vises høyere oppe. Under grafen: tid i pulssoner for løpeturene siste fire uker.
- Løpeform, i samme fane (bestemt av Eirik 28. desember 2026): ett kort med 5 km i dag, vanlig tur og én graf. Valgene er «Siste 12 mnd» (standard) og «Året før», og bare én graf vises om gangen. Ikke kalenderår, siden grafen da blir tom i januar. Begge har samme skala. Feltet rundt linja er usikkerheten. Appen skriver ikke «ingen tydelig endring». Under står utgangspunktet, for eksempel «Ut fra puls 160, 8 km, 15 °C».
- Helse: søvn med faser, stress, skritt, hvilepuls, HRV og VO2-maks. Trender er fjernet, og HRV har eget kort (bestemt av Eirik 28. desember 2026). Kortene kan åpnes og vises per dag i 4 uker, per uke i 3 måneder eller per måned i 1 år (`vital`). Dagen i dag teller ikke i snitt for skritt og stress, siden den ikke er ferdig. Har klokka ikke målt skritt, vises ikke kortet. «Hent nå» henter fra Garmin med en gang (høyst én gang i minuttet).

## Beregninger

- Volum: sum av kg × reps for fullførte sett.
- 1RM (Epley): kg × (1 + reps / 30), høyeste sett i økten. Vises alltid som «beregnet».
- Løpeform (`runForm`): alle turer regnes om til samme tenkte tur, så det er formen som skiller dem. Hvor mye puls, distanse og grader over 15 betyr, læres av egne turer, med et forsiktig utgangspunkt. Varme starter på null. Pulsen er brukerens vanlige (nærmeste 10), distansen 8 km, eller 10 km når snittet er minst 9. Hvert punkt i grafen bygger på de siste 90 dagene og trenger seks turer. Mølle, turer under 2 km og turer uten puls er ikke med.
- Prøvd på Eiriks 110 turer fra juli 2024, ved å gjette hver tur ut fra de andre: typisk bom 8,5 % uten justering, 7,8 % med bakker og 6,9 % med bakker og varme. Vind og fuktighet hjalp ikke. Varmen kostet ham rundt 1 % per grad over 15.
- VO2-maks og 5 km (`js/vo2.js`): egne estimater. Klokkas tall brukes aldri (bestemt av Eirik 28. desember 2026, fordi Garmin sa 54,7 og turene tilsier rundt 49). Formlene er Daniels og Gilbert. Harde turer (nær makspuls i 12–75 minutter) måler farten rett fram og teller mest. Vanlige turer regnes om med løpeformen og måles mot puls. Appen lærer hvor mye vanlige turer bommer for den enkelte. Makspuls er tredje høyeste måling, hvilepuls en lav, men vanlig verdi. Vises med usikkerhet, og ikke når den er for stor eller siste tur er over 120 dager gammel.
- Prøvd på Eiriks turer: uten hardturen 12. september gjettet modellen 49,0, og turen målte 49,1. Tallene i `TUNE` er valgt på hans turer alene, så de bør sjekkes når andre har løpt noe hardt.
- Uka starter mandag. Datoer følger norsk tid, ikke UTC.
- Skriv tester for beregningene. Feil tall ødelegger tilliten til appen.

## Datamodell

Samme oppskrift som i Fristet: én tabell, `records`, med én rad per post. `data` er posten slik den ligger på telefonen, så nye felter i appen ikke krever endringer i databasen. `rev` er et løpenummer databasen setter, og appen henter alt med høyere nummer enn det siste den har sett. Er en post endret to steder, vinner den nyeste.

- `watch`: klokkevalget og svaret om været
- `workouts`: dato, start, varighet, type, navn, km, kilde (manual eller garmin), garminActivityId, øvelser med sett, og `note`. Fra Garmin: `gm` (høydemeter, belastning, kadens, treningseffekt, sekunder i pulssone 1–5, og for løping `gap` bakkejustert tempo i sekunder per km, `temp` temperatur og `in` for mølle; `null` betyr at det ikke finnes) og `laps` (km, sekunder, snittpuls, 1 ved pause). En slettet økt beholder bare id og tidspunkt, så slettingen kan synkes.
- `favorites`, `profile`, `settings` (pausetid, egen vekt, egne navn og egne øvelser per øvelse), `templates` (faste økter) og `plan` (ukeplanen): én post hver, med fast id. En post kan høyst være 20 000 tegn, så `trimPlan` fjerner de eldste planene
- Pågående økt og kladd ligger bare på telefonen.
- Alt som endres, noteres i `outbox` på telefonen og sendes når det er nett.

Garmin, skrevet av serveren og bare lesbart for eieren:

- `daily_health`: dato, søvn og faser, søvnscore, stress, HRV, hvilepuls, Body Battery, VO2-maks, skritt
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
- Polar er bygget ferdig, men stengt med `CLOSED` i `js/watch/watch.js` (bestemt av Eirik 28. desember 2026). Brukere med Polar ser «Kommer snart». Før det åpnes, må det prøves med en ekte Polar-bruker. Fra hver nye økt hentes puls gjennom økten, høyde, distanse, kadens og startsted. Bakkejustert tempo regnes ut fra høyden (Minetti 2002). Ruten stopper på serveren, og telefonen får bare avrundet startsted.
- Polar gir bare økter lastet opp etter tilkobling, og ikke eldre enn 30 dager. Polar skal nevnes som kilde i øktdetaljene.
- Apple Watch: kan ikke hentes av en nettapp. Veiledningen viser manuell logging.
- Hentes når appen åpnes, og jevnlig mens den står åpen, når det er over 5 minutter siden sist (bestemt av Eirik 29. desember 2026), eller med «Hent nå». Mens en økt er i gang, er grensen 30 minutter. Første gang fra Garmin: ett år helsedata og alle økter.
- Øktene lagres i `records` som vanlig, med `source` garmin, polar eller whoop. `garminActivityId` er da et fast tall laget av id-en hos Polar eller WHOOP.
- Klokkevalget (`watch`) synkes. Nøkkel, tilgang og helsedata gjør det ikke, og slettes når en annen bruker logger inn på telefonen.

En bruker koblet til Garmin fra mobilen 28. desember 2026, og det virket. Ikke testet per samme dato: ekte innlogging hos Polar og WHOOP, Garmin-nøkkel på iPhone, og appen på en ekte Android-telefon.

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

- Stress finnes bare som snitt per dag. Appen viser siste 7 dager i stedet for timegrafen.
- VO2-maks kommer med desimal (`vo2MaxPreciseValue`).
- Stress, hvilepuls og Body Battery hentes fra dagssammendraget. Manglende verdier kommer som -1, -2 eller tomt.
- Aktivitetene går tilbake til 2021. Ett år med helsedata er hentet.
- Puls gjennom en økt klippes ut av dagens pulsmålinger, for økter fra de siste 60 dagene.
- Sett fra klokka brukes ikke.

Tall om hver økt (`gm`) kommer fra aktivitetslista og ligger på alle økter fra Garmin. Pulssoner, belastning og treningseffekt finnes på nesten alle løpeturer fra 2025, og bare unntaksvis før.

Temperaturen hentes av serveren fra Open-Meteo, bare for Eiriks turer (godkjent av ham 28. desember 2026). Startstedet rundes av til én desimal, omtrent 10 km, og sendes med dato. Stedet lagres ikke på økten. Gratis til privat bruk, men kilden må oppgis (CC BY 4.0). Den står under «Kilder» på personvernsiden, som åpnes fra Bruker, og ikke ellers i appen (bestemt av Eirik 28. desember 2026). Open-Meteo ber om lenke ved siden av tallene, så skal appen brukes av flere enn familie og kjente, må dette vurderes på nytt. Høyst fire kall samtidig, ellers svarer den 429. Andre spørres én gang, etter tilkobling eller neste gang de åpner appen (`weather` i klokkevalget, `null` til det er besvart). Lukkes spørsmålet, er svaret nei. Det kan endres under Bruker → Klokke. Ved ja sender telefonen avrundet sted og dato rett til Open-Meteo, og stedet er aldri innom databasen.

Runder (`laps`) hentes for løpeturer fra og med 2025, høyst 20 turer per henting. De finnes ikke i API-svarene (`/activity-service/activity/{id}/splits` gir 404), men leses fra øktfilen: `/download-service/files/activity/{id}` gir en zip med en FIT-fil, som `fit.js` leser (dekket av `tests/fit.test.js`).

Dette ligger i `garmin_raw`, men brukes ikke: steglengde, watt, raskeste 1, 5 og 10 km, leggetid og oppvåkning, søvnbehov, pust, HRV-status og normalområde, etasjer og intensitetsminutter. Søvn og HRV manglet etter 12. november 2026 da dette ble sjekket 27. desember, så det er lite å bygge på der ennå.

Slik henger det sammen: `supabase/functions/garmin` henter og oversetter (`map.js`, dekket av `tests/garmin.test.js`). `pg_cron` kaller den hver time på dagtid, og appen ber om henting når den åpnes, og jevnlig mens den står åpen, når det er over 5 minutter siden sist (endret fra 30 den 29. desember 2026). En henting tar rundt 4 sekunder. Tallene er aldri nyere enn det klokka sist sendte til Garmin Connect. Endres funksjonen, må den legges ut i Supabase på nytt.

Regler for henting:

- Hent de siste 10 dagene hver gang, i så få kall som mulig, med pause mellom kallene. Ved 429, vent og prøv igjen.
- Hent de siste dagene på nytt hver gang, siden klokka kan synke sent.
- Bruk garmin_activity_id, så ingenting lagres dobbelt.
- Notatet på en klokkeøkt flyttes med når den slås sammen med en manuell økt (`applyRemote` i `js/db.js`).
- Styrkeøkt fra klokka som overlapper med en manuell økt: slå dem sammen. Sett og vekt fra appen gjelder, puls og varighet fra Garmin. Mangler den manuelle økten klokkeslett, slås de sammen bare når den er den eneste styrkeøkten den dagen.
- Aktiviteter Eirik har endret eller slettet i appen, hentes ikke på nytt. Mangler en økt `gm` eller `laps`, legges de på med `updatedAt` økt med ett, så det han endrer på telefonen alltid vinner.
- Vis når data sist ble hentet. Varsle i appen 14 dager før nøkkelen utløper, og når henting feiler.

## Status

Ferdig: appen på telefonen, Supabase med innlogging og synk, Garmin for Eirik, og klokker for andre brukere. Nå: teste Garmin-nøkkel på iPhone, registrere Trainr hos Polar og WHOOP, og finpuss etter at Eirik har brukt appen på ekte økter.

## Treneren

Skal være god på både løping og styrke, og gi råd som bygger på Eiriks egne data. Ikke bygget. Prinsipper når den skal lages:

- Koden regner, KI-en forklarer. Løpsmengde, styrkeutvikling, volum og restitusjon mot eget normalnivå regnes ut i kode med tester. KI-en får ferdige tall.
- En profil med mål, dager i uka, tid, utstyr, skader og erfaring.
- Løping og styrke ses i sammenheng, blant annet hvor tett de ligger.
- Faste grenser i koden for hvor fort vekt og løpsmengde kan øke. Ved smerte skal den ikke presse videre.
- Hvert råd viser til Eiriks tall, gir én konkret endring og sier hvor sikkert det er. Mangler det data, skal den si det eller spørre.
- Råd lagres med hva som var ventet, og sjekkes mot resultatet etter noen uker.
- Forslag til økter legges i ukeplanen, og bare når Eirik godtar dem.
- KI-en kalles fra serveren, aldri fra appen, og nøkkelen er en hemmelighet i Supabase. Pris og hvilke data som sendes ut, må Eirik godkjenne først.

## Når noe er ferdig

- Bygg og tester går gjennom.
- Skjermen er sett på i 390 × 844, og passer med resten av appen.
- Det er trykket gjennom, også med tomme data, lange navn og uten nett.
- Endringen er publisert, og Eirik får lenken og én setning om hva han bør teste.
