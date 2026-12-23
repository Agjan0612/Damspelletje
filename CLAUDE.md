# Dammie – damleerspel voor kinderen van 6–9 jaar

Een kind leert stap voor stap internationaal dammen (FMJD/KNDB-regels) en kan
spelen tegen een instelbare computer. Volledige achtergrond: `docs/briefing.md`.
Arnout is geen programmeur: leg keuzes kort en in gewone taal uit (Nederlands).

## Techniek (vaste afspraken)
- Gewone HTML/CSS/JavaScript (ES-modules). GEEN build-stap, frameworks, CDN's,
  externe lettertypes, server, analytics of cookies. Later een PWA op GitHub Pages.
- Bestanden in de hoofdmap:
  - `rules.js` regels · `input.js` wat een tik betekent · `board.js` het bord
  - `lessons.js` lesdata · `lesson-engine.js` lesmotor (controle, hints, sterren)
  - `ui.js` start, samen spelen en tegen de computer · `lessons-ui.js` lessenkaart en
    opdrachtscherm (ook voor puzzels) · `puzzles.js` puzzeldata ·
    `puzzles-ui.js` puzzelkaart en puzzelscherm
  - `ai.js` de computer (zoeken, niveaus, "weggegeven?", niveau aanpassen)
    · `ai-worker.js` laat ai.js op de achtergrond denken · `computer.js`
    vraagt de worker om een zet (met reserve) · `minigames.js` mini-partijen
  - `shared.js` Dammie en teksten · `storage.js` voortgang en profielen
    (localStorage) · `badges.js` badges en bordthema's · `rewards-ui.js`
    Prijzenkast en badgemelding · `profiles-ui.js` "Wie speelt er?", dier
    kiezen en de hoek voor ouders · `speech.js` spraak en geluidjes
    · `celebrate.js` feest bij succes (buitbakje, sterretjes, confetti)
    · `dammie.js` Dammie leeft (gezichtjes, knipperen, knikje, ballonnen)
    · `voice.js` Dammie's eigen stem (welke zin bij welk bestandje)
  - `voice/lines.json` alle zinnen · `voice/alex/` de ingesproken mp3'tjes
    + `index.json` · `tools/voice-lines.mjs` en `tools/make-voice.py`
    maken die (los draaien, geen build-stap van de app)
  - `island.js` Dammies eiland onder het speelscherm · `island-life.js` golven en
    dieren · `island.css` hoe het eruitziet · `eiland/` de plaatjes (gemaakt met
    `tools/eiland/`)
  - `style.css` · `tests.js` + `tests.html` (tests)
  - Later: `manifest.json`, `sw.js`.
- Code in het Engels, commentaar en teksten voor het kind in het Nederlands.

## Regels (`rules.js`)
- Eén regelmodule voor 6x6, 8x8 en 10x10. Nooit "10" of "50" hardcoderen.
- Velden genummerd 1..N linksboven→rechtsonder; linksonder donker; wit begint.
- Stukken: `w`/`W` wit (schijf/dam), `b`/`B` zwart, `.` leeg. Standen als FEN:
  `W:W31,32,K45:B1,2`.
- Lastige punten die door tests bewaakt worden: meerslag gaat voor (dam telt
  als 1), geslagen stukken pas na de slag weg (Turkse slag), schijf promoveert
  alleen als hij op de damlijn EINDIGT, vliegende dam landt op elk vrij veld,
  remise: 3x herhaling, 25-zetten, 16/5-zetten (niet gestapeld).
- Lessen zetten regels tijdelijk uit via opties: `damHalen`, `slagplicht`,
  `meerslagGaatVoor`, `schijfSlaatAchteruit`, `slaan` (false = niemand kan
  slaan) en `eersteDamWint` (de race na les 4).

## Lessen
- Elke opdracht: stand (FEN), tekst, tip, doel. Eindopdracht (`boss`) als laatste.
- De tests controleren elke opdracht: geldige stand, oplosbaar, geen slag vóór
  les "Slaan", geen meerslag vóór les 9, meerderheidsregel speelt pas vanaf
  les 11, elk soort opdracht pas na de les waarin het geleerd wordt.
  Nieuwe les = deze tests moeten groen.
- Hints in 3 stappen (tip, stuk licht op, voordoen). Sterren: 3/2/1 naar
  aantal hints; altijd "gehaald". Nooit "Fout!", altijd "Bijna!".

## Werkwijze
- Tests draaien: `npm test` (Node) of `tests.html` in de browser. Ze draaien
  ook automatisch op GitHub (Actions) bij elke push.
- Code is pas klaar als ALLE tests groen zijn. Bij een regelfout: eerst een
  test die faalt, dan de code repareren.
- Verzin geen "bekende" perft-getallen; alleen met de hand na te rekenen
  waarden mogen als test.
- Per fase: eerst een kort plan, wachten op akkoord, uitvoeren, tests draaien,
  commit. Daarna in 3–5 zinnen uitleggen wat Arnout op de iPad moet testen.

