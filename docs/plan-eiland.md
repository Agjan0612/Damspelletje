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

## Voorstel voor het leven op het eiland
Vooraf gemaakte bewegende plaatjes (een strook van ongeveer 8 tot 16 beeldjes per
dier), door de app langs een pad bewogen. Geen 3D-bibliotheek. Dit is nog NIET
uitgeprobeerd; begin met een proef van één dier en de golven.
- **Haai:** alleen de vin en een schaduw onder water, met een V-spoor. Af en toe
  een rondje. Vriendelijk, niet eng.
- **Vissen:** het eiland krijgt links een ondiepe baai. Een schooltje zwemt rond
  en schiet weg als je erop tikt.
- **Aapjes:** de palm moet dichter bij het bord, want op een liggende iPad valt de
  kruin nu deels buiten beeld. Klimmen, zitten, zwaaien, slingeren.
- **Krab:** loopt zijwaarts over het strand, stopt, knipt met de scharen.
- **Golven:** de schuimrand NIET meer in het grote beeld bakken, maar in de app
  tekenen: uitrollen, tegen het zand slaan, terugtrekken en nat zand
  achterlaten. De kustlijn is een formule in `worlds.py` (`edge`, `t = d / edge`),
  dus de golf kan die precies volgen. Verandert het eiland door de baai, dan moet
  de formule op beide plekken mee.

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
