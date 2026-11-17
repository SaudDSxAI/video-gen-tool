import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FPS, TOTAL, prog } from "./common";
import { Bg, Caps, useT } from "./Parts";
import { SA, SB, SC, SD, SE, SF, SG } from "./Scenes";
import { RagSound } from "./Sound";

export const DT_RAG_TOTAL = TOTAL;
export const DtRagVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Bg t={t} />
      <SA t={t} /><SB t={t} /><SC t={t} /><SD t={t} /><SE t={t} /><SF t={t} /><SG t={t} />
      <Caps t={t} />
      <AbsoluteFill style={{ background: C.bg, opacity: prog(t, end - 0.6, end) }} />
      <RagSound />
    </AbsoluteFill>
  );
};
