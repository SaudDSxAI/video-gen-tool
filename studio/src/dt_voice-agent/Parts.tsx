import React from "react";
import { useCurrentFrame } from "remotion";
import { C, FPS, clamp, lerp, eo, eb, prog } from "./common";
import { FONT } from "./fonts";

export const useT = () => useCurrentFrame() / FPS;
export const SH = (n = 8) => `${n}px ${n}px 0 ${C.forest}`;

export const Ico: React.FC<{ name: string; size?: number; color?: string; sw?: number }> = ({ name, size = 48, color = "currentColor", sw = 2 }) => {
  const P: Record<string, React.ReactNode> = {
    mic: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /></>,
    phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />,
    cal: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" /></>,
    chat: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />,
    speaker: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></>,
    check: <polyline points="20 6 9 17 4 12" />,
    file: <><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></>,
    db: <><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></>,
    box: <><path d="M21 8l-9-5-9 5v8l9 5 9-5z" /><path d="M3 8l9 5 9-5" /><path d="M12 13v8" /></>,
    spark: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
    plug: <><path d="M12 22v-5" /><path d="M9 8V2" /><path d="M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>{P[name]}</svg>;
};

/** sound bars, animated */
export const Bars: React.FC<{ t: number; n?: number; h?: number; w?: number; color?: string; on?: number }> = ({ t, n = 7, h = 60, w = 9, color = C.orange, on = 1 }) => (
  <div style={{ display: "flex", gap: w * 0.7, alignItems: "center", height: h }}>
    {Array.from({ length: n }, (_, i) => {
      const a = 0.25 + 0.75 * Math.abs(Math.sin(t * 9 + i * 1.3)) * Math.abs(Math.cos(t * 3.1 + i));
      return <div key={i} style={{ width: w, height: h * (0.18 + 0.82 * a * on), borderRadius: w, background: color }} />;
    })}
  </div>
);

export const Pill: React.FC<{ children: React.ReactNode; bg?: string; fg?: string; size?: number; style?: React.CSSProperties }> = ({ children, bg = C.mint, fg = C.forest, size = 26, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, background: bg, color: fg, border: `3px solid ${C.forest}`, borderRadius: 40, padding: "8px 20px", fontWeight: 700, fontSize: size, fontFamily: FONT, whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** pop-in wrapper: appears at `a`, fades out between `o0`..`o1` (optional) */
export const Pop: React.FC<{ t: number; a: number; o0?: number; o1?: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({ t, a, o0, o1, children, style, from = 0.85 }) => {
  const p = eb(prog(t, a, a + 0.38));
  const out = o0 !== undefined && o1 !== undefined ? 1 - prog(t, o0, o1) : 1;
  const o = clamp(prog(t, a, a + 0.18)) * out;
  if (o <= 0.001) return null;
  return <div style={{ position: "absolute", opacity: o, transform: `scale(${lerp(from, 1, p)})`, transformOrigin: "50% 50%", ...style }}>{children}</div>;
};

/** vertical arrow, draws down (dir=1) between y1..y2 at x */
export const Arrow: React.FC<{ t: number; a: number; x: number; y1: number; y2: number; color?: string; up?: boolean }> = ({ t, a, x, y1, y2, color = C.forest, up }) => {
  const p = eo(prog(t, a, a + 0.35));
  if (p <= 0) return null;
  const len = Math.abs(y2 - y1) * p;
  const top = Math.min(y1, y2);
  const head = p > 0.6;
  return (
    <div style={{ position: "absolute", left: x - 4, top, width: 8, height: Math.abs(y2 - y1) }}>
      <div style={{ position: "absolute", left: 0, [up ? "bottom" : "top"]: 0, width: 8, height: len, background: color, borderRadius: 4 }} />
      {head && <div style={{ position: "absolute", left: -10, [up ? "top" : "bottom"]: -2, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", [up ? "borderBottom" : "borderTop"]: `20px solid ${color}` }} />}
    </div>
  );
};
