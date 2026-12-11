#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Antigravity PreToolUse Compliance Hook
 * Contrato oficial Antigravity hooks.json (camelCase stdin/stdout):
 *   - Protege o isolamento do workspace (bloqueia edições/comandos em core-ultra, ~/.gemini/config, ~/.config/opencode)
 *   - Protege monetização comercial bloqueando uso de edge-tts via CLI (orienta Kokoro-82M Apache 2.0)
 *
 * Fail-safe: qualquer payload legítimo retorna {"decision":"allow"}.
 */
import { readFileSync } from "node:fs"

function readStdin() {
  try {
    return readFileSync(0, "utf8")
  } catch {
    return ""
  }
}

function respond(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n")
  process.exit(0)
}

function main() {
  const raw = readStdin().trim()
  if (!raw) return respond({ decision: "allow" })

  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    return respond({ decision: "allow" })
  }

  const toolName = String(payload?.toolCall?.name || "").toLowerCase()
  const args = payload?.toolCall?.args || {}
  const targetPath = String(args.Path || args.path || args.file_path || "")
  const cmdLine = String(args.CommandLine || args.command || "")

  // 1. Isolamento absoluto: nunca contaminar harness global core-ultra ou configs globais
  const forbiddenPaths = [
    /[/\\]core-ultra([/\\]|$)/i,
    /[/\\]\.gemini[/\\]config([/\\]|$)/i,
    /[/\\]\.config[/\\]opencode([/\\]|$)/i,
  ]
  if (["write_file", "edit_file", "multi_replace_file_content"].includes(toolName)) {
    for (const rx of forbiddenPaths) {
      if (rx.test(targetPath)) {
        return respond({
          decision: "deny",
          reason: `Motion Studio isolation guard: proibido modificar '${targetPath}' a partir do workspace motion-studio.`,
        })
      }
    }
  }

  // 2. Proteção de monetização comercial em run_command
  if (toolName === "run_command") {
    for (const rx of forbiddenPaths) {
      if (rx.test(cmdLine) && /(>|>>|Set-Content|Out-File|Remove-Item|rm\s|mv\s|cp\s|Copy-Item|Move-Item|git\s+(commit|push))/i.test(cmdLine)) {
        return respond({
          decision: "deny",
          reason: "Motion Studio isolation guard: comandos de escrita/git fora do workspace motion-studio são bloqueados.",
        })
      }
    }

    // Bloqueia execução direta do CLI edge-tts (viola ToS comercial), salvo quando explicitamente marcado --allow-noncommercial
    if (/(^|[;\s|&])edge-tts(\s|$)|python[^\n]*-m\s+edge_tts/i.test(cmdLine) && !/--allow-noncommercial/i.test(cmdLine)) {
      return respond({
        decision: "deny",
        reason: "Motion Studio commercial guard: 'edge-tts' viola ToS comercial para canais monetizados. Use Kokoro-82M (Apache 2.0): 'uv run python scripts/tts-kokoro.py'.",
      })
    }
  }

  return respond({ decision: "allow" })
}

main()