## Uiterlijk
- Sinds december 2026 (keuze van Arnout): **Dammies eiland**, een licht schuin 3D-bord
  op een levend eiland. De plaatjes zijn vooraf gemaakt; GEEN 3D-bibliotheek. De
  oude platte borden (Hout, Zee, Bos, Snoep, Ruimte) blijven te kiezen in de
  Prijzenkast en gebruiken gewoon `style.css`.

## Kindvriendelijk ontwerp (voor latere fases)
- Vakjes/knoppen minimaal ca. 2x2 cm; tikken én slepen; legale zetten tonen;
  bij slagplicht pulseren de stukken die moeten slaan; onbeperkt terugzetten.
- Alles ook gesproken (nl-NL); tekst nooit noodzakelijk. Mascotte "Dammie"
  zegt nooit "Fout!" maar "Bijna! ...".
- VERBODEN: reclame, aankopen, timers, streaks, pushmeldingen, ranglijsten,
  "kom terug"-prikkels, gegevens naar buiten.

## Stand van zaken (bijwerken aan het eind van elke sessie)

Laatst bijgewerkt: 23 december 2026, na "het eiland in de app" (branch
`claude/eiland-3d`, pull request naar `main`). Arnout koos het eiland en vond de
proef "super mooi". Op de iPad testen lukte hem met de proef-link niet; vraag aan het
begin van de volgende sessie hoe de app op de iPad loopt (soepel? goed aan te
tikken? leiden de dieren af?).

### Wat er klaar is
- Fase 0–7, de tussenstap "lievere stem" en leuker stap 1 en 2, allemaal
  samengevoegd in `main`. Zie README voor de tabel.
  - Regels (`rules.js`) met tests, speelbord voor 2 spelers, 2,5D-look.
  - 20 lessen met lessenkaart, hints (3 stappen) en sterren.
  - 54 puzzels in 9 thema's.
  - Tegen de computer: 5 niveaus, uitleg na een fout, niveau past zich aan.
  - 4 mini-partijen op de lessenkaart (na les 4, 8, 13 en 19).
  - Profielen, 16 badges, Prijzenkast, 5 bordthema's, hoek voor ouders.
  - Dammie praat (Nederlandse stem van het apparaat) en zachte geluidjes.
  - Lievere stem: vrouwenstem eerst, geen robotstemmen, per kind een stem
    te kiezen in de hoek voor ouders.
  - Leuker, stap 1 "Feest bij elk succes" (zie hieronder).
  - Leuker, stap 2 "Dammie leeft" (zie hieronder).
  - Leuker, stap 5 "stem": Dammie's eigen stem (zie hieronder).
  - Dammies eiland op alle speelschermen (zie hieronder).
  - 199 tests in Node, allemaal groen. `tests.html` test in de browser
    ook de echte worker.
- Online via GitHub Pages: https://agjan0612.github.io/Damspelletje/
  (Pages publiceert vanaf `main`, een paar minuten na het samenvoegen).
