import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, LS, TOTAL, prog } from "./common";
import { Background, Caps, Deco, LogoBig, WobbleDefs, useT } from "./Parts";
import { S0, S1, S2, S3, S4, S5, S6 } from "./Scenes";
import { Sound } from "./Sound";

export const DT_AGENT1_TOTAL = TOTAL;
export const DtAgent1Video: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.navy, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <S0 t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} total={end} />
      <LogoBig t={t} from={0} to={0.9} size={320} />
      <LogoBig t={t} from={LS(59)} to={end} size={300} keep dy={-130} />
      <Deco t={t} end={end} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: C.navy, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
