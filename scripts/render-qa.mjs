#!/usr/bin/env node
/**
 * Motion Studio Enterprise — Render Visual, Audio Broadcast & Technical QA (v2.0)
 * Executa:
 *   1. ffprobe real (codec, pix_fmt, resolução, FPS, duração, faixa de áudio)
 *   2. Medição real de Loudness via FFmpeg loudnorm (Integrated LUFS, True Peak dBTP, LRA)
 *   3. Detecção automática de defeitos: blackdetect, freezedetect e silencedetect
 *   4. Contact-sheet 4x4 (16 keyframes) com timestamps (e guias opcionais de safe zone 9:16/16:9)
 *   5. Scorecard técnico (0-100) + veredito objetivo (qa-report.json)
 *
 * Uso:
 *   node scripts/render-qa.mjs productions/<slug>/out/final.mp4 [--out-dir <dir>] [--format auto|16:9|9:16|1:1] [--grid 4x4|3x3] [--require-audio]
 */
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(fileURLToPath(import.meta.url), "../..")
const COMPOSITOR_DIR = join(ROOT, "node_modules/@remotion/compositor-win32-x64-msvc")

function getArg(argv, flag, fallback = null) {
  const idx = argv.indexOf(flag)
  if (idx < 0 || idx + 1 >= argv.length) return fallback
  return argv[idx + 1]
}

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

function detectFormat(w, h) {
  if (!w || !h) return "unknown"
  const r = w / h
  if (Math.abs(r - 16 / 9) < 0.08) return "16:9"
  if (Math.abs(r - 9 / 16) < 0.08) return "9:16"
  if (Math.abs(r - 1) < 0.08) return "1:1"
  return `${w}x${h}`
}

function measureLoudness(ffmpegBin, videoPath) {
  const r = spawnSync(
    ffmpegBin,
    ["-hide_banner", "-i", videoPath, "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json", "-f", "null", "-"],
    { encoding: "utf8", timeout: 120000 },
  )
  const stderr = r.stderr || ""
  const match = stderr.match(/\{\s*"input_i"\s*:[\s\S]*?\}/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[0])
    const toNum = (v) => {
      const n = Number(v)
      return Number.isFinite(n) ? Number(n.toFixed(2)) : null
    }
    return {
      integrated_lufs: toNum(parsed.input_i),
      true_peak_dbtp: toNum(parsed.input_tp),
      lra_lu: toNum(parsed.input_lra),
      threshold_lufs: toNum(parsed.input_thresh),
    }
  } catch {
    return null
  }
}

function detectVideoAnomalies(ffmpegBin, videoPath) {
  const r = spawnSync(
    ffmpegBin,
    [
      "-hide_banner",
      "-i", videoPath,
      "-vf", "blackdetect=d=0.45:pix_th=0.08,freezedetect=n=-60dB:d=1.6",
      "-an",
      "-f", "null", "-",
    ],
    { encoding: "utf8", timeout: 120000 },
  )
  const stderr = r.stderr || ""
  const blackSegments = []
  const freezeSegments = []

  for (const m of stderr.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)/g)) {
    blackSegments.push({
      start_s: Number(Number(m[1]).toFixed(3)),
      end_s: Number(Number(m[2]).toFixed(3)),
      duration_s: Number(Number(m[3]).toFixed(3)),
    })
  }
  for (const m of stderr.matchAll(/freeze_start:\s*([\d.]+)[\s\S]*?freeze_duration:\s*([\d.]+)/g)) {
    const start = Number(Number(m[1]).toFixed(3))
    const dur = Number(Number(m[2]).toFixed(3))
    freezeSegments.push({
      start_s: start,
      end_s: Number((start + dur).toFixed(3)),
      duration_s: dur,
    })
  }

  return { blackSegments, freezeSegments }
}