- Arnout heeft Dammie leeft gezien in een plaatje en video's en gaf
  akkoord om samen te voegen. Hij test het nog op de iPad met de kinderen
  (zie pull request #12, "Testen op de iPad"). Vraag aan het begin van
  stap 5 wat de kinderen ervan vonden.

### Hoe de lessen en puzzels werken (voor wie verder bouwt)
- **Les 1–8:** 6x6, één regel per les. **Les 9–20:** 8x8.
- **Lesdoelen** staan uitgelegd bovenin `lesson-engine.js`:
  - Gewone doelen: `move`, `capture` (met `min`, `land` = ster,
    `best: 'king' | 'safe'`), `promote`, `reach`, `turns`, `pick` (ook
    `of: 'captured'`).
  - Zwart zet terug (les 15–19): `safe` (verdedigen), `threat` (aanvallen),
    `trade` (`net` 0 = ruil, 1 = twee voor één), `block` (vastzetten,
    `maxMoves` 1 of 2). De lesmotor rekent ELK antwoord van zwart door
    (`planWorks`).
  - Keuzevraag (les 20): `choice` met `ask: 'remise'` (🤝 / 🏆). Het
    antwoord komt uit `drawAnswer()`, nooit met de hand.
- **Meerslag invoeren:** het kind mag stap voor stap tikken (eerst het veld na
  de eerste sprong) of meteen het eindveld (`input.js`, route-modus).
- **Puzzels (`puzzles.js`):** een thema gaat open als de les in `unlock`
  gehaald is. Thema-tekst, -tip en -doel gelden voor alle puzzels van dat
  thema. Puzzel-id's NOOIT veranderen: daaronder staan de sterren in
  localStorage (`storage.js`, sleutel `dammie.v2`).
- **Stopmoment:** na elke 4 opgeloste puzzels biedt Dammie rustig
  "klaar voor vandaag" aan (`offerBreak`).
- **Eén opdrachtscherm:** `createExerciseScreen` in `lessons-ui.js` wordt
  door lessen én puzzels gebruikt. Zwart zet daar terug met animatie, en het
  bord staat uit tot de volgende stand klaarstaat.

### Hoe de computer werkt (fase 5)
- **`ai.js`:** minimax met alfa-bèta. Bij een verplichte slag rekent hij
  altijd door, ook voorbij de gewone diepte. Anders ziet hij niet dat hij
  na zijn zet een stuk kwijtraakt.
  - De evaluatie telt materiaal (dam = 3 schijven), centrum, voortgang
    en de achterste rij.
  - Remiseregels tellen niet mee in het zoeken.
- **Niveaus** (`PROFILES` in `ai.js`):
  1. willekeurig, zet in 80% van de gevallen een schijf "in de slag";
  2. diepte 1, 40% willekeur, rekent slagen niet door;
  3. diepte 3, met 15% kans op een zet uit de onderste helft;
  4. diepte 5 (stopt na 2 s);
  5. steeds dieper tot 1 seconde om is.
- **Toeval en klok** kun je meegeven (`chooseMove(game, level, { random,
  now })`). De tests doen dat, zodat ze altijd hetzelfde uitkomen.
- **Op de achtergrond:** `computer.js` stuurt alleen board/size/turn/options
  naar `ai-worker.js`. Antwoordt die niet binnen 4 s, dan doet de app zelf een
  snelle zet (niveau 2) en start de worker opnieuw.
- **Uitleg na een fout** (`giveaway`): kan de computer na de zet van het kind
  meer slaan dan het kind terugslaat, én had een andere zet minder gekost?
  Dan zegt Dammie "Oei! Nu kan … slaan" en lichten de stukken op die dat
  kunnen. Het kind kiest "↶ Nog eens" of "▶ Speel door". Een bewust offer
  (twee voor één) telt niet als fout.
- **Niveau aanpassen** (`adaptLevel`, bewaard als `computer` in de
  voortgang van het kind):
  - 3x winst achter elkaar: de vraag "moeilijker?";
  - 3x verlies: stil een niveau lager (nooit onder 1);
  - remise telt niet mee;
  - zelf een niveau kiezen begint de reeks opnieuw;
  - een nieuw kind begint bij niveau 1.
- **Mini-partijen** (`minigames.js`): `after` = de les waarna hij opengaat.
  Regels die nog niet geleerd zijn, staan uit via opties.
  - Na les 4: race op 6x6 met 3 schijven elk (met 6 stonden ze te vaak
    vast).
  - Na les 8: meerslag mag al wel, en Dammie legt hij uit
    (`explainMeerslag`). Dat was Arnouts keuze.
  - Niet verplicht. "Gespeeld" staat als `minigames` in de voortgang.

### Hoe de beloningen werken (fase 6)
- **Opslag (`storage.js`):** één sleutel `dammie.v2` met
  `{ version, current, profiles: [{ id, animal, name, board, progress }] }`.
  - `progress` = `lessons`, `puzzles`, `minigames`, `computer` en `beaten`
    (van welke niveaus het kind een gewone partij won).
  - Oude voortgang (`dammie.v1`) wordt vanzelf profiel 1, nog zonder dier;
    het kind kiest dat bij het openen. `dammie.v1` blijft staan als
    reserve, de app schrijft er niet meer in.
  - Alles wat binnenkomt (opslag of bestand) wordt opgeschoond
    (`normalizeProgress`). Een kapot bestand verandert niets.
  - Hooguit 6 kinderen, elk dier maar één keer, naam hooguit 12 tekens.
  - Dier-, badge- en thema-id's NOOIT veranderen.
- **Badges (`badges.js`):** worden niet bewaard maar uitgerekend uit de
  voortgang (`earnedBadges`). Een badge is alleen voor `lessons`,
  `themes` (alle puzzels van een thema), `puzzles` (aantal) of `beaten`
  (niveau). Nieuwe badges = verschil vóór/na het opslaan (`newBadges`);
  ze verschijnen in het kaartje na een les, puzzel of partij.
  - Een mini-partij winnen telt niet als "niveau verslagen".
- **Bordthema's:** Eiland (standaard) en Hout zijn meteen open; Zee, Bos,
  Snoep en Ruimte gaan elk open met één badge. De kleuren staan in `BOARD_THEMES` en worden CSS-variabelen
  (`--b-...`). De schijven blijven altijd wit/zwart; een test bewaakt dat
  ze op elk donker veld goed opvallen (maatstaf: het houten bord).
- **Voor ouders:** achter een rekensom (drempel, geen beveiliging).
  Bewaren = download van `damvoortgang-JJJJ-MM-DD.json` met alle
  kinderen; laden vervangt alles, na een controlevraag.
  `navigator.storage.persist()` wordt alleen hier gevraagd (Firefox kan
  er een vraag voor tonen, en die hoort niet bij het kind).
- **Tests met opslag:** gebruik `useStorage(nepOpslag)` (zie `withStore`
  in `tests.js`). Zo blijft de echte voortgang in de browser heel.

### Hoe spraak en geluid werken (fase 7)
- **Eén plek:** `dammieBubble` (shared.js) zegt elke tekst in de ballon
  hardop; `showDialog` (lessons-ui.js) en `showResult` (ui.js) zeggen de
  kaartjes, ná wat Dammie nog aan het zeggen was (`queue`). Nieuwe
  schermen praten dus vanzelf mee.
- **Dammie's gezicht is een knop** (`dammieFace`): tik = nog eens horen.
  Kan hij praten, dan staat er een klein 🔊 bij.
- **Stem (`chooseVoice`):** de kinderen vonden de iPad-stem "raar" en
  wilden een lieve vrouwenstem. Volgorde (`rankVoice`): een bekende
  vrouwenstem (Claire, Ellen, ...) gaat voor, daarna nl-NL, nl-BE, een
  andere nl-stem; een "verbeterde" versie gaat voor de gewone.
  - Robotstemmen: iOS 17+ zet bij elke taal ook Eddy, Flo, Oma/Grandma,
    Opa/Grandpa, Reed, Rocko, Sandy en Shelley neer (voiceURI met
    `eloquence`). Die waren de "rare" stem. `isRobotVoice` herkent ze; ze
    tellen alleen als er niets anders is, en staan dan pas in de lijst.
  - Stemmen met `localService === false` (bijv. Google in Chrome) doen
    NIET mee: dan gaat tekst naar internet.
  - Geen Nederlandse stem: stil, de tekst blijft.
  - Toon `SPEECH_PITCH` 1,0 (1,1 maakte de stem vreemder), tempo
    `SPEECH_RATE` 0,9.
  - Zelf een stem "maken" met code is afgeraden: klinkt nog robotachtiger.
    Een neurale stem (bijv. Piper) zou vele MB's zijn en kon hier niet
    gedownload worden. De beste winst: "Claire (Verbeterd)" downloaden op
    de iPad (tip staat in de hoek voor ouders).
- **Opschonen (`cleanForSpeech`):** emoji en tekens weg, "36 + 47" wordt
  "36 plus 47", "6 × 6" wordt "6 bij 6". Zet dus geen plaatje midden in
  een zin ("Tik op ▶ om ..." klinkt als "Tik op om ..."); een test leest
  alle les-, puzzel- en badgeteksten na.
- **Niet herhalen:** dezelfde zin binnen 4 s klinkt maar één keer, ook om
  en om (`isRepeat`). Iets nieuws onderbreekt de vorige zin.
- **iPad:** spraak en geluid mogen pas na een tik; `installAudioUnlock`
  maakt ze bij de eerste tik wakker.
- **Geluidjes (`SOUNDS`):** gemaakt met Web Audio, geen bestanden. Bij een
  sprongetje (board.js), slag, dam, opdracht/partij gewonnen en een badge.
  Sinds het feest ook: `loot` (stuk in het bakje), `sparkle` (sterren bij
  het bolletje), `star1..3` (feestkaartje), `fanfare` (gewonnen) en
  `comfort` (verloren tegen de computer). Geen fout-geluid. Een test bewaakt: kort (≤ 1 s) en zacht (≤ 0,25).
- **Per kind aan/uit en stem:** `settings: { speech, sound, voice }` in het
  profiel, standaard aan en `voice: ''` (= vanzelf de beste), mee in de
  reservekopie. `voice` = voiceURI van de gekozen stem; staat die niet op
  het apparaat, dan kiest `chooseVoice` zelf. Schakelaars, een keuzelijst
  per kind (kiezen = meteen horen) en "Probeer de stem" in de hoek voor
  ouders. Kaartjes voor ouders zijn stil (`spoken: false`).
- **Browser testen met spraak:** zet met `page.addInitScript` een nep-
  `speechSynthesis` (met een `getVoices` die een nl-NL-stem geeft) en een
  nep-`AudioContext` neer, en houd bij wat er gezegd wordt. Gebruik
  `Object.defineProperty(window, 'speechSynthesis', { value: … })`:
  gewoon `window.speechSynthesis = …` werkt in Chromium niet (stil).

### Hoe het feest werkt (leuker, stap 1)
- **Eén plek:** `celebrate.js`. Hoe groter het succes, hoe groter het
  feestje: gewone zet rustig; slaan = buit; dam = kroontje; opdracht =
  sterren; les uit = feestkaartje; partij gewonnen = confetti.
- **Buitbakje (`createLootTray`):** naast het bord (liggend scherm in de
  zijkolom, staand onder het bord: klasse `has-loot` op `.game`). Het telt
  zelf uit beginstand en huidige stand (`lootCounts`), dus terugzetten
  klopt vanzelf. Partij: twee bakjes (jij / de computer, of wit / zwart).
  Lessen vanaf "Slaan" en puzzels: één bakje (`loot: true` in
  `createExerciseScreen`); witte stukken die zwart slaat, vervagen gewoon.
- **Bord (`board.js`):** `lootTarget(kleur, extra)` zegt waar een geslagen
  stuk heen vliegt; `animateMove` wacht tot alle stukken in het bakje
  liggen (plop, plop, plop). Bij een dam: klasse `crowning` (gloed +
  vallend kroontje) en gouden glitters (`burstAt(veld, 'gold')`).
  `burstAt` en `squareCenter` gebruikt ook het opdrachtscherm.
- **Opdracht goed:** sterretjes uit het laatste veld, de verdiende sterren
  vliegen naar het bolletje (`flyStars`, bolletje krijgt `got` en een ★),
  Dammie springt (`cheer`).
- **Feestkaartje:** `showDialog({ feast: true })`: sterren één voor één
  (`starsOneByOne`, geluid `star1..3`), confetti, Dammie danst.
- **Partij:** `showResult(..., { mood })`: `win` = beker die stuitert,
  confetti, `fanfare`; `loss` (tegen de computer) = Dammie wiegt, 🤗,
  geluid `comfort`, tekst `FEAST_TEXT.comfort`. Remise: rustig.
- **Minder beweging** (`prefers-reduced-motion`): niets vliegt of valt;
  sterren en buit staan er meteen, geluidjes blijven.
- **Teksten** in `FEAST_TEXT`; een test controleert uitspraak en dat er
  niets opjagends in staat (geen "snel", "tijd", "kom terug", "fout").
- Alles wat het feest neerzet, ruimt zichzelf binnen een paar seconden op.

### Hoe Dammie leeft (leuker, stap 2)
- **Eén plek:** `dammie.js`. Raakt bij het laden het scherm niet aan (de
  tests in Node gebruiken het). `shared.js` (`dammieFace`, `dammieBubble`)
  gebruikt het.
- **Gezichtjes (`MOODS`):** happy, cheer, surprised, think, wink, proud,
  comfort. Eén tekening (`DAMMIE_SVG`) met per gezichtje een groep
  `mood-…`; CSS toont alleen die van `data-mood` op `.dammie-face`. Trots =
  kroontje erboven (`.dammie-crown`), nadenken = drie puntjes
  (`.dammie-dots`). Nooit boos of verdrietig.
- **Reageren (`REACTIONS`, `moodFor`):** gebeurtenis → gezichtje en duur.
  `ms: 0` = blijft tot iets anders (nadenken, "Oei!", uitslag). Anders na
  1–3 s weer blij. `dammieBubble` geeft `react(gebeurtenis)`,
  `mood(naam)` en `nod()` terug.
  - Spel (ui.js): slaan = juichen, dam = trots, gewone zet = knikje,
    computer denkt = nadenken, computer slaat (of haalt dam) = verbaasd,
    "Oei! Nu kan …" = verbaasd, winst = juichen, verlies = troostend.
    Na een slag/dam wacht de computer 0,9 s, zodat je het juichen ziet.
  - Opdrachten (lessons-ui.js): hint = knipoog, "Bijna!" = troostend,
    goed = juichen, feestkaartje = trots.
- **Knipperen (`startBlinking`):** één lus voor alle Dammies, om de 2,5–6 s,
  alleen bij blij, verbaasd en nadenken. Niet bij "minder beweging".
- **Korte ballonnen (`splitBalloons`, `BALLOON_MAX` = 90 tekens):** een
  lange tekst wordt twee ballonnen: eerst de uitleg, dan de opdracht (die
  blijft staan). De volgende ballon komt als de stem klaar is (`speak(...,
  { onend })`) of na een leestijd (`readMs`). `say()` geeft een belofte die
  klaar is als alles gezegd is; het voordoen in een les wacht daarop. Na het
  voordoen: `nowYou(tekst)` = "Nu jij!" + alleen de opdracht. Tik op Dammie
  = de hele tekst. Een test controleert dat ELKE vaste tekst in hooguit
  twee ballonnen van ≤ 90 tekens past: nieuwe lesteksten dus kort houden.
  Ingekort in stap 2: lesteksten "damslaan" en "remise" (eindopdracht).
- **Minder praten:** tegen de computer staat "Jij bent aan zet." en
  "… denkt na" alleen in de ballon (`say(t, { silent: true })`), behalve
  bij de eerste zet of als er ook iets anders te zeggen is.
- **"tok":** geluid `tok` als een gewone zet landt (board.js), ook bij de
  computer. Bij een slag of dam blijven de bestaande geluiden.
- **Knikje rustiger** (na feedback van de kinderen): `nodDue` in dammie.js.
  Knikt bij de eerste gewone zet, daarna hooguit eens per `NOD_EVERY` (4)
  zetten en nooit binnen `NOD_GAP_MS` (10 s). Kleinere beweging.

### Hoe Dammie's eigen stem werkt (leuker, stap 5)
- **Keuze:** Arnout en de kinderen luisterden naar 11 Piper-stemmen
  (Nederlands, Vlaams, uit luisterboeken) en kozen stem A = Piper
  `nl_NL-alex-medium`, licentie CC0. Zelf inspreken (weg A uit het plan)
  vond Arnout leuk voor later; nog niet gebouwd.
- **Vooraf ingesproken:** elke zin is een mp3'tje (mono 32 kbps) in
  `voice/alex/`, ca. 1085 zinnen, 7,3 MB. Bestandsnaam = eerste 10 tekens
  van de sha1 van de sleutel; `index.json` = `{ clips: { sleutel: bestand } }`.
  Sleutel (`voiceKey`) = opgeschoonde zin (`cleanForSpeech`), kleine
  letters, één spatie. Zinnen knippen met `sentences` uit dammie.js.
- **Afspelen (speech.js):** Web Audio (de AudioContext van de geluidjes),
  bestandjes na elkaar met `CLIP_GAP` 0,45 s. Heeft ELKE zin van een tekst
  een bestandje, dan Dammie's stem; anders zegt de apparaatstem de hele
  tekst (nooit twee stemmen in één tekst). Lukt laden niet: ook de
  apparaatstem. Eén rij (`enqueue`) voor beide stemmen: iets nieuws
  onderbreekt, `queue` wacht. De eerste zin wacht op `index.json`.
- **Instelling:** `settings.voice` = `''` Dammie's eigen stem (standaard,
  ook voor bestaande kinderen), `'device'` = vanzelf de beste apparaatstem,
  of een voiceURI. Keuzelijst in de hoek voor ouders.
