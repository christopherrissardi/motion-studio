#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Doctor v2.0
 * Verificação Completa do Ambiente, Harness, Organograma (14 Agentes), 28 Skills,
 * Runtimes Node/Python (Remotion + Kokoro-82M + librosa + Manim + WhisperX), FFmpeg & MCPs.
 *
 * Uso: node scripts/doctor.mjs
 */
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const results = []

function check(name, ok, detail, optional = false) {
  results.push({ name, status: ok ? "PASS" : optional ? "WARN" : "FAIL", detail })
}

function stripJsonc(raw) {
  let out = ""
  let inStr = false
  let esc = false
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    const next = raw[i + 1]
    if (inStr) {
      out += ch
      if (esc) esc = false
      else if (ch === "\\") esc = true
      else if (ch === '"') inStr = false
    } else if (ch === '"') {
      inStr = true
      out += ch
    } else if (ch === "/" && next === "/") {
      while (i < raw.length && raw[i] !== "\n") i++
      out += "\n"
    } else if (ch === "/" && next === "*") {
      i += 2
      while (i < raw.length && !(raw[i] === "*" && raw[i + 1] === "/")) i++
      i++
    } else {
      out += ch
    }
  }
  return out
}

// 1. Harness docs & size ceiling
for (const f of ["STUDIO_CORE.md", "GEMINI.md", "AGENTS.md"]) {
  const p = join(ROOT, f)
  const exists = existsSync(p)
  const bytes = exists ? statSync(p).size : 0
  const ok = exists && (f !== "GEMINI.md" || bytes <= 22000)
  check(`harness:${f}`, ok, exists ? `${bytes} bytes` : "MISSING")
}

// 2. Config & Org JSONs
for (const rel of [
  "opencode.jsonc",
  "package.json",
  "studio/org/company.json",
  "studio/schemas/contracts.json",
  ".agents/plugins/motion-studio/plugin.json",
  ".agents/plugins/motion-studio/mcp_config.json",
  ".agents/plugins/motion-studio/hooks.json",
  ".agents/workflows/produce-video/workflow.json",
  ".agents/workflows/trend-pitch/workflow.json",
]) {
  const p = join(ROOT, rel)
  try {
    const raw = readFileSync(p, "utf8")
    JSON.parse(rel.endsWith(".jsonc") ? stripJsonc(raw) : raw)
    check(`config:${rel}`, true, "valid JSON")
  } catch (err) {
    check(`config:${rel}`, false, err.message)
  }
}

// 3. Skills (.agents/skills/*/SKILL.md)
const skillsDir = join(ROOT, ".agents/skills")
const skillDirs = existsSync(skillsDir)
  ? readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : []
const invalidSkills = []
for (const s of skillDirs) {
  const p = join(skillsDir, s, "SKILL.md")
  if (!existsSync(p)) {
    invalidSkills.push(`${s}(no SKILL.md)`)
    continue
  }
  const txt = readFileSync(p, "utf8")
  if (!txt.startsWith("---") || !txt.includes("name:") || !txt.includes("description:")) {
    invalidSkills.push(`${s}(invalid frontmatter)`)
  }
}
check(
  "skills:catalog",
  skillDirs.length >= 28 && invalidSkills.length === 0,
  `${skillDirs.length} skills${invalidSkills.length ? ` | invalid: ${invalidSkills.join(", ")}` : ""}`,
)

// 4. Antigravity-First Agents (.agents/agents/) & OpenCode mirror (.opencode/agent/) parity
const agyAgentDir = join(ROOT, ".agents/agents")
const ocAgentDir = join(ROOT, ".opencode/agent")
const agyAgents = existsSync(agyAgentDir) ? readdirSync(agyAgentDir).filter((f) => f.endsWith(".md")).map((f) => f.replace(".md", "")).sort() : []
const ocAgents = existsSync(ocAgentDir) ? readdirSync(ocAgentDir).filter((f) => f.endsWith(".md")).map((f) => f.replace(".md", "")).sort() : []
try {
  const company = JSON.parse(readFileSync(join(ROOT, "studio/org/company.json"), "utf8"))
  const orgIds = company.agents.map((a) => a.id).sort()
  const missingAgy = orgIds.filter((id) => !agyAgents.includes(id))
  const missingOc = orgIds.filter((id) => !ocAgents.includes(id))
  check(
    "antigravity:agents",
    agyAgents.length >= 14 && missingAgy.length === 0,
    missingAgy.length === 0 ? `${agyAgents.length}/${orgIds.length} canonical agents in .agents/agents/` : `missing: ${missingAgy.join(", ")}`,
  )
  const syncCheck = spawnSync(process.execPath, [join(ROOT, "scripts/sync-opencode.mjs"), "--check"], { encoding: "utf8" })
  check(
    "opencode:agents-sync",
    missingOc.length === 0 && syncCheck.status === 0,
    syncCheck.status === 0 ? `${ocAgents.length}/${orgIds.length} OpenCode mirrors in sync` : `out of sync (run npm run sync:opencode)`,
  )
} catch (err) {
  check("antigravity:agents", false, err.message)
}

