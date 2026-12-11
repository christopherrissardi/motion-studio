#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Comprehensive Automated Test Suite
 * Valida todas as camadas da produtora multi-agente sem mocks falsos:
 *   1. Integridade do Organograma (14 agentes, 6 departamentos, 28 skills, 8 estágios)
 *   2. Governança de Autoridade & Delegação no studio-bus.mjs
 *   3. Ciclo de Veto Hard & Recuperação (compliance-auditor / visual-critic)
 *   4. Auditoria de Zero Plágio & Compliance Comercial (plágio, edge-tts, NC vs PASS)
 *   5. Radar de Tendências Real (trend-radar.mjs)
 *   6. Síntese Procedural de SFX CC0 (sfx-synth.py) + análise librosa
 *   7. Voz Comercial Kokoro-82M Apache 2.0 PT-BR (tts-kokoro.py)
 *   8. Validação estrita de todos os 11 contratos JSON + 8 estágios (--strict-all)
 *   9. Mixagem -14 LUFS + Render Real + QA v2 (16:9 & 9:16, loudness, anomalias, 4x4 frames)
 *
 * Uso: node scripts/studio-test-suite.mjs [--keep-tmp]
 */
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const TMP_SLUG = "_test-enterprise-suite"
const TMP_DIR = join(ROOT, "productions", TMP_SLUG)
const KEEP_TMP = process.argv.includes("--keep-tmp")
const VENV_PY = join(ROOT, ".venv/Scripts/python.exe")

const testResults = []

function runCmd(bin, args, timeout = 120000) {
  return spawnSync(bin, args, { cwd: ROOT, encoding: "utf8", timeout })
}

function runNode(scriptRel, args = []) {
  return runCmd(process.execPath, [join(ROOT, scriptRel), ...args])
}

function runPy(scriptRel, args = []) {
  return runCmd(VENV_PY, [join(ROOT, scriptRel), ...args], 180000)
}

async function test(name, fn) {
  const t0 = Date.now()
  try {
    const detail = await fn()
    const ms = Date.now() - t0
    testResults.push({ name, ok: true, ms, detail: detail || "OK" })
    console.log(`[PASS] (${ms}ms) ${name}${detail ? ` — ${detail}` : ""}`)
  } catch (err) {
    const ms = Date.now() - t0
    testResults.push({ name, ok: false, ms, detail: err.message })
    console.error(`[FAIL] (${ms}ms) ${name} — ${err.message}`)
  }
}

function cleanTmp() {
  if (existsSync(TMP_DIR)) {
    rmSync(TMP_DIR, { recursive: true, force: true })
  }
}