- **Nieuwe of andere tekst? Dan opnieuw inspreken:**
  1. `node tools/voice-lines.mjs` → `voice/lines.json`. Leest de data
     (lessen, puzzels, badges, ...) en alle teksten tussen aanhalingstekens
     in de code. `${...}` wordt ingevuld met wat daar kan staan (`FILL`);
     stukjes die bij elkaar horen (les N + titel) staan apart. Een
     sjabloon in een sjabloon leest hij niet: zet die zinnen er met de hand
     bij (zoals "… denkt na").
  2. `python3 tools/make-voice.py pad/naar/nl_NL-alex-medium.onnx`
     (`pip install piper-tts`, Piper ≥ 1.5). Maakt alleen nieuwe zinnen,
     gooit oude weg. Het model (63 MB) gaat NOOIT in git.
  - Het model staat op huggingface.co (rhasspy/piper-voices,
    nl/nl_NL/alex/medium). Daarvoor is de omgeving "Damspelletje" gemaakt
    (huggingface.co en `us.aws.cdn.hf.co` toegestaan). Deze sessie kon daar
    zelf niet heen; een hulpsessie in die omgeving deed het inspreken en
    pushte alleen de mp3'tjes. Start de volgende keer zelf een sessie in
    de omgeving "Damspelletje".
  - Een test (groep "Stem") faalt als een vaste tekst geen bestandje heeft,
    of als `lines.json` en `index.json` niet bij elkaar passen. Daarvoor
    geven `run-tests.js` en `tests.html` beide lijsten mee aan
    `runAllTests({ voice })`.
