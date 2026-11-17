import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { Bg, useT } from "./Parts";
import { S1, S2, S3, S4 } from "./ScenesA";
import { S5, S6, S7, S8 } from "./ScenesB";
import { InvSound } from "./Sound";

export const INV_TOTAL = TOTAL;
export const InverterVideo: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} />
      <InvSound />
    </AbsoluteFill>
  );
};
