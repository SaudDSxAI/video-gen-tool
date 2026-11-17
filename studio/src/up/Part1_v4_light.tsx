import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";
import env from "./env.json";

export const P1_TOTAL = 49 * 30;

// ---------- theme (own demo palette, light glass tool) ----------
const INK = "#141824", SUB = "#5B6478", LINE = "#B9BFCC";
const C = { start: "#1EA7FD", speak: "#7A5CFF", decision: "#FF9F0A", tool: "#10B981", end: "#FF4D6D", caller: "#FF8A00" };
const fontCss = `
@font-face{font-family:Jakarta;font-weight:700;src:url(${staticFile("upwork/plus-jakarta-sans-latin-700-normal.woff2")})}
@font-face{font-family:Jakarta;font-weight:800;src:url(${staticFile("upwork/plus-jakarta-sans-latin-800-normal.woff2")})}
@font-face{font-family:Inter;font-weight:500;src:url(${staticFile("upwork/inter-latin-500-normal.woff2")})}
@font-face{font-family:Inter;font-weight:600;src:url(${staticFile("upwork/inter-latin-600-normal.woff2")})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile("upwork/inter-latin-700-normal.woff2")})}`;
const HEAD = "Jakarta, sans-serif", BODY = "Inter, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------- conversation ----------
type Turn = { who: "m" | "c"; t: number; d: number; text: string };
const TURNS: Turn[] = [
  { who: "m", t: 3.0, d: 4.8, text: "Hi, thanks for calling Ovenlark Pizza! I'm Mia. What can I get for you today?" },
  { who: "c", t: 8.15, d: 4.32, text: "Hi... umm, yeah. Can I get a large pepperoni pizza?" },
  { who: "m", t: 12.82, d: 3.84, text: "Sure! One large pepperoni. Would you like a drink with that?" },
  { who: "c", t: 17.0, d: 2.64, text: "Uh... yeah, a Coke, please." },
  { who: "m", t: 19.95, d: 3.2, text: "Got it. Is this for delivery or pickup?" },
  { who: "c", t: 23.5, d: 4.16, text: "Delivery. To... umm... 12 Park Road." },
  { who: "m", t: 28.0, d: 8.24, text: "Perfect. One large pepperoni pizza and a Coke, delivered to 12 Park Road. It'll be with you in about 30 minutes. Anything else?" },
  { who: "c", t: 36.6, d: 2.48, text: "No, no, that's it. Thanks!" },
  { who: "m", t: 39.4, d: 3.52, text: "Thank you! Your order is confirmed. Enjoy your meal!" },
];

