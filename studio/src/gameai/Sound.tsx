import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, LE, LS, TOTAL, VOICE_END, WORDS, sf, w } from "./common";

/* every sfx file peaks at -3 dBFS, so `db` = the wanted peak level (plus SFX_BOOST) */
const SFX_BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 1): Cue => ({ at, file, db, len });

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  const add = (...c: Cue[]) => o.push(...c);
  /* 1: the AI teammate */
  const tL = w("h1b", "listens"), tLo = w("h1b", "loots"), tF = w("h1b", "fights"), tN = w("h1b", "navigates");
  add(
    cue(w("h1a", "pubg") - 0.05, "impact_soft_1", -17, 0.5),
    cue(w("h1a", "ai") - 0.05, "scan_beep_2", -25, 0.4),
    cue(w("h1a", "teammate") - 0.2, "lock_snap_1", -22, 0.4),
    cue(tL - 0.12, "glitch_3", -29, 0.5), cue(tL, "ui_pop_3", -24, 0.3),
    cue(tLo - 0.12, "glitch_3", -29, 0.5), cue(tLo, "ui_pop_2", -24, 0.3),
    cue(tF - 0.12, "glitch_3", -29, 0.5), cue(tF, "lock_snap_2", -23, 0.3),
    cue(tN, "radar_ping_1", -27, 0.9),
  );
  /* 2: the twist */
  const tBut = w("t2", "but");
  add(
    cue(w("t1", "future") - 0.1, "reveal_shimmer_1", -25, 1.2),
    cue(w("t1", "gaming") - 0.05, "ui_pop_4", -26, 0.3),
    cue(tBut - 0.35, "whoosh_fast", -22, 0.5),          // whoosh #1: the mood turns
    cue(tBut - 0.1, "impact_soft_1", -20, 0.5),
    cue(w("t2", "sure") - 0.1, "error_buzz_1", -30, 0.5), cue(w("t2", "sure") - 0.05, "lock_snap_3", -22, 0.3),
  );
  /* 3: 52% / 18% */
  const t52 = w("s1", "52%"), t18 = w("s2", "18%");
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((i) => add(cue(t52 - 0.05 + i * 0.11, "tick", -27 + (i % 3), 0.15)));
  add(
    cue(t52 + 1.15, "lock_snap_1", -21, 0.3), cue(t52 + 1.17, "ui_confirm_3", -26, 0.5),
    cue(w("s2", "2024") - 0.05, "ui_pop_3", -25, 0.3),
    cue(t18 + 0.35, "swish_fast_1", -27, 0.4), cue(t18 + 0.5, "impact_soft_1", -21, 0.5),
  );
  /* 4: the divide */
  const t58 = w("d1", "58%"), t30 = w("d1", "30%");
  [0, 1, 2, 3, 4, 5].forEach((i) => add(cue(t58 - 0.05 + i * 0.13, "tick", -27, 0.15)));
  add(cue(t58 + 0.85, "ui_confirm_2", -25, 0.5));
  [0, 1, 2, 3].forEach((i) => add(cue(t30 - 0.05 + i * 0.13, "tick", -27, 0.15)));
  add(
    cue(t30 + 0.8, "ui_confirm_4", -26, 0.5),
    cue(w("d2", "artists") - 0.15, "glitch_3", -29, 0.5), cue(w("d2", "artists") - 0.05, "ui_slide_in_3", -26, 0.5),
    cue(w("d2", "strongest") - 0.05, "lock_snap_1", -20, 0.4), cue(w("d2", "strongest"), "impact_soft_1", -22, 0.5),
    cue(w("d2", "strongest") + 0.15, "ui_pop_2", -26, 0.3), cue(w("d2", "strongest") + 0.4, "ui_pop_3", -26, 0.3),
  );
  /* 5: your call */
  const c3 = LS("c3");
  add(
    cue(w("c1", "ai") - 0.1, "magic_sparkle_2", -25, 1.0), cue(w("c1", "ai"), "ui_pop_4", -25, 0.3),
    cue(LS("c2") - 0.3, "ui_slide_in_1", -27, 0.6),
    cue(w("c2", "changing") - 0.1, "scifi_interface_1", -29, 0.8),
    cue(c3 - 0.35, "whoosh_hit_3", -23, 0.8),             // whoosh #2: the big question
    cue(w("c3", "future") - 0.05, "reveal_shimmer_1", -24, 1.2), cue(w("c3", "future"), "impact_soft_1", -21, 0.5),
  );
  [0, 1, 2].forEach((i) => add(cue(c3 + 0.9 + i * 0.12, "ui_pop_2", -28, 0.3)));
  [0, 1, 2].forEach((i) => add(cue(c3 + 1.1 + i * 0.85, "switch_click_1", -29, 0.2)));
  return o.filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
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

/* music: quiet under the voice, a little louder in the gaps, fades at the end */
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) {
    const b = Math.max(g.b, g.a + 0.1);
    d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const UNDER = 0.06, GAP = 0.15;
const musicVol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  const lvl = GAP - (GAP - UNDER) * duck(t);
  const env = interpolate(t, [0, 0.5, end - 1.8, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return lvl * env * lift;
};

export const GameAiSound: React.FC = () => (
  <>
    <Audio src={staticFile("gameai/voice.wav")} volume={1} />
    <Audio src={staticFile("gameai/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
