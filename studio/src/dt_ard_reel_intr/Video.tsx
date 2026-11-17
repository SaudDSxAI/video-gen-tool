import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS, LS, TOTAL, prog } from "./common";
import { Background, WobbleDefs, useT } from "./Parts";
import { SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_ARD_REEL_INTR_TOTAL = TOTAL;
export const DtArdReelIntrVideo: React.FC = () => {
  const t = useT();
  void FPS; void LS; void prog;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <SceneList t={t} />
      <Img src={staticFile("dt_ard_reel_intr/logo.png")} style={{ position: "absolute", left: 60, top: 70, width: 90, mixBlendMode: "lighten" }} />
      <Sound />
    </AbsoluteFill>
  );
};
