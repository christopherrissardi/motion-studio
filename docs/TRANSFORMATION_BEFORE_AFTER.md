# Transformação do Projeto — Antes (v1.0) vs. Depois (v2.0 Enterprise)

> Auditoria técnica e arquitetural da evolução do **Motion Studio** de um estúdio linear de 5 agentes para uma **produtora audiovisual empresarial autônoma** de 6 diretorias, 14 especialistas seniores, comunicação rastreável por barramento, auditoria de zero plágio e stack 100% gratuito pronto para monetização social.

---

## 1. Diagnóstico do Estado Anterior ("ANTES" — v1.0)

Na auditoria direta do código no disco (`STUDIO_CORE.md`, `.opencode/agent/`, `package.json`, `pyproject.toml`, `scripts/` e `productions/fernandopolis-sp/`), foram identificadas **8 lacunas estruturais** que impediam o projeto de operar como uma empresa audiovisual autônoma escalável e monetizável:

1. **Estrutura de Agentes Enxuta e Sobrecarregada (5 agentes):**
   - Existiam apenas `director`, `screenwriter`, `motion-artist`, `audio-editor` e `visual-critic`.
   - `motion-artist` acumulava sozinho Direção de Arte, Cinematografia, Prototipagem/Previz, Animação 2D, VFX/Shaders/3D e Render.
   - `audio-editor` acumulava Busca de Mídia, Voz, SFX, Sync e Edição/Masterização/Cortes Sociais.
2. **Ausência Total de Inteligência de Tendências & Growth:**
   - O estúdio era puramente reativo (esperava um tema pronto) — não pesquisava tendências em tempo real nem projetava arquitetura formal de retenção (Hook 0–3s, Pattern Interrupt, Open Loops, ritmo visual ≤ 2.5s, Seamless Loop, títulos A/B, SEO e monetização).
3. **Zero Protocolo Formal de Comunicação Inter-Agentes:**
   - Não havia barramento de mensagens, histórico auditável de delegações/handoffs, contratos JSON validados entre cargos nem mecanismo executável de **Veto Hard** com rastreio de revisões.
4. **Risco Real de Desmonetização & Licenciamento:**
   - Produções anteriores (ex.: `productions/fernandopolis-sp/src/build_audio.py`) utilizavam `edge-tts`, cuja utilização comercial em canais monetizados viola os Termos de Serviço da Microsoft.
   - Não existia auditoria automatizada de **zero plágio** contra fontes nem barreira contra **conteúdo repetitivo/template** (*Inauthentic Content*, política rígida de YouTube, TikTok e Instagram 2025–2026).
5. **Ausência de Síntese Procedural de SFX e Voz Comercial Local:**
   - Não havia engine TTS local Apache 2.0 nem sintetizador procedural de efeitos sonoros cinematográficos (whooshes, risers, sub-drops, impacts, glitches).
6. **Ecossistema Remotion Subutilizado:**
   - `package.json` continha apenas 4 pacotes Remotion (`remotion`, `@remotion/cli`, `@remotion/three`, `@remotion/captions`), sem `@remotion/transitions`, `@remotion/motion-blur`, `@remotion/noise`, `@remotion/shapes`, `@remotion/paths`, `@remotion/google-fonts` ou `@remotion/lottie`.
7. **QA Técnico Limitado (`render-qa.mjs` v1):**
   - Validava apenas metadados `ffprobe` e contact-sheet 3×3 (9 frames) — não media **Loudness real (Integrated LUFS / True Peak / LRA)**, não detectava **frames pretos (`blackdetect`)**, **travamentos (`freezedetect`)** nem **buracos de silêncio (`silencedetect`)**, e não desenhava guias visuais de *safe zone* (`9:16` / `16:9`).
8. **Zero Bateria de Testes de Comunicação Multi-Agente:**
   - `scripts/doctor.mjs` checava apenas saúde de ambiente, sem testar comunicação inter-agentes, regras de autoridade, vetos, contratos JSON ou pipeline end-to-end.

---

## 2. Matriz Comparativa — Antes (v1.0) vs. Depois (v2.0 Enterprise)

