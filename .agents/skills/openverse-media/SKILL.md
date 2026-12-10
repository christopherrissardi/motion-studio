---
name: openverse-media
description: Search and download openly licensed (CC0, PDM, CC-BY) images, sound effects, and background music from the official WordPress Openverse API (api.openverse.org/v1) and auto-record attributions in credits.md. Use when a video needs stock imagery, textures, ambient tracks, or SFX.
---

# Openverse Media — Busca de Áudio & Imagens CC-Licensed

Ferramenta CLI local: `scripts/openverse-search.mjs` (conecta diretamente na API oficial do Openverse `https://api.openverse.org/v1/`, sem precisar de chave para buscas padrão).

## Comandos

### Buscar áudios (música, ambiente, SFX)
```bash
node scripts/openverse-search.mjs --type audio --q "cinematic ambient synth" --license cc0,by --limit 5
```

### Buscar imagens (texturas, fotos, fundos)
```bash
node scripts/openverse-search.mjs --type images --q "minimalist architecture concrete" --license cc0,by --limit 5
```

### Baixar asset e registrar crédito automaticamente
```bash
node scripts/openverse-search.mjs --type audio --q "warm lo-fi beat" --license cc0,by --limit 3 --download 1 --out-dir productions/<slug>/audio --credits productions/<slug>/credits.md
```

## Regras de Licença
1. Prefira `cc0`, `pdm` (domínio público) ou `by` (CC-BY — exige apenas crédito). Evite `nc`/`nd` se o usuário pedir vídeo comercial ou derivado, a menos que autorizado.
2. Sempre mantenha `productions/<slug>/credits.md` atualizado com título, autor, URL original e licença de cada asset baixado.
3. Antes de usar um áudio baixado na edição final, normalize volume/loudness com `ffmpeg-skill` (`-14 LUFS` para voz/mix master; música de fundo em `-24` a `-28 LUFS` sob narração).
