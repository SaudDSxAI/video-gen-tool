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
  a(cue(w("a1", "CPU"), "impact_soft_1", -19, 0.5), cue(w("a1", "vs"), "lock_snap_2", -22, 0.4), cue(w("a1", "GPU."), "impact_soft_1", -19, 0.5),
    cue(w("a2", "chips"), "ui_slide_in_1", -26, 0.5), cue(w("a2", "chips") + 0.15, "ui_slide_in_3", -26, 0.5), cue(w("a2", "different"), "lock_snap_1", -22, 0.4));
  // CPU
  [0, 1, 2, 3].forEach((i) => a(cue(w("b1", "few") + i * 0.1, "ui_pop_" + (2 + (i % 3)), -25, 0.3)));
  a(cue(w("b1", "powerful"), "ui_confirm_2", -27, 0.4), cue(w("b2", "fast"), "power_up_2", -30, 0.8), cue(w("b2", "hard"), "ui_slide_in_3", -27, 0.5));
  [0, 1, 2, 3, 4].forEach((i) => a(cue(w("b2", "one") + i * 0.42 + 0.15, "switch_click_1", -25, 0.2)));
  a(cue(w("b3", "perfect"), "ui_confirm_3", -26, 0.5));
  [0, 1, 2, 3, 4].forEach((k) => a(cue(w("b3", "apps") + k * 0.08, "ui_pop_" + (2 + (k % 3)), -27, 0.3)));
  // GPU
  a(cue(w("c1", "A") - 0.25, "whoosh_fast", -24, 0.5),                       // whoosh #1
    cue(w("c1", "thousands"), "data_blips_1", -27, 1.0), cue(w("c1", "thousands") + 0.02, "ui_confirm_2", -28, 0.4),
    cue(w("c2", "simple,"), "ui_pop_3", -25, 0.3), cue(w("c2", "all"), "impact_soft_1", -19, 0.5), cue(w("c2", "all") + 0.02, "data_blips_2", -27, 0.8));
  // great for
  a(cue(w("d1", "why"), "ui_slide_in_1", -27, 0.5), cue(w("d1", "graphics,"), "ui_pop_2", -24, 0.3), cue(w("d1", "games"), "ui_pop_3", -24, 0.3), cue(w("d1", "training"), "ui_pop_4", -24, 0.3),
    cue(w("d1", "millions"), "data_blips_4", -28, 1.0), cue(w("d1", "together."), "ui_confirm_4", -25, 0.5));
  // geniuses vs team
  a(cue(w("e1", "So") - 0.2, "whoosh_hit_3", -25, 0.8),                     // whoosh #2
    cue(w("e1", "CPU"), "ui_slide_in_1", -26, 0.5), cue(w("e1", "geniuses,"), "lock_snap_2", -22, 0.4), cue(w("e1", "GPU"), "ui_slide_in_3", -26, 0.5), cue(w("e1", "huge"), "lock_snap_3", -22, 0.4));
  a(cue(w("f1", "Follow"), "impact_soft_1", -19, 0.5), cue(w("f1", "more."), "ui_confirm_4", -25, 0.5));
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
export const CgSound: React.FC = () => (
  <>
    <Audio src={staticFile("cpugpu/voice.wav")} volume={1} />
    <Audio src={staticFile("cpugpu/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
