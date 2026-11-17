import React from "react";
import { AbsoluteFill } from "remotion";
import { PS, T, TOTAL } from "./common";
import { Bg, Progress, useT } from "./Parts";
import { S0, S1, S2 } from "./ScenesA";
import { S3, S4, S5 } from "./ScenesB";
import { S6, S7, S8, S9 } from "./ScenesC";
import { S10, S11, S12, S13 } from "./ScenesD";
import { LlmSound } from "./Sound";

export const LLM_TOTAL = TOTAL;
export const LlmVideo: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <S0 t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} /><S11 t={t} /><S12 t={t} /><S13 t={t} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><Progress t={t} from={PS.p01} to={T.s12[1]} /></svg>
      <LlmSound />
    </AbsoluteFill>
  );
};