// ---------- nodes ----------
type Kind = "start" | "speak" | "decision" | "tool" | "end" | "dim";
type N = { id: string; x: number; y: number; w: number; h: number; kind: Kind; title: string; sub: string; tag: string; color: string; icon: string; s?: number; e?: number; chip?: string; chipT?: number; zap?: number; dy?: number };
const M = (o: Partial<N> & { id: string; x: number; y: number; kind: Kind; title: string; sub: string; tag: string; color: string; icon: string }): N => ({ w: 360, h: 210, ...o });
const NODES: N[] = [
  M({ id: "n0", x: 0, y: 600, w: 310, h: 160, kind: "start", title: "Incoming call", sub: "Caller connected", tag: "START", color: C.start, icon: "call", s: 2.2, e: 3.0 }),
  M({ id: "n1", x: 520, y: 470, kind: "speak", title: "Greeting", sub: "Mia welcomes the caller", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 3.0, e: 8.0 }),
  M({ id: "n2", x: 1080, y: 625, kind: "speak", title: "Take order", sub: "What would you like?", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 8.0, e: 12.7, chip: "Large pepperoni pizza", chipT: 11.0 }),
  M({ id: "n3", x: 1700, y: 480, kind: "speak", title: "Ask for a drink", sub: "Offer a drink", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 12.7, e: 19.9, chip: "Coke", chipT: 18.6 }),
  M({ id: "n4", x: 2300, y: 625, kind: "decision", title: "Delivery or pickup?", sub: "Ask how they get it", tag: "DECISION", color: C.decision, icon: "fork", s: 19.9, e: 25.2, chip: "Delivery", chipT: 24.0 }),
  M({ id: "n5", x: 2900, y: 470, kind: "speak", title: "Get address", sub: "Where should we deliver?", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 25.2, e: 28.0, chip: "12 Park Road", chipT: 27.0 }),
  M({ id: "n6", x: 3560, y: 630, kind: "speak", title: "Confirm order", sub: "Read back and give time", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 28.0, e: 39.4, chip: "About 30 minutes", chipT: 33.6 }),
  M({ id: "n7", x: 4180, y: 480, kind: "tool", title: "Send to kitchen", sub: "Order #1042 goes to the team", tag: "ACTION", color: C.tool, icon: "bolt", s: 39.5, e: 41.6, chip: "Order sent", chipT: 40.6 }),
  M({ id: "n8", x: 4720, y: 640, kind: "tool", title: "Send SMS", sub: "Text confirmation to caller", tag: "ACTION", color: C.tool, icon: "bolt", s: 41.6, e: 43.4, chip: "SMS sent", chipT: 42.6 }),
  M({ id: "n9", x: 5240, y: 500, w: 310, h: 160, kind: "end", title: "End call", sub: "Goodbye, call closed", tag: "END", color: C.end, icon: "check", s: 43.4, e: 99 }),
  // helper tools
  M({ id: "tm", x: 1000, y: 905, w: 270, h: 110, kind: "tool", title: "Check menu", sub: "Prices and stock", tag: "TOOL", color: C.tool, icon: "bolt", zap: 10.6 }),
  M({ id: "ta", x: 3250, y: 790, w: 290, h: 110, kind: "tool", title: "Check delivery area", sub: "Is 12 Park Road covered?", tag: "TOOL", color: C.tool, icon: "bolt", zap: 26.4 }),
  M({ id: "ts", x: 3470, y: 940, w: 270, h: 110, kind: "tool", title: "Save order", sub: "Write to order system", tag: "TOOL", color: C.tool, icon: "bolt", zap: 34.2 }),
  // other scenarios (dim)
  M({ id: "bm", x: 590, y: 160, w: 300, h: 140, kind: "dim", title: "Asks about the menu", sub: "Read menu and prices", tag: "ANSWER", color: C.speak, icon: "speak" }),
  M({ id: "bh", x: 300, y: 880, w: 290, h: 130, kind: "dim", title: "Did not hear", sub: "Politely ask to repeat", tag: "RETRY", color: C.start, icon: "fork" }),
  M({ id: "bc", x: 1520, y: 880, w: 300, h: 130, kind: "dim", title: "Customer cancels", sub: "Say goodbye, end call", tag: "END", color: C.end, icon: "check" }),
  M({ id: "bd", x: 1860, y: 190, w: 290, h: 130, kind: "dim", title: "Add dessert", sub: "Offer a small extra", tag: "ASK", color: C.speak, icon: "speak" }),
  M({ id: "bu", x: 2110, y: 905, w: 300, h: 130, kind: "dim", title: "Wants a human", sub: "Transfer to staff", tag: "TRANSFER", color: C.end, icon: "user" }),
  M({ id: "bg", x: 2450, y: 175, w: 290, h: 130, kind: "dim", title: "Angry caller", sub: "Calm down, call manager", tag: "TRANSFER", color: C.end, icon: "user" }),
  M({ id: "bp", x: 2770, y: 920, w: 300, h: 130, kind: "dim", title: "Pickup time", sub: "Ask when they come", tag: "BRANCH", color: C.decision, icon: "fork" }),
  M({ id: "bw", x: 3040, y: 165, w: 300, h: 130, kind: "dim", title: "Wrong address", sub: "Ask again, check area", tag: "BRANCH", color: C.decision, icon: "fork" }),
  M({ id: "bx", x: 3780, y: 190, w: 300, h: 130, kind: "dim", title: "Change order", sub: "Edit items, read back", tag: "EDIT", color: C.decision, icon: "fork" }),
  M({ id: "by", x: 3960, y: 900, w: 300, h: 130, kind: "dim", title: "Pay by card", sub: "Send secure payment link", tag: "TOOL", color: C.tool, icon: "card" }),
];
const NM: Record<string, N> = {};
NODES.forEach((n) => (NM[n.id] = n));
const MAIN = ["n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9"].map((k) => NM[k]);