| Dimensão | Antes (`v1.0`) | Depois (`v2.0 Enterprise`) |
|---|---|---|
| **Organograma** | 5 agentes generalistas | **6 Diretorias · 14 Agentes Seniores** declarados em `studio/org/company.json` |
| **Comunicação Inter-Agentes** | Informal via prompt | **Barramento auditável** `scripts/studio-bus.mjs` (`comms/studio-bus.jsonl` + `state.json`) com regras de autoridade e **Veto Hard** |
| **Contratos entre Cargos** | Apenas `brief.md`, `script.md`, `beat-sheet.json` | **11 contratos JSON validados** em `studio/schemas/contracts.json` + 3 docs markdown |
| **Descoberta de Tendências** | Manual / inexistente | **Radar gratuito** `scripts/trend-radar.mjs` (Google News RSS, Hacker News, Reddit JSON, Wikipedia) → `research-dossier.json` |
| **Retenção & Monetização** | Diretriz genérica | Agente `growth-strategist` + skill `viral-retention-growth` → `retention-plan.json` + `distribution-pack.json` |
| **Zero Plágio & Compliance** | Inexistente | Agente `compliance-auditor` (Veto Hard) + `scripts/originality-audit.mjs` (5-grams contra fontes e contra produções anteriores + bloqueio automático de `edge-tts`/NC/ND + flag AIGC) |
| **Direção de Arte & Câmera** | Embutida no `motion-artist` | Cargos dedicados `art-director` (`design-system.json`) + `cinematographer` (`camera-plan.json`) + `prototyper` (`previz-report.json`) |
| **VFX & Efeitos Especiais** | Embutido no `motion-artist` | Cargo exclusivo `vfx-artist` + skill `vfx-shader-craft` + 7 novos pacotes Remotion + Three.js/`three.quarks`/`postprocessing` + EffectCraft MCP + Blender |
| **Voz & Sound Design** | `edge-tts` (risco comercial) + Openverse | **Kokoro-82M local (Apache 2.0, PT-BR/EN/ES)** em `scripts/tts-kokoro.py` + **9 SFX procedurais CC0** em `scripts/sfx-synth.py` + Openverse CC + `librosa` + `WhisperX` |
| **Catálogo de Skills** | 20 skills de engine | **28 skills curadas** (+8 skills corporativas de função senior) |
| **QA de Render (`render-qa.mjs`)** | `ffprobe` + 3×3 (9 frames) | **QA v2:** `ffprobe` + **Loudness real (`loudnorm` LUFS/TP/LRA)** + **`blackdetect`/`freezedetect`/`silencedetect`** + **4×4 (16 frames)** com guias de *safe zone* + scorecard 0–100 |
| **Testes Automatizados** | Nenhum | **Bateria completa** `npm run test:studio` (autoridade, vetos, schemas, zero plágio, tendências, SFX, Kokoro, pipeline + QA v2) |

---

## 3. Pesquisa de Mercado & Referências Gratuitas Integradas (2025–2026)

A arquitetura 2.0 foi embasada em ferramentas open-source/gratuitas de ponta com licenciamento compatível com monetização:

1. **Voz Neural Comercial Offline:**
   - **Kokoro-82M (`kokoro-onnx` — Apache 2.0, `thewh1teagle/kokoro-onnx`)**: 82M parâmetros, roda leve em CPU (<2GB RAM/VRAM), vozes nativas em PT-BR (`pf_dora`, `pm_alex`, `pm_santa`) e EN/ES/FR/JA, 100% liberado para uso comercial.
2. **Ecossistema Programático de Vídeo & VFX (MIT/Remotion/Open-Source):**
   - **Remotion 4 Suite completa:** `@remotion/transitions`, `@remotion/motion-blur`, `@remotion/noise`, `@remotion/shapes`, `@remotion/paths`, `@remotion/google-fonts`, `@remotion/lottie`, `@remotion/captions`, `@remotion/three`.
   - **3D & Shaders:** Three.js, `@react-three/fiber`, `three.quarks`, `@react-three/postprocessing`, `Tweakpane`.
   - **Compositing & Matemática:** **EffectCraft v0.26.0** (Rust nativo + 27 tools MCP), **Manim Community** (`.venv`), **Blender MCP** (94 sub-skills prontas em `vendor/blender-skills/`).
   - **Referências Open-Source de Ecossistema Agêntico:** `OpenChatCut` (editor conversacional + Remotion + MCP), `manim-mcp` (pipeline multi-agente com autocorreção), `remotion-mcp-app` e `ffmpeg-skill` (41 tools MCP stdio).
3. **Radar de Tendências Sem Custo:**
   - **Google News RSS**, **Hacker News Algolia API**, **Reddit JSON público**, **Wikimedia REST API** — zero API keys pagas, com degradação graciosa se alguma fonte limitar requisições.
4. **Síntese Procedural de Áudio & Sync:**
   - **`numpy` + `scipy` + `soundfile`** para SFX cinematográficos CC0 próprios (`scripts/sfx-synth.py`), **Openverse API** (CC0/CC-BY), **`librosa`** (BPM/beats/RMS) e **`WhisperX`** (alinhamento palavra-a-palavra em CPU `int8`).
5. **Políticas de Monetização 2025–2026 (YouTube / TikTok / Instagram):**
   - Combate direto ao *Inauthentic / Repetitive Content* ("AI slop") via: (a) identidade visual única por vídeo, (b) valor editorial original comprovado contra fontes e contra histórico interno, (c) licenciamento 100% comercial e (d) marcação transparente de divulgação AIGC quando aplicável.

---

## 4. Margem de Escalabilidade Futura
A estrutura empresarial foi desenhada para crescer sem reescrever o núcleo:
- **Novos cargos ou sub-departamentos:** basta adicionar uma entrada em `studio/org/company.json`, criar `.opencode/agent/<id>.md` e opcionalmente uma skill em `.agents/skills/<skill>/SKILL.md`.
- **Novos coletores de tendências:** plugáveis em `scripts/trend-radar.mjs` (ex.: YouTube Data API v3 free tier, GitHub Trending, arXiv RSS).
- **Novos canais/marcas:** podem coexistir em `productions/<canal>-<slug>/` com identidades independentes e auditoria cruzada automática pelo `compliance-auditor`.
- **Escalamento de render 3D:** ativar Blender Desktop libera instantaneamente `blender-mcp` + 94 sub-skills já instaladas em `vendor/blender-skills/`.