- **Gecontroleerd in de browser:** de app doorgespeeld met een nep-
  `speechSynthesis` die bijhoudt wat de apparaatstem nog zegt: alleen
  zinnen met een zelfgetypte naam.
- **Filmpje mét geluid:** in Playwright `AudioBufferSourceNode.start`
  aftappen (via een eigen `decodeAudioData`/`Response.arrayBuffer`
  koppel je buffer aan bestand) en de tijd loggen; daarna de mp3'tjes met
  ffmpeg (`adelay` + `amix normalize=0`) onder de opname plakken.
- **Let op:** de stem praat vlot (zo klonk ook het voorbeeld dat ze
  kozen). Te snel voor de kinderen? Dan `LENGTH_SCALE` in make-voice.py
  omhoog (bijv. 1,25) en alles opnieuw inspreken (bestandjes eerst weg).

### Hoe het eiland werkt
- **Aan/uit:** bordthema `eiland` zet `data-board="eiland"` op `<html>`
  (`applyBoardTheme`). Alleen dan doet `mountIsland` iets en geldt `island.css`.
- **`mountIsland(scherm, { mode })`** wordt aangeroepen door `showGame` (`free`) en
  `createExerciseScreen` (`treat`). Er is één eiland voor de hele app; het verhuist
  mee naar elk nieuw scherm (een iPad kan maar weinig WebGL-vlakken aan).
