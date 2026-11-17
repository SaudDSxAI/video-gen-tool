import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Caps, TopLine, useT } from "./Parts";
import { S0, S1, S2, S3, S4, S5, S6, S7 } from "./Scenes";
import { DtSound } from "./Sound";

export const DT_AI_ENGINEER_TOTAL = TOTAL;
export const DtAiEngineerVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.deep, overflow: "hidden" }}>
      <S0 t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} />
      <TopLine t={t} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: C.deep, opacity: prog(t, end - 0.7, end) }} />
      <DtSound />
    </AbsoluteFill>
  );
};
