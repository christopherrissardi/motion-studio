---
name: studio-director
description: Master autonomous showrunner and video production director for motion-studio. Use at the start of any request to create an animated video, story, promo, explainer, reel, short film, or motion graphics piece from an idea, context, or script.
---

# Studio Director — Pipeline Autônomo de Criação Audiovisual

Orquestre toda produção de vídeo de forma estruturada, narrativa e verificável dentro de `productions/<slug>/`.

## 1. Estrutura Obrigatória de Cada Produção
Crie `productions/<slug>/` com:
- `brief.md` — objetivo, público, formato (`16:9` 1920x1080, `9:16` 1080x1920 ou `1:1` 1080x1080), fps (`30`/`60`), duração alvo, tom emocional, paleta e tipografia.
- `script.md` — enredo completo, falas/narração, textos em tela, direção visual, movimentos de câmera e deixas sonoras.
- `beat-sheet.json` — lista estruturada de cenas (`id`, `start_s`, `end_s`, `narration`, `on_screen_text`, `visual_action`, `camera`, `audio_cue`, `transition`).
- `credits.md` — atribuições de licença CC de qualquer asset obtido via Openverse (quando aplicável).
- `src/` — código-fonte das cenas (Remotion, GSAP, Three.js, Manim, EffectCraft ou Blender).
- `audio/` — trilhas, narrações, `.srt` (WhisperX) e `beats.json` (librosa).
- `out/` — `draft.mp4`, `final.mp4`, `qa-frames.jpg` e `qa-report.json`.

## 2. Roteamento de Engine (Escolha 1–2 Skills)
- **Storytelling moderno / launch film / UI / explainer:** `remotion-best-practices` + `cinetic` + `motion-design`.
- **Promo rápido de alto impacto em GSAP/HTML:** `motionmaxxing` + `motion-design`.
- **Animação artística / ilustrada / poética / fabular:** `huashu-art-motion`, `anidoodle` ou `mg-styles-15`.
- **Educativo / ciência / matemática / algoritmos:** `manim-skill`.
- **Motion graphics compositing estilo After Effects (MP4/Lottie):** `effectcraft`.
- **Clonar / estudar referência frame a frame:** `reanimate`.
- **3D WebGL / partículas / shaders / efeitos visuais:** `threejs-vfx-studio`.
- **3D cinematográfico completo:** `blender-director` (usa `vendor/blender-skills/.claude/skills/`).

## 3. Regras de Direção Narrativa
1. **Gancho em 0–3s:** abra com movimento visual imediato e pergunta/tensão clara — nunca com tela vazia ou fade lento de logo.
2. **Zero slideshow:** toda cena precisa ter movimento contínuo de câmera ou elementos, profundidade (foreground/midground/background) e contraste de ritmo.
3. **Sincronização com áudio:** quando houver trilha ou narração, rode `audio-sync-pipeline` (`uv run python scripts/audio-analyze.py`) antes de animar para cravar cortes nos tempos de batida e legendas por palavra.
4. **Masterização com FFmpeg:** use `ffmpeg-skill` para mixar áudio, normalizar loudness (`-14 LUFS`), aplicar legendas e exportar versões derivadas (`16:9` / `9:16`).

## 4. Gate Final de QA Visual (Obrigatório)
Antes de apresentar o vídeo ao usuário:
```bash
node scripts/render-qa.mjs productions/<slug>/out/final.mp4
```
Inspecione visualmente `productions/<slug>/out/qa-frames.jpg` (leia a imagem) e confirme:
- Duração, resolução, FPS e áudio válidos no `qa-report.json`.
- Nenhum texto cortado, ilegível ou invadindo *safe margins*.
- Nenhum frame preto, congelado ou artefato de renderização.
