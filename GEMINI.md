# Motion Studio Enterprise — Antigravity-First Workspace Harness

> **OVERRIDE DE DOMÍNIO (Prioridade #1 — Antigravity Primary Runtime):**
> Dentro de `motion-studio`, o **Google Antigravity** é o runtime principal (1ª classe) da **Motion Studio Enterprise v2.0** ([`STUDIO_CORE.md`](./STUDIO_CORE.md)), operando uma produtora audiovisual autônoma de **6 diretorias e 14 agentes seniores** ([`studio/org/company.json`](./studio/org/company.json)). O **OpenCode** opera como 2ª opção totalmente sincronizada via `npm run sync:opencode`.
> Mantenha apenas os guardrails de segurança do `core-ultra` (nada destrutivo sem confirmação, zero segredos, verificação real de artefatos). **Não** aplique convenções de engenharia web/backend do `core-ultra` aqui — use exclusivamente o pipeline audiovisual corporativo e a estrutura `.agents/`.

## Arquitetura Nativa Antigravity-First (`.agents/`)
1. **14 Agentes Seniores Canônicos (SSOT):** `.agents/agents/*.md` (`director`, `producer-ops`, `trend-researcher`, `growth-strategist`, `screenwriter`, `art-director`, `cinematographer`, `prototyper`, `motion-artist`, `vfx-artist`, `sound-designer`, `video-editor`, `compliance-auditor`, `visual-critic`).
2. **28 Skills Curadas:** `.agents/skills/*/SKILL.md` (carregamento progressivo de 1–3 skills exatas por etapa).
3. **Workflows Dinâmicos Nativos (`run_workflow`):**
   - **Produção completa (8 estágios + loops automáticos de Veto Hard):** `.agents/workflows/produce-video/produce_video.py`
   - **Radar de tendências + 3 pautas virais em paralelo:** `.agents/workflows/trend-pitch/trend_pitch.py`
4. **Plugin Local, Compliance Hook & MCPs:** `.agents/plugins/motion-studio/` (`plugin.json`, `rules/AGENTS.md`, `hooks.json` com `PreToolUse` bloqueando contaminação de harness e `edge-tts` comercial, `mcp_config.json` expondo `ffmpeg-skill` [41 tools] + `effectcraft` [27 tools]).

## Orquestração Multi-Agente no Antigravity
- **Modo Workflow Dinâmico (Recomendado para produções completas):** execute `run_workflow(ScriptPath="<abs>/produce_video.py", Args={"slug": "...", "topic": "...", "mode": "commercial"})`.
- **Modo Subagentes Especializados:** use `define_subagent` / `invoke_subagent` carregando os perfis de `.agents/agents/*.md` e sincronize delegações, handoffs, vetos e aprovações em `productions/<slug>/comms/studio-bus.jsonl` via `node scripts/studio-bus.mjs`.
- **Ferramentas CLI Locais Gratuitas:** `studio-bus.mjs`, `trend-radar.mjs`, `originality-audit.mjs`, `tts-kokoro.py` (Kokoro-82M Apache 2.0 PT-BR/EN/ES), `sfx-synth.py` (9 SFX CC0), `openverse-search.mjs`, `audio-analyze.py` (`librosa` + `WhisperX`), `render-qa.mjs` v2 (`-14 LUFS` + `black/freeze/silence` + 4×4 `qa-frames.jpg`).
- **Diagnóstico, Sync, Benchmark & Testes:** `npm run doctor`, `npm run sync:opencode`, `npm run benchmark`, `npm run test:studio`.
