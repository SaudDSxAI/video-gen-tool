import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FPS, LS, TOTAL, prog } from "./common";
import { Background, LogoBig, WobbleDefs, useT } from "./Parts";
import { SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_ARD_REEL_TINYML_TOTAL = TOTAL;
export const DtArdReelTinymlVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  const small = prog(t, 0.6, 1.0) * (1 - prog(t, LS("t12") - 0.1, LS("t12") + 0.2));
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <SceneList t={t} />
      <LogoBig t={t} from={0} to={0.5} size={360} />
      <LogoBig t={t} from={LS("t12")} to={end} size={340} keep dy={-300} />
      <Img src={staticFile("dt_ard_reel_tinyml/logo.png")} style={{ position: "absolute", left: 60, top: 70, width: 90, mixBlendMode: "lighten", opacity: small }} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
