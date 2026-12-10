import React from "react"
import { Composition } from "remotion"
import { StudioIntro } from "./StudioIntro"

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StudioIntro"
        component={StudioIntro}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: "MOTION STUDIO",
          subtitle: "Autonomous AI Storytelling & Animation",
        }}
      />
    </>
  )
}
