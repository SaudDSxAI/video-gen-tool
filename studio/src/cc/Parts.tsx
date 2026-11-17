import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BODY, HAND, HEAD, MARK } from "./fonts";

export const FPS = 30;
export const PAPER = "#F3EEE3", INK = "#1B1A17", CLAY = "#D97757", CLAY_SOFT = "#EBC3AF", GREY = "#6B665C", WHITE = "#FFFFFF", GREEN = "#2F9E6B", RED = "#D64545", YELLOW = "#F5C84C", SOFT = "#E7E0D0";
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (x: number) => 1 - Math.pow(1 - x, 3);
export const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const back = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const useT = () => useCurrentFrame() / FPS;
export { HEAD, BODY, HAND, MARK };

export const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: PAPER }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(27,26,23,0.07) 2px, transparent 2.3px)", backgroundSize: "54px 54px", backgroundPosition: "13px 21px" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 50%, rgba(243,238,227,0) 55%, rgba(150,120,80,0.18) 100%)" }} />
  </AbsoluteFill>
);

export const Scene: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  const FD = 0.22;
  if (t < a - 0.02 || t > b + FD) return null;
  const o = Math.min(prog(t, a - 0.02, a + FD), 1 - prog(t, b, b + FD));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
export const Cam: React.FC<{ t: number; a: number; b: number; z1?: number; fx?: number; fy?: number; children: React.ReactNode }> = ({ t, a, b, z1 = 1.06, fx = 540, fy = 960, children }) => {
  const u = eio(prog(t, a, b));
  return <AbsoluteFill style={{ transformOrigin: `${fx}px ${fy}px`, transform: `scale(${lerp(1, z1, u)})` }}>{children}</AbsoluteFill>;
};
export const S: React.FC<{ t: number; r: readonly [number, number]; z1?: number; fy?: number; children: React.ReactNode }> = ({ t, r, z1, fy, children }) => (
  <Scene t={t} a={r[0]} b={r[1]}><Cam t={t} a={r[0]} b={r[1]} z1={z1} fy={fy}>{children}</Cam></Scene>
);

/** pop-in box at absolute position (centre x,y); disappears at `to` */
export const Pop: React.FC<{ t: number; at: number; x: number; y: number; to?: number; s?: number; rot?: number; z?: number; children: React.ReactNode }> = ({ t, at, x, y, to, s = 1, rot = 0, z = 1, children }) => {
  if (t < at) return null;
  const out = to === undefined ? 1 : 1 - prog(t, to - 0.2, to);
  if (out <= 0) return null;
  const p = back(prog(t, at, at + 0.34));
  return (
    <div style={{ position: "absolute", left: x, top: y, zIndex: z, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s * (0.8 + 0.2 * p)})`, opacity: clamp(prog(t, at, at + 0.12)) * out }}>{children}</div>
  );
};

export const Card: React.FC<{ w: number; h?: number; pad?: number; fill?: string; shadow?: string; border?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ w, h, pad = 28, fill = WHITE, shadow = CLAY, border = INK, children, style }) => (
  <div style={{ width: w, height: h, boxSizing: "border-box", padding: pad, background: fill, border: `4px solid ${border}`, borderRadius: 30, boxShadow: `10px 10px 0 ${shadow}`, ...style }}>{children}</div>
);

export const Chip: React.FC<{ text: string; fill?: string; color?: string; size?: number; border?: boolean }> = ({ text, fill = CLAY_SOFT, color = INK, size = 44, border = true }) => (
  <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: size, color, background: fill, padding: `${size * 0.26}px ${size * 0.6}px`, borderRadius: 999, whiteSpace: "nowrap", border: border ? `4px solid ${INK}` : "none" }}>{text}</div>
);

export const Num: React.FC<{ n: string | number; size?: number; fill?: string }> = ({ n, size = 100, fill = CLAY }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", background: fill, border: `4px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: size * 0.55, color: WHITE, boxShadow: `5px 5px 0 ${INK}` }}>{n}</div>
);

export const Logo: React.FC<{ file: string; w: number }> = ({ file, w }) => <Img src={staticFile(`claudecode/logos/${file}.png`)} style={{ width: w, display: "block" }} />;

export type HItem = { text: string; from: number; to?: number; size?: number; hl?: number[]; top?: number };
/** headline words pop in one by one; chosen words get a clay marker */
export const HeadSeq: React.FC<{ t: number; items: HItem[] }> = ({ t, items }) => (
  <>
    {items.map((it, i) => {
      if (t < it.from - 0.02) return null;
      const out = it.to === undefined ? 1 : 1 - prog(t, it.to - 0.12, it.to);
      if (out <= 0) return null;
      const size = it.size ?? 84;
      return (
        <div key={i} style={{ position: "absolute", left: 50, right: 50, top: it.top ?? 120, textAlign: "center", fontFamily: HEAD, fontWeight: 800, fontSize: size, lineHeight: 1.12, color: INK, letterSpacing: -1.5, opacity: out }}>
          {it.text.split(" ").map((x, j) => {
            const at = it.from + j * 0.09;
            const p = back(prog(t, at, at + 0.28));
            return (
              <span key={j} style={{ position: "relative", display: "inline-block", marginRight: size * 0.26, opacity: clamp(prog(t, at, at + 0.1)), transform: `translateY(${(1 - p) * 34}px) scale(${0.92 + 0.08 * p})` }}>
                {it.hl?.includes(j) && <span style={{ position: "absolute", left: -8, right: -8, bottom: size * 0.04, height: size * 0.4, background: CLAY_SOFT, zIndex: -1, borderRadius: 8, transform: `scaleX(${prog(t, at + 0.1, at + 0.5)})`, transformOrigin: "left center" }} />}
                {x}
              </span>
            );
          })}
        </div>
      );
    })}
  </>
);
