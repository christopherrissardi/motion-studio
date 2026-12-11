"""
Motion Studio Enterprise v2.0 — Antigravity Native Trend Discovery & Pitch Workflow (`run_workflow`)
Coleta tendências reais sem API keys e gera 3 propostas originais monetizáveis em paralelo.
"""
import json

niche = args["niche"]
lang = args.get("lang", "pt-BR")
limit = int(args.get("limit", 6))

phase("01_radar_collect")
raw_trends = await call_tool(
    "run_command",
    CommandLine=f'node scripts/trend-radar.mjs --topic "{niche}" --lang {lang} --limit {limit}',
    WaitMsBeforeAsync=10000,
    toolSummary="Run free trend radar",
)
log("Sinais coletados com sucesso.")

phase("02_parallel_pitches")
angles = [
    ("Pauta 1 — Short 9:16 Viral (Curiosity Gap)", "Foque em TikTok/Reels/Shorts de 30-45s com Pattern Interrupt imediato e Seamless Loop."),
    ("Pauta 2 — Video Essay 16:9 (Deep Mechanism)", "Foque em YouTube 16:9 de 3-6 min explicando o mecanismo oculto com dados verificados e Remotion/Manim."),
    ("Pauta 3 — Visual Showcase 3D/VFX (High Shareability)", "Foque em impacto visual extremo com Three.js VFX / EffectCraft e metáfora memorável."),
]

pitches = await parallel(
    angles,
    lambda item: agent(
        f"""Você atua como Growth Strategist + Art Director (.agents/agents/growth-strategist.md e art-director.md).
Com base nestes sinais reais coletados agora sobre "{niche}":
{raw_trends[:8000]}

Crie uma proposta 100% original (zero plágio, anti-slop, monetizável) para: {item[0]}.
Diretriz: {item[1]}""",
        schema={
            "type": "object",
            "required": ["slug", "titles_ab", "hook_0_3s", "visual_world", "engine", "monetization_edge"],
            "properties": {
                "slug": {"type": "string"},
                "titles_ab": {"type": "array", "items": {"type": "string"}},
                "hook_0_3s": {"type": "string"},
                "visual_world": {"type": "string"},
                "engine": {"type": "string"},
                "monetization_edge": {"type": "string"},
            },
        },
        role=item[0],
    ),
)

log("3 pautas originais geradas.")
print(json.dumps({"niche": niche, "lang": lang, "pitches": pitches}, indent=2, ensure_ascii=False))
