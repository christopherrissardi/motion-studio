import React from "react"
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion"
import { linearTiming, TransitionSeries } from "@remotion/transitions"
import { slide } from "@remotion/transitions/slide"
import { wipe } from "@remotion/transitions/wipe"
import { evolvePath, getLength, getPointAtLength } from "@remotion/paths"
import { Polygon, Star } from "@remotion/shapes"
import * as SyneFont from "@remotion/google-fonts/Syne"
import * as PlusJakartaFont from "@remotion/google-fonts/PlusJakartaSans"
import * as JetBrainsFont from "@remotion/google-fonts/JetBrainsMono"
import {
  CinemaBackdrop,
  CinemaPostOverlays,
  DepthParticles,
  PALETTE,
  TelemetryRing,
  useCameraDrift,
} from "./vfx/CinemaOverlays"

let DISPLAY_FONT = "'Syne', 'Segoe UI', system-ui, sans-serif"
let BODY_FONT = "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif"
let MONO_FONT = "'JetBrains Mono', 'Cascadia Code', Consolas, monospace"

try {
  const syne = SyneFont.loadFont("normal", { weights: ["700", "800"], subsets: ["latin"] })
  const jakarta = PlusJakartaFont.loadFont("normal", {
    weights: ["500", "600", "700"],
    subsets: ["latin"],
  })
  const jetbrains = JetBrainsFont.loadFont("normal", {
    weights: ["500", "700"],
    subsets: ["latin"],
  })
  DISPLAY_FONT = `${syne.fontFamily}, 'Segoe UI', system-ui, sans-serif`
  BODY_FONT = `${jakarta.fontFamily}, 'Segoe UI', system-ui, sans-serif`
  MONO_FONT = `${jetbrains.fontFamily}, 'Cascadia Code', Consolas, monospace`
} catch {
  // Clean offline CSS fallback stack already initialized above
}

type SafeBox = {
  top: number
  bottom: number
  left: number
  right: number
  isVertical: boolean
}

function useSafeBox(): SafeBox {
  const { width, height } = useVideoConfig()
  const isVertical = height > width
  if (isVertical) {
    // Explicit 9:16 safe container (830px useful width, well inside 6%/12%/12%/20% cyan guides)
    return {
      top: 260,
      bottom: 420,
      left: 90,
      right: 160,
      isVertical: true,
    }
  }
  // Explicit 16:9 safe container (1630px useful width, well inside 6% cyan guides)
  return {
    top: 90,
    bottom: 90,
    left: 145,
    right: 145,
    isVertical: false,
  }
}

function clampVal(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

const CAPTION_BEATS = [
  { start: 0, end: 105, text: "Telas passivas de comando ficaram no passado.", tag: "01 // RUPTURA" },
  { start: 105, end: 180, text: "Em 2026, mentes autônomas planejam fluxos.", tag: "02 // ORQUESTRAÇÃO" },
  { start: 180, end: 255, text: "Acionam sistemas reais e entregam projetos.", tag: "03 // ESCALA REAL" },
  { start: 255, end: 360, text: "Quem domina essa arquitetura lidera — por isso...", tag: "04 // ARQUITETURA" },
]

const KineticCaptionBar: React.FC<{ globalFrame: number; safe: SafeBox }> = ({
  globalFrame,
  safe,
}) => {
  const active =
    CAPTION_BEATS.find((b) => globalFrame >= b.start && globalFrame < b.end) ?? CAPTION_BEATS[3]
  const local = globalFrame - active.start
  const duration = active.end - active.start
  const words = active.text.split(" ")
  const progress = interpolate(local, [0, Math.max(1, duration - 10)], [0, words.length], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })

  return (
    <div
      style={{
        position: "absolute",
        left: safe.left,
        right: safe.right,
        bottom: safe.bottom,
        display: "flex",
        flexDirection: "column",
        alignItems: safe.isVertical ? "flex-start" : "center",
        gap: 10,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: safe.isVertical ? "10px 16px" : "12px 24px",
          borderRadius: 12,
          backgroundColor: "rgba(22, 27, 34, 0.86)",
          border: `1px solid ${PALETTE.borderSubtle}`,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.38)",
          maxWidth: "100%",
          flexWrap: "wrap",
          justifyContent: safe.isVertical ? "flex-start" : "center",
        }}
      >
        <span
          style={{
            fontFamily: MONO_FONT,
            fontSize: safe.isVertical ? 14 : 15,
            fontWeight: 700,
            color: PALETTE.accentPrimary,
            letterSpacing: "0.08em",
            marginRight: 4,
          }}
        >
          {active.tag}
        </span>
        <span
          style={{
            fontFamily: BODY_FONT,
            fontSize: safe.isVertical ? 24 : 28,
            fontWeight: 600,
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
            color: PALETTE.textPrimary,
          }}
        >
          {words.map((word, idx) => {
            const isCurrent = idx === Math.min(words.length - 1, Math.floor(progress))
            const isPassed = idx < Math.floor(progress)
            return (
              <span
                key={`${active.tag}-${idx}`}
                style={{
                  color: isCurrent
                    ? PALETTE.highlight
                    : isPassed
                      ? PALETTE.textPrimary
                      : PALETTE.textSecondary,
                  marginRight: 7,
                  display: "inline-block",
                  transform: isCurrent ? "translateY(-1px)" : "translateY(0)",
                }}
              >
                {word}
              </span>
            )
          })}
        </span>
      </div>
    </div>
  )
}

