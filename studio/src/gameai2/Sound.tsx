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
  const p2 = LS("p2"), p3 = LS("p3"), p4 = LS("p4");
  add(
    cue(w("p1", "pubg") - 0.05, "impact_soft_1", -17, 0.5),
    cue(w("p1", "teammate") - 0.2, "lock_snap_1", -22, 0.4),
    cue(w("p1", "human") + 0.1, "error_buzz_1", -31, 0.4),
    cue(p2 - 0.12, "glitch_3", -29, 0.5), cue(w("p2", "speak"), "ui_pop_3", -25, 0.3),
    cue(w("p2", "listens") - 0.05, "scan_beep_2", -25, 0.4),
    cue(p3 - 0.12, "glitch_3", -29, 0.5),
    cue(w("p3", "find"), "ui_pop_2", -24, 0.3), cue(w("p3", "move"), "ui_pop_3", -24, 0.3), cue(w("p3", "fight"), "lock_snap_2", -23, 0.3),
    cue(w("p4", "tested") - 0.08, "impact_soft_1", -19, 0.5), cue(w("p4", "tested") - 0.05, "lock_snap_3", -22, 0.3),
    cue(w("p4", "ai") - 0.05, "ui_pop_4", -25, 0.3),
    cue(w("p4", "limited-time"), "ui_slide_in_1", -27, 0.5),
  );
  /* 2: bigger */
  add(
    cue(w("b1", "but") - 0.3, "whoosh_fast", -23, 0.5),          // whoosh #1
    cue(w("b1", "ai") - 0.05, "impact_soft_1", -21, 0.5),
    cue(w("b1", "much") - 0.05, "ui_pop_3", -25, 0.3),
    cue(w("b1", "bigger") - 0.05, "reveal_shimmer_1", -25, 1.0),
  );
  /* 3: shopkeeper */
  const rep = w("s1b", "repeating");
  add(
    cue(w("s1a", "shopkeeper") - 0.05, "ui_pop_2", -25, 0.3),
    cue(rep, "switch_click_1", -27, 0.2), cue(rep + 0.55, "switch_click_1", -27, 0.2), cue(rep + 1.1, "switch_click_1", -27, 0.2),
    cue(w("s1b", "actually") - 0.05, "ui_confirm_3", -26, 0.5),
    cue(w("s1b", "respond") - 0.1, "ui_slide_in_3", -27, 0.5),
    cue(w("s1b", "what"), "ui_pop_4", -26, 0.3),
  );
  /* 4: enemies that learn */
  add(
    cue(w("e1", "enemies") - 0.05, "ui_slide_in_1", -27, 0.5),
    cue(w("e1", "learn"), "scan_beep_2", -25, 0.4),
    cue(w("e1", "strategies"), "ui_pop_3", -26, 0.3),
    cue(w("e1", "forcing") - 0.1, "lock_snap_1", -21, 0.4), cue(w("e1", "forcing") - 0.05, "error_buzz_1", -30, 0.5),
    cue(w("e1", "change"), "swish_fast_1", -27, 0.4),
  );
  /* 5: worlds */
  add(
    cue(w("w1", "worlds") - 0.1, "ui_slide_in_3", -27, 0.5),
    cue(w("w1", "differently") - 0.1, "glitch_3", -28, 0.5), cue(w("w1", "differently"), "impact_soft_1", -21, 0.5),
    cue(w("w1", "making") + 0.1, "ui_pop_2", -27, 0.3), cue(w("w1", "playthrough") - 0.05, "ui_pop_3", -27, 0.3), cue(w("w1", "playthrough") + 0.55, "ui_pop_4", -27, 0.3),
    cue(w("w1", "unique") - 0.05, "lock_snap_1", -21, 0.4), cue(w("w1", "unique"), "ui_confirm_4", -26, 0.5),
  );
  /* 6: developers */
  [w("d1", "characters") - 0.3, w("d1", "environments") - 0.3, w("d1", "missions") - 0.3].forEach((t0) => add(cue(t0, "ui_slide_in_3", -27, 0.5), cue(t0 + 0.9, "ui_confirm_2", -29, 0.4)));
  add(cue(w("d1", "faster") - 0.1, "swish_fast_3", -24, 0.4), cue(w("d1", "faster") - 0.05, "impact_soft_1", -20, 0.5));
  /* 7: explored / still developing */
  add(
    cue(w("x1", "already") - 0.05, "ui_slide_in_1", -27, 0.5),
    cue(w("x1", "explored") + 0.5, "ui_confirm_3", -26, 0.5),
    cue(w("x1", "others") - 0.05, "ui_slide_in_3", -27, 0.5),
    cue(w("x1", "developing"), "scifi_interface_1", -29, 0.8),
  );
  /* 8: alive */
  add(
    cue(w("m1", "ai") - 0.05, "ui_pop_4", -25, 0.3),
    cue(w("m1", "alive") - 0.1, "magic_sparkle_2", -24, 1.0), cue(w("m1", "alive") - 0.05, "impact_soft_1", -20, 0.5),
  );
  /* 9: question */
  add(
    cue(w("q1", "would") - 0.35, "whoosh_hit_3", -24, 0.8),     // whoosh #2
    cue(w("q1", "enjoy") - 0.05, "impact_soft_1", -21, 0.5),
    cue(w("q1", "or") - 0.05, "ui_pop_2", -26, 0.3),
    cue(w("q1", "ruin") - 0.05, "lock_snap_2", -22, 0.3),
  );
  [0, 1, 2].forEach((i) => add(cue(LE("q1") + 0.3 + i * 0.8, "switch_click_1", -29, 0.2)));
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

export const GameAi2Sound: React.FC = () => (
  <>
    <Audio src={staticFile("gameai2/voice.wav")} volume={1} />
    <Audio src={staticFile("gameai2/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
