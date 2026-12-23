# Plan: Dammies eiland, een levende 3D-wereld

December 2026. Arnout zag de speelbare proef (staat nog in git, 46da5d5) en koos het
**eiland**, met het licht schuine bord en Dammie met armen en benen. Hij wil
dat het eiland **meer leeft**. Dit gaat vóór stap 3 van `plan-leuker.md`.

## Wat Arnout vroeg
1. Een haai die door de zee zwemt.
2. Vissen die in een baai zwemmen.
3. Aapjes die in een boom klimmen.
4. Een krabbetje dat over het strand loopt.
5. Golven die echt tegen de rand van het eiland slaan.

## Wat er al is
- **In de app** (23 december 2026): het eiland op alle speelschermen. Hoe het werkt:
  `CLAUDE.md`, "Hoe het eiland werkt".
- **`tools/eiland/`:** de Blender-scripts die de plaatjes maken (geen build-stap van
  de app, net als `tools/make-voice.py`).
  - Eenmalig: `uv venv -p 3.13 .venv` en `uv pip install -p .venv/bin/python
    bpy==5.3.1 pillow` (ca. 430 MB, NOOIT in git).
  - `worlds.py eiland plate 1 28 X` met X = `l` (liggend), `p` (staand), `6` of
    `10` (alleen het bord). Snelle test: `.35 10` in plaats van `1 28`.
  - `worlds.py eiland sprites 1` schijven · `dieren.py krab|aap|aapje|vis|haai 1 40` ·
    `dammie.py 1` · `kaart.py` lessenkaart · als laatste `pack.py` (naar `eiland/`).
- Alles is met een orthografische camera gemaakt, 30° gekanteld. Eén vakje is 1
  eenheid breed en cos(30°) = 0,866 hoog. Een plaatje van een schijf klopt
  daardoor op elke plek van het bord. Het grote beeld is 21 x 15 (liggend) of 16 x 21 (staand) eenheden, met
  het midden van het bord in het midden.
- Het vakje onder de vinger wordt dus 13% minder hoog. Controleer of vakjes op de
  iPad groot genoeg blijven, vooral bij 10x10.

## Het levende eiland (goedgekeurd en nu in de app)
Arnout gaf op 23 december 2026 akkoord op dit plan; stap 2 hieronder is gebouwd.
- **Twee indelingen:** `l` (liggend) en `p` (staand), omdat er staand rechts van
  het bord bijna geen ruimte is. Alles staat in `LAYOUT` in
  `tools/eiland/eiland_vorm.py`. Dat bestand is de ENIGE plek met de kustlijn:
  het 3D-beeld gebruikt hem en `export` schrijft hem naar `eiland/l.json`
  en `p.json` (afstand tot het water per beeldpunt, plus de palmstam).
- **`island-life.js`:**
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
1. Levende proef: klaar en goedgekeurd.
2. Eiland in de echte app, op alle speelschermen: klaar, nog testen op de iPad.
3. De lessenkaart als eilandenreis en het startscherm (eerst een plan).
4. Later: de andere bordthema's als wereld.