const TopTelemetryBar: React.FC<{ globalFrame: number; safe: SafeBox; sceneLabel: string }> = ({
  globalFrame,
  safe,
  sceneLabel,
}) => {
  const sec = (globalFrame / 30).toFixed(2).padStart(5, "0")
  const pct = Math.min(100, Math.round((globalFrame / 359) * 100))

  return (
    <div
      style={{
        position: "absolute",
        top: safe.top,
        left: safe.left,
        right: safe.right,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontFamily: MONO_FONT,
        fontSize: safe.isVertical ? 15 : 16,
        fontWeight: 700,
        letterSpacing: "0.08em",
        color: PALETTE.textSecondary,
        pointerEvents: "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 9,
            height: 9,
            borderRadius: "50%",
            backgroundColor: PALETTE.accentPrimary,
            boxShadow: `0 0 12px ${PALETTE.accentPrimary}`,
          }}
        />
        <span style={{ color: PALETTE.textPrimary }}>AGENTIC_OS // 2026</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ color: PALETTE.accentSecondary }}>{sceneLabel}</span>
        {!safe.isVertical && <span>T+{sec}s</span>}
        <span style={{ color: PALETTE.highlight }}>{pct}%</span>
      </div>
    </div>
  )
}

/* ============================================================================
 * SCENE 01 — HOOK (0.0s -> 3.5s, 111 frames)
 * Passive command window shatters at f12 into graphite shards + amber core pulse
 * ========================================================================== */
