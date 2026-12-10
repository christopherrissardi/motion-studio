---
description: Executa QA técnico (ffprobe) e inspeção visual frame-a-frame (contact-sheet) de um vídeo renderizado.
mode: all
---

# qa-video

Audite o vídeo indicado pelo usuário seguindo o protocolo do `visual-critic`:

1. Rode `node scripts/render-qa.mjs <caminho-do-video.mp4>`.
2. Leia o `qa-report.json` gerado (resolução, fps, duração, codec, `yuv420p`, áudio).
3. Leia e inspecione visualmente a imagem `qa-frames.jpg` gerada.
4. Emita veredito **`APROVADO`** ou **`REPROVADO`** com apontamentos objetivos por cena/timestamp.