- **Indeling:** `islandLayout(w, h, size)` rekent alles uit (los te testen) en zet het
  als CSS-variabelen op het scherm (`--u`, `--cell`, `--bx`, ...). `l` = liggend,
  `p` = staand. Het bordvlak is altijd 8u breed; voor 6x6 en 10x10 ligt er een
  ander bordplaatje overheen (`bord-6.webp`, `bord-10.webp`).
- **Bord en regels:** `board.js` is hetzelfde voor alle borden. Schijven zijn op het
  eiland plaatjes met een gezichtje; ogen open = `awake`: in partijen de schijven
  die mogen, in lessen en puzzels alle eigen schijven (niets verklappen).
- **Buit:** het eerste bakje is de schatkist (met getal), het tweede een strandlaken.
- **Dieren:** partij = om de beurt één, met pauzes; lessen/puzzels = pas na een goede
  oplossing (`island.treat()`). Stil als het kind een stuk vast heeft, er iets
  beweegt, Dammie praat of er een kaartje is. Per kind uit te zetten:
  `settings.animals` (hoek voor ouders).
- **Traag apparaat:** `watchSpeed` maakt de golven grover, en zet ze daarna stil.
- **Overgang:** elk kind kreeg één keer het eiland (`island: true` in het profiel); wat
  het daarna zelf kiest, blijft staan.
