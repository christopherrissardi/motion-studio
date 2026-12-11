#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Inter-Agent Communication Bus & Contract Validator
 * Gerencia delegações, handoffs, críticas, vetos, revisões, aprovações e validação de schemas
 * entre os 14 agentes definidos em studio/org/company.json.
 *
 * Uso:
 *   node scripts/studio-bus.mjs init <slug> [--title "..."] [--mode commercial|experimental]
 *   node scripts/studio-bus.mjs post <slug> --from <agent> --to <agent|all> --type <type> [--stage <stage>] [--artifact <relpath>] [--resolves <msg_id>] --summary "..."
 *   node scripts/studio-bus.mjs status <slug>
 *   node scripts/studio-bus.mjs validate <slug> [--strict-all]
 *   node scripts/studio-bus.mjs org
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const COMPANY_PATH = join(ROOT, "studio/org/company.json")
const CONTRACTS_PATH = join(ROOT, "studio/schemas/contracts.json")

function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"))
}

function getArg(argv, flag, fallback = null) {
  const idx = argv.indexOf(flag)
  if (idx < 0 || idx + 1 >= argv.length) return fallback
  return argv[idx + 1]
}

function hasFlag(argv, flag) {
  return argv.includes(flag)
}

function loadBus(busPath) {
  if (!existsSync(busPath)) return []
  return readFileSync(busPath, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l))
}

function resolveProdDir(slugOrPath) {
  if (existsSync(slugOrPath) && (slugOrPath.includes("/") || slugOrPath.includes("\\"))) {
    return resolve(slugOrPath)
  }
  return join(ROOT, "productions", slugOrPath)
}

function computeState(messages, company, meta) {
  const openVetos = new Map()
  const resolvedVetos = new Set()
  const stageApprovals = {}
  const activeAgents = new Set()
  const messageCounts = {}

  for (const m of messages) {
    activeAgents.add(m.from)
    if (m.to && m.to !== "all") activeAgents.add(m.to)
    messageCounts[m.type] = (messageCounts[m.type] || 0) + 1

    if (m.type === "veto") {
      openVetos.set(m.id, m)
    }
    if ((m.type === "approve" || m.type === "revision") && m.resolves) {
      if (m.type === "approve" && openVetos.has(m.resolves)) {
        openVetos.delete(m.resolves)
        resolvedVetos.add(m.resolves)
      }
    }
    if (m.type === "approve" && m.stage) {
      stageApprovals[m.stage] = {
        approved_by: m.from,
        at: m.timestamp,
        message_id: m.id,
        artifact: m.artifact || null,
      }
    }
  }

  return {
    slug: meta.slug,
    title: meta.title,
    mode: meta.mode,
    created_at: meta.created_at,
    updated_at: new Date().toISOString(),
    total_messages: messages.length,
    participating_agents: [...activeAgents].sort(),
    message_counts: messageCounts,
    open_vetos: [...openVetos.values()].map((v) => ({
      id: v.id,
      from: v.from,
      to: v.to,
      stage: v.stage,
      summary: v.summary,
    })),
    resolved_veto_ids: [...resolvedVetos],
    stage_approvals: stageApprovals,
    stages_total: company.workflow_stages.length,
    stages_approved: Object.keys(stageApprovals).length,
  }
}

function validateContract(artifactName, data, spec) {
  const errors = []
  if (spec.is_array_or_object_with_scenes) {
    const scenes = Array.isArray(data) ? data : data?.scenes
    if (!Array.isArray(scenes) || scenes.length === 0) {
      errors.push(`${artifactName}: deve ser array de cenas ou objeto com scenes[] não vazio`)
      return errors
    }
    scenes.forEach((sc, idx) => {
      for (const k of spec.scene_required_keys || []) {
        if (sc?.[k] === undefined || sc?.[k] === null || sc?.[k] === "") {
          errors.push(`${artifactName}[${idx}]: campo obrigatório ausente '${k}'`)
        }
      }
      if (typeof sc.start_s === "number" && typeof sc.end_s === "number" && sc.end_s <= sc.start_s) {
        errors.push(`${artifactName}[${idx}]: end_s (${sc.end_s}) deve ser > start_s (${sc.start_s})`)
      }
    })
    return errors
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    errors.push(`${artifactName}: raiz deve ser um objeto JSON`)
    return errors
  }

  for (const k of spec.required_keys || []) {
    if (data[k] === undefined || data[k] === null || data[k] === "") {
      errors.push(`${artifactName}: campo obrigatório ausente '${k}'`)
    }
  }

  for (const [k, minLen] of Object.entries(spec.min_array_lengths || {})) {
    if (!Array.isArray(data[k]) || data[k].length < minLen) {
      errors.push(`${artifactName}: '${k}' precisa ser array com >= ${minLen} itens`)
    }
  }

  for (const [k, bounds] of Object.entries(spec.numeric_bounds || {})) {
    const val = data[k]
    if (typeof val !== "number" || Number.isNaN(val)) {
      errors.push(`${artifactName}: '${k}' deve ser numérico`)
    } else {
      if (bounds.min !== undefined && val < bounds.min) {
        errors.push(`${artifactName}: '${k}' (${val}) abaixo do mínimo (${bounds.min})`)
      }
      if (bounds.max !== undefined && val > bounds.max) {
        errors.push(`${artifactName}: '${k}' (${val}) acima do máximo (${bounds.max})`)
      }
    }
  }

  return errors
}