// 4b. Antigravity Native Workflows & Compliance Hook
const workflows = [
  ".agents/workflows/produce-video/produce_video.py",
  ".agents/workflows/trend-pitch/trend_pitch.py",
]
const missingWf = workflows.filter((w) => !existsSync(join(ROOT, w)))
check("antigravity:workflows", missingWf.length === 0, missingWf.length === 0 ? `${workflows.length}/${workflows.length} native run_workflow scripts ready` : `missing: ${missingWf.join(", ")}`)

const hookScript = join(ROOT, "scripts/antigravity-compliance-hook.mjs")
if (existsSync(hookScript)) {
  const probeAllow = spawnSync(process.execPath, [hookScript], {
    input: JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: "npm run doctor" } } }),
    encoding: "utf8",
  })
  const probeDeny = spawnSync(process.execPath, [hookScript], {
    input: JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: "edge-tts --text hi --write-media a.mp3" } } }),
    encoding: "utf8",
  })
  const okAllow = probeAllow.status === 0 && probeAllow.stdout.includes('"allow"')
  const okDeny = probeDeny.status === 0 && probeDeny.stdout.includes('"deny"')
  check("antigravity:hook", okAllow && okDeny, okAllow && okDeny ? "PreToolUse guard active (isolation + commercial TTS)" : "hook check failed")
} else {
  check("antigravity:hook", false, "missing scripts/antigravity-compliance-hook.mjs")
}

// 5. Enterprise CLI Scripts
const requiredScripts = [
  "scripts/studio-bus.mjs",
  "scripts/trend-radar.mjs",
  "scripts/originality-audit.mjs",
  "scripts/sfx-synth.py",
  "scripts/tts-kokoro.py",
  "scripts/render-qa.mjs",
  "scripts/openverse-search.mjs",
  "scripts/audio-analyze.py",
]
const missingScripts = requiredScripts.filter((s) => !existsSync(join(ROOT, s)))
check("enterprise:scripts", missingScripts.length === 0, missingScripts.length === 0 ? `${requiredScripts.length}/${requiredScripts.length} core scripts ready` : `missing: ${missingScripts.join(", ")}`)

// 6. Node dependencies (Remotion full suite + Three.js VFX + GSAP + Lottie)
const expectedNode = [
  "remotion",
  "@remotion/cli",
  "@remotion/three",
  "@remotion/captions",
  "@remotion/transitions",
  "@remotion/motion-blur",
  "@remotion/noise",
  "@remotion/shapes",
  "@remotion/paths",
  "@remotion/google-fonts",
  "@remotion/lottie",
  "three",
  "three.quarks",
  "@react-three/fiber",
  "@react-three/postprocessing",
  "tweakpane",
  "gsap",
  "lottie-web",
]
const missingNode = expectedNode.filter((pkg) => !existsSync(join(ROOT, "node_modules", ...pkg.split("/"))))
check("node:packages", missingNode.length === 0, missingNode.length === 0 ? `${expectedNode.length}/${expectedNode.length} installed` : `missing: ${missingNode.join(", ")}`)

// 7. FFmpeg & ffprobe (PATH ou fallback Remotion compositor)
const compositorDir = join(ROOT, "node_modules/@remotion/compositor-win32-x64-msvc")
function findBin(name) {
  if (spawnSync(name, ["-version"], { stdio: "ignore" }).status === 0) return name
  const bundled = join(compositorDir, `${name}.exe`)
  if (existsSync(bundled) && spawnSync(bundled, ["-version"], { stdio: "ignore" }).status === 0) return bundled
  return null
}
{
  const ff = findBin("ffmpeg")
  const fp = findBin("ffprobe")
  if (ff && fp) {
    const v = execFileSync(ff, ["-version"], { encoding: "utf8" }).split("\n")[0].trim()
    check("binary:ffmpeg+ffprobe", true, `${v} (ffprobe=${fp === "ffprobe" ? "PATH" : "remotion-bundled"})`)
  } else {
    check("binary:ffmpeg+ffprobe", false, `missing: ${!ff ? "ffmpeg " : ""}${!fp ? "ffprobe" : ""}`)
  }
}

