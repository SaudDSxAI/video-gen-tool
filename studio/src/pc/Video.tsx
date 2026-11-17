import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { SCtx, SEnd, SFix, SIntro, SOrder, SP1, SP2, SPile, SRefund, STurn, SVs } from "./Scenes";
import { PcSound } from "./Sound";

export const PC_TOTAL = TOTAL;
export const PcVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <SIntro t={t} /><SRefund t={t} /><SOrder t={t} /><SFix t={t} /><SPile t={t} /><SP1 t={t} /><SP2 t={t} /><STurn t={t} /><SCtx t={t} /><SVs t={t} /><SEnd t={t} />
      <PcSound />
    </AbsoluteFill>
  );
};
