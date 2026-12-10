---
name: threejs-vfx-studio
description: Build 3D real-time VFX, GPU particle systems, post-processing chains, and live parameter tuning panels using Three.js, three.quarks, @react-three/fiber, @react-three/postprocessing, and Tweakpane. Use for 3D motion graphics, particle intros, glowing shaders, or interactive visual scenes.
---

# Three.js VFX Studio (`three.quarks` + `react-postprocessing` + `Tweakpane`)

Stack 3D/VFX instalada na raiz do workspace (`package.json`) e com starter pronto em `studio/three-vfx/`.

## Componentes da Stack
1. **`three` + `@react-three/fiber` + `@react-three/drei`**: cena 3D declarativa em React (pode ser embutida diretamente em cenas Remotion via `@remotion/three` ou rodada em Vite para preview interativo e captura).
2. **`three.quarks`**: sistema de partículas e VFX de alta performance (`BatchedParticleRenderer`, `ParticleSystem`, emissores Cone/Sphere/Donut, curvas de cor/tamanho sobre vida, trilhas e ruído).
   - Sempre atualize `batchRenderer.update(delta)` de forma determinística (em renders frame-by-frame use `delta = 1 / fps`, nunca `performance.now()`!).
3. **`@react-three/postprocessing` + `postprocessing`**: cadeia de pós-processamento cinematográfica (`EffectComposer`, `Bloom` com `mipmapBlur`, `Vignette`, `ChromaticAberration`, `Noise`, `ToneMapping`).
4. **`tweakpane`**: painel compacto de controle em tempo real (`new Pane()`) para calibrar cores, intensidade de bloom, taxa de emissão de partículas, velocidade de câmera e gravar presets JSON em `productions/<slug>/scene-preset.json`.

## Workflow Recomendado
1. Copie ou estenda `studio/three-vfx/` dentro de `productions/<slug>/src/` (ou rode `npm run studio:three` para prototipar interativamente com Tweakpane).
2. Para render determinístico de vídeo:
   - **Opção A (preferida com Remotion):** use `useCurrentFrame()` / `fps` para dirigir câmera, uniforms de shader e `batchRenderer.update(1 / fps)`.
   - **Opção B (standalone WebGL):** capture PNGs sequenciais via canvas/Playwright e monte o `.mp4` com `ffmpeg-skill` (`framerate`, `yuv420p`).
3. Desative o painel `Tweakpane` (`?render=1` ou `HIDE_UI=true`) no render final para não aparecer no vídeo!
4. Valide o `.mp4` final com `node scripts/render-qa.mjs`.
