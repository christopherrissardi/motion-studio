#!/usr/bin/env node
/**
 * Motion Studio — Openverse CC Media Search & Downloader
 * API oficial WordPress Openverse: https://api.openverse.org/v1/
 *
 * Uso:
 *   node scripts/openverse-search.mjs --type audio --q "ambient synth" --license cc0,by --limit 5
 *   node scripts/openverse-search.mjs --type images --q "minimal architecture" --download 1 --out-dir productions/demo/assets --credits productions/demo/credits.md
 */
import { mkdirSync, writeFileSync, appendFileSync, existsSync } from "node:fs"
import { join, extname } from "node:path"

function parseArgs(argv) {
  const out = { type: "audio", q: "", license: "cc0,pdm,by", limit: 5, download: null, outDir: ".", credits: null }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--type") out.type = argv[++i]
    else if (a === "--q" || a === "--query") out.q = argv[++i]
    else if (a === "--license") out.license = argv[++i]
    else if (a === "--limit") out.limit = Math.max(1, Math.min(20, Number(argv[++i]) || 5))
    else if (a === "--download") out.download = Number(argv[++i])
    else if (a === "--out-dir") out.outDir = argv[++i]
    else if (a === "--credits") out.credits = argv[++i]
  }
  return out
}

function slugify(s) {
  return String(s || "asset")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "asset"
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts.q) {
    console.error("Uso: node scripts/openverse-search.mjs --type audio|images --q \"<termo>\" [--license cc0,by] [--limit 5] [--download 1 --out-dir <dir> --credits <credits.md>]")
    process.exit(2)
  }
  if (!["audio", "images"].includes(opts.type)) {
    console.error(`Tipo inválido: ${opts.type}. Use 'audio' ou 'images'.`)
    process.exit(2)
  }

  const params = new URLSearchParams({
    q: opts.q,
    page_size: String(opts.limit),
  })
  if (opts.license) params.set("license", opts.license)

  const endpoint = `https://api.openverse.org/v1/${opts.type}/?${params.toString()}`
  const res = await fetch(endpoint, {
    headers: {
      "User-Agent": "MotionStudio/1.0 (https://github.com/local/motion-studio)",
      "Accept": "application/json",
    },
  })

  if (!res.ok) {
    console.error(`Openverse API HTTP ${res.status}: ${await res.text()}`)
    process.exit(1)
  }

  const data = await res.json()
  const items = (data.results || []).map((r, idx) => ({
    index: idx + 1,
    id: r.id,
    title: r.title || "Untitled",
    creator: r.creator || "Unknown",
    license: `${r.license || "unknown"}${r.license_version ? " " + r.license_version : ""}`,
    license_url: r.license_url || "",
    source: r.source || "",
    url: r.url,
    landing_url: r.foreign_landing_url || "",
    ...(opts.type === "audio"
      ? { duration_ms: r.duration ?? null, filetype: r.filetype || "" }
      : { width: r.width ?? null, height: r.height ?? null, filetype: r.filetype || "" }),
  }))

  let downloaded = null
  if (opts.download && items[opts.download - 1]) {
    const pick = items[opts.download - 1]
    mkdirSync(opts.outDir, { recursive: true })
    const rawExt = extname(new URL(pick.url).pathname) || (pick.filetype ? `.${pick.filetype}` : (opts.type === "audio" ? ".mp3" : ".jpg"))
    const filename = `${slugify(pick.title)}-${pick.id.slice(0, 8)}${rawExt}`
    const targetPath = join(opts.outDir, filename)

    const dl = await fetch(pick.url, { headers: { "User-Agent": "MotionStudio/1.0" } })
    if (!dl.ok) {
      console.error(`Falha ao baixar ${pick.url}: HTTP ${dl.status}`)
      process.exit(1)
    }
    const buf = Buffer.from(await dl.arrayBuffer())
    writeFileSync(targetPath, buf)
    downloaded = { path: targetPath, bytes: buf.length, item: pick }

    if (opts.credits) {
      const header = !existsSync(opts.credits)
        ? "# Créditos de Mídia (Openverse CC)\n\n"
        : ""
      const line = `- **${pick.title}** (${opts.type}) por *${pick.creator}* — Licença: [${pick.license}](${pick.license_url}) · Origem: ${pick.landing_url || pick.url} · Arquivo local: \`${filename}\`\n`
      appendFileSync(opts.credits, header + line, "utf8")
    }
  }

  console.log(JSON.stringify({
    query: opts.q,
    type: opts.type,
    total_available: data.result_count ?? items.length,
    results: items,
    ...(downloaded ? { downloaded } : {}),
  }, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
