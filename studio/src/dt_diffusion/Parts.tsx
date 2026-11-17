import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { BG, CARD, CORAL, DIM, ENT, FPS, H, INDIGO, INK, SOFT, W, WORDS, appear, clamp, eb, eo, lerp, prog } from "./common";
import { FONT, loadFonts } from "./fonts";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export const useF = () => useCurrentFrame();
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: W, height: H };
const CAT = () => staticFile("dt_diffusion/img/cat_cartoon.png");

export const Bg: React.FC = () => (
  <svg width={W} height={H} style={FILL}>
    <defs>
      <pattern id="dots" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="2.4" fill={SOFT} /></pattern>
      <radialGradient id="vig" cx="50%" cy="48%" r="78%"><stop offset="62%" stopColor="#8a6a40" stopOpacity="0" /><stop offset="100%" stopColor="#8a6a40" stopOpacity="0.13" /></radialGradient>
    </defs>
    <rect width={W} height={H} fill={BG} />
    <rect width={W} height={H} fill="url(#dots)" />
    <rect width={W} height={H} fill="url(#vig)" />
  </svg>
);
export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: from <= 0.01 ? 1 - prog(t, to, to + f) : o }}>{children}</AbsoluteFill>;
};
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={W} height={H} style={FILL}>{children}</svg>;

/* ---------------- text ---------------- */
type Anchor = "start" | "middle" | "end";
/** "plain *coral* plain" -> tspans */
export const mk = (s: string, hi = CORAL): React.ReactNode =>
  s.split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={hi}>{p}</tspan> : <tspan key={i}>{p}</tspan>));
export const RT: React.FC<{ t: number; at: number; x: number; y: number; s: number; c?: string; wt?: number; anchor?: Anchor; ls?: number; out?: number; rise?: number; children: React.ReactNode }> = ({ t, at, x, y, s, c = INK, wt = 800, anchor = "middle", ls = 0, out, rise = 26, children }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = appear(t, at);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={p * o} transform={`translate(0 ${(1 - p) * rise})`}>
      <text x={x} y={y} fontFamily={FONT} fontWeight={wt} fontSize={s} fill={c} textAnchor={anchor} letterSpacing={ls}>{children}</text>
    </g>
  );
};
export type SL = { text: string; at: number };
/** centered statement lines, each appears at its own time; all leave at `out` */
export const Say: React.FC<{ t: number; lines: SL[]; y?: number; s?: number; lh?: number; out?: number; c?: string; x?: number }> = ({ t, lines, y = 300, s = 70, lh = 88, out, c = INK, x = W / 2 }) => (
  <g>{lines.map((l, i) => <RT key={i} t={t} at={l.at} x={x} y={y + i * lh} s={s} c={c} out={out !== undefined ? out - 0.2 : undefined}>{mk(l.text)}</RT>)}</g>
);
export const Tag: React.FC<{ t: number; at: number; text: string; y?: number; out?: number; c?: string; x?: number }> = ({ t, at, text, y = 215, out, c = CORAL, x = W / 2 }) => (
  <RT t={t} at={at} x={x} y={y} s={36} c={c} wt={600} ls={7} out={out} rise={12}>{text}</RT>
);
export const Pill: React.FC<{ t: number; at: number; cx: number; cy: number; text: string; c?: string; s?: number; tc?: string; out?: number; wd?: number }> = ({ t, at, cx, cy, text, c = CORAL, s = 40, tc = "#fff", out, wd: fixedW }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const wd = fixedW ?? text.length * s * 0.68 + 60;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.7 + 0.3 * p})`}>
      <rect x={-wd / 2} y={-s * 0.95} width={wd} height={s * 1.9} rx={s * 0.95} fill={c} />
      <text x={0} y={s * 0.36} fontFamily={FONT} fontWeight={800} fontSize={s} fill={tc} textAnchor="middle" letterSpacing={2}>{text}</text>
    </g>
  );
};

/* ---------------- pictures with noise ---------------- */
const cleanId = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "");
export type PicProps = {
  t: number; at: number; cx: number; cy: number; cw: number; level: number; out?: number; seed?: number;
  hue?: number; flip?: boolean; zoom?: number; ox?: number; oy?: number; scale?: number; rot?: number; ring?: string; sx?: number; sy?: number;
};
export const cardH = (cw: number) => cw * 1.5 + 2 * padOf(cw);
export const padOf = (cw: number) => Math.round(clamp(cw * 0.04, 5, 14));
export const NoisyPic: React.FC<PicProps> = ({ t, at, cx, cy, cw, level, out, seed = 1, hue = 0, flip = false, zoom = 1, ox = 50, oy = 50, scale = 1, rot = 0, ring, sx = 0, sy = 0 }) => {
  const frame = useCurrentFrame();
  if (t < at || (out !== undefined && t > out + 0.35)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.3) : 1;
  const pad = padOf(cw), ih = cw * 1.5;
  const L = clamp(level);
  const sceneOp = clamp(1 - L * 1.12);
  const blur = Math.max(0, L * 30 - 3) * (cw / 400);
  const noiseOp = L < 0.004 ? 0 : clamp(Math.pow(L, 1.1));
  const fid = cleanId(`n${seed}_${Math.round(cx)}_${Math.round(cy)}_${cw}`);
  const bf = cw < 200 ? 1.1 : 0.85;
  return (
    <div style={{ position: "absolute", left: cx - cw / 2 - pad + sx, top: cy - ih / 2 - pad + sy + (1 - o) * 50, width: cw + 2 * pad, height: ih + 2 * pad, opacity: clamp(p) * o, transform: `rotate(${rot}deg) scale(${(0.84 + 0.16 * p) * scale})`, background: CARD, borderRadius: Math.round(cw * 0.07) + 8, boxShadow: `0 16px 36px rgba(29,35,64,0.20), 0 0 0 ${ring ? 5 : 2}px ${ring ?? "rgba(29,35,64,0.12)"}`, padding: pad, boxSizing: "border-box" }}>
      <div style={{ position: "relative", width: cw, height: ih, overflow: "hidden", borderRadius: Math.round(cw * 0.055) + 4, background: "#8E90A4" }}>
        <Img src={CAT()} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, opacity: sceneOp, filter: `blur(${blur.toFixed(1)}px) saturate(${(1 - L * 0.5).toFixed(2)}) hue-rotate(${hue}deg)`, transform: `scale(${zoom * (flip ? 1 : 1)}) ${flip ? "scaleX(-1)" : ""}`, transformOrigin: `${ox}% ${oy}%` }} />
        {noiseOp > 0 ? (
          <svg width={cw} height={ih} style={{ position: "absolute", left: 0, top: 0, opacity: noiseOp }}>
            <filter id={fid} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency={bf} numOctaves={2} seed={Math.floor(frame / 2) + seed * 7} />
              <feColorMatrix type="matrix" values="2.3 0 0 0 -0.62  2.3 0 0 0 -0.62  2.3 0 0 0 -0.62  0 0 0 0 1" />
            </filter>
            <rect width={cw} height={ih} filter={`url(#${fid})`} />
          </svg>
        ) : null}
      </div>
    </div>
  );
};

