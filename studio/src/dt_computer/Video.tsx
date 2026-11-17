import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Background, LogoBig, WobbleDefs, useT } from "./Parts";
import { SUB_AT, SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_COMPUTER_TOTAL = TOTAL;
export const DtComputerVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  const small = prog(t, 0.6, 1.0) * (1 - prog(t, SUB_AT - 0.3, SUB_AT));
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <AbsoluteFill style={{ transform: "translateY(60px)" }}><SceneList t={t} /></AbsoluteFill>
      <LogoBig t={t} from={SUB_AT + 1} to={end} size={320} keep dy={-560} />
      <Img src={staticFile("dt_computer/logo.png")} style={{ position: "absolute", left: 60, top: 70, width: 90, mixBlendMode: "lighten", opacity: small }} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
