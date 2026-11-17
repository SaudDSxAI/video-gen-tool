import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, LS, TOTAL, prog } from "./common";
import { Background, Deco, LogoBig, WobbleDefs, useT } from "./Parts";
import { SceneList } from "./Scenes";
import { Sound } from "./Sound";

export const DT_ARD_P1V2B_TOTAL = TOTAL;
export const DtArdP1V2BVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <SceneList t={t} />
      <LogoBig t={t} from={0} to={0.5} size={320} />
      <LogoBig t={t} from={LS("p30")} to={end} size={300} keep dy={-170} />
      <Deco t={t} end={end} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
