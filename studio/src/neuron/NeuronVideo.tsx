import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HighlightCaptions } from "../kit/HighlightCaptions";
import { Grain, InkFilters } from "../robot/common";
import { FPS, INK, LINE_END, LINE_START, TEAL, TOTAL, WORDS, prog, sf, wordAt } from "./common";
import { GRID_BEEPS, METER_TICKS, S1Hook, S2to4Neuron, S5History, S6Morph, S7to8Compare, S9End, SIGNAL_ARRIVALS } from "./Scenes";

export const NEURON_TOTAL = TOTAL;

/* each scene is only rendered inside its time window (seconds) */
const Win: React.FC<React.PropsWithChildren<{ from: number; to: number }>> = ({ from, to, children }) => {
  const t = useCurrentFrame() / FPS;
  return t >= from && t < to ? <>{children}</> : null;
};

/* teal panel that wipes across between the history scene and the transformation */
const Swipe: React.FC<{ at: number }> = ({ at }) => {
  const t = useCurrentFrame() / FPS;
  const x = t < at ? -105 + 105 * prog(t, at - 0.35, at) : 105 * prog(t, at, at + 0.55);
  if (x <= -104.9 || x >= 104.9) return null;
  return <AbsoluteFill style={{ background: TEAL, borderLeft: `14px solid ${INK}`, borderRight: `14px solid ${INK}`, transform: `translateX(${x}%)` }} />;
};

/* fades the side-by-side scene in over the transformation (they meet at the same perceptron position) */
const FadeIn: React.FC<React.PropsWithChildren<{ at: number; dur?: number }>> = ({ at, dur = 0.3, children }) => {
  const t = useCurrentFrame() / FPS;
  return <AbsoluteFill style={{ opacity: prog(t, at, at + dur, (x) => x) }}>{children}</AbsoluteFill>;
};

/* ---------------- sound ---------------- */
// library gain_db per file (mix level that sits evenly under the voice), then a per-cue trim in dB
const GAIN: Record<string, number> = {
  reveal_shimmer_1: -18.9, marker_draw_1: -12.4, ui_tap_1: -15.9, ui_pop_3: -18.5, code_tick: -11, impact_soft_1: -15.9,
  boom_cinematic_4: -17.9, boom_cinematic_3: -19.9, electric_crackle_2: -11, bubble_pop_4: -18.5, paper_flip_3: -11, scan_beep_1: -18.2,
  lock_snap_3: -11, lock_snap_2: -11, ui_slide_in_3: -17.2, rating_ding_4: -11.2, ui_confirm_4: -11.8, riser_short_1: -13.5,
  message_send_2: -17.9, ui_confirm_2: -13.4, data_blips_4: -18.8,
};
const MASTER_DB = -3;
type Cue = { at: number; file: string; trim?: number; len?: number };
const cue = (at: number, file: string, trim = 0, len = 3): Cue => ({ at, file, trim, len });

