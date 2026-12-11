---
name: vfx-shader-craft
description: Senior VFX, GLSL shaders, GPU particle systems (three.quarks), post-processing (bloom, chromatic aberration, vignette, film grain), @remotion/motion-blur, @remotion/noise, EffectCraft compositing and Blender 3D integration.
---

# VFX & Shader Craft — Efeitos Visuais Cinematográficos

Use esta skill para construir **efeitos visuais de alto impacto ("absurdos")**, 100% determinísticos e integrados ao mundo visual da produção.

## 1. Arsenal Gratuito Instalado no Estúdio
| Camada de Efeito | Biblioteca / Engine Local | Melhor Uso |
|---|---|---|
| **Motion Blur Real** | `@remotion/motion-blur` (`<CameraMotionBlur>`, `<Trail>`) | Whip-pans, entradas cinéticas velozes, impactos tipográficos |
| **Ruído Orgânico 2D/3D** | `@remotion/noise` (`noise2D`, `noise3D`, `noise4D`) | Camera shake orgânico, névoa procedural, ondas, partículas determinísticas |
| **Transições Cinematográficas** | `@remotion/transitions` (`<TransitionSeries>`, `slide`, `wipe`, `clockWipe`, `flip`, custom shader wipes) | Cortes fluidos que carregam movimento |
| **Vetores & Desenho Vivo** | `@remotion/shapes` + `@remotion/paths` (`evolvePath`, `getPointAtLength`) | Traçados neon/tinta, setas animadas, rotas de mapa, conectores |
| **3D GPU & Partículas** | `three` + `@react-three/fiber` + `@remotion/three` + `three.quarks` | Explosões de partículas, campos estelares, faíscas, luz volumétrica 3D |
| **Post-Processing Cinema** | `@react-three/postprocessing` (`Bloom`, `ChromaticAberration`, `Vignette`, `Noise`) | Acabamento fílmico, brilho seletivo em highlights, grão 35mm |
| **Compositing After Effects** | `effectcraft` MCP (27 tools, 300+ efeitos Rust nativos) | Composição multi-camada rápida, glow, distorções, Lottie/MP4 |
| **3D Full Cinema** | `blender-director` (94 sub-skills em `vendor/blender-skills/`) | Cenas 3D fotorrealistas/estilizadas (quando Blender estiver instalado) |

## 2. Receitas Prontas de Alto Impacto (Zero Slop)
1. **Impact Flash + Chromatic Split (no Clímax/Beat):** nos 4 frames de um impacto sonoro (`sub_drop`/`impact`), aplique deslocamento RGB de `2–4px` que decai exponencialmente + pulso de escala `1.04 → 1.0`.
2. **Film Grain + Subtle Vignette Determinístico:** camada SVG `feTurbulence` com `seed={frame}` em opacidade `0.03–0.05` + vinheta radial suave — remove instantaneamente a cara "plástica" de vetor digital.
3. **Evolved Path Callouts (`@remotion/paths`):** desenhe linhas conectoras e gráficos progressivamente sincronizados à narração usando `evolvePath(progress, d)`.
4. **Atmospheric Depth Particles:** 30–60 partículas geradas por seed determinística + `noise2D` movendo-se em 2 planos de velocidade com blur sutil no primeiro plano.

## 3. Regras de Ouro de VFX
- **Nunca mate a legibilidade do texto** com bloom exagerado ou partículas brilhantes atrás das letras.
- **Zero `Math.random()` sem seed** — use funções determinísticas (`random(seed)` do Remotion ou `noise2D/3D`).
- **Desligue qualquer overlay de debug** (`Tweakpane`, stats, eixos) antes do render.
- Documente o stack exato em `productions/<slug>/vfx-spec.json`.
