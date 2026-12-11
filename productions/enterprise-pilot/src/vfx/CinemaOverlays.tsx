import React from "react"
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion"
import { noise2D } from "@remotion/noise"
import { Polygon, Star } from "@remotion/shapes"

export const PALETTE = {
  background: "#0E1116",
  surface: "#161B22",
  surfaceElevated: "#1F2631",
  borderSubtle: "#2A3342",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  accentPrimary: "#F59E0B",
  accentSecondary: "#22D3EE",
  highlight: "#FDE68A",
} as const

export const IMPACT_FRAMES = [0, 12, 105, 180, 216, 255]

export function useCameraDrift(
  seed: string,
  frame: number,
  freq = 85,
  ampPx = 5,
  globalFrame?: number,
): { x: number; y: number; rot: number } {
  const f = globalFrame ?? frame
  // Converge drift to 0 at loop boundary (f354..f360) for seamless match-cut
  const loopDamp =
    f >= 352
      ? interpolate(f, [352, 360], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
      : f <= 6
        ? interpolate(f, [0, 6], [0.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        : 1

  const x = noise2D(`${seed}_x`, frame / freq, 0.31) * ampPx * loopDamp
  const y = noise2D(`${seed}_y`, frame / freq, 1.73) * ampPx * loopDamp
  const rot = noise2D(`${seed}_r`, frame / (freq * 1.4), 2.91) * 0.45 * loopDamp
  return { x, y, rot }
}

type BackdropProps = {
  globalFrame: number
  accentShift?: number // 0 = amber dominant, 1 = cyan dominant
}

export const CinemaBackdrop: React.FC<BackdropProps> = ({ globalFrame, accentShift = 0 }) => {
  const { width, height } = useVideoConfig()
  const driftX = noise2D("bg_grid_x", globalFrame / 140, 0.1) * 14
  const driftY = noise2D("bg_grid_y", globalFrame / 140, 0.8) * 14

  const amberX = 18 + Math.sin((globalFrame / 360) * Math.PI * 2) * 6
  const amberY = 16 + Math.cos((globalFrame / 360) * Math.PI * 2) * 5
  const cyanX = 82 - Math.sin((globalFrame / 360) * Math.PI * 2) * 6
  const cyanY = 82 - Math.cos((globalFrame / 360) * Math.PI * 2) * 5

  const amberOpacity = interpolate(accentShift, [0, 1], [0.24, 0.14])
  const cyanOpacity = interpolate(accentShift, [0, 1], [0.15, 0.25])

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.background,
        overflow: "hidden",
      }}
    >
      {/* Active radial key & rim lighting from frame 0 — zero black frames */}
      <div
        style={{
          position: "absolute",
          inset: -80,
          background: [
            `radial-gradient(circle at ${amberX}% ${amberY}%, rgba(245, 158, 11, ${amberOpacity}) 0%, rgba(245, 158, 11, 0) 48%)`,
            `radial-gradient(circle at ${cyanX}% ${cyanY}%, rgba(34, 211, 238, ${cyanOpacity}) 0%, rgba(34, 211, 238, 0) 52%)`,
            `radial-gradient(circle at 50% 50%, #161C26 0%, ${PALETTE.background} 78%)`,
          ].join(", "),
        }}
      />

      {/* Architectural precision grid (0.3x parallax layer) */}
      <svg
        width={width + 160}
        height={height + 160}
        style={{
          position: "absolute",
          left: -80,
          top: -80,
          transform: `translate3d(${driftX * 0.3}px, ${driftY * 0.3}px, 0)`,
          opacity: 0.065,
        }}
      >
        <defs>
          <pattern id="archGridMajor" width="96" height="96" patternUnits="userSpaceOnUse">
            <path d="M 96 0 L 0 0 0 96" fill="none" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="0" cy="0" r="1.5" fill="#F59E0B" opacity="0.65" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#archGridMajor)" />
      </svg>

      {/* Subtle horizon telemetry beam */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "50%",
          height: 1,
          background:
            "linear-gradient(90deg, rgba(34,211,238,0) 0%, rgba(34,211,238,0.22) 28%, rgba(245,158,11,0.28) 72%, rgba(245,158,11,0) 100%)",
          transform: `translateY(${driftY * 0.45}px)`,
        }}
      />
    </AbsoluteFill>
  )
}

