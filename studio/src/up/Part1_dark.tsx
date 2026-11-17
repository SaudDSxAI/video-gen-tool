import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";
import env from "./env.json";

export const P1_TOTAL = 49 * 30;

// ---------- theme: poster palette, dark luxury glass ----------
const MINT = "#F5F7F5", MIST = "#E5E7EB", SUBT = "#9FB0A5", BLUE = "#3B9BFF", BLUE2 = "#2F7FE8", LBLUE = "#8FC4FF", GREEN = "#7FBF8E", LINE = "rgba(255,255,255,.20)";
const C = { start: MIST, speak: BLUE, decision: LBLUE, tool: GREEN, end: MIST, caller: MIST };
const fontCss = `
@font-face{font-family:Fraunces;font-weight:700;src:url(${staticFile("upwork/fraunces-latin-700-normal.woff2")})}
@font-face{font-family:Fraunces;font-weight:900;src:url(${staticFile("upwork/fraunces-latin-900-normal.woff2")})}
@font-face{font-family:Inter;font-weight:500;src:url(${staticFile("upwork/inter-latin-500-normal.woff2")})}
@font-face{font-family:Inter;font-weight:600;src:url(${staticFile("upwork/inter-latin-600-normal.woff2")})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile("upwork/inter-latin-700-normal.woff2")})}
@font-face{font-family:Inter;font-weight:800;src:url(${staticFile("upwork/inter-latin-800-normal.woff2")})}`;
const HEAD = "Fraunces, serif", BODY = "Inter, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const AREA_W = 1344; // 70% workflow, 30% conversation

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
type N = { id: string; x: number; y: number; w: number; h: number; kind: Kind; title: string; sub: string; tag: string; color: string; icon: string; s?: number; e?: number; chip?: string; chipT?: number; zap?: number };
const M = (o: Partial<N> & { id: string; x: number; y: number; kind: Kind; title: string; sub: string; tag: string; color: string; icon: string }): N => ({ w: 340, h: 205, ...o });
const D = (id: string, x: number, top: boolean, title: string, sub: string, tag: string, color: string, icon: string): N => ({ id, x, y: top ? 160 : 940, w: 290, h: 130, kind: "dim", title, sub, tag, color, icon });
const T = (id: string, x: number, title: string, sub: string, zap: number): N => ({ id, x, y: 940, w: 280, h: 112, kind: "tool", title, sub, tag: "TOOL", color: C.tool, icon: "bolt", zap });
const NODES: N[] = [
  M({ id: "n0", x: 0, y: 570, w: 290, h: 150, kind: "start", title: "Incoming call", sub: "Caller connected", tag: "START", color: C.start, icon: "call", s: 2.2, e: 3.0 }),
  M({ id: "n1", x: 560, y: 520, kind: "speak", title: "Greeting", sub: "Mia welcomes the caller", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 3.0, e: 8.0 }),
  M({ id: "n2", x: 1140, y: 600, kind: "speak", title: "Take order", sub: "What would you like?", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 8.0, e: 12.7, chip: "Large pepperoni", chipT: 11.0 }),
  M({ id: "n3", x: 1720, y: 520, kind: "speak", title: "Ask for a drink", sub: "Offer a drink", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 12.7, e: 19.9, chip: "Coke", chipT: 18.6 }),
  M({ id: "n4", x: 2300, y: 600, kind: "decision", title: "Delivery or pickup?", sub: "Ask how they get it", tag: "DECISION", color: C.decision, icon: "fork", s: 19.9, e: 25.2, chip: "Delivery", chipT: 24.0 }),
  M({ id: "n5", x: 2900, y: 520, kind: "speak", title: "Get address", sub: "Where should we deliver?", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 25.2, e: 28.0, chip: "12 Park Road", chipT: 27.0 }),
  M({ id: "n6", x: 3500, y: 600, kind: "speak", title: "Confirm order", sub: "Read back and give time", tag: "MIA SPEAKS", color: C.speak, icon: "speak", s: 28.0, e: 39.4, chip: "About 30 min", chipT: 33.6 }),
  M({ id: "n7", x: 4100, y: 520, kind: "tool", title: "Send to kitchen", sub: "Order #1042 goes to the team", tag: "ACTION", color: C.tool, icon: "bolt", s: 39.5, e: 41.6, chip: "Order sent", chipT: 40.6 }),
  M({ id: "n8", x: 4660, y: 600, kind: "tool", title: "Send SMS", sub: "Text confirmation to caller", tag: "ACTION", color: C.tool, icon: "bolt", s: 41.6, e: 43.4, chip: "SMS sent", chipT: 42.6 }),
  M({ id: "n9", x: 5200, y: 545, w: 290, h: 150, kind: "end", title: "End call", sub: "Goodbye, call closed", tag: "END", color: C.end, icon: "check", s: 43.4, e: 99 }),
  // helper tools (bottom lane)
  T("tm", 1000, "Check menu", "Prices and stock", 10.6),
  T("ta", 3000, "Check delivery area", "Is 12 Park Road covered?", 26.4),
  T("ts", 3400, "Save order", "Write to order system", 34.2),
  // other scenarios, top lane
  D("bm", 620, true, "Asks about the menu", "Read menu and prices", "ANSWER", BLUE, "speak"),
  D("bq", 1200, true, "Allergy question", "Check ingredients", "ANSWER", BLUE, "speak"),
  D("bd", 1740, true, "Add dessert", "Offer a small extra", "ASK", BLUE, "speak"),
  D("bg", 2300, true, "Angry caller", "Calm down, call manager", "TRANSFER", MIST, "user"),
  D("bw", 2900, true, "Wrong address", "Ask again, check area", "BRANCH", LBLUE, "fork"),
  D("bco", 3280, true, "Apply coupon", "Check code, adjust order", "BRANCH", LBLUE, "fork"),
  D("bx", 3790, true, "Change order", "Edit items, read back", "EDIT", LBLUE, "fork"),
  D("bk", 4150, true, "Kitchen busy", "Give a longer wait time", "BRANCH", LBLUE, "fork"),
  // bottom lane
  D("bo", 60, false, "After hours", "Take a message", "BRANCH", LBLUE, "fork"),
  D("bh", 420, false, "Did not hear", "Politely ask to repeat", "RETRY", LBLUE, "fork"),
  D("bc", 1400, false, "Customer cancels", "Say goodbye, end call", "END", MIST, "check"),
  D("bu", 1950, false, "Wants a human", "Transfer to staff", "TRANSFER", MIST, "user"),
  D("bp", 2560, false, "Pickup time", "Ask when they come", "BRANCH", LBLUE, "fork"),
  D("by", 3860, false, "Pay by card", "Send secure payment link", "TOOL", GREEN, "card"),
  D("bs", 4680, false, "SMS failed", "Retry, then call back", "RETRY", LBLUE, "fork"),
];
const NM: Record<string, N> = {};
NODES.forEach((n) => (NM[n.id] = n));
const MAIN = ["n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9"].map((k) => NM[k]);

