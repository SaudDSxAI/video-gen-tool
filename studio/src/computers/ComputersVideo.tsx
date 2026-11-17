import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HighlightCaptions } from "../kit/HighlightCaptions";
import { FPS, LINE_END, LINE_START, N_LINES, TOTAL, WORDS, sf, wordAt } from "./common";
import { S1Hook, S2Chip, S3Pi, S4Phone, S5Laptop } from "./ScenesA";
import { S6Mainframe, S7Giants, S8Cores, S9Contrast, mainframeStreams } from "./ScenesB";
import { S10Quantum, S11Qubit, S12Early, S13End, ctaTimes, earlyTimes, qubitTimes } from "./ScenesC";
import { Iris, ScanWipe, SlideIn, SlideUp } from "./Trans";

export const COMPUTERS_TOTAL = TOTAL;

const Win: React.FC<React.PropsWithChildren<{ from: number; to: number }>> = ({ from, to, children }) => {
  const t = useCurrentFrame() / FPS;
  return t >= from && t < to ? <>{children}</> : null;
};
const L = LINE_START;

/* ---------------- sound ---------------- */
// library-style gain per file (measured, peak-normalised files), then a per-cue trim in dB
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
  const q = qubitTimes(), e = earlyTimes(), c = ctaTimes();
  const w = wordAt;
  const out: Cue[] = [
    // 1 hook
    cue(0.0, "reveal_shimmer_1", -1, 1.8),
    cue(w(1, "others") - 0.45, "whoosh_fast", -2, 0.7),                                 // whoosh #1: dive into the hall
    cue(w(1, "rooms"), "impact_soft_1", -3, 0.8),
    // 2 chip + remote
    cue(w(2, "tiny"), "ui_pop_4", -5, 0.4), cue(w(2, "chip"), "ui_pop_3", -1, 0.4),
    cue(w(2, "remote"), "mouse_click_1", -2, 0.3), cue(w(2, "remote") + 0.12, "power_up_2", -7, 1.0),
    cue(w(2, "one"), "ui_pop_3", -3, 0.4), cue(w(2, "job"), "lock_snap_2", -3, 0.4),
    // 3 pi
    cue(w(3, "bigger"), "ui_slide_in_3", -2, 0.6), cue(w(3, "raspberry"), "ui_pop_4", -5, 0.4),
    cue(w(3, "build") , "scan_beep_1", -3, 0.4), cue(w(3, "own"), "scan_beep_2", -4, 0.4), cue(w(3, "gadgets"), "ui_confirm_4", -4, 0.5),
    // 4 phone
    cue(w(4, "phone") , "ui_pop_3", -2, 0.4), cue(w(4, "full") - 0.1, "scifi_interface_1", -3, 0.8),
    cue(w(4, "computer"), "scan_beep_1", -3, 0.4), cue(w(4, "hand"), "lock_snap_3", -3, 0.4),
    // 5 laptop
    cue(w(5, "laptop") - 0.1, "swish_fast_3", -4, 0.5),
    cue(w(5, "computer"), "keyboard_typing_1", -4, 1.2), cue(w(5, "everyday"), "mouse_click_1", -2, 0.3),
    cue(w(5, "work"), "message_send_1", -7, 0.6),
    // 6 mainframe
    cue(w(6, "serious") - 0.1, "boom_cinematic_4", -2, 1.6),
    cue(w(6, "mainframes") - 0.1, "server_hum_1", -4, LINE_END(6) - w(6, "mainframes") + 0.8),
    cue(w(6, "banks"), "ui_pop_3", -1, 0.4), cue(w(6, "airlines"), "ui_pop_4", -5, 0.4),
    cue(w(6, "banks") + 0.1, "cash_register_1", -7, 1.0),
    ...mainframeStreams().filter((_, i) => i % 3 === 0).map((at, i) => cue(at, i % 2 ? "coins_1" : "blips", -9, 0.4)),
    cue(w(6, "stopping") - 0.1, "success_chime_2", -7, 1.2),
    // 7 giants
    cue(w(7, "giants") - 0.4, "riser_short_3", -3, 0.9), cue(w(7, "giants"), "boom_cinematic_4", -4, 1.6),
    cue(w(7, "el"), "scifi_interface_2", -6, 0.6),
    cue(w(7, "most"), "machine_hum_1", -5, LINE_END(7) - w(7, "most") + 0.8),
    cue(w(7, "powerful"), "ui_pop_4", -5, 0.4),
    // 8 cores
    cue(w(8, "thousands"), "data_blips_2", -4, 1.8), cue(w(8, "processors"), "ui_pop_3", -1, 0.4),
    cue(w(8, "together") - 0.1, "electric_hum_1", -6, 1.6),
    cue(w(8, "enormous"), "power_up_2", -5, 1.2), cue(w(8, "calculations") - 0.2, "success_chime_2", -4, 1.2),
    // 9 contrast
    cue(w(9, "difference"), "ui_pop_4", -5, 0.4), cue(w(9, "mainframe"), "ui_pop_3", -2, 0.4),
    cue(w(9, "never"), "lock_snap_2", -2, 0.4), cue(w(9, "fail") + 0.1, "ui_confirm_3", -6, 0.6),
    cue(w(9, "supercomputer"), "ui_pop_3", -2, 0.4), cue(w(9, "extreme"), "motor_whir_3", -7, 1.2), cue(w(9, "speed"), "laser_2", -8, 0.8),
    // 10 quantum
    cue(w(10, "quantum") - 0.5, "riser_long_1", -4, 1.3), cue(w(10, "quantum"), "reveal_shimmer_1", 0, 1.8),
    cue(w(10, "completely") - 0.05, "glitch_3", -4, 0.6), cue(w(10, "completely"), "impact_soft_1", -2, 0.8),
    // 11 bits vs qubits
    cue(q.zero, "ui_pop_3", -1, 0.4), cue(q.one, "ui_pop_4", -5, 0.4),
    cue(q.q - 0.05, "scifi_interface_1", -3, 0.8), cue(q.q, "magic_sparkle_2", -3, 1.4),
    cue(q.mix - 0.05, "rating_ding_4", -6, 1.4),
    // 12 early
    cue(e.not, "ui_pop_3", -2, 0.4), cue(e.every, "ui_confirm_3", -3, 0.5),
    cue(e.prob, "success_chime_2", -4, 1.2),
    cue(e.still, "clock_tick_1", -3, 0.4), cue(e.early, "notification_ping_3", -6, 1.2),
    // 13 CTA
    ...[0, 1, 2, 3, 4, 5].map((i) => cue(c.which - 0.2 + i * 0.07, "ui_pop_3", -5, 0.3)),
    cue(c.comment, "message_send_1", -6, 0.6),
    cue(c.follow + 0.35, "mouse_click_1", -1, 0.3), cue(c.follow + 0.45, "ui_confirm_2", -3, 0.9),
  ];
  return out.filter((x) => x.at >= 0);
};
const vol = (c: Cue) => Math.pow(10, (GAIN[c.file] + MASTER_DB + (c.trim || 0)) / 20);

