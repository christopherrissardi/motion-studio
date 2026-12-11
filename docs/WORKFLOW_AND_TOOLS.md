# Manual Operacional — Workflow, Ferramentas Gratuitas & Monetização

Guia prático para operar a **Motion Studio Enterprise v2.0** no **Antigravity** ou **OpenCode**, executar cada ferramenta local e validar a saúde do estúdio.

---

## 1. Catálogo de Ferramentas CLI Locais (100% Gratuitas)

### A. Barramento Inter-Agentes (`scripts/studio-bus.mjs`)
```bash
node scripts/studio-bus.mjs org
node scripts/studio-bus.mjs init <slug> --title "<Título>" --mode commercial
node scripts/studio-bus.mjs post <slug> --from director --to trend-researcher --type delegate --stage 01_intelligence --summary "Mapear tendências"
node scripts/studio-bus.mjs status <slug>
node scripts/studio-bus.mjs validate <slug> --strict-all
```

### B. Radar de Tendências Sem API Keys (`scripts/trend-radar.mjs`)
Consulta em paralelo **Google News RSS**, **Hacker News Algolia**, **Reddit JSON** e **Wikipedia REST**:
```bash
node scripts/trend-radar.mjs --topic "agentes de IA" --lang pt-BR --subreddits technology,artificial --limit 6 --out productions/<slug>/research-dossier.json
```

### C. Auditor de Zero Plágio & Compliance Comercial (`scripts/originality-audit.mjs`)
```bash
node scripts/originality-audit.mjs productions/<slug> --mode commercial
```
- **Reprova (`VETO`, exit 1)** se detectar:
  - Sobreposição de 5-grams contra fontes > `12%` ou qualquer frase copiada literalmente (`VERBATIM_SENTENCE_COPY`)
  - Sobreposição de 5-grams contra outras produções em `productions/*` > `18%` (`REPETITIVE_INTERNAL_CONTENT`)
  - Uso de `edge-tts` em `audio-plan.json`, `credits.md` ou código em `src/` durante modo `commercial`
  - Licenças `CC-BY-NC`, `CC-BY-ND` ou `All Rights Reserved` em `credits.md`
  - Ausência de `credits.md` em modo `commercial`

### D. Voz Neural Comercial Local — Kokoro-82M Apache 2.0 (`scripts/tts-kokoro.py`)
```bash
uv run python scripts/tts-kokoro.py --check
uv run python scripts/tts-kokoro.py --download-models
uv run python scripts/tts-kokoro.py --text "Narrativa original com voz comercial." --voice pf_dora --lang pt-br --speed 1.04 --out productions/<slug>/audio/voice.wav
```
- **Vozes PT-BR recomendadas:** `pf_dora`, `pm_alex`, `pm_santa` (aceita blend ex.: `pf_dora:0.75,pm_alex:0.25`).
- **Vozes EN-US recomendadas:** `af_heart`, `af_bella`, `am_michael`, `am_adam`.
- Pesos ficam em `tools/kokoro/` (ignorado no `.gitignore`).

### E. Sintetizador Procedural de SFX Cinematográficos CC0 (`scripts/sfx-synth.py`)
```bash
uv run python scripts/sfx-synth.py --preset whoosh --duration 0.55 --out productions/<slug>/audio/sfx/whoosh.wav
uv run python scripts/sfx-synth.py --pack --out-dir productions/<slug>/audio/sfx
```
Presets: `whoosh`, `riser`, `sub_drop`, `impact`, `ui_pop`, `glitch`, `sparkle`, `heartbeat`, `shimmer_pad`.

### F. Mídia CC (Openverse) & Sincronização de Áudio (`librosa` + `WhisperX`)
```bash
node scripts/openverse-search.mjs --type audio --q "cinematic pulse" --license cc0,by --limit 5 --download 1 --out-dir productions/<slug>/audio --credits productions/<slug>/credits.md
uv run python scripts/audio-analyze.py beats productions/<slug>/audio/music.mp3 --fps 30 --out productions/<slug>/audio/beats.json
uv run python scripts/audio-analyze.py transcribe productions/<slug>/audio/voice.wav --lang pt --model small --out-dir productions/<slug>/audio
```

### G. QA Técnico, Loudness Broadcast & Inspeção Visual v2 (`scripts/render-qa.mjs`)
```bash
node scripts/render-qa.mjs productions/<slug>/out/final.mp4 --format 16:9 --require-audio
node scripts/render-qa.mjs productions/<slug>/out/social/vertical-9x16.mp4 --format 9:16 --require-audio
```
Gera `qa-report.json` e `qa-frames.jpg` (grade **4×4 = 16 keyframes** com guias de *safe zone* em ciano) verificando codec `h264`, `yuv420p`, Integrated LUFS (`-14 ± 2.5 LUFS`), True Peak (`<= -0.5 dBTP`), `blackdetect`, `freezedetect` e `silencedetect`.

---

## 2. Catálogo Completo das 28 Skills (`.agents/skills/`)

- **Corporativas & Estratégia (9):** `studio-director`, `studio-enterprise-ops`, `trend-intelligence`, `viral-retention-growth`, `art-direction-design`, `cinematography-camera`, `vfx-shader-craft`, `procedural-sound-voice`, `originality-monetization-guard`
- **Remotion & Vídeo Programático (7):** `remotion-best-practices`, `remotion-create`, `remotion-captions`, `remotion-multimedia`, `remotion-render`, `cinetic`, `motionmaxxing`
- **Motion, Arte & Referência (5):** `motion-design`, `huashu-art-motion`, `anidoodle`, `mg-styles-15`, `reanimate`
- **3D, VFX, Matemática & Compositing (4):** `threejs-vfx-studio`, `effectcraft`, `manim-skill`, `blender-director`
- **Áudio, Mídia & Pós-Produção (3):** `audio-sync-pipeline`, `openverse-media`, `ffmpeg-skill`

---

## 3. Como Executar a Bateria de Testes do Estúdio

```bash
npm run doctor        # Saúde de ambiente, 28 skills, 14 agentes, 18 pacotes Node, Python, Kokoro e MCPs
npm run test:studio   # Bateria completa: autoridade, vetos, zero plágio, tendências, SFX, Kokoro, contratos e QA v2
npm run typecheck     # TypeScript check dos starters
```
