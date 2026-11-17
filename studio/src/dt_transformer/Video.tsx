import React from "react";
import { AbsoluteFill } from "remotion";
import { BOARD, FPS, TOTAL, prog } from "./common";
import { Board, Caps, ChalkDefs, useT } from "./Parts";
import { B, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13 } from "./Scenes";
import { TfSound } from "./Sound";

export const DT_TRANSFORMER_TOTAL = TOTAL;
export const DtTransformerVideo: React.FC = () => {
  const t = useT();
  const ch: [number, string][] = [
    [B.s1, "TRANSFORMER"], [B.s2, "WHAT IS A MODEL?"], [B.s3, "WHAT IT DOES"], [B.s4, "STEP 1: TOKENS"], [B.s5, "STEP 2: ATTENTION"],
    [B.s6, "ATTENTION WEIGHTS"], [B.s7, "STEP 3: LAYERS"], [B.s8, "STEP 4: NEXT TOKEN"], [B.s9, "TRAINING"], [B.s10, "SCALE UP"],
    [B.s11, "LLM"], [B.s12, "CHATGPT"], [B.s13, "SUBSCRIBE"],
  ];
  let c = ch[0];
  for (const x of ch) if (t >= x[0]) c = x;
  const end = TOTAL / FPS;
  return (
    <AbsoluteFill style={{ background: BOARD, overflow: "hidden" }}>
      <ChalkDefs />
      <Board t={t} label={c[1]} />
      <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} /><S11 t={t} /><S12 t={t} /><S13 t={t} />
      <Caps t={t} top={1500} />
      <AbsoluteFill style={{ background: BOARD, opacity: prog(t, end - 0.5, end) }} />
      <TfSound />
    </AbsoluteFill>
  );
};
