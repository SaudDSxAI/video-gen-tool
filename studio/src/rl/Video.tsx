import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { SMaze } from "./ScenesMaze";
import { SGo } from "./ScenesGo";
import { SChat } from "./ScenesChat";
import { SEnd, SKey, STitle } from "./ScenesEnd";
import { RlSound } from "./Sound";

export const RL_TOTAL = TOTAL;
export const RlVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <STitle t={t} /><SMaze t={t} /><SGo t={t} /><SChat t={t} /><SKey t={t} /><SEnd t={t} />
      <RlSound />
    </AbsoluteFill>
  );
};
