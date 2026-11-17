import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BRUSH, HAND, MONO, loadFonts } from "./fonts";
import { C, FPS, WORDS, clamp, eb, eo, prog, LS } from "./common";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export const img = (n: string) => staticFile(`dt_agent1/img/${n}.png`);
const WOB = { filter: "url(#wob)" } as const;

/** shared wobbly-line filter; the seed changes a few times a second so lines "boil" like a marker */
export const WobbleDefs: React.FC<{ t: number }> = ({ t }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="wob" x="-4%" y="-4%" width="108%" height="108%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={Math.floor(t * 4) % 6} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={8} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

export const Background: React.FC = () => (
  <AbsoluteFill style={{
    background: C.navy,
    backgroundImage: "linear-gradient(rgba(240,239,237,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(240,239,237,0.045) 1px, transparent 1px)",
    backgroundSize: "60px 60px",
  }} />
);

/** pixel squares top right + small logo bottom right */
export const Deco: React.FC<{ t: number; end: number }> = ({ t, end }) => {
  const o = prog(t, 1.0, 1.6) * (1 - prog(t, end - 6.3, end - 5.9));
  return (
    <>
      <div style={{ position: "absolute", right: 70, top: 56, opacity: o, ...WOB }}>
        <div style={{ position: "absolute", right: 38, top: 0, width: 26, height: 26, background: C.mint, borderRadius: 4 }} />
        <div style={{ position: "absolute", right: 0, top: 30, width: 26, height: 26, background: C.grey, borderRadius: 4 }} />
      </div>
      <Img src={staticFile("dt_agent1/logo.png")} style={{ position: "absolute", right: 64, bottom: 40, width: 96, mixBlendMode: "lighten", opacity: o }} />
    </>
  );
};

/** scene window: fades in at `from`, fades out after `to` */
export const Sc: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  if (t < from - 0.02 || t > to + 0.4) return null;
  const o = Math.min(prog(t, from, from + 0.3), 1 - prog(t, to, to + 0.3));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** pops in at `at` with a small overshoot; optional fade out at `out` */
export const Pop: React.FC<{ t: number; at: number; x: number; y: number; w?: number; h?: number; rot?: number; out?: number; dy?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ t, at, x, y, w, h, rot = 0, out, dy = 22, children, style }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.45));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `translateY(${(1 - p) * dy}px) scale(${0.88 + 0.12 * p}) rotate(${rot}deg)`, ...style }}>{children}</div>
  );
};

/** hand-drawn rounded box (outline only) */
export const Sketch: React.FC<{ w: number; h: number; color?: string; dash?: boolean; fill?: string; sw?: number; r?: number }> = ({ w, h, color = C.ink, dash, fill, sw = 5, r = 30 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, boxSizing: "border-box", border: `${sw}px ${dash ? "dashed" : "solid"} ${color}`, borderRadius: `${r}px ${r + 8}px ${r - 2}px ${r + 10}px / ${r + 6}px ${r - 4}px ${r + 8}px ${r}px`, background: fill ?? "transparent", ...WOB }} />
);

/** a text style helper */
export const T: React.FC<{ size: number; color?: string; font?: "brush" | "hand" | "mono"; children: React.ReactNode; style?: React.CSSProperties }> = ({ size, color = C.ink, font = "brush", children, style }) => (
  <div style={{ fontFamily: font === "brush" ? BRUSH : font === "hand" ? HAND : MONO, fontWeight: font === "brush" ? 400 : font === "hand" ? 700 : 500, fontSize: size, color, lineHeight: 1.05, ...style }}>{children}</div>
);