type E = { a: string; b: string; fs: string; ts: string; label?: string; kind: "main" | "dim" | "tool" };
const EDGES: E[] = [
  { a: "n0", b: "n1", fs: "r", ts: "l", label: "answered", kind: "main" },
  { a: "n1", b: "n2", fs: "r", ts: "l", label: "wants to order", kind: "main" },
  { a: "n2", b: "n3", fs: "r", ts: "l", label: "order captured", kind: "main" },
  { a: "n3", b: "n4", fs: "r", ts: "l", label: "drink chosen", kind: "main" },
  { a: "n4", b: "n5", fs: "r", ts: "l", label: "delivery", kind: "main" },
  { a: "n5", b: "n6", fs: "r", ts: "l", label: "address saved", kind: "main" },
  { a: "n6", b: "n7", fs: "r", ts: "l", label: "confirmed", kind: "main" },
  { a: "n7", b: "n8", fs: "r", ts: "l", label: "kitchen ok", kind: "main" },
  { a: "n8", b: "n9", fs: "r", ts: "l", label: "sms sent", kind: "main" },
  // tools
  { a: "n2", b: "tm", fs: "b-60", ts: "t", kind: "tool" },
  { a: "n5", b: "ta", fs: "b+90", ts: "t", kind: "tool" },
  { a: "n6", b: "ts", fs: "b-40", ts: "t", kind: "tool" },
  // other scenarios
  { a: "n1", b: "bm", fs: "t", ts: "b", label: "asks menu", kind: "dim" },
  { a: "bm", b: "n2", fs: "r", ts: "t-70", label: "then order", kind: "dim" },
  { a: "n1", b: "bh", fs: "b-70", ts: "t", label: "unclear audio", kind: "dim" },
  { a: "bh", b: "n1", fs: "l", ts: "l", label: "repeat", kind: "dim" },
  { a: "n2", b: "bc", fs: "b+90", ts: "t", label: "cancels", kind: "dim" },
  { a: "n3", b: "bd", fs: "t", ts: "b", label: "accepts extra", kind: "dim" },
  { a: "bd", b: "n4", fs: "r", ts: "t-60", label: "continue", kind: "dim" },
  { a: "n3", b: "bu", fs: "b+60", ts: "t", label: "asks for staff", kind: "dim" },
  { a: "n4", b: "bg", fs: "t+40", ts: "b", label: "upset", kind: "dim" },
  { a: "n4", b: "bp", fs: "b", ts: "l", label: "pickup", kind: "dim" },
  { a: "bp", b: "n6", fs: "r", ts: "l+40", label: "ready time", kind: "dim" },
  { a: "n5", b: "bw", fs: "t-30", ts: "b", label: "address unclear", kind: "dim" },
  { a: "bw", b: "n5", fs: "r", ts: "t+70", label: "ask again", kind: "dim" },
  { a: "n6", b: "bx", fs: "t+40", ts: "b", label: "changes mind", kind: "dim" },
  { a: "n6", b: "by", fs: "b+120", ts: "t", label: "wants to pay", kind: "dim" },
];

// ---------- geometry ----------
const port = (n: N, spec: string) => {
  const side = spec[0];
  const off = Number(spec.slice(1)) || 0;
  if (side === "r") return { x: n.x + n.w / 2, y: n.y + off, nx: 1, ny: 0 };
  if (side === "l") return { x: n.x - n.w / 2, y: n.y + off, nx: -1, ny: 0 };
  if (side === "t") return { x: n.x + off, y: n.y - n.h / 2, nx: 0, ny: -1 };
  return { x: n.x + off, y: n.y + n.h / 2, nx: 0, ny: 1 };
};
const curve = (e: E) => {
  const p0 = port(NM[e.a], e.fs), p3 = port(NM[e.b], e.ts);
  const d = Math.max(70, Math.min(260, Math.hypot(p3.x - p0.x, p3.y - p0.y) * 0.5));
  const p1 = { x: p0.x + p0.nx * d, y: p0.y + p0.ny * d }, p2 = { x: p3.x + p3.nx * d, y: p3.y + p3.ny * d };
  const at = (u: number) => {
    const v = 1 - u;
    return { x: v * v * v * p0.x + 3 * v * v * u * p1.x + 3 * v * u * u * p2.x + u * u * u * p3.x, y: v * v * v * p0.y + 3 * v * v * u * p1.y + 3 * v * u * u * p2.y + u * u * u * p3.y };
  };
  return { d: `M${p0.x},${p0.y} C${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`, p0, p3, at };
};
const CURVES = EDGES.map(curve);

