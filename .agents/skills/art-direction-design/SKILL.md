---
name: art-direction-design
description: Senior art direction and visual design system creation for animated videos: anti-slop unique visual worlds per production, WCAG color contrast, editorial typography, safe margins (9:16 & 16:9) and high-CTR thumbnail composition.
---

# Art Direction & Design — Direção de Arte Autoral (Anti-Slop)

Use esta skill para garantir que **cada produção tenha identidade visual de estúdio cinematográfico** e nunca pareça um template genérico de IA.

## 1. Mandamentos Anti-Slop (Proibições Expressas)
- **Proibido repetir o mesmo visual** entre produções consecutivas (mude paleta, tipografia, textura de fundo e linguagem gráfica conforme o tema).
- **Proibido fundo preto puro chapado + gradiente roxo/azul neon genérico** como muleta padrão. Use superfícies com textura sutil (papel editorial, grão de filme 35mm, grade arquitetônica, luz volumétrica real ou paletas de cinema).
- **Proibido paredes de texto ou bullet lists:** o texto em tela é um elemento gráfico heroico (≤ 9 palavras), nunca um slide de PowerPoint.

## 2. Sistema de Design por Produção (`design-system.json`)
Defina sempre:
1. **Paleta Intencional (5–7 tokens):** `background`, `surface`, `text_primary`, `text_secondary`, `accent_primary`, `accent_secondary`, `highlight`. Garanta contraste **WCAG ≥ 4.5:1** para texto normal e **≥ 3:1** para títulos grandes.
2. **Par Tipográfico Editorial:** carregue fontes reais via `@remotion/google-fonts` (ex.: `Syne` / `Space Grotesk` / `Fraunces` / `Instrument Serif` / `Plus Jakarta Sans` / `JetBrains Mono`) combinando **1 Display expressiva + 1 Sans limpa + 1 Mono para dados/números**.
3. **Hierarquia & Safe Margins:**
   - **`16:9` (1920×1080):** margem segura mínima de **6%** em todos os lados (`115px` horizontal, `65px` vertical).
   - **`9:16` (1080×1920):** **topo ≥ 12% (`230px`)**, **base ≥ 20% (`384px`)**, **direita ≥ 12% (`130px`)**, **esquerda ≥ 6% (`65px`)** livres de textos e elementos críticos (para não colidir com botões de curtir/legenda/barra superior do TikTok, Reels e Shorts).
4. **Thumbnail de Alto CTR:** projete a capa *junto* com o visual do vídeo — regra dos terços, 1 ponto focal dominante, 1–3 palavras gigantes com contraste máximo e silhueta legível até em 160px de largura.
