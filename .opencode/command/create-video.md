---
description: Inicia uma produção completa de vídeo animado (briefing, roteiro, storyboard, assets/áudio, animação, pós-produção FFmpeg e QA visual frame-a-frame).
mode: all
---

# create-video

Execute o pipeline completo da skill `studio-director` e do `STUDIO_CORE.md` para o pedido do usuário:

1. Defina um `<slug>` limpo e crie `productions/<slug>/`.
2. Gere `brief.md`, `script.md` e `beat-sheet.json` com narrativa forte (gancho em 0–3s, ritmo, zero slideshow).
3. Escolha a engine mais adequada (`remotion-best-practices` + `cinetic`, `motionmaxxing`, `huashu-art-motion`, `anidoodle`, `mg-styles-15`, `manim-skill`, `threejs-vfx-studio`, `effectcraft` ou `blender-director`).
4. Se o vídeo usar trilha/narração/assets, busque mídia CC via `openverse-media` e sincronize com `audio-sync-pipeline` (`librosa` + `WhisperX`).
5. Implemente, renderize em `productions/<slug>/out/`, finalize com `ffmpeg-skill` e valide obrigatoriamente com `node scripts/render-qa.mjs` + inspeção visual de `qa-frames.jpg`.
