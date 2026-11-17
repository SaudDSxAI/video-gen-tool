import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, K, TOTAL, VOICE_END, WORDS, sf } from "./common";

/* Sound for the reel. Every sfx file peaks at -3 dBFS, so `db` = the wanted PEAK level in dBFS (plus SFX_BOOST). */
const SFX_BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 1): Cue => ({ at, file, db, len });

export const buildCues = (): Cue[] => {
  const k = K();
  const out: Cue[] = [];
  const add = (...c: Cue[]) => out.push(...c);
  const B_AT = [k.cat1, k.dog1, k.cat2, k.dog2];
  /* A: hook */
  add(
    cue(0.0, "impact_soft_1", -17, 0.4),
    cue(k.teacher - 0.45, "lock_snap_1", -21, 0.4), cue(k.teacher - 0.3, "ui_pop_3", -22, 0.3),
    cue(k.other - 0.2, "swish_fast_3", -26, 0.4),
    cue(k.noTeacher + 0.05, "error_buzz_1", -30, 0.5), cue(k.atAll, "impact_soft_1", -22, 0.4),
  );
  /* B: supervised */
  add(cue(k.supervised - 0.1, "ui_slide_in_3", -26, 0.5));
  [0, 1, 2, 3].forEach((i) => add(cue(k.show + 0.25 + i * 0.12, "ui_pop_2", -27, 0.3), cue(k.labels + 0.02 + i * 0.09, "ui_pop_3", -24, 0.3)));
  B_AT.forEach((a, i) => add(cue(a, i % 2 === 0 ? "ui_pop_3" : "ui_pop_4", -21, 0.3)));
  /* C: names new photos, spam filter */
  const c1End = k.spam - 0.45;
  add(
    cue(k.now - 0.1, "swish_fast_1", -27, 0.4),
    cue(k.name - 0.05, "scan_beep_2", -25, 0.35), cue(k.newPhotos + 0.25, "scan_beep_2", -25, 0.35),
    cue(k.name + 0.5, "success_chime_2", -24, 0.8), cue(k.newPhotos + 0.8, "ui_confirm_3", -24, 0.5),
    cue(c1End + 0.15, "ui_slide_in_1", -27, 0.6),
    cue(k.spam, "lock_snap_1", -17, 0.4), cue(k.spam + 0.02, "impact_soft_1", -21, 0.4), cue(k.spam + 0.5, "swish_fast_3", -27, 0.4),
    cue(k.filter + 0.05, "ui_pop_2", -26, 0.3), cue(k.filter + 0.12, "ui_confirm_4", -27, 0.3),
  );
  /* D+E: pile, then groups */
  [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => add(cue(k.unsup + 0.62 + i * 0.09, "tick", -26 + (i % 3), 0.15)));
  add(
    cue(k.noLabels, "lock_snap_2", -24, 0.3), cue(k.noLabels + 0.15, "error_buzz_1", -29, 0.5), cue(k.just, "glitch_3", -30, 0.6),
    cue(k.groups - 0.05, "whoosh_fast", -21, 0.45),                                   // whoosh #1: the tiles fly into groups
    cue(k.alike, "magic_sparkle_2", -22, 1.3), cue(k.alike + 0.35, "success_chime_1", -26, 2.0),
    cue(k.alike + 0.2, "ui_pop_3", -27, 0.3), cue(k.alike + 0.3, "ui_pop_4", -27, 0.3),
    cue(k.never, "ui_pop_2", -26, 0.3), cue(k.word + 0.05, "ui_pop_3", -24, 0.3), cue(k.word + 0.4, "error_buzz_1", -29, 0.5),
  );
  /* F: comparison + call to action */
  add(
    cue(k.answer - 0.15, "ui_slide_in_3", -26, 0.5), cue(k.answer + 0.2, "ui_pop_3", -26, 0.3), cue(k.answer + 0.3, "ui_pop_4", -26, 0.3), cue(k.answer + 0.4, "ui_pop_3", -26, 0.3), cue(k.answer + 0.5, "ui_pop_4", -26, 0.3),
    cue(k.key, "ui_confirm_2", -24, 0.8),
    cue(k.figures - 0.2, "ui_slide_in_3", -26, 0.5), cue(k.figures + 0.1, "data_blips_2", -29, 1.5),
    cue(26.65, "message_send_2", -22, 1.0), cue(27.2, "notification_ping_3", -24, 0.4),
    cue(29.2, "swish_fast_1", -26, 0.4),
  );
  return out.filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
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

/* music: ducked under the voice (speech segments from Whisper), louder in gaps, faded at the end */
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.45) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) {
    const b = Math.max(g.b, g.a + 0.1);
    d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.4], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const UNDER = 0.10, GAP = 0.22;
export const MUSIC_START = 0;   // seconds into the track where the first beat falls (set after beat check)
const musicVol = (f: number) => {
  const t = f / FPS;
  const lvl = GAP - (GAP - UNDER) * duck(t);
  const env = interpolate(t, [0, 0.4, TOTAL / FPS - 1.5, TOTAL / FPS - 0.05], [0.5, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return lvl * env * lift;
};

export const SupUnsupSound: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  return (
    <>
      <Audio src={staticFile("supunsup/voice.wav")} />
      <Audio src={staticFile("supunsup/music.mp3")} volume={musicVol} startFrom={sf(MUSIC_START)} />
      {cues.map((c, i) => <CueAudio key={i} c={c} />)}
    </>
  );
};
