import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { MONT, loadFonts } from "../fonts";

loadFonts();

export const FPS = 30;
export const PAPER = "#F6F0E8";
export const INK = "#14151a";
export const ELECTRIC_BLUE = "#2962ff";
export const VIOLET = "#7c4dff";
export const WHITE = "#fffdf8";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eo = Easing.out(Easing.cubic);
export const eio = Easing.inOut(Easing.cubic);
export const prog = (t: number, a: number, b: number, ease: (x: number) => number = eio) => ease(clamp((t - a) / (b - a)));

/** Voice lines: duration (seconds) and text */
export const LINES = [
  { d: 5.8, text: "Your brain has 86 billion neurons. ChatGPT has 175 billion. So AI is smarter, right?" },
  { d: 6.0, text: "Not so fast. The real magic isn't in how many neurons you have. It's in the connections." },
  { d: 10.0, text: "Your brain's 86 billion neurons make about 100 trillion connections. Each neuron talks to thousands of others, creating an ever-changing web of thought." },
  { d: 9.0, text: "ChatGPT's 175 billion parameters are impressive, but they only connect in specific ways that engineers designed. No surprises. No creativity of its own." },
  { d: 8.5, text: "And here's the kicker: your brain rewires itself. It heals damage, learns from a single example, and runs on just 20 watts of power." },
  { d: 6.0, text: "Your brain is still the champion. Send this to a friend who loves AI, and don't forget to like!" },
];

export const GAP = 0.4;
export const STARTS: number[] = LINES.reduce<number[]>((acc, l, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + LINES[i - 1].d + GAP);
  return acc;
}, []);
export const VOICE_END = STARTS[5] + LINES[5].d;
export const TOTAL_FRAMES = Math.ceil((VOICE_END + 0.9) * FPS);
export const sf = (sec: number) => Math.round(sec * FPS);

/** Ink filters for hand-drawn wobble effect */
export const InkFilters: React.FC = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    <defs>
      {[0, 1, 2].map((s) => (
        <filter key={s} id={`wob${s}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed={s * 7 + 3} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      ))}
    </defs>
  </svg>
);

export const useBoil = () => {
  const f = useCurrentFrame();
  return `url(#wob${Math.floor(f / 4) % 3})`;
};

/** Paper grain texture */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "multiply", pointerEvents: "none" }}>
      <svg width="1080" height="1920">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(frame / 2) % 9} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/** Scene utilities */
export const PRE = 8;
export const useScene = (durFrames: number) => {
  const f = useCurrentFrame();
  const t = (f - PRE) / FPS;
  const o = Math.min(clamp(f / PRE), clamp((durFrames + 2 * PRE - f) / PRE));
  return { t, f: f - PRE, o };
};

/** Spring-like pop animation */
export const pop = (t: number, at: number) => {
  if (t < at) return 0;
  const x = (t - at) * FPS;
  return 1 - Math.exp(-x / 3.2) * Math.cos(x / 2.1);
};
