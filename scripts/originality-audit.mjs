#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Zero-Plagiarism, Anti-Repetition & Monetization Compliance Auditor
 * Verifica:
 *   1. Sobreposição de n-grams (5-grams) e sentenças exatas entre script.md e research-dossier.json (Zero Plágio)
 *   2. Sobreposição interna contra produções anteriores em productions/* (Anti-Conteúdo Repetitivo / YouTube Inauthentic Content)
 *   3. Licenciamento comercial em audio-plan.json e credits.md (bloqueia edge-tts, NC, ND em modo commercial)
 *   4. Transparência AIGC (aigc_disclosure_required)
 *
 * Uso:
 *   node scripts/originality-audit.mjs productions/<slug> [--mode commercial|experimental] [--max-source 0.12] [--max-internal 0.18]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { basename, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")

function getArg(argv, flag, fallback = null) {
  const idx = argv.indexOf(flag)
  if (idx < 0 || idx + 1 >= argv.length) return fallback
  return argv[idx + 1]
}

function normalizeText(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function tokenize(raw) {
  const norm = normalizeText(raw)
  return norm ? norm.split(" ") : []
}

function ngrams(tokens, n = 5) {
  const set = new Set()
  if (tokens.length < n) return set
  for (let i = 0; i <= tokens.length - n; i++) {
    set.add(tokens.slice(i, i + n).join(" "))
  }
  return set
}

function overlapRatio(targetSet, refSet) {
  if (targetSet.size === 0 || refSet.size === 0) return { ratio: 0, matched: [] }
  const matched = []
  for (const g of targetSet) {
    if (refSet.has(g)) matched.push(g)
  }
  return {
    ratio: Number((matched.length / targetSet.size).toFixed(4)),
    matched: matched.slice(0, 8),
  }
}

function extractSentences(raw) {
  return String(raw || "")
    .split(/[.!?\n]+/)
    .map((s) => normalizeText(s))
    .filter((s) => s.split(" ").length >= 7)
}

function auditLicenses(prodDir, commercialMode) {
  const issues = []
  const creditsPath = join(prodDir, "credits.md")
  const audioPlanPath = join(prodDir, "audio-plan.json")
  let aigcDisclosureRequired = false

  if (!existsSync(creditsPath)) {
    if (commercialMode) {
      issues.push({
        severity: "VETO",
        code: "MISSING_CREDITS_FILE",
        detail: "credits.md ausente — obrigatório em modo comercial para rastrear licenças de voz, trilha e SFX.",
      })
    }
  } else {
    const credits = readFileSync(creditsPath, "utf8")
    const low = credits.toLowerCase()
    if (commercialMode) {
      if (/\bcc[-\s]?by[-\s]?nc\b|\bnon[-\s]?commercial\b|\ball rights reserved\b/.test(low)) {
        issues.push({
          severity: "VETO",
          code: "NON_COMMERCIAL_LICENSE_IN_CREDITS",
          detail: "Licença não-comercial (CC-BY-NC / All Rights Reserved) detectada em credits.md.",
        })
      }
      if (/\bcc[-\s]?by[-\s]?nd\b|\bno[-\s]?derivatives\b/.test(low)) {
        issues.push({
          severity: "VETO",
          code: "NO_DERIVATIVES_LICENSE",
          detail: "Licença No-Derivatives (CC-BY-ND) detectada em credits.md — incompatível com remix/edição de vídeo.",
        })
      }
      if (/\bedge-tts\b|\bedge_tts\b/.test(low)) {
        issues.push({
          severity: "VETO",
          code: "FORBIDDEN_COMMERCIAL_TTS",
          detail: "edge-tts detectado em credits.md — proibido em modo comercial (viola ToS da Microsoft). Use Kokoro-82M (Apache 2.0).",
        })
      }
    }
  }

  if (existsSync(audioPlanPath)) {
    try {
      const plan = JSON.parse(readFileSync(audioPlanPath, "utf8"))
      const engine = String(plan.voice_engine || "").toLowerCase()
      if (commercialMode && (engine.includes("edge-tts") || engine.includes("edge_tts") || plan.commercial_license_ok === false)) {
        issues.push({
          severity: "VETO",
          code: "NON_COMMERCIAL_VOICE_ENGINE",
          detail: `voice_engine='${plan.voice_engine}' ou commercial_license_ok=false em audio-plan.json. Use kokoro-82m (Apache 2.0) ou voz humana licenciada.`,
        })
      }
      if (engine.includes("kokoro") || engine.includes("tts") || engine.includes("synthetic") || engine.includes("ai")) {
        aigcDisclosureRequired = true
      }
    } catch (err) {
      issues.push({ severity: "VETO", code: "INVALID_AUDIO_PLAN", detail: err.message })
    }
  }

  // Varre src/ em busca de import acidental de edge_tts em modo comercial
  const srcDir = join(prodDir, "src")
  if (commercialMode && existsSync(srcDir)) {
    const stack = [srcDir]
    while (stack.length) {
      const dir = stack.pop()
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) {
          if (entry.name !== "__pycache__" && entry.name !== "node_modules") stack.push(full)
        } else if (/\.(py|ts|tsx|js|mjs)$/.test(entry.name)) {
          const code = readFileSync(full, "utf8")
          if (/\bimport\s+edge_tts\b|\bfrom\s+edge_tts\b/.test(code)) {
            issues.push({
              severity: "VETO",
              code: "EDGE_TTS_IN_SOURCE_CODE",
              detail: `Import de edge_tts encontrado em ${entry.name} durante produção comercial.`,
            })
          }
        }
      }
    }
  }

  return { issues, aigcDisclosureRequired }
}

function main() {
  const argv = process.argv.slice(2)
  const targetArg = argv.find((a) => !a.startsWith("--"))
  if (!targetArg) {
    console.error("Uso: node scripts/originality-audit.mjs productions/<slug> [--mode commercial|experimental]")
    process.exit(2)
  }

  const prodDir = existsSync(targetArg) ? resolve(targetArg) : join(ROOT, "productions", targetArg)
  const slug = basename(prodDir)
  const mode = getArg(argv, "--mode", "commercial")
  const commercialMode = mode === "commercial"
  const maxSourceThreshold = Number(getArg(argv, "--max-source", "0.12"))
  const maxInternalThreshold = Number(getArg(argv, "--max-internal", "0.18"))

  const scriptPath = join(prodDir, "script.md")
  if (!existsSync(scriptPath)) {
    console.error(`script.md não encontrado em ${scriptPath}`)
    process.exit(1)
  }

  const scriptRaw = readFileSync(scriptPath, "utf8")
  const scriptTokens = tokenize(scriptRaw)
  const script5Grams = ngrams(scriptTokens, 5)
  const scriptSentences = new Set(extractSentences(scriptRaw))

  const issues = []
  let maxSourceOverlap = 0
  const sourceMatches = []

  // 1. Checagem contra fontes em research-dossier.json
  const dossierPath = join(prodDir, "research-dossier.json")
  if (existsSync(dossierPath)) {
    const dossier = JSON.parse(readFileSync(dossierPath, "utf8"))
    const refBlocks = []
    for (const s of dossier.sources || []) {
      refBlocks.push({ label: s.title || s.source || "source", text: `${s.title || ""} ${s.excerpt || ""}` })
    }
    for (const f of dossier.verified_facts || []) {
      if (typeof f === "string") refBlocks.push({ label: "verified_fact", text: f })
      else refBlocks.push({ label: f.source || "verified_fact", text: f.claim || "" })
    }

    for (const ref of refBlocks) {
      const refGrams = ngrams(tokenize(ref.text), 5)
      const { ratio, matched } = overlapRatio(script5Grams, refGrams)
      if (ratio > maxSourceOverlap) maxSourceOverlap = ratio
      if (ratio > maxSourceThreshold) {
        sourceMatches.push({ source: ref.label, overlap: ratio, sample_ngrams: matched })
      }
      for (const sent of extractSentences(ref.text)) {
        if (scriptSentences.has(sent)) {
          issues.push({
            severity: "VETO",
            code: "VERBATIM_SENTENCE_COPY",
            detail: `Sentença copiada literalmente de '${ref.label}': "${sent.slice(0, 120)}"`,
          })
        }
      }
    }

    if (maxSourceOverlap > maxSourceThreshold) {
      issues.push({
        severity: "VETO",
        code: "HIGH_SOURCE_OVERLAP",
        detail: `Sobreposição de 5-grams com fontes (${(maxSourceOverlap * 100).toFixed(1)}%) excede o limite (${(maxSourceThreshold * 100).toFixed(1)}%). Reescreva com síntese autoral.`,
      })
    }
  } else {
    issues.push({
      severity: "WARN",
      code: "NO_RESEARCH_DOSSIER",
      detail: "research-dossier.json ausente — não foi possível auditar sobreposição contra fontes externas.",
    })
  }

  // 2. Checagem anti-repetição contra outras produções do estúdio
  let maxInternalOverlap = 0
  let closestProduction = null
  const prodsRoot = join(ROOT, "productions")
  if (existsSync(prodsRoot)) {
    for (const entry of readdirSync(prodsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === slug || entry.name.startsWith("_")) continue
      const otherScript = join(prodsRoot, entry.name, "script.md")
      if (!existsSync(otherScript)) continue
      const otherGrams = ngrams(tokenize(readFileSync(otherScript, "utf8")), 5)
      const { ratio } = overlapRatio(script5Grams, otherGrams)
      if (ratio > maxInternalOverlap) {
        maxInternalOverlap = ratio
        closestProduction = entry.name
      }
    }
    if (maxInternalOverlap > maxInternalThreshold) {
      issues.push({
        severity: "VETO",
        code: "REPETITIVE_INTERNAL_CONTENT",
        detail: `Sobreposição interna de ${(maxInternalOverlap * 100).toFixed(1)}% com '${closestProduction}' (limite ${(maxInternalThreshold * 100).toFixed(1)}%). Risco de política Inauthentic/Repetitive Content.`,
      })
    }
  }

  // 3. Auditoria de licenças comerciais e AIGC disclosure
  const lic = auditLicenses(prodDir, commercialMode)
  issues.push(...lic.issues)

  const hasVeto = issues.some((i) => i.severity === "VETO")
  const report = {
    slug,
    audited_at: new Date().toISOString(),
    commercial_mode: commercialMode,
    script_word_count: scriptTokens.length,
    max_source_overlap: maxSourceOverlap,
    source_overlap_limit: maxSourceThreshold,
    max_internal_overlap: maxInternalOverlap,
    internal_overlap_limit: maxInternalThreshold,
    closest_internal_production: closestProduction,
    source_matches: sourceMatches,
    license_audit_pass: !lic.issues.some((i) => i.severity === "VETO"),
    aigc_disclosure_required: lic.aigcDisclosureRequired,
    issues,
    verdict: hasVeto ? "VETO" : "PASS",
  }

  const outPath = join(prodDir, "originality-report.json")
  writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8")
  console.log(JSON.stringify(report, null, 2))
  process.exit(hasVeto ? 1 : 0)
}

main()
