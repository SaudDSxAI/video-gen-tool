import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Background, LogoBig, WobbleDefs, useT } from "./Parts";
import { Boards, SUB_AT, SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_BP_TOTAL = TOTAL;
export const DtBpVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  const small = prog(t, 0.6, 1.0) * (1 - prog(t, SUB_AT - 0.3, SUB_AT));
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <Boards t={t} />
      <SceneList t={t} />
      <LogoBig t={t} from={SUB_AT + 0.1} to={end} size={380} keep dy={-330} />
      <Img src={staticFile("dt_bp/logo.png")} style={{ position: "absolute", left: 60, top: 70, width: 90, mixBlendMode: "lighten", opacity: small }} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
