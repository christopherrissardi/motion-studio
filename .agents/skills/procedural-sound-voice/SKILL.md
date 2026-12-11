---
name: procedural-sound-voice
description: Commercial-safe local voice synthesis (Kokoro-82M Apache 2.0 for PT-BR/EN/ES), procedural cinema SFX generator (scripts/sfx-synth.py), Openverse CC audio curation, librosa beat extraction, WhisperX alignment and -14 LUFS mastering.
---

# Procedural Sound & Voice — Voz Comercial, SFX Procedural & Masterização

Use esta skill para criar **design de som cinematográfico 100% seguro para monetização** sem gastar com assinaturas pagas.

## 1. Narração Comercialmente Segura (Kokoro-82M — Apache 2.0)
Para qualquer produção com `monetization_mode: "commercial"`, use **Kokoro-82M local** (licença Apache 2.0 — 100% liberado comercialmente):
```bash
uv run python scripts/tts-kokoro.py --text "Seu texto aqui." --voice pf_dora --lang pt-br --speed 1.05 --out productions/<slug>/audio/voice.wav
```
- **Vozes PT-BR nativas:** `pf_dora` (feminina), `pm_alex` (masculina), `pm_santa` (masculina grave).
- **Vozes EN-US nativas:** `af_heart`, `af_bella`, `am_michael`, `am_adam`, `bf_emma`.
- **Blend de vozes:** suporta mistura ponderada (ex.: `pf_dora:0.7,pm_alex:0.3`) para timbres únicos.
- **REGRA CRÍTICA DE COMPLIANCE:** nunca use `edge-tts` em produções comerciais/monetizáveis (viola ToS comercial da Microsoft). O `compliance-auditor` vetará automaticamente!

## 2. Síntese Procedural de SFX Cinematográficos (CC0 Próprios)
Gere efeitos sonoros sob medida com `scripts/sfx-synth.py` (Python `numpy`/`scipy`/`soundfile` — 100% autoral, zero risco de copyright):
```bash
uv run python scripts/sfx-synth.py --preset whoosh --duration 0.55 --out productions/<slug>/audio/sfx/whoosh.wav
uv run python scripts/sfx-synth.py --preset sub_drop --duration 1.2 --out productions/<slug>/audio/sfx/sub_drop.wav
uv run python scripts/sfx-synth.py --preset riser --duration 1.8 --out productions/<slug>/audio/sfx/riser.wav
uv run python scripts/sfx-synth.py --preset impact --duration 0.9 --out productions/<slug>/audio/sfx/impact.wav
uv run python scripts/sfx-synth.py --preset ui_pop --duration 0.18 --out productions/<slug>/audio/sfx/pop.wav
uv run python scripts/sfx-synth.py --preset glitch --duration 0.35 --out productions/<slug>/audio/sfx/glitch.wav
uv run python scripts/sfx-synth.py --preset shimmer_pad --duration 6.0 --freq 220 --out productions/<slug>/audio/sfx/pad.wav
```
**Regra de Sound Layering:** toda transição importante leva `riser` (antes) + `whoosh`/`impact` (no corte) + `sub_drop` (no clímax).

## 3. Trilha CC, Sync & Mixagem Broadcast
1. **Trilha CC0/CC-BY:** `node scripts/openverse-search.mjs --type audio --q "<mood>" --license cc0,by --download 1 --out-dir productions/<slug>/audio --credits productions/<slug>/credits.md`
2. **Beats + Legendas:** `uv run python scripts/audio-analyze.py beats ...` e `transcribe ...`
3. **Mixagem & Loudness (FFmpeg):**
   - Voz principal: EQ limpa (highpass `80Hz`, compressor suave `3:1`), alvo `-15` a `-14 LUFS`.
   - Trilha musical: *sidechain/ducking* para `-24` a `-28 LUFS` sob voz; sobe suavemente nas pausas.
   - Master final: `loudnorm=I=-14:TP=-1.0:LRA=11` (AAC 48 kHz, 192 kbps).