/** line with an arrow head, drawn on between `at` and `at+dur` */
export const Arrow: React.FC<{ t: number; at: number; x1: number; y1: number; x2: number; y2: number; color?: string; dur?: number; sw?: number; head?: boolean }> = ({ t, at, x1, y1, x2, y2, color = C.mint, dur = 0.5, sw = 6, head = true }) => {
  const p = eo(prog(t, at, at + dur));
  if (p <= 0) return null;
  const a = Math.atan2(y2 - y1, x2 - x1), L = 34;
  const hx = (d: number) => `M${x2} ${y2} L${x2 - L * Math.cos(a + d)} ${y2 - L * Math.sin(a + d)}`;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, ...WOB }}>
      <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
        <path d={`M${x1} ${y1} L${x2} ${y2}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
        {head && p > 0.85 && <><path d={hx(0.45)} /><path d={hx(-0.45)} /></>}
      </g>
    </svg>
  );
};

/** underline that draws on */
export const Under: React.FC<{ t: number; at: number; x: number; y: number; w: number; color?: string }> = ({ t, at, x, y, w, color = C.mint }) => {
  const p = eo(prog(t, at, at + 0.5));
  return (
    <svg width={w + 20} height={30} style={{ position: "absolute", left: x, top: y, ...WOB }}>
      <path d={`M6 18 Q${w / 2} 4 ${w} 14`} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
    </svg>
  );
};

/** section title, top left */
export const Title: React.FC<{ t: number; at: number; text: string; color?: string; w?: number }> = ({ t, at, text, color = C.ink, w = 700 }) => {
  const p = eb(prog(t, at, at + 0.5));
  return (
    <>
      <div style={{ position: "absolute", left: 100, top: 50, opacity: clamp(p * 2), transform: `translateX(${(1 - p) * -40}px) rotate(-1deg)` }}>
        <T size={84} color={color}>{text}</T>
      </div>
      <Under t={t} at={at + 0.2} x={100} y={140} w={w} />
    </>
  );
};

export const Tag: React.FC<{ t: number; at: number; x: number; y: number; text?: string }> = ({ t, at, x, y, text = "EXAMPLE (ILLUSTRATION)" }) => (
  <Pop t={t} at={at} x={x} y={y} dy={8}>
    <T size={22} font="mono" color={C.dim} style={{ letterSpacing: 2, border: `2px dashed ${C.dim}`, padding: "6px 14px", borderRadius: 8 }}>{text}</T>
  </Pop>
);

/* ---------- captions ---------- */
type Chunk = { a: number; b: number; words: { word: string; start: number; end: number }[] };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  const lines = Array.from(new Set(WORDS.map((x) => x.line)));
  for (const L of lines) {
    if (["l38", "l39", "l40", "l41"].includes(L)) continue;
    const ws = WORDS.filter((x) => x.line === L);
    let cur: Chunk["words"] = [];
    const flush = () => { if (cur.length) { out.push({ a: cur[0].start, b: 0, words: cur }); cur = []; } };
    ws.forEach((x) => {
      cur.push(x);
      const stop = /[,.:;?!]$/.test(x.word);
      if (cur.length >= 5 || (stop && cur.length >= 2)) flush();
    });
    flush();
  }
  out.sort((p, q) => p.a - q.a);
  out.forEach((c, i) => {
    const last = c.words[c.words.length - 1];
    const next = out[i + 1];
    c.b = next && next.a - last.end < 0.35 ? next.a : last.end + 0.3;
  });
  return out;
})();

export const Caps: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((k) => t >= k.a - 0.04 && t < k.b);
  if (!c) return null;
  const o = Math.min(prog(t, c.a - 0.04, c.a + 0.08), 1 - prog(t, c.b - 0.08, c.b));
  return (
    <div style={{ position: "absolute", left: 260, right: 260, bottom: 74, textAlign: "center", opacity: o }}>
      {c.words.map((x, i) => {
        const next = c.words[i + 1];
        const active = t >= x.start - 0.02 && (!next || t < next.start - 0.02);
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", zIndex: 0, margin: "0 9px", fontFamily: BRUSH, fontSize: 84, lineHeight: 1.25, color: active ? C.navy : C.ink, padding: "0 12px" }}>
            {active && <span style={{ position: "absolute", left: -2, right: -2, top: 8, bottom: 2, background: C.mint, borderRadius: 10, transform: "rotate(-2deg)", zIndex: -1 }} />}
            <span style={{ position: "relative", textShadow: active ? "none" : "0 3px 0 rgba(12,22,31,0.9)" }}>{x.word}</span>
          </span>
        );
      })}
    </div>
  );
};

/** big logo at start and end */
export const LogoBig: React.FC<{ t: number; from: number; to: number; size?: number; keep?: boolean; dy?: number }> = ({ t, from, to, size = 300, keep, dy = 0 }) => {
  const o = keep ? prog(t, from, from + 0.5) : Math.min(prog(t, from, from + 0.2), 1 - prog(t, to, to + 0.5));
  if (o <= 0) return null;
  return <Img src={staticFile("dt_agent1/logo.png")} style={{ position: "absolute", left: 960 - size / 2, top: 540 - size * 0.45 + dy, width: size, mixBlendMode: "lighten", opacity: o, transform: `scale(${0.94 + 0.06 * o})` }} />;
};

export const Pic: React.FC<{ t: number; at: number; name: string; x: number; y: number; w: number; out?: number; rot?: number; push?: number; to?: number }> = ({ t, at, name, x, y, w, out, rot = 0, push = 0.04, to }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const z = 1 + push * prog(t, at, to ?? at + 8);
  return (
    <Img src={img(name)} style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - p) * 26}px) scale(${(0.9 + 0.1 * p) * z}) rotate(${rot}deg)` }} />
  );
};
export { LS };
