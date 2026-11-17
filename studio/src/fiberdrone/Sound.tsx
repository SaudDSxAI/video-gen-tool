import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, sf, w } from "./common";

/* Easy Go sound family. Cue = picture start (word minus lead) minus 0.03. Whoosh max 2. */
const SFX_BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 0.6): Cue => ({ at: at - 0.03, file, db, len });

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  const a = (...c: Cue[]) => o.push(...c);
  // 1 hook
  a(cue(0.03, "camera_shutter_1", -26, 0.5), cue(0.05, "motor_whir_3", -32, 2.0),
    cue(w("a1", "advanced"), "ui_pop_2", -27, 0.3), cue(w("a1", "hair-thin"), "ui_slide_in_1", -26, 0.5), cue(w("a1", "cable?"), "ui_pop_3", -26, 0.3),
    cue(w("a2", "strange,"), "impact_soft_1", -19, 0.5), cue(w("a2", "strange,") + 0.02, "lock_snap_2", -22, 0.4));
  // 2 wireless + jamming
  a(cue(w("b1", "Most") - 0.2, "whoosh_fast", -25, 0.5),                       // whoosh #1
    cue(w("b1", "Most"), "camera_shutter_2", -27, 0.5), cue(w("b1", "drones"), "ui_pop_3", -25, 0.3), cue(w("b1", "wireless"), "radar_ping_1", -30, 0.8),
    cue(w("b1", "communicate"), "data_blips_1", -30, 0.8), cue(w("b1", "operators."), "ui_pop_4", -25, 0.3),
    cue(w("b2", "disrupted"), "glitch_3", -30, 0.5), cue(w("b2", "electronic"), "camera_shutter_1", -27, 0.5), cue(w("b2", "electronic") + 0.05, "error_buzz_1", -32, 0.8),
    cue(w("b2", "jamming."), "impact_soft_1", -19, 0.5), cue(w("b2", "jamming.") + 0.02, "lock_snap_3", -22, 0.4));
  // 3 fiber
  a(cue(w("c1", "fiber-optic"), "ui_slide_in_3", -26, 0.5), cue(w("c1", "drones"), "camera_shutter_2", -27, 0.5), cue(w("c1", "attention."), "lock_snap_1", -23, 0.4),
    cue(w("c2", "Instead"), "swish_fast_1", -28, 0.5), cue(w("c2", "radio"), "switch_click_1", -25, 0.3),
    cue(w("c2", "commands"), "ui_slide_in_1", -27, 0.5), cue(w("c2", "commands") + 0.15, "data_blips_2", -30, 0.9), cue(w("c2", "live"), "data_blips_4", -31, 0.9),
    cue(w("c2", "ultra-thin"), "ui_pop_2", -26, 0.3), cue(w("c2", "pulses"), "reveal_shimmer_1", -28, 1.0), cue(w("c2", "light."), "ui_confirm_2", -28, 0.4),
    cue(w("c3", "control"), "ui_pop_3", -26, 0.3), cue(w("c3", "resistant"), "error_buzz_1", -33, 0.7),
    cue(w("c3", "jamming."), "impact_soft_1", -19, 0.5), cue(w("c3", "jamming.") + 0.02, "ui_confirm_3", -25, 0.5));
  // 4 catch
  a(cue(w("d1", "But") - 0.2, "whoosh_hit_3", -26, 0.8),                     // whoosh #2
    cue(w("d1", "catch:"), "lock_snap_2", -22, 0.4), cue(w("d1", "weight,"), "ui_slide_in_3", -26, 0.5), cue(w("d1", "weight,") + 0.1, "power_down_1", -32, 0.6),
    cue(w("d1", "tangled"), "camera_shutter_1", -27, 0.5), cue(w("d1", "break,"), "lock_snap_3", -21, 0.4), cue(w("d1", "limits"), "ui_slide_in_1", -26, 0.5),
    cue(w("d1", "far"), "switch_click_1", -25, 0.3), cue(w("d1", "travel."), "ui_pop_4", -25, 0.3));
  // 5 verdict
  a(cue(w("e1", "unstoppable,"), "ui_pop_3", -25, 0.3), cue(w("e1", "unstoppable,") + 0.25, "impact_soft_1", -19, 0.5), cue(w("e1", "unstoppable,") + 0.27, "lock_snap_2", -22, 0.4),
    cue(w("e1", "simple"), "ui_slide_in_3", -27, 0.5), cue(w("e1", "simple") + 0.2, "data_blips_1", -31, 0.9), cue(w("e1", "technology"), "ui_pop_2", -27, 0.3),
    cue(w("e1", "robotics"), "ui_pop_3", -24, 0.3), cue(w("e1", "warfare."), "ui_pop_4", -24, 0.3));
  // 6 question + follow
  a(cue(w("f1", "question:"), "lock_snap_1", -23, 0.4), cue(w("f1", "wireless") - 0.1, "camera_shutter_2", -27, 0.5), cue(w("f1", "wireless"), "ui_pop_2", -24, 0.3),
    cue(w("f1", "wired"), "ui_pop_3", -24, 0.3), cue(w("f1", "one?"), "impact_soft_1", -20, 0.5),
    cue(w("g1", "Follow"), "impact_soft_1", -19, 0.5), cue(w("g1", "more."), "ui_confirm_4", -25, 0.5));
  return o.filter((c) => c.at >= 0).sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 3 + SFX_BOOST) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`weedbot/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) { const b = Math.max(g.b, g.a + 0.1); d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })); }
  return d;
};
const UNDER = 0.06, GAP = 0.15;
const musicVol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.5, end - 1.6, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
export const FdSound: React.FC = () => (
  <>
    <Audio src={staticFile("fiberdrone/voice.wav")} volume={1} />
    <Audio src={staticFile("fiberdrone/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
