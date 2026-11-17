import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HighlightCaptions } from "../kit/HighlightCaptions";
import { FPS, LINE_END, LINE_START, N_LINES, TOTAL, WORDS, sf, wordAt } from "./common";
import { HOOK_MISTAKE, Iris, S1Hook, S2Team, S3Camera, S4Lidar, S5Radar, S6Ultra, S7Gps, ScanWipe, SlideUp, TEAM, TEAM_C, camTimes, lidarStart, parkBeeps, radarPings, teamTimes, LIDAR_TAGS } from "./Scenes1";
import { S12Replay, S13Update, S14Learn, S15End, S8Fusion, S9to11Drive, ctaTimes, fusionTimes, learnTimes, recTimes, updateTimes } from "./Scenes2";

export const SELFDRIVING_TOTAL = TOTAL;

const Win: React.FC<React.PropsWithChildren<{ from: number; to: number }>> = ({ from, to, children }) => {
  const t = useCurrentFrame() / FPS;
  return t >= from && t < to ? <>{children}</> : null;
};
const L = LINE_START;
const badgePos = (i: number) => { const r = (TEAM[i].a * Math.PI) / 180; return { x: TEAM_C.x + Math.cos(r) * TEAM_C.r, y: TEAM_C.y + Math.sin(r) * TEAM_C.r }; };

/* ---------------- sound ---------------- */
// library gain_db per file, then a per-cue trim in dB
const GAIN: Record<string, number> = {
  reveal_shimmer_1: -18.9, scifi_interface_2: -11.1, scifi_interface_1: -17.7, glitch_3: -11, glitch_4: -17.4, glitch_2: -11.2, boom_cinematic_4: -17.9,
  whoosh_fast: -12.5, ui_pop_3: -18.5, ui_pop_4: -11, lock_snap_2: -11, lock_snap_3: -11, power_down_4: -19.6, data_blips_4: -18.8, scan_beep_1: -18.2,
  scan_beep_2: -15.7, radar_ping_4: -15.2, rain_2: -24, sonar: -16.7, motor_whir_3: -11, ui_confirm_3: -11, ui_confirm_4: -11.8, data_blips_1: -11,
  ui_slide_in_3: -17.2, error_buzz_3: -13.5, tick: -11, notification_ping_2: -17, downlifter_2: -21.2, tv_static_2: -17.3, success_chime_2: -13.4,
  riser_short_3: -14.5, message_send_2: -17.9, rating_ding_4: -11.2, magic_sparkle_2: -14, message_send_1: -11, ui_confirm_2: -13.4, impact_soft_1: -15.9,
};
const MASTER_DB = -3;
type Cue = { at: number; file: string; trim?: number; len?: number };
const cue = (at: number, file: string, trim = 0, len = 3): Cue => ({ at, file, trim, len });