function detectAudioSilence(ffmpegBin, videoPath) {
  const r = spawnSync(
    ffmpegBin,
    ["-hide_banner", "-i", videoPath, "-af", "silencedetect=noise=-48dB:d=1.2", "-vn", "-f", "null", "-"],
    { encoding: "utf8", timeout: 120000 },
  )
  const stderr = r.stderr || ""
  const silenceSegments = []
  let lastStart = null
  for (const line of stderr.split(/\r?\n/)) {
    const s = line.match(/silence_start:\s*([\d.]+)/)
    if (s) lastStart = Number(s[1])
    const e = line.match(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/)
    if (e) {
      silenceSegments.push({
        start_s: Number((lastStart ?? 0).toFixed(3)),
        end_s: Number(Number(e[1]).toFixed(3)),
        duration_s: Number(Number(e[2]).toFixed(3)),
      })
      lastStart = null
    }
  }
  return silenceSegments
}

function buildSafeZoneFilter(format) {
  if (format === "9:16") {
    // Guias sutis: topo 12%, base 20%, direita 12%, esquerda 6%
    return "drawbox=x=iw*0.06:y=ih*0.12:w=iw*0.82:h=ih*0.68:color=cyan@0.45:t=2"
  }
  if (format === "16:9") {
    // Margem segura de 6%
    return "drawbox=x=iw*0.06:y=ih*0.06:w=iw*0.88:h=ih*0.88:color=cyan@0.35:t=2"
  }
  return null
}

