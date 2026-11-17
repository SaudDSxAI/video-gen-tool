import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Rig } from "./Rig";
import { ChipScene, ChipState, PATH_ENC, PATH_TIM, BLOCKS, PAD, ORANGE, YEL, BLU } from "./ChipScene";
import { W, H, FPS, BG, V, FONT, HF, MF, loadFonts, prog, eo, eb, mix, clamp } from "./common";
import { HOOK_END, LAND, WIRE0, WIRE1, RUN0, ENC0, ENC1, POLL0, POLL1, ZOOM0, INT0, PRIO0, END0, TOTAL_END, TOTAL_REAL, tmap, tinv, T_RUN, T_HOOK, FULL0, FULL1, wheelAngleT, pulseCount, VOICE0 } from "./timeline";
import { MOTOR } from "./layout";
import { WIRES } from "./layout";
import { LIB } from "../ha_p2/sfx_lib";

const FOV = 26;
const CARD = "rgba(14,16,20,0.92)";
const GREY = "#8E939B";

/* ------------------------------------------------------------------ cameras */
type K = { t: number; p: V; l: V };
const FAR: Omit<K, "t"> = { p: [0, 1280, 380], l: [0, 0, -80] };
const ENC_P: V = [MOTOR.x - 74.3, 38, MOTOR.z];
const SUPCAM = { p: [88, 236, -40] as V, l: [108, 12, -226] as V };
const ENCCAM = { p: [ENC_P[0] - 80, 38 + 50, ENC_P[2] + 78] as V, l: [ENC_P[0] + 6, 38 + 1, ENC_P[2] - 1] as V };
const MAIN_KEYS: K[] = [
  { t: 0, p: [70, 150, -80], l: [-55, 38, -190] },
  { t: 1.7, p: [95, 175, -70], l: [-55, 38, -190] },
  { t: 3.2, ...FAR },
  { t: 6.7, ...FAR },
  { t: 7.3, ...SUPCAM },
  { t: 7.9, ...SUPCAM },
  { t: ENC0, ...ENCCAM },
  { t: ENC1, ...ENCCAM },
  { t: 13.3, p: [-235, 105, -75], l: [-150, 34, -186] },
  { t: 14.6, p: [-235, 105, -75], l: [-150, 34, -186] },
  { t: 15.6, p: [-30, 330, 150], l: [-8, 10, 32] },
  { t: 17.0, p: [-30, 330, 150], l: [-8, 10, 32] },
  { t: POLL0, p: [0, 1532, 296], l: [0, 0, -262] },
  { t: ZOOM0, p: [0, 1532, 296], l: [0, 0, -262] },
  { t: ZOOM0 + 1.8, p: [-8, 150, 95], l: [-8, 12, 41] },
  { t: ZOOM0 + 2.8, p: [-8, 110, 70], l: [-8, 12, 41] },
  { t: 49.8, p: [-8, 110, 70], l: [-8, 12, 41] },
  { t: 50.8, p: [0, 1532, 296], l: [0, 0, -262] },
  { t: 60, p: [0, 1532, 296], l: [0, 0, -262] },
];
const DIECAM = { p: [0, 205, 78] as V, l: [0, 3.5, 34] as V };
const PRIOCAM = { p: [0, 346, 75] as V, l: [0, 3.5, 22.8] as V };
const CHIP_KEYS: K[] = [
  { t: 28.6, p: [0, 820, 460], l: [0, 0, 40] },
  { t: 30.6, p: [0, 760, 420], l: [0, 0, 40] },
  { t: 32.3, ...DIECAM },
  { t: 43.4, ...DIECAM },
  { t: 44.4, ...PRIOCAM },
  { t: 60, ...PRIOCAM },
];
const camAt = (keys: K[], t: number) => {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1]; const p = eo(prog(t, a.t, b.t));
  const lerp = (x: V, y: V): V => [mix(x[0], y[0], p), mix(x[1], y[1], p), mix(x[2], y[2], p)];
  return { p: lerp(a.p, b.p), l: lerp(a.l, b.l) };
};
const project = (cam: { p: V; l: V }, v: V) => {
  const c = new THREE.PerspectiveCamera(FOV, W / H, 1, 4000); c.position.set(...cam.p); c.lookAt(...cam.l); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const q = new THREE.Vector3(...v).project(c); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H] as const;
};

