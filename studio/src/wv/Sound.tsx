import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { END, FPS, WORDS, prog, sf } from "./common";
import { T, K, ORDER, nextT } from "./times";
import { makeWeeds } from "./Field";

/* Weed robot v2 sound plan: every sound belongs to a part that is doing something on screen.
   Files: ElevenLabs SFX in public/wv/sfx2 (wr_*.mp3) + ElevenLabs music. Cue = picture hit minus 0.04 s. */
type Cue = { at: number; file: string; vol: number; len: number; rate?: number; fi?: number; fo?: number };
const q = (at: number, file: string, vol: number, len = 0.6): Cue => ({ at: Math.max(0, at - 0.04), file, vol, len });
const MAIN = makeWeeds(1, 170, 8), DEMO = makeWeeds(2, 170, 0);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const SEG: [number, number, number][] = [[T.robo + 0.6, T.body, 2.4], [T.rows, T.gps, 2.4], [T.tool, T.say, 1.4], [T.gets, T.lands, 2.2], [T.only, T.speed, 2.2]];
const M = (t: number) => { let d = 0; for (const [a, b, v] of SEG) d += v * clamp(t - a, 0, b - a); return d; };
const inScene = (t: number, ks: K[]) => ks.some((k) => t >= T[k] && t < nextT(k));