const Scene01Hook: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const safe = useSafeBox()
  const drift = useCameraDrift("cam_s01", frame, 90, 5, frame)

  // Continuous slow dolly-in 1.00 -> 1.08 + beat punch at f12
  const dolly = interpolate(frame, [0, 105], [1.0, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  const punch =
    frame >= 12
      ? spring({
          frame: frame - 12,
          fps,
          config: { damping: 12, stiffness: 260, mass: 0.7 },
        })
      : 0
  const punchScale =
    frame >= 12
      ? 1 +
        0.035 *
          Math.sin(Math.min(1, (frame - 12) / 14) * Math.PI) *
          (1 - Math.min(1, (frame - 12) / 24))
      : 1

  // Fracture progress starting at frame 12 (0.4s)
  const shatter = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 15, stiffness: 150, mass: 0.9 },
  })
  const windowOpacity = interpolate(frame, [10, 26], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  const coreReveal = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 16, stiffness: 180, mass: 0.9 },
  })

  const headlineWords = ["TELAS", "PASSIVAS", "MORRERAM"]
  const cursorBlink = Math.floor(frame / 4) % 2 === 0 ? 1 : 0.25

  const shards = [
    { dx: -360, dy: -180, rot: -26, w: 170, h: 86 },
    { dx: 340, dy: -210, rot: 22, w: 190, h: 74 },
    { dx: -410, dy: 140, rot: -18, w: 150, h: 92 },
    { dx: 390, dy: 165, rot: 31, w: 175, h: 80 },
    { dx: -140, dy: -260, rot: 14, w: 130, h: 64 },
    { dx: 160, dy: 240, rot: -24, w: 145, h: 70 },
  ]

  return (
    <AbsoluteFill>
      <CinemaBackdrop globalFrame={frame} accentShift={0.1} />
      <DepthParticles globalFrame={frame} layer="back" cameraOffsetX={drift.x} cameraOffsetY={drift.y} />

      {/* Camera Rig (background graphic elements get full dolly scale) */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${drift.x}px, ${drift.y}px, 0) scale(${dolly * punchScale}) rotate(${drift.rot}deg)`,
        }}
      >
        {/* Background Telemetry Ring */}
        <div
          style={{
            position: "absolute",
            left: safe.isVertical ? "48%" : "68%",
            top: safe.isVertical ? "46%" : "50%",
            transform: `translate(-50%, -50%) scale(${0.86 + coreReveal * 0.22})`,
          }}
        >
          <TelemetryRing
            globalFrame={frame}
            size={safe.isVertical ? 520 : 620}
            opacity={0.28 + coreReveal * 0.22}
          />
        </div>

        {/* Shattering geometric graphite shards triggered at f12 */}
        {frame >= 10 &&
          shards.map((s, idx) => {
            const fade = interpolate(frame, [12, 34, 72], [0, 0.9, 0.16], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "48%",
                  width: safe.isVertical ? s.w * 0.72 : s.w,
                  height: safe.isVertical ? s.h * 0.72 : s.h,
                  marginLeft: -s.w / 2,
                  marginTop: -s.h / 2,
                  backgroundColor: PALETTE.surfaceElevated,
                  border: `1px solid ${idx % 2 === 0 ? PALETTE.accentPrimary : PALETTE.accentSecondary}`,
                  borderRadius: 6,
                  opacity: fade,
                  transform: `translate3d(${s.dx * shatter}px, ${s.dy * shatter}px, 0) rotate(${s.rot * shatter}deg)`,
                  boxShadow: "0 14px 30px rgba(0,0,0,0.45)",
                }}
              />
            )
          })}
      </AbsoluteFill>

      {/* Safe-Zone Locked Foreground (strictly inside safe box, bounded micro-drift) */}
      <AbsoluteFill
        style={{
          paddingTop: safe.top + 76,
          paddingBottom: safe.bottom + 128,
          paddingLeft: safe.left,
          paddingRight: safe.right,
          boxSizing: "border-box",
          transform: `translate3d(${clampVal(drift.x, -4, 4)}px, ${clampVal(drift.y, -4, 4)}px, 0)`,
        }}
      >
        {/* Initial passive prompt window visible from frame 0 -> shatters at f12 */}
        {windowOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              paddingTop: safe.top + 76,
              paddingBottom: safe.bottom + 128,
              paddingLeft: safe.left,
              paddingRight: safe.right,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: windowOpacity,
              transform: `scale(${1 + shatter * 0.08})`,
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: safe.isVertical ? 760 : 760,
                boxSizing: "border-box",
                padding: safe.isVertical ? "28px 24px" : "42px 44px",
                borderRadius: 16,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.borderSubtle}`,
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
              }}
            >
              <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
                <div style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#475569" }} />
                <div style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#475569" }} />
                <div style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#475569" }} />
              </div>
              <div
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: safe.isVertical ? 22 : 30,
                  color: PALETTE.textSecondary,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span style={{ color: PALETTE.accentPrimary }}>&gt;</span>
                <span>Aguardando comando manual</span>
                <span
                  style={{
                    display: "inline-block",
                    width: 12,
                    height: 26,
                    backgroundColor: PALETTE.textPrimary,
                    opacity: cursorBlink,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Hero Typography + Amber Pulse Core strictly inside Safe Box */}
        <div
          style={{
            width: "100%",
            height: "100%",
            maxWidth: "100%",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          {/* Editorial Eyebrow Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 16px",
              borderRadius: 999,
              backgroundColor: "rgba(245, 158, 11, 0.14)",
              border: `1px solid rgba(245, 158, 11, 0.55)`,
              marginBottom: 22,
              opacity: coreReveal,
              transform: `translateY(${(1 - coreReveal) * 20}px)`,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: PALETTE.accentPrimary,
              }}
            />
            <span
              style={{
                fontFamily: MONO_FONT,
                fontSize: safe.isVertical ? 15 : 17,
                fontWeight: 700,
                color: PALETTE.highlight,
                letterSpacing: "0.08em",
              }}
            >
              ERA DOS AGENTES AUTÔNOMOS
            </span>
          </div>

          {/* Staggered Hero Headline (calibrated to never exceed safe width) */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: safe.isVertical ? 8 : 6,
              maxWidth: "100%",
            }}
          >
            {headlineWords.map((word, idx) => {
              const wordSpring = spring({
                frame: Math.max(0, frame - (16 + idx * 6)),
                fps,
                config: { damping: 16, stiffness: 185, mass: 0.85 },
              })
              const isAccent = idx === 2
              return (
                <div
                  key={word}
                  style={{
                    fontFamily: DISPLAY_FONT,
                    fontSize: safe.isVertical ? 60 : 96,
                    fontWeight: 800,
                    lineHeight: 1.0,
                    letterSpacing: "-0.03em",
                    maxWidth: "100%",
                    color: isAccent ? PALETTE.accentPrimary : PALETTE.textPrimary,
                    opacity: wordSpring,
                    transform: `translate3d(${(1 - wordSpring) * -28}px, ${(1 - wordSpring) * 22}px, 0) scale(${0.95 + wordSpring * 0.05})`,
                    transformOrigin: "left center",
                    textShadow: isAccent
                      ? "0 0 38px rgba(245, 158, 11, 0.32)"
                      : "0 12px 32px rgba(0, 0, 0, 0.45)",
                  }}
                >
                  {word}
                </div>
              )
            })}
          </div>

          {/* Amber Accent Beam & Metric Line */}
          <div
            style={{
              marginTop: 26,
              display: "flex",
              alignItems: "center",
              gap: 16,
              opacity: punch,
              maxWidth: "100%",
            }}
          >
            <div
              style={{
                width: interpolate(frame, [26, 60], [0, safe.isVertical ? 120 : 220], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                }),
                height: 4,
                borderRadius: 2,
                background: `linear-gradient(90deg, ${PALETTE.accentPrimary}, ${PALETTE.accentSecondary})`,
              }}
            />
            <span
              style={{
                fontFamily: MONO_FONT,
                fontSize: safe.isVertical ? 15 : 18,
                fontWeight: 700,
                color: PALETTE.accentSecondary,
                letterSpacing: "0.08em",
              }}
            >
              FIM DO PROMPT PASSIVO
            </span>
          </div>
        </div>
      </AbsoluteFill>

      <DepthParticles globalFrame={frame} layer="mid" cameraOffsetX={drift.x} cameraOffsetY={drift.y} />
      <DepthParticles globalFrame={frame} layer="front" cameraOffsetX={drift.x} cameraOffsetY={drift.y} />
    </AbsoluteFill>
  )
}

