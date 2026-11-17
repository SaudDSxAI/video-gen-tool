import React from "react";
import { AbsoluteFill } from "remotion";
import { AMBER, BG, CYAN, LS, TOTAL, prog } from "./common";
import { Caps, HudFrame, useT } from "./Parts";
import { B, S1, S2, S3, S4, S5, S6, S7, S8, S9 } from "./Scenes";
import { GameAi2Sound } from "./Sound";

export const GAMEAI2_TOTAL = TOTAL;
export const GameAi2Video: React.FC = () => {
  const t = useT();
  const chapters: [number, string, string, string][] = [
    [B.s1, "01", "THE AI TEAMMATE", CYAN],
    [B.s2, "02", "BIGGER IDEAS", CYAN],
    [B.s3, "03", "A SHOPKEEPER WHO LISTENS", CYAN],
    [B.s4, "04", "ENEMIES THAT LEARN", CYAN],
    [B.s5, "05", "WORLDS THAT REACT", CYAN],
    [B.s6, "06", "FASTER CREATION", CYAN],
    [B.s7, "07", "EXPLORING THE IDEA", AMBER],
    [B.s8, "08", "MORE ALIVE", CYAN],
    [B.s9, "09", "YOUR CALL", AMBER],
  ];
  let c = chapters[0];
  for (const ch of chapters) if (t >= ch[0]) c = ch;
  const capAccent = (tt: number) => (tt >= B.s7 && tt < B.s8) || tt >= B.s9 ? AMBER : CYAN;
  const end = TOTAL / 30;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} />
      <HudFrame t={t} chapter={c[2]} chapterNo={c[1]} accent={c[3]} />
      <Caps t={t} top={1390} accent={capAccent} />
      <AbsoluteFill style={{ background: BG, opacity: prog(t, end - 0.5, end) }} />
      <GameAi2Sound />
    </AbsoluteFill>
  );
};
