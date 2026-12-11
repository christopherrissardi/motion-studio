"""
Motion Studio Enterprise v2.0 — Antigravity Native Dynamic Workflow (`run_workflow`)
Executa o pipeline corporativo de 8 estágios com paralelismo real, Studio Bus e loops automáticos de Veto Hard.
"""
import json

slug = args["slug"]
topic = args["topic"]
title = args.get("title") or topic
lang = args.get("lang", "pt-BR")
duration_s = args.get("duration_s", 30)
mode = args.get("mode", "commercial")
max_veto_rounds = int(args.get("max_veto_rounds", 2))

phase("00_init_studio_bus")
log(f"Inicializando produção '{slug}' ({title}) em modo '{mode}'...")
await call_tool(
    "run_command",
    CommandLine=f'node scripts/studio-bus.mjs init {slug} --title "{title}" --mode {mode}',
    WaitMsBeforeAsync=8000,
    toolSummary="Init studio production bus",
)

phase("01_intelligence_and_retention")
intel = await agent(
    f"""Você é o departamento de Inteligência & Growth (leia .agents/agents/trend-researcher.md e .agents/agents/growth-strategist.md).
Produção: productions/{slug}/ | Tema: "{topic}" | Idioma: {lang} | Duração alvo: {duration_s}s | Modo: {mode}.
1. Rode `node scripts/trend-radar.mjs --topic "{topic}" --lang {lang} --limit 6 --out productions/{slug}/research-dossier.json`.
2. Crie `productions/{slug}/retention-plan.json` (hook 0-3s, open_loops, visual_change_interval_s <= 2.5 em shorts, seamless_loop_bridge) e `productions/{slug}/brief.md`.
3. Registre delegações/handoffs e `approve` do estágio `01_intelligence` via `node scripts/studio-bus.mjs post`.""",
    schema={"type": "object", "properties": {"recommended_angle": {"type": "string"}, "hook_summary": {"type": "string"}}},
    role="Intelligence & Growth",
)
log("Estágio 1 aprovado:", json.dumps(intel, ensure_ascii=False))

phase("02_creative_parallel")
creative_tasks = [
    (
        "Screenwriter",
        f"""Leia .agents/agents/screenwriter.md, productions/{slug}/brief.md, research-dossier.json e retention-plan.json.
Escreva `productions/{slug}/script.md` (100% autoral, ZERO cópia literal de fontes) e `productions/{slug}/beat-sheet.json` conforme studio/schemas/contracts.json.
Poste handoff no studio-bus.mjs (`--from screenwriter --to art-director --type handoff --stage 02_creative_script --artifact beat-sheet.json`).""",
    ),
    (
        "Art Director",
        f"""Leia .agents/agents/art-director.md, productions/{slug}/brief.md e retention-plan.json.
Crie identidade visual única anti-slop em `productions/{slug}/design-system.json` (paleta WCAG >= 4.5:1, tipografia Google Fonts, safe margins 16:9 e 9:16, thumbnail concept).
Poste handoff no studio-bus.mjs (`--from art-director --to cinematographer --type handoff --stage 02_creative_script --artifact design-system.json`).""",
    ),
]
creative_out = await parallel(
    creative_tasks,
    lambda item: agent(item[1], schema={"type": "string"}, role=item[0]),
)
log("Screenwriter + Art Director concluídos:", creative_out)

dop_out = await agent(
    f"""Leia .agents/agents/cinematographer.md, productions/{slug}/beat-sheet.json e design-system.json.
Crie `productions/{slug}/camera-plan.json` (3 camadas de profundidade, lentes virtuais, luz e shots alinhados ao beat-sheet).
Poste handoff (`cinematographer -> motion-artist`) e `approve` de `art-director` para o estágio `02_creative_script`.""",
    schema={"type": "string"},
    role="Cinematographer",
)
log("Estágio 2 aprovado:", dop_out)

phase("03_04_previz_audio_and_originality_gate")
audio_previz = await agent(
    f"""Você executa `sound-designer` + `prototyper` (leia .agents/agents/sound-designer.md e prototyper.md).
Em `productions/{slug}/`:
1. Sintetize voz comercial Apache 2.0 via `uv run python scripts/tts-kokoro.py` (PROIBIDO edge-tts em modo commercial).
2. Gere SFX CC0 via `uv run python scripts/sfx-synth.py --pack --out-dir productions/{slug}/audio/sfx` e extraia beats (`librosa`).
3. Crie `audio-plan.json`, `credits.md` e `previz-report.json`.
4. Poste handoffs e `approve` de `producer-ops` para `04_previz_audio_prep`.""",
    schema={"type": "string"},
    role="Sound Designer & Previz",
)
log("Estágio 4 (Áudio & Previz):", audio_previz)

