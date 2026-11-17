import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { S0, S1 } from "./ScenesA";
import { S3, S4, S5 } from "./ScenesB";
import { S6, S7, S8 } from "./ScenesC";
import { WcSound } from "./Sound";

export const WC_TOTAL = TOTAL;
export const WcVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <S0 t={t} /><S1 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} />
      <WcSound />
    </AbsoluteFill>
  );
};