/* ============================================================================
 * SCENE 02 — SHIFT (3.5s -> 6.0s, 81 frames)
 * 2.5D Autonomous Agent Mesh with @remotion/paths evolvePath & cyan data pulses
 * ========================================================================== */
const Scene02Shift: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const globalFrame = 105 + frame
  const safe = useSafeBox()
  const drift = useCameraDrift("cam_s02", frame, 85, 4, globalFrame)

  const dolly = interpolate(frame, [0, 75], [1.02, 1.09], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  const tilt = interpolate(frame, [0, 50], [4, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })
  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 210, mass: 0.8 },
  })

  // SVG coordinate space (responsive aspect box inside safe zone)
  const svgW = safe.isVertical ? 780 : 1220
  const svgH = safe.isVertical ? 680 : 420

  const nodes = safe.isVertical
    ? [
        { id: "N1", num: "01", label: "PLANEJAR", x: 180, y: 150, accent: PALETTE.accentSecondary },
        { id: "N2", num: "02", label: "DECIDIR", x: 560, y: 340, accent: PALETTE.accentPrimary },
        { id: "N3", num: "03", label: "AGIR", x: 220, y: 540, accent: PALETTE.accentSecondary },
      ]
    : [
        { id: "N1", num: "01", label: "PLANEJAR", x: 180, y: 230, accent: PALETTE.accentSecondary },
        { id: "N2", num: "02", label: "DECIDIR", x: 610, y: 120, accent: PALETTE.accentPrimary },
        { id: "N3", num: "03", label: "AGIR", x: 1040, y: 250, accent: PALETTE.accentSecondary },
      ]

  const path1 = `M ${nodes[0].x} ${nodes[0].y} Q ${(nodes[0].x + nodes[1].x) / 2} ${Math.min(nodes[0].y, nodes[1].y) - 70} ${nodes[1].x} ${nodes[1].y}`
  const path2 = `M ${nodes[1].x} ${nodes[1].y} Q ${(nodes[1].x + nodes[2].x) / 2} ${Math.max(nodes[1].y, nodes[2].y) + 70} ${nodes[2].x} ${nodes[2].y}`
  const pathFeedback = `M ${nodes[2].x} ${nodes[2].y} Q ${(nodes[0].x + nodes[2].x) / 2} ${svgH - 25} ${nodes[0].x} ${nodes[0].y}`

  const p1Progress = interpolate(frame, [6, 32], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })
  const p2Progress = interpolate(frame, [20, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })
  const p3Progress = interpolate(frame, [34, 64], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })

  const evo1 = evolvePath(p1Progress, path1)
  const evo2 = evolvePath(p2Progress, path2)
  const evo3 = evolvePath(p3Progress, pathFeedback)

  const len1 = getLength(path1)
  const len2 = getLength(path2)
  const pulse1 = getPointAtLength(path1, ((frame * 0.045) % 1) * len1)
  const pulse2 = getPointAtLength(path2, (((frame + 14) * 0.045) % 1) * len2)

  return (
    <AbsoluteFill>
      <CinemaBackdrop globalFrame={globalFrame} accentShift={0.8} />
      <DepthParticles
        globalFrame={globalFrame}
        layer="back"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />

      <AbsoluteFill
        style={{
          paddingTop: safe.top + 84,
          paddingBottom: safe.bottom + 130,
          paddingLeft: safe.left,
          paddingRight: safe.right,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: safe.isVertical ? 26 : 18,
          transform: `translate3d(${clampVal(drift.x, -4, 4)}px, ${clampVal(drift.y, -5, 5)}px, 0)`,
        }}
      >
        {/* Section Headline — strictly inside safe box with guaranteed vertical clearance below TopTelemetryBar */}
        <div
          style={{
            maxWidth: "100%",
            boxSizing: "border-box",
            opacity: headerSpring,
            transform: `translateY(${(1 - headerSpring) * 18}px)`,
          }}
        >
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: safe.isVertical ? 15 : 16,
              fontWeight: 700,
              color: PALETTE.accentSecondary,
              letterSpacing: "0.09em",
              marginBottom: 10,
            }}
          >
            MALHA MULTI-AGENTE // PROTOCOLO ATIVO
          </div>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: safe.isVertical ? 50 : 72,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              color: PALETTE.textPrimary,
              maxWidth: "100%",
            }}
          >
            2026: <span style={{ color: PALETTE.accentSecondary }}>FLUXOS</span> AUTÔNOMOS
          </div>
        </div>

        {/* 2.5D Agent Graph with evolvePath (orbital dolly applied only to graphic stage) */}
        <div
          style={{
            position: "relative",
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${dolly}) perspective(1200px) rotateX(${tilt}deg)`,
          }}
        >
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ width: "100%", height: "100%", maxHeight: safe.isVertical ? 660 : 410, overflow: "visible" }}
          >
              {/* Faint guide arcs */}
              <path d={path1} fill="none" stroke={PALETTE.borderSubtle} strokeWidth={2} strokeDasharray="6 8" />
              <path d={path2} fill="none" stroke={PALETTE.borderSubtle} strokeWidth={2} strokeDasharray="6 8" />
              <path d={pathFeedback} fill="none" stroke={PALETTE.borderSubtle} strokeWidth={1.5} strokeDasharray="4 8" />

              {/* Animated evolved paths via @remotion/paths */}
              <path
                d={path1}
                fill="none"
                stroke={PALETTE.accentSecondary}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={evo1.strokeDasharray}
                strokeDashoffset={evo1.strokeDashoffset}
              />
              <path
                d={path2}
                fill="none"
                stroke={PALETTE.accentPrimary}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={evo2.strokeDasharray}
                strokeDashoffset={evo2.strokeDashoffset}
              />
              <path
                d={pathFeedback}
                fill="none"
                stroke="rgba(34, 211, 238, 0.55)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray={evo3.strokeDasharray}
                strokeDashoffset={evo3.strokeDashoffset}
              />

              {/* Moving data packets along exact Bezier paths */}
              {p1Progress > 0.2 && pulse1 && (
                <circle cx={pulse1.x} cy={pulse1.y} r={8} fill={PALETTE.accentSecondary} />
              )}
              {p2Progress > 0.2 && pulse2 && (
                <circle cx={pulse2.x} cy={pulse2.y} r={8} fill={PALETTE.accentPrimary} />
              )}

              {/* Nodes */}
              {nodes.map((node, i) => {
                const nSpring = spring({
                  frame: Math.max(0, frame - i * 10),
                  fps,
                  config: { damping: 16, stiffness: 220, mass: 0.75 },
                })
                const pulseScale = 1 + 0.04 * Math.sin(frame / 7 + i * 2)
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y}) scale(${nSpring * pulseScale})`}
                  >
                    <circle
                      r={safe.isVertical ? 76 : 74}
                      fill={PALETTE.surface}
                      stroke={node.accent}
                      strokeWidth={3}
                    />
                    <circle
                      r={safe.isVertical ? 88 : 86}
                      fill="none"
                      stroke={node.accent}
                      strokeWidth={1.2}
                      strokeDasharray="8 8"
                      opacity={0.55}
                    />
                    <text
                      y={-12}
                      textAnchor="middle"
                      fill={node.accent}
                      fontFamily={MONO_FONT}
                      fontSize={22}
                      fontWeight={700}
                    >
                      {node.num}
                    </text>
                    <text
                      y={20}
                      textAnchor="middle"
                      fill={PALETTE.textPrimary}
                      fontFamily={DISPLAY_FONT}
                      fontSize={22}
                      fontWeight={800}
                    >
                      {node.label}
                    </text>
                  </g>
                )
            })}
          </svg>
        </div>
      </AbsoluteFill>

      <DepthParticles
        globalFrame={globalFrame}
        layer="mid"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />
      <DepthParticles
        globalFrame={globalFrame}
        layer="front"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />
    </AbsoluteFill>
  )
}

