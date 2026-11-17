import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HighlightCaptions } from "../kit/HighlightCaptions";
import { FPS, INK, LINE_END, LINE_START, N_LINES, SUN, TOTAL, WORDS, sf, wordAt } from "./common";
import { S1Hook, S2Path, S3Tank, S4Hour, acreTimes, routeTimes } from "./Scenes1";
import { S5Refill, S6Two, S7Water, S8Skies, S9End, crewTimes, ctaTimes, refillTimes, waterTimes } from "./Scenes2";
import { Iris, ScanWipe, SlideIn, SlideUp } from "./Trans";

export const DRONE_TOTAL = TOTAL;
const Win: React.FC<React.PropsWithChildren<{ from: number; to: number }>> = ({ from, to, children }) => {
  const t = useCurrentFrame() / FPS;
  return t >= from && t < to ? <>{children}</> : null;
};
const L = LINE_START;

/* ---------------- sound ---------------- */
const GAIN: Record<string, number> = {
  blips: -17.3, boom_cinematic_4: -19.2, cash_register_1: -11, clock_tick_1: -11, coins_1: -11, data_blips_1: -11, data_blips_2: -18.5, data_blips_4: -17.5,
  downlifter_2: -23, electric_hum_1: -11, glitch_3: -11, impact_soft_1: -17.9, keyboard_typing_1: -11, laser_2: -12.9, lock_snap_2: -11, lock_snap_3: -11,
  machine_hum_1: -19.6, magic_sparkle_2: -15.5, message_send_1: -11, message_send_2: -14.3, motor_whir_3: -12.9, mouse_click_1: -11, notification_ping_2: -18,
  notification_ping_3: -16.5, power_up_2: -13.7, rating_ding_4: -11, reveal_shimmer_1: -21.9, riser_long_1: -12.3, riser_short_3: -17.2, scan_beep_1: -17,
  scan_beep_2: -15.7, scifi_interface_1: -19.3, scifi_interface_2: -12.4, server_hum_1: -19.3, success_chime_2: -14.9, swish_fast_3: -11, tick: -11,
  ui_confirm_2: -14.9, ui_confirm_3: -11, ui_confirm_4: -11.8, ui_pop_3: -16.7, ui_pop_4: -11, ui_slide_in_3: -20, whoosh_fast: -14.7, whoosh_hit_3: -11,
};
const MASTER_DB = -3;
type Cue = { at: number; file: string; trim?: number; len?: number };
const cue = (at: number, file: string, trim = 0, len = 3): Cue => ({ at, file, trim, len });

const buildCues = (): Cue[] => {
  const w = wordAt, r = routeTimes(), a = acreTimes(), f = refillTimes(), c = crewTimes(), q = waterTimes(), e = ctaTimes();
  const out: Cue[] = [
    // 1 hook
    cue(0.0, "reveal_shimmer_1", -2, 1.8), cue(0.05, "motor_whir_3", -9, 3.6), cue(0.9, "whoosh_fast", -3, 0.7),            // whoosh #1: the camera pulls back
    cue(w(1, "drone"), "ui_pop_3", -2, 0.4), cue(w(1, "entire") - 0.02, "scan_beep_1", -3, 0.5), cue(w(1, "field"), "ui_pop_4", -6, 0.4),
    cue(w(1, "without"), "lock_snap_2", -4, 0.4), cue(w(1, "walking"), "ui_pop_4", -6, 0.4),
    // 2 path
    cue(w(2, "farmer"), "ui_pop_3", -2, 0.4),
    ...[0, 1, 2, 3, 4, 5].map((i) => cue(w(2, "sets") - 0.05 + i * ((r.path - w(2, "sets") + 0.2) / 6), "tick", -3, 0.25)),
    cue(r.path + 0.1, "success_chime_2", -7, 1.0), cue(r.drone, "motor_whir_3", -9, 2.2), cue(r.follows - 0.1, "swish_fast_3", -9, 0.6),
    cue(r.auto, "ui_confirm_3", -5, 0.6),
    // 3 tank + spray
    cue(L(3) - 0.2, "ui_slide_in_3", -3, 0.6), cue(w(3, "tank"), "lock_snap_2", -3, 0.4), cue(w(3, "liquid"), "ui_pop_3", -2, 0.4),
    cue(w(3, "sprays") - 0.05, "swish_fast_3", -5, 1.2), cue(w(3, "sprays"), "scan_beep_2", -6, 0.4), cue(w(3, "overhead"), "motor_whir_3", -9, 1.5),
    // 4 one hour
    cue(w(4, "one"), "ui_pop_3", -2, 0.4),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => cue(a.hour + i * 0.5, "clock_tick_1", -6, 0.25)),
    cue(a.typical, "ui_pop_3", -3, 0.4), cue(a.cover, "data_blips_2", -4, 1.2), cue(a.n30 - 0.02, "rating_ding_4", -5, 1.3),
    // 5 refill
    cue(f.battery, "scan_beep_1", -3, 0.4), cue(f.low, "notification_ping_2", -4, 1.0), cue(f.low + 0.35, "scan_beep_2", -5, 0.4), cue(f.low + 0.7, "scan_beep_2", -5, 0.4),
    cue(f.liquid, "scan_beep_2", -3, 0.4), cue(f.flies, "motor_whir_3", -7, 1.6), cue(f.back, "ui_pop_3", -3, 0.4),
    cue(f.refilled, "power_up_2", -5, 1.2), cue(f.refilled + 0.35, "ui_confirm_2", -4, 0.9),
    // 6 two people
    cue(L(6) + 0.05, "ui_slide_in_3", -5, 0.6), cue(c.two, "ui_pop_4", -5, 0.4), cue(c.two + 0.2, "ui_pop_3", -3, 0.4),
    cue(c.operate, "ui_pop_3", -3, 0.4), cue(c.whole - 0.05, "ui_pop_3", -3, 0.4), cue(c.system - 0.05, "success_chime_2", -6, 1.0),
    // 7 water
    cue(q.even - 0.05, "ui_pop_4", -5, 0.4), cue(q.save - 0.05, "magic_sparkle_2", -3, 1.4), cue(q.one, "ui_pop_3", -3, 0.4), cue(q.company, "ui_confirm_4", -4, 0.5),
    cue(q.drones - 0.1, "ui_slide_in_3", -4, 0.6), cue(q.ten, "data_blips_1", -8, 0.8),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cue(q.n250 + i * 0.075, "tick", -6 - (i % 2), 0.2)),
    cue(q.n250 + 0.6, "rating_ding_4", -6, 1.4), cue(q.tractors, "impact_soft_1", -3, 0.8),
    // 8 skies
    cue(w(8, "taking") - 0.5, "riser_short_3", -3, 0.9), cue(w(8, "taking") - 0.1, "whoosh_fast", -3, 0.7), cue(w(8, "skies") - 0.05, "reveal_shimmer_1", -2, 1.6),
    // 9 cta
    cue(e.trust - 0.1, "ui_pop_3", -2, 0.4), cue(e.crops, "ui_pop_3", -3, 0.4), cue(e.become, "ui_pop_3", -4, 0.4), cue(e.food, "ui_pop_4", -5, 0.4),
    cue(e.comments, "message_send_1", -6, 0.6), cue(e.follow + 0.38, "mouse_click_1", -1, 0.3), cue(e.follow + 0.48, "ui_confirm_2", -3, 0.9),
  ];
  return out.filter((x) => x.at >= 0);
};
const vol = (c: Cue) => Math.pow(10, (GAIN[c.file] + MASTER_DB + (c.trim || 0)) / 20);

