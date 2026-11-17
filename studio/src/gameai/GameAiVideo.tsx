import React from "react";
import { AbsoluteFill } from "remotion";
import { AMBER, BG, CYAN, LE, LS, TOTAL, WORDS, prog, w } from "./common";
import { Caps, HudFrame, useT } from "./Parts";
import { S1, S2, S3, S4, S5 } from "./Scenes";
import { GameAiSound } from "./Sound";

export const GAMEAI_TOTAL = TOTAL;
export const GameAiVideo: React.FC = () => {
  const t = useT();
  const tBut = w("t2", "but") - 0.12;
  const ch = (t: number): { n: string; label: string; c: string } => {
    if (t < LS("t1") - 0.3) return { n: "01", label: "THE AI TEAMMATE", c: CYAN };
    if (t < tBut) return { n: "02", label: "THE TWIST", c: CYAN };
    if (t < LS("s1") - 0.3) return { n: "02", label: "THE TWIST", c: AMBER };
    if (t < LS("d1") - 0.3) return { n: "03", label: "THE SHIFT", c: AMBER };
    if (t < LS("c1") - 0.3) return { n: "04", label: "THE DIVIDE", c: AMBER };
    return { n: "05", label: "YOUR CALL", c: CYAN };
  };
  const c = ch(t);
  const capAccent = (tt: number) => {
    if (tt < LS("t2") - 0.2) return CYAN;
    if (tt < LS("c1") - 0.3) return AMBER;
    if (tt < LS("c2") - 0.1) return CYAN;
    return AMBER;
  };
  const end = TOTAL / 30;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <S1 t={t} />
      <S2 t={t} />
      <S3 t={t} />
      <S4 t={t} />
      <S5 t={t} />
      <HudFrame t={t} chapter={c.label} chapterNo={c.n} accent={c.c} />
      <Caps t={t} top={1390} accent={capAccent} />
      <AbsoluteFill style={{ background: BG, opacity: prog(t, end - 0.5, end) }} />
      <GameAiSound />
    </AbsoluteFill>
  );
};
