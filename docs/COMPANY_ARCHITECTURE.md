# Arquitetura Empresarial — Motion Studio Enterprise (v2.0)

Este documento define a estrutura corporativa, hierarquia, protocolo de comunicação inter-agentes e fluxo de decisão da produtora autônoma **Motion Studio Enterprise**.

> Fonte declarativa única (SSOT): [`studio/org/company.json`](../studio/org/company.json) · Contratos: [`studio/schemas/contracts.json`](../studio/schemas/contracts.json)

---

## 1. Organograma & Cadeia de Comando

```mermaid
flowchart TD
  CEO["director\n(CEO & Showrunner)\n[Veto]"]
  OPS["producer-ops\n(Executive Producer & Ops)"]

  CEO --> OPS
  CEO --> GROWTH["growth-strategist\n(Head Retention & Monetization)\n[Veto]"]
  CEO --> WRITER["screenwriter\n(Head Writer & Copywriter)"]
  CEO --> ART["art-director\n(Head Art Direction & Design)\n[Veto]"]
  CEO --> MOTION["motion-artist\n(Head Motion & Kinetic Type)"]
  CEO --> EDITOR["video-editor\n(Head Editing & Mastering)"]
  CEO --> COMP["compliance-auditor\n(Zero-Plagiarism & Licensing)\n[VETO HARD]"]
  CEO --> CRITIC["visual-critic\n(Chief QA & Retention Critic)\n[VETO HARD]"]

  GROWTH --> TREND["trend-researcher\n(Trends & Fact Intelligence)"]
  ART --> DOP["cinematographer\n(Director of Photography)"]
  MOTION --> PREVIZ["prototyper\n(Previz & Animatics)"]
  MOTION --> VFX["vfx-artist\n(VFX, Shaders & 3D)"]
  EDITOR --> SOUND["sound-designer\n(Kokoro Voice, SFX & Sync)"]
```

---

## 2. Matriz Completa dos 14 Agentes Seniores

| Agente | Diretoria | Reporta a | Pode Delegar Para | Poder de Veto | Entregáveis Principais |
|---|---|---|---|---|---|
| `director` | Executive | — | Todos os 13 agentes | Sim | `brief.md`, Greenlight & Release |
| `producer-ops` | Executive | `director` | 12 especialistas | Não | `comms/studio-bus.jsonl`, `comms/state.json` |
| `trend-researcher` | Intelligence | `growth-strategist` | — | Não | `research-dossier.json` |
| `growth-strategist` | Intelligence | `director` | `trend-researcher`, `screenwriter` | Sim (Hook/Retenção) | `retention-plan.json`, `distribution-pack.json` |
| `screenwriter` | Creative | `director` | — | Não | `script.md`, `beat-sheet.json` |
| `art-director` | Creative | `director` | `cinematographer`, `prototyper` | Sim (Estética/Slop) | `design-system.json` |
| `cinematographer` | Creative | `art-director` | — | Não | `camera-plan.json` |
| `prototyper` | Production | `motion-artist` | — | Não | `previz-report.json`, `out/previz.mp4` |
| `motion-artist` | Production | `director` | `prototyper`, `vfx-artist` | Não | `src/`, `out/draft.mp4` |
| `vfx-artist` | Production | `motion-artist` | — | Não | `vfx-spec.json`, `src/vfx/` |
| `sound-designer` | Post | `video-editor` | — | Não | `audio-plan.json`, `audio/`, `credits.md` |
| `video-editor` | Post | `director` | `sound-designer` | Não | `out/final.mp4`, `out/social/vertical-9x16.mp4`, `thumbnail.png` |
| `compliance-auditor` | Quality | `director` | — | **VETO HARD** | `originality-report.json` |
| `visual-critic` | Quality | `director` | — | **VETO HARD** | `out/qa-report.json`, `out/qa-frames.jpg` |

---

## 3. Pipeline Corporativo em 8 Estágios (DAG)

```mermaid
flowchart LR
  S1["01_intelligence\nTrends + Retenção"] --> S2["02_creative_script\nRoteiro + Arte + Câmera"]
  S2 --> S3{"03_originality_gate\nZero Plágio & Licenças"}
  S3 -- VETO --> S2
  S3 -- PASS --> S4["04_previz_audio_prep\nPreviz + Kokoro + SFX + Sync"]
  S4 --> S5["05_production_vfx\nMotion + VFX/3D"]
  S5 --> S6["06_editing_mastering\nMix -14 LUFS + Multi-Formato"]
  S6 --> S7{"07_quality_veto_gate\nQA v2 + Inspeção 4x4"}
  S7 -- VETO --> S5
  S7 -- PASS --> S8["08_distribution_release\nSEO + Títulos A/B + Release"]
```

---

## 4. Protocolo de Comunicação Inter-Agentes (`studio-bus.mjs`)

Os agentes se comunicam por meio de um log append-only (`productions/<slug>/comms/studio-bus.jsonl`) gerenciado exclusivamente por `scripts/studio-bus.mjs`, que aplica **governança em tempo de execução**:

- **Tipos de mensagem:** `delegate`, `handoff`, `question`, `answer`, `critique`, `veto`, `revision`, `approve`, `escalate`.
- **Bloqueio de delegação indevida (`AUTHORITY_DENIED`):** um especialista não pode delegar tarefas fora do seu escopo `can_delegate_to` em `company.json`.
- **Bloqueio de veto indevido (`VETO_DENIED`):** apenas agentes com `veto_power: true` podem emitir `veto` (os demais usam `critique` ou `escalate`).
- **Verificação de artefato (`ARTIFACT_MISSING`):** se uma mensagem referencia `--artifact <caminho>`, o arquivo precisa existir fisicamente no disco.
- **Ciclo obrigatório de resolução de veto:** um `veto` abre uma pendência em `comms/state.json` (`open_vetos[]`) que **impede** `studio-bus.mjs validate` de passar até que o departamento responsável publique `revision` e o auditor emita `approve --resolves <MSG-ID>`.