/* music: under the voice, a bit louder in the gaps; fades in/out */
const MUSIC_UNDER = 0.07, MUSIC_GAP = 0.11;
const musicVolume = (f: number) => {
  const t = f / FPS;
  let duck = 0;
  for (let i = 1; i <= N_LINES; i++) {
    const a = LINE_START(i), b = LINE_END(i);
    duck = Math.max(duck, interpolate(t, [a - 0.25, a, b, b + 0.3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  const level = MUSIC_GAP - (MUSIC_GAP - MUSIC_UNDER) * duck;
  const fade = interpolate(f, [0, 12, TOTAL - 45, TOTAL - 1], [0.6, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return level * fade;
};

export const DroneVideo: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  const end = TOTAL / FPS + 1;
  return (
    <AbsoluteFill style={{ background: "#0d2418", overflow: "hidden" }}>
      <Win from={0} to={L(2) + 0.3}><S1Hook /></Win>
      <Win from={L(2) - 0.3} to={L(3) + 0.5}><Iris at={L(2) - 0.3} y={700} dur={0.45}><S2Path /></Iris></Win>
      <Win from={L(3) - 0.3} to={L(4) + 0.5}><SlideUp at={L(3) - 0.3} dur={0.4}><S3Tank /></SlideUp></Win>
      <Win from={L(4) - 0.3} to={L(5) + 0.5}><ScanWipe at={L(4) - 0.3} dur={0.45}><S4Hour /></ScanWipe></Win>
      <Win from={L(5) - 0.3} to={L(6) + 0.5}><Iris at={L(5) - 0.3} y={900} dur={0.45}><S5Refill /></Iris></Win>
      <Win from={L(6) - 0.3} to={L(7) + 0.5}><SlideIn at={L(6) - 0.3} from={1}><S6Two /></SlideIn></Win>
      <Win from={L(7) - 0.3} to={L(8) + 0.5}><Iris at={L(7) - 0.3} y={640} dur={0.45}><S7Water /></Iris></Win>
      <Win from={L(8) - 0.3} to={L(9) + 0.5}><SlideUp at={L(8) - 0.3} dur={0.4}><S8Skies /></SlideUp></Win>
      <Win from={L(9) - 0.3} to={end}><Iris at={L(9) - 0.3} y={700} dur={0.45}><S9End /></Iris></Win>
      <HighlightCaptions words={WORDS} top={1330} accent={SUN} ink={INK} />
      <Audio src={staticFile("drone/voice.wav")} />
      <Audio src={staticFile("drone/music.mp3")} volume={musicVolume} />
      {cues.map((c, i) => (
        <Sequence key={i} from={sf(c.at)} durationInFrames={Math.max(3, sf(c.len || 3))} layout="none">
          <Audio src={staticFile(`drone/sfx/${c.file}.wav`)} volume={vol(c)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
