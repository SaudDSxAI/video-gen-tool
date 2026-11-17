import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Caps, useT } from "./Parts";
import { S1, S2, S3, S4, S5, S6 } from "./Scenes";
import { PfSound } from "./Sound";

export const DT_PROMPT_FINETUNE_TOTAL = TOTAL;
export const DtPromptFinetuneVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.green, overflow: "hidden" }}>
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: C.green, opacity: prog(t, end - 0.5, end) }} />
      <PfSound />
    </AbsoluteFill>
  );
};
