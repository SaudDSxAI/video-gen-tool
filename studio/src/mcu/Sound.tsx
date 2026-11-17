import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, LE, LS, TOTAL, VOICE_END, WORDS, sf, w } from "./common";

/* Sfx files peak at -3 dBFS, so `db` = wanted PEAK level in dBFS (+ SFX_BOOST). Soft ticks only; 2 whooshes in the whole video. */
const SFX_BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -27, len = 0.4): Cue => ({ at, file, db, len });

export const SCENE_FROM = (first: string) => LS(first) - 0.5;

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  const tick = (at: number, db = -27) => o.push(cue(at, "tick", db, 0.15));
  const pop = (at: number, f = "ui_pop_2", db = -29) => o.push(cue(at, f, db, 0.3));
  /* 1 hook */
  o.push(cue(0.1, "impact_soft_1", -23, 0.6), cue(0.25, "reveal_shimmer_1", -28, 1.4));
  [w("s1a", "arduino", 0), w("s1a", "arduino", 1), w("s1a", "esp32"), w("s1a", "raspberry"), w("s1a", "stm32")].forEach((a) => tick(a - 0.02, -26));
  /* 2 uno */
  [w("s2b", "16"), w("s2c", "2"), w("s2c", "32"), w("s2d", "14"), w("s2d", "6")].forEach((a) => tick(a));
  pop(w("s2b", "atmega328p"), "ui_pop_3"); pop(w("s2e", "5"), "ui_pop_3");
  [w("s2f", "temperature"), w("s2f", "automatic"), w("s2f", "light")].forEach((a) => pop(a - 0.15, "ui_pop_4", -28));
  /* 3 mega */
  pop(w("s3a", "mega") - 0.1, "ui_slide_in_1", -29); pop(w("s3b", "connections"), "ui_pop_3");
  [w("s3c", "54"), w("s3c", "16"), w("s3d", "8"), w("s3d", "256")].forEach((a) => { tick(a); tick(a + 0.12, -31); });
  pop(w("s3d", "4"), "ui_pop_3"); pop(w("s3f", "same") - 0.1, "ui_pop_2", -30); pop(w("s3f", "no") - 0.1, "ui_pop_2", -30); pop(w("s3g", "robot") - 0.6, "ui_pop_4", -28);
  /* 4 esp32 */
  [w("s4c", "two"), w("s4c", "240"), w("s4d", "520"), w("s4f", "wi-fi"), w("s4f", "bluetooth")].forEach((a) => tick(a));
  pop(w("s4d", "fifteen"), "ui_pop_3"); pop(w("s4e", "wireless"), "ui_pop_4");
  o.push(cue(w("s4g", "switch"), "ui_slide_in_3", -29, 0.5), cue(w("s4g", "phone") + 0.1, "switch_click_1", -24, 0.3), cue(w("s4g", "send") - 0.1, "data_blips_2", -30, 1.4));
  o.push(cue(w("s4h", "3.3") - 0.05, "ui_confirm_3", -27, 0.6), cue(w("s4h", "pins") - 0.2, "error_buzz_1", -31, 0.5));
  /* 5 pico */
  [w("s5b", "two"), w("s5b", "150"), w("s5c", "520"), w("s5c", "4")].forEach((a) => tick(a));
  pop(w("s5a", "rp2350"), "ui_pop_3"); pop(w("s5d", "c"), "ui_pop_3"); pop(w("s5d", "micropython"), "ui_pop_4");
  pop(w("s5e", "3.3"), "ui_pop_2", -30); pop(w("s5f", "wi-fi"), "ui_pop_2", -30); pop(w("s5f", "pico", 1), "ui_pop_3", -29);
  [w("s5g", "data"), w("s5g", "weather")].forEach((a) => pop(a - 0.2, "ui_pop_4", -28));
  /* 6 stm32 */
  [w("s6c", "stm32c0"), w("s6c", "48"), w("s6d", "stm32h7"), w("s6d", "600")].forEach((a) => tick(a, -26));
  pop(w("s6e", "pick"), "ui_pop_3", -28);
  [w("s6f", "advanced"), w("s6f", "precise"), w("s6f", "real-time")].forEach((a) => pop(a - 0.1, "ui_pop_2", -29));
  [w("s6g", "motor"), w("s6g", "drone"), w("s6g", "industrial")].forEach((a) => pop(a - 0.2, "ui_pop_4", -28));
  pop(w("s6h", "3.3"), "ui_pop_2", -30); pop(w("s6h", "check"), "ui_pop_3", -29);
  /* 7 decision: whoosh #1 + low swell, then one soft tick per column */
  o.push(cue(SCENE_FROM("s7a") + 0.05, "whoosh_fast", -27, 0.5), cue(LS("s7a") + 0.4, "impact_soft_1", -24, 0.6), cue(LS("s7a") + 0.5, "reveal_shimmer_1", -29, 1.4));
  ["s7b", "s7c", "s7d", "s7e", "s7f"].forEach((id) => { tick(LS(id) + 0.05, -26); pop(LS(id) + 0.12, "ui_confirm_3", -31); });
  o.push(cue(w("s7g", "speed") - 0.1, "success_chime_1", -29, 1.8));
  /* 8 outro: whoosh #2 */
  o.push(cue(SCENE_FROM("s8a") + 0.05, "whoosh_fast", -29, 0.5));
  pop(w("s8a", "only") - 0.05, "ui_pop_3", -29); pop(LS("s8c") + 0.05, "ui_pop_2", -30); pop(LS("s8d") + 0.05, "ui_pop_2", -30);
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

/* music: about 20 dB under the voice, a little louder in the gaps between scenes */
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) {
    const b = Math.max(g.b, g.a + 0.1);
    d = Math.max(d, interpolate(t, [g.a - 0.35, g.a + 0.05, b, b + 0.7], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const UNDER = 0.05, GAP = 0.12;
const musicVol = (f: number) => {
  const t = f / FPS;
  const lvl = GAP - (GAP - UNDER) * duck(t);
  const end = TOTAL / FPS;
  const env = interpolate(t, [0, 2.0, end - 3.0, end - 0.05], [0.35, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lift = 1 + 0.6 * interpolate(t, [VOICE_END - 0.5, VOICE_END + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return lvl * env * lift;
};

export const McuSound: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  return (
    <>
      <Audio src={staticFile("mcu/voice.wav")} />
      <Audio src={staticFile("mcu/music.mp3")} volume={musicVol} />
      {cues.map((c, i) => <CueAudio key={i} c={c} />)}
    </>
  );
};
