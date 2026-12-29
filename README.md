# 🎬 Motion Studio

> **Estúdio agêntico autônomo para criação de conteúdo, storytelling e vídeos animados com IA.**  
> Workspace autocontido com harness audiovisual próprio, time multi-agente (Diretor, Roteirista, Animador, Sound Designer/Editor e Crítico Visual), 20 skills curadas de motion design/vídeo/3D/áudio e servidores MCP locais — totalmente isolado de harnesses globais de engenharia de software.

---

## 🎯 O que é este repositório?

O **Motion Studio** transforma um agente de IA (no **Google Antigravity** ou **OpenCode**) em um **showrunner, roteirista, diretor de arte e editor de vídeo autônomo**. A partir de uma ideia, história, enredo ou briefing, o estúdio:

1. **Interpreta contexto e escreve o roteiro** (`brief.md`, `script.md`, `beat-sheet.json`) com arco narrativo real (gancho 0–3s, desenvolvimento, clímax e fechamento — zero slideshow).
2. **Escolhe automaticamente a melhor engine de animação** para a estética pedida (Remotion, GSAP/HTML, Three.js VFX, Manim, EffectCraft, Blender ou estilos ilustrados).
3. **Busca mídia livre de licença e sincroniza o áudio** (trilhas/SFX/imagens CC via **Openverse API**, BPM/batidas via **librosa** e legendas/timestamps por palavra via **WhisperX**).
4. **Produz, renderiza e masteriza** com **FFmpeg** (mixagem, loudness `-14 LUFS`, legendas, reframe `16:9 ↔ 9:16`).
5. **Executa QA visual obrigatório frame-a-frame** (`ffprobe` + contact-sheet 3×3 em `qa-frames.jpg`) antes de entregar o `.mp4` final.

---

## 🧠 Arquitetura do Harness & Isolamento

Todo o harness vive **exclusivamente dentro deste repositório** (sem modificar configurações globais em `~/.gemini/config/` ou `~/.config/opencode/`):

