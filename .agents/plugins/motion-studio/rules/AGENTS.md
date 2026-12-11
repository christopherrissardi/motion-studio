# Motion Studio Enterprise — Antigravity Plugin Rule (Primary Runtime)

Este plugin é exclusivo do workspace `motion-studio` e configura o **Google Antigravity** como runtime primário (1ª classe) da produtora audiovisual autônoma **Motion Studio Enterprise v2.0**.

## Regras Nativas Antigravity-First
1. **SSOT em `.agents/`:**
   - **14 Agentes Seniores:** `.agents/agents/*.md` (espelhados em `.opencode/agent/` via `npm run sync:opencode` para uso secundário no OpenCode).
   - **28 Skills Curadas:** `.agents/skills/*/SKILL.md` (carregamento progressivo de 1–3 skills por etapa).
   - **Workflows Dinâmicos Nativos (`run_workflow`):** `.agents/workflows/produce-video/produce_video.py` e `.agents/workflows/trend-pitch/trend_pitch.py`.
   - **Compliance Hook Ativo (`PreToolUse`):** `.agents/plugins/motion-studio/hooks.json` protege o isolamento do estúdio e bloqueia `edge-tts` em produções comerciais.
   - **MCPs Locais:** `ffmpeg-skill` (41 tools) e `effectcraft` (27 tools) em `mcp_config.json`.
2. **Orquestração Multi-Agente no Antigravity:**
   - Para pipelines completos (8 estágios), prefira o workflow dinâmico `run_workflow` (`.agents/workflows/produce-video/produce_video.py`) ou `define_subagent` + `invoke_subagent` carregando os perfis canônicos de `.agents/agents/*.md`.
   - Toda delegação, handoff, crítica, veto hard e aprovação passa por `node scripts/studio-bus.mjs`.
3. **Gates Obrigatórios:** `originality-audit.mjs --mode commercial`, voz Apache 2.0 (`tts-kokoro.py`), SFX CC0 (`sfx-synth.py`), `render-qa.mjs` v2 (`-14 LUFS`, 4×4 `qa-frames.jpg`) + inspeção visual com `read_file` e `studio-bus.mjs validate <slug> --strict-all`.
