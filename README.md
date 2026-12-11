# 🎬 Motion Studio Enterprise (v2.0)

> **Produtora Audiovisual Autônoma Multi-Agente — Antigravity-First (1ª opção) + OpenCode sincronizado (2ª opção).**  
> Workspace autocontido com **6 Diretorias, 14 Agentes Seniores Especializados** em `.agents/agents/` (espelhados automaticamente em `.opencode/agent/`), **2 workflows nativos `run_workflow`**, hook de compliance `PreToolUse`, protocolo inter-agentes auditável (`studio-bus.mjs`), **28 skills curadas**, radar gratuito de tendências, auditoria automatizada de zero plágio & compliance comercial, voz neural comercial **Kokoro-82M (Apache 2.0)**, sintetizador procedural de SFX (CC0), stack Remotion 4 completo + Three.js VFX + Manim + EffectCraft e QA v2 de broadcast (`-14 LUFS` + contact-sheet 4×4).

---

## 🧭 Runtimes Suportados (1º Antigravity · 2º OpenCode)

| Prioridade | Runtime | Estrutura & Entrada |
|---|---|---|
| **1ª Opção (Primário)** | **Google Antigravity** | [`GEMINI.md`](./GEMINI.md) + `.agents/agents/*.md` (SSOT dos 14 agentes) + `.agents/workflows/` (`produce-video`, `trend-pitch` via `run_workflow`) + `.agents/plugins/motion-studio/` (`plugin.json`, `hooks.json` `PreToolUse`, `mcp_config.json`, `rules/AGENTS.md`) + `.agents/skills/` (28 skills) |
| **2ª Opção (Secundário)** | **OpenCode** | [`opencode.jsonc`](./opencode.jsonc) (`default_agent: "director"`) + `.opencode/agent/*.md` (espelho sincronizado via `npm run sync:opencode`) + `.opencode/command/` (`/create-video`, `/trend-brief`, `/qa-video`) |

---

## 🏢 Estrutura Empresarial (6 Diretorias · 14 Agentes Seniores)

Definida declarativamente em [`studio/org/company.json`](./studio/org/company.json) e validada por contratos em [`studio/schemas/contracts.json`](./studio/schemas/contracts.json):

| Diretoria | Especialistas Seniores | Responsabilidade |
|---|---|---|
| **Executive & Showrunning** | `director` (CEO & Showrunner — Primary), `producer-ops` | Tese criativa, greenlight, delegação hierárquica, governança do `studio-bus.jsonl` |
| **Intelligence, Trends & Growth** | `trend-researcher`, `growth-strategist` *(Veto)* | Radar gratuito de tendências (`trend-radar.mjs`), hooks 0–3s, Open Loops, pacing, SEO/monetização |
| **Creative & Visual Direction** | `screenwriter`, `art-director` *(Veto)*, `cinematographer` | Roteiro persuasivo autoral, identidade visual única anti-slop (`design-system.json`), câmera/luz (`camera-plan.json`) |
| **Production, Animation & VFX** | `prototyper`, `motion-artist`, `vfx-artist` | Previz rápido, animação 2D/cinética (Remotion/GSAP/Manim/Huashu), VFX/Shaders/3D (`three.quarks`, `motion-blur`, `noise`, EffectCraft, Blender) |
| **Audio & Post-Production** | `sound-designer`, `video-editor` | Voz comercial **Kokoro-82M (Apache 2.0)**, SFX procedurais CC0 (`sfx-synth.py`), Openverse CC, `librosa` + `WhisperX`, master `-14 LUFS`, 16:9 + 9:16 + capa |
| **Quality & Compliance** | `compliance-auditor` *(Veto Hard)*, `visual-critic` *(Veto Hard)* | Auditoria automatizada de zero plágio & licenças (`originality-audit.mjs`), QA v2 (`render-qa.mjs`: LUFS/True Peak, black/freeze/silence, 4×4 frames) |

---