/* ------------------------------------------------------------------ ui bits */
const Pill: React.FC<{ x: number; y: number; o: number; text: string; sub?: string; col: string; size?: number }> = ({ x, y, o, text, sub, col, size = 30 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, 0)", opacity: o, whiteSpace: "nowrap" }}>
    <div style={{ background: "rgba(14,16,20,0.9)", borderRadius: 12, padding: "3px 14px", borderBottom: `5px solid ${col}`, textAlign: "center" }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: size, color: "#fff", letterSpacing: 1, lineHeight: 1.15 }}>{text}</div>
      {sub ? <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: size * 0.7, color: col, lineHeight: 1.1 }}>{sub}</div> : null}
    </div>
  </div>
);
const BANNERS: { a: number; b: number; t1: string; t2?: string; c2?: string }[] = [
  { a: 0.5, b: 3.2, t1: "HOW DOES AN ESP32", t2: "COUNT EVERY TURN?", c2: "#FF8A1F" },
  { a: 3.9, b: 5.2, t1: "THE SETUP", t2: "motor · driver · ESP32", c2: "#C9CED6" },
  { a: 5.3, b: 7.1, t1: "ALL WIRED", t2: "power · control · encoder", c2: "#F2C230" },
  { a: 7.2, b: 8.6, t1: "POWER ON", t2: "flip the switch · the motor starts", c2: "#4FD17E" },
  { a: 8.7, b: ENC1 + 0.4, t1: "THE ENCODER", t2: "a magnet passes two sensors", c2: "#F2C230" },
  { a: 13.0, b: 17.4, t1: "EVERY TURN", t2: "SENDS PULSES TO THE ESP32", c2: "#F2C230" },
  { a: POLL0, b: POLL1 - 0.2, t1: "THE WRONG WAY", t2: "POLLING", c2: "#FF5A4D" },
  { a: ZOOM0 + 0.2, b: 31.8, t1: "INSIDE THE ESP32", t2: "the interrupt system", c2: "#FF8A1F" },
  { a: 32.0, b: PRIO0 - 0.3, t1: "THE RIGHT WAY", t2: "INTERRUPT", c2: "#FF8A1F" },
  { a: PRIO0, b: END0 - 0.3, t1: "TWO AT ONCE?", t2: "PRIORITY DECIDES", c2: "#FF8A1F" },
];
const Banner: React.FC<{ t: number }> = ({ t }) => (
  <>{BANNERS.map((b, i) => {
    const p = eb(prog(t, b.a, b.a + 0.4)), o = 1 - prog(t, b.b - 0.35, b.b); if (p <= 0 || o <= 0) return null;
    return (
      <div key={i} style={{ position: "absolute", left: 40, right: 40, top: 150, textAlign: "center", opacity: Math.min(1, p) * o, transform: `translateY(${(1 - Math.min(1, p)) * 30}px)` }}>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 96, color: "#fff", letterSpacing: 2, lineHeight: 1, textShadow: "0 6px 30px #000" }}>{b.t1}</div>
        {b.t2 && <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 70, color: b.c2 ?? "#fff", letterSpacing: 3, lineHeight: 1.05, marginTop: 8, textShadow: "0 4px 24px #000" }}>{b.t2}</div>}
      </div>);
  })}</>
);

