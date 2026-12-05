#!/usr/bin/env python3
"""tools/make-voice.py — spreekt Dammie's zinnen in met de Piper-stem "alex".

Gebruik (eerst `node tools/voice-lines.mjs`):

    pip install piper-tts            # Piper 1.5 of nieuwer
    python3 tools/make-voice.py pad/naar/nl_NL-alex-medium.onnx

Het stemmodel zelf (ca. 60 MB, licentie CC0) gaat NIET mee in de app of in
git. Je haalt het van huggingface.co/rhasspy/piper-voices
(nl/nl_NL/alex/medium).

Wat het doet:
- leest voice/lines.json ({ sleutel: zin });
- maakt voor elke zin zonder bestandje een mp3'tje in voice/alex/
  (naam = eerste 10 tekens van de sha1 van de sleutel), met de stilte aan
  het begin en eind eraf;
- gooit bestandjes weg die niet meer in de lijst staan;
- schrijft voice/alex/index.json ({ sleutel: bestand }), die voice.js leest.
Bestaande bestandjes blijven staan, dus een nieuwe les kost alleen de nieuwe
zinnen.
"""

import hashlib
import json
import os
import subprocess
import sys
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'voice', 'alex')
LENGTH_SCALE = 1.1  # iets rustiger dan normaal (zoals in de voorbeelden)
BITRATE = '32k'     # mono; spraak blijft zo duidelijk en de map klein


def file_for(key):
    return hashlib.sha1(key.encode('utf-8')).hexdigest()[:10] + '.mp3'


try:  # Piper 1.5+ heet piper_tts; oudere versies piper
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    from piper import PiperVoice, SynthesisConfig


def synthesize(voice, text, wav_path):
    with wave.open(wav_path, 'wb') as wav:
        voice.synthesize_wav(text, wav, syn_config=SynthesisConfig(length_scale=LENGTH_SCALE))


def encode(wav_path, mp3_path):
    # Stilte aan begin en eind eraf (de app zet zelf een korte pauze tussen
    # zinnen), dan mono mp3.
    trim = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,'
            'areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav_path, '-af', trim,
                    '-ac', '1', '-b:a', BITRATE, mp3_path], check=True)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    voice = PiperVoice.load(sys.argv[1])
    with open(os.path.join(ROOT, 'voice', 'lines.json'), encoding='utf-8') as f:
        lines = json.load(f)
    os.makedirs(OUT, exist_ok=True)
    clips = {}
    made = 0
    with tempfile.TemporaryDirectory() as tmp:
        wav_path = os.path.join(tmp, 'zin.wav')
        for key, text in lines.items():
            name = file_for(key)
            clips[key] = name
            target = os.path.join(OUT, name)
            if os.path.exists(target):
                continue
            synthesize(voice, text, wav_path)
            encode(wav_path, target)
            made += 1
            if made % 50 == 0:
                print(f'{made} gemaakt ...', flush=True)
    keep = set(clips.values()) | {'index.json'}
    removed = 0
    for name in os.listdir(OUT):
        if name not in keep:
            os.remove(os.path.join(OUT, name))
            removed += 1
    index = {
        'voice': 'Piper nl_NL-alex-medium',
        'license': 'CC0',
        'clips': dict(sorted(clips.items())),
    }
    with open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False, indent=0)
        f.write('\n')
    size = sum(os.path.getsize(os.path.join(OUT, n)) for n in os.listdir(OUT))
    print(f'{made} nieuw, {removed} weg, {len(clips)} zinnen, {size / 1e6:.1f} MB in voice/alex/')


if __name__ == '__main__':
    main()
