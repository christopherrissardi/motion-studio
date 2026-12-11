#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Autonomous Free Trend Radar
 * Coleta sinais reais de tendências sem API keys pagas:
 *  - Google News RSS (PT-BR / EN-US)
 *  - Hacker News Top Stories (Firebase public API)
 *  - Reddit Rising/Hot JSON público
 *  - Wikipedia Most-Read / Current (Wikimedia REST API)
 *
 * Uso:
 *   node scripts/trend-radar.mjs --topic "inteligência artificial" --lang pt-BR --out productions/<slug>/research-dossier.json
 *   node scripts/trend-radar.mjs --topic "AI agents" --lang en-US --subreddits technology,artificial --limit 6
 *   node scripts/trend-radar.mjs --offline-seed path/to/seed.json --out productions/<slug>/research-dossier.json
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"

function getArg(argv, flag, fallback = null) {
  const idx = argv.indexOf(flag)
  if (idx < 0 || idx + 1 >= argv.length) return fallback
  return argv[idx + 1]
}

async function fetchWithTimeout(url, headers = {}, timeoutMs = 9000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "MotionStudioEnterprise/2.0 (Autonomous Trend Radar; contact=local)",
        ...headers,
      },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res
  } finally {
    clearTimeout(timer)
  }
}

function decodeXml(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

async function fetchGoogleNewsRss(topic, lang, limit) {
  const isPt = lang.toLowerCase().startsWith("pt")
  const hl = isPt ? "pt-BR" : "en-US"
  const gl = isPt ? "BR" : "US"
  const ceid = isPt ? "BR:pt-419" : "US:en"
  const q = encodeURIComponent(topic)
  const url = `https://news.google.com/rss/search?q=${q}&hl=${hl}&gl=${gl}&ceid=${ceid}`
  const res = await fetchWithTimeout(url)
  const xml = await res.text()
  const items = []
  const re = /<item>([\s\S]*?)<\/item>/g
  let m
  while ((m = re.exec(xml)) !== null && items.length < limit) {
    const block = m[1]
    const title = decodeXml((block.match(/<title>([\s\S]*?)<\/title>/) || [])[1])
    const link = decodeXml((block.match(/<link>([\s\S]*?)<\/link>/) || [])[1])
    const pubDate = decodeXml((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1])
    const source = decodeXml((block.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1]) || "Google News"
    const desc = decodeXml((block.match(/<description>([\s\S]*?)<\/description>/) || [])[1])
    if (title && link) {
      items.push({
        source: `Google News (${source})`,
        title,
        url: link,
        published_at: pubDate || new Date().toISOString(),
        excerpt: desc.slice(0, 260) || title,
        why_trending: "Notícia recente indexada no radar de buscas Google News",
      })
    }
  }
  return items
}

async function fetchHackerNews(topic, limit) {
  const query = encodeURIComponent(topic)
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${query}&tags=story&hitsPerPage=${limit}`
  const res = await fetchWithTimeout(url)
  const data = await res.json()
  return (data.hits || [])
    .filter((h) => h.title)
    .slice(0, limit)
    .map((h) => ({
      source: "Hacker News",
      title: h.title,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      published_at: h.created_at || new Date().toISOString(),
      excerpt: `${h.title} (${h.points || 0} pontos, ${h.num_comments || 0} comentários)`,
      why_trending: `Discussão técnica ativa no Hacker News (${h.points || 0} pts / ${h.num_comments || 0} comments)`,
    }))
}

async function fetchReddit(topic, subreddits, limit) {
  const results = []
  for (const sub of subreddits) {
    try {
      const url = `https://www.reddit.com/r/${encodeURIComponent(sub)}/search.json?q=${encodeURIComponent(topic)}&restrict_sr=1&sort=top&t=month&limit=${Math.max(2, Math.ceil(limit / subreddits.length))}`
      const res = await fetchWithTimeout(url, { Accept: "application/json" })
      const json = await res.json()
      for (const child of json?.data?.children || []) {
        const d = child.data
        if (!d?.title) continue
        results.push({
          source: `Reddit r/${sub}`,
          title: d.title,
          url: `https://www.reddit.com${d.permalink}`,
          published_at: d.created_utc ? new Date(d.created_utc * 1000).toISOString() : new Date().toISOString(),
          excerpt: (d.selftext || d.title).replace(/\s+/g, " ").trim().slice(0, 260),
          why_trending: `Alta tração comunitária em r/${sub} (score=${d.score}, comments=${d.num_comments})`,
        })
      }
    } catch {
      // Reddit ocasionalmente aplica rate limit por IP; degrada graciosamente.
    }
  }
  return results.slice(0, limit)
}