type E = { a: string; b: string; fs: string; ts: string; label?: string; kind: "main" | "dim" | "tool" };
const mainLabels = ["answered", "wants to order", "order captured", "drink chosen", "delivery", "address saved", "confirmed", "kitchen ok", "sms sent"];
const EDGES: E[] = MAIN.slice(0, -1).map((n, i) => ({ a: n.id, b: MAIN[i + 1].id, fs: "r", ts: "l", label: mainLabels[i], kind: "main" as const }));
const lane = (a: string, b: string, kind: "dim" | "tool"): E => {
  const A = NM[a], B = NM[b]; const up = B.y < A.y;
  const off = Math.max(-110, Math.min(110, B.x - A.x));
  return { a, b, fs: (up ? "t" : "b") + (off >= 0 ? "+" : "") + off, ts: up ? "b" : "t", kind };
};
[["n1", "bm"], ["n1", "bh"], ["n2", "bq"], ["n2", "bc"], ["n3", "bd"], ["n3", "bu"], ["n4", "bg"], ["n4", "bp"], ["n5", "bw"], ["n6", "bco"], ["n6", "bx"], ["n6", "by"], ["n7", "bk"], ["n8", "bs"], ["n0", "bo"]].forEach(([a, b]) => EDGES.push(lane(a, b, "dim")));
[["n2", "tm"], ["n5", "ta"], ["n6", "ts"]].forEach(([a, b]) => EDGES.push(lane(a, b, "tool")));
// loops back into the flow, and pickup rejoining
EDGES.push({ a: "bm", b: "n2", fs: "r", ts: "t-70", kind: "dim" });
EDGES.push({ a: "bh", b: "n1", fs: "r", ts: "b-70", kind: "dim" });
EDGES.push({ a: "bw", b: "n5", fs: "r", ts: "t+75", kind: "dim" });
EDGES.push({ a: "bp", b: "n6", fs: "r", ts: "b-95", kind: "dim" });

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
const pulseOf = (id: string) => PULSE0 + DIMS.findIndex((n) => n.id === id) * 0.1;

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

