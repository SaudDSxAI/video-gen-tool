import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { Bg, useT } from "./Parts";
import { S1, S2, S4, S6, S7 } from "./Scenes";
import { RelaySound } from "./Sound";

export const RELAY_TOTAL = TOTAL;
export const RelayVideo: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <S1 t={t} /><S2 t={t} /><S4 t={t} /><S6 t={t} /><S7 t={t} />
      <RelaySound />
    </AbsoluteFill>
  );
};
