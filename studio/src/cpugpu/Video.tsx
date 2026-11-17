import React from "react";
import { AbsoluteFill } from "remotion";
import { BG, BLUE, FPS, GREEN, TOTAL, prog } from "./common";
import { Arena, Caps, useT } from "./Parts";
import { B, S1, S2, S3, S4, S5, S6 } from "./Scenes";
import { CgSound } from "./Sound";

export const CPUGPU_TOTAL = TOTAL;
export const CpuGpuVideo: React.FC = () => {
  const t = useT();
  const ch: [number, string, number][] = [[B.s1, "CPU vs GPU", 0], [B.s2, "01 The CPU", -1], [B.s3, "02 The GPU", 1], [B.s4, "03 GPUs at work", 1], [B.s5, "04 In one line", 0], [B.s6, "Follow", 0]];
  let c = ch[0];
  for (const x of ch) if (t >= x[0]) c = x;
  const accent = (tt: number, word: string) => (/CPU/.test(word) ? BLUE : /GPU/.test(word) ? GREEN : tt >= B.s2 && tt < B.s3 ? BLUE : tt >= B.s3 && tt < B.s5 ? GREEN : tt >= B.s5 && tt < B.s6 ? (tt < w40() ? BLUE : GREEN) : tt < B.s2 ? BLUE : GREEN);
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Arena t={t} side={c[2]} chapter={c[1]} />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} />
      <Caps t={t} top={1390} accent={accent} />
      <AbsoluteFill style={{ background: BG, opacity: prog(t, end - 0.5, end) }} />
      <CgSound />
    </AbsoluteFill>
  );
};
import { w } from "./common";
const w40 = () => w("e1", "and");
