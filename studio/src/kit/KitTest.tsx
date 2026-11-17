import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { HighlightCaptions, Word } from "./HighlightCaptions";
import { LottieIcon } from "./LottieIcon";
import { InkVacuum3D } from "./Ink3D";

const TEXT = "Your robot vacuum finishes cleaning, and drives straight back to its charging station.";
const WORDS: Word[] = TEXT.split(" ").map((w, i) => ({ word: w, start: 0.3 + i * 0.32, end: 0.3 + i * 0.32 + 0.28 }));

export const KitTest: React.FC = () => (
  <AbsoluteFill style={{ background: "#F6F0E8" }}>
    <div style={{ position: "absolute", left: 90, top: 300, width: 900, height: 700 }}>
      <InkVacuum3D width={900} height={700} />
    </div>
    <Sequence from={20}>
      <LottieIcon file="star_pop" size={300} x={820} y={300} />
    </Sequence>
    <HighlightCaptions words={WORDS} />
  </AbsoluteFill>
);