/* ------------------------------------------------------------------ polling story (example numbers) */
const NP = 24;
const pT = (i: number) => POLL0 + 0.5 + i * 0.36;
const GAP: [number, number] = [POLL0 + 2.7, POLL0 + 6.0];
const CHECKS = (() => { const a: number[] = []; for (let j = 0; j < 14; j++) { const c = POLL0 + 0.6 + 0.72 * j; if (c > GAP[0] && c < GAP[1]) continue; a.push(c); } return a; })();
const counted = (i: number) => CHECKS.some((c) => c - pT(i) > 0 && c - pT(i) <= 0.14);
const PollCard: React.FC<{ t: number }> = ({ t }) => {
  const a = eb(prog(t, POLL0 + 0.1, POLL0 + 0.6)), o = a * (1 - prog(t, POLL1 - 0.45, POLL1)); if (o <= 0) return null;
  const X0 = 80, X1 = 980, NOW = 900, PXS = 240;
  const xAt = (te: number) => NOW - (t - te) * PXS;
  const vis = (x: number) => x > X0 + 4 && x < NOW + 4;
  let nPulse = 0, nCnt = 0; for (let i = 0; i < NP; i++) if (pT(i) <= t) { nPulse++; if (counted(i)) nCnt++; }
  const inGap = t > GAP[0] && t < GAP[1];
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 420, height: 650, borderRadius: 34, background: "#0E1014", opacity: o, transform: `translateY(${(1 - a) * 40}px)`, boxShadow: "0 20px 60px #000a", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 40, top: 22, fontFamily: HF, fontWeight: 700, fontSize: 60, color: "#fff", letterSpacing: 2 }}>“DID A NEW PULSE ARRIVE?”</div>
      <div style={{ position: "absolute", left: 40, top: 92, fontFamily: FONT, fontWeight: 500, fontSize: 30, color: "#C9CED6" }}>it only looks now and then</div>
      {/* lane */}
      <div style={{ position: "absolute", left: X0 - 40, top: 300, width: X1 - X0 + 40 + 0, height: 100, background: "#23262C", borderRadius: 14, overflow: "hidden" }}>
        {(() => { const gx0 = xAt(GAP[0]) - (X0 - 40), gx1 = Math.min(xAt(GAP[1]), NOW) - (X0 - 40);
          return <div style={{ position: "absolute", left: Math.max(0, gx0), width: Math.max(0, gx1 - Math.max(0, gx0)), top: 0, bottom: 0, background: "repeating-linear-gradient(45deg,#3A3E46,#3A3E46 14px,#2B2E35 14px,#2B2E35 28px)" }} />; })()}
        {CHECKS.map((c, i) => vis(xAt(c)) && <div key={i} style={{ position: "absolute", left: xAt(c) - (X0 - 40) - 3, top: 10, width: 6, height: 80, background: ORANGE, borderRadius: 3 }} />)}
      </div>
      {!inGap && <div style={{ position: "absolute", left: 40, right: 40, top: 410, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 28, color: "#C9CED6" }}><span style={{ color: "#FF8A1F" }}>|</span> the CPU looks · <span style={{ color: "#4FD17E" }}>▼</span> caught · <span style={{ color: "#FF4B3C" }}>✕</span> missed</div>}
      {inGap && <div style={{ position: "absolute", left: 40, right: 40, top: 405, textAlign: "center", fontFamily: HF, fontWeight: 700, fontSize: 54, color: "#FF8A1F", letterSpacing: 2 }}>BUSY WITH OTHER WORK · NOT LOOKING</div>}
      {/* pulses */}
      {Array.from({ length: NP }, (_, i) => { const x = xAt(pT(i)); if (!vis(x) || pT(i) > t) return null; const ok = counted(i); const col = ok ? "#4FD17E" : "#FF4B3C";
        return <div key={i} style={{ position: "absolute", left: x - (X0 - 40) + 40 - 16 + 0, top: 232, width: 32, textAlign: "center", fontFamily: HF, fontWeight: 700, fontSize: 44, color: col, lineHeight: 1 }}>{ok ? "▼" : "✕"}</div>; })}
      <div style={{ position: "absolute", left: 40, top: 208, fontFamily: FONT, fontWeight: 600, fontSize: 24, color: "#C9CED6" }}>pulses from the encoder</div>
      {/* counters */}
      <div style={{ position: "absolute", left: 40, right: 40, top: 470, display: "flex", justifyContent: "space-between" }}>
        <div><div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "#C9CED6" }}>REAL PULSES</div><div style={{ fontFamily: HF, fontWeight: 700, fontSize: 92, color: YEL, lineHeight: 1 }}>{nPulse}</div></div>
        <div style={{ textAlign: "center" }}><div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "#C9CED6" }}>MISSED</div><div style={{ fontFamily: HF, fontWeight: 700, fontSize: 92, color: nPulse - nCnt > 0 ? "#FF4B3C" : "#7E838B", lineHeight: 1 }}>{nPulse - nCnt}</div></div>
        <div style={{ textAlign: "right" }}><div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "#C9CED6" }}>CPU COUNTED</div><div style={{ fontFamily: HF, fontWeight: 700, fontSize: 92, color: "#fff", lineHeight: 1 }}>{nCnt}</div></div>
      </div>
      <div style={{ position: "absolute", right: 40, bottom: 10, fontFamily: FONT, fontWeight: 500, fontSize: 22, color: "#7E838B" }}>example numbers</div>
    </div>
  );
};

