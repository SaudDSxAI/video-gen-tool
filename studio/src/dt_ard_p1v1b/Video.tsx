import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Background, Deco, LogoBig, WobbleDefs, useT } from "./Parts";
import { SOpen, S1, S2, S3, S4, S5, S9 } from "./Scenes";
import { Sound } from "./Sound";
import { LS } from "./common";

export const DT_ARD_P1V1B_TOTAL = TOTAL;
export const DtArdP1V1BVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <WobbleDefs t={t} />
      <Background />
      <SOpen t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S9 t={t} />
      <LogoBig t={t} from={0} to={0.5} size={320} />
      <LogoBig t={t} from={LS("l26")} to={end} size={300} keep dy={-170} />
      <Deco t={t} end={end} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.7, end) }} />
      <Sound />
    </AbsoluteFill>
  );
};
