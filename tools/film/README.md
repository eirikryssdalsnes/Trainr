# Filmene av øvelsene

Koden som lager figuren og bevegelsene i `film/`. Appen laster ikke noe herfra.

**Trenger:** Python 3, `pip install bpy==5.3.1 numpy pillow`, og `ffmpeg`. Kroppsmodellen er MakeHuman (CC0) og hentes av `lag.sh` første gang.

**Lage film:** `bash tools/film/lag.sh beinpress` tegner 30 bilder (flere i øvelser med lang bevegelse, se `NB` i `anim.py`) (5–8 minutter), setter dem sammen, legger filmen i `film/` og oppdaterer `js/data/film.js`. Kjør så `node tools/build-sw.mjs` og testene.

**Se på start, midt og bunn først:** `python3 anim.py beinpress prove 480 12 0,15,29` i denne mappa. `KAMV="(-60,10,2.0,(0,0,.9))"` foran prøver en annen vinkel: retning, høyde, utsnitt og midtpunkt.

| Fil | Innhold |
|---|---|
| `kropp.py` | Kroppen, leddene og hvordan de bøyes |
| `stil.py` | Lys, farger og materialer |
| `figur.py` | Figuren: formen etter omrisset i `js/data/body.js`, hodet og de 17 muskelfeltene |
| `anim.py` | Øvelsene: apparatet, bevegelsen, vinkelen og hvilke muskler som farges |
| `bryst.py` | Brystøvelsene: benker, manualer, apparater, kabel, armhevinger og dips, og kontrollen |
| `rygg.py` | Ryggøvelsene. Bruker hjelpefunksjonene i `bryst.py`, og løfter og trekker inn skulderbladene (`skulder`) |
| `bein.py` | Beinøvelsene. `beinet` holder låret og leggen rett vei hele bevegelsen, `ankel` løfter hælen med tåballen i ro, og `undervri` vrir underarmen når håndleddet er bøyd rundt 90 grader |
| `skuldre.py` | Skulderøvelsene. `grip` er som `tak`, men legger fingrene utenpå håndtaket. Skulderpress med manualer heter `skulderpress` i koden, siden `skulder` er hjelpefunksjonen i `rygg.py` |
| `armer.py` | Biceps- og tricepsøvelsene. `armboy` holder overarmen stille og bøyer albuen, `fingre` legger fingrene rundt det som holdes, og `armtau` og `lavtaarn` gir tau og lav trinse |
| `mage.py` | Mageøvelsene. `krum` gir hver ryggvirvel sin egen vinkel, `vri` vrir ryggen rundt sin egen akse, og `strekkbein` peker et bein i en valgt retning. Planke heter `plankehold` i koden, siden `planke` er hjelpefunksjonen for armhevinger |
| `hjemme.py` | Hjemmeøvelsene. `liggebro` løfter hofta mens skuldrene ligger i gulvet, og `handkle` lager håndkleet |
| `film.py`, `legg_inn.py` | Setter sammen filmen og legger den inn i appen. `FART` i `film.py` gir én øvelse eget tempo (kettlebell swing) eller en lengre stopp (plankene) |

**Kontroll:** `KONTROLL=1` foran `anim.py` skriver hva som går gjennom kropp, gulv eller utstyr, og hopp i bevegelsen. Med `BARE=1` i tillegg tegnes ingenting, så alle 30 bildene kan sjekkes på et par minutter. Lår mot pute (opptil 3 cm) og armene på apparatene der de er festet, er som det skal.

Ny øvelse: legg den i `MUS` og `KAM` i `anim.py`, og lag en funksjon med samme navn som id-en (er navnet opptatt, legg det nye i `NAVN` i `anim.py`), der `u` går fra 0 (start) til 1 (snuing). Hjelpefunksjonene i alle filene deler navn, så et nytt navn må ikke finnes fra før (`tau` finnes i `skuldre.py`). Musklene må være de samme som i `js/data/muscles.js`.

Valgt av Eirik 29. og 30. desember 2026: figuren uten ansikt med svak hake (hode A), primære muskler mørke og sekundære lyse som i muskelfiguren, og rask tegning.
