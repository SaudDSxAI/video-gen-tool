import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL, FPS } from "./common";
import { Paper, useT } from "./Parts";
import { S1, S2a, S2b, S2c, S2d, S2e, S3, S4, S5, S6a, S6b, S7, S8, S9 } from "./Scenes";
import { XfSound } from "./Sound";

export const XFMR_TOTAL = TOTAL;
export const XfmrVideo: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Paper />
      <S1 t={t} /><S2a t={t} /><S2b t={t} /><S2c t={t} /><S2d t={t} /><S2e t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6a t={t} /><S6b t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} />
      <XfSound />
    </AbsoluteFill>
  );
};
