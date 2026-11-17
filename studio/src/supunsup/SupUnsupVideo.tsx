import React from "react";
import { AbsoluteFill } from "remotion";
import { HighlightCaptions } from "../kit/HighlightCaptions";
import { INK, K, TOTAL, WORDS, YEL, clamp, prog } from "./common";
import { Bg, Scene, useT } from "./Parts";
import { SceneA, SceneB, SceneC, SceneDE, SceneF } from "./Scenes";
import { SupUnsupSound } from "./Sound";

export const SUPUNSUP_TOTAL = TOTAL;
export const SupUnsupVideo: React.FC = () => {
  const t = useT();
  const k = K();
  const sup = prog(t, 4.2, 4.8) * (1 - prog(t, 14.3, 14.8));
  const unsup = prog(t, 14.3, 14.8) * (1 - prog(t, 22.3, 22.8));
  const loop = prog(t, 29.15, 29.9);
  return (
    <AbsoluteFill style={{ background: "#0d0724", overflow: "hidden" }}>
      <Bg t={t} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: sup * 0.9, background: "radial-gradient(circle at 30% 30%, #6bd12033 0%, transparent 55%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: unsup * 0.9, background: "radial-gradient(circle at 70% 35%, #b388ff40 0%, transparent 55%)" }} />
      <Scene t={t} from={0} to={4.6} punch={0} fade={0}><SceneA /></Scene>
      <Scene t={t} from={4.45} to={10.4}><SceneB /></Scene>
      <Scene t={t} from={10.25} to={14.75}><SceneC /></Scene>
      <Scene t={t} from={14.55} to={22.7}><SceneDE /></Scene>
      <Scene t={t} from={22.5} to={30}><SceneF /></Scene>
      {/* last second: dissolve back into the first picture, so the loop feels seamless */}
      {loop > 0 && <AbsoluteFill style={{ opacity: loop, background: "#0d0724" }}><Bg t={0} /><SceneA fixedT={k.atAll + 0.7} /></AbsoluteFill>}
      <HighlightCaptions words={WORDS} top={1130} size={76} accent={YEL} ink={INK} maxWords={5} />
      <SupUnsupSound />
    </AbsoluteFill>
  );
};
