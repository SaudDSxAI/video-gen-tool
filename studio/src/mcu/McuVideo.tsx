import React from "react";
import { AbsoluteFill } from "remotion";
import { Bg, Scene, useT } from "./Parts";
import { S1Hook, S2Uno, S3Mega, S8Outro } from "./Scenes";
import { S4Esp, S5Pico, S6Stm, S7Decide } from "./Scenes2";
import { McuSound } from "./Sound";
import { LS, TOTAL, prog } from "./common";
import { theme } from "./theme";

export const MCU_TOTAL = TOTAL;
const F = (id: string) => LS(id) - 0.5;      // a scene starts 0.5 s before its first line
export const McuVideo: React.FC = () => {
  const t = useT();
  const end = TOTAL / 30;
  const out = 1 - prog(t, end - 1.0, end);
  const inn = prog(t, 0, 0.5);
  const S = [0, F("s2a"), F("s3a"), F("s4a"), F("s5a"), F("s6a"), F("s7a"), F("s8a"), end + 1];
  return (
    <AbsoluteFill style={{ background: theme.bg, overflow: "hidden" }}>
      <Bg t={t} />
      <AbsoluteFill style={{ opacity: out * inn }}>
        <Scene t={t} from={S[0]} to={S[1] + 0.5} fadeIn={0} ><S1Hook t={t} /></Scene>
        <Scene t={t} from={S[1]} to={S[2] + 0.5}><S2Uno t={t} /></Scene>
        <Scene t={t} from={S[2]} to={S[3] + 0.5}><S3Mega t={t} /></Scene>
        <Scene t={t} from={S[3]} to={S[4] + 0.5}><S4Esp t={t} /></Scene>
        <Scene t={t} from={S[4]} to={S[5] + 0.5}><S5Pico t={t} /></Scene>
        <Scene t={t} from={S[5]} to={S[6] + 0.5}><S6Stm t={t} /></Scene>
        <Scene t={t} from={S[6]} to={S[7] + 0.5}><S7Decide t={t} /></Scene>
        <Scene t={t} from={S[7]} to={S[8]} fadeOut={0}><S8Outro t={t} /></Scene>
      </AbsoluteFill>
      <McuSound />
    </AbsoluteFill>
  );
};