- **Plaatjes opnieuw maken:** zie `docs/plan-eiland.md`.
- **In de browser controleren:** `(await import('./island.js')).peekIsland()` geeft de
  stand van het eiland, `showAnimal('haai')` laat een dier meteen komen.

### Wat de tests bewaken (zie `tests.js`)
- Bij elke opdracht en puzzel:
  - de stand is geldig en de opdracht is met de hints op te lossen;
  - geen slag vóór les "Slaan", geen meerslag vóór les 9, de
    meerderheidsregel pas vanaf les 11;
  - elk soort opdracht komt pas na de les waarin het geleerd wordt.
- Bij elke puzzel ook:
  - precies één goede oplossing;
  - de puzzel past bij zijn thema;
  - de stand ziet eruit als een echte partij.
- Bij zwart-zet-terug: zwart heeft in de oplossing steeds maar één zet, en je
  wint wat er beloofd is.
- Computer:
  - altijd een legale zet (alle borden, ook met lesregels);
  - slaat als het moet, en dan de grootste slag;
  - niveau 3–5 vinden twee-voor-één, rekenen een slagenreeks helemaal door
    en geven niets weg als dat niet hoeft;
  - niveau 5 stopt op tijd;
  - "weggegeven" en het aanpassen van het niveau kloppen;
  - in de browser hangt de worker niet.
- Mini-partijen: alleen geleerde regels, geldige stand, de race eindigt.
- Profielen en opslag: oude voortgang komt goed over, kinderen hebben
  ieder hun eigen voortgang, zonder opslag werkt de app door.
- Reservekopie: bewaren en laden geeft hetzelfde terug; een kapot of
  vreemd bestand verandert niets; rare waarden worden opgeschoond.
- Badges: verwijzen naar lessen/thema's/niveaus die bestaan, alleen voor
  beheersing, komen op het juiste moment. Bordthema's: alle kleuren,
  schijven goed zichtbaar, dicht thema = Hout.
- Spraak: opschonen, alle vaste teksten goed uit te spreken, stemkeuze
  (vrouwenstem eerst, geen robot- of cloudstemmen, zelfgekozen stem),
  niet herhalen, geluidjes kort en zacht, spraak en geluid per kind.
- Feest: buitbakje telt goed (meerslag, terugzetten, dam is geen buit),
  feestteksten goed uit te spreken en niet opjagend, sterren-geluidjes.
- Stem: elke vaste tekst (lessen, puzzels, badges, feest, aan zet, ...)
  heeft Dammie's eigen stem; lijst en bestandjes passen bij elkaar; een
  ontbrekende zin = apparaatstem voor de hele tekst; ouder kan
  apparaatstem kiezen; toon 1,0.
- Eiland: op alle schermmaten past het bord en is de zee schermvullend, vakjes
  groot genoeg op een iPad, overgang van oude borden, dieren aan/uit per kind.
- Knikje: niet bij elke zet (hooguit eens per 4 zetten en 10 s).
- Dammie: 7 gezichtjes in de tekening (met ogen om te knipperen),
  elke gebeurtenis het goede gezichtje, ballonnen splitsen zonder dat er
  tekst wegvalt, elke vaste tekst in hooguit 2 ballonnen van ≤ 90 tekens.

### Geleerde lessen bij het bouwen
- **Nieuwe standen:** laat een zoekhulpje (los script in de scratchpad, niet
  in de repo) standen voorstellen via `rules.js` en `lesson-engine.js`
  (`goodFirstMoves`, `solutionMove`). Kies er daarna zelf uit en zet ze vast
  in de data. Nooit standen "uit het hoofd" invullen.
- **Nieuwe tests:** controleer of ze alarm slaan. Maak tijdelijk een stand
  kapot, draai `npm test`, en zet de goede versie terug.
- **Zetten vergelijken:** op notatie (`moveToLongString`), niet als
  JS-object. `legalMoves` maakt steeds nieuwe objecten.
- **Computer testen:** gebruik geen lesdoelen als "juiste zet" voor de
  sterke niveaus. Bij "Slim verdedigen" offert niveau 4 soms terecht een
  schijf om een dam te halen. Gebruik standen die je met de hand kunt
  narekenen.
- **Snelle tests:** geef niveau 4/5 een nepklok (`fastClock` in
  `tests.js`). Anders denkt elke test een seconde.