type DepthParticlesProps = {
  globalFrame: number
  layer: "back" | "mid" | "front"
  cameraOffsetX?: number
  cameraOffsetY?: number
}

const LAYER_CONFIG = {
  back: { count: 14, parallax: 0.3, minR: 2, maxR: 4, blur: 0, opacity: 0.32 },
  mid: { count: 12, parallax: 1.0, minR: 3, maxR: 5.5, blur: 0, opacity: 0.5 },
  front: { count: 8, parallax: 1.4, minR: 7, maxR: 13, blur: 3, opacity: 0.24 },
} as const

export const DepthParticles: React.FC<DepthParticlesProps> = ({
  globalFrame,
  layer,
  cameraOffsetX = 0,
  cameraOffsetY = 0,
}) => {
  const { width, height } = useVideoConfig()
  const cfg = LAYER_CONFIG[layer]

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: cfg.count }).map((_, i) => {
        const baseX = ((noise2D(`px_${layer}_${i}`, 0.13, i * 0.7) + 1) * 0.5) * width
        const baseY = ((noise2D(`py_${layer}_${i}`, 0.71, i * 0.9) + 1) * 0.5) * height

        const floatX = noise2D(`fx_${layer}_${i}`, globalFrame / 110, i * 0.37) * 34 * cfg.parallax
        const floatY = noise2D(`fy_${layer}_${i}`, globalFrame / 110, i * 0.83) * 28 * cfg.parallax

        const radius =
          cfg.minR + ((noise2D(`pr_${layer}_${i}`, 0.4, i) + 1) * 0.5) * (cfg.maxR - cfg.minR)
        const isAmber = i % 2 === 0
        const pulse = 0.65 + 0.35 * Math.sin((globalFrame / 28) + i * 1.3)

        return (
          <div
            key={`${layer}-${i}`}
            style={{
              position: "absolute",
              left: baseX + floatX + cameraOffsetX * cfg.parallax,
              top: baseY + floatY + cameraOffsetY * cfg.parallax,
              width: radius * 2,
              height: radius * 2,
              borderRadius: "50%",
              backgroundColor: isAmber ? PALETTE.accentPrimary : PALETTE.accentSecondary,
              opacity: cfg.opacity * pulse,
              filter: cfg.blur > 0 ? `blur(${cfg.blur}px)` : undefined,
              boxShadow: isAmber
                ? "0 0 12px rgba(245,158,11,0.45)"
                : "0 0 12px rgba(34,211,238,0.45)",
            }}
          />
        )
      })}
    </AbsoluteFill>
  )
}

type TelemetryRingProps = {
  globalFrame: number
  size?: number
  opacity?: number
  showShapes?: boolean
}

