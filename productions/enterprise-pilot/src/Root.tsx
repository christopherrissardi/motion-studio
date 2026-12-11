import React from "react"
import { Composition, Still } from "remotion"
import { PilotFilm, PilotThumbnail } from "./PilotFilm"

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PilotMaster16x9"
        component={PilotFilm}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="PilotVertical9x16"
        component={PilotFilm}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still
        id="PilotThumbnail"
        component={PilotThumbnail}
        width={1280}
        height={720}
      />
    </>
  )
}
