import React from "react";
import { AbsoluteFill } from "remotion";
import { FPS, PAPER, TOTAL, prog } from "./common";
import { Caps, Paper, useT } from "./Parts";
import { B, S1, S2, S3, S4, S5, S6 } from "./Scenes";
import { FdSound } from "./Sound";

export const FIBERDRONE_TOTAL = TOTAL;
export const FiberDroneVideo: React.FC = () => {
  const t = useT();
  const ch: [number, string][] = [[B.s1, "FIG. 1"], [B.s2, "FIG. 2 · WIRELESS"], [B.s3, "FIG. 3 · FIBER"], [B.s4, "FIG. 4 · THE CATCH"], [B.s5, "FIG. 5 · VERDICT"], [B.s6, "FIG. 6 · YOU DECIDE"]];
  let c = ch[0];
  for (const x of ch) if (t >= x[0]) c = x;
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <Paper t={t} fig={c[1]} />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} />
      <Caps t={t} top={1420} />
      <AbsoluteFill style={{ background: PAPER, opacity: prog(t, end - 0.5, end) }} />
      <FdSound />
    </AbsoluteFill>
  );
};