/* ------------------------------------------------------------------ interrupt story */
type Cyc = { s: number; D: number; n: number };
const CYC: Cyc[] = [{ s: 33.6, D: 3.8, n: 1 }, { s: 37.7, D: 2.2, n: 2 }, { s: 40.3, D: 0.95, n: 3 }, { s: 41.35, D: 0.95, n: 4 }, { s: 42.4, D: 0.95, n: 5 }];
const SEGS = [
  { a: 0, b: 0.5, name: "MAIN JOB", col: "#5B6470", say: "Core 1 runs the main job" },
  { a: 0.5, b: 0.62, name: "SAVE", col: "#B38A2F", say: "pause · state saved" },
  { a: 0.62, b: 0.8, name: "ISR", col: ORANGE, say: "ISR runs: count++" },
  { a: 0.8, b: 0.9, name: "RESTORE", col: "#B38A2F", say: "state restored" },
  { a: 0.9, b: 1.0, name: "MAIN JOB", col: "#5B6470", say: "main job continues" },
];
const PR = { s: 45.0, tEnd: 46.4, tOn: 47.0, tEnd2: 47.8 };      // priority demo
const PSEGS = [ // lane for the priority demo (absolute seconds)
  { a: PR.s - 1.2, b: PR.tEnd, name: "MAIN JOB", col: "#5B6470" },
  { a: PR.tEnd, b: PR.tEnd + 0.2, name: "SAVE", col: "#B38A2F" },
  { a: PR.tEnd + 0.2, b: 47.1, name: "TIMER ISR", col: BLU },
  { a: 47.1, b: 47.85, name: "", col: "#2B2E35" },
  { a: 47.85, b: 48.55, name: "ENCODER ISR", col: ORANGE },
  { a: 48.55, b: 48.8, name: "RESTORE", col: "#B38A2F" },
  { a: 48.8, b: 49.6, name: "MAIN JOB", col: "#5B6470" },
];
const cycAt = (t: number) => CYC.find((c) => t >= c.s - 0.1 && t < c.s + c.D + 0.15) ?? null;
const countAt = (t: number) => CYC.filter((c) => t >= c.s + 0.72 * c.D).length;
const Lane: React.FC<{ t: number }> = ({ t }) => {
  const a = eb(prog(t, INT0 + 0.9, INT0 + 1.4)), o = a * (1 - prog(t, 43.5, 43.9)); const c = cycAt(t);
  if (o <= 0) return null;
  const u = c ? clamp((t - c.s) / c.D) : 0; const seg = SEGS.find((s) => u >= s.a && u < s.b) ?? SEGS[4];
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1380, height: 330, borderRadius: 30, background: CARD, opacity: o, transform: `translateY(${(1 - a) * 40}px)`, boxShadow: "0 20px 60px #000a" }}>
      <div style={{ position: "absolute", left: 36, top: 18, fontFamily: HF, fontWeight: 700, fontSize: 46, color: "#fff", letterSpacing: 2 }}>CORE 1 · WHAT HAPPENS</div>
      <div style={{ position: "absolute", left: 36, right: 36, top: 100, height: 84, display: "flex", borderRadius: 14, overflow: "hidden", gap: 3 }}>
        {SEGS.map((s, i) => { const act = s === seg && c; return <div key={i} style={{ flex: `${s.b - s.a} 0 0`, background: s.col, opacity: act ? 1 : 0.38, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HF, fontWeight: 700, fontSize: 30, color: "#fff", letterSpacing: 1 }}>{s.b - s.a > 0.15 ? s.name : ""}</div>; })}
      </div>
      {c && <div style={{ position: "absolute", left: 36 + (u * (W - 80 - 72)), top: 90, width: 6, height: 104, background: "#fff", borderRadius: 3, boxShadow: "0 0 12px #fff" }} />}
      <div style={{ position: "absolute", left: 36, right: 36, top: 214, textAlign: "center", fontFamily: HF, fontWeight: 700, fontSize: 58, color: c ? (seg.name === "ISR" ? "#FF8A1F" : "#fff") : "#7E838B", letterSpacing: 1 }}>{c ? seg.say : ""}</div>
    </div>
  );
};
const CountChip: React.FC<{ t: number }> = ({ t }) => {
  const a = eb(prog(t, INT0 + 0.9, INT0 + 1.4)), o = a * (1 - prog(t, 43.5, 43.9)); if (o <= 0) return null; const n = countAt(t);
  return (
    <div style={{ position: "absolute", right: 40, top: 338, opacity: o, background: CARD, borderRadius: 22, padding: "4px 26px", borderBottom: `7px solid ${ORANGE}`, textAlign: "center" }}>
      <div style={{ fontFamily: MF, fontWeight: 500, fontSize: 28, color: "#C9CED6" }}>volatile int count</div>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 78, color: "#fff", lineHeight: 1 }}>{n}</div>
      <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "#4FD17E" }}>real {CYC.filter((c) => t >= c.s).length} · missed 0</div>
    </div>
  );
};
const PrioCards: React.FC<{ t: number }> = ({ t }) => {
  const a = eb(prog(t, PRIO0 + 0.3, PRIO0 + 0.9)), o = a * (1 - prog(t, 49.9, 50.3)); if (o <= 0) return null;
  const swap = eo(prog(t, 46.0, 46.5));       // timer card moves to the top slot
  const card = (txt: string, lvl: number, col: string, y: number, hi: boolean) => (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, height: 100, borderRadius: 22, background: CARD, borderLeft: `18px solid ${col}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", boxShadow: hi ? `0 0 40px ${col}88` : "0 10px 30px #0008" }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 54, color: "#fff", letterSpacing: 2 }}>{txt}</div>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 54, color: col }}>LEVEL {lvl}</div>
    </div>);
  const y1 = mix(505, 392, swap), y2 = mix(392, 505, swap);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o, transform: `translateY(${(1 - a) * 30}px)` }}>
      {card("ENCODER PULSE", 1, YEL, y1 + 0, swap > 0.5 ? false : false)}
      {card("TIMER", 3, BLU, y2, swap > 0.5)}
      <div style={{ position: "absolute", left: 60, right: 60, top: 612, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 28, color: "#C9CED6" }}>priority levels 1 to 7 · 7 is the highest · example levels</div>
      {swap > 0.5 && <div style={{ position: "absolute", left: 60, right: 60, top: 642, textAlign: "center", fontFamily: HF, fontWeight: 700, fontSize: 58, color: "#FF8A1F", letterSpacing: 2 }}>THE LEVEL DECIDES WHO GOES FIRST</div>}
    </div>
  );
};
const PrioLane: React.FC<{ t: number }> = ({ t }) => {
  const a = eb(prog(t, PRIO0 + 0.8, PRIO0 + 1.3)), o = a * (1 - prog(t, 49.9, 50.3)); if (o <= 0) return null;
  const t0 = PSEGS[0].a, t1 = PSEGS[PSEGS.length - 1].b; const u = clamp((t - t0) / (t1 - t0));
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1380, height: 300, borderRadius: 30, background: CARD, opacity: o, transform: `translateY(${(1 - a) * 40}px)` }}>
      <div style={{ position: "absolute", left: 36, top: 18, fontFamily: HF, fontWeight: 700, fontSize: 46, color: "#fff", letterSpacing: 2 }}>CORE 1 · WHO RUNS FIRST</div>
      <div style={{ position: "absolute", left: 36, right: 36, top: 100, height: 100, display: "flex", borderRadius: 14, overflow: "hidden", gap: 3 }}>
        {PSEGS.map((s, i) => <div key={i} style={{ flex: `${s.b - s.a} 0 0`, background: s.col, opacity: t >= s.a ? 1 : 0.35, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HF, fontWeight: 700, fontSize: 28, color: "#fff", textAlign: "center", lineHeight: 1 }}>{s.b - s.a > 0.45 ? s.name : ""}</div>)}
      </div>
      <div style={{ position: "absolute", left: 36 + u * (W - 80 - 72), top: 90, width: 6, height: 120, background: "#fff", borderRadius: 3, boxShadow: "0 0 12px #fff" }} />
      <div style={{ position: "absolute", left: 36, right: 36, top: 224, textAlign: "center", fontFamily: HF, fontWeight: 700, fontSize: 52, color: "#fff" }}>{t < PR.tEnd ? "both are waiting…" : t < 47.85 ? "timer (level 3) first" : t < 48.55 ? "then the encoder pulse (level 1)" : "nothing is lost"}</div>
    </div>
  );
};
const EndCards: React.FC<{ t: number }> = ({ t }) => {
  const items = [
    { a: END0, b: END0 + 1.5, big: "KEEP IT SHORT", sub: "short interrupt functions", col: ORANGE },
    { a: END0 + 1.5, b: END0 + 3.0, big: "IRAM_ATTR", sub: "internal RAM, when required", col: "#FF8A1F" },
    { a: END0 + 3.0, b: END0 + 4.4, big: "volatile", sub: "for variables shared with the main code", col: YEL },
  ];
  const q = eb(prog(t, END0 + 4.5, END0 + 5.0));
  return (
    <>
      {items.map((it, i) => { const p = eb(prog(t, it.a, it.a + 0.35)), o = 1 - prog(t, it.b - 0.25, it.b); if (p <= 0 || o <= 0) return null;
        return (<div key={i} style={{ position: "absolute", left: 60, right: 60, top: 520, borderRadius: 30, background: CARD, borderLeft: `20px solid ${it.col}`, padding: "30px 40px", opacity: Math.min(1, p) * o, transform: `translateY(${(1 - Math.min(1, p)) * 40}px)`, boxShadow: "0 20px 60px #000a" }}>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 30, color: it.col }}>RULE {i + 1} OF 3</div>
          <div style={{ fontFamily: i === 0 ? HF : MF, fontWeight: 700, fontSize: i === 0 ? 92 : 84, color: "#fff", letterSpacing: i === 0 ? 2 : 0, lineHeight: 1.05, marginTop: 6 }}>{it.big}</div>
          <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 34, color: "#C9CED6", marginTop: 8 }}>{it.sub}</div>
        </div>); })}
      {q > 0 && <div style={{ position: "absolute", left: 50, right: 50, top: 470, textAlign: "center", opacity: Math.min(1, q), transform: `translateY(${(1 - Math.min(1, q)) * 40}px)` }}>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 104, color: "#fff", lineHeight: 1.02, letterSpacing: 2, textShadow: "0 6px 30px #000" }}>WHAT WOULD YOU</div>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 104, color: "#FF8A1F", lineHeight: 1.02, letterSpacing: 2, textShadow: "0 6px 30px #000" }}>COUNT WITH AN INTERRUPT?</div>
      </div>}
    </>
  );
};

/* ------------------------------------------------------------------ run counter (during the run) */
const RunCounter: React.FC<{ t: number; T: number }> = ({ t, T }) => {
  const a = prog(t, ENC0 + 0.3, ENC0 + 0.7), o = a * (1 - prog(t, ENC1 - 0.3, ENC1)) + prog(t, 13.4, 13.8) * (1 - prog(t, 17.0, 17.4)); if (o <= 0) return null; const n = pulseCount(T);
  return (<div style={{ position: "absolute", right: 50, top: 400, opacity: Math.min(1, o), background: CARD, borderRadius: 22, padding: "8px 30px", borderBottom: `7px solid ${YEL}`, textAlign: "center" }}>
    <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 28, color: "#C9CED6" }}>PULSES</div><div style={{ fontFamily: HF, fontWeight: 700, fontSize: 100, color: "#fff", lineHeight: 1 }}>{n}</div></div>);
};
const EncPills: React.FC<{ t: number; cam: { p: V; l: V } }> = ({ t, cam }) => {
  const o = prog(t, ENC0 + 0.2, ENC0 + 0.6) * (1 - prog(t, ENC1 - 0.3, ENC1)); if (o <= 0) return null;
  const mp = project(cam, [ENC_P[0] - 4, 38 + 8.5, ENC_P[2] - 7.5]);
  const sp = project(cam, [ENC_P[0] + 2.0, 38 + Math.cos((140 * Math.PI) / 180) * 9 + 5, ENC_P[2] + Math.sin((140 * Math.PI) / 180) * 9 + 4]);
  return (<><Pill x={Math.max(230, Math.min(850, mp[0] - 100))} y={mp[1] - 200} o={o} text="MAGNET" sub="turns with the shaft" col="#D64B3C" size={34} />
    <Pill x={300} y={1540} o={o} text="2 SENSORS" sub="they feel the magnet" col="#C9CED6" size={34} /></>);
};

/* ------------------------------------------------------------------ sound */
// how close the camera is to the motor (0 far .. 1 close-up): the loud motor sound and the ticks follow it
const zk = (T: number) => { const c = camAt(MAIN_KEYS, tmap(T)); const d = Math.hypot(c.p[0] - ENC_P[0], c.p[1] - ENC_P[1], c.p[2] - ENC_P[2]); return Math.pow(Math.max(0, Math.min(1, (450 - d) / (450 - 130))), 1.5); };
type S = { at: number; n: string; k: number; dur?: number };
const SFX: S[] = [];
const sn = (at: number, n: string, k = 1, dur?: number) => SFX.push({ at: tinv(at), n: "lib_" + n, k, dur });
// hook (the motor hum and the encoder ticks are separate long tracks below)
sn(HOOK_END - 0.05, "power_down_3", 0.8); sn(HOOK_END, "whoosh_hit_1", 0.9);
// build: everything lands together, every wire connects together
sn(LAND.motor, "impact_soft_2", 1.0);
sn(WIRE0 + 0.05, "ui_slide_in_3", 0.6); sn(WIRE1 - 0.05, "lock_snap_2", 0.9);
[3.9, 5.3, ENC0 + 0.2].forEach((x) => sn(x, "ui_pop_1", 0.9));
// run
sn(RUN0 - 0.12, "switch_click_4", 1.0);
// polling
sn(POLL0 + 0.05, "ui_slide_in_1", 0.8);
CHECKS.forEach((c) => sn(c, "scan_beep_1", 0.5));
for (let i = 0; i < NP; i++) if (!counted(i) && pT(i) < POLL1 - 0.5 && i % 2 === 1 && i < 9) sn(pT(i), "impact_soft_3", 0.35);
sn(GAP[0], "downlifter_1", 0.5, 1.4);
// zoom
sn(ZOOM0 + 0.2, "whoosh_hit_1", 0.9); sn(28.9, "code_whoosh_soft_1", 0.9); sn(29.6, "lock_snap_4", 0.8); sn(30.0, "ui_slide_in_1", 0.9); sn(31.3, "glass_clink_2", 0.9); sn(32.1, "ui_pop_1", 0.9);
// interrupts
CYC.forEach((c) => {
  sn(c.s + 0.02, "scan_beep_1", 0.9); sn(c.s + 0.34 * c.D, "ui_pop_3", 0.7);
  sn(c.s + 0.5 * c.D, "switch_click_4", 1.0); sn(c.s + 0.62 * c.D, "ui_pop_2", 1.0); sn(c.s + 0.9 * c.D, "switch_click_3", 0.8);
});
sn(CYC[0].s + CYC[0].D, "success_chime_2", 0.5, 0.6);
// priority
sn(PR.s, "alarm_beep_1", 0.9, 0.5); sn(PR.s + 0.2, "scan_beep_1", 0.9);
sn(46.0, "ui_pop_1", 0.9); sn(PR.tEnd, "switch_click_4", 1.0); sn(PR.tEnd + 0.2, "ui_pop_2", 1.0); sn(47.85, "ui_pop_2", 1.0); sn(48.55, "switch_click_3", 0.8);
sn(48.9, "success_chime_2", 0.7);
// end
sn(END0, "ui_pop_1", 0.9); sn(END0 + 1.5, "ui_pop_1", 0.9); sn(END0 + 3.0, "ui_pop_1", 0.9); sn(END0 + 4.5, "success_chime_2", 0.8); sn(50.5, "whoosh_hit_1", 0.8);
// motor sound (L6 style, one smooth bed with the real encoder ticks inside): starts when the power is switched on, loud only when the camera is close to the motor, much quieter when zoomed out
const MOTOR0 = T_RUN - 0.1;

/* ------------------------------------------------------------------ the video */
export const Int3: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(); const ip: any = getInputProps();
  const T = frame / FPS; const t = tmap(T);
  const mainCam = ip.cam ?? camAt(MAIN_KEYS, t);
  const chipCam = ip.ccam ?? camAt(CHIP_KEYS, t);
  const mainOp = t < 28.6 ? 1 : t < END0 - 0.5 ? (t < 29.4 ? 1 - prog(t, 28.6, 29.4) : 0) : prog(t, 50.3, 50.9);
  const chipOp = t < 28.8 ? 0 : t < 50.4 ? prog(t, 28.8, 29.4) : 1 - prog(t, 50.4, 50.9);
  const showMain = mainOp > 0.01 && !(t > 29.5 && t < 50.2), showChip = chipOp > 0.01;
  // chip scene state
  const cyc = cycAt(t); const u = cyc ? clamp((t - cyc.s) / cyc.D) : -1;
  const pulses: ChipState["pulses"] = [];
  const glow: Record<string, number> = {}; let padGlow = 0, timGlow = 0;
  const inPrio = t >= PR.s - 0.1 && t < 49.6;
  if (cyc) {
    pulses.push({ P: PATH_ENC, p: prog(u, 0.0, 0.5), col: YEL });
    padGlow = 1 - prog(u, 0.0, 0.12);
    glow.gpio = Math.max(0, 1 - Math.abs(u - 0.2) / 0.12); glow.mat = Math.max(0, 1 - Math.abs(u - 0.4) / 0.2);
    glow.cpu0 = u >= 0.5 && u < 0.9 ? (u >= 0.62 && u < 0.8 ? 1 : 0.4) : 0;
  }
  if (inPrio) {
    const pt = prog(t, PR.s, PR.tEnd);
    const pe = t < PR.tOn ? mix(0, 0.5, prog(t, PR.s, PR.s + 0.8)) : mix(0.5, 1, prog(t, PR.tOn, PR.tEnd2));
    pulses.push({ P: PATH_TIM, p: pt, col: BLU }, { P: PATH_ENC, p: pe, col: YEL });
    padGlow = 1 - prog(t, PR.s, PR.s + 0.3); timGlow = 1 - prog(t, PR.s, PR.s + 0.3);
    glow.mat = prog(t, PR.s + 0.5, PR.s + 0.8) * (1 - prog(t, PR.tEnd2, PR.tEnd2 + 0.5));
    glow.cpu0 = t >= PR.tEnd && t < 48.8 ? 1 : 0;
    glow.tim = Math.max(0, 1 - (t - PR.s) / 0.6);
  }
  const shield = 1 - eo(prog(t, 29.9, 30.9)); const pkg = 1 - eo(prog(t, 31.2, 32.0));
  const cs: ChipState = { t, shield, pkg, glow, pulses, padGlow, timGlow };
  const chipUi = t > 32.0 && t < 50.2;
  const lblO = prog(t, 32.0, 32.5) * (1 - prog(t, 49.8, 50.2));
  const dim = t > POLL0 && t < POLL1 ? 0.38 * Math.min(prog(t, POLL0, POLL0 + 0.4), 1 - prog(t, POLL1 - 0.4, POLL1)) : 0;
  const flash = Math.max(0, 1 - Math.abs(t - HOOK_END) / 0.12);
  const dots: [number, number, number, number] = [13.4, 17.4, 0.25, 0.9];
  const blockPos = (id: string): V => { const b = BLOCKS.find((x) => x.id === id)!; return [(b.x0 + b.x1) / 2, 3.5, (b.z0 + b.z1) / 2 + 28]; };
  const cpuStatus = (() => {
    if (inPrio) return t < PR.tEnd ? "RUNNING MAIN JOB" : t < PR.tEnd + 0.2 ? "SAVING STATE" : t < 47.85 ? "TIMER ISR" : t < 48.55 ? "ENCODER ISR" : t < 48.8 ? "RESTORING" : "MAIN JOB";
    if (!cyc) return "RUNNING MAIN JOB"; const s = SEGS.find((x) => u >= x.a && u < x.b) ?? SEGS[4]; return s.name === "MAIN JOB" ? (u < 0.5 ? "RUNNING MAIN JOB" : "MAIN JOB AGAIN") : s.name === "SAVE" ? "SAVING STATE" : s.name === "ISR" ? "ISR: count++" : "RESTORING";
  })();
  const cpuCol = cpuStatus.startsWith("ISR") || cpuStatus.includes("ISR") ? ORANGE : cpuStatus.includes("MAIN") ? GREY : "#E0B94E";
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, #1C2027 0%, ${BG} 72%)` }}>
      {showMain && (
        <div style={{ position: "absolute", inset: 0, opacity: mainOp }}>
          <ThreeCanvas width={W} height={H} camera={{ fov: FOV, near: 1, far: 4000, position: mainCam.p }}>
            <Rig t={t} ang={wheelAngleT(T)} cam={mainCam} dots={dots} />
          </ThreeCanvas>
        </div>
      )}
      {showChip && (
        <div style={{ position: "absolute", inset: 0, opacity: chipOp }}>
          <ThreeCanvas width={W} height={H} camera={{ fov: FOV, near: 1, far: 4000, position: chipCam.p }}>
            <ChipScene s={cs} cam={chipCam} />
          </ThreeCanvas>
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, background: `rgba(6,8,12,${dim})`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 470, background: `linear-gradient(to bottom, ${BG} 0%, ${BG} 68%, rgba(14,16,20,0) 100%)` }} />
      <Banner t={t} />
      {/* build labels */}
      {t > 4 && t < 5.5 && ([
        { n: "GEAR MOTOR + ENCODER (example)", p: [-75, 80, -190] as V, a: LAND.motor + 0.5, c: "#C9CED6" },
        { n: "MOTOR SUPPLY (example)", p: [108, 30, -228] as V, a: LAND.supply + 0.3, c: "#F2C230" },
        { n: "L298N DRIVER", p: [50, 40, -120] as V, a: LAND.l298 + 0.3, c: "#FF5A4D" },
        { n: "ESP32", p: [-8, 40, 41] as V, a: LAND.esp + 0.3, c: "#4FD17E" },
      ].map((d, i) => { const o = prog(t, d.a, d.a + 0.3) * (1 - prog(t, 5.0, 5.3)); if (o <= 0) return null; const [x, y] = project(mainCam, d.p); return <Pill key={i} x={x} y={y} o={o} text={d.n} col={d.c} size={32} />; }))}
      {WIRES.filter((w) => w.tag).map((w) => { const o = prog(t, w.t1, w.t1 + 0.25) * (1 - prog(t, 6.6, 6.95)); if (o <= 0 || t > 7.0) return null; const [x, y] = project(mainCam, w.tag!.at); return <Pill key={w.id} x={x} y={y} o={o} text={w.tag!.text} col={w.tag!.col} size={30} />; })}
      <RunCounter t={t} T={T} />
      <EncPills t={t} cam={mainCam} />
      {(() => { const o = prog(t, 7.4, 7.7) * (1 - prog(t, 8.3, 8.6)); if (o <= 0) return null; const [x, y] = project(mainCam, [130, 34, -226]); return <Pill x={x} y={y - 120} o={o} text={t < RUN0 ? "SWITCH" : "POWER ON"} sub={t < RUN0 ? "OFF" : "ON"} col={t < RUN0 ? "#FF5A4D" : "#4FD17E"} size={36} />; })()}
      {t > 13.4 && t < 17.2 && <Pill x={(() => project(mainCam, [-34, 20, 12])[0])()} y={(() => project(mainCam, [-34, 20, 12])[1])()} o={prog(t, 15.8, 16.1) * (1 - prog(t, 16.9, 17.2))} text="PULSES ARRIVE AT PIN D19" col={YEL} size={30} />}
      <PollCard t={t} />
      {/* chip labels */}
      {chipUi && lblO > 0 && BLOCKS.map((b) => null)}
      {chipUi && (
        <>
          {(() => { const [x, y] = project(chipCam, [PAD.x, 3.6, PAD.z + 27 + 1]); return <Pill x={x} y={y + 6} o={lblO} text="PIN D19" sub="encoder A" col={YEL} size={30} />; })()}
          {inPrio && (() => { const [x, y] = project(chipCam, [2, 3.6, 19.6 + 27 + 1]); return <Pill x={x - 40} y={y + 6} o={lblO} text="TIMER" col={BLU} size={30} />; })()}
          {(() => { const [x, y] = project(chipCam, blockPos("cpu0")); return <Pill x={x} y={y + 78} o={lblO} text={cpuStatus} col={cpuCol} size={30} />; })()}
          <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center", opacity: lblO * 0.85, fontFamily: FONT, fontWeight: 600, fontSize: 28, color: "#C9CED6" }}>simplified view of the inside</div>
          <CountChip t={t} />
          <Lane t={t} />
          <PrioCards t={t} />
          <PrioLane t={t} />
        </>
      )}
      {t > END0 - 0.4 && <EndCards t={t} />}
      {/* hook flash */}
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash * 0.85, pointerEvents: "none" }} />
      {/* sound */}
      <Audio src={staticFile("ha3d/music.mp3")} volume={(f) => 0.05 * interpolate(f, [0, 20, TOTAL_REAL * FPS - 60, TOTAL_REAL * FPS], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Sequence from={Math.round(MOTOR0 * FPS)}>
        <Audio src={staticFile("ha3d/sfx/int3_bed.wav")} volume={(f) => { const T2 = MOTOR0 + f / FPS; return (0.12 + 0.88 * zk(T2)) * interpolate(f, [0, 4, Math.round((TOTAL_REAL - MOTOR0) * FPS) - 30, Math.round((TOTAL_REAL - MOTOR0) * FPS)], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); }} />
      </Sequence>
      <Sequence from={Math.round(VOICE0 * FPS)}><Audio src={staticFile("ha3d/voice/int3_voice.wav")} volume={1} /></Sequence>
      {SFX.map((s, i) => {
        const L = LIB[s.n]; if (!L) return null; const len = Math.round(Math.min(s.dur ?? L.s, L.s) * FPS) + 3;
        return (
          <Sequence key={i} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={Math.max(4, len)}>
            <Audio src={staticFile(`ha3d/sfx/${s.n}.wav`)} volume={(f) => 0.6 * Math.min(1, L.v * 1.6 * s.k) * interpolate(f, [0, Math.max(1, len - 8), len], [1, 1, 0], { extrapolateRight: "clamp" })} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

// data for the Studio page map (sounds and on-screen titles with their video times)
export const MAP_DATA = () => ({ sfx: SFX.map((s) => ({ at: s.at, name: s.n.replace(/^lib_/, ""), dur: s.dur })), banners: BANNERS.map((b) => ({ a: tinv(b.a), b: tinv(b.b), t1: b.t1, t2: b.t2 })) });
