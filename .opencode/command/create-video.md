---
description: Inicia uma produção corporativa completa no Motion Studio Enterprise (8 estágios, 14 agentes seniores, radar de tendências, zero plágio, VFX, voz Kokoro Apache 2.0, master -14 LUFS e QA v2).
mode: all
---

# create-video

Execute o pipeline corporativo completo da **Motion Studio Enterprise v2.0** (`STUDIO_CORE.md` + `studio-enterprise-ops` + `studio-director`):

1. **Init Bus:** `node scripts/studio-bus.mjs init <slug> --title "<título>" --mode commercial`
2. **Estágio 1 (Inteligência & Retenção):** acione `trend-researcher` (`scripts/trend-radar.mjs` → `research-dossier.json`) e `growth-strategist` (`retention-plan.json`), consolidando `brief.md`.
3. **Estágio 2 (Criação):** delegue `screenwriter` (`script.md` + `beat-sheet.json`), `art-director` (`design-system.json`) e `cinematographer` (`camera-plan.json`).
4. **Estágio 3 (Gate de Zero Plágio — Veto Hard):** acione `compliance-auditor` (`node scripts/originality-audit.mjs productions/<slug> --mode commercial`). Corrija qualquer VETO antes de seguir.
5. **Estágio 4 (Previz & Áudio Comercial):** delegue `prototyper` (`previz-report.json`) e `sound-designer` (`tts-kokoro.py` Apache 2.0, `sfx-synth.py` CC0, `openverse-search.mjs`, `audio-analyze.py` → `beats.json` + `transcript.json`).
6. **Estágio 5 (Animação & VFX):** delegue `motion-artist` + `vfx-artist` (`vfx-spec.json`, `src/`, `out/draft.mp4`).
7. **Estágio 6 (Edição & Master Multi-Plataforma):** delegue `video-editor` (ducking, `-14 LUFS`, `out/final.mp4` + `out/social/vertical-9x16.mp4` + `out/social/thumbnail.png`).
8. **Estágio 7 (QA v2 — Veto Hard):** acione `visual-critic` (`node scripts/render-qa.mjs productions/<slug>/out/final.mp4` + inspeção visual de `qa-frames.jpg` + rubrica ≥ 80/100).
9. **Estágio 8 (Release & Monetização):** `growth-strategist` entrega `distribution-pack.json` e `producer-ops` valida `node scripts/studio-bus.mjs validate <slug>`.
