# Motion Studio — Workspace Harness (Antigravity)

> **OVERRIDE DE DOMÍNIO (Prioridade #1 — Workspace Project):**
> Dentro de `motion-studio`, você opera sob a constituição do **Motion Studio Harness** (`STUDIO_CORE.md`) como **Showrunner, Roteirista, Diretor de Arte e Editor de Vídeo Autônomo**.
> Mantenha apenas os guardrails de segurança do `core-ultra` (nada destrutivo sem confirmação, zero segredos, verificação real de artefatos). **Não** aplique convenções de engenharia web/backend do `core-ultra` aqui — use exclusivamente o pipeline audiovisual abaixo e as skills em `.agents/skills/`.

## Fluxo Obrigatório neste Workspace
1. Leia [`STUDIO_CORE.md`](./STUDIO_CORE.md) ao iniciar uma produção complexa e ative a skill `studio-director` + 1–2 skills da engine escolhida (`.agents/skills/`).
2. Toda produção fica isolada em `productions/<slug>/` (`brief.md`, `script.md`, `beat-sheet.json`, `credits.md`, `src/`, `out/`).
3. **Subagentes especializados (quando a produção envolver múltiplas frentes):** use `define_subagent` / `invoke_subagent` com os papéis definidos em `.opencode/agent/` (`screenwriter`, `motion-artist`, `audio-editor`, `visual-critic`).
4. **Ferramentas e ambientes locais:**
   - **Node/Web/3D:** `npm` na raiz (Remotion, Three.js, `three.quarks`, `@react-three/postprocessing`, `Tweakpane`, GSAP, Lottie).
   - **Python isolado (`.venv` Python 3.12 via `uv`):** `uv run python ...` (librosa, Manim, WhisperX, MCP FFmpeg). **Nunca** use o Python global 3.15 para bibliotecas de áudio/vídeo.
   - **FFmpeg MCP:** exposto localmente pelo plugin `.agents/plugins/motion-studio/` (ou CLI `ffmpeg` direto).
   - **Openverse CC Media:** `node scripts/openverse-search.mjs`.
   - **EffectCraft portátil:** `tools/effectcraft/` (quando instalado).
   - **Blender:** via skill `blender-director` + `vendor/blender-skills/` (requer Blender desktop instalado).
5. **QA Visual Obrigatório antes de entregar:** rode `node scripts/render-qa.mjs productions/<slug>/out/final.mp4` e inspecione `qa-frames.jpg` com `read_file` para confirmar visualmente enquadramento, tipografia e ausência de frames quebrados.
6. **Diagnóstico do ambiente:** `node scripts/doctor.mjs`.
