import React from "react"
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"

export type StudioIntroProps = {
  title: string
  subtitle: string
}

export const StudioIntro: React.FC<StudioIntroProps> = ({ title, subtitle }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120, mass: 0.9 } })
  const subEnter = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 18, stiffness: 110 } })
  const drift = interpolate(frame, [0, 150], [-40, 40])
  const exitOpacity = interpolate(frame, [120, 148], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 25% 20%, #1b2440 0%, #090b12 65%, #040508 100%)",
        color: "#f5f7ff",
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 720,
          height: 720,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(249,115,22,0.22) 0%, rgba(249,115,22,0) 70%)",
          transform: `translate(${drift}px, ${-drift * 0.4}px)`,
        }}
      />
      <div style={{ textAlign: "center", zIndex: 1, padding: "0 120px" }}>
        <div
          style={{
            fontSize: 104,
            fontWeight: 800,
            letterSpacing: "0.08em",
            transform: `translateY(${(1 - enter) * 48}px) scale(${0.94 + enter * 0.06})`,
            opacity: enter,
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 34,
            fontWeight: 400,
            color: "#cbd5e1",
            letterSpacing: "0.04em",
            transform: `translateY(${(1 - subEnter) * 24}px)`,
            opacity: subEnter,
          }}
        >
          {subtitle}
        </div>
      </div>
    </AbsoluteFill>
  )
}
