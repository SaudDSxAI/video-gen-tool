import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BG, FPS, N_SEC, SEC_END, SEC_START, TOTAL, wordAt } from "./common";
import { S1, S2 } from "./Scenes1";
import { S3 } from "./Scenes2";
import { S4 } from "./Scenes3";
import { S5 } from "./Scenes4";
import { S6 } from "./Scenes5";
import { S7 } from "./Scenes6";
import { S8 } from "./Scenes7";
import { Tray } from "./Parts";
import { trayAt } from "./Build";
import { WeedBotSound } from "./Sound";

export const WEEDBOT_TOTAL = TOTAL;
/** a scene lives from `from` to `to`; it fades in over 0.3 s on top of the old scene, which stays underneath until covered */
const Win: React.FC<React.PropsWithChildren<{ from: number; to: number; fade?: number }>> = ({ from, to, fade = 0.3, children }) => {
  const t = useCurrentFrame() / FPS;
  if (!(t >= from && t < to)) return null;
  const o = fade > 0 ? Math.min(1, Math.max(0, (t - from) / fade)) : 1;
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
const L = SEC_START;
const TrayLayer: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const at = React.useMemo(trayAt, []);
  const o = Math.min(1, Math.max(0, (t - (L(3) - 0.2)) * 2)) * (1 - Math.min(1, Math.max(0, (t - (wordAt(8, "together") + 0.2)) * 2)));
  return <Tray t={t} at={at} o={o} />;
};
export const WeedBotVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Win from={0} to={L(2) + 0.2} fade={0.5}><S1 /></Win>
      <Win from={L(2) - 0.2} to={L(3) + 0.3}><S2 /></Win>
      <Win from={L(3) - 0.2} to={L(4) + 0.3}><S3 /></Win>
      <Win from={L(4) - 0.2} to={L(5) + 0.3}><S4 /></Win>
      <Win from={L(5) - 0.2} to={L(6) + 0.3}><S5 /></Win>
      <Win from={L(6) - 0.2} to={L(7) + 0.3}><S6 /></Win>
      <Win from={L(7) - 0.2} to={L(8) + 0.3}><S7 /></Win>
      <Win from={L(8) - 0.2} to={9999}><S8 /></Win>
      <TrayLayer />
      <WeedBotSound />
    </AbsoluteFill>
  );
};
