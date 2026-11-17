import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL, FPS, prog } from "./common";
import { Paper, useT } from "./Parts";
import { Demo } from "./Demo";
import { S1, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17 } from "./Scenes";
import { IndSound } from "./Sound";

export const INDUCTION_TOTAL = TOTAL;
export const InductionVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Paper />
      <S1 t={t} /><Demo t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} /><S11 t={t} /><S12 t={t} /><S13 t={t} /><S14 t={t} /><S15 t={t} /><S16 t={t} /><S17 t={t} />
      <AbsoluteFill style={{ background: "#12365F", opacity: prog(t, end - 0.5, end) }} />
      <IndSound />
    </AbsoluteFill>
  );
};
