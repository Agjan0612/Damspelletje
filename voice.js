// voice.js — Dammie's eigen stem: vooraf ingesproken zinnen.
//
// De kinderen vonden de iPad-stem "raar" en kozen uit voorbeelden stem A
// (Piper-stem "alex", licentie CC0). Elke vaste zin is één keer vooraf
// gemaakt (tools/make-voice.py) en staat als klein mp3'tje in voice/alex/.
// Er gaat dus niets naar internet en er is geen extra programma nodig.
//
// Hoe het werkt:
// - Een tekst wordt opgeschoond (cleanForSpeech) en in zinnen geknipt
//   (sentences, dezelfde als voor de ballonnen).
// - Elke zin heeft een sleutel (voiceKey). In voice/alex/index.json staat
//   welke sleutel bij welk bestandje hoort.
// - Heeft ELKE zin van de tekst een bestandje, dan zegt Dammie hem met zijn
//   eigen stem. Anders zegt de stem van het apparaat de hele tekst (geen
//   wisselende stemmen midden in een tekst). Dat gebeurt bijvoorbeeld bij
//   een naam die het kind zelf typte.
// - Nieuwe teksten? Draai `node tools/voice-lines.mjs` en daarna
//   tools/make-voice.py (zie daar). Een test waarschuwt als een vaste tekst
//   uit de lessen, puzzels of badges nog geen bestandje heeft.
//
// Dit bestand raakt bij het laden het scherm niet aan (de tests in Node
// gebruiken het).

import { sentences } from './dammie.js';

export const DAMMIE_VOICE_DIR = 'voice/alex/';
export const DAMMIE_VOICE_NAME = 'Dammie'; // in de keuzelijst voor ouders
// Waarde van settings.voice voor "de beste stem van het apparaat".
export const DEVICE_VOICE = 'device';
// Stilte tussen twee zinnen (s).
export const CLIP_GAP = 0.45;

// Sleutel van één (opgeschoonde) zin: kleine letters, één spatie.
export function voiceKey(sentence) {
  return String(sentence ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// De zinnen van een opgeschoonde tekst, zoals ze ingesproken worden.
export function voiceSentences(clean) {
  return sentences(clean);
}

// Om op te zoeken telt een leesteken aan het eind niet mee: kaartjes zetten
// een punt achter een titel ("Slaan" → "Slaan."), en dat is dezelfde zin.
export function lookupKey(sentence) {
  return voiceKey(sentence).replace(/[\s.!?…:;,]+$/u, '');
}

// Per lijst één keer: zoeksleutel → bestand.
const lookups = new WeakMap();
function lookupOf(manifest) {
  let map = lookups.get(manifest);
  if (!map) {
    map = new Map();
    for (const [key, file] of Object.entries(manifest.clips)) {
      if (typeof file !== 'string') continue;
      const k = lookupKey(key);
      // Zelfde zin met en zonder leesteken: de exacte versie gaat voor.
      if (!map.has(k) || key === k) map.set(k, file);
    }
    lookups.set(manifest, map);
  }
  return map;
}

// Bestandjes voor deze (opgeschoonde) tekst, of null als er één ontbreekt.
export function clipsFor(clean, manifest) {
  const clips = manifest?.clips;
  if (!clips) return null;
  const parts = voiceSentences(clean);
  if (!parts.length) return null;
  const exact = lookupOf(manifest);
  const files = [];
  for (const s of parts) {
    const f = typeof clips[voiceKey(s)] === 'string' ? clips[voiceKey(s)] : exact.get(lookupKey(s));
    if (typeof f !== 'string') return null;
    files.push(DAMMIE_VOICE_DIR + f);
  }
  return files;
}

// ---------------------------------------------------------------------------
// De lijst laden (één keer, op de achtergrond).
// ---------------------------------------------------------------------------

let manifest = null;
let loading = null;

export function voiceManifest() {
  return manifest;
}

// Voor de tests: zelf een lijst neerzetten (of null).
export function setVoiceManifest(m) {
  manifest = m;
  loading = null;
}

// Geeft een belofte zolang de lijst geladen wordt, anders null.
export function loadVoiceManifest() {
  if (manifest) return null;
  if (loading || typeof globalThis.fetch !== 'function' || !globalThis.document) return loading;
  loading = globalThis
    .fetch(DAMMIE_VOICE_DIR + 'index.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      if (m && typeof m.clips === 'object') manifest = m;
      return manifest;
    })
    .catch(() => null)
    .finally(() => (loading = null));
  return loading;
}
