import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { MONT } from "../fonts";
import { FPS, Grain, InkFilters, LINES, PRE, STARTS, TOTAL_FRAMES, clamp, sf } from "./common";
import { Scene1, Scene2, Scene3, Scene4, Scene5, Scene6 } from "./scenes";

export const BRAIN_TOTAL = TOTAL_FRAMES;

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];
const sceneStart = (i: number) => STARTS[i];
const sceneEnd = (i: number) => (i < 5 ? STARTS[i + 1] : (STARTS[5] + LINES[5].d));

/* ---------- Captions (word-by-word with timing spread over each line) ---------- */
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
              display: "inline-block",
              margin: "0 17px",
              fontFamily: MONT,
              fontWeight: 800,
              fontSize: 88,
              lineHeight: 1.18,
              color: on ? "#ffd400" : "#ffffff",
              WebkitTextStroke: "11px #0b0b0b",
              paintOrder: "stroke fill",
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

/* ---------- Sound effects with gain_db from library ---------- */
const cue = (scene: number, at: number, file: string, gainDb: number, len: number) => {
  // Convert gain_db to volume (gain_db is negative, e.g. -11.0)
  const vol = Math.pow(10, gainDb / 20);
  return { from: sf(STARTS[scene] + at), file, vol, len: sf(len) };
};

const CUES = [
  // Scene 1: Hook - number reveals
  cue(0, 1.0, "tick.wav", -11, 0.15),      // "86 billion" pop
  cue(0, 2.3, "tick.wav", -11, 0.15),      // "175 billion" pop

  // Scene 2: Twist - zoom with whoosh
  cue(1, 0.2, "whoosh_soft.wav", -14, 0.8),
  cue(1, 1.8, "ecg_beep_1.wav", -15, 0.3), // transition beep

  // Scene 3: Brain facts - counter reveal
  cue(2, 2.6, "tick.wav", -11, 0.15),      // counter starts
  cue(2, 3.2, "tick.wav", -11, 0.15),
  cue(2, 4.0, "tick.wav", -11, 0.15),
  cue(2, 5.0, "tick.wav", -11, 0.15),      // counter final

  // Scene 4: AI facts - transition
  cue(3, 0.4, "ecg_beep_2.wav", -15, 0.3),

  // Scene 5: The reveal - rewiring brain
  cue(4, 0.3, "shimmer.wav", -14, 1.8),    // brain glows
  cue(4, 4.3, "pop_in.wav", -11, 0.3),     // lightbulb pop

  // Scene 6: Champion
  cue(5, 0.4, "shimmer.wav", -14, 1.8),    // champion glow
  cue(5, 1.3, "pop_in.wav", -11, 0.3),     // final pop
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

export const BrainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F6F0E8", overflow: "hidden" }}>
      <InkFilters />
      {SCENES.map((_, i) => (
        <Scene key={i} i={i} />
      ))}
      <Captions />
      <Grain />

      {/* Voice (6 wav files with 0.4s gaps) */}
      {LINES.map((_, i) => (
        <Sequence key={i} from={sf(STARTS[i])} layout="none">
          <Audio src={staticFile(`brain-vs-ai/line${i + 1}.wav`)} volume={1} />
        </Sequence>
      ))}

      {/* Background music - quiet fade in/out */}
      {/* TODO: Add music track */}

      {/* Sound effects */}
      {CUES.map((c, k) => (
        <Sequence key={k} from={c.from} durationInFrames={Math.max(2, c.len)} layout="none">
          <Audio src={staticFile(`sfx/${c.file}`)} volume={c.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
