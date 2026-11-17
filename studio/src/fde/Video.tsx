import React from "react";
import { AbsoluteFill } from "remotion";
import { FPS, PAPER, TOTAL, prog } from "./common";
import { Caps, Paper, useT } from "./Parts";
import { B, S1, S2, S3, S4, S5 } from "./Scenes";
import { FdeSound } from "./Sound";

export const FDE_TOTAL = TOTAL;
export const FdeVideo: React.FC = () => {
  const t = useT();
  const ch: [number, string][] = [[B.s1, "01 The job"], [B.s2, "02 What they do"], [B.s3, "03 The hard part"], [B.s4, "04 Who is hiring"], [B.s5, "05 Follow"]];
  let c = ch[0];
  for (const x of ch) if (t >= x[0]) c = x;
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: PAPER, overflow: "hidden" }}>
      <Paper t={t} chapter={c[1]} />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} />
      <Caps t={t} top={1430} />
      <AbsoluteFill style={{ background: PAPER, opacity: prog(t, end - 0.5, end) }} />
      <FdeSound />
    </AbsoluteFill>
  );
};