const buildCues = (): Cue[] => {
  const c = camTimes(), f = fusionTimes(), r = recTimes(), u = updateTimes(), l = learnTimes(), e = ctaTimes();
  const tt = teamTimes();
  const mk = HOOK_MISTAKE();
  const out: Cue[] = [
    // 1. hook
    cue(0.0, "reveal_shimmer_1", -2, 1.8),
    cue(0.4, "scifi_interface_2", -5, 0.6),                                    // target lock
    ...[0, 1, 2, 3].map((i) => cue(0.7 + i * 0.22, "scan_beep_1", -3, 0.4)),       // labels
    cue(mk, "glitch_3", -1, 0.7), cue(mk, "boom_cinematic_4", 1, 1.8), cue(mk + 0.05, "error_buzz_3", -7, 0.4),
    cue(L(2) - 0.4, "whoosh_fast", -2, 0.6),                                    // whoosh #1 (dive into the car)
    // 2. team
    cue(wordAt(2, "see"), "ui_confirm_3", -8, 0.6),
    ...tt.map((at, i) => cue(at, i === 0 ? "ui_pop_4" : "ui_pop_3", i === 0 ? -6 : -1, 0.4)),
    // 3. camera
    cue(L(3) - 0.3, "scifi_interface_1", -2, 0.6),
    ...[c.cars, c.people, c.lights, c.signs].map((at) => cue(at, "lock_snap_2", -5, 0.4)),
    cue(c.lanes, "scan_beep_2", -6, 0.4),
    cue(c.dist, "error_buzz_3", -8, 0.4),
    cue(c.dark - 0.2, "power_down_4", 2, 0.9),
    // 4. lidar
    cue(lidarStart() - 0.15, "data_blips_4", -2, 2.5),
    ...LIDAR_TAGS.map((g) => cue(wordAt(4, g.word) + 0.25, "scan_beep_1", -1, 0.4)),
    cue(wordAt(4, "night") + 0.1, "ui_confirm_3", -6, 0.6),
    // 5. radar
    ...radarPings().map((at, i) => cue(at, "radar_ping_4", -6 - (i % 2) * 2, 1.0)),
    cue(wordAt(5, "rain") - 0.6, "rain_2", 4, LINE_END(5) - wordAt(5, "rain") + 1.2),
    cue(wordAt(5, "speed") + 0.05, "lock_snap_3", -6, 0.4),
    // 6. ultrasonic (parking beeps speed up)
    ...parkBeeps().map((at) => cue(at, "scan_beep_2", -4, 0.3)),
    // 7. gps + motion
    cue(wordAt(7, "gps"), "sonar", -2, 1.6),
    cue(wordAt(7, "map"), "ui_pop_3", 0, 0.4),
    cue(wordAt(7, "motion"), "motor_whir_3", -12, 1.3),
    // 8. fusion
    ...[0, 1, 2, 3, 4].map((i) => cue(L(8) - 0.25 + 0.12 * i, "ui_pop_3", -3, 0.3)),
    cue(f.joins, "lock_snap_3", -2, 0.4), cue(f.joins + 0.75, "reveal_shimmer_1", -2, 1.6),
    cue(f.weak, "power_down_4", 0, 0.8),
    cue(f.covers, "ui_confirm_4", -3, 0.4), cue(f.covers + 0.12, "ui_confirm_4", -3, 0.4),
    // 9-11. drive, mistake, stop, helper
    cue(wordAt(9, "ai"), "data_blips_1", -8, 1.5),
    cue(wordAt(9, "everyone"), "ui_slide_in_3", 0, 0.6),
    cue(wordAt(10, "wrong") - 0.05, "glitch_2", -2, 1.0), cue(wordAt(10, "wrong") - 0.05, "boom_cinematic_4", 2, 1.8),
    ...Array.from({ length: 6 }).map((_, i) => cue(wordAt(11, "stops") + i / 1.5, "tick", -6 - i, 0.2)),   // hazards
    cue(wordAt(11, "remote") - 0.1, "notification_ping_2", -2, 1.3),
    cue(wordAt(11, "guide"), "ui_slide_in_3", -2, 0.6),
    // 12. replay
    cue(r.rec, "scan_beep_1", -3, 0.4),
    cue(r.replay - 0.15, "downlifter_2", 4, 0.9), cue(r.replay - 0.15, "tv_static_2", -9, 1.0),
    cue(r.fix, "success_chime_2", -1, 1.0),
    // 13. update
    cue(wordAt(13, "update") - 0.6, "riser_short_3", -2, 1.0),
    cue(u.at, "message_send_2", 0, 1.2),
    ...[0, 1, 2, 3, 4, 5].map((row) => cue(Math.min(...u.cars.slice(row * 5, row * 5 + 5)), "ui_confirm_4", -9, 0.3)),
    cue(Math.max(...u.cars) + 0.15, "rating_ding_4", -5, 1.6),
    // 14. learn
    cue(l.one, "ui_pop_4", -5, 0.4),
    cue(l.all, "magic_sparkle_2", -1, 1.4), cue(l.all, "impact_soft_1", 0, 0.4),
    // 15. CTA
    cue(e.ride - 0.2, "ui_pop_3", 0, 0.3), cue(e.ride + 0.3, "ui_pop_3", -2, 0.3), cue(e.ride + 0.45, "ui_pop_3", -2, 0.3),
    cue(e.comment, "message_send_1", -6, 0.6),
    cue(e.follow + 0.45, "ui_confirm_2", -2, 0.9),
  ];
  return out.filter((q) => q.at >= 0);
};
const vol = (c: Cue) => Math.pow(10, (GAIN[c.file] + MASTER_DB + (c.trim || 0)) / 20);
export const SD_SFX = Object.keys(GAIN);