/** compressed "latent" version: 16x24 chunky cells (canvas), same noise idea but chunky */
export const LatentCard: React.FC<{ t: number; at: number; cx: number; cy: number; cw: number; level: number; out?: number; ring?: string }> = ({ t, at, cx, cy, cw, level, out, ring }) => {
  const frame = useCurrentFrame();
  const cvs = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<Uint8ClampedArray | null>(null);
  const COLS = 16, ROWS = 24;
  useLayoutEffect(() => {
    const h = delayRender("latent img");
    const im = new window.Image();
    im.onload = () => {
      const a = document.createElement("canvas"); a.width = 128; a.height = 192;
      const ax = a.getContext("2d")!; ax.imageSmoothingQuality = "high"; ax.drawImage(im, 0, 0, 128, 192);
      const b = document.createElement("canvas"); b.width = COLS; b.height = ROWS;
      const bx = b.getContext("2d")!; bx.imageSmoothingQuality = "high"; bx.drawImage(a, 0, 0, COLS, ROWS);
      setData(bx.getImageData(0, 0, COLS, ROWS).data); continueRender(h);
    };
    im.onerror = () => continueRender(h);
    im.src = CAT();
  }, []);
  useLayoutEffect(() => {
    const c = cvs.current; if (!c || !data) return;
    const cx2 = c.getContext("2d")!; const img = cx2.createImageData(COLS, ROWS);
    const fs = Math.floor(frame / 2);
    for (let i = 0; i < COLS * ROWS; i++) {
      for (let k = 0; k < 3; k++) {
        const r = Math.abs(Math.sin((i + 1) * 12.9898 + k * 4.1 + fs * 78.233) * 43758.5453) % 1;
        img.data[i * 4 + k] = lerp(data[i * 4 + k], r * 255, clamp(level));
      }
      img.data[i * 4 + 3] = 255;
    }
    cx2.putImageData(img, 0, 0);
  }, [data, level, frame]);
  if (t < at || (out !== undefined && t > out + 0.35)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.3) : 1;
  const pad = padOf(cw), ih = cw * 1.5;
  return (
    <div style={{ position: "absolute", left: cx - cw / 2 - pad, top: cy - ih / 2 - pad + (1 - o) * 50, width: cw + 2 * pad, height: ih + 2 * pad, opacity: clamp(p) * o, transform: `scale(${0.84 + 0.16 * p})`, background: INK, borderRadius: Math.round(cw * 0.07) + 8, boxShadow: `0 16px 36px rgba(29,35,64,0.25), 0 0 0 ${ring ? 5 : 0}px ${ring ?? "transparent"}`, padding: pad, boxSizing: "border-box" }}>
      <div style={{ position: "relative", width: cw, height: ih, overflow: "hidden", borderRadius: Math.round(cw * 0.055) + 4 }}>
        <canvas ref={cvs} width={COLS} height={ROWS} style={{ width: "100%", height: "100%", imageRendering: "pixelated", display: "block", filter: "hue-rotate(150deg) saturate(1.25) contrast(1.1)" }} />
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(29,35,64,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(29,35,64,0.35) 1px, transparent 1px)", backgroundSize: `${cw / COLS}px ${ih / ROWS}px` }} />
      </div>
    </div>
  );
};