auditor = agent(
    f"Você é o compliance-auditor (.agents/agents/compliance-auditor.md) para productions/{slug}/.",
    role="Compliance Auditor",
)
for attempt in range(max_veto_rounds + 1):
    comp = await auditor(
        f"""Rode `node scripts/originality-audit.mjs productions/{slug} --mode {mode}`.
Se PASS, poste `approve` no estágio `03_originality_gate` (resolvendo eventual veto anterior) e retorne verdict='PASS'.
Se VETO, poste `veto` no studio-bus.mjs e retorne verdict='VETO' com veto_id e lista de issues.""",
        schema={
            "type": "object",
            "required": ["verdict", "summary"],
            "properties": {
                "verdict": {"type": "string", "enum": ["PASS", "VETO"]},
                "veto_id": {"type": "string"},
                "summary": {"type": "string"},
            },
        },
    )
    log(f"Compliance tentativa {attempt + 1}:", comp)
    if comp["verdict"] == "PASS":
        break
    if attempt == max_veto_rounds:
        raise RuntimeError(f"Compliance VETO persistente após {max_veto_rounds} revisões: {comp['summary']}")
    await agent(
        f"""VETO de compliance ({comp.get('veto_id', 'N/A')}): {comp['summary']}.
Corrija `productions/{slug}/script.md`, `credits.md` ou `audio-plan.json` eliminando 100% do overlap ou licença inválida e poste `--type revision --resolves {comp.get('veto_id', '')}`.""",
        schema={"type": "string"},
        role="Compliance Revision",
    )
del auditor

phase("05_06_production_vfx_and_mastering")
prod_agent = agent(
    f"Você executa motion-artist + vfx-artist + video-editor (.agents/agents/motion-artist.md, vfx-artist.md, video-editor.md) para productions/{slug}/.",
    role="Motion, VFX & Mastering",
)
prod_res = await prod_agent(
    f"""Implemente `productions/{slug}/vfx-spec.json` e o filme Remotion 4 + VFX determinístico (`16:9` e `9:16` respeitando safe zones), renderize `out/draft.mp4`, `out/draft-9x16.mp4` e `out/social/thumbnail.png`, mixe o áudio em `-14 LUFS / -1.0 dBTP` para `out/final.mp4` e `out/social/vertical-9x16.mp4`, e registre aprovações dos estágios `05_production_vfx` e `06_editing_mastering`.""",
    schema={"type": "string"},
)
log("Produção & Masterização concluídas:", prod_res)

phase("07_quality_veto_gate")
critic = agent(
    f"Você é o visual-critic (.agents/agents/visual-critic.md) com poder de Veto Hard para productions/{slug}/.",
    role="Visual Critic (QA v2)",
)
for attempt in range(max_veto_rounds + 1):
    qa = await critic(
        f"""Rode `node scripts/render-qa.mjs productions/{slug}/out/final.mp4 --format 16:9 --require-audio` e `node scripts/render-qa.mjs productions/{slug}/out/social/vertical-9x16.mp4 --format 9:16 --require-audio`.
Inspecione visualmente AMBOS os `qa-frames.jpg` e `out/social/thumbnail.png` com `read_file`.
Se score >= 80 e zero defeitos críticos, poste `approve` no estágio `07_quality_veto_gate` (resolvendo eventual veto anterior) e retorne verdict='PASS'.
Caso contrário, poste `veto` no studio-bus.mjs e retorne verdict='VETO' com veto_id e lista cirúrgica de ajustes.""",
        schema={
            "type": "object",
            "required": ["verdict", "score", "summary"],
            "properties": {
                "verdict": {"type": "string", "enum": ["PASS", "VETO"]},
                "score": {"type": "number"},
                "veto_id": {"type": "string"},
                "summary": {"type": "string"},
            },
        },
    )
    log(f"QA Visual tentativa {attempt + 1}:", qa)
    if qa["verdict"] == "PASS":
        break
    if attempt == max_veto_rounds:
        raise RuntimeError(f"Visual Critic VETO persistente após {max_veto_rounds} revisões: {qa['summary']}")
    await prod_agent(
        f"""VETO do visual-critic ({qa.get('veto_id', 'N/A')}, score={qa['score']}/100): {qa['summary']}.
Corrija todos os defeitos apontados, re-renderize 16:9, 9:16 e thumbnail, re-masterize -14 LUFS e poste `--type revision --resolves {qa.get('veto_id', '')}`.""",
        schema={"type": "string"},
    )
del prod_agent
del critic

phase("08_distribution_release")
release = await agent(
    f"""Você executa `growth-strategist` + `producer-ops` para fechar `productions/{slug}/`:
1. Crie `productions/{slug}/distribution-pack.json` conforme studio/schemas/contracts.json (títulos A/B, SEO, hashtags, entregáveis reais, checklist de monetização/AIGC).
2. Poste handoff `growth-strategist -> producer-ops` e `approve` de `director -> all` para `08_distribution_release`.
3. Rode `node scripts/studio-bus.mjs validate {slug} --strict-all` e retorne o resumo final.""",
    schema={"type": "string"},
    role="Distribution & Release",
)
log("Release concluído:", release)
print(json.dumps({"ok": True, "slug": slug, "release": release}, ensure_ascii=False))
