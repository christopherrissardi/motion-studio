---
name: studio-enterprise-ops
description: Operating manual for Motion Studio Enterprise (2.0): 14 senior AI agents across 6 departments, hierarchical delegation, studio-bus.mjs inter-agent messaging, JSON contract validation, veto/revision protocol and 8-stage production DAG.
---

# Studio Enterprise Ops — Governança & Comunicação Multi-Agente

Esta skill define como os **14 agentes seniores** do Motion Studio Enterprise operam como uma produtora real — com hierarquia, delegação, revisão crítica, contratos validados e poder de veto real.

## 1. Fonte de Verdade Organizacional
- Organograma, poderes de delegação e veto: `studio/org/company.json`
- Contratos JSON entre departamentos: `studio/schemas/contracts.json`
- Barramento executável: `scripts/studio-bus.mjs`

## 2. Protocolo de Comunicação (`comms/studio-bus.jsonl`)
Toda interação relevante entre departamentos é registrada via CLI determinístico:
```bash
# Inicializar produção comercial ou experimental
node scripts/studio-bus.mjs init <slug> --title "<Título>" --mode commercial

# Delegar tarefa (apenas C-Level, producer-ops ou Heads conforme company.json)
node scripts/studio-bus.mjs post <slug> --from director --to trend-researcher --type delegate --stage 01_intelligence --summary "Pesquisar tendências reais e brechas de ângulo sobre <tema>"

# Entregar artefato (handoff)
node scripts/studio-bus.mjs post <slug> --from trend-researcher --to growth-strategist --type handoff --stage 01_intelligence --artifact research-dossier.json --summary "Dossiê com 5 sinais atuais e 4 fatos verificados"

# Emitir crítica ou VETO hard (somente agentes com veto_power: true)
node scripts/studio-bus.mjs post <slug> --from compliance-auditor --to screenwriter --type veto --stage 03_originality_gate --artifact originality-report.json --summary "VETO: overlap de 32% na cena 2 e uso de edge-tts em modo comercial"

# Responder a um veto com revisão
node scripts/studio-bus.mjs post <slug> --from screenwriter --to compliance-auditor --type revision --stage 03_originality_gate --artifact script.md --resolves <veto_id> --summary "Cena 2 reescrita com síntese autoral e fontes cruzadas"

# Aprovar estágio / liberar veto
node scripts/studio-bus.mjs post <slug> --from compliance-auditor --to director --type approve --stage 03_originality_gate --artifact originality-report.json --resolves <veto_id> --summary "Originalidade PASS (overlap 0.04) e licenças comerciais OK"

# Validar todos os contratos e verificar se há vetos em aberto
node scripts/studio-bus.mjs validate <slug>
node scripts/studio-bus.mjs status <slug>
```

## 3. Regras Invioláveis de Autoridade
1. **Delegação validada:** `scripts/studio-bus.mjs` bloqueia tentativas de um agente sem autoridade delegar para outro fora do seu `can_delegate_to`.
2. **Veto Hard bloqueia o Release:** se existir qualquer `veto` não encerrado por um `approve` posterior com `--resolves <veto_id>`, `studio-bus.mjs validate` falha com `exit 1`.
3. **Execução no Antigravity:** ao rodar múltiplas frentes, invoque os especialistas via `define_subagent` / `invoke_subagent` usando exatamente os papéis e critérios dos arquivos em `.opencode/agent/*.md`, comunicando resultados pelo `studio-bus.mjs`.
4. **Execução no OpenCode:** `director` é o `default_agent` e aciona os 13 subagentes via `task`, mantendo a mesma trilha em `comms/studio-bus.jsonl`.
