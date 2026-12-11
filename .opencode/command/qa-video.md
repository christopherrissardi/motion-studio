---
description: Executa auditoria completa de qualidade (originalidade/zero plágio, QA técnico/LUFS/black-freeze-silence, inspeção visual 4x4 e validação de contratos no studio-bus).
mode: all
---

# qa-video

Atue como a diretoria de **Qualidade & Compliance** (`compliance-auditor` + `visual-critic`):

1. Execute `node scripts/originality-audit.mjs productions/<slug> --mode commercial` e audite `originality-report.json`.
2. Execute `node scripts/render-qa.mjs productions/<slug>/out/final.mp4 --require-audio` (e em `out/social/vertical-9x16.mp4` se existir).
3. Leia `qa-report.json` (codec, yuv420p, loudness `-14 LUFS`, true peak, black/freeze/silence detect) e inspecione visualmente `qa-frames.jpg` com `read_file`.
4. Valide contratos e vetos via `node scripts/studio-bus.mjs validate <slug>`.
5. Emita veredito objetivo (`PASS` / `VETO`) com pontuação 0–100 e lista cirúrgica de correções se reprovado.