## 📚 Documentação Completa
- [`docs/TRANSFORMATION_BEFORE_AFTER.md`](./docs/TRANSFORMATION_BEFORE_AFTER.md) — Comparativo detalhado **Antes (v1.0) vs. Depois (v2.0 Enterprise)**, pesquisa de mercado, referências open-source e melhorias implementadas.
- [`reports/BENCHMARK_V1_VS_V2.md`](./reports/BENCHMARK_V1_VS_V2.md) — **Benchmark quantitativo real** comparando o commit base `v1.0` (`4b1b9fa`) vs. `v2.0 Enterprise Antigravity-First` (capacidades, latências medidas, cobertura de QA, governança e compliance).
- [`docs/COMPANY_ARCHITECTURE.md`](./docs/COMPANY_ARCHITECTURE.md) — Organograma completo, matriz de autoridade/veto, DAG de 8 estágios e protocolo de comunicação inter-agentes.
- [`docs/WORKFLOW_AND_TOOLS.md`](./docs/WORKFLOW_AND_TOOLS.md) — Manual operacional das ferramentas gratuitas, schemas, monetização social e bateria de testes.
- [`docs/MCPS.md`](./docs/MCPS.md) — Configuração dos servidores MCP locais (`ffmpeg-skill`, `effectcraft`, `blender`) e notas de hardware.

---

## 🚀 Setup Rápido & Comandos Utilitários

```bash
# 1. Instalar dependências Node (Remotion 4 suite + Three.js VFX + GSAP + Lottie)
npm install

# 2. Sincronizar ambiente Python 3.12 isolado (librosa, Manim, WhisperX, Kokoro-82M, scipy)
uv sync --python 3.12

# 3. Baixar pesos Apache 2.0 do Kokoro-82M (salvos em tools/kokoro/, ignorado no git)
uv run python scripts/tts-kokoro.py --download-models

# 4. Validar saúde completa do estúdio e rodar a bateria de testes corporativa
npm run doctor
npm run test:studio
```

### Comandos do Dia a Dia
```bash
npm run bus -- org                                                               # Lista organograma e estágios
npm run bus -- init meu-video --title "Tema Viral" --mode commercial             # Inicializa produção no barramento
npm run trends -- --topic "IA 2026" --lang pt-BR --out productions/meu-video/research-dossier.json
npm run audit:originality -- productions/meu-video --mode commercial             # Gate de zero plágio e licenças
uv run python scripts/tts-kokoro.py --text "Olá!" --voice pf_dora --lang pt-br --out productions/meu-video/audio/voice.wav
uv run python scripts/sfx-synth.py --pack --out-dir productions/meu-video/audio/sfx
npm run openverse -- --type audio --q "cinematic ambient" --license cc0,by --limit 5
uv run python scripts/audio-analyze.py beats <audio> --fps 30 --out beats.json
uv run python scripts/audio-analyze.py transcribe <voz> --lang pt --out-dir audio/
npm run qa -- productions/meu-video/out/final.mp4 --require-audio                # QA v2 (LUFS + anomalias + 4x4 frames)
npm run typecheck                                                                # Typecheck dos starters TypeScript
```

---

## 📂 Estrutura de Produção (`productions/<slug>/`)

```text
productions/<slug>/
├── comms/
│   ├── studio-bus.jsonl       # Log imutável de delegações, handoffs, críticas, vetos e aprovações
│   └── state.json             # Painel de estado da produção e vetos abertos
├── brief.md                   # Direção executiva e greenlight
├── research-dossier.json      # Tendências reais datadas, fatos e angle gaps
├── retention-plan.json        # Hook 0-3s, Open Loops, pacing e Seamless Loop
├── script.md                  # Roteiro persuasivo autoral (zero plágio)
├── beat-sheet.json            # Cronograma cena-a-cena (câmera, VFX, áudio, retenção)
├── design-system.json         # Identidade visual única anti-slop + thumbnail concept
├── camera-plan.json           # Lentes virtuais, 3 camadas de profundidade e luz
├── vfx-spec.json              # Stack determinístico de VFX/shaders/motion-blur
├── previz-report.json         # Relatório de prototipagem e timing
├── audio-plan.json            # Estratégia de voz Apache 2.0, SFX CC0 e mixagem -14 LUFS
├── originality-report.json    # Laudo de zero plágio, anti-repetição e licenças comerciais
├── distribution-pack.json     # Títulos A/B, SEO, hashtags, cortes sociais e checklist AIGC
├── credits.md                 # Atribuições legais completas (Apache 2.0 / CC0 / CC-BY)
├── src/                       # Código de animação + src/vfx/
├── audio/                     # Vozes Kokoro, SFX procedurais, trilha CC, beats.json, .srt
└── out/                       # draft.mp4, final.mp4, social/vertical-9x16.mp4, social/thumbnail.png, qa-frames.jpg, qa-report.json
```
