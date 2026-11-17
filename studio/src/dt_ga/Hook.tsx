import React from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import { Helix3D, HelixDefs } from "./Helix";

/* Genetic algorithm HOOK (6.8 s, voiced). Dark and cinematic, then a flash flips it to cream.
   Voice (inside voice.mp3, starts 0.3 s): "A computer found this secret word in five hundred tries, not two hundred thousand. Here's how." */
const FPS = 30, W = 1080, H = 1920;
export const GA_HOOK_TOTAL = Math.round(6.8 * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(2))(clamp(p));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };
const DARK = "#12110F", CREAM = "#F2EBDD", INK = "#1B1A17", ORG = "#FF6B35", CELLD = "#2B2925";
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const HK = { spin: 0.55, gen: [1.95, 3.85], lock: [2.35, 2.85, 3.3, 3.92], flash: 3.92, tries: 4.0, big: 4.3, strike: [5.25, 5.6], title: 6.15, end: 6.8 };
const TARGET = "LIFE";
const CW = 140, CHT = 170, GAP = 16, X0 = 540 - (4 * CW + 3 * GAP) / 2, CY = 640;

export const GaHook: React.FC<{ freeze?: number; silent?: boolean }> = ({ freeze, silent }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const flipped = t >= HK.flash;
  const bg = flipped ? CREAM : DARK, fg = flipped ? INK : CREAM;
  // camera: slow push-in, shake on impacts
  const push = 1 + 0.1 * eio(prog(t, HK.spin, HK.flash));
  const shk = (t0: number, amp: number) => { const p = prog(t, t0, t0 + 0.4); return p > 0 && p < 1 ? (1 - p) * amp : 0; };
  const sA = shk(HK.flash, 16) + shk(HK.big, 9);
  const sx = (rnd(Math.floor(t * 60) + 1) - 0.5) * 2 * sA, sy = (rnd(Math.floor(t * 60) + 7) - 0.5) * 2 * sA;
  const gen = t < HK.gen[0] ? 0 : 1 + Math.floor(499 * eio(prog(t, HK.gen[0], HK.gen[1])));
  const flash = t >= HK.flash ? 1 - prog(t, HK.flash, HK.flash + 0.28) : 0;
  const titleP = eb(prog(t, HK.title, HK.title + 0.4)), outP = eo(prog(t, HK.title - 0.15, HK.title + 0.1));
  const sceneO = 1 - outP;
  const hb = (t0: number) => { const p = prog(t, t0, t0 + 0.28); return p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0; };

  const cols: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const x = X0 + i * (CW + GAP), locked = t >= HK.lock[i];
    const on = eo(prog(t, HK.spin + i * 0.06, HK.spin + 0.35 + i * 0.06));
    const lp = prog(t, HK.lock[i], HK.lock[i] + 0.3);
    const fl = Math.floor(t * 20);
    const letter = (k: number) => ABC[Math.floor(rnd(fl * 4 + i * 31 + k * 7) * 26)];
    cols.push(
      <g key={i} opacity={on}>
        <rect x={x} y={CY} width={CW} height={CHT} rx={20} fill={locked ? ORG : (flipped ? INK : CELLD)} stroke={locked ? ORG : flipped ? INK : "#4A463F"} strokeWidth={4} />
        {!locked && (<g clipPath={`url(#cc${i})`}>
          {[-1, 0, 1].map((k) => <text key={k} x={x + CW / 2} y={CY + 118 + k * 92 + ((t * 900) % 92)} textAnchor="middle" fontSize={96} fontWeight={800} fill={CREAM} opacity={k === 0 ? 0.9 : 0.3} style={FF}>{letter(k)}</text>)}
        </g>)}
        {locked && <text x={x + CW / 2} y={CY + 122} textAnchor="middle" fontSize={104} fontWeight={800} fill={INK} transform={`translate(0,${(1 - eb(lp)) * -18})`} style={FF}>{TARGET[i]}</text>}
        {locked && lp < 1 && <rect x={x - 10 * (1 - lp)} y={CY - 10 * (1 - lp)} width={CW + 20 * (1 - lp)} height={CHT + 20 * (1 - lp)} rx={26} fill="none" stroke={ORG} strokeWidth={6} opacity={1 - lp} />}
      </g>
    );
  }

  return (
    <AbsoluteFill style={{ background: bg }}>
      {!silent && <Audio src={staticFile("dt_ga/ga_hook_sfx.wav")} volume={0.9} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <HelixDefs />
          {[0, 1, 2, 3].map((i) => <clipPath key={i} id={`cc${i}`}><rect x={X0 + i * (CW + GAP)} y={CY} width={CW} height={CHT} rx={20} /></clipPath>)}
        </defs>
        <g transform={`translate(540,960) scale(${push}) translate(${-540 + sx},${-960 + sy})`} opacity={sceneO}>
          {/* dim DNA behind */}
          <g opacity={flipped ? 0.5 : 0.22 * eo(prog(t, 0.2, 1.0))}><Helix3D cx={540} y0={150} N={50} sp={30} R={260} k={1.5} t={t} t0={-3} tilt={-6} /></g>
          {/* label */}
          {t >= 1.45 && t < HK.flash && <text x={540} y={605} textAnchor="middle" fontSize={34} fontWeight={800} fill={CREAM} letterSpacing={10} opacity={eo(prog(t, 1.45, 1.75))} style={FF}>SECRET WORD</text>}
          {/* generation counter */}
          {t >= HK.gen[0] && <g>
            <text x={540} y={345} textAnchor="middle" fontSize={32} fontWeight={800} fill={fg} letterSpacing={10} opacity={0.8} style={FF}>GENERATION</text>
            <text x={540} y={505} textAnchor="middle" fontSize={176} fontWeight={800} fill={t >= HK.gen[1] - 0.05 ? ORG : fg} style={FF}>{String(gen).padStart(2, "0")}</text>
          </g>}
          {cols}
          {/* tries pill */}
          {t >= HK.tries && <g transform={`translate(540,925) scale(${eb(prog(t, HK.tries, HK.tries + 0.3))})`}>
            <rect x={-310} y={-46} width={620} height={92} rx={46} fill={ORG} /><text y={17} textAnchor="middle" fontSize={50} fontWeight={800} fill={INK} letterSpacing={3} style={FF}>FOUND IN ~500 TRIES</text></g>}
          {/* the big number */}
          {t >= HK.big && (() => { const p = eb(prog(t, HK.big, HK.big + 0.28)), sk = eo(prog(t, HK.strike[0], HK.strike[1])); return (
            <g opacity={Math.min(1, p)} transform={`translate(540,1180) scale(${0.6 + 0.4 * p}) translate(-540,-1180)`}>
              <text x={540} y={1072} textAnchor="middle" fontSize={32} fontWeight={800} fill={INK} letterSpacing={8} opacity={0.75} style={FF}>RANDOM GUESSING</text>
              <text x={540} y={1215} textAnchor="middle" fontSize={150} fontWeight={800} fill={INK} style={FF}>200,000+</text>
              <line x1={540 - 360 * sk} y1={1170} x2={540 + 360 * sk} y2={1170} stroke={ORG} strokeWidth={16} strokeLinecap="round" opacity={sk > 0 ? 1 : 0} />
            </g>); })()}
        </g>
        {/* title slam */}
        {t >= HK.title && <g opacity={Math.min(1, titleP)} transform={`translate(0,${(1 - titleP) * 40})`}>
          <text x={540} y={800} textAnchor="middle" fontSize={150} fontWeight={800} fill={INK} style={FF}>GENETIC</text>
          <text x={540} y={950} textAnchor="middle" fontSize={136} fontWeight={800} fill={ORG} style={FF}>ALGORITHM</text>
        </g>}
        {/* heartbeat vignette pulses */}
        {t < HK.flash && <rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.12 * (hb(0.05) + hb(0.35) + hb(1.0) + hb(1.3))} />}
        {flash > 0 && <rect x={0} y={0} width={W} height={H} fill="#fff" opacity={0.95 * flash} />}
      </svg>
    </AbsoluteFill>
  );
};