function cmdInit(argv, company) {
  const slug = argv[0]
  if (!slug) {
    console.error("Uso: node scripts/studio-bus.mjs init <slug> [--title '...'] [--mode commercial|experimental]")
    process.exit(2)
  }
  const title = getArg(argv, "--title", slug)
  const mode = getArg(argv, "--mode", "commercial")
  const prodDir = resolveProdDir(slug)

  for (const sub of ["comms", "src", "src/vfx", "audio", "audio/sfx", "out", "out/social"]) {
    mkdirSync(join(prodDir, sub), { recursive: true })
  }

  const meta = {
    slug,
    title,
    mode,
    created_at: new Date().toISOString(),
  }
  const busPath = join(prodDir, "comms/studio-bus.jsonl")
  const statePath = join(prodDir, "comms/state.json")

  if (!existsSync(busPath)) {
    const initMsg = {
      id: "MSG-0001",
      timestamp: new Date().toISOString(),
      from: "director",
      to: "producer-ops",
      type: "delegate",
      stage: "01_intelligence",
      artifact: null,
      resolves: null,
      summary: `Produção '${title}' inicializada em modo '${mode}'. Acionar Inteligência e Growth.`,
    }
    writeFileSync(busPath, JSON.stringify(initMsg) + "\n", "utf8")
  }

  const messages = loadBus(busPath)
  const state = computeState(messages, company, meta)
  writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n", "utf8")

  console.log(JSON.stringify({ ok: true, prod_dir: prodDir, state }, null, 2))
}

function cmdPost(argv, company) {
  const slug = argv[0]
  const from = getArg(argv, "--from")
  const to = getArg(argv, "--to")
  const type = getArg(argv, "--type")
  const stage = getArg(argv, "--stage", null)
  const artifact = getArg(argv, "--artifact", null)
  const resolves = getArg(argv, "--resolves", null)
  const summary = getArg(argv, "--summary")

  if (!slug || !from || !to || !type || !summary) {
    console.error("Uso: node scripts/studio-bus.mjs post <slug> --from <agent> --to <agent|all> --type <type> --summary '...'")
    process.exit(2)
  }

  const agentMap = new Map(company.agents.map((a) => [a.id, a]))
  if (!agentMap.has(from)) {
    console.error(`Agente remetente inválido: '${from}'`)
    process.exit(1)
  }
  if (to !== "all" && !agentMap.has(to)) {
    console.error(`Agente destinatário inválido: '${to}'`)
    process.exit(1)
  }
  if (!company.message_types.includes(type)) {
    console.error(`Tipo de mensagem inválido: '${type}'. Válidos: ${company.message_types.join(", ")}`)
    process.exit(1)
  }

  const sender = agentMap.get(from)

  // Regras de governança corporativa
  if (type === "delegate" && to !== "all") {
    if (!sender.can_delegate_to.includes(to)) {
      console.error(`AUTHORITY_DENIED: '${from}' não tem autoridade para delegar para '${to}'. Permitido: [${sender.can_delegate_to.join(", ")}]`)
      process.exit(1)
    }
  }
  if (type === "veto" && !sender.veto_power) {
    console.error(`VETO_DENIED: '${from}' não possui poder de veto hard. Use '--type critique' ou escale para seu Head/Auditor.`)
    process.exit(1)
  }

  const prodDir = resolveProdDir(slug)
  const busPath = join(prodDir, "comms/studio-bus.jsonl")
  const statePath = join(prodDir, "comms/state.json")
  if (!existsSync(busPath)) {
    console.error(`Produção não inicializada (${busPath} ausente). Execute 'init' primeiro.`)
    process.exit(1)
  }

  if (artifact && !existsSync(join(prodDir, artifact))) {
    console.error(`ARTIFACT_MISSING: artefato referenciado não existe em ${join(prodDir, artifact)}`)
    process.exit(1)
  }

  const messages = loadBus(busPath)
  const nextNum = messages.length + 1
  const msg = {
    id: `MSG-${String(nextNum).padStart(4, "0")}`,
    timestamp: new Date().toISOString(),
    from,
    to,
    type,
    stage,
    artifact,
    resolves,
    summary,
  }

  appendFileSync(busPath, JSON.stringify(msg) + "\n", "utf8")
  messages.push(msg)

  const prevState = existsSync(statePath) ? loadJson(statePath) : { slug, title: slug, mode: "commercial", created_at: msg.timestamp }
  const nextState = computeState(messages, company, prevState)
  writeFileSync(statePath, JSON.stringify(nextState, null, 2) + "\n", "utf8")

  console.log(JSON.stringify({ ok: true, message: msg, open_vetos: nextState.open_vetos.length }, null, 2))
}

