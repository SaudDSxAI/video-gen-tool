import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Bg, Caps, useT } from "./Parts";
import { S1, S2, S34, S5, S6, S7 } from "./Scenes";
import { VdSound } from "./Sound";

export const DT_VECTORDB_TOTAL = TOTAL;
export const DtVectorDbVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Bg t={t} />
      <S1 t={t} /><S2 t={t} /><S34 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.5, end) }} />
      <VdSound />
    </AbsoluteFill>
  );
};
