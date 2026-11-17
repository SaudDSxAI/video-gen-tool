import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS, LS, TOTAL, prog } from "./common";
import { Background, LogoBig, WobbleDefs, useT } from "./Parts";
import { SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_ARD_REEL_CLOCK_TOTAL = TOTAL;
export const DtArdReelClockVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  const lo = prog(t, 0.6, 1.2) * (1 - prog(t, LS("r08") - 0.5, LS("r08")));
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <SceneList t={t} />
      <Img src={staticFile("dt_ard_reel_clock/logo.png")} style={{ position: "absolute", left: 60, top: 70, width: 90, mixBlendMode: "lighten", opacity: lo }} />
      <LogoBig t={t} from={LS("r08") - 0.1} to={end} size={340} keep dy={-200} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
