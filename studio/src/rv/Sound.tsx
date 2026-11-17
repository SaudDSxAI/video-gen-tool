import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { B, END, FPS, WORDS, clamp, prog, sf, w, ws } from "./common";

/* Robot-vacuum reel sound plan. Every cue = the picture hit minus 0.04 s. Short, quiet, faded. Loops are gated by the scenes. */
type Cue = { at: number; file: string; vol: number; len: number };
const q = (at: number, file: string, vol: number, len = 0.8): Cue => ({ at: Math.max(0, at - 0.04), file, vol, len });
const T_DOCK = w("p05", "charger") + 0.3;      // robot arrives at the dock (see Video.tsx)
const T_GO = w("p05", "back") - 0.1;           // robot leaves the dock again

const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  c.push(q(0.3, "weedbot/robot_servo_1", 0.1, 0.8));
  // chips for the key parts
  const pop = (t: number) => c.push(q(t, "weedbot/ui_pop_1", 0.1, 0.25));
  [B.s6 + 0.15, B.s11 + 0.15, B.s16 + 0.15, B.s17 + 0.15, B.s18 + 0.15, B.s19 + 0.15, B.s21 + 0.15].forEach(pop);
  // lidar
  c.push(q(B.s6 + 0.2, "weedbot/scan_beep_2", 0.1, 0.3));
  c.push(q(B.s7 + 0.3, "rv/laser_ping", 0.2, 0.4));
  c.push(q(B.s7 + 1.5, "weedbot/impact_soft_1", 0.16, 0.26));
  c.push(q(B.s7 + 2.95, "rv/return_ping", 0.2, 0.45));
  c.push(q(B.s8 + 0.2, "weedbot/scan_beep_3", 0.1, 0.35));
  c.push(q(B.s9 + 0.2, "weedbot/data_blips_1", 0.09, 2.3));
  c.push(q(w("p03", "know"), "weedbot/notification_ping_1", 0.09, 0.32));
  // wheels
  c.push(q(B.s11, "rv/wheel_ticks", 0.22, 5.4));
  c.push(q(B.s12 + 0.5, "weedbot/glitch_3", 0.07, 0.58));
  c.push(q(w("p03", "fixes") + 0.1, "weedbot/ui_confirm_2", 0.12, 0.77));
  c.push(q(B.s14 + 0.1, "rv/servo_turn", 0.1, 0.8));
  // bumper / cliff / wall
  c.push(q(B.s16 + 1.3, "rv/bump_click", 0.28, 0.25));
  c.push(q(B.s16 + 1.9, "rv/servo_turn", 0.12, 0.8));
  c.push(q(B.s17 + 1.5, "rv/cliff_beep", 0.12, 0.5));
  c.push(q(B.s17 + 2.3, "rv/servo_turn", 0.12, 0.8));
  [0.4, 1.2, 2.0].forEach((d) => c.push(q(B.s18 + d, "rv/wall_blips", 0.1, 0.5)));
  // done / battery / dock
  c.push(q(w("p05", "done"), "weedbot/success_chime_2", 0.13, 0.77));
  c.push(q(B.s20 + 0.1, "rv/low_batt", 0.14, 0.7));
  for (let m = Math.ceil((B.s20 + 1.5) / 0.41667); m * 0.41667 < T_DOCK - 0.3; m += 2) c.push(q(m * 0.41667, "rv/dock_ping", 0.1, 0.9));
  c.push(q(T_DOCK, "weedbot/lock_snap_2", 0.22, 0.2));
  c.push(q(T_DOCK + 0.15, "rv/charge_up", 0.14, 1.1));
  c.push(q(T_GO - 0.2, "weedbot/success_chime_2", 0.1, 0.77));
  c.push(q(T_GO, "rv/servo_turn", 0.1, 0.8));
  // closing keywords + logo
  ["senses", "map", "remembers", "checking"].forEach((k) => c.push(q(ws("p06", k) - 0.2, "weedbot/ui_pop_1", 0.12, 0.25)));
  c.push(q(END - 1.5, "weedbot/success_chime_1", 0.12, 2.4));
  return c.sort((a, b) => a.at - b.at);
};
export const CUES = buildCues();

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`${c.file.startsWith("rv/") ? "rv/sfx/" + c.file.slice(3) : "rv/sfx/" + c.file.slice(8)}.wav`)} volume={(f) => c.vol * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};

const win = (t: number, a: number, b: number, fade = 0.4) => Math.min(prog(t, a, a + fade), 1 - prog(t, b - fade, b));
const humV = (t: number) => Math.max(
  0.05 * win(t, 0, B.s2, 0.5),
  0.12 * win(t, B.s11, B.s12, 0.5),
  0.12 * win(t, B.s14, B.s19 + 1, 0.5) * 1,
  0.12 * win(t, B.s15, B.s19, 0.4) * 0,
  0.12 * win(t, B.s19, T_DOCK, 0.5),
  0.1 * win(t, T_GO, END, 0.6),
);
const lidarV = (t: number) => Math.max(0.09 * win(t, B.s6, B.s11, 0.5), 0.07 * win(t, B.s13, B.s14, 0.4));
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const speech = (t: number) => SEGS.reduce((m, s) => Math.max(m, Math.min(prog(t, s.a - 0.2, s.a + 0.1), 1 - prog(t, s.b + 0.05, s.b + 0.4))), 0);

export const RvSound: React.FC = () => (
  <>
    <Audio loop src={staticFile("rv/sfx/hum_motor.wav")} volume={(f) => humV(f / FPS)} />
    <Audio loop src={staticFile("rv/sfx/lidar_spin.wav")} volume={(f) => lidarV(f / FPS)} />
    <Audio loop src={staticFile("rv/music.mp3")} volume={(f) => { const t = f / FPS; return 0.085 * (1 - 0.45 * speech(t)) * Math.min(1, t / 1.5) * Math.min(1, Math.max(0, (END - t) / 2)); }} />
    {CUES.map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
