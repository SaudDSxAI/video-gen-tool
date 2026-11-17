import React from "react";
import { AbsoluteFill } from "remotion";
import { BG, TOTAL, FPS, prog } from "./common";
import { Paper, useT } from "./Parts";
import { S1, S2, S3, S4 } from "./ScenesA";
import { S5, S6, S7, S8, S9, S10 } from "./ScenesB";
import { IdeasSound } from "./Sound";

export const DTIDEAS_TOTAL = TOTAL;
export const DtIdeasVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Paper />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} end={end - 0.6} />
      <AbsoluteFill style={{ background: BG, opacity: prog(t, end - 0.5, end) }} />
      <IdeasSound />
    </AbsoluteFill>
  );
};