/* music: under the voice, a bit louder in the gaps; small dip at the quantum reveal; fades in/out */
const MUSIC_UNDER = 0.07, MUSIC_GAP = 0.11;
const musicVolume = (f: number) => {
  const t = f / FPS;
  let duck = 0;
  for (let i = 1; i <= N_LINES; i++) {
    const a = LINE_START(i), b = LINE_END(i);
    duck = Math.max(duck, interpolate(t, [a - 0.25, a, b, b + 0.3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  let level = MUSIC_GAP - (MUSIC_GAP - MUSIC_UNDER) * duck;
  const qa = wordAt(10, "quantum");
  level *= interpolate(t, [qa - 0.3, qa, LINE_END(10), LINE_END(10) + 0.5], [1, 0.6, 0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fade = interpolate(f, [0, 12, TOTAL - 45, TOTAL - 1], [0.6, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return level * fade;
};

export const ComputersVideo: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  const end = TOTAL / FPS + 1;
  return (
    <AbsoluteFill style={{ background: "#14123b", overflow: "hidden" }}>
      <Win from={0} to={L(2) + 0.3}><S1Hook /></Win>
      <Win from={L(2) - 0.3} to={L(3) + 0.5}><Iris at={L(2) - 0.3} y={700} dur={0.4}><S2Chip /></Iris></Win>
      <Win from={L(3) - 0.3} to={L(4) + 0.5}><ScanWipe at={L(3) - 0.3} dur={0.45}><S3Pi /></ScanWipe></Win>
      <Win from={L(4) - 0.3} to={L(5) + 0.5}><SlideIn at={L(4) - 0.3} from={1}><S4Phone /></SlideIn></Win>
      <Win from={L(5) - 0.3} to={L(6) + 0.5}><Iris at={L(5) - 0.3} y={900} dur={0.45}><S5Laptop /></Iris></Win>
      <Win from={L(6) - 0.3} to={L(7) + 0.5}><SlideUp at={L(6) - 0.3}><S6Mainframe /></SlideUp></Win>
      <Win from={L(7) - 0.3} to={L(8) + 0.5}><Iris at={L(7) - 0.3} y={700} dur={0.5}><S7Giants /></Iris></Win>
      <Win from={L(8) - 0.3} to={L(9) + 0.5}><ScanWipe at={L(8) - 0.3}><S8Cores /></ScanWipe></Win>
      <Win from={L(9) - 0.3} to={L(10) + 0.5}><SlideIn at={L(9) - 0.3} from={-1}><S9Contrast /></SlideIn></Win>
      <Win from={L(10) - 0.3} to={L(11) + 0.5}><Iris at={L(10) - 0.3} y={600} dur={0.5}><S10Quantum /></Iris></Win>
      <Win from={L(11) - 0.3} to={L(12) + 0.5}><ScanWipe at={L(11) - 0.3}><S11Qubit /></ScanWipe></Win>
      <Win from={L(12) - 0.3} to={L(13) + 0.5}><SlideUp at={L(12) - 0.3}><S12Early /></SlideUp></Win>
      <Win from={L(13) - 0.15} to={end}><Iris at={L(13) - 0.15} y={700} dur={0.35}><S13End /></Iris></Win>
      <HighlightCaptions words={WORDS} top={1330} />
      <Audio src={staticFile("computers/voice.wav")} />
      <Audio src={staticFile("computers/music.mp3")} volume={musicVolume} />
      {cues.map((c, i) => (
        <Sequence key={i} from={sf(c.at)} durationInFrames={Math.max(3, sf(c.len || 3))} layout="none">
          <Audio src={staticFile(`computers/sfx/${c.file}.wav`)} volume={vol(c)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