/* ---------------- prompt box with typing ---------------- */
export type TW = { s: number; e: number };
/** start/end times of the n words after the `after` word (nth occurrence) in a line */
export function phraseTimes(line: string, after: string, nth: number, n: number): TW[] {
  const ws = WORDS.filter((x) => x.line === line);
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
  let seen = -1, idx = -1;
  ws.forEach((x, i) => { if (norm(x.word) === norm(after)) { seen++; if (seen === nth) idx = i; } });
  if (idx < 0) throw new Error(`phrase anchor not found: ${line} ${after}`);
  return ws.slice(idx + 1, idx + 1 + n).map((x) => ({ s: Math.max(0, x.start - 0.15), e: x.end }));
}
export const PROMPT_WORDS = ["a", "cat", "in", "a", "space", "suit,", "standing", "on", "the", "moon"];
export const typedChars = (t: number, tw: TW[], words = PROMPT_WORDS): number => {
  let n = 0;
  words.forEach((wd, i) => {
    const d = Math.max(0.16, Math.min(0.3, (tw[i].e - tw[i].s) * 0.9));
    n += (wd.length + (i < words.length - 1 ? 1 : 0)) * clamp((t - tw[i].s) / d);
  });
  return Math.floor(n);
};
export const PromptBox: React.FC<{ t: number; at: number; x?: number; y: number; w?: number; h?: number; chars: number; out?: number; typing?: boolean; fs?: number }> = ({ t, at, x = W / 2, y, w = 920, h = 190, chars, out, typing = true, fs = 50 }) => {
  if (t < at || (out !== undefined && t > out + 0.3)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.25) : 1;
  const full = PROMPT_WORDS.join(" ");
  const txt = full.slice(0, chars);
  const blink = typing && chars < full.length ? 1 : (Math.floor(t * 2.2) % 2 === 0 ? 1 : 0) * (typing ? 1 : 0);
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translateY(${(1 - o) * -30}px) scale(${0.9 + 0.1 * p})`, background: CARD, borderRadius: 36, boxShadow: "0 14px 34px rgba(29,35,64,0.16), 0 0 0 3px rgba(29,35,64,0.85)", boxSizing: "border-box", padding: "20px 34px", display: "flex", alignItems: "center", fontFamily: FONT, fontWeight: 600, fontSize: fs, color: INK, lineHeight: 1.22 }}>
      <div style={{ width: 14, alignSelf: "stretch", marginRight: 22, borderRadius: 7, background: CORAL, flex: "none" }} />
      <div style={{ flex: 1 }}>{txt}<span style={{ display: "inline-block", width: 5, height: fs * 0.95, marginLeft: 4, verticalAlign: "-8px", background: CORAL, opacity: blink }} /></div>
    </div>
  );
};

/* ---------------- shapes ---------------- */
export const Arrow: React.FC<{ t: number; at: number; x1: number; y1: number; x2: number; y2: number; c?: string; sw?: number; out?: number; dash?: boolean }> = ({ t, at, x1, y1, x2, y2, c = CORAL, sw = 12, out, dash }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = Math.atan2(y2 - y1, x2 - x1), hs = sw * 2.6;
  const ex = lerp(x1, x2, p), ey = lerp(y1, y2, p);
  const bx = ex - Math.cos(a) * hs * 0.6, by = ey - Math.sin(a) * hs * 0.6;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeDasharray={dash ? `${sw * 1.6} ${sw * 1.6}` : undefined} strokeDashoffset={dash ? -t * 40 : 0} />
      <polygon fill={c} opacity={p > 0.05 ? 1 : 0} points={`${ex},${ey} ${ex - Math.cos(a - 0.5) * hs},${ey - Math.sin(a - 0.5) * hs} ${ex - Math.cos(a + 0.5) * hs},${ey - Math.sin(a + 0.5) * hs}`} />
      {len < 0 ? null : null}
    </g>
  );
};
export const Bar: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; v: number; c?: string; label?: string; out?: number }> = ({ t, at, x, y, w, h, v, c = CORAL, label, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = appear(t, at);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={p * o}>
      {label ? <text x={x} y={y - 18} fontFamily={FONT} fontWeight={600} fontSize={34} letterSpacing={6} fill={DIM}>{label}</text> : null}
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={SOFT} stroke="rgba(29,35,64,0.18)" strokeWidth={2} />
      <rect x={x} y={y} width={Math.max(h, w * clamp(v))} height={h} rx={h / 2} fill={c} />
    </g>
  );
};
export const Flask: React.FC<{ t: number; at: number; cx: number; cy: number; s: number; out?: number }> = ({ t, at, cx, cy, s, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const k = s / 200;
  const fill = eo(prog(t, at + 0.2, at + 1.4));
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${k * (0.7 + 0.3 * p)})`}>
      <clipPath id="flaskClip"><path d="M-30 -100 L30 -100 L30 -40 L90 70 Q100 100 70 100 L-70 100 Q-100 100 -90 70 L-30 -40 Z" /></clipPath>
      <g clipPath="url(#flaskClip)">
        <rect x={-100} y={110 - 130 * fill} width={200} height={140} fill={CORAL} />
        <rect x={-100} y={110 - 130 * fill - 6} width={200} height={10} fill="#ff8a7a" opacity={0.6} />
        {[0, 1, 2].map((i) => {
          const bt = ((t * 0.7 + i * 0.37) % 1);
          return <circle key={i} cx={-30 + i * 28} cy={90 - bt * 120 * fill} r={7 + i * 2} fill="#fff" opacity={0.6 * (1 - bt) * fill} />;
        })}
      </g>
      <path d="M-30 -100 L30 -100 L30 -40 L90 70 Q100 100 70 100 L-70 100 Q-100 100 -90 70 L-30 -40 Z" fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      <line x1={-44} y1={-100} x2={44} y2={-100} stroke={INK} strokeWidth={11} strokeLinecap="round" />
    </g>
  );
};
export const Ring: React.FC<{ t: number; at: number; cx: number; cy: number; rx: number; ry: number; c?: string; out?: number }> = ({ t, at, cx, cy, rx, ry, c = CORAL, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return <ellipse cx={cx} cy={cy} rx={rx * (0.6 + 0.4 * clamp(p))} ry={ry * (0.6 + 0.4 * clamp(p))} fill="none" stroke={c} strokeWidth={9} strokeDasharray="26 14" opacity={clamp(p) * o} />;
};
export const AIBox: React.FC<{ t: number; at: number; cx: number; cy: number; s?: number; out?: number }> = ({ t, at, cx, cy, s = 170, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.7 + 0.3 * p})`}>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.26} fill={INDIGO} />
      <circle cx={-s * 0.17} cy={-s * 0.06} r={s * 0.075} fill="#fff" /><circle cx={s * 0.17} cy={-s * 0.06} r={s * 0.075} fill="#fff" />
      <path d={`M${-s * 0.2} ${s * 0.14} Q0 ${s * 0.3} ${s * 0.2} ${s * 0.14}`} stroke="#fff" strokeWidth={s * 0.05} fill="none" strokeLinecap="round" />
      <text x={0} y={-s * 0.58} fontFamily={FONT} fontWeight={800} fontSize={s * 0.28} fill={INDIGO} textAnchor="middle" letterSpacing={3}>AI</text>
    </g>
  );
};
