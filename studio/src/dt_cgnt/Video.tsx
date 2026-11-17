import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CAPS, FONT, FPS, LEAD, TOTAL, TOTAL_S, VOICE, W, H, loadFonts, toOld, toNew } from "./common";
import { S0, S1, S2, S3, S4, S5, S6 } from "./Scenes";

/* sound cues: [voice time, file, volume]  (cue = visual hit minus about 0.04 s) */
const CUES: [number, string, number][] = [
  [0.4, "ui_pop_1", 0.12], [6.2, "ui_pop_2", 0.10], [9.34, "ui_pop_1", 0.14], [11.12, "ui_pop_2", 0.14], [12.10, "ui_pop_1", 0.14], [13.58, "ui_pop_2", 0.14],
  [22.35, "swish_fast_1", 0.10], [22.7, "impact_soft_1", 0.15], [28.6, "ui_confirm_2", 0.12],
  [33.2, "ui_pop_1", 0.10], [33.55, "ui_pop_2", 0.10], [33.9, "ui_pop_1", 0.10], [34.7, "ui_pop_2", 0.11], [36.34, "ui_pop_1", 0.11], [38.8, "impact_soft_1", 0.14],
  [42.92, "tick", 0.28], [43.84, "tick", 0.28], [44.72, "tick", 0.28],
  [46.65, "ui_pop_1", 0.12], [50.7, "magic_sparkle_1", 0.10], [52.2, "ui_pop_2", 0.10], [52.92, "ui_pop_1", 0.10], [53.76, "ui_pop_2", 0.10],
  [54.6, "data_blips_1", 0.10], [60.8, "tick", 0.16], [61.9, "tick", 0.16], [63.0, "tick", 0.16], [64.8, "impact_soft_1", 0.18],
  [67.3, "ui_pop_1", 0.12], [68.4, "ui_pop_2", 0.12], [72.5, "data_blips_1", 0.10], [73.85, "impact_soft_1", 0.16], [75.6, "magic_sparkle_1", 0.10],
  [81.3, "ui_pop_1", 0.10], [81.95, "ui_pop_2", 0.10], [82.2, "ui_pop_1", 0.10],
  [84.6, "ui_pop_2", 0.10], [85.8, "ui_pop_1", 0.12], [88.75, "ui_pop_2", 0.10], [89.7, "impact_soft_1", 0.14],
  [91.8, "magic_sparkle_1", 0.12], [95.3, "tick", 0.2], [95.62, "tick", 0.2], [96.4, "tick", 0.2],
  [97.7, "ui_pop_1", 0.10], [100.0, "data_blips_1", 0.10], [102.45, "ui_confirm_2", 0.12],
  [105.4, "ui_pop_2", 0.11], [110.16, "impact_soft_1", 0.20],
  [113.9, "swish_fast_1", 0.10], [118.5, "magic_sparkle_1", 0.12], [120.1, "ui_pop_1", 0.10], [122.26, "ui_pop_2", 0.11], [125.38, "ui_pop_1", 0.11],
  [128.0, "data_blips_1", 0.10], [133.5, "data_blips_1", 0.10], [136.5, "ui_pop_2", 0.11], [139.6, "ui_pop_1", 0.11], [143.16, "ui_pop_2", 0.11],
  [146.64, "ui_pop_1", 0.12], [149.38, "ui_pop_2", 0.12], [153.62, "ui_pop_1", 0.12], [157.28, "ui_pop_2", 0.12], [161.2, "success_chime_1", 0.08],
  [164.35, "impact_soft_1", 0.15], [166.25, "ui_pop_1", 0.11], [174.4, "ui_pop_2", 0.11], [174.9, "ui_confirm_2", 0.12], [177.1, "success_chime_1", 0.10],
];

const Background: React.FC = () => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
    <rect width={W} height={H} fill={C.bg} />
  </svg>
);

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS.find((c) => t >= c.a && t < c.b);
  if (!cap) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 110, top: 1335, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 46, lineHeight: 1.25, color: C.ink, textAlign: "center", background: "rgba(8,16,22,0.88)", border: `3px solid ${C.mintd}`, borderRadius: 24, padding: "12px 26px", maxWidth: 880 }}>{cap.text}</div>
    </div>
  );
};

export const CgntVideo: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = toOld(frame / FPS - LEAD);    // voice time on the OLD timeline (scenes, captions)
  const end = VOICE + 0.6;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Background />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <S0 t={t} /><S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} end={end + 5} />
      </svg>
      <Captions t={t} />
      {/* audio */}
      <Sequence from={Math.round(LEAD * FPS)}><Audio src={staticFile("dt_cgnt/cgnt_voice_v3.mp3")} volume={1} /></Sequence>
      <Audio src={staticFile("dt_cgnt/music.mp3")} loop volume={(f) => 0.035 * interpolate(f, [0, 30, TOTAL - 45, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {CUES.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.round((LEAD + toNew(at)) * FPS)} durationInFrames={Math.round(1.3 * FPS)}>
          <Audio src={staticFile(`dt_cgnt/sfx/${name}.wav`)} volume={(f) => vol * interpolate(f, [0, 28, 39], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
export { TOTAL };
