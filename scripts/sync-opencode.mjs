#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Antigravity-First -> OpenCode Sync
 * Mantém `.agents/agents/*.md` como Fonte Única de Verdade (Antigravity 1ª classe)
 * e gera/sincroniza `.opencode/agent/*.md` como 2ª opção compatível com OpenCode.
 *
 * Uso: node scripts/sync-opencode.mjs [--check]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const AGY_DIR = join(ROOT, ".agents/agents")
const OC_DIR = join(ROOT, ".opencode/agent")
const CHECK_ONLY = process.argv.includes("--check")

function buildOpenCodeMirror(fileName, content) {
  const banner = `<!-- Synced automatically from .agents/agents/${fileName} (Antigravity SSOT). Run: npm run sync:opencode -->\n`
  if (content.startsWith("---")) {
    const endIdx = content.indexOf("\n---", 3)
    if (endIdx > 0) {
      const insertAt = endIdx + 4
      return content.slice(0, insertAt) + "\n" + banner + content.slice(insertAt).replace(/^\r?\n/, "\n")
    }
  }
  return banner + content
}

function main() {
  if (!existsSync(AGY_DIR)) {
    console.error(`Diretório canônico ausente: ${AGY_DIR}`)
    process.exit(1)
  }
  mkdirSync(OC_DIR, { recursive: true })

  const agyFiles = readdirSync(AGY_DIR).filter((f) => f.endsWith(".md")).sort()
  const ocFiles = readdirSync(OC_DIR).filter((f) => f.endsWith(".md")).sort()

  const drift = []
  let written = 0

  for (const f of agyFiles) {
    const src = readFileSync(join(AGY_DIR, f), "utf8")
    const expected = buildOpenCodeMirror(f, src)
    const dstPath = join(OC_DIR, f)
    const current = existsSync(dstPath) ? readFileSync(dstPath, "utf8") : null
    if (current !== expected) {
      if (CHECK_ONLY) {
        drift.push(`out-of-sync:${f}`)
      } else {
        writeFileSync(dstPath, expected, "utf8")
        written++
      }
    }
  }

  // Remove espelhos órfãos no OpenCode que não existem na SSOT Antigravity
  for (const f of ocFiles) {
    if (!agyFiles.includes(f)) {
      if (CHECK_ONLY) {
        drift.push(`orphan-in-opencode:${f}`)
      } else {
        unlinkSync(join(OC_DIR, f))
        written++
      }
    }
  }

  const result = {
    ok: drift.length === 0,
    mode: CHECK_ONLY ? "check" : "sync",
    canonical_source: ".agents/agents/",
    secondary_target: ".opencode/agent/",
    agent_count: agyFiles.length,
    written,
    drift,
  }
  console.log(JSON.stringify(result, null, 2))
  process.exit(drift.length === 0 ? 0 : 1)
}

main()