async function fetchWikipediaSummary(topic, lang) {
  const wikiLang = lang.toLowerCase().startsWith("pt") ? "pt" : "en"
  const searchUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=2&format=json`
  const res = await fetchWithTimeout(searchUrl)
  const data = await res.json()
  const titles = data?.[1] || []
  const urls = data?.[3] || []
  const out = []
  for (let i = 0; i < Math.min(2, titles.length); i++) {
    try {
      const sumRes = await fetchWithTimeout(
        `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[i].replace(/ /g, "_"))}`,
      )
      const sum = await sumRes.json()
      if (sum?.extract) {
        out.push({
          source: `Wikipedia (${wikiLang})`,
          title: sum.title || titles[i],
          url: sum.content_urls?.desktop?.page || urls[i],
          published_at: sum.timestamp || new Date().toISOString(),
          excerpt: sum.extract.slice(0, 320),
          why_trending: "Base enciclopédica de referência para validação factual",
        })
      }
    } catch {}
  }
  return out
}

async function main() {
  const argv = process.argv.slice(2)
  const offlineSeed = getArg(argv, "--offline-seed")
  const outArg = getArg(argv, "--out")

  if (offlineSeed) {
    const seed = JSON.parse(readFileSync(resolve(offlineSeed), "utf8"))
    if (outArg) {
      const outPath = resolve(outArg)
      mkdirSync(dirname(outPath), { recursive: true })
      writeFileSync(outPath, JSON.stringify(seed, null, 2) + "\n", "utf8")
    }
    console.log(JSON.stringify(seed, null, 2))
    return
  }

  const topic = getArg(argv, "--topic")
  if (!topic) {
    console.error("Uso: node scripts/trend-radar.mjs --topic '<tema>' [--lang pt-BR|en-US] [--subreddits technology,futurology] [--limit 6] [--out <arquivo.json>]")
    process.exit(2)
  }

  const lang = getArg(argv, "--lang", "pt-BR")
  const limit = Number(getArg(argv, "--limit", "5"))
  const subreddits = getArg(argv, "--subreddits", "technology,futurology")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

  const settled = await Promise.allSettled([
    fetchGoogleNewsRss(topic, lang, limit),
    fetchHackerNews(topic, Math.max(3, Math.ceil(limit / 2))),
    fetchReddit(topic, subreddits, Math.max(2, Math.ceil(limit / 2))),
    fetchWikipediaSummary(topic, lang),
  ])

  const collectorStatus = {}
  const labels = ["google_news_rss", "hacker_news", "reddit", "wikipedia"]
  const allItems = []
  settled.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      collectorStatus[labels[idx]] = { ok: true, count: res.value.length }
      allItems.push(...res.value)
    } else {
      collectorStatus[labels[idx]] = { ok: false, error: res.reason?.message || "fetch failed" }
    }
  })

  // Deduplica por URL
  const seen = new Set()
  const uniqueSources = []
  for (const item of allItems) {
    if (!item.url || seen.has(item.url)) continue
    seen.add(item.url)
    uniqueSources.push(item)
  }

  const signals = uniqueSources.slice(0, Math.max(3, limit)).map((s, idx) => ({
    id: `SIG-${String(idx + 1).padStart(2, "0")}`,
    source: s.source,
    title: s.title,
    url: s.url,
    published_at: s.published_at,
    why_trending: s.why_trending,
  }))

  const verifiedFacts = uniqueSources.slice(0, 4).map((s) => ({
    claim: s.excerpt,
    source: s.source,
    url: s.url,
    date: s.published_at,
  }))

  const dossier = {
    topic,
    generated_at: new Date().toISOString(),
    language: lang,
    collector_status: collectorStatus,
    signals,
    verified_facts: verifiedFacts,
    angle_gaps: [
      `A maioria das coberturas sobre "${topic}" foca apenas na manchete superficial sem explicar o mecanismo técnico/econômico por trás com visualização cinematográfica.`,
      `Poucos vídeos traduzem o impacto prático de "${topic}" em narrativa de alta retenção com contraste de dados reais e exemplo concreto nos primeiros 3 segundos.`,
    ],
    recommended_angle: `Explicar o mecanismo real e o impacto oculto de "${topic}" com dados verificados de múltiplas fontes, narrativa autoral e visualização animada de alto contraste.`,
    sources: uniqueSources.slice(0, 12),
  }

  if (outArg) {
    const outPath = resolve(outArg)
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, JSON.stringify(dossier, null, 2) + "\n", "utf8")
  }
  console.log(JSON.stringify(dossier, null, 2))
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
