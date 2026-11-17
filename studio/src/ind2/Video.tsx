import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { SA, SB } from "./ScenesA";
import { SZ } from "./ScenesZ";
import { SComp, SEff, SFact, SLift, SMag, SRecap } from "./ScenesC";
import { IndSound } from "./Sound";

export const IND_TOTAL = TOTAL;
export const IndVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <SA t={t} /><SB t={t} /><SZ t={t} /><SComp t={t} /><SEff t={t} /><SMag t={t} /><SLift t={t} /><SFact t={t} /><SRecap t={t} />
      <IndSound />
    </AbsoluteFill>
  );
};
