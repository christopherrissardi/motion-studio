---
name: effectcraft
description: Operate EffectCraft v0.26.0 (pure-Rust open-source motion graphics & compositing engine inspired by After Effects) via its local portable CLI binary or active MCP server to build layered animations, keyframes, JSX scripts, 300+ effects, and render MP4/ProRes/WebM/GIF/PNG. Use for motion graphics compositing and kinetic typography.
---

# EffectCraft — Compositing & Motion Graphics Engine (Rust)

O **EffectCraft v0.26.0** (`storytold/effectcraft`) está instalado localmente em modo portátil e integrado via **MCP + CLI**.

## Binários Locais
- **CLI / MCP:** `tools/effectcraft/effectcraft-0.26.0-windows-x64-portable/effectcraft-cli.exe`
- **App GUI:** `tools/effectcraft/effectcraft-0.26.0-windows-x64-portable/effectcraft.exe`

## Como Operar
1. **Via MCP (`effectcraft`):** já está ativo no plugin Antigravity e em `opencode.jsonc`, confinado com leitura no workspace e escrita exclusivamente em `productions/`.
2. **Via CLI Headless (After Effects JSX / Batch JSON):**
   ```bash
   $EC = ".\tools\effectcraft\effectcraft-0.26.0-windows-x64-portable\effectcraft-cli.exe"
   # Executar script JSX no modelo de objeto estilo After Effects (app.project, comps, layers, properties)
   & $EC script productions/<slug>/src/scene.jsx --save-as productions/<slug>/src/project.ecproj
   # Renderizar frame único de preview para QA rápido
   & $EC render-frame --project productions/<slug>/src/project.ecproj --time 1.5 --out productions/<slug>/out/preview.png
   # Renderizar vídeo H.264 final
   & $EC render --project productions/<slug>/src/project.ecproj --format h264 --fps 30 --out productions/<slug>/out/final.mp4
   ```
3. **Pós-produção & QA:** finalize áudio/legendas com `ffmpeg-skill` e valide sempre com `node scripts/render-qa.mjs productions/<slug>/out/final.mp4`.
