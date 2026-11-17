import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { MONT } from "../fonts";
import { FPS, Grain, InkFilters, LINES, PRE, STARTS, TOTAL_FRAMES, clamp, sf } from "./common";
import { Scene1, Scene2, Scene3, Scene4 } from "./scenes1";
import { Scene5, Scene6, Scene7, Scene8 } from "./scenes2";

export const ROBOT_TOTAL = TOTAL_FRAMES;

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8];
const sceneStart = (i: number) => STARTS[i];
const sceneEnd = (i: number) => (i < 7 ? STARTS[i + 1] : TOTAL_FRAMES / FPS);

/* ---------- word-by-word captions (word times are spread over each spoken line) ---------- */
type W = { w: string; s: number; e: number; g: number };
const WORDS: W[] = (() => {
  const out: W[] = [];
  let g = 0;
  LINES.forEach((l, i) => {
    const words = l.text.split(/\s+/);
    const weights = words.map((w) => w.replace(/[^A-Za-z0-9']/g, "").length + 2 + (/[.,?!]$/.test(w) ? 2.5 : 0));
    const total = weights.reduce((a, b) => a + b, 0);
    const t0 = STARTS[i] + 0.06;
    const span = l.d - 0.14;
    let acc = 0;
    words.forEach((w, k) => {
      const s = t0 + (acc / total) * span;
      acc += weights[k];
      const e = t0 + (acc / total) * span;
      if (k > 0 && k % 3 === 0) g += 1;
      out.push({ w, s, e, g: g + i * 100 });
    });
    g += 1;
  });
  return out;
})();

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = WORDS.findIndex((x) => t >= x.s && t < x.e);
  const idx = active >= 0 ? active : WORDS.findIndex((x) => x.s > t) - 1;
  if (idx < 0) return null;
  const cur = WORDS[idx];
  const group = WORDS.filter((x) => x.g === cur.g);
  const gStart = group[0].s;
  const pop = clamp((t - gStart) / 0.12);
  if (t > group[group.length - 1].e + 0.35) return null;
  return (
    <div style={{ position: "absolute", left: 70, width: 940, top: 1330, textAlign: "center", opacity: pop, transform: `scale(${0.92 + 0.08 * pop})` }}>
      {group.map((x, i) => {
        const on = x === cur && t < x.e + 0.05;
        return (
          <span
            key={i}
            style={{
              display: "inline-block", margin: "0 17px", fontFamily: MONT, fontWeight: 800, fontSize: 88, lineHeight: 1.18,
              color: on ? "#ffd400" : "#ffffff", WebkitTextStroke: "11px #0b0b0b", paintOrder: "stroke fill",
              transform: on ? "scale(1.1)" : "scale(1)",
            }}
          >
            {x.w}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- sound: effects sit on the exact moment of the action ---------- */
const SFX_GAIN = 0.42; // sound effects sit well under the voice
const cue = (scene: number, at: number, file: string, vol: number, len: number) => ({ from: sf(STARTS[scene] + at), file, vol: vol * SFX_GAIN, len: sf(len) });
const CUES = [
  cue(0, 0.5, "motor_whir_1.wav", 0.28, 3.8),
  cue(0, 4.55, "pop_in.wav", 0.8, 0.3),
  cue(1, 0.9, "clock_tick_1.wav", 0.32, 6.0),
  cue(1, 0.9, "motor_whir_2.wav", 0.14, 5.0),
  cue(2, 0.7, "radar_ping_1.wav", 0.3, 3.5),
  cue(2, 1.4, "blips.wav", 0.28, 1.1),
  cue(2, 2.8, "blips.wav", 0.28, 1.1),
  cue(2, 4.2, "blips.wav", 0.28, 1.1),
  cue(2, 5.2, "pop_in.wav", 0.8, 0.3),
  cue(3, 0.3, "shimmer.wav", 0.3, 1.8),
  cue(3, 1.4, "motor_whir_2.wav", 0.28, 4.9),
  cue(3, 6.0, "mouse_click_1.wav", 0.9, 0.2),
  cue(3, 6.1, "success_chime_2.wav", 0.6, 0.8),
  cue(4, 0.0, "whoosh_fast.wav", 0.5, 0.5),
  cue(4, 1.3, "pop_in.wav", 0.8, 0.2),
  cue(4, 0.9, "robot_servo_1.wav", 0.3, 0.8),
  cue(4, 2.0, "robot_servo_2.wav", 0.3, 1.0),
  cue(4, 2.6, "pop_in.wav", 0.8, 0.2),
  cue(4, 3.4, "pop_in.wav", 0.7, 0.2),
  cue(4, 4.2, "robot_servo_1.wav", 0.3, 0.8),
  cue(4, 5.5, "robot_servo_2.wav", 0.3, 1.0),
  cue(5, 1.0, "mouse_click_1.wav", 0.8, 0.2),
  cue(5, 1.8, "pop_in.wav", 0.7, 0.2),
  cue(5, 2.1, "mouse_click_1.wav", 0.8, 0.2),
  cue(5, 2.7, "pop_in.wav", 0.7, 0.2),
  cue(5, 3.2, "tick.wav", 0.8, 0.1),
  cue(5, 3.9, "tick.wav", 0.8, 0.1),
  cue(5, 4.7, "mouse_click_1.wav", 0.9, 0.2),
  cue(5, 4.75, "success_chime_2.wav", 0.5, 0.8),
  cue(6, 0.8, "glitch_1.wav", 0.22, 2.7),
  cue(6, 2.2, "pop_in.wav", 0.7, 0.2),
  cue(6, 3.9, "pop_in.wav", 0.8, 0.2),
  cue(6, 4.25, "pop_in.wav", 0.8, 0.2),
  cue(6, 4.6, "pop_in.wav", 0.8, 0.2),
  cue(6, 5.0, "whoosh_rise.wav", 0.5, 0.9),
  cue(6, 5.7, "success_chime_2.wav", 0.6, 0.8),
  cue(6, 5.7, "shimmer.wav", 0.35, 1.8),
  cue(7, 0.1, "shimmer.wav", 0.3, 1.8),
  cue(7, 0.5, "pop_in.wav", 0.7, 0.2),
  cue(7, 2.4, "pop_in.wav", 0.9, 0.2),
  cue(7, 4.9, "pop_in.wav", 0.9, 0.2),
];

const Scene: React.FC<{ i: number }> = ({ i }) => {
  const C = SCENES[i];
  const dur = sf(sceneEnd(i) - sceneStart(i));
  return (
    <Sequence from={sf(sceneStart(i)) - PRE} durationInFrames={dur + 2 * PRE} layout="none">
      <C dur={dur} />
    </Sequence>
  );
};

export const RobotVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#F6F0E8", overflow: "hidden" }}>
      <InkFilters />
      {SCENES.map((_, i) => <Scene key={i} i={i} />)}
      <Captions />
      <Grain />
      {/* voice */}
      <Audio src={staticFile("robot/voice.mp3")} volume={1} />
      {/* music: quiet, fades in and out */}
      <Audio
        src={staticFile("robot/music.mp3")}
        startFrom={sf(8)}
        volume={(f) => interpolate(f, [0, 30, TOTAL_FRAMES - 60, TOTAL_FRAMES], [0, 0.09, 0.09, 0], { extrapolateRight: "clamp" })}
      />
      {CUES.map((c, k) => (
        <Sequence key={k} from={c.from} durationInFrames={Math.max(2, c.len)} layout="none">
          <Audio src={staticFile(`sfx/${c.file}`)} volume={c.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