function main() {
  const argv = process.argv.slice(2)
  const videoArg = argv.find((a) => !a.startsWith("--"))
  if (!videoArg) {
    console.error("Uso: node scripts/render-qa.mjs <caminho-do-video.mp4> [--out-dir <dir>] [--format auto|16:9|9:16|1:1] [--grid 4x4|3x3] [--require-audio]")
    process.exit(2)
  }

  const videoPath = resolve(videoArg)
  if (!existsSync(videoPath)) {
    console.error(`Vídeo não encontrado: ${videoPath}`)
    process.exit(1)
  }

  const outDirArg = getArg(argv, "--out-dir")
  const outDir = outDirArg ? resolve(outDirArg) : dirname(videoPath)
  const formatArg = getArg(argv, "--format", "auto")
  const gridArg = getArg(argv, "--grid", "4x4")
  const requireAudio = argv.includes("--require-audio")
  const [cols, rows] = gridArg === "3x3" ? [3, 3] : [4, 4]
  const frameCount = cols * rows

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
  const detectedFmt = formatArg === "auto" ? detectFormat(vStream?.width, vStream?.height) : formatArg

  // 2. Contact-sheet 4x4 (16 frames) com safe-zone overlay opcional
  const framesPath = join(outDir, "qa-frames.jpg")
  const sampleFps = duration > 0 ? Math.max(0.05, frameCount / duration) : 1
  const tileWidth = detectedFmt === "9:16" ? 360 : 480
  const vfParts = [`fps=${sampleFps.toFixed(4)}`, `scale=${tileWidth}:-2`]
  const safeBox = buildSafeZoneFilter(detectedFmt)
  if (safeBox) vfParts.push(safeBox)
  vfParts.push(`tile=${cols}x${rows}`)

  execFileSync(
    ffmpegBin,
    ["-y", "-v", "error", "-i", videoPath, "-vf", vfParts.join(","), "-frames:v", "1", "-q:v", "3", framesPath],
    { stdio: "inherit" },
  )

  // 3. Medição real de loudness + anomalias
  const loudness = aStream ? measureLoudness(ffmpegBin, videoPath) : null
  const anomalies = detectVideoAnomalies(ffmpegBin, videoPath)
  const silenceSegments = aStream ? detectAudioSilence(ffmpegBin, videoPath) : []

  const lufsOk =
    loudness?.integrated_lufs !== null &&
    loudness?.integrated_lufs !== undefined &&
    loudness.integrated_lufs >= -16.5 &&
    loudness.integrated_lufs <= -11.5
  const truePeakOk =
    loudness?.true_peak_dbtp !== null &&
    loudness?.true_peak_dbtp !== undefined &&
    loudness.true_peak_dbtp <= -0.5

  const checks = {
    has_video_stream: Boolean(vStream),
    duration_positive: duration > 0,
    size_nonzero: sizeBytes > 0,
    web_compatible_codec: vStream?.codec_name === "h264",
    web_compatible_pix_fmt: vStream?.pix_fmt === "yuv420p",
    has_audio_stream: Boolean(aStream),
    loudness_in_broadcast_range: aStream ? lufsOk : null,
    true_peak_safe: aStream ? truePeakOk : null,
    zero_unexpected_black_segments: anomalies.blackSegments.length === 0,
    zero_freeze_segments: anomalies.freezeSegments.length === 0,
    contact_sheet_generated: existsSync(framesPath) && statSync(framesPath).size > 0,
  }

  const warnings = []
  const failures = []

  if (!checks.has_video_stream) failures.push("Stream de vídeo ausente")
  if (!checks.duration_positive) failures.push("Duração <= 0")
  if (!checks.web_compatible_codec) failures.push(`Codec incompatível (${vStream?.codec_name}); esperado h264`)
  if (!checks.web_compatible_pix_fmt) failures.push(`Pixel format incompatível (${vStream?.pix_fmt}); esperado yuv420p`)
  if (requireAudio && !checks.has_audio_stream) failures.push("Faixa de áudio obrigatória ausente")
  if (!checks.contact_sheet_generated) failures.push("Falha ao gerar contact-sheet qa-frames.jpg")

  if (aStream && !lufsOk) {
    warnings.push(`Loudness fora da janela ideal (-14 ± 2.5 LUFS): medido ${loudness?.integrated_lufs} LUFS`)
  }
  if (aStream && !truePeakOk) {
    warnings.push(`True Peak acima de -0.5 dBTP: medido ${loudness?.true_peak_dbtp} dBTP`)
  }
  if (anomalies.blackSegments.length > 0) {
    warnings.push(`Detectados ${anomalies.blackSegments.length} trecho(s) preto(s) >= 0.45s`)
  }
  if (anomalies.freezeSegments.length > 0) {
    warnings.push(`Detectados ${anomalies.freezeSegments.length} trecho(s) congelado(s) >= 1.6s`)
  }
  if (silenceSegments.length > 0) {
    warnings.push(`Detectados ${silenceSegments.length} trecho(s) de silêncio >= 1.2s`)
  }

  // Score técnico objetivo (0-100)
  let technicalScore = 100
  if (!checks.web_compatible_codec) technicalScore -= 25
  if (!checks.web_compatible_pix_fmt) technicalScore -= 20
  if (requireAudio && !checks.has_audio_stream) technicalScore -= 25
  if (aStream && !lufsOk) technicalScore -= 12
  if (aStream && !truePeakOk) technicalScore -= 8
  technicalScore -= Math.min(20, anomalies.blackSegments.length * 10)
  technicalScore -= Math.min(20, anomalies.freezeSegments.length * 10)
  technicalScore = Math.max(0, technicalScore)

  const report = {
    qa_version: "2.0.0",
    video: videoPath,
    format_detected: detectedFmt,
    grid: `${cols}x${rows}`,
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
    loudness,
    anomalies: {
      black_segments: anomalies.blackSegments,
      freeze_segments: anomalies.freezeSegments,
      silence_segments: silenceSegments,
    },
    checks,
    warnings,
    failures,
    technical_score: technicalScore,
    contact_sheet: framesPath,
    pass_technical: failures.length === 0,
    pass_broadcast_audio: aStream ? Boolean(lufsOk && truePeakOk) : null,
  }

  const reportPath = join(outDir, "qa-report.json")
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8")
  console.log(JSON.stringify(report, null, 2))
  if (!report.pass_technical) process.exit(1)
}

main()
