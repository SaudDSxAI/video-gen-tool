import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MONT, loadFonts } from "../fonts";

loadFonts();

export const FPS = 30;
export const PAPER = "#F6F0E8";
export const INK = "#14151a";
export const COBALT = "#1f4bd8";
export const LEMON = "#ffe14d";
export const CORAL = "#ff6f61";
export const WHITE = "#fffdf8";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eo = Easing.out(Easing.cubic);
export const eio = Easing.inOut(Easing.cubic);
/** progress of time t (seconds) between a and b */
export const prog = (t: number, a: number, b: number, ease: (x: number) => number = eio) => ease(clamp((t - a) / (b - a)));
export const lin = (x: number) => x;

/** voice lines: duration (seconds) and text, in the order of the narration file (0.4 s gap between lines) */
export const LINES = [
  { d: 6.35, text: "Your robot vacuum finishes cleaning, and drives straight back to its charging station. How does it know where that is?" },
  { d: 8.15, text: "It has no eyes like yours. It counts. Its wheels have sensors that count every turn, so it knows how far it has gone and which way it turned." },
  { d: 6.2, text: "Many models also have a laser or a camera that builds a map of your home while they clean." },
  { d: 8.65, text: "And when it's time to go home, most dock stations send out an invisible infrared signal. The vacuum follows that signal the last few steps." },
  { d: 7.75, text: "Robot arms use the same idea inside their own body. A sensor in every joint measures how far it has turned." },
  { d: 6.2, text: "Add the length of each part, and simple geometry gives the exact position of the hand." },
  { d: 7.4, text: "No sensor is perfect, though, and small errors add up. So robots combine several sensors and let them correct each other." },
  { d: 7.65, text: "That's how a robot knows where it is. Send this to a friend with a robot vacuum, or comment which robot you want explained next." },
];
export const GAP = 0.4;
export const STARTS: number[] = LINES.reduce<number[]>((acc, l, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + LINES[i - 1].d + GAP);
  return acc;
}, []);
export const VOICE_END = STARTS[7] + LINES[7].d;
export const TOTAL_FRAMES = Math.ceil((VOICE_END + 0.9) * FPS);
export const sf = (sec: number) => Math.round(sec * FPS);

/** Hand-drawn ink wobble: three filters, swapped every 4 frames so lines "boil" like real ink animation. */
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

export const Paper: React.FC<{ grid?: boolean }> = ({ grid = true }) => (
  <AbsoluteFill style={{ background: PAPER }}>
    {grid && (
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(20,21,26,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(20,21,26,0.045) 2px, transparent 2px)",
          backgroundSize: "90px 90px",
        }}
      />
    )}
  </AbsoluteFill>
);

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

/** A scene lives in a Sequence that starts 8 frames early (cross-fade). t = seconds since the scene's own start. */
export const PRE = 8;
export const useScene = (durFrames: number) => {
  const f = useCurrentFrame();
  const t = (f - PRE) / FPS;
  const o = Math.min(clamp(f / PRE), clamp((durFrames + 2 * PRE - f) / PRE));
  return { t, f: f - PRE, o };
};

export const Pill: React.FC<{ x: number; y: number; text: string; fill?: string; color?: string; size?: number; scale?: number; rotate?: number }> = ({
  x, y, text, fill = CORAL, color = WHITE, size = 44, scale = 1, rotate = 0,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${scale}) rotate(${rotate}deg)`,
      background: fill, color, border: `6px solid ${INK}`, borderRadius: 999, padding: "6px 26px 8px", fontFamily: MONT, fontWeight: 800,
      fontSize: size, lineHeight: 1.1, whiteSpace: "nowrap", opacity: scale > 0.02 ? 1 : 0,
    }}
  >
    {text}
  </div>
);

export const pop = (t: number, at: number, fps = FPS) => {
  // spring-ish pop value from a time in seconds (0 before `at`)
  if (t < at) return 0;
  const x = (t - at) * fps;
  return 1 - Math.exp(-x / 3.2) * Math.cos(x / 2.1);
};

export const Room: React.FC<React.PropsWithChildren<{ scale?: number; cx?: number; cy?: number }>> = ({ scale = 1, cx = 540, cy = 1300, children }) => (
  <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: `${cx}px ${cy}px` }}>
    <Img src={staticFile("robot/room.png")} style={{ position: "absolute", left: -100, top: 0, width: 1280, height: 1920 }} />
    <Img src={staticFile("robot/dock.png")} style={{ position: "absolute", left: 930 - 154, top: 1005 - 154, width: 308, height: 308 }} />
    {children}
  </AbsoluteFill>
);

export const Vac: React.FC<{ x: number; y: number; size: number; tilt?: number }> = ({ x, y, size, tilt = 0 }) => (
  <>
    <div style={{ position: "absolute", left: x - size * 0.4, top: y + size * 0.2, width: size * 0.8, height: size * 0.12, borderRadius: "50%", background: "rgba(20,21,26,0.2)" }} />
    <Img src={staticFile("robot/vacuum.png")} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `rotate(${tilt}deg)` }} />
  </>
);

export const useSpring = (at: number, t: number) => {
  const { fps } = useVideoConfig();
  return spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 12, stiffness: 150, mass: 0.7 } });
};
export { interpolate };
