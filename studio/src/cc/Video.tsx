import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { S1, S2, S3, S4, S5, S6, SEnd, SIntro } from "./Scenes";
import { CcSound } from "./Sound";

export const CC_TOTAL = TOTAL;
export const CcVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <SIntro t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><SEnd t={t} />
      <CcSound />
    </AbsoluteFill>
  );
};