| Camada | Arquivos | Papel |
|---|---|---|
| **Constituição Audiovisual** | [`STUDIO_CORE.md`](./STUDIO_CORE.md) | Regras de direção, pipeline em 7 fases, anti-slideshow, safe margins e QA visual obrigatório. |
| **Antigravity (Workspace Priority #1)** | [`GEMINI.md`](./GEMINI.md) + [`.agents/plugins/motion-studio/`](./.agents/plugins/motion-studio/) | Sobrescreve o domínio apenas neste workspace e ativa localmente os MCPs `ffmpeg-skill` e `effectcraft`. |
| **OpenCode (Agentes & Comandos)** | [`opencode.jsonc`](./opencode.jsonc) + [`AGENTS.md`](./AGENTS.md) + [`.opencode/agent/`](./.opencode/agent/) | Define `default_agent: "director"`, os subagentes `screenwriter`, `motion-artist`, `audio-editor`, `visual-critic` e os comandos `/create-video` e `/qa-video`. |
| **Catálogo de Skills (20)** | [`.agents/skills/`](./.agents/skills/) | Fonte única compartilhada por Antigravity e OpenCode via descoberta progressiva. |

---

## 🧰 Stack & Catálogo de Ferramentas

### 1. Skills de Direção, Motion Design & Vídeo (`.agents/skills/`)
- **Orquestração & Direção:** `studio-director`, `motion-design` (LottieFiles — princípios universais de movimento), `reanimate` (engenharia reversa frame-a-frame)
- **Vídeo Programático & Editorial:** `remotion-best-practices`, `remotion-create`, `remotion-captions`, `remotion-multimedia`, `remotion-render`, `cinetic`, `motionmaxxing`
- **Arte & Estilos Ilustrados:** `huashu-art-motion` (35 estilos), `anidoodle`, `mg-styles-15` (catálogo de 15 estilos em `vendor/mg-styles-15/`)
- **Matemática, Compositing & 3D:** `manim-skill`, `effectcraft`, `threejs-vfx-studio`, `blender-director` (roteador para 94 sub-skills sob demanda)
- **Áudio, Mídia & Pós-Produção:** `audio-sync-pipeline`, `openverse-media`, `ffmpeg-skill`

### 2. Engines & Bibliotecas
- **Node / Web / 3D VFX (`package.json`):** Remotion 4 (`@remotion/cli`, `@remotion/three`, `@remotion/captions`), React 19, Three.js, `three.quarks` (partículas/VFX), `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `Tweakpane`, GSAP, `lottie-web`.
- **Python 3.12 Isolado via `uv` (`pyproject.toml`):** `librosa` (BPM, beats, energia RMS), `manim` (animações matemáticas/técnicas) e `whisperx` (transcrição e alinhamento por palavra).
- **MCPs Locais ([`docs/MCPS.md`](./docs/MCPS.md)):**
  - `ffmpeg-skill` (41 ferramentas FFmpeg via stdio JSON-RPC, com `ffprobe` resolvido automaticamente)
  - `effectcraft` (motor open-source de compositing em Rust estilo After Effects — 27 tools MCP)
  - `blender-mcp` (pré-configurado; opcional, requer Blender desktop)

---

## 🚀 Setup Rápido (Nova Máquina)

**Pré-requisitos:** Node.js ≥ 22, [`uv`](https://docs.astral.sh/uv/), `git` e `ffmpeg` no `PATH` (o `ffprobe` já vem incluso no compositor do Remotion).

```bash
# 1. Clonar o repositório
git clone https://github.com/christopherrissardi/motion-studio.git
cd motion-studio

# 2. Instalar stack Node (Remotion, Three.js, three.quarks, react-postprocessing, Tweakpane, GSAP)
npm install

# 3. Criar ambiente Python 3.12 isolado (librosa, Manim, WhisperX)
uv sync --python 3.12

# 4. Clonar repositórios auxiliares pesados (ignorados no git)
git clone --depth 1 https://github.com/kajisho5/ffmpeg-skill.git vendor/ffmpeg-skill
git clone --depth 1 https://github.com/arjun988/blender-skills.git vendor/blender-skills
git clone --depth 1 https://github.com/Vincentwei1021/mg-styles-15.git vendor/mg-styles-15

# 5. (Opcional) Baixar EffectCraft portátil (Windows x64) em tools/effectcraft/
# https://github.com/storytold/effectcraft/releases

# 6. Validar saúde completa do estúdio (harness, skills, Node, Python, FFmpeg e MCPs)
npm run doctor
```

---

## 🎥 Como Criar Vídeos

Abra o **Antigravity** ou o **OpenCode** dentro da pasta raiz deste repositório e descreva o que deseja produzir:

> *"Crie um vídeo animado de 40 segundos em 9:16 explicando como funcionam buracos negros, com narrativa envolvente, estética cinematográfica escura, trilha ambiente do Openverse e legendas sincronizadas."*

Cada vídeo gerado é salvo de forma organizada em `productions/<slug>/`:

```text
productions/<slug>/
├── brief.md          # Formato, duração, público, paleta e direção visual
├── script.md         # Enredo, falas/narração e descrição de cenas
├── beat-sheet.json   # Cronograma estruturado cena a cena
├── credits.md        # Atribuições CC de mídia (Openverse)
├── src/              # Código-fonte da cena (Remotion / GSAP / Three.js / Manim / EffectCraft)
├── audio/            # Trilhas, narrações, beats.json (librosa) e .srt (WhisperX)
└── out/              # draft.mp4, final.mp4, qa-frames.jpg e qa-report.json
```

### Comandos Utilitários
```bash
npm run doctor                                                    # Diagnóstico completo do estúdio
npm run typecheck                                                 # Verificação TypeScript dos starters
npm run openverse -- --type audio --q "ambient synth" --limit 5   # Busca de áudio/imagens CC no Openverse
uv run python scripts/audio-analyze.py beats <audio> --fps 30     # Extrai BPM, beats e energia (librosa)
uv run python scripts/audio-analyze.py transcribe <voz> --lang pt # Transcrição e .srt por palavra (WhisperX)
npm run qa -- productions/<slug>/out/final.mp4                    # ffprobe + contact-sheet 3x3 (qa-frames.jpg)
npm run studio:remotion                                           # Preview interativo do starter Remotion
npm run studio:three                                              # Preview interativo Three.js VFX + Tweakpane
```

---

## 📂 Estrutura do Repositório

```text
motion-studio/
├── STUDIO_CORE.md          # Constituição do harness audiovisual
├── GEMINI.md               # Override de workspace para Antigravity
├── AGENTS.md               # Regras de agente para OpenCode e agentes compatíveis
├── opencode.jsonc          # Config isolada OpenCode (default_agent: director + MCPs)
├── package.json            # Dependências Node / Remotion / Three.js VFX / GSAP / Tweakpane
├── pyproject.toml          # Ambiente Python 3.12 (uv: librosa, Manim, WhisperX)
├── .agents/
│   ├── skills/             # 20 skills curadas (compartilhadas Antigravity + OpenCode)
│   └── plugins/            # Plugin local Antigravity (MCPs restritos a este workspace)
├── .opencode/
│   ├── agent/              # director, screenwriter, motion-artist, audio-editor, visual-critic
│   └── command/            # /create-video, /qa-video
├── docs/                   # Documentação de MCPs e notas de hardware
├── scripts/                # doctor, openverse-search, audio-analyze, render-qa, ffmpeg-mcp-launcher
├── studio/                 # Starters prontos (Remotion, Three.js VFX + Tweakpane, Manim)
└── productions/            # Saída isolada de cada vídeo produzido
```
