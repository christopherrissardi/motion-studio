---
name: audio-sync-pipeline
description: Extract music beats, BPM, RMS energy curves (librosa) and word-level speech timestamps/SRT subtitles (WhisperX) using the isolated uv Python 3.12 environment. Use whenever synchronizing video cuts, motion impacts, or kinetic typography/captions to music or voiceover.
---

# Audio Sync Pipeline (`librosa` + `WhisperX`)

Use o script unificado `scripts/audio-analyze.py` sempre dentro do ambiente Python 3.12 isolado gerenciado por `uv` (nunca o Python global do sistema).

## 1. Análise Musical (`librosa`) — BPM, Beats e Energia
Extrai BPM estimado, timestamps de cada batida (`beats_s`), *onsets* (ataques percussivos) e curva de energia por frame para sincronizar cortes e impactos de câmera/escala:
```bash
uv run python scripts/audio-analyze.py beats productions/<slug>/audio/music.mp3 --fps 30 --out productions/<slug>/audio/beats.json
```
Saída (`beats.json`): `duration_s`, `bpm`, `beats_s`, `beat_frames`, `onsets_s`, `energy_per_frame` (normalizado `0..1`).

## 2. Transcrição & Timestamps por Palavra (`WhisperX`)
Gera legendas `.srt` e `.json` com timestamp exato **por palavra** (ideal para legendas cinéticas estilo Reels/Shorts/Remotion Captions):
```bash
uv run python scripts/audio-analyze.py transcribe productions/<slug>/audio/voice.wav --lang pt --model small --out-dir productions/<slug>/audio/
```
Opções úteis:
- `--device auto|cuda|cpu` (default `auto` — testa CUDA real antes de usar GPU e cai para CPU se incompatível).
- `--compute-type auto|float16|int8` (default `auto`).
- `--align` / `--no-align` (alinhamento fonético palavra a palavra habilitado por padrão).

## 3. Como Integrar às Cenas
- **Remotion:** importe `beats.json` e `transcript.json`; use `beat_frames` para disparar cortes de cena, pulsos de escala e transições; use `words[]` para destacar a palavra falada em tempo real.
- **FFmpeg:** queime o `.srt` gerado ou estilize em ASS via `ffmpeg-skill`.
- **Manim / GSAP:** leia `beats_s` para definir `run_time` e delays de cada animação.