/* ============================================================================
 * SCENE 03 — SCALE (6.0s -> 8.5s, 81 frames)
 * Three operational modules in 3-layer parallax with cascade 0% -> 100% seals
 * ========================================================================== */
const Scene03Scale: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const globalFrame = 180 + frame
  const safe = useSafeBox()
  const drift = useCameraDrift("cam_s03", frame, 80, 3.5, globalFrame)

  const trackX = interpolate(frame, [0, 75], [-24, 20], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })
  // Beat punch at 7.2s = local frame 36
  const beatPunch =
    frame >= 36
      ? 1 +
        0.028 *
          Math.sin(Math.min(1, (frame - 36) / 10) * Math.PI) *
          (1 - Math.min(1, (frame - 36) / 20))
      : 1

  const modules = [
    {
      code: "MOD_01",
      title: "DADOS",
      subtitle: "Pipelines & Telemetria",
      delay: 4,
      sealDelay: 18,
      depth: 0.7,
      accent: PALETTE.accentSecondary,
    },
    {
      code: "MOD_02",
      title: "CÓDIGO",
      subtitle: "Build, Testes & QA",
      delay: 11,
      sealDelay: 28,
      depth: 1.0,
      accent: PALETTE.accentPrimary,
    },
    {
      code: "MOD_03",
      title: "ENTREGA",
      subtitle: "Deploy & Operação Real",
      delay: 18,
      sealDelay: 36,
      depth: 1.3,
      accent: PALETTE.accentSecondary,
    },
  ]

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 210, mass: 0.8 },
  })

  return (
    <AbsoluteFill>
      <CinemaBackdrop globalFrame={globalFrame} accentShift={0.35} />
      <DepthParticles
        globalFrame={globalFrame}
        layer="back"
        cameraOffsetX={drift.x + trackX}
        cameraOffsetY={drift.y}
      />

      <AbsoluteFill
        style={{
          paddingTop: safe.top + 84,
          paddingBottom: safe.bottom + 130,
          paddingLeft: safe.left,
          paddingRight: safe.right,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          transform: `translate3d(${clampVal(drift.x, -4, 4)}px, ${clampVal(drift.y, -4, 4)}px, 0) scale(${1 + (beatPunch - 1) * 0.6})`,
        }}
      >
        {/* Section Header */}
        <div
          style={{
            maxWidth: "100%",
            boxSizing: "border-box",
            opacity: headerSpring,
            transform: `translateY(${(1 - headerSpring) * 18}px)`,
          }}
        >
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: safe.isVertical ? 15 : 16,
              fontWeight: 700,
              color: PALETTE.accentPrimary,
              letterSpacing: "0.09em",
              marginBottom: 10,
            }}
          >
            EXECUÇÃO PARALELA // SISTEMAS REAIS
          </div>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: safe.isVertical ? 48 : 70,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              color: PALETTE.textPrimary,
              maxWidth: "100%",
            }}
          >
            EXECUÇÃO EM <span style={{ color: PALETTE.accentPrimary }}>ESCALA REAL</span>
          </div>
        </div>

        {/* 3 Staggered Operational Cards with 3-Layer Parallax */}
        <div
          style={{
            display: "flex",
            flexDirection: safe.isVertical ? "column" : "row",
            gap: safe.isVertical ? 20 : 26,
            alignItems: "stretch",
            justifyContent: "center",
            flex: 1,
            marginTop: safe.isVertical ? 22 : 30,
            marginBottom: 8,
            maxWidth: "100%",
            boxSizing: "border-box",
          }}
        >
          {modules.map((mod) => {
            const cardEnter = spring({
              frame: Math.max(0, frame - mod.delay),
              fps,
              config: { damping: 17, stiffness: 190, mass: 0.85 },
            })
            const pct = Math.round(
              interpolate(frame, [mod.delay + 4, mod.sealDelay + 6], [0, 100], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              }),
            )
            const sealPop = spring({
              frame: Math.max(0, frame - mod.sealDelay),
              fps,
              config: { damping: 14, stiffness: 260, mass: 0.7 },
            })
            const parallaxX = trackX * (mod.depth - 1.0) * 0.35

              return (
                <div
                  key={mod.code}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: safe.isVertical ? "24px 26px" : "32px 30px",
                    borderRadius: 18,
                    backgroundColor: PALETTE.surface,
                    border: `1.5px solid ${pct === 100 ? PALETTE.accentPrimary : PALETTE.borderSubtle}`,
                    boxShadow:
                      pct === 100
                        ? "0 20px 50px rgba(245, 158, 11, 0.16), inset 0 1px 0 rgba(253, 230, 138, 0.35)"
                        : "0 18px 40px rgba(0, 0, 0, 0.4)",
                    opacity: cardEnter,
                    transform: `translate3d(${parallaxX}px, ${(1 - cardEnter) * 44}px, 0)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 14,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: MONO_FONT,
                          fontSize: 15,
                          fontWeight: 700,
                          color: mod.accent,
                          letterSpacing: "0.08em",
                        }}
                      >
                        {mod.code}
                      </span>
                      <span
                        style={{
                          fontFamily: MONO_FONT,
                          fontSize: 13,
                          fontWeight: 700,
                          padding: "5px 12px",
                          borderRadius: 999,
                          backgroundColor: "rgba(245, 158, 11, 0.18)",
                          color: PALETTE.highlight,
                          border: `1px solid ${PALETTE.accentPrimary}`,
                          opacity: sealPop,
                          transform: `scale(${0.7 + sealPop * 0.3})`,
                        }}
                      >
                        OK • 100%
                      </span>
                    </div>

                    <div
                      style={{
                        fontFamily: DISPLAY_FONT,
                        fontSize: safe.isVertical ? 36 : 42,
                        fontWeight: 800,
                        color: PALETTE.textPrimary,
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {mod.title}
                    </div>
                    <div
                      style={{
                        fontFamily: BODY_FONT,
                        fontSize: safe.isVertical ? 19 : 21,
                        fontWeight: 500,
                        color: PALETTE.textSecondary,
                        marginTop: 6,
                      }}
                    >
                      {mod.subtitle}
                    </div>
                  </div>

                  {/* Live Metric + Progress Bar */}
                  <div style={{ marginTop: safe.isVertical ? 16 : 28 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontFamily: MONO_FONT,
                        fontSize: safe.isVertical ? 26 : 32,
                        fontWeight: 700,
                        color: pct === 100 ? PALETTE.highlight : PALETTE.textPrimary,
                        marginBottom: 10,
                      }}
                    >
                      <span>{pct}%</span>
                      <span style={{ fontSize: 15, color: mod.accent, alignSelf: "flex-end" }}>
                        SYNC
                      </span>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: PALETTE.surfaceElevated,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          borderRadius: 4,
                          background: `linear-gradient(90deg, ${PALETTE.accentSecondary}, ${PALETTE.accentPrimary})`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )
          })}
        </div>
      </AbsoluteFill>

      <DepthParticles
        globalFrame={globalFrame}
        layer="mid"
        cameraOffsetX={drift.x + trackX}
        cameraOffsetY={drift.y}
      />
      <DepthParticles
        globalFrame={globalFrame}
        layer="front"
        cameraOffsetX={drift.x + trackX}
        cameraOffsetY={drift.y}
      />
    </AbsoluteFill>
  )
}

/* ============================================================================
 * SCENE 04 — PAYOFF & SEAMLESS LOOP (8.5s -> 12.0s, 105 frames)
 * Unified architecture ring + editorial seal + centripetal loop return (f350-360)
 * Frame 290 (local f35) is peak settled hero composition for thumbnail still!
 * ========================================================================== */
const Scene04PayoffLoop: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const globalFrame = 255 + frame
  const safe = useSafeBox()
  const drift = useCameraDrift("cam_s04", frame, 95, 3, globalFrame)

  // Pull-back 1.10 -> 1.00 through local f51 (10.2s), then subtle loop alignment f95..105
  const pullback = interpolate(frame, [0, 51], [1.1, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  })
  const loopRotate = interpolate(frame, [95, 105], [0, 6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  })
  const loopScale = interpolate(frame, [95, 105], [1.0, 1.03], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })

  const heroSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 17, stiffness: 175, mass: 0.9 },
  })
  const subSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 18, stiffness: 180, mass: 0.85 },
  })

  return (
    <AbsoluteFill>
      <CinemaBackdrop globalFrame={globalFrame} accentShift={0.5} />
      <DepthParticles
        globalFrame={globalFrame}
        layer="back"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />

      {/* Architectural Telemetry Ring gets full pull-back & centripetal loop motion */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${drift.x}px, ${drift.y}px, 0) scale(${pullback * loopScale}) rotate(${drift.rot + loopRotate}deg)`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: safe.isVertical ? "46%" : "49%",
            transform: `translate(-50%, -50%) scale(${0.88 + heroSpring * 0.12})`,
          }}
        >
          <TelemetryRing
            globalFrame={globalFrame}
            size={safe.isVertical ? 540 : 660}
            opacity={0.55}
            showShapes
          />
        </div>
      </AbsoluteFill>

      {/* Hero Payoff Composition — strictly inside Safe Box, calibrated typography */}
      <AbsoluteFill
        style={{
          paddingTop: safe.top + 84,
          paddingBottom: safe.bottom + 130,
          paddingLeft: safe.left,
          paddingRight: safe.right,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          transform: `translate3d(${clampVal(drift.x, -4, 4)}px, ${clampVal(drift.y, -4, 4)}px, 0) scale(${1 + (pullback - 1) * 0.35})`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "9px 18px",
            borderRadius: 999,
            backgroundColor: "rgba(34, 211, 238, 0.14)",
            border: `1px solid ${PALETTE.accentSecondary}`,
            marginBottom: 22,
            maxWidth: "100%",
            opacity: heroSpring,
          }}
        >
          <span
            style={{
              fontFamily: MONO_FONT,
              fontSize: safe.isVertical ? 14 : 16,
              fontWeight: 700,
              color: PALETTE.accentSecondary,
              letterSpacing: "0.09em",
            }}
          >
            GOVERNANÇA + EXECUÇÃO AUTÔNOMA
          </span>
        </div>

        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: safe.isVertical ? 56 : 96,
            fontWeight: 800,
            lineHeight: 1.0,
            letterSpacing: "-0.03em",
            maxWidth: "100%",
            color: PALETTE.textPrimary,
            opacity: heroSpring,
            transform: `translateY(${(1 - heroSpring) * 22}px)`,
            textShadow: "0 16px 44px rgba(0, 0, 0, 0.55)",
          }}
        >
          ARQUITETURA
          <br />
          <span style={{ color: PALETTE.accentPrimary }}>VENCE RUÍDO</span>
        </div>

        <div
          style={{
            marginTop: 26,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 10,
            maxWidth: "100%",
            opacity: subSpring,
            transform: `translateY(${(1 - subSpring) * 16}px)`,
          }}
        >
          {["PLANEJAR", "DECIDIR", "AGIR", "ESCALAR"].map((pill, i) => (
            <div
              key={pill}
              style={{
                fontFamily: MONO_FONT,
                fontSize: safe.isVertical ? 14 : 16,
                fontWeight: 700,
                padding: "8px 15px",
                borderRadius: 8,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${i % 2 === 0 ? PALETTE.accentPrimary : PALETTE.accentSecondary}`,
                color: i % 2 === 0 ? PALETTE.highlight : PALETTE.accentSecondary,
                letterSpacing: "0.08em",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </AbsoluteFill>

      <DepthParticles
        globalFrame={globalFrame}
        layer="mid"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />
      <DepthParticles
        globalFrame={globalFrame}
        layer="front"
        cameraOffsetX={drift.x}
        cameraOffsetY={drift.y}
      />
    </AbsoluteFill>
  )
}

/* ============================================================================
 * MASTER FILM COMPOSITION (360 frames @ 30fps = 12.0s exact)
 * ========================================================================== */
export const PilotFilm: React.FC = () => {
  const frame = useCurrentFrame()
  const safe = useSafeBox()

  const sceneLabel =
    frame < 105
      ? "S01 // HOOK"
      : frame < 180
        ? "S02 // SHIFT"
        : frame < 255
          ? "S03 // SCALE"
          : "S04 // PAYOFF"

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.background }}>
      <TransitionSeries>
        {/* 111 + 81 + 81 + 105 - (6 + 6 + 6) = 360 frames exactly */}
        <TransitionSeries.Sequence durationInFrames={111}>
          <Scene01Hook />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 6 })}
        />
        <TransitionSeries.Sequence durationInFrames={81}>
          <Scene02Shift />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-left" })}
          timing={linearTiming({ durationInFrames: 6 })}
        />
        <TransitionSeries.Sequence durationInFrames={81}>
          <Scene03Scale />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 6 })}
        />
        <TransitionSeries.Sequence durationInFrames={105}>
          <Scene04PayoffLoop />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Persistent Editorial HUD & Synchronized Captions inside Safe Margins */}
      <TopTelemetryBar globalFrame={frame} safe={safe} sceneLabel={sceneLabel} />
      <KineticCaptionBar globalFrame={frame} safe={safe} />

      {/* Deterministic VFX Post Chain (chromatic pulse, vignette, 35mm SVG grain) */}
      <CinemaPostOverlays globalFrame={frame} />
    </AbsoluteFill>
  )
}

/* ============================================================================
 * HIGH-CTR THUMBNAIL STILL (1280x720) — Design System Concept: "2026: AUTONOMIA"
 * ========================================================================== */
export const PilotThumbnail: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.background, overflow: "hidden" }}>
      <CinemaBackdrop globalFrame={290} accentShift={0.45} />

      {/* Left two-thirds: bold high-contrast headline */}
      <div
        style={{
          position: "absolute",
          left: 84,
          top: 90,
          bottom: 90,
          width: 740,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 22,
            fontWeight: 700,
            color: PALETTE.accentSecondary,
            letterSpacing: "0.1em",
            marginBottom: 18,
          }}
        >
          ARQUITETURA DE AGENTES DE IA
        </div>
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 122,
            fontWeight: 800,
            lineHeight: 0.94,
            letterSpacing: "-0.03em",
            color: PALETTE.textPrimary,
          }}
        >
          2026:
          <br />
          <span style={{ color: PALETTE.accentPrimary }}>AUTONOMIA</span>
        </div>
        <div
          style={{
            marginTop: 28,
            width: 260,
            height: 6,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${PALETTE.accentPrimary}, ${PALETTE.accentSecondary})`,
          }}
        />
      </div>

      {/* Right third: luminous amber-cyan nodal prism */}
      <div
        style={{
          position: "absolute",
          right: -40,
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TelemetryRing globalFrame={290} size={560} opacity={0.85} showShapes />
        <div style={{ position: "absolute" }}>
          <Polygon
            points={6}
            radius={115}
            fill="rgba(245, 158, 11, 0.16)"
            stroke={PALETTE.accentPrimary}
            strokeWidth={3}
          />
        </div>
        <div style={{ position: "absolute" }}>
          <Star
            points={4}
            innerRadius={24}
            outerRadius={66}
            fill={PALETTE.accentSecondary}
            stroke={PALETTE.highlight}
            strokeWidth={2}
          />
        </div>
      </div>

      <CinemaPostOverlays globalFrame={290} />
    </AbsoluteFill>
  )
}