const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  // nozzle shots: each weed is fired at when the bar reaches it (main field scenes with work on, and the hook)
  const shotT = (s: number, fn: (t: number) => number, a: number, b: number) => { let lo = a, hi = b; if (fn(a) > s || fn(b) < s) return -1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (fn(m) < s) lo = m; else hi = m; } return lo; };
  let lastZip = -1, zi = 0;
  MAIN.forEach((w) => { const tt = shotT(w.s + 0.1, M, T.robo, T.ff); if (tt > 0 && inScene(tt, ["treat", "tool", "row", "gets", "roll", "only", "speed", "rows"])) {
    const front = inScene(tt, ["gets"]); c.push(q(tt, "wr_spray_burst", front ? 0.28 : 0.2, 0.5)); c.push(q(tt + 0.1, "wr_splash", front ? 0.12 : 0.08, 0.4));
    const tz = shotT(w.s - 1.0, M, T.robo, T.ff); if (tz > 0 && tz - lastZip > 0.14) { c.push(q(tz, `wr_nz_${"abcd"[zi++ % 4]}`, front ? 0.26 : 0.16, 0.7)); lastZip = tz; } } });
  DEMO.forEach((w) => { const tt = (w.s + 0.1 - 18) / 2.2; if (tt > 0.2 && tt < T.sun) { c.push(q(tt, "wr_spray_burst", 0.2, 0.5)); c.push(q(tt + 0.1, "wr_splash", 0.08, 0.4)); } });
  // ui: one soft pop when a label or chip appears
  (["sun", "hand", "wash", "find1", "treat", "wheels", "motors", "enc", "solar", "batt", "tank", "pump", "maps", "gps", "imu", "radar", "thermal", "obst", "cam", "led", "comp", "tells", "row", "servo", "lift", "say", "share", "gets", "curl", "only", "ff", "clean"] as K[]).forEach((k) => c.push(q(T[k] + 0.3, "wr_ui", 0.07, 0.4)));
  [0.6, 1.2].forEach((d) => c.push(q(T.ahead + d, "wr_ui", 0.07, 0.4)));
  // robot movement: ONE soft electric glide ("S10", hum + faint gear whisper), only while the robot really moves. Chunks are crossfaded, nothing loops.
  const move = (a: number, b: number, vol: number, rate = 1) => {
    const L = 7.6 / rate; let x = a; let first = true;
    while (x < b - 0.05) { const len = Math.min(L, b - x + 0.7); const last = x + len >= b + 0.6; c.push({ at: x, file: "wr_move_s10", vol, len, rate, fi: first ? 0.4 : 0.5, fo: last ? 0.7 : 0.5 }); x += L - 0.5; first = false; }
  };
  move(0.1, T.sun + 0.2, 0.2);
  move(T.robo + 0.6, T.body, 0.2);
  move(T.rows + 0.2, T.gps, 0.18);
  { const a0 = T.obst, d0 = nextT("obst") - T.obst; const ph = (u0: number, u1: number, v: number, r = 1) => move(a0 + u0 * d0, a0 + u1 * d0, v, r);
    ph(0, 0.17, 0.2); ph(0.27, 0.36, 0.16, 1.35); ph(0.36, 0.54, 0.2); ph(0.54, 0.63, 0.16, 1.35); ph(0.63, 0.86, 0.2); ph(0.86, 0.93, 0.16, 1.35); ph(0.93, 1.0, 0.18); }
  move(T.person, T.off, 0.18);
  move(T.tool, T.say, 0.18);
  move(T.gets, T.lands, 0.22);
  move(T.only, T.speed, 0.16);
  move(T.ff + 0.1, T.clean + 0.3, 0.2, 1.45);
  move(T.done + 0.5, T.done + 4.3, 0.22, 1.1);
  // parts doing their thing (one-shots)
  c.push(q(T.enc + 0.3, "wr_encoder", 0.22, 3.0)); c.push(q(T.enc + 3.3, "wr_encoder", 0.2, 2.8));
  c.push(q(T.pump + 0.1, "wr_pump", 0.2, 2.6)); c.push(q(T.comp + 0.2, "wr_computer", 0.12, 3.0)); c.push(q(T.ai + 0.2, "wr_computer", 0.1, 3.0));
  c.push(q(T.wash + 0.3, "wr_spray_hiss", 0.12, 2.5));
  for (let i = 0; i < 8; i++) c.push(q(T.find1 + 0.1 + i * ((T.treat - 0.2 - T.find1) / 8), "wr_scan", 0.07, 0.5));
  c.push(q(T.batt + 0.3, "wr_battery", 0.14, 1.2));
  c.push(q(T.tank + 0.3, "wr_tank", 0.18, 1.2));
  c.push(q(T.gps + 0.5, "wr_gps", 0.14, 1.2)); c.push(q(T.gps + 2.2, "wr_gps", 0.1, 1.2));
  
  for (let x = T.radar + 0.2; x < nextT("radar") - 0.3; x += 1.25) c.push(q(x, "wr_radar", 0.16, 1.0));
  c.push(q(T.thermal + 0.6, "wr_thermal", 0.16, 1.2));
  { const a0 = T.obst, d0 = nextT("obst") - T.obst; [0.27, 0.54, 0.86].forEach((u) => c.push(q(a0 + u * d0, "wr_nz_b", 0.2, 0.7))); }
  c.push(q(T.off - 0.05, "wr_relay_off", 0.2, 0.5));
  c.push(q(T.cam + 0.6, "wr_shutter", 0.18, 0.5));
  for (let n = 0; T.led + n * (2 / 2.75) < T.comp - 0.2; n++) { const x = T.led + n * (2 / 2.75); c.push(q(x, "wr_led_flash", 0.12, 0.5)); c.push(q(x + 0.02, "wr_shutter", 0.14, 0.5)); }
  for (let i = 0; i < 12; i++) c.push(q(T.ai + 0.4 + i * 0.25, "wr_scan", 0.06, 0.5));
  for (let j = 0; j < 12; j++) c.push(q(T.tells + 0.3 + j * 0.18, "wr_scan", 0.05, 0.5));
  for (let j = 0; j < 20; j += 3) c.push(q(T.say + 0.2 + j * 0.07, "wr_scan", 0.06, 0.5));
  c.push(q(T.share + 0.3, "wr_computer", 0.1, 1.5));
  { let n = 0; for (let x = T.servo + 0.25; x < nextT("servo") - 0.3; x += 0.42) c.push(q(x, `wr_nz_${"abcd"[n++ % 4]}`, 0.2, 0.7)); }
  for (let x = T.lift + 0.1; x < nextT("lift") - 0.5; x += 1.5) c.push(q(x, "wr_servo_long", 0.14, 1.6));
  c.push(q(T.lands + 0.7, "wr_spray_burst", 0.3, 0.5)); c.push(q(T.lands + 0.8, "wr_splash", 0.18, 0.4));
  c.push(q(T.curl + 0.1, "wr_crackle", 0.26, 2.0));
  c.push(q(T.clean + 0.2, "wr_chime", 0.16, 1.5)); c.push(q(T.done + 2.4, "wr_chime", 0.2, 1.5));
  return c.sort((a, b) => a.at - b.at);
};
export const CUES = buildCues();

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len)); const fade = Math.max(2, Math.round((c.fo ?? 0.06) * FPS)); const fin = Math.round((c.fi ?? 0) * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`wv/sfx2/${c.file}.mp3`)} playbackRate={c.rate ?? 1} volume={(f) => c.vol * Math.min(1, Math.max(0, (dur - f) / fade)) * (fin > 0 ? Math.min(1, f / fin) : 1)} />
    </Sequence>
  );
};
const SEGS = (() => { const s: { a: number; b: number }[] = []; WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); }); return s; })();
const speech = (t: number) => SEGS.reduce((m, s) => Math.max(m, Math.min(prog(t, s.a - 0.2, s.a + 0.1), 1 - prog(t, s.b + 0.05, s.b + 0.4))), 0);
void ORDER; void lerp;

export const WvSound: React.FC = () => (
  <>
    <Audio src={staticFile("wv/wr_music.mp3")} volume={(f) => { const t = f / FPS; return Math.max(0, (0.22 - 0.13 * speech(t)) * Math.min(1, t / 1.0) * Math.min(1, (END - t) / 2.5)); }} />
    {CUES.map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
