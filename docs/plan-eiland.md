# Plan: Dammies eiland, een levende 3D-wereld

December 2026. Arnout zag de speelbare proef (`proef/eiland/`) en koos het
**eiland**, met het licht schuine bord en Dammie met armen en benen. Hij wil
dat het eiland **meer leeft**. Dit gaat vóór stap 3 van `plan-leuker.md`.

## Wat Arnout vroeg
1. Een haai die door de zee zwemt.
2. Vissen die in een baai zwemmen.
3. Aapjes die in een boom klimmen.
4. Een krabbetje dat over het strand loopt.
5. Golven die echt tegen de rand van het eiland slaan.

## Wat er al is
- `proef/eiland/`: speelbare proef (8x8, tegen de computer), met de echte
  `rules.js`, `ai.js` en `input.js`. Starten: `python3 -m http.server 8765` in de
  hoofdmap, dan `http://localhost:8765/proef/eiland/`. Ook Speeltafel en Ruimte
  zitten erin; die komen later. De proef gebruikt een extern lettertype, de
  app mag dat niet.
- `tools/eiland/`: de Blender-scripts die de plaatjes maken (geen build-stap
  van de app, net als `tools/make-voice.py`).
  - `lib.py` vormen, licht, camera · `worlds.py` werelden en schijven ·
    `dammie.py` Dammie · `kaart.py` lessenkaart (5 eilanden, 20 lessen) ·
    `pack.py` maakt er webp van.
  - Eenmalig, in `tools/eiland`: `uv venv -p 3.13 .venv` en
    `uv pip install -p .venv/bin/python bpy==5.3.1 pillow` (ca. 430 MB,
    NOOIT in git).
  - Snelle test: `.venv/bin/python worlds.py eiland plate .35 12`.
    Definitief: `worlds.py eiland plate 1 28` (een paar minuten per beeld,
    dus op de achtergrond). Schijven: `worlds.py eiland sprites 1`.
- Alles is met een orthografische camera gemaakt, 30° gekanteld. Eén vakje is 1
  eenheid breed en cos(30°) = 0,866 hoog. Een plaatje van een schijf klopt
  daardoor op elke plek van het bord. Het grote beeld is 21 x 15 eenheden, met
  het midden van het bord in het midden.
- Het vakje onder de vinger wordt dus 13% minder hoog. Controleer of vakjes op de
  iPad groot genoeg blijven, vooral bij 10x10.

## Het levende eiland (gebouwd in de proef, wacht op Arnouts oordeel)
Arnout gaf op 23 december 2026 akkoord op dit plan; stap 2 hieronder is gebouwd.
- **Twee indelingen:** `l` (liggend) en `p` (staand), omdat er staand rechts van
  het bord bijna geen ruimte is. Alles staat in `LAYOUT` in
  `tools/eiland/eiland_vorm.py`. Dat bestand is de ENIGE plek met de kustlijn:
  het 3D-beeld gebruikt hem en `export` schrijft hem naar `img/eiland-l.json`
  en `-p.json` (afstand tot het water per beeldpunt, plus de palmstam).
- **Maken** (in `tools/eiland`): `worlds.py eiland plate 1 28 l` en `... p` (elk
  ca. 2 min; maakt ook masker en palmkruin), `dieren.py krab|aap|aapje|vis|haai
  1 40`, daarna `pack.py`.
- **`proef/eiland/leven.js`:**
  - Golven: een klein WebGL-programma (geen bibliotheek) tekent schuim, uitrollend
    water en nat zand. Het masker houdt golven weg bij gras, stenen en palm.
    Zonder WebGL is er gewoon geen golf.
  - Krab en aapjes: strook van beeldjes. Haai en vissen: één plaatje van boven,
    dat de app draait en laat kwispelen; de haaienvin is getekend.
  - Beurten (`ORDER`): één dier tegelijk, 4 tot 7 s pauze ertussen.
  - `isQuiet`: alles behalve de golven remt af als het kind een schijf vast heeft,
    er een zet bezig is of Dammie net iets zei.
  - Tik bij de vissen: ze schieten weg en komen terug.
- **Feedback van Arnout (23 december), verwerkt:** krab "heel erg leuk", haai
  "heel mooi". Aapjes klimmen nu met de rug naar ons toe (12 beeldjes), draaien
  opzij en hangen aan een hand als ze zwaaien (de stam in Blender is een
  onzichtbaar masker, zodat armen erachter verdwijnen). Vissen en haai staan op
  een eigen doek ONDER het golvendoek, met waterkleur (`onder` in `pack.py`) en
  schaduw op de bodem. Haai groter, vin kleiner, en sneller in beeld.
- **Afwijkingen:** de steiger en het bootje zijn weg; de schatkist staat nu rechts
  (staand: rechtsonder). De knoppen "Meteen bekijken" zijn alleen voor de proef.
  Speeltafel, Ruimte, de kaart en het adviesdeel staan niet meer op de pagina
  (wel in git, 46da5d5, en in het oude artifact).
- **Nog te doen:** op een echte iPad meten of het soepel is; op een telefoon
  zijn alleen het strand en de krab goed te zien.

## Bewaken
- **Rust.** De kinderen vonden het knikje bij elke zet al te onrustig. Dus:
  hooguit één of twee dieren tegelijk, nooit over het bord, stil als het kind een
  stuk vast heeft of Dammie iets uitlegt. Golven langzaam en zacht.
- **Niet verwarren met spelhulp:** niets mag lijken op de groene stip of de
  oranje ring.
- **Minder beweging** (`prefers-reduced-motion`): alles staat stil.
- **Batterij en oude iPads:** stoppen als het scherm niet zichtbaar is; meet of het
  soepel blijft.
- Geen "kom terug"-prikkels: de dieren zijn er gewoon, je mist niets.
- Nieuwe gesproken teksten moeten ingesproken worden (zie CLAUDE.md, "stem"),
  dus liever geen nieuwe zinnen.

## Volgorde
1. Kort plan voorleggen en op akkoord wachten (vaste werkwijze).
2. Levende proef: golven en dieren in `proef/eiland/`, Arnout laten kijken.
3. Eiland in de echte app: bord, schijven (6x6, 8x8, 10x10), dam, Dammie met zijn
   7 gezichtjes, lessen, puzzels, partijen. De proef is alleen 8x8; 6x6 en 10x10
   hebben een eigen bordbeeld nodig. Alle tests blijven groen.
4. Daarna de lessenkaart als eilandenreis en het startscherm.
5. Later: de andere bordthema's als wereld.
Haal `proef/` weg zodra het eiland in de app zit.
