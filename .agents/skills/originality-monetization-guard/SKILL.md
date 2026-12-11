---
name: originality-monetization-guard
description: Zero-plagiarism, anti-repetitive content and social monetization compliance gate (YouTube, TikTok, Instagram 2025-2026 policies): automated n-gram similarity checks, commercial license verification and AIGC disclosure protocol.
---

# Originality & Monetization Guard — Zero Plágio & Compliance Comercial

Use esta skill para blindar cada produção contra **plágio, strikes de direitos autorais e desmonetização** pelas políticas atuais do YouTube (*Inauthentic Content*), TikTok (*Creator Rewards / AIGC*) e Instagram (*Original Content / AI Info*).

## 1. Auditoria Automatizada Obrigatória (`scripts/originality-audit.mjs`)
Execute antes de iniciar o render pesado e novamente antes do release:
```bash
node scripts/originality-audit.mjs productions/<slug> --mode commercial
```
O auditor gera `productions/<slug>/originality-report.json` e aplica **4 barreiras de veto automático**:
1. **Barreira Anti-Plágio Externo:** calcula sobreposição de 5-grams e similaridade Jaccard entre `script.md` e todos os trechos/títulos em `research-dossier.json`. Limiar padrão: `max_source_overlap <= 0.12` (≤ 12% de 5-grams em comum) e zero sentenças idênticas copiadas.
2. **Barreira Anti-Conteúdo Repetitivo (Interno):** compara `script.md` e `design-system.json` contra produções anteriores em `productions/*` para garantir que o estúdio nunca caia em "fábrica de templates repetitivos" (`max_internal_overlap <= 0.18`).
3. **Barreira de Licenciamento Comercial:**
   - Em `--mode commercial`, **VETA imediatamente** uso de `edge-tts`, assets sem crédito em `credits.md`, ou licenças restritivas (`cc-by-nc`, `cc-by-nd`, `all rights reserved`).
   - Aceita apenas: **Kokoro-82M (Apache 2.0)**, voz humana licenciada, **SFX procedurais próprios (CC0)**, mídia **CC0 / PDM / CC-BY** com atribuição completa registrada em `credits.md`.
4. **Barreira de Transparência AIGC:** avalia se o vídeo contém voz sintética realista ou cenas fotorrealistas geradas por IA e marca `aigc_disclosure_required` para inclusão no `distribution-pack.json` (lembrando: no YouTube/TikTok/IG 2025–2026, declarar conteúdo sintético **não penaliza** monetização quando o conteúdo é original, mas ocultar pode causar perda de alcance ou desmonetização).

## 2. Checklist de Valor Editorial Original (Anti-"AI Slop")
- [ ] A narrativa apresenta tese, análise, síntese cruzada ou entretenimento autoral (não é resumo robótico de 1 artigo)?
- [ ] A direção visual (`design-system.json`) é única para este tema?
- [ ] Os dados e citações estão verificados em `research-dossier.json`?
- [ ] Toda mídia externa tem atribuição exata em `credits.md`?