- **Browser testen:** `python3 -m http.server 8765` en Playwright.
  - Playwright staat globaal: `NODE_PATH=$(npm root -g)`.
  - Chromium via `executablePath`: zoek het pad met `ls /opt/pw-browsers`.
    Het nummer verschilt per omgeving, laatst
    `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.
  - Klik bij pulserende tegels (les, niveau) met `force: true`.
  - Zet voortgang klaar met `localStorage.setItem('dammie.v2', …)`, met
    minstens één profiel mét dier (`{ version: 2, current: 'p1', profiles:
    [{ id: 'p1', animal: 'vos', progress: { lessons: {…} } }] }`). Zonder
    dier vraagt de app eerst een dier; met 2+ profielen eerst "Wie speelt
    er?".
  - Modules kun je in de pagina laden met `await import('./puzzles.js')`,
    bijvoorbeeld om met `solutionMove` een puzzel op te lossen.
  - `page.workers()` laat zien of de worker draait.
- **Bordmaat:** het bord rekent zijn grootte uit op het hele scherm. Meerdere
  kleine bordjes op één pagina werkt dus niet zomaar.
- **Smalle telefoon:** de bovenbalk mag niet breder worden dan het scherm.
  Lange teksten ("😴 Slaapkop is aan zet") lopen daarom door op een
  tweede regel.
- **Lange schermen** (Prijzenkast, ouderhoek): begin bovenaan
  (`window.scrollTo(0, 0)`), anders blijft de pagina halverwege staan van
  het vorige scherm.
- **Nieuwe badge of bord:** alleen data in `badges.js` (`BADGES`,
  `BOARD_THEMES`). De tests controleren de verwijzingen, en of de
  schijven op een nieuw bord goed opvallen.
- **Startscherm:** `showStart` stuurt een kind zonder dier eerst naar
  "dier kiezen". Zo kan het startscherm nooit zonder kind verschijnen.
- **Laten zien dat het werkt:** Arnout wil bewegende beelden. Speel de app
  met Playwright (zetten kiezen met `rules.js` in de pagina: lees de stand
  uit de `.piece`-elementen, `--r`/`--c`), neem op met
  `browser.newContext({ recordVideo: { dir, size } })`, zet om naar mp4
  (`ffmpeg -c:v libx264 -pix_fmt yuv420p`) en knip korte GIF's van de
  hoogtepunten (palettegen). Opnames hebben geen geluid; zeg dat erbij.
  Animaties testen: screenshots op vaste momenten na een klik, of een
  "contact sheet" uit de video (`ffmpeg -vf fps=3,tile=4x3`).

### Werkwijze met git
- `main` is de echte versie. Werk in een eigen branch.
- Is de vorige pull request al samengevoegd, begin dan opnieuw vanaf de
  nieuwste `main`.
- Maak na afloop een pull request naar `main` met een korte uitleg in gewone
  taal.
- Arnout voegt hem samen, of vraagt Claude om dat te doen. Doe dat pas als de
  tests op GitHub groen zijn.
- Push nooit rechtstreeks naar `main`.

### Startlijstje voor een nieuwe sessie
1. Lees deze CLAUDE.md, de README en de delen van `docs/briefing.md` die bij
   de volgende stap horen.
2. Draai `npm test`: er moeten 199 tests groen zijn.
3. Maak een eigen branch vanaf de nieuwste `main`.
4. Leg eerst een kort plan voor (in gewone taal, met een advies bij keuzes)
   en wacht op akkoord.

### Afgesproken volgende stap: de rest van het eiland
- Eerst: punten van de iPad-test oplossen.
- Dan een plan voorleggen voor de lessenkaart als eilandenreis (`tools/eiland/kaart.py`
  maakt een eerste versie) en het startscherm. Zie `docs/plan-eiland.md`.
- Later: de andere bordthema's als wereld. Speeltafel en Ruimte zitten al in
  `worlds.py`; de speelbare proef ervan staat in git (46da5d5).

### Daarna: leuker, stap 3 "mijn eigen dammetje"
- **Eerst:** vraag Arnout wat de kinderen van Dammie's nieuwe stem en het
  rustigere knikje vonden (te snel? fijn?). Komen daar punten uit, los die
  dan eerst op (sneller/trager: zie "Let op" bij de stem).
- **Bron:** `docs/plan-leuker.md`, stap 3 (en de volgorde in §4).
- Daarna: avonturenpad (stap 4), en pas dan fase 8 (PWA).
- Zelf inspreken (weg A, opnamescherm in de hoek voor ouders) wil Arnout
  misschien later.
- Nieuwe teksten (stap 3/4) moeten ook ingesproken worden (zie de stem).
- Eerst steeds een plan voorleggen.

### Later: fase 8, PWA
- **Bron:** `docs/briefing.md`, §3.1 en §3.2 (PWA, op het beginscherm,
  opslag die kan verdwijnen).
- **Inhoud volgens de briefing:**
  - `manifest.json` (naam, iconen 192 en 512, `start_url`,
    `display: "standalone"`);
  - `sw.js`: service worker die alle bestanden bewaart, zodat de app
    offline werkt; bij een nieuwe versie netjes verversen; ook de 7 MB
    aan stembestandjes in `voice/alex/` (of die pas bewaren als ze
    gebruikt worden);
  - in de hoek voor ouders de tip "zet Dammie op het beginscherm"
    (Safari → Deel → Zet op beginscherm);
  - iconen zelf maken (geen externe bestanden of lettertypes).
- Eerst steeds een plan voorleggen.
