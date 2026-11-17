import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL, FPS, prog } from "./common";
import { Paper, useT } from "./Parts";
import { S1, S2, S3, S4, S5, S6, S7, S8, S9 } from "./Scenes";
import { MathSound } from "./Sound";

export const DTMATH_TOTAL = TOTAL;
export const DtMathVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Paper />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} />
      <AbsoluteFill style={{ background: "#ECE8FF", opacity: prog(t, end - 0.5, end) }} />
      <MathSound />
    </AbsoluteFill>
  );
};
