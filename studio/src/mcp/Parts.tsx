import React, { useContext } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BODY, HAND, HEAD, MARK } from "./fonts";

export const FPS = 30;
export const PAPER = "#FBF8F1";
export const INK = "#141414";
export const CYAN = "#12B5D6";
export const ORANGE = "#FF7A2F";
export const YELLOW = "#FFD84D";
export const GREY = "#8B8B86";
export const SOFT = "#EDE7DA";
export const RED = "#E5484D";
export const GREEN = "#1FA971";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (x: number) => 1 - Math.pow(1 - x, 3);
export const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const back = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const useT = () => useCurrentFrame() / FPS;
export const DrawCtx = React.createContext(1);

// ---------------------------------------------------------------- hand-drawn primitives
export type P = [number, number];
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const jit = (seed: number, i: number, amp: number): P => [(hash(seed * 13.7 + i * 2.1) - 0.5) * 2 * amp, (hash(seed * 7.3 + i * 3.9 + 9) - 0.5) * 2 * amp];

export function smooth(pts: P[], closed: boolean): string {
  const n = pts.length;
  const f = (v: number) => v.toFixed(1);
  if (n < 3) return pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join(" ");
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const m0 = mid(pts[n - 1], pts[0]);
    let d = `M${f(m0[0])} ${f(m0[1])}`;
    for (let i = 0; i < n; i++) { const c = pts[i], m = mid(pts[i], pts[(i + 1) % n]); d += ` Q${f(c[0])} ${f(c[1])} ${f(m[0])} ${f(m[1])}`; }
    return d + " Z";
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < n - 1; i++) { const m = mid(pts[i], pts[i + 1]); d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`; }
  const l = pts[n - 1];
  return d + ` L${f(l[0])} ${f(l[1])}`;
}

export function rectPts(x: number, y: number, w: number, h: number, r: number): P[] {
  r = Math.min(r, w / 2, h / 2);
  const pts: P[] = [];
  const edge = (x1: number, y1: number, x2: number, y2: number) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / 70)); for (let i = 0; i < n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]); };
  const arc = (cx: number, cy: number, a0: number) => { for (let k = 0; k < 3; k++) { const a = a0 + (Math.PI / 2) * (k / 3); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  edge(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2);
  edge(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
  edge(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2);
  edge(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
  return pts;
}
export function ellPts(cx: number, cy: number, rx: number, ry: number, n = 22): P[] {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
}
export function dens(pts: P[], step = 60): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

type SkProps = { pts: P[]; closed?: boolean; seed?: number; amp?: number; fill?: string; fillOff?: P; stroke?: string; sw?: number; draw?: number; o?: number; round?: boolean; dash?: string };
/** one hand-drawn shape: wobbly ink outline (redrawn a few times per second), colour fill slightly off-register */
export const Sk: React.FC<SkProps> = ({ pts, closed = true, seed = 1, amp = 2.2, fill, fillOff = [7, 6], stroke = INK, sw = 6, draw: drawIn = 1, o = 1, dash }) => {
  const frame = useCurrentFrame();
  const draw = drawIn * useContext(DrawCtx);
  const b = Math.floor(frame / 4) % 3;
  if (draw <= 0 || o <= 0) return null;
  const jp = pts.map((p, i) => { const j = jit(seed + b * 17, i, amp); return [p[0] + j[0], p[1] + j[1]] as P; });
  const d = smooth(jp, closed);
  const fd = fill ? smooth(pts.map((p, i) => { const j = jit(seed + 5, i, amp * 0.6); return [p[0] + j[0] + fillOff[0], p[1] + j[1] + fillOff[1]] as P; }), closed) : "";
  return (
    <g opacity={o}>
      {fill && closed && <path d={fd} fill={fill} stroke="none" opacity={prog(draw, 0.45, 1)} />}
      <path d={d} fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={dash ?? (draw < 1 ? "1 1" : undefined)} strokeDashoffset={dash ? undefined : draw < 1 ? 1 - draw : undefined} />
    </g>
  );
};
type Common = { seed?: number; amp?: number; fill?: string; stroke?: string; sw?: number; draw?: number; o?: number; fillOff?: P; dash?: string };
export const SBox: React.FC<{ x: number; y: number; w: number; h: number; r?: number } & Common> = ({ x, y, w, h, r = 18, ...c }) => <Sk pts={rectPts(x, y, w, h, r)} {...c} />;
export const SCirc: React.FC<{ cx: number; cy: number; r: number; ry?: number } & Common> = ({ cx, cy, r, ry, ...c }) => <Sk pts={ellPts(cx, cy, r, ry ?? r)} {...c} />;
export const SLine: React.FC<{ pts: P[] } & Common> = ({ pts, ...c }) => <Sk pts={dens(pts)} closed={false} {...c} />;
export const SPoly: React.FC<{ pts: P[] } & Common> = ({ pts, ...c }) => <Sk pts={dens([...pts, pts[0]], 70).slice(0, -1)} {...c} />;

export const SArrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; p?: number; color?: string; sw?: number; seed?: number }> = ({ x1, y1, x2, y2, p = 1, color = INK, sw = 7, seed = 3 }) => {
  if (p <= 0) return null;
  const a = Math.atan2(y2 - y1, x2 - x1), hs = 30;
  return (
    <g>
      <SLine pts={[[x1, y1], [x2, y2]]} stroke={color} sw={sw} draw={p} seed={seed} />
      {p > 0.9 && <SLine pts={[[x2 - Math.cos(a - 0.5) * hs, y2 - Math.sin(a - 0.5) * hs], [x2, y2], [x2 - Math.cos(a + 0.5) * hs, y2 - Math.sin(a + 0.5) * hs]]} stroke={color} sw={sw} seed={seed + 2} />}
    </g>
  );
};

// ---------------------------------------------------------------- layout helpers
export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{children}</svg>
);

/** paper background: warm paper, faint dot grid, soft edge shadow */
export const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: PAPER }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.10) 2.2px, transparent 2.4px)", backgroundSize: "54px 54px", backgroundPosition: "13px 21px" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 50%, rgba(251,248,241,0) 55%, rgba(130,110,70,0.20) 100%)" }} />
  </AbsoluteFill>
);

/** scene wrapper: fades in/out over [a,b] seconds */
export const Scene: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  const FD = 0.22;
  if (t < a - 0.02 || t > b + FD) return null;
  const o = Math.min(prog(t, a - 0.02, a + FD), 1 - prog(t, b, b + FD));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** slow camera: push-in / drift over the scene (focus point fx,fy) */
export const Cam: React.FC<{ t: number; a: number; b: number; z0?: number; z1?: number; fx?: number; fy?: number; dx?: number; dy?: number; children: React.ReactNode }> = ({ t, a, b, z0 = 1, z1 = 1.07, fx = 540, fy = 960, dx = 0, dy = 0, children }) => {
  const u = eio(prog(t, a, b));
  return <AbsoluteFill style={{ transformOrigin: `${fx}px ${fy}px`, transform: `translate(${dx * u}px, ${dy * u}px) scale(${lerp(z0, z1, u)})` }}>{children}</AbsoluteFill>;
};

// ---------------------------------------------------------------- text
export const Hand: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; at?: number; t?: number; align?: "center" | "left"; rot?: number; font?: string; weight?: number; to?: number; w?: number }> = ({ x, y, text, size = 44, color = INK, at, t = 0, align = "center", rot = 0, font = HAND, weight = 400, to, w }) => {
  const p = at === undefined ? 1 : back(prog(t, at, at + 0.3));
  const out = to === undefined ? 1 : 1 - prog(t, to - 0.15, to);
  if ((at !== undefined && t < at) || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `translate(${align === "center" ? "-50%" : "0"}, -50%) rotate(${rot}deg) scale(${p})`, opacity: clamp(p * 2) * out, fontFamily: font, fontWeight: weight, fontSize: size, color, whiteSpace: w ? "normal" : "nowrap", textAlign: align, lineHeight: 1.1 }}>{text}</div>
  );
};

/** headline: words pop in at given times, with a yellow marker swipe under chosen words */
export const Head: React.FC<{ t: number; words: { w: string; at: number; color?: string; hl?: boolean }[]; top?: number; size?: number }> = ({ t, words, top = 130, size = 84 }) => (
  <div style={{ position: "absolute", left: 50, right: 50, top, textAlign: "center", fontFamily: HEAD, fontWeight: 800, fontSize: size, lineHeight: 1.12, color: INK, letterSpacing: -1.5 }}>
    {words.map((x, i) => {
      const p = back(prog(t, x.at, x.at + 0.28));
      return (
        <span key={i} style={{ position: "relative", display: "inline-block", marginRight: size * 0.26, opacity: clamp(prog(t, x.at, x.at + 0.1)), transform: `translateY(${(1 - p) * 36}px) scale(${0.9 + 0.1 * p})`, color: x.color ?? INK }}>
          {x.hl && <span style={{ position: "absolute", left: -8, right: -8, bottom: size * 0.04, height: size * 0.36, background: YELLOW, zIndex: -1, borderRadius: 8, transform: `scaleX(${prog(t, x.at + 0.1, x.at + 0.5)}) rotate(-1.2deg)`, transformOrigin: "left center" }} />}
          {x.w}
        </span>
      );
    })}
  </div>
);
export type HItem = { text: string; from: number; to?: number; color?: string; size?: number; top?: number; hl?: number[] };
export const HeadSeq: React.FC<{ t: number; items: HItem[] }> = ({ t, items }) => (
  <>
    {items.map((it, i) => {
      if (t < it.from - 0.02) return null;
      const out = it.to === undefined ? 1 : 1 - prog(t, it.to - 0.12, it.to);
      if (out <= 0) return null;
      return (
        <div key={i} style={{ opacity: out }}>
          <Head t={t} top={it.top ?? 120} size={it.size ?? 80} words={it.text.split(" ").map((x, j) => ({ w: x, at: it.from + j * 0.08, color: it.color, hl: it.hl?.includes(j) }))} />
        </div>
      );
    })}
  </>
);

/** marker-style label pill */
export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; fill?: string; size?: number; to?: number; rot?: number }> = ({ t, at, x, y, text, color = INK, fill = YELLOW, size = 46, to, rot = -2 }) => {
  const p = back(prog(t, at, at + 0.3));
  const out = to === undefined ? 1 : 1 - prog(t, to - 0.15, to);
  if (t < at || out <= 0) return null;
  const w = text.length * size * 0.5 + 60;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${p})`, opacity: clamp(prog(t, at, at + 0.1)) * out }}>
      <svg width={w + 20} height={size + 50} style={{ position: "absolute", left: `calc(50% - ${(w + 20) / 2}px)`, top: `calc(50% - ${(size + 50) / 2}px)`, overflow: "visible" }}>
        <SBox x={10} y={25} w={w} h={size} r={22} fill={fill} sw={5} seed={Math.round(x + y)} />
      </svg>
      <div style={{ position: "relative", fontFamily: MARK, fontSize: size, color, whiteSpace: "nowrap", padding: "0 30px", lineHeight: 1 }}>{text}</div>
    </div>
  );
};
export { BODY, HAND, HEAD, MARK };
