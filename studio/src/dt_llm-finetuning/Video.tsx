import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Caps, useT } from "./Parts";
import { SceneA, SceneB, SceneC, SceneD } from "./Scenes";
import { LfSound } from "./Sound";

export const DT_LLM_FINETUNING_TOTAL = TOTAL;
export const DtLlmFinetuningVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <SceneA t={t} /><SceneB t={t} /><SceneC t={t} /><SceneD t={t} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: "#2A2E7A", opacity: prog(t, end - 0.45, end) }} />
      <LfSound />
    </AbsoluteFill>
  );
};
