#!/usr/bin/env node
/**
 * Motion Studio — Render Visual & Technical QA
 * Extrai metadados reais via ffprobe e gera contact-sheet 3x3 de keyframes (qa-frames.jpg)
 * para inspeção visual obrigatória antes de entregar qualquer vídeo.
 *
 * Uso: node scripts/render-qa.mjs productions/<slug>/out/final.mp4 [--out-dir <dir>]
 */
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const COMPOSITOR_DIR = join(ROOT, "node_modules/@remotion/compositor-win32-x64-msvc")

function resolveMediaBin(name) {
  const probe = spawnSync(name, ["-version"], { stdio: "ignore" })
  if (probe.status === 0) return name
  const bundled = join(COMPOSITOR_DIR, process.platform === "win32" ? `${name}.exe` : name)
  if (existsSync(bundled)) return bundled
  throw new Error(`${name} não encontrado no PATH nem em ${COMPOSITOR_DIR}`)
}

function parseFps(rate) {
  if (!rate || typeof rate !== "string") return null
  const [n, d] = rate.split("/").map(Number)
  if (!d) return Number.isFinite(n) ? n : null
  return Number((n / d).toFixed(3))
}

function main() {
  const argv = process.argv.slice(2)
  const videoArg = argv.find((a) => !a.startsWith("--"))
  const outDirIdx = argv.indexOf("--out-dir")
  if (!videoArg) {
    console.error("Uso: node scripts/render-qa.mjs <caminho-do-video.mp4> [--out-dir <dir>]")
    process.exit(2)
  }

  const videoPath = resolve(videoArg)
  if (!existsSync(videoPath)) {
    console.error(`Vídeo não encontrado: ${videoPath}`)
    process.exit(1)
  }

  const outDir = outDirIdx >= 0 && argv[outDirIdx + 1] ? resolve(argv[outDirIdx + 1]) : dirname(videoPath)
  mkdirSync(outDir, { recursive: true })

  const ffprobeBin = resolveMediaBin("ffprobe")
  const ffmpegBin = resolveMediaBin("ffmpeg")

  // 1. ffprobe real
  const probeRaw = execFileSync(
    ffprobeBin,
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", videoPath],
    { encoding: "utf8" },
  )
  const probe = JSON.parse(probeRaw)
  const vStream = (probe.streams || []).find((s) => s.codec_type === "video") || null
  const aStream = (probe.streams || []).find((s) => s.codec_type === "audio") || null
  const duration = Number(probe.format?.duration || vStream?.duration || 0)
  const sizeBytes = statSync(videoPath).size

  // 2. Gera contact-sheet 3x3 de 9 keyframes distribuídos ao longo do vídeo
  const framesPath = join(outDir, "qa-frames.jpg")
  const sampleFps = duration > 0 ? Math.max(0.05, 9 / duration) : 1
  execFileSync(
    ffmpegBin,
    [
      "-y",
      "-v", "error",
      "-i", videoPath,
      "-vf", `fps=${sampleFps.toFixed(4)},scale=640:-2,tile=3x3`,
      "-frames:v", "1",
      "-q:v", "3",
      framesPath,
    ],
    { stdio: "inherit" },
  )

  const checks = {
    has_video_stream: Boolean(vStream),
    duration_positive: duration > 0,
    size_nonzero: sizeBytes > 0,
    web_compatible_codec: vStream?.codec_name === "h264",
    web_compatible_pix_fmt: vStream?.pix_fmt === "yuv420p",
    has_audio_stream: Boolean(aStream),
    contact_sheet_generated: existsSync(framesPath) && statSync(framesPath).size > 0,
  }

  const report = {
    video: videoPath,
    size_bytes: sizeBytes,
    duration_s: Number(duration.toFixed(3)),
    video_stream: vStream
      ? {
          codec: vStream.codec_name,
          pix_fmt: vStream.pix_fmt,
          width: vStream.width,
          height: vStream.height,
          fps: parseFps(vStream.avg_frame_rate || vStream.r_frame_rate),
        }
      : null,
    audio_stream: aStream
      ? {
          codec: aStream.codec_name,
          sample_rate: Number(aStream.sample_rate || 0),
          channels: aStream.channels,
        }
      : null,
    checks,
    contact_sheet: framesPath,
    pass_technical: checks.has_video_stream && checks.duration_positive && checks.size_nonzero && checks.contact_sheet_generated,
  }

  const reportPath = join(outDir, "qa-report.json")
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8")
  console.log(JSON.stringify(report, null, 2))
  if (!report.pass_technical) process.exit(1)
}

main()
