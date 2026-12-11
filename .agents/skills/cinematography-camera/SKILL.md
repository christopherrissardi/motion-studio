---
name: cinematography-camera
description: Virtual cinematography and camera direction for 2D/2.5D/3D programmatic video: shot grammar, lens feel, 3-layer parallax depth, lighting mood, organic camera shake (noise2D), carried transitions and camera-plan.json specification.
---

# Cinematography & Camera — Linguagem Cinematográfica Virtual

Use esta skill para dirigir a **câmera, luz, enquadramento e ritmo de corte** de qualquer produção em Remotion, Three.js, GSAP, Manim ou Blender.

## 1. Gramática de Planos & Lentes Virtuais
Varie a escala visual entre cenas consecutivas para manter o cérebro engajado:
- **Extreme Wide / Establishing (24mm virtual):** apresenta o mundo, mapa, arquitetura ou sistema completo com paralaxe profunda.
- **Medium / Narrative (50mm virtual):** cena principal onde dados, personagens ou UI atuam com clareza.
- **Close-Up / Macro (85mm virtual):** foca em um único número, detalhe tipográfico ou micro-mecanismo no clímax — com leve desfoque de fundo (*simulated depth-of-field*).
- **Overhead / Top-Down:** ideal para comparações, linhas do tempo, mapas táticos e fluxogramas vivos.

## 2. Profundidade Obrigatória em 3 Camadas
Nunca coloque texto chapado sobre fundo sólido:
1. **Background (0.3× velocidade de câmera):** atmosfera, textura orgânica, grade/horizonte, luz volumétrica suave ou silhuetas distantes.
2. **Midground (1.0× velocidade — Hero):** sujeito principal, tipografia heroica, gráficos animados, personagens ou modelo 3D.
3. **Foreground (1.4× velocidade):** partículas sutis, elementos fora de foco nas bordas, vinheta cinematográfica, film grain ou luz de recorte (*rim flare*).

## 3. Movimentos de Câmera Determinísticos
- **Slow Dolly-In / Push-In:** escala de `1.00 → 1.07` com easing suave ao longo da cena para gerar tensão progressiva.
- **Organic Handheld Micro-Drift:** use `@remotion/noise` (`noise2D('camX', frame / 90, 0) * 6`) para dar respiração de câmera real sem tremedeira irritante.
- **Whip-Pan / Carried Cut:** acelere `translateX` + `<CameraMotionBlur>` nos últimos 6 frames da cena A e desacelere na mesma direção nos primeiros 6 frames da cena B — a energia atravessa o corte!
- **Beat Punch:** micro-zoom de `1.0 → 1.035 → 1.0` com spring rápido cravado nos `beat_frames` de `audio/beats.json`.

## 4. Contrato `camera-plan.json`
Especifique `visual_language`, `depth_layers`, `lighting_mood` e `shots[]` (um item por cena de `beat-sheet.json` com `scene_id`, `shot_type`, `lens_mm`, `camera_move`, `focal_point`, `motion_blur_intensity`, `cut_motivation`).