async function main() {
  cleanTmp()

  // 1. Organograma, Agentes e Skills
  await test("T01: Organograma (14 agentes, 6 departamentos, skills referenciadas existem)", () => {
    const company = JSON.parse(readFileSync(join(ROOT, "studio/org/company.json"), "utf8"))
    assert.equal(company.departments.length, 6, "Esperado 6 departamentos")
    assert.equal(company.agents.length, 14, "Esperado 14 agentes seniores")
    assert.equal(company.workflow_stages.length, 8, "Esperado 8 estágios no DAG")

    for (const agent of company.agents) {
      const mdPath = join(ROOT, ".opencode/agent", `${agent.id}.md`)
      assert.ok(existsSync(mdPath), `Agente sem arquivo .md: ${agent.id}`)
      for (const sk of agent.primary_skills) {
        const skPath = join(ROOT, ".agents/skills", sk, "SKILL.md")
        assert.ok(existsSync(skPath), `Skill referenciada por ${agent.id} ausente: ${sk}`)
      }
      assert.ok(Array.isArray(agent.success_criteria) && agent.success_criteria.length >= 2, `Sem critérios de sucesso em ${agent.id}`)
    }
    return "14 agentes + 6 diretorias + todas as primary_skills verificadas"
  })

  // 2. Autoridade e Delegação no studio-bus.mjs
  await test("T02: Governança de Autoridade & Delegação no studio-bus.mjs", () => {
    const init = runNode("scripts/studio-bus.mjs", ["init", TMP_SLUG, "--title", "Enterprise Test Film", "--mode", "commercial"])
    assert.equal(init.status, 0, `init falhou: ${init.stderr}`)

    // Delegação válida: director -> trend-researcher
    const okDel = runNode("scripts/studio-bus.mjs", [
      "post", TMP_SLUG, "--from", "director", "--to", "trend-researcher",
      "--type", "delegate", "--stage", "01_intelligence", "--summary", "Pesquisar sinais atuais",
    ])
    assert.equal(okDel.status, 0, `delegação válida falhou: ${okDel.stderr}`)

    // Delegação inválida: trend-researcher -> vfx-artist (deve falhar!)
    const badDel = runNode("scripts/studio-bus.mjs", [
      "post", TMP_SLUG, "--from", "trend-researcher", "--to", "vfx-artist",
      "--type", "delegate", "--stage", "05_production_vfx", "--summary", "Tentativa indevida",
    ])
    assert.notEqual(badDel.status, 0, "trend-researcher não deveria poder delegar")
    assert.match(badDel.stderr, /AUTHORITY_DENIED/)

    // Veto inválido: vfx-artist não tem veto_power
    const badVeto = runNode("scripts/studio-bus.mjs", [
      "post", TMP_SLUG, "--from", "vfx-artist", "--to", "screenwriter",
      "--type", "veto", "--stage", "02_creative_script", "--summary", "Veto sem autoridade",
    ])
    assert.notEqual(badVeto.status, 0, "vfx-artist não deveria poder emitir veto")
    assert.match(badVeto.stderr, /VETO_DENIED/)

    // Artefato inexistente bloqueado
    const missingArt = runNode("scripts/studio-bus.mjs", [
      "post", TMP_SLUG, "--from", "screenwriter", "--to", "director",
      "--type", "handoff", "--artifact", "nao-existe.json", "--summary", "Artefato fantasma",
    ])
    assert.notEqual(missingArt.status, 0, "handoff de artefato inexistente deveria falhar")
    assert.match(missingArt.stderr, /ARTIFACT_MISSING/)

    return "AUTHORITY_DENIED, VETO_DENIED e ARTIFACT_MISSING validados"
  })

  // 3. Radar de Tendências Real
  await test("T03: Radar de Tendências Real (trend-radar.mjs)", () => {
    const outPath = join(TMP_DIR, "research-dossier.json")
    const r = runNode("scripts/trend-radar.mjs", ["--topic", "inteligencia artificial", "--lang", "pt-BR", "--limit", "4", "--out", outPath])
    assert.equal(r.status, 0, `trend-radar falhou: ${r.stderr}`)
    const dossier = JSON.parse(readFileSync(outPath, "utf8"))
    assert.ok(dossier.signals.length >= 2, `Sinais insuficientes: ${dossier.signals.length}`)
    assert.ok(dossier.sources.length >= 2, `Fontes insuficientes: ${dossier.sources.length}`)
    return `${dossier.signals.length} sinais reais e ${dossier.sources.length} fontes coletadas`
  })

  // 4. Zero Plágio & Compliance Comercial (VETO e PASS)
  await test("T04: Auditor de Zero Plágio & Licenças Comerciais (VETO -> Revisão -> PASS)", () => {
    const dossier = JSON.parse(readFileSync(join(TMP_DIR, "research-dossier.json"), "utf8"))
    const stolenText = dossier.sources[0]?.excerpt || "A inteligencia artificial generativa transformou radicalmente a producao digital moderna em escala global."

    // 4A: Cenário contaminado (plágio literal + edge-tts + CC-BY-NC) -> DEVE VETAR!
    writeFileSync(join(TMP_DIR, "script.md"), `# Roteiro Contaminado\n\n${stolenText}\n\nMais uma frase qualquer de teste.\n`, "utf8")
    writeFileSync(join(TMP_DIR, "credits.md"), "# Credits\n- Voice: edge-tts\n- Track: Sample (CC-BY-NC 4.0)\n", "utf8")
    writeFileSync(
      join(TMP_DIR, "audio-plan.json"),
      JSON.stringify({ voice_engine: "edge-tts", commercial_license_ok: false, voices: ["Francisca"], sfx_cues: ["pop"], music_strategy: "cc", target_lufs: -14, true_peak_dbtp: -1.0 }, null, 2),
      "utf8",
    )

    const vetoAudit = runNode("scripts/originality-audit.mjs", [TMP_DIR, "--mode", "commercial"])
    assert.notEqual(vetoAudit.status, 0, "Auditoria deveria VETAR plágio + edge-tts + CC-BY-NC")
    const vetoRep = JSON.parse(readFileSync(join(TMP_DIR, "originality-report.json"), "utf8"))
    assert.equal(vetoRep.verdict, "VETO")
    const codes = vetoRep.issues.map((i) => i.code)
    assert.ok(codes.includes("FORBIDDEN_COMMERCIAL_TTS"), "Deveria detectar edge-tts em credits.md")
    assert.ok(codes.includes("NON_COMMERCIAL_LICENSE_IN_CREDITS"), "Deveria detectar CC-BY-NC")
    assert.ok(codes.includes("NON_COMMERCIAL_VOICE_ENGINE"), "Deveria detectar edge-tts em audio-plan.json")

    // Registrar VETO hard no studio-bus e verificar bloqueio do validate
    const postVeto = runNode("scripts/studio-bus.mjs", [
      "post", TMP_SLUG, "--from", "compliance-auditor", "--to", "screenwriter",
      "--type", "veto", "--stage", "03_originality_gate", "--artifact", "originality-report.json",
      "--summary", "VETO: plágio literal + edge-tts + licença CC-BY-NC detectados",
    ])
    assert.equal(postVeto.status, 0, postVeto.stderr)
    const vetoMsgId = JSON.parse(postVeto.stdout).message.id

    const valBlocked = runNode("scripts/studio-bus.mjs", ["validate", TMP_SLUG])
    assert.notEqual(valBlocked.status, 0, "validate deveria falhar com OPEN_VETO")
    assert.match(valBlocked.stdout, /OPEN_VETO/)

    // 4B: Correção autoral + Kokoro Apache 2.0 + SFX CC0 -> DEVE PASSAR!
    writeFileSync(
      join(TMP_DIR, "script.md"),
      [
        "# Roteiro Autoral de Retenção — Estúdio Autônomo",
        "",
        "## Ato 0 — Hook (0-3s)",
        "Quase todo canal automatizado morre em noventa dias pelo mesmo erro silencioso de montagem repetitiva.",
        "",
        "## Ato 1 — Virada Cinematográfica",
        "Quando quatorze especialistas digitais debatem roteiro, enquadramento, efeitos visuais e som procedural antes de renderizar um único quadro, o resultado muda de patamar.",
        "",
        "## Ato 2 — Payoff e Loop",
        "Cada decisão passa por auditoria de originalidade, voz licenciada e controle de volume de cinema, e é exatamente assim que se foge do padrão onde...",
      ].join("\n") + "\n",
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "credits.md"),
      [
        "# Credits & Commercial Licenses",
        "- Voiceover: Kokoro-82M (Apache 2.0, local offline synthesis, voice pf_dora)",
        "- Cinema SFX: Motion Studio Procedural Synth (CC0 Original)",
        "- Ambient Bed: Motion Studio Procedural Shimmer Pad (CC0 Original)",
      ].join("\n") + "\n",
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "audio-plan.json"),
      JSON.stringify(
        {
          voice_engine: "kokoro-82m",
          commercial_license_ok: true,
          voices: ["pf_dora"],
          sfx_cues: ["whoosh", "sub_drop", "impact"],
          music_strategy: "Procedural CC0 shimmer pad com ducking -24 dB sob narração",
          target_lufs: -14.0,
          true_peak_dbtp: -1.0,
        },
        null,
        2,
      ),
      "utf8",
    )

    const passAudit = runNode("scripts/originality-audit.mjs", [TMP_DIR, "--mode", "commercial"])
    assert.equal(passAudit.status, 0, `Auditoria limpa deveria PASSAR: ${passAudit.stdout} ${passAudit.stderr}`)
    const passRep = JSON.parse(readFileSync(join(TMP_DIR, "originality-report.json"), "utf8"))
    assert.equal(passRep.verdict, "PASS")
    assert.equal(passRep.aigc_disclosure_required, true)

    // Registrar revision + approve resolvendo o VETO
    assert.equal(
      runNode("scripts/studio-bus.mjs", [
        "post", TMP_SLUG, "--from", "screenwriter", "--to", "compliance-auditor",
        "--type", "revision", "--stage", "03_originality_gate", "--artifact", "script.md",
        "--resolves", vetoMsgId, "--summary", "Roteiro reescrito 100% autoral + voz trocada para Kokoro Apache 2.0",
      ]).status,
      0,
    )
    assert.equal(
      runNode("scripts/studio-bus.mjs", [
        "post", TMP_SLUG, "--from", "compliance-auditor", "--to", "director",
        "--type", "approve", "--stage", "03_originality_gate", "--artifact", "originality-report.json",
        "--resolves", vetoMsgId, "--summary", "VETO encerrado: originality PASS e licenças comerciais OK",
      ]).status,
      0,
    )

    return `VETO (${codes.length} infrações) -> Revisão -> PASS (overlap=${passRep.max_source_overlap})`
  })

  // 5. Síntese Procedural SFX CC0 + librosa beats
  await test("T05: Síntese Procedural de SFX CC0 (sfx-synth.py) + librosa beats", () => {
    const sfxDir = join(TMP_DIR, "audio/sfx")
    const r = runPy("scripts/sfx-synth.py", ["--pack", "--out-dir", sfxDir])
    assert.equal(r.status, 0, `sfx-synth falhou: ${r.stderr}`)
    const out = JSON.parse(r.stdout)
    assert.equal(out.count, 9, "Esperado 9 presets de SFX")
    for (const f of out.files) {
      assert.ok(existsSync(f.path) && statSync(f.path).size > 2000, `SFX inválido: ${f.path}`)
    }

    const beatsPath = join(TMP_DIR, "audio/beats.json")
    const b = runPy("scripts/audio-analyze.py", ["beats", join(sfxDir, "shimmer_pad.wav"), "--fps", "30", "--out", beatsPath])
    assert.equal(b.status, 0, `librosa beats falhou: ${b.stderr}`)
    const beats = JSON.parse(readFileSync(beatsPath, "utf8"))
    assert.ok(beats.duration_s > 5.0 && Array.isArray(beats.energy_per_frame))
    return `9 SFX CC0 gerados + librosa energy_per_frame (${beats.energy_per_frame.length} frames)`
  })

  // 6. Voz Comercial Kokoro-82M Apache 2.0 PT-BR
  await test("T06: Narração Neural Local Kokoro-82M PT-BR (Apache 2.0)", () => {
    const voicePath = join(TMP_DIR, "audio/voice.wav")
    const r = runPy("scripts/tts-kokoro.py", [
      "--text", "Quase todo vídeo genérico perde a atenção nos três primeiros segundos. Aqui, quatorze especialistas trabalham em sincronia.",
      "--voice", "pf_dora",
      "--lang", "pt-br",
      "--speed", "1.05",
      "--out", voicePath,
    ])
    assert.equal(r.status, 0, `tts-kokoro falhou: ${r.stderr}`)
    const info = JSON.parse(r.stdout)
    assert.ok(existsSync(voicePath) && info.duration_s >= 2.0, `Áudio Kokoro muito curto: ${info.duration_s}s`)
    return `pf_dora PT-BR sintetizado offline (${info.duration_s}s @ ${info.sample_rate}Hz)`
  })

  // 7. Render Real FFmpeg + Loudness -14 LUFS + QA v2 (16:9 e 9:16)
  await test("T07: Mixagem -14 LUFS + Render Real + QA v2 (ffprobe, LUFS, anomalias, 4x4 frames)", () => {
    const voicePath = join(TMP_DIR, "audio/voice.wav")
    const padPath = join(TMP_DIR, "audio/sfx/shimmer_pad.wav")
    const whooshPath = join(TMP_DIR, "audio/sfx/whoosh.wav")
    const final16 = join(TMP_DIR, "out/final.mp4")
    const final9 = join(TMP_DIR, "out/social/vertical-9x16.mp4")

    // Mixa voz Kokoro + shimmer pad (-18dB) + whoosh inicial e normaliza em -14 LUFS com vídeo animado colorido contínuo
    const ff16 = runCmd("ffmpeg", [
      "-y", "-v", "error",
      "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=6",
      "-i", voicePath,
      "-i", padPath,
      "-i", whooshPath,
      "-filter_complex",
      "[1:a]aresample=48000,aformat=channel_layouts=stereo[v];" +
        "[2:a]aresample=48000,volume=0.14[bed];" +
        "[3:a]aresample=48000,volume=0.35[sfx];" +
        "[v][bed][sfx]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]",
      "-map", "0:v:0", "-map", "[aout]",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      "-c:a", "aac", "-ar", "48000", "-b:a", "192k",
      "-shortest",
      final16,
    ])
    assert.equal(ff16.status, 0, `ffmpeg 16:9 falhou: ${ff16.stderr}`)

    const qa16 = runNode("scripts/render-qa.mjs", [final16, "--format", "16:9", "--require-audio"])
    assert.equal(qa16.status, 0, `render-qa 16:9 falhou: ${qa16.stderr} ${qa16.stdout}`)
    const rep16 = JSON.parse(readFileSync(join(TMP_DIR, "out/qa-report.json"), "utf8"))
    assert.equal(rep16.pass_technical, true)
    assert.equal(rep16.pass_broadcast_audio, true, `Loudness fora da janela: ${JSON.stringify(rep16.loudness)}`)
    assert.equal(rep16.checks.zero_unexpected_black_segments, true)
    assert.equal(rep16.checks.zero_freeze_segments, true)
    assert.ok(rep16.technical_score >= 95, `technical_score baixo: ${rep16.technical_score}`)

    // Derivado 9:16 com safe zones QA
    const ff9 = runCmd("ffmpeg", [
      "-y", "-v", "error",
      "-i", final16,
      "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      "-c:a", "copy",
      final9,
    ])
    assert.equal(ff9.status, 0, `ffmpeg 9:16 falhou: ${ff9.stderr}`)
    const qa9 = runNode("scripts/render-qa.mjs", [final9, "--format", "9:16", "--require-audio"])
    assert.equal(qa9.status, 0, `render-qa 9:16 falhou: ${qa9.stderr}`)

    return `16:9 & 9:16 PASS | LUFS=${rep16.loudness.integrated_lufs} TP=${rep16.loudness.true_peak_dbtp}dBTP | score=${rep16.technical_score}/100`
  })

  // 8. Validação Estrita de Todos os 11 Contratos JSON + 8 Estágios (--strict-all)
  await test("T08: Validação Estrita de Todos os 11 Contratos & 8 Estágios (--strict-all)", () => {
    writeFileSync(join(TMP_DIR, "brief.md"), "# Brief\nProdução de teste corporativa completa com 14 agentes seniores e compliance total.\n", "utf8")
    writeFileSync(
      join(TMP_DIR, "retention-plan.json"),
      JSON.stringify({
        target_audience: "Criadores e empreendedores digitais 18-40",
        platforms: ["youtube", "tiktok", "instagram_reels"],
        monetization_mode: "commercial",
        hook_0_3s: { pattern_interrupt: "Dado visual em movimento no frame 1", curiosity_gap: "O erro silencioso que mata canais em 90 dias" },
        open_loops: ["Como 14 agentes se auditam antes do render"],
        visual_change_interval_s: 2.0,
        payoff: "Arquitetura real de estúdio autônomo validada",
        seamless_loop_bridge: "e é exatamente assim que se foge do padrão onde...",
        cta_strategy: "Salve para estruturar seu estúdio criativo",
      }, null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "beat-sheet.json"),
      JSON.stringify([
        {
          scene_id: "S01",
          start_s: 0,
          end_s: 3,
          narration: "Quase todo canal automatizado morre em noventa dias.",
          on_screen_text: "O ERRO DOS 90 DIAS",
          visual_action: "Tipografia cinética com pulso de escala no impacto",
          camera_motion: "Dolly-in rápido 1.0 -> 1.08",
          sound_cue: "whoosh + sub_drop",
          transition: "whip-pan right",
        },
        {
          scene_id: "S02",
          start_s: 3,
          end_s: 6,
          narration: "Quatorze especialistas digitais auditam cada quadro.",
          on_screen_text: "14 AGENTES EM SINCRONIA",
          visual_action: "Diagrama vivo com linhas desenhadas via @remotion/paths",
          camera_motion: "Parallax drift 3 camadas",
          sound_cue: "riser + ui_pop",
          transition: "fade seamless loop",
        },
      ], null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "design-system.json"),
      JSON.stringify({
        aesthetic_direction: "Editorial Cinema Kinetic Dark-Warm",
        anti_slop_signature: "Papel carvão #111315 com tinta âmbar #F59E0B e grão 35mm determinístico",
        palette: { background: "#111315", surface: "#1B1F24", text_primary: "#F8FAFC", accent_primary: "#F59E0B", accent_secondary: "#22D3EE" },
        typography: { display_font: "Syne", body_font: "Plus Jakarta Sans", mono_font: "JetBrains Mono" },
        safe_margins: { "16:9": "6%", "9:16": "top 12%, bottom 20%, right 12%" },
        thumbnail_concept: "Número 14 gigante em âmbar sobre grade tática com contraste máximo",
      }, null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "camera-plan.json"),
      JSON.stringify({
        visual_language: "Câmera narrativa dinâmica com transições motivadas",
        depth_layers: { background: "Grade atmosférica 0.3x", midground: "Tipografia e dados 1.0x", foreground: "Partículas sutis + film grain 1.4x" },
        lighting_mood: "Key light âmbar quente lateral + rim cyan frio",
        shots: [
          { scene_id: "S01", shot_type: "close-up", lens_mm: 50, camera_move: "dolly-in" },
          { scene_id: "S02", shot_type: "wide", lens_mm: 24, camera_move: "parallax-drift" },
        ],
      }, null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "vfx-spec.json"),
      JSON.stringify({
        engine: "remotion+threejs",
        effects_stack: ["@remotion/motion-blur", "@remotion/noise", "@remotion/transitions"],
        post_processing: { film_grain: 0.04, vignette: 0.28, chromatic_split_on_impact: true },
        deterministic_seed: 202601,
        performance_budget: "30fps deterministic CPU/GPU render",
      }, null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "previz-report.json"),
      JSON.stringify({
        status: "APPROVED",
        checked_at: new Date().toISOString(),
        duration_s: 6,
        pacing_issues: [],
        safe_margin_check: "PASS (16:9 & 9:16)",
        approved_by: "art-director",
      }, null, 2),
      "utf8",
    )
    writeFileSync(
      join(TMP_DIR, "distribution-pack.json"),
      JSON.stringify({
        primary_platform: "youtube_shorts",
        titles_ab: ["Por Que 95% dos Canais de IA Morrem em 90 Dias", "14 Agentes de IA Dirigindo Um Estúdio Real"],
        description: "Como estruturar um estúdio audiovisual autônomo com zero plágio e QA de broadcast.",
        hashtags: ["#MotionDesign", "#AIAgents", "#VideoProduction"],
        alt_hooks: ["Você está cometendo o erro que desmonetiza canais em 2026."],
        deliverables: ["out/final.mp4", "out/social/vertical-9x16.mp4"],
        monetization_checklist: { zero_plagiarism: true, commercial_voice: true, aigc_disclosure: true },
      }, null, 2),
      "utf8",
    )

    // Aprova todos os 8 estágios no studio-bus com os leads corretos
    const stageApprovals = [
      ["growth-strategist", "director", "01_intelligence", "retention-plan.json"],
      ["art-director", "director", "02_creative_script", "design-system.json"],
      ["producer-ops", "director", "04_previz_audio_prep", "previz-report.json"],
      ["motion-artist", "video-editor", "05_production_vfx", "vfx-spec.json"],
      ["video-editor", "visual-critic", "06_editing_mastering", "out/final.mp4"],
      ["visual-critic", "director", "07_quality_veto_gate", "out/qa-report.json"],
      ["director", "all", "08_distribution_release", "distribution-pack.json"],
    ]
    for (const [from, to, stage, artifact] of stageApprovals) {
      const r = runNode("scripts/studio-bus.mjs", [
        "post", TMP_SLUG, "--from", from, "--to", to,
        "--type", "approve", "--stage", stage, "--artifact", artifact,
        "--summary", `Estágio ${stage} aprovado por ${from}`,
      ])
      assert.equal(r.status, 0, `approve ${stage} falhou: ${r.stderr}`)
    }

    // Validação completa estrita (todos os 11 contratos + 8 estágios + 0 vetos abertos)
    const strictVal = runNode("scripts/studio-bus.mjs", ["validate", TMP_SLUG, "--strict-all"])
    assert.equal(strictVal.status, 0, `validate --strict-all falhou: ${strictVal.stdout}`)
    const valReport = JSON.parse(strictVal.stdout)
    assert.equal(valReport.pass, true)
    assert.equal(valReport.error_count, 0)

    // Testa também rejeição de contrato quebrado (intervalo de corte > 4.0s)
    const brokenRet = JSON.parse(readFileSync(join(TMP_DIR, "retention-plan.json"), "utf8"))
    brokenRet.visual_change_interval_s = 9.5
    writeFileSync(join(TMP_DIR, "retention-plan.json"), JSON.stringify(brokenRet, null, 2), "utf8")
    const badVal = runNode("scripts/studio-bus.mjs", ["validate", TMP_SLUG])
    assert.notEqual(badVal.status, 0, "validate deveria rejeitar visual_change_interval_s=9.5")

    return `11/11 contratos + 8/8 estágios aprovados e rejeição de violação verificada`
  })

  // 9. Antigravity-First (14 agentes canônicos, sync OpenCode, workflows Python e PreToolUse hook)
  await test("T09: Estrutura Antigravity-First (.agents/agents, sync OpenCode, workflows e PreToolUse hook)", () => {
    const syncCheck = runNode("scripts/sync-opencode.mjs", ["--check"])
    assert.equal(syncCheck.status, 0, `OpenCode mirror fora de sincronia: ${syncCheck.stdout}`)

    // Valida workflow.json e presença dos scripts run_workflow
    for (const wf of ["produce-video", "trend-pitch"]) {
      const wfJson = JSON.parse(readFileSync(join(ROOT, ".agents/workflows", wf, "workflow.json"), "utf8"))
      assert.ok(wfJson.entry && existsSync(join(ROOT, ".agents/workflows", wf, wfJson.entry)), `Entry ausente em ${wf}`)
    }

    // Valida hook PreToolUse (allow normal, deny edge-tts comercial, deny escrita em core-ultra)
    const hookPath = join(ROOT, "scripts/antigravity-compliance-hook.mjs")
    const runHook = (payload) => spawnSync(process.execPath, [hookPath], { input: JSON.stringify(payload), encoding: "utf8" })

    const hAllow = runHook({ toolCall: { name: "run_command", args: { CommandLine: "node scripts/doctor.mjs" } } })
    assert.equal(JSON.parse(hAllow.stdout).decision, "allow")

    const hDenyTts = runHook({ toolCall: { name: "run_command", args: { CommandLine: "edge-tts --text teste --write-media a.mp3" } } })
    assert.equal(JSON.parse(hDenyTts.stdout).decision, "deny")

    const hDenyIso = runHook({ toolCall: { name: "write_file", args: { Path: "C:/Users/Christopher/Documents/core-ultra/AGENT_CORE.md" } } })
    assert.equal(JSON.parse(hDenyIso.stdout).decision, "deny")

    return "14 agentes SSOT + OpenCode sync + 2 workflows nativos + PreToolUse hook (allow/deny) validados"
  })

  if (!KEEP_TMP) {
    cleanTmp()
  }

  const passed = testResults.filter((t) => t.ok).length
  const failed = testResults.filter((t) => !t.ok).length
  console.log(`\n=== Motion Studio Enterprise Test Suite: ${passed}/${testResults.length} PASS, ${failed} FAIL ===`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error(err)
  if (!KEEP_TMP) cleanTmp()
  process.exit(1)
})