export const TelemetryRing: React.FC<TelemetryRingProps> = ({
  globalFrame,
  size = 540,
  opacity = 0.32,
  showShapes = true,
}) => {
  const progress = (globalFrame % 360) / 360
  const rotationDeg = progress * 360
  const counterRotationDeg = -progress * 180
  const r = size * 0.44
  const circumference = 2 * Math.PI * r
  const dashOffset = circumference * (1 - Math.max(0.08, progress))

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        opacity,
        pointerEvents: "none",
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Outer precision circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={PALETTE.borderSubtle}
          strokeWidth={1.5}
          strokeDasharray="6 10"
        />
        {/* Active progress arc closing at frame 360 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={PALETTE.accentSecondary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        {/* Inner amber orbital arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r * 0.78}
          fill="none"
          stroke={PALETTE.accentPrimary}
          strokeWidth={1.5}
          strokeDasharray={`${r * 0.6} ${r * 1.4}`}
          transform={`rotate(${rotationDeg} ${size / 2} ${size / 2})`}
        />
        {/* 24 radial ticks */}
        {Array.from({ length: 24 }).map((_, idx) => {
          const angle = (idx / 24) * Math.PI * 2 + (rotationDeg * Math.PI) / 180
          const inner = r + 8
          const outer = r + (idx % 6 === 0 ? 20 : 13)
          const x1 = size / 2 + Math.cos(angle) * inner
          const y1 = size / 2 + Math.sin(angle) * inner
          const x2 = size / 2 + Math.cos(angle) * outer
          const y2 = size / 2 + Math.sin(angle) * outer
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={idx % 6 === 0 ? PALETTE.accentPrimary : PALETTE.textSecondary}
              strokeWidth={idx % 6 === 0 ? 2 : 1}
              opacity={idx % 6 === 0 ? 0.85 : 0.45}
            />
          )
        })}
      </svg>

      {showShapes && (
        <>
          {/* Rotating geometric Polygon from @remotion/shapes */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: `translate(-50%, -50%) rotate(${counterRotationDeg}deg)`,
              opacity: 0.42,
            }}
          >
            <Polygon
              points={6}
              radius={size * 0.27}
              fill="none"
              stroke={PALETTE.accentSecondary}
              strokeWidth={1.2}
            />
          </div>
          {/* Core Star emblem from @remotion/shapes */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: `translate(-50%, -50%) rotate(${rotationDeg * 0.5}deg)`,
              opacity: 0.55,
            }}
          >
            <Star
              points={4}
              innerRadius={size * 0.032}
              outerRadius={size * 0.085}
              fill="rgba(245, 158, 11, 0.25)"
              stroke={PALETTE.accentPrimary}
              strokeWidth={1.5}
            />
          </div>
        </>
      )}
    </div>
  )
}

export const CinemaPostOverlays: React.FC<{ globalFrame?: number }> = ({ globalFrame }) => {
  const currentFrame = useCurrentFrame()
  const frame = globalFrame ?? currentFrame
  const { width, height } = useVideoConfig()

  // Chromatic impact pulse decaying quickly after each impact frame
  let impactStrength = 0
  for (const imp of IMPACT_FRAMES) {
    const dt = frame - imp
    if (dt >= 0 && dt <= 10) {
      const local = interpolate(dt, [0, 2, 10], [0.85, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
      impactStrength = Math.max(impactStrength, local)
    }
  }

  const grainSeed = (frame % 360) + 1

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Chromatic pulse edge accent on key impacts */}
      {impactStrength > 0.02 && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              boxShadow: `inset ${impactStrength * 14}px 0 ${impactStrength * 34}px rgba(245, 158, 11, ${impactStrength * 0.28}), inset -${impactStrength * 14}px 0 ${impactStrength * 34}px rgba(34, 211, 238, ${impactStrength * 0.28})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: 3,
              background: `linear-gradient(90deg, ${PALETTE.accentPrimary}, ${PALETTE.accentSecondary})`,
              opacity: impactStrength * 0.75,
            }}
          />
        </>
      )}

      {/* Editorial vignette — preserves depth without crushing shadows to black */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(14,17,22,0) 56%, rgba(6,8,11,0.48) 100%)",
        }}
      />

      {/* Deterministic 35mm SVG film grain (seed={frame}) */}
      <svg
        width={width}
        height={height}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.055,
          mixBlendMode: "overlay",
        }}
      >
        <filter id={`filmGrain_${grainSeed}`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.72"
            numOctaves="2"
            stitchTiles="stitch"
            seed={grainSeed}
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#filmGrain_${grainSeed})`} />
      </svg>
    </AbsoluteFill>
  )
}