function cmdStatus(argv, company) {
  const slug = argv[0]
  if (!slug) {
    console.error("Uso: node scripts/studio-bus.mjs status <slug>")
    process.exit(2)
  }
  const prodDir = resolveProdDir(slug)
  const busPath = join(prodDir, "comms/studio-bus.jsonl")
  const statePath = join(prodDir, "comms/state.json")
  if (!existsSync(busPath)) {
    console.error(`Bus não encontrado em ${busPath}`)
    process.exit(1)
  }
  const messages = loadBus(busPath)
  const prevState = existsSync(statePath) ? loadJson(statePath) : { slug, title: slug, mode: "commercial", created_at: new Date().toISOString() }
  const state = computeState(messages, company, prevState)
  console.log(JSON.stringify(state, null, 2))
}

function cmdValidate(argv, company, contracts) {
  const slug = argv[0]
  if (!slug) {
    console.error("Uso: node scripts/studio-bus.mjs validate <slug> [--strict-all]")
    process.exit(2)
  }
  const strictAll = hasFlag(argv, "--strict-all")
  const prodDir = resolveProdDir(slug)
  const busPath = join(prodDir, "comms/studio-bus.jsonl")
  const statePath = join(prodDir, "comms/state.json")

  const errors = []
  const checkedArtifacts = []

  if (!existsSync(busPath)) {
    errors.push("comms/studio-bus.jsonl ausente (produção não passou pelo protocolo inter-agentes)")
  } else {
    const messages = loadBus(busPath)
    const prevState = existsSync(statePath) ? loadJson(statePath) : { slug, title: slug, mode: "commercial", created_at: new Date().toISOString() }
    const state = computeState(messages, company, prevState)
    if (state.open_vetos.length > 0) {
      for (const v of state.open_vetos) {
        errors.push(`OPEN_VETO ${v.id} (${v.from} -> ${v.to}): ${v.summary}`)
      }
    }
    if (strictAll) {
      for (const st of company.workflow_stages) {
        if (!state.stage_approvals[st.id]) {
          errors.push(`STAGE_UNAPPROVED: estágio '${st.id}' sem aprovação registrada no bus`)
        }
      }
    }
  }

  for (const mdFile of ["brief.md", "script.md", "credits.md"]) {
    const p = join(prodDir, mdFile)
    if (existsSync(p)) {
      const content = readFileSync(p, "utf8").trim()
      if (content.length < 30) errors.push(`${mdFile}: conteúdo muito curto (< 30 chars)`)
      checkedArtifacts.push(mdFile)
    } else if (strictAll) {
      errors.push(`${mdFile}: arquivo obrigatório ausente`)
    }
  }

  for (const [relPath, spec] of Object.entries(contracts.contracts)) {
    const full = join(prodDir, relPath)
    if (!existsSync(full)) {
      if (strictAll) errors.push(`${relPath}: contrato obrigatório ausente`)
      continue
    }
    try {
      const data = loadJson(full)
      const errs = validateContract(relPath, data, spec)
      errors.push(...errs)
      checkedArtifacts.push(relPath)
    } catch (err) {
      errors.push(`${relPath}: JSON inválido (${err.message})`)
    }
  }

  const origPath = join(prodDir, "originality-report.json")
  if (existsSync(origPath)) {
    try {
      const orig = loadJson(origPath)
      if (orig.verdict !== "PASS") {
        errors.push(`originality-report.json: verdict é '${orig.verdict}' (esperado PASS)`)
      }
    } catch {}
  }

  const report = {
    slug,
    strict_all: strictAll,
    checked_artifacts: checkedArtifacts,
    error_count: errors.length,
    errors,
    pass: errors.length === 0,
  }
  console.log(JSON.stringify(report, null, 2))
  process.exit(report.pass ? 0 : 1)
}

function main() {
  const company = loadJson(COMPANY_PATH)
  const contracts = loadJson(CONTRACTS_PATH)
  const [cmd, ...rest] = process.argv.slice(2)

  if (cmd === "init") return cmdInit(rest, company)
  if (cmd === "post") return cmdPost(rest, company)
  if (cmd === "status") return cmdStatus(rest, company)
  if (cmd === "validate") return cmdValidate(rest, company, contracts)
  if (cmd === "org") {
    console.log(JSON.stringify({
      company: company.company,
      version: company.version,
      departments: company.departments.length,
      agents: company.agents.map((a) => ({ id: a.id, title: a.title, department: a.department, veto_power: a.veto_power })),
      workflow_stages: company.workflow_stages.map((s) => s.id),
    }, null, 2))
    return
  }

  console.error("Comandos válidos: init | post | status | validate | org")
  process.exit(2)
}

main()