// finale pulse order for dim nodes (left to right)
const DIMS = NODES.filter((n) => n.kind === "dim").sort((a, b) => a.x - b.x);
const PULSE0 = 44.3;
const pulseOf = (id: string) => PULSE0 + DIMS.findIndex((n) => n.id === id) * 0.13;

// ---------- small pieces ----------
const Icon: React.FC<{ k: string; c: string; s?: number }> = ({ k, c, s = 30 }) => {
  const p = { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: c, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (k === "call") return <svg {...p} fill={c} stroke="none"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>;
  if (k === "speak") return <svg {...p}><path d="M4 5h16v11H10l-4 4v-4H4z" /></svg>;
  if (k === "bolt") return <svg {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>;
  if (k === "check") return <svg {...p}><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
  if (k === "fork") return <svg {...p}><path d="M12 3v6M12 9L6 17M12 9l6 8" /><circle cx="6" cy="19" r="1.6" /><circle cx="18" cy="19" r="1.6" /></svg>;
  if (k === "user") return <svg {...p}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6" /></svg>;
  return <svg {...p}><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10.5h18" /></svg>;
};

const Wave: React.FC<{ who: "m" | "c"; frame: number; on: boolean; w: number; col: string }> = ({ who, frame, on, w, col }) => {
  const e = (env as any)[who][Math.min(frame, 1329)] || 0;
  const n = Math.floor(w / 10);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, height: 40 }}>
      {Array.from({ length: n }).map((_, i) => {
        const wob = 0.4 + 0.6 * Math.abs(Math.sin(i * 1.37 + frame * 0.55));
        const h = 5 + (on ? e * 34 * wob : 0) * (0.5 + 0.5 * Math.sin((i / n) * Math.PI));
        return <div key={i} style={{ width: 5.5, height: h, borderRadius: 3, background: col, opacity: on ? 1 : 0.3 }} />;
      })}
    </div>
  );
};