const CUES: Cue[] = [
  cue(0.25, "reveal_shimmer_1", -2),
  cue(5.05, "riser_short_1", -4, 2.2),                          // builds into the dive
  cue(LINE_START(2) - 0.05, "marker_draw_1", -2),
  ...SIGNAL_ARRIVALS.map((a) => cue(a, "ui_tap_1", -3, 0.6)),
  cue(wordAt(2, "branches"), "ui_pop_3"),
  cue(wordAt(3, "strong"), "ui_pop_3"),
  cue(wordAt(3, "weak"), "ui_pop_3", -2),
  ...METER_TICKS.map((a, i) => cue(a, "code_tick", -9 + i, 0.2)),
  cue(wordAt(4, "fires"), "impact_soft_1", 0, 1),
  cue(wordAt(4, "fires"), "boom_cinematic_4", 0, 2),
  cue(wordAt(4, "fires") + 0.05, "electric_crackle_2", -9, 1.2),
  ...[0, 1, 2].map((i) => cue(wordAt(4, "fires") + 1.35 + i * 0.25, "bubble_pop_4", -1, 0.4)),
  cue(LINE_START(5) - 0.35, "paper_flip_3", -2, 1),
  cue(wordAt(5, "late"), "ui_pop_3"),
  cue(26.3, "data_blips_4", -4, 1.5),
  ...GRID_BEEPS.map((a) => cue(a, "scan_beep_1", -2, 0.5)),
  cue(wordAt(5, "perceptron"), "lock_snap_3", -1, 0.5),
  cue(LINE_START(6) - 0.55, "ui_slide_in_3", 0, 1),
  ...["inputs", "weights", "add", "limit"].map((w) => cue(wordAt(6, w), "lock_snap_2", -3, 0.4)),
  cue(wordAt(6, "fire"), "rating_ding_4", -4, 2),
  cue(LINE_START(7) + 0.2, "ui_pop_3", -2),
  cue(LINE_START(7) + 0.3, "ui_pop_3", -2),
  ...[0, 0.55, 1.1].map((d) => cue(wordAt(7, "changing") + d, "ui_confirm_4", -6, 0.3)),
  cue(wordAt(7, "different"), "ui_pop_3", -2),
  cue(wordAt(8, "living"), "ui_pop_3", -2),
  cue(wordAt(8, "math") - 0.3, "ui_pop_3", -2),
  cue(wordAt(8, "huge") - 1.2, "riser_short_1", -3, 2.2),
  cue(wordAt(8, "layers") - 0.1, "boom_cinematic_3", 2, 2),
  cue(wordAt(8, "layers") - 0.05, "reveal_shimmer_1", -1, 1.8),
  cue(wordAt(9, "send"), "message_send_2", 0, 1.2),
  cue(wordAt(9, "comment"), "ui_confirm_2", -2, 0.8),
];
const vol = (c: Cue) => Math.pow(10, (GAIN[c.file] + MASTER_DB + (c.trim || 0)) / 20);

/* music: quieter under the voice, a little louder in the pauses, fades in and out */
const MUSIC_UNDER = 0.07, MUSIC_GAP = 0.11;
const musicVolume = (f: number) => {
  const t = f / FPS;
  let duck = 0;
  for (let i = 1; i <= 9; i++) {
    const a = LINE_START(i), b = LINE_END(i);
    duck = Math.max(duck, interpolate(t, [a - 0.25, a, b, b + 0.3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  const level = MUSIC_GAP - (MUSIC_GAP - MUSIC_UNDER) * duck;
  const fade = interpolate(f, [0, 20, TOTAL - 45, TOTAL - 1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return level * fade;
};

export const NeuronVideo: React.FC = () => (
  <AbsoluteFill style={{ background: "#F6F0E8", overflow: "hidden" }}>
    <InkFilters />
    <Win from={0} to={LINE_START(2) + 0.4}><S1Hook /></Win>
    <Win from={LINE_START(2) - 0.5} to={LINE_START(5) + 0.4}><S2to4Neuron /></Win>
    <Win from={LINE_START(5) - 0.4} to={LINE_START(6) - 0.2}><S5History /></Win>
    <Win from={LINE_START(6) - 0.25} to={LINE_START(7) + 0.2}><S6Morph /></Win>
    <Win from={LINE_START(7) - 0.3} to={TOTAL / FPS + 1}><FadeIn at={LINE_START(7) - 0.3}><S7to8Compare /></FadeIn></Win>
    <Win from={LINE_START(9) - 0.2} to={TOTAL / FPS + 1}><S9End /></Win>
    <Swipe at={LINE_START(6) - 0.25} />
    <HighlightCaptions words={WORDS} top={1330} />
    <Grain />
    <Audio src={staticFile("neuron/voice.wav")} />
    <Audio src={staticFile("neuron/music.mp3")} volume={musicVolume} />
    {CUES.map((c, i) => (
      <Sequence key={i} from={sf(c.at)} durationInFrames={Math.max(3, sf(c.len || 3))} layout="none">
        <Audio src={staticFile(`neuron/sfx/${c.file}.wav`)} volume={vol(c)} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