/* music: under the voice, a bit louder in the gaps; drops out for the mistake beat; fades in/out */
const MUSIC_UNDER = 0.07, MUSIC_GAP = 0.11;
const musicVolume = (f: number) => {
  const t = f / FPS;
  let duck = 0;
  for (let i = 1; i <= N_LINES; i++) {
    const a = LINE_START(i), b = LINE_END(i);
    duck = Math.max(duck, interpolate(t, [a - 0.25, a, b, b + 0.3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  let level = MUSIC_GAP - (MUSIC_GAP - MUSIC_UNDER) * duck;
  const w = wordAt(10, "wrong");
  level *= interpolate(t, [w - 0.1, w, LINE_START(11) + 0.3, LINE_START(11) + 1.0], [1, 0.25, 0.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fade = interpolate(f, [0, 12, TOTAL - 45, TOTAL - 1], [0.6, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return level * fade;
};

export const SelfDrivingVideo: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  const cam = badgePos(0);
  const end = TOTAL / FPS + 1;
  return (
    <AbsoluteFill style={{ background: "#14123b", overflow: "hidden" }}>
      <Win from={0} to={L(2) + 0.3}><S1Hook /></Win>
      <Win from={L(2) - 0.3} to={L(3) + 0.5}><Iris at={L(2) - 0.3} y={TEAM_C.y} dur={0.4}><S2Team /></Iris></Win>
      <Win from={L(3) - 0.35} to={L(4) + 0.5}><Iris at={L(3) - 0.35} x={cam.x} y={cam.y} dur={0.5}><S3Camera /></Iris></Win>
      <Win from={L(4) - 0.3} to={L(5) + 0.5}><ScanWipe at={L(4) - 0.3} dur={0.5}><S4Lidar /></ScanWipe></Win>
      <Win from={L(5) - 0.3} to={L(6) + 0.5}><SlideUp at={L(5) - 0.3}><S5Radar /></SlideUp></Win>
      <Win from={L(6) - 0.3} to={L(7) + 0.5}><Iris at={L(6) - 0.3} y={1000}><S6Ultra /></Iris></Win>
      <Win from={L(7) - 0.3} to={L(8) + 0.5}><ScanWipe at={L(7) - 0.3}><S7Gps /></ScanWipe></Win>
      <Win from={L(8) - 0.3} to={L(9) + 0.5}><Iris at={L(8) - 0.3} y={640}><S8Fusion /></Iris></Win>
      <Win from={L(9) - 0.3} to={L(12) + 0.5}><SlideUp at={L(9) - 0.3}><S9to11Drive /></SlideUp></Win>
      <Win from={L(12) - 0.3} to={L(13) + 0.5}><ScanWipe at={L(12) - 0.3}><S12Replay /></ScanWipe></Win>
      <Win from={L(13) - 0.3} to={L(14) + 0.5}><Iris at={L(13) - 0.3} y={250}><S13Update /></Iris></Win>
      <Win from={L(14) - 0.3} to={L(15) + 0.5}><SlideUp at={L(14) - 0.3}><S14Learn /></SlideUp></Win>
      <Win from={L(15) - 0.3} to={end}><Iris at={L(15) - 0.3} y={700}><S15End /></Iris></Win>
      <HighlightCaptions words={WORDS} top={1330} />
      <Audio src={staticFile("selfdriving/voice.wav")} />
      <Audio src={staticFile("selfdriving/music.mp3")} volume={musicVolume} />
      {cues.map((c, i) => (
        <Sequence key={i} from={sf(c.at)} durationInFrames={Math.max(3, sf(c.len || 3))} layout="none">
          <Audio src={staticFile(`selfdriving/sfx/${c.file}.wav`)} volume={vol(c)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