// ---------- main ----------
export const Part1: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;

  // camera: follows main nodes (x,y) with eased moves
  const ends = MAIN.map((m) => m.e as number);
  const times: number[] = [0], xs: number[] = [290], ys: number[] = [560];
  for (let i = 1; i < MAIN.length; i++) {
    const m = ends[i - 1] - 0.3;
    times.push(m, m + 0.9);
    xs.push(xs[xs.length - 1], MAIN[i].x);
    ys.push(ys[ys.length - 1], MAIN[i].y + (i % 2 ? 25 : -10));
  }
  times.push(44.2, 46.4); xs.push(MAIN[9].x, 2650); ys.push(MAIN[9].y, 540);
  const ease = Easing.inOut(Easing.cubic);
  const camX = interpolate(t, times, xs, { ...clamp, easing: ease });
  const camY = interpolate(t, times, ys, { ...clamp, easing: ease });
  const breath = 1 + 0.012 * Math.sin(frame / 40);
  const zoom = interpolate(t, [0, 44.2, 46.4], [0.9, 0.9, 0.325], { ...clamp, easing: ease }) * breath;
  const tx = 960 - camX * zoom, ty = 540 - camY * zoom;

  const activeIdx = MAIN.findIndex((m) => (m.s as number) <= t && t < (m.e as number));
  const turn = TURNS.find((x) => t >= x.t && t < x.t + x.d + 0.1);
  const lastTurn = [...TURNS].reverse().find((x) => t >= x.t);
  const ringing = t < 2.45 && (t < 1.0 || t >= 1.4);
  const shake = ringing ? Math.sin(frame * 1.9) * 9 : 0;
  const reveal = interpolate(t, [2.25, 3.05], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const endCard = interpolate(t, [46.4, 47.2], [0, 1], clamp);

  const glass = (n: N, state: "idle" | "done" | "active" | "dimlit"): React.CSSProperties => ({
    position: "absolute", left: n.x - n.w / 2, top: n.y - n.h / 2, width: n.w, height: n.h, boxSizing: "border-box", borderRadius: 30, padding: n.kind === "dim" || n.h < 140 ? "16px 22px" : "20px 26px",
    background: state === "idle" ? "linear-gradient(150deg, rgba(255,255,255,.62), rgba(255,255,255,.36))" : "linear-gradient(150deg, rgba(255,255,255,.88), rgba(255,255,255,.58))",
    backdropFilter: "blur(18px) saturate(160%)", WebkitBackdropFilter: "blur(18px) saturate(160%)",
    border: `1.5px solid ${state === "active" ? n.color + "88" : "rgba(255,255,255,.95)"}`,
    boxShadow: `0 16px 44px rgba(70,60,140,${state === "idle" ? 0.08 : 0.16}), 0 0 0 1px rgba(20,24,36,.06)${state === "active" ? `, 0 0 28px ${n.color}30` : ""}, inset 0 1.5px 0 rgba(255,255,255,.95)`,
    opacity: state === "idle" ? 0.82 : 1, display: "flex", flexDirection: "column", gap: 6,
  });

  const nodeEl = (n: N) => {
    const mi = MAIN.indexOf(n);
    const isMain = mi >= 0;
    const active = isMain && mi === activeIdx;
    const done = isMain ? t >= (n.e as number) : n.zap !== undefined ? t >= n.zap + 0.5 : t >= pulseOf(n.id) + 0.25;
    const lit = n.zap !== undefined ? t >= n.zap : false;
    const dimlit = n.kind === "dim" && t >= pulseOf(n.id);
    const state = active ? "active" : done || (n.zap !== undefined && lit) ? "done" : dimlit ? "dimlit" : "idle";
    const col = n.color;
    const pop = isMain ? spring({ frame: frame - (n.s as number) * fps, fps, config: { damping: 11, stiffness: 150 } }) : 1;
    const sc = active ? 1 + 0.045 * Math.min(1.2, pop) : 1;
    const fl = n.kind === "dim" || n.zap !== undefined ? Math.sin(frame * 0.045 + n.x) * 4 : 0;
    const chipOn = n.chip !== undefined && t >= (n.chipT as number);
    const chipS = n.chip ? spring({ frame: frame - (n.chipT as number) * fps, fps, config: { damping: 10, stiffness: 170 } }) : 0;
    const small = n.h < 140;
    const colored = state !== "idle";
    const titleSize = small ? 24 : n.kind === "dim" ? 26 : 34;
    const speaking = active && turn;
    const zapT = n.zap !== undefined ? n.zap : n.chip && (n.kind === "tool") ? (n.chipT as number) : undefined;
    const zapP = zapT !== undefined ? interpolate(t, [zapT, zapT + 0.9], [0, 1], clamp) : 0;
    return (
      <div key={n.id} style={{ ...glass(n, state as any), transform: `translateY(${fl}px) scale(${sc})` }}>
        {active && (
          <div style={{ position: "absolute", inset: -3, borderRadius: 33, padding: 4, boxSizing: "border-box", background: `conic-gradient(from ${frame * 8}deg, ${col}00 0deg, ${col}00 200deg, ${col}ee 330deg, ${col} 360deg)`, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude", pointerEvents: "none" }} />
        )}
        {zapT !== undefined && zapP > 0 && zapP < 1 && (
          <div style={{ position: "absolute", inset: 0, borderRadius: 30, border: `3px solid ${col}`, transform: `scale(${1 + zapP * 0.35})`, opacity: 1 - zapP, pointerEvents: "none" }} />
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ width: small ? 38 : 48, height: small ? 38 : 48, borderRadius: 24, background: active ? col : colored ? col + "26" : "rgba(20,24,36,.07)", display: "flex", alignItems: "center", justifyContent: "center", transform: n.id === "n0" && t < 3.2 ? `rotate(${shake}deg)` : "none" }}>
              <Icon k={n.icon} c={active ? "#fff" : colored ? col : "#8A93A6"} s={small ? 22 : 28} />
            </div>
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 15, letterSpacing: 2.2, color: colored ? col : "#8A93A6" }}>{n.tag}</div>
          </div>
          {done && !small && isMain && (
            <div style={{ width: 34, height: 34, borderRadius: 17, background: col, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${spring({ frame: frame - (n.e as number) * fps, fps, config: { damping: 9 } })})` }}>
              <svg width="19" height="19" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          )}
        </div>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: titleSize, lineHeight: 1.08, color: INK, marginTop: 2 }}>{n.title}</div>
        <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: small ? 17 : n.kind === "dim" ? 18 : 20, color: SUB }}>{n.sub}</div>
        {isMain && (
          <div style={{ marginTop: "auto", minHeight: 42, display: "flex", alignItems: "center", gap: 12 }}>
            {active && n.kind !== "start" && n.kind !== "end" && n.kind !== "tool" && (
              <>
                <Wave who={turn?.who ?? "m"} frame={frame} on={!!speaking} w={chipOn ? 100 : 150} col={turn?.who === "c" ? C.caller : C.speak} />
                {!chipOn && <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 15, color: turn?.who === "c" ? C.caller : C.speak }}>{turn ? (turn.who === "c" ? "CALLER" : "MIA") : ""}</div>}
              </>
            )}
            {active && n.kind === "tool" && !chipOn && <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 17, color: col }}>Running…</div>}
            {n.chip && chipOn && (
              <div style={{ marginLeft: active && n.kind !== "tool" ? "auto" : 0, padding: "7px 16px", borderRadius: 20, background: n.kind === "tool" ? C.tool : C.caller, color: "#fff", fontFamily: BODY, fontWeight: 700, fontSize: 19, transform: `scale(${Math.min(1, chipS)})`, display: "flex", alignItems: "center", gap: 8, boxShadow: `0 6px 16px ${(n.kind === "tool" ? C.tool : C.caller)}55` }}>
                {n.chip}
              </div>
            )}
          </div>
        )}
        {n.zap !== undefined && lit && <div style={{ position: "absolute", right: 16, top: 14, width: 26, height: 26, borderRadius: 13, background: col, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${spring({ frame: frame - (n.zap + 0.4) * fps, fps, config: { damping: 9 } })})` }}><svg width="15" height="15" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" strokeWidth="3.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
      </div>
    );
  };

  // edges
  const edgeEl = (e: E, i: number) => {
    const cv = CURVES[i];
    const na = NM[e.a], nb = NM[e.b];
    let a: number, b: number;
    if (e.kind === "main") { a = (na.e as number) - 0.4; b = (na.e as number) + 0.4; }
    else if (e.kind === "tool") { const z = (nb.zap as number); a = z - 0.5; b = z + 0.1; }
    else { a = pulseOf(nb.kind === "dim" ? nb.id : na.id) - 0.25; b = a + 0.45; }
    const prog = interpolate(t, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
    const col = e.kind === "tool" ? C.tool : e.kind === "main" ? na.color : (nb.kind === "dim" ? nb.color : na.color);
    const mid = cv.at(0.5);
    const lit = prog >= 1;
    const w = e.label ? e.label.length * 8.4 + 30 : 0;
    const showPacket = e.kind === "main" && prog > 0 && prog < 1;
    const pk = cv.at(prog);
    return (
      <g key={i}>
        <path d={cv.d} stroke={LINE} strokeWidth={e.kind === "main" ? 4 : 3} strokeDasharray={e.kind === "main" ? undefined : e.kind === "tool" ? "3 9" : "10 8"} fill="none" strokeLinecap="round" opacity={e.kind === "main" ? 0.85 : 0.7} />
        {prog > 0 && (
          <>
            <path d={cv.d} pathLength={1} stroke={col} strokeWidth={e.kind === "main" ? 11 : 8} strokeDasharray="1" strokeDashoffset={1 - prog} fill="none" strokeLinecap="round" opacity={0.16} />
            <path d={cv.d} pathLength={1} stroke={col} strokeWidth={e.kind === "main" ? 5.5 : 3.8} strokeDasharray="1" strokeDashoffset={1 - prog} fill="none" strokeLinecap="round" />
          </>
        )}
        <circle cx={cv.p0.x} cy={cv.p0.y} r={8.5} fill={prog > 0.02 ? col : "#fff"} stroke={prog > 0.02 ? "#fff" : "#9aa2b2"} strokeWidth={3} />
        <circle cx={cv.p3.x} cy={cv.p3.y} r={8.5} fill={lit ? col : "#fff"} stroke={lit ? "#fff" : "#9aa2b2"} strokeWidth={3} />
        {e.label && (
          <g>
            <rect x={mid.x - w / 2} y={mid.y - 17} width={w} height={34} rx={17} fill="#fff" stroke={lit ? col : "#cfd4de"} strokeWidth={1.8} />
            <text x={mid.x} y={mid.y + 6} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={16.5} fill={lit ? col : "#6b7488"}>{e.label}</text>
          </g>
        )}
        {showPacket && (
          <g>
            <circle cx={pk.x} cy={pk.y} r={28} fill={col} opacity={0.2} />
            <circle cx={pk.x} cy={pk.y} r={13} fill="#fff" stroke={col} strokeWidth={4} />
          </g>
        )}
      </g>
    );
  };

  // intro helpers
  const ripple = (k: number, start: number) => {
    const p = ((t - start) * 0.85 - k * 0.28);
    if (p < 0 || p > 1) return null;
    return <div key={k + "_" + start} style={{ position: "absolute", width: 260, height: 260, borderRadius: 130, border: "5px solid rgba(255,255,255,.55)", transform: `scale(${1 + p * 2.6})`, opacity: (1 - p) * 0.9 }} />;
  };
  const letters = "AI Voice Agent".split("");

  return (
    <AbsoluteFill style={{ background: "#120B3A", fontFamily: BODY, color: INK, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/call.mp3")} />

      {/* ---------- INTRO ---------- */}
      <AbsoluteFill style={{ background: "linear-gradient(135deg,#120B3A 0%,#2B1A8F 55%,#6B4BFF 100%)", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div style={{ position: "absolute", left: 1150 + Math.sin(frame / 25) * 60, top: -120, width: 760, height: 760, borderRadius: 380, background: "rgba(255,120,200,.28)", filter: "blur(110px)" }} />
        <div style={{ position: "absolute", left: -120, top: 520 + Math.cos(frame / 30) * 50, width: 700, height: 700, borderRadius: 350, background: "rgba(40,200,255,.25)", filter: "blur(120px)" }} />
        <div style={{ position: "relative", width: 260, height: 260, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 54 }}>
          {[0, 1, 2].map((k) => ripple(k, 0.0))}
          {[0, 1, 2].map((k) => ripple(k, 1.4))}
          <div style={{ width: 230, height: 230, borderRadius: 115, background: "linear-gradient(145deg,#ffffff,#d9d2ff)", boxShadow: "0 24px 70px rgba(0,0,0,.45), inset 0 -8px 20px rgba(122,92,255,.25)", display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${shake}deg) scale(${spring({ frame, fps, config: { damping: 9, stiffness: 120 } })})` }}>
            <svg width="130" height="130" viewBox="0 0 24 24"><path fill="#4B2FD6" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>
          </div>
        </div>
        <div style={{ display: "flex", fontFamily: HEAD, fontWeight: 800, fontSize: 168, letterSpacing: -4, color: "#fff", lineHeight: 1 }}>
          {letters.map((ch, i) => {
            const p = spring({ frame: frame - (0.2 + i * 0.045) * fps, fps, config: { damping: 13, stiffness: 150 } });
            return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${(1 - p) * 90}px)`, opacity: Math.min(1, p * 1.4) }}>{ch}</span>;
          })}
        </div>
        <div style={{ marginTop: 34, transform: `rotate(-3deg) scale(${interpolate(spring({ frame: frame - 1.0 * fps, fps, config: { damping: 8, stiffness: 160 } }), [0, 1], [2.4, 1])})`, opacity: interpolate(t, [1.0, 1.12], [0, 1], clamp) }}>
          <div style={{ padding: "12px 52px", borderRadius: 60, background: "linear-gradient(90deg,#FFB020,#FF4D8D)", fontFamily: HEAD, fontWeight: 800, fontSize: 70, letterSpacing: 10, color: "#fff", boxShadow: "0 16px 44px rgba(255,77,141,.5)" }}>DEMO</div>
        </div>
      </AbsoluteFill>

      {/* ---------- CANVAS (circular reveal) ---------- */}
      <AbsoluteFill style={{ clipPath: `circle(${reveal * 1500}px at 50% 50%)`, background: "#EEF0F8" }}>
        <div style={{ position: "absolute", left: 120 + Math.sin(frame / 90) * 90, top: 60, width: 700, height: 600, borderRadius: 350, background: "#CDBBFF", filter: "blur(110px)", opacity: 0.75 }} />
        <div style={{ position: "absolute", left: 1150 - Math.sin(frame / 110) * 100, top: 40, width: 640, height: 520, borderRadius: 320, background: "#BFE6FF", filter: "blur(110px)", opacity: 0.8 }} />
        <div style={{ position: "absolute", left: 700 + Math.cos(frame / 100) * 120, top: 560, width: 700, height: 520, borderRadius: 350, background: "#FFD9BD", filter: "blur(120px)", opacity: 0.75 }} />
        <div style={{ position: "absolute", left: -100, top: 640, width: 560, height: 460, borderRadius: 280, background: "#BDF1DC", filter: "blur(110px)", opacity: 0.7 }} />
        <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,24,36,.14) 2px, transparent 2.5px)", backgroundSize: `${60 * zoom}px ${60 * zoom}px`, backgroundPosition: `${tx}px ${ty}px` }} />

        <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `translate(${tx}px, ${ty}px) scale(${zoom})`, transformOrigin: "0 0" }}>
          <svg style={{ position: "absolute", left: -600, top: -300, overflow: "visible" }} width={7000} height={1800}>
            <g transform="translate(600,300)">{EDGES.map(edgeEl)}</g>
          </svg>
          {NODES.map(nodeEl)}
        </div>

        {/* top bar */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: "30px 60px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 26px 10px 12px", borderRadius: 50, background: "rgba(255,255,255,.7)", backdropFilter: "blur(14px)", border: "1.5px solid #fff", boxShadow: "0 8px 26px rgba(70,60,140,.12)" }}>
            <div style={{ width: 46, height: 46, borderRadius: 14, background: "linear-gradient(135deg,#7A5CFF,#FF4D8D)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 27, color: "#fff" }}>O</div>
            <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 28 }}>Ovenlark Pizza <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 20, color: SUB }}>· AI Voice Agent flow</span></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 26px", borderRadius: 50, background: "rgba(255,255,255,.7)", backdropFilter: "blur(14px)", border: "1.5px solid #fff", boxShadow: "0 8px 26px rgba(70,60,140,.12)", fontFamily: BODY, fontWeight: 700, fontSize: 21 }}>
            <div style={{ width: 13, height: 13, borderRadius: 7, background: t >= 43.4 ? "#9aa2b2" : C.tool, boxShadow: t >= 43.4 ? "none" : `0 0 0 ${3 + 3 * Math.sin(frame * 0.3)}px ${C.tool}33` }} />
            {t < 3 ? "Incoming call…" : t >= 43.4 ? "Call ended" : "Live call"}
          </div>
        </div>

        {/* caption */}
        {lastTurn && t < 43.6 && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center" }}>
            {(() => {
              const x = lastTurn; const p = Math.min(1, (t - x.t) / (x.d * 0.85)); const isM = x.who === "m"; const cc = isM ? C.speak : C.caller;
              return (
                <div style={{ display: "flex", alignItems: "center", gap: 20, maxWidth: 1560, padding: "16px 34px 16px 18px", borderRadius: 46, background: "rgba(255,255,255,.82)", backdropFilter: "blur(16px)", border: "1.5px solid #fff", boxShadow: "0 12px 36px rgba(70,60,140,.16)" }}>
                  <div style={{ padding: "7px 18px", borderRadius: 22, fontFamily: BODY, fontWeight: 700, fontSize: 17, letterSpacing: 2.2, background: cc, color: "#fff", whiteSpace: "nowrap" }}>{isM ? "MIA" : "CALLER"}</div>
                  <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 31, lineHeight: 1.25, color: INK }}>{x.text.slice(0, Math.ceil(x.text.length * p))}</div>
                </div>
              );
            })()}
          </div>
        )}
        {t >= 44.6 && t < 46.8 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 140, textAlign: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 58, color: INK, opacity: interpolate(t, [44.8, 45.4, 46.2, 46.8], [0, 1, 1, 0], clamp) }}>
            Plus a path for <span style={{ color: C.speak }}>every other scenario</span>
          </div>
        )}
      </AbsoluteFill>

      {/* ---------- END CARD ---------- */}
      <AbsoluteFill style={{ opacity: endCard, background: "linear-gradient(135deg,#120B3A 0%,#2B1A8F 55%,#6B4BFF 100%)", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
        <div style={{ position: "absolute", left: 1150, top: -120, width: 760, height: 760, borderRadius: 380, background: "rgba(255,120,200,.26)", filter: "blur(110px)" }} />
        <div style={{ position: "absolute", left: -120, top: 520, width: 700, height: 700, borderRadius: 350, background: "rgba(40,200,255,.22)", filter: "blur(120px)" }} />
        <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 800, fontSize: 124, color: "#fff", letterSpacing: -3, transform: `translateY(${(1 - endCard) * 30}px)` }}>Answers every call.</div>
        <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 800, fontSize: 124, letterSpacing: -3, background: "linear-gradient(90deg,#FFB020,#FF4D8D)", WebkitBackgroundClip: "text", color: "transparent", transform: `translateY(${(1 - endCard) * 40}px)` }}>Day or night.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
