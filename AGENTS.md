# Motion Studio — Regras de Agentes (`AGENTS.md`)

Este workspace é um **estúdio autônomo de criação de conteúdo e vídeos animados com IA**, completamente isolado do harness de engenharia de software `core-ultra`.

## Constituição & Agente Padrão
- **Constituição completa:** [`STUDIO_CORE.md`](./STUDIO_CORE.md).
- **Agente primário (OpenCode):** `director` (`.opencode/agent/director.md`).
- **Subagentes especialistas (`.opencode/agent/`):** `screenwriter`, `motion-artist`, `audio-editor`, `visual-critic`.
- **Skills locais (fonte única para OpenCode e Antigravity):** `.agents/skills/`.

## Regras Inegociáveis do Estúdio
1. **Narrativa antes de código:** nunca renderize sem antes definir `brief.md` + `script.md` (arco narrativo, duração, cenas, texto em tela, câmera, áudio).
2. **Seleção cirúrgica de engine:** escolha a ferramenta certa para a estética pedida (`remotion-best-practices` / `cinetic`, `motionmaxxing`, `huashu-art-motion`, `anidoodle`, `mg-styles-15`, `manim`, `effectcraft`, `threejs-vfx-studio`, `blender-director`, `reanimate`).
3. **Python sempre via `uv`:** execute scripts de `librosa`, `manim` e `whisperx` usando `uv run python ...` (ambiente `.venv` Python 3.12 isolado).
4. **Créditos de mídia:** toda imagem ou áudio baixado via `scripts/openverse-search.mjs` deve ter autoria e licença registradas em `productions/<slug>/credits.md`.
5. **QA real obrigatório:** valide todo vídeo com `node scripts/render-qa.mjs <arquivo.mp4>` (`ffprobe` + inspeção visual de `qa-frames.jpg`) antes de encerrar.
6. **Zero contaminação:** não edite `core-ultra/`, `~/.gemini/config/` ou `~/.config/opencode/` a partir deste estúdio.
