# Motion Studio Enterprise — Regras de Agentes (`AGENTS.md`)

Este workspace opera como a **Motion Studio Enterprise (v2.0)** — produtora audiovisual autônoma multi-agente **Antigravity-First (1ª classe)** com suporte sincronizado ao **OpenCode (2ª opção)**, completamente isolada do harness global `core-ultra`.

## Hierarquia de Runtimes & SSOT
1. **Antigravity (Primário — `.agents/`):**
   - **14 Agentes Seniores Canônicos:** `.agents/agents/*.md`
   - **28 Skills Curadas:** `.agents/skills/*/SKILL.md`
   - **Workflows Dinâmicos (`run_workflow`):** `.agents/workflows/produce-video/` e `.agents/workflows/trend-pitch/`
   - **Plugin, Hook `PreToolUse` & MCPs:** `.agents/plugins/motion-studio/` (`plugin.json`, `hooks.json`, `mcp_config.json`, `rules/AGENTS.md`)
2. **OpenCode (Secundário — `.opencode/`):**
   - `opencode.jsonc` (`default_agent: "director"`), espelhos em `.opencode/agent/*.md` gerados a partir de `.agents/agents/*.md` via `npm run sync:opencode`, e comandos em `.opencode/command/`.
3. **Constituição & Organograma:** [`STUDIO_CORE.md`](./STUDIO_CORE.md), [`studio/org/company.json`](./studio/org/company.json) e [`studio/schemas/contracts.json`](./studio/schemas/contracts.json).

## Regras Inegociáveis da Produtora
1. **Comunicação estruturada via Studio Bus:** inicialize toda produção com `node scripts/studio-bus.mjs init <slug> --mode commercial` e registre delegações, handoffs, críticas, vetos e aprovações via `scripts/studio-bus.mjs post`.
2. **Pesquisa & Retenção antes de Roteiro:** colete tendências reais (`node scripts/trend-radar.mjs`) e projete `retention-plan.json` (hook 0–3s, open loops, pacing) antes de escrever `script.md` + `beat-sheet.json`.
3. **Gate de Zero Plágio & Monetização (Veto Hard):** rode `node scripts/originality-audit.mjs productions/<slug> --mode commercial`. Em modo comercial, use **Kokoro-82M (Apache 2.0)** (`scripts/tts-kokoro.py`), **SFX procedurais CC0** (`scripts/sfx-synth.py`) e trilhas **Openverse CC0/CC-BY** (`credits.md`) — `edge-tts` e licenças `NC`/`ND` são bloqueados pelo hook `PreToolUse` e vetados pelo auditor.
4. **Python sempre via `uv`:** execute `librosa`, `manim`, `whisperx`, `kokoro-onnx` e `sfx-synth.py` com `uv run python ...` (`.venv` Python 3.12 isolado).
5. **QA Técnico + Visual v2 obrigatório (Veto Hard):** valide todo vídeo com `node scripts/render-qa.mjs <arquivo.mp4> --require-audio` (ffprobe + loudness `-14 LUFS` + black/freeze/silence + contact-sheet 4×4 `qa-frames.jpg`) e inspecione visualmente com `read_file`.
6. **Zero contaminação:** não edite `core-ultra/`, `~/.gemini/config/` ou `~/.config/opencode/` a partir deste estúdio.
