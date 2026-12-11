---
name: trend-intelligence
description: Autonomous trend discovery, real-time market radar (Google News RSS, Reddit JSON, Hacker News, Wikipedia) and verified fact-checking to discover high-demand video topics and original angle gaps without paid APIs.
---

# Trend Intelligence — Radar de Tendências & Pesquisa Ativa

Use esta skill para que o estúdio **procure ativamente o que está acontecendo agora**, valide fatos com fontes datadas e encontre **ângulos únicos** antes de escrever qualquer linha de roteiro.

## 1. Ferramenta Local Gratuita (`scripts/trend-radar.mjs`)
Coleta sinais em tempo real sem necessidade de chaves pagas (Google News RSS, Reddit Rising/Hot JSON, Hacker News Top/Best e Wikipedia Featured/Most-Read):
```bash
node scripts/trend-radar.mjs --topic "<tema ou nicho>" --lang pt-BR --subreddits technology,futurology --limit 8 --out productions/<slug>/research-dossier.json
```
Parâmetros úteis:
- `--topic`: assunto ou nicho (ex.: `"inteligência artificial"`, `"economia brasil"`, `"astronomia"`).
- `--lang`: `pt-BR` (padrão) ou `en-US`.
- `--subreddits`: lista separada por vírgula para monitorar comunidades específicas.
- `--offline-seed <json>`: modo determinístico para testes automatizados sem rede.

## 2. Metodologia Senior de Pesquisa (3 Camadas)
1. **Camada de Pulso (O que está fervendo agora):** identifique convergência entre notícias recentes (últimos 7 dias), discussões quentes no Reddit/HN e buscas crescentes.
2. **Camada Factual (Rigidez anti-alucinação):** nunca repita afirmações virais sem confirmar o número, data e fonte primária (IBGE, artigo científico, comunicado oficial, documentação).
3. **Camada de Diferenciação (`angle_gaps`):** pergunte *"O que 95% dos vídeos rasos sobre isso estão repetindo — e qual mecanismo oculto, consequência prática ou contraponto fascinante ninguém explicou bem ainda?"*

## 3. Contrato de Saída (`research-dossier.json`)
Garanta que o JSON contenha no mínimo:
- `signals[]` (≥ 2 sinais datados com `title`, `source`, `url`, `why_trending`)
- `verified_facts[]` (≥ 2 fatos verificados com `claim`, `source`, `date`)
- `angle_gaps[]` (≥ 1 lacuna clara do mercado)
- `recommended_angle` (tese autoral de 1–2 frases pronta para o `growth-strategist`)
- `sources[]` (≥ 2 fontes com `excerpt`, usadas pelo `compliance-auditor` para provar zero plágio)