// ---------- conversation panel pieces ----------
const MENU: { name: string; note: string; hit?: number }[] = [
  { name: "Margherita", note: "Medium / Large" },
  { name: "Pepperoni", note: "Large", hit: 11.0 },
  { name: "Veggie Supreme", note: "Medium / Large" },
  { name: "Garlic bread", note: "Side" },
  { name: "Coke", note: "Drink", hit: 18.6 },
  { name: "Sprite", note: "Drink" },
];

const glassBase: React.CSSProperties = {
  background: "linear-gradient(150deg, rgba(255,255,255,.11), rgba(255,255,255,.035))",
  backdropFilter: "blur(16px) saturate(140%)", WebkitBackdropFilter: "blur(16px) saturate(140%)",
  border: "1.5px solid rgba(255,255,255,.15)",
  boxShadow: "0 18px 50px rgba(0,0,0,.45), inset 0 1.5px 0 rgba(255,255,255,.22), inset 0 -1px 0 rgba(255,255,255,.04)",
};

export const Part1: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;

  // ----- camera (x follows main nodes; y fixed so it stays clean)
  const ends = MAIN.map((m) => m.e as number);
  const times: number[] = [0], xs: number[] = [250];
  for (let i = 1; i < MAIN.length; i++) {
    const m = ends[i - 1] - 0.3;
    times.push(m, m + 0.9);
    xs.push(xs[xs.length - 1], MAIN[i].x);
  }
  times.push(44.2, 46.4); xs.push(MAIN[9].x, 2620);
  const ease = Easing.inOut(Easing.cubic);
  const camX = interpolate(t, times, xs, { ...clamp, easing: ease });
  const breath = 1 + 0.010 * Math.sin(frame / 40);
  const zoom = interpolate(t, [0, 44.2, 46.4], [0.82, 0.82, 0.235], { ...clamp, easing: ease }) * breath;
  const tx = AREA_W / 2 - camX * zoom, ty = 560 - 550 * zoom;

  const activeIdx = MAIN.findIndex((m) => (m.s as number) <= t && t < (m.e as number));
  const turn = TURNS.find((x) => t >= x.t && t < x.t + x.d + 0.1);
  const ringing = t < 2.45 && (t < 1.0 || t >= 1.4);
  const shake = ringing ? Math.sin(frame * 1.9) * 9 : 0;
  const reveal = interpolate(t, [2.25, 3.05], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const endCard = interpolate(t, [46.6, 47.4], [0, 1], clamp);
  const sec = Math.max(0, Math.min(40, Math.floor(t - 3.0)));
  const timer = `00:${String(sec).padStart(2, "0")}`;

  // ----- workflow nodes
  const glass = (n: N, state: string): React.CSSProperties => ({
    ...glassBase,
    position: "absolute", left: n.x - n.w / 2, top: n.y - n.h / 2, width: n.w, height: n.h, boxSizing: "border-box", borderRadius: 28,
    padding: n.h < 140 ? "14px 20px" : "18px 24px",
    background: state === "idle" ? "linear-gradient(150deg, rgba(255,255,255,.07), rgba(255,255,255,.02))" : glassBase.background,
    border: state === "active" ? "1.5px solid rgba(59,155,255,.55)" : state === "idle" ? "1.5px solid rgba(255,255,255,.10)" : "1.5px solid rgba(255,255,255,.18)",
    boxShadow: (state === "active" ? "0 0 24px rgba(59,155,255,.18), " : "") + "0 16px 44px rgba(0,0,0,.45), inset 0 1.5px 0 rgba(255,255,255,.20)",
    opacity: state === "idle" ? 0.78 : 1, display: "flex", flexDirection: "column", gap: 5,
  });

  const nodeEl = (n: N) => {
    const mi = MAIN.indexOf(n);
    const isMain = mi >= 0;
    const active = isMain && mi === activeIdx;
    const done = isMain ? t >= (n.e as number) : n.zap !== undefined ? t >= n.zap + 0.5 : t >= pulseOf(n.id) + 0.25;
    const zapLit = n.zap !== undefined && t >= n.zap;
    const dimlit = n.kind === "dim" && t >= pulseOf(n.id);
    const state = active ? "active" : done || zapLit ? "done" : dimlit ? "dimlit" : "idle";
    const col = n.color;
    const pop = isMain ? spring({ frame: frame - (n.s as number) * fps, fps, config: { damping: 11, stiffness: 150 } }) : 1;
    const sc = active ? 1 + 0.04 * Math.min(1.2, pop) : 1;
    const fl = n.kind === "dim" || n.zap !== undefined ? Math.sin(frame * 0.04 + n.x) * 3 : 0;
    const chipOn = n.chip !== undefined && t >= (n.chipT as number);
    const chipS = n.chip ? spring({ frame: frame - (n.chipT as number) * fps, fps, config: { damping: 10, stiffness: 170 } }) : 0;
    const small = n.h < 140;
    const colored = state !== "idle";
    const titleSize = small ? 23 : isMain ? 33 : 25;
    const speaking = active && turn;
    const zapT = n.zap !== undefined ? n.zap : n.kind === "tool" && n.chipT ? n.chipT : undefined;
    const zapP = zapT !== undefined ? interpolate(t, [zapT, zapT + 0.9], [0, 1], clamp) : 0;
    return (
      <div key={n.id} style={{ ...glass(n, state), transform: `translateY(${fl}px) scale(${sc})` }}>
        {active && <div style={{ position: "absolute", inset: -3, borderRadius: 31, padding: 4, boxSizing: "border-box", background: `conic-gradient(from ${frame * 8}deg, ${BLUE}00 0deg, ${BLUE}00 200deg, ${BLUE}ee 330deg, #cfe6ff 360deg)`, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude", pointerEvents: "none" }} />}
        {zapT !== undefined && zapP > 0 && zapP < 1 && <div style={{ position: "absolute", inset: 0, borderRadius: 28, border: `3px solid ${GREEN}`, transform: `scale(${1 + zapP * 0.35})`, opacity: 1 - zapP, pointerEvents: "none" }} />}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ width: small ? 36 : 46, height: small ? 36 : 46, borderRadius: 24, background: active ? col : colored ? col + "30" : "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center", transform: n.id === "n0" && t < 3.2 ? `rotate(${shake}deg)` : "none" }}>
              <Icon k={n.icon} c={active ? "#0b1620" : colored ? col : "#7d8a82"} s={small ? 20 : 26} />
            </div>
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 14, letterSpacing: 2.2, color: colored ? col : "#7d8a82" }}>{n.tag}</div>
          </div>
          {isMain && done && (
            <div style={{ width: 32, height: 32, borderRadius: 16, background: col, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${spring({ frame: frame - (n.e as number) * fps, fps, config: { damping: 9 } })})` }}>
              <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#0b1620" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          )}
          {n.zap !== undefined && zapLit && <div style={{ width: 26, height: 26, borderRadius: 13, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${spring({ frame: frame - (n.zap + 0.4) * fps, fps, config: { damping: 9 } })})` }}><svg width="15" height="15" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#0b1620" strokeWidth="3.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
        </div>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: titleSize, lineHeight: 1.08, color: MINT, marginTop: 2 }}>{n.title}</div>
        <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: small ? 16 : isMain ? 19 : 17, color: "#B4C2B9" }}>{n.sub}</div>
        {isMain && (
          <div style={{ marginTop: "auto", minHeight: 40, display: "flex", alignItems: "center", gap: 12 }}>
            {active && (n.kind === "speak" || n.kind === "decision") && (
              <Wave who={turn?.who ?? "m"} frame={frame} on={!!speaking} w={chipOn ? 90 : 160} col={turn?.who === "c" ? MIST : BLUE} />
            )}
            {active && n.kind === "tool" && !chipOn && <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 16, color: GREEN }}>Running…</div>}
            {n.chip && chipOn && (
              <div style={{ marginLeft: active && n.kind !== "tool" ? "auto" : 0, padding: "6px 15px", borderRadius: 20, background: GREEN, color: "#0E1A12", fontFamily: BODY, fontWeight: 800, fontSize: 18, transform: `scale(${Math.min(1, chipS)})`, boxShadow: "0 6px 16px rgba(127,191,142,.35)" }}>{n.chip}</div>
            )}
          </div>
        )}
      </div>
    );
  };

  const edgeEl = (e: E, i: number) => {
    const cv = CURVES[i];
    const na = NM[e.a], nb = NM[e.b];
    let a: number, b: number;
    if (e.kind === "main") { a = (na.e as number) - 0.4; b = (na.e as number) + 0.4; }
    else if (e.kind === "tool") { const z = nb.zap as number; a = z - 0.5; b = z + 0.1; }
    else { a = pulseOf(nb.kind === "dim" ? nb.id : na.id) - 0.25; b = a + 0.45; }
    const prog = interpolate(t, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
    const col = e.kind === "tool" ? GREEN : e.kind === "main" ? na.color : nb.kind === "dim" ? nb.color : na.color;
    const mid = cv.at(0.5);
    const lit = prog >= 1;
    const w = e.label ? e.label.length * 8.6 + 30 : 0;
    const pk = cv.at(prog);
    return (
      <g key={i}>
        <path d={cv.d} stroke={LINE} strokeWidth={e.kind === "main" ? 4 : 2.6} strokeDasharray={e.kind === "main" ? undefined : e.kind === "tool" ? "3 9" : "9 9"} fill="none" strokeLinecap="round" opacity={e.kind === "main" ? 0.9 : 0.75} />
        {prog > 0 && (
          <>
            <path d={cv.d} pathLength={1} stroke={col} strokeWidth={e.kind === "main" ? 12 : 8} strokeDasharray="1" strokeDashoffset={1 - prog} fill="none" strokeLinecap="round" opacity={0.16} />
            <path d={cv.d} pathLength={1} stroke={col} strokeWidth={e.kind === "main" ? 5 : 3.4} strokeDasharray="1" strokeDashoffset={1 - prog} fill="none" strokeLinecap="round" />
          </>
        )}
        <circle cx={cv.p0.x} cy={cv.p0.y} r={8} fill={prog > 0.02 ? col : "#1c231e"} stroke={prog > 0.02 ? "#fff" : "rgba(255,255,255,.45)"} strokeWidth={2.6} />
        <circle cx={cv.p3.x} cy={cv.p3.y} r={8} fill={lit ? col : "#1c231e"} stroke={lit ? "#fff" : "rgba(255,255,255,.45)"} strokeWidth={2.6} />
        {e.label && (
          <g>
            <rect x={mid.x - w / 2} y={mid.y - 17} width={w} height={34} rx={17} fill="#141a16" stroke={lit ? col : "rgba(255,255,255,.22)"} strokeWidth={1.6} />
            <text x={mid.x} y={mid.y + 6} textAnchor="middle" fontFamily="Inter" fontWeight={600} fontSize={16.5} fill={lit ? col : "#a9b8ae"}>{e.label}</text>
          </g>
        )}
        {e.kind === "main" && prog > 0 && prog < 1 && (
          <g>
            <circle cx={pk.x} cy={pk.y} r={28} fill={col} opacity={0.22} />
            <circle cx={pk.x} cy={pk.y} r={12} fill="#fff" stroke={col} strokeWidth={4} />
          </g>
        )}
      </g>
    );
  };

  // ----- conversation panel
  const all3 = TURNS.filter((x) => t >= x.t).slice(-3);
  const shown = all3.reduce((n, x) => n + x.text.length, 0) > 150 ? all3.slice(-2) : all3;
  const orderRows = [
    { k: "Type", v: "Delivery", at: 24.0 },
    { k: "Address", v: "12 Park Road", at: 27.0 },
    { k: "Ready in", v: "About 30 min", at: 33.6 },
  ];
  const voiceRow = (who: "m" | "c") => {
    const on = turn?.who === who;
    const col = who === "m" ? BLUE : MIST;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 62, height: 62, borderRadius: 31, flex: "none", background: who === "m" ? BLUE : "rgba(255,255,255,.14)", border: on ? `3px solid ${col}` : "3px solid transparent", boxShadow: on && who === "m" ? `0 0 30px ${BLUE}66` : "none", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 900, fontSize: 30, color: who === "m" ? "#0b1620" : MINT }}>{who === "m" ? "M" : "C"}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 700, fontSize: 20, color: MINT }}>
            <span>{who === "m" ? "Mia" : "Caller"}</span>
            <span style={{ fontSize: 14, letterSpacing: 2, color: on ? col : "#7d8a82" }}>{on ? (who === "m" ? "SPEAKING" : "SPEAKING") : who === "m" ? "AI AGENT" : "LISTENING"}</span>
          </div>
          <Wave who={who} frame={frame} on={on} w={300} col={col} />
        </div>
      </div>
    );
  };

  // ----- intro helpers
  const ripple = (k: number, start: number) => {
    const p = (t - start) * 0.85 - k * 0.28;
    if (p < 0 || p > 1) return null;
    return <div key={k + "_" + start} style={{ position: "absolute", width: 260, height: 260, borderRadius: 130, border: "5px solid rgba(59,155,255,.6)", transform: `scale(${1 + p * 2.6})`, opacity: (1 - p) * 0.9 }} />;
  };
  const letters = "AI Voice Agent".split("");
  const introBg = "radial-gradient(1300px 850px at 50% 40%, #1F3025 0%, #121612 62%, #0b0e0c 100%)";

  return (
    <AbsoluteFill style={{ background: "#0b0e0c", fontFamily: BODY, color: MINT, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/call.mp3")} />

      {/* INTRO */}
      <AbsoluteFill style={{ background: introBg, alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div style={{ position: "absolute", left: 560, top: 60 + Math.sin(frame / 25) * 20, width: 800, height: 520, borderRadius: 400, background: "rgba(59,155,255,.20)", filter: "blur(120px)" }} />
        <div style={{ position: "relative", width: 260, height: 260, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 50 }}>
          {[0, 1, 2].map((k) => ripple(k, 0.0))}
          {[0, 1, 2].map((k) => ripple(k, 1.4))}
          <div style={{ width: 230, height: 230, borderRadius: 115, background: "linear-gradient(145deg,#6DB6FF,#2F7FE8)", boxShadow: "0 24px 70px rgba(47,127,232,.55), inset 0 3px 0 rgba(255,255,255,.55), inset 0 -10px 24px rgba(0,30,80,.35)", display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${shake}deg) scale(${spring({ frame, fps, config: { damping: 9, stiffness: 120 } })})` }}>
            <svg width="130" height="130" viewBox="0 0 24 24"><path fill="#fff" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>
          </div>
        </div>
        <div style={{ display: "flex", fontFamily: HEAD, fontWeight: 900, fontSize: 160, letterSpacing: -4, color: MINT, lineHeight: 1 }}>
          {letters.map((ch, i) => {
            const p = spring({ frame: frame - (0.2 + i * 0.045) * fps, fps, config: { damping: 13, stiffness: 150 } });
            return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${(1 - p) * 90}px)`, opacity: Math.min(1, p * 1.4) }}>{ch}</span>;
          })}
        </div>
        <div style={{ marginTop: 34, transform: `rotate(-3deg) scale(${interpolate(spring({ frame: frame - 1.0 * fps, fps, config: { damping: 8, stiffness: 160 } }), [0, 1], [2.4, 1])})`, opacity: interpolate(t, [1.0, 1.12], [0, 1], clamp) }}>
          <div style={{ padding: "10px 52px", borderRadius: 60, background: `linear-gradient(90deg,${BLUE},${BLUE2})`, fontFamily: BODY, fontWeight: 800, fontSize: 64, letterSpacing: 12, color: "#fff", boxShadow: "0 16px 44px rgba(59,155,255,.45)" }}>DEMO</div>
        </div>
      </AbsoluteFill>

      {/* MAIN SCREEN */}
      <AbsoluteFill style={{ clipPath: `circle(${reveal * 1500}px at 50% 50%)`, background: "radial-gradient(1500px 900px at 35% 45%, #1A241C 0%, #121612 70%)" }}>
        {/* workflow area */}
        <div style={{ position: "absolute", left: 0, top: 0, width: AREA_W, height: 1080, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 120 + Math.sin(frame / 90) * 60, top: 80, width: 560, height: 480, borderRadius: 280, background: "rgba(59,155,255,.16)", filter: "blur(110px)" }} />
          <div style={{ position: "absolute", left: 640 - Math.sin(frame / 110) * 80, top: 520, width: 640, height: 460, borderRadius: 320, background: "rgba(74,107,80,.40)", filter: "blur(120px)" }} />
          <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.13) 2px, transparent 2.5px)", backgroundSize: `${60 * zoom}px ${60 * zoom}px`, backgroundPosition: `${tx}px ${ty}px` }} />
          <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `translate(${tx}px, ${ty}px) scale(${zoom})`, transformOrigin: "0 0" }}>
            <svg style={{ position: "absolute", left: -600, top: -300, overflow: "visible" }} width={7000} height={1800}>
              <g transform="translate(600,300)">{EDGES.map(edgeEl)}</g>
            </svg>
            {NODES.map(nodeEl)}
          </div>
          <div style={{ position: "absolute", left: 36, top: 30, display: "flex", alignItems: "center", gap: 14, padding: "10px 24px 10px 12px", borderRadius: 50, ...glassBase }}>
            <div style={{ width: 42, height: 42, borderRadius: 13, background: `linear-gradient(135deg,${BLUE},${BLUE2})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 900, fontSize: 25, color: "#fff" }}>O</div>
            <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 25 }}>Ovenlark Pizza <span style={{ fontFamily: BODY, fontWeight: 500, fontSize: 18, color: SUBT }}>· AI Voice Agent flow</span></div>
          </div>
          {t >= 44.6 && t < 46.8 && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 50, color: MINT, opacity: interpolate(t, [44.8, 45.4, 46.2, 46.8], [0, 1, 1, 0], clamp) }}>
              Plus a path for <span style={{ color: BLUE }}>every other scenario</span>
            </div>
          )}
        </div>

        {/* conversation panel (30%) */}
        <div style={{ position: "absolute", left: AREA_W + 8, top: 24, width: 1920 - AREA_W - 8 - 28, height: 1032, ...glassBase, borderRadius: 34, padding: 26, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 3, color: SUBT }}>CONVERSATION</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 16px", borderRadius: 30, background: "rgba(255,255,255,.08)", fontFamily: BODY, fontWeight: 700, fontSize: 18 }}>
              <div style={{ width: 11, height: 11, borderRadius: 6, background: t >= 43.4 ? "#7d8a82" : GREEN, boxShadow: t >= 43.4 ? "none" : `0 0 0 ${2 + 3 * Math.sin(frame * 0.3)}px rgba(127,191,142,.3)` }} />
              {t < 3 ? "Ringing…" : t >= 43.4 ? "Ended" : "Live"} <span style={{ color: SUBT }}>{timer}</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{voiceRow("m")}{voiceRow("c")}</div>
          <div style={{ height: 1.5, background: "rgba(255,255,255,.1)" }} />
          <div style={{ height: 292, display: "flex", flexDirection: "column", gap: 10, justifyContent: "flex-end", overflow: "hidden" }}>
            {shown.map((x) => {
              const p = Math.min(1, (t - x.t) / (x.d * 0.85)); const isM = x.who === "m";
              const al = interpolate(t - x.t, [0, 0.25], [0, 1], clamp);
              return (
                <div key={x.t} style={{ alignSelf: isM ? "flex-start" : "flex-end", maxWidth: 420, opacity: al, transform: `translateY(${(1 - al) * 12}px)` }}>
                  <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 13, letterSpacing: 2, marginBottom: 4, color: isM ? BLUE : SUBT, textAlign: isM ? "left" : "right" }}>{isM ? "MIA" : "CALLER"}</div>
                  <div style={{ padding: "11px 17px", borderRadius: 18, fontFamily: BODY, fontWeight: 600, fontSize: 21, lineHeight: 1.3, color: MINT, background: isM ? "rgba(59,155,255,.18)" : "rgba(255,255,255,.09)", border: isM ? "1.5px solid rgba(59,155,255,.45)" : "1.5px solid rgba(255,255,255,.14)" }}>{x.text.slice(0, Math.ceil(x.text.length * p))}</div>
                </div>
              );
            })}
          </div>
          <div style={{ height: 1.5, background: "rgba(255,255,255,.1)" }} />
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 3, color: SUBT }}>MENU</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {MENU.map((m) => {
              const on = m.hit !== undefined && t >= m.hit;
              const sp = m.hit !== undefined ? spring({ frame: frame - m.hit * fps, fps, config: { damping: 11 } }) : 0;
              return (
                <div key={m.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 14px", borderRadius: 12, background: on ? "rgba(59,155,255,.20)" : "rgba(255,255,255,.04)", border: on ? "1.5px solid rgba(59,155,255,.6)" : "1.5px solid transparent", transform: on ? `scale(${1 + 0.02 * Math.min(1, sp)})` : "none" }}>
                  <div style={{ fontFamily: BODY, fontWeight: on ? 700 : 600, fontSize: 19, color: on ? MINT : "#B4C2B9" }}>{m.name} <span style={{ fontWeight: 500, fontSize: 15, color: SUBT }}>· {m.note}</span></div>
                  {on && <div style={{ padding: "2px 12px", borderRadius: 12, background: BLUE, color: "#0b1620", fontFamily: BODY, fontWeight: 800, fontSize: 16, transform: `scale(${Math.min(1, sp)})` }}>×1</div>}
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: "auto", padding: "14px 16px", borderRadius: 18, background: "rgba(255,255,255,.06)", border: "1.5px solid rgba(255,255,255,.1)", display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 800, fontSize: 14, letterSpacing: 2.5, color: SUBT }}><span>ORDER #1042</span>
              <span style={{ display: "flex", gap: 8 }}>
                {[{ l: "Kitchen", at: 40.6 }, { l: "SMS", at: 42.6 }].map((c) => t >= c.at ? <span key={c.l} style={{ padding: "2px 11px", borderRadius: 11, background: GREEN, color: "#0E1A12", letterSpacing: 0, fontSize: 14 }}>{c.l} ✓</span> : null)}
              </span></div>
            {orderRows.map((r) => (
              <div key={r.k} style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontSize: 19, fontWeight: 600, opacity: t >= r.at ? 1 : 0.28 }}>
                <span style={{ color: SUBT }}>{r.k}</span><span style={{ color: MINT }}>{t >= r.at ? r.v : "…"}</span>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>

      {/* END CARD */}
      <AbsoluteFill style={{ opacity: endCard, background: introBg, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 6 }}>
        <div style={{ position: "absolute", left: 560, top: 140, width: 800, height: 520, borderRadius: 400, background: "rgba(59,155,255,.18)", filter: "blur(120px)" }} />
        <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 900, fontSize: 124, color: MINT, letterSpacing: -3, transform: `translateY(${(1 - endCard) * 30}px)` }}>Answers every call.</div>
        <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 900, fontSize: 124, letterSpacing: -3, color: BLUE, transform: `translateY(${(1 - endCard) * 40}px)` }}>Day or night.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