// 8. Isolated Python 3.12 .venv (librosa, manim, whisperx, kokoro_onnx, scipy, soundfile)
const venvPy = join(ROOT, ".venv", "Scripts", "python.exe")
if (existsSync(venvPy)) {
  const r = spawnSync(
    venvPy,
    [
      "-c",
      "import sys, librosa, manim, whisperx, torch, kokoro_onnx, scipy, soundfile; print(f'py={sys.version.split()[0]} torch={torch.__version__} librosa={librosa.__version__} manim={manim.__version__} kokoro-onnx=OK')",
    ],
    { encoding: "utf8", timeout: 60000 },
  )
  check("python:.venv", r.status === 0, r.status === 0 ? r.stdout.trim() : (r.stderr || r.stdout || "import error").trim().slice(0, 220))
} else {
  check("python:.venv", false, "missing .venv/Scripts/python.exe (run uv sync)")
}

// 9. Kokoro-82M weights (Apache 2.0 commercial TTS)
const kokoroModel = join(ROOT, "tools/kokoro/kokoro-v1.0.onnx")
const kokoroVoices = join(ROOT, "tools/kokoro/voices-v1.0.bin")
check(
  "tts:kokoro-82m-weights",
  existsSync(kokoroModel) && existsSync(kokoroVoices),
  existsSync(kokoroModel) && existsSync(kokoroVoices)
    ? "kokoro-v1.0.onnx + voices-v1.0.bin ready (Apache 2.0)"
    : "not downloaded yet (run: uv run python scripts/tts-kokoro.py --download-models)",
  true,
)

// 10. FFmpeg MCP server stdio handshake
const mcpLauncher = join(ROOT, "scripts/ffmpeg-mcp-launcher.py")
if (existsSync(venvPy) && existsSync(mcpLauncher)) {
  const initMsg = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "doctor", version: "2.0" } } }) + "\n"
  const listMsg = JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n"
  const r = spawnSync(venvPy, [mcpLauncher], { input: initMsg + listMsg, encoding: "utf8", timeout: 15000 })
  const lines = (r.stdout || "").split(/\r?\n/).filter((l) => l.trim().startsWith("{"))
  let toolCount = 0
  for (const l of lines) {
    try {
      const msg = JSON.parse(l)
      if (msg.id === 2 && Array.isArray(msg.result?.tools)) toolCount = msg.result.tools.length
    } catch {}
  }
  check("mcp:ffmpeg-skill", toolCount > 0, toolCount > 0 ? `stdio OK (${toolCount} core tools advertised, 41 callable)` : `failed: ${(r.stderr || "").slice(0, 160)}`)
} else {
  check("mcp:ffmpeg-skill", false, "missing .venv or scripts/ffmpeg-mcp-launcher.py")
}

// 11. EffectCraft portable binary & MCP handshake
const ecCli = join(ROOT, "tools/effectcraft/effectcraft-0.26.0-windows-x64-portable/effectcraft-cli.exe")
if (existsSync(ecCli)) {
  const ver = spawnSync(ecCli, ["--version"], { encoding: "utf8", timeout: 10000 })
  check("binary:effectcraft", ver.status === 0, ver.status === 0 ? ver.stdout.trim() : "failed to run")
  const initMsg = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "doctor", version: "2.0" } } }) + "\n"
  const listMsg = JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n"
  const m = spawnSync(ecCli, ["mcp", "--empty", "--automation-read-root", ROOT, "--automation-write-root", join(ROOT, "productions")], { input: initMsg + listMsg, encoding: "utf8", timeout: 15000 })
  const lines = (m.stdout || "").split(/\r?\n/).filter((l) => l.trim().startsWith("{"))
  let ecTools = 0
  for (const l of lines) {
    try {
      const msg = JSON.parse(l)
      if (msg.id === 2 && Array.isArray(msg.result?.tools)) ecTools = msg.result.tools.length
    } catch {}
  }
  check("mcp:effectcraft", ecTools > 0, ecTools > 0 ? `stdio OK (${ecTools} MCP tools)` : `failed: ${(m.stderr || "").slice(0, 160)}`)
} else {
  check("binary:effectcraft", false, "not installed in tools/effectcraft/", true)
}

// 12. Optional Blender desktop
const bl = spawnSync("where", ["blender"], { encoding: "utf8" })
check("binary:blender (optional)", bl.status === 0, bl.status === 0 ? bl.stdout.trim() : "Blender desktop not installed (blender-director + 94 skills ready in vendor/blender-skills/)", true)

// Print report
let fails = 0
let warns = 0
for (const r of results) {
  const tag = r.status === "PASS" ? "[PASS]" : r.status === "WARN" ? "[WARN]" : "[FAIL]"
  if (r.status === "FAIL") fails++
  if (r.status === "WARN") warns++
  console.log(`${tag} ${r.name.padEnd(32)} ${r.detail}`)
}
console.log(`\nSummary: ${results.length - fails - warns} PASS, ${warns} WARN, ${fails} FAIL`)
process.exit(fails > 0 ? 1 : 0)
