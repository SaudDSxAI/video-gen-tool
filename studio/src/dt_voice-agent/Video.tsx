import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile } from "remotion";
import { C, CAPS, CUES, FPS, K, LS, Q, TOTAL, VOICE_END, W, clamp, eb, eio, eo, lerp, prog, sf } from "./common";
import { FONT, loadFonts } from "./fonts";
import { Arrow, Bars, Ico, Pill, Pop, SH, useT } from "./Parts";

export const DT_VOICE_AGENT_TOTAL = TOTAL;
const FF: React.CSSProperties = { fontFamily: FONT };

/* ================= TIMES (all from the spoken words) ================= */
const T = {
  tChip1: K("v01", "answer"), tChip2: K("v01", "book"), tChip3: K("v01", "handle"),
  s2: LS("v02"), w2: ["but", "what", "actually", "happens", "behind", "the", "scenes"].map((w) => K("v02", w, 1, 0.05)),
  s3: LS("v03"), phones: K("v03", "phones"), ghost: K("v03", "delivery"), q: ["where", "is", "my", "order"].map((w) => K("v03", w, 1, 0.05)),
  sound: K("v04", "sound"), speech: K("v04", "speech"), writes: K("v04", "writes"),
  emb: K("v05", "embedding"), numbers: K("v05", "numbers"), searches: K("v05", "searches"), finds: K("v05", "finds"), passages5: K("v05", "passages"),
  lm: K("v06", "language"), question: K("v06", "question"), conv: K("v06", "conversation"), passages6: K("v06", "passages"), chooses: K("v06", "chooses"),
  calls: K("v07", "calls"), fetches: K("v07", "fetches"), missing: K("v07", "missing"),
  backward: K("v08", "backward"), answer: K("v08", "answer"), tts: K("v08", "text", 2), speaks: K("v08", "speaks"), natural: K("v08", "natural"),
  fast: K("v09", "fast"), smooth: K("v09", "smooth"), taking: K("v09", "taking"), stops: K("v09", "stops"), cuts: K("v09", "cuts"),
  s10: LS("v10"), eleven: K("v10", "eleven"), retell: K("v10", "retail"), vapi: K("v10", "vapi"), synth: K("v10", "synthflow"),
  create: K("v10", "create"), configure: K("v10", "configure"), launch: K("v10", "launch"), connect: K("v10", "connect"),
  s11: LS("v11"), lang11: K("v11", "language"), voice11: K("v11", "voice"), work11: K("v11", "work"),
};
const END = TOTAL / FPS;
const PIPE_OUT = T.s10 - 0.1;     // pipeline leaves here
const S1_OUT = T.s2 - 0.1;

/* sounds: natural UI pops / taps / clicks on every card, chip, arrow and transition. No piano. Whoosh only twice. */
const POPS = ["ui_pop_1", "ui_pop_2", "ui_pop_3", "ui_pop_4", "bubble_pop_1"];
let pi = 0;
const pop = (at: number, v = 0.22) => Q(at, POPS[pi++ % POPS.length], v);
const tk = (at: number, v = 0.12) => Q(at, "tick", v);
/* scene 1-2 */
Q(0.6, "ui_slide_in_3", 0.16); [T.tChip1, T.tChip2, T.tChip3].forEach((a) => pop(a));
Q(S1_OUT, "swish_fast_1", 0.2);
T.w2.forEach((a) => tk(a, 0.1));
/* scene 3 */
pop(T.phones); pop(T.q[0] - 0.2, 0.18); T.q.forEach((a) => tk(a, 0.1)); Q(T.ghost, "ui_slide_in_1", 0.14);
[0, 0.15, 0.3, 0.45].forEach((d) => tk(T.ghost + d, 0.1));
/* scene 4 */
Q(T.sound, "ui_slide_in_3", 0.15); Q(T.speech, "ui_confirm_3", 0.2); Q(T.writes, "message_send_1", 0.14); pop(T.writes + 0.1, 0.16);
/* scene 5 */
Q(T.emb - 0.7, "message_send_1", 0.13); Q(T.emb, "ui_confirm_1", 0.2); Q(T.numbers, "data_blips_1", 0.1); pop(T.numbers + 0.05, 0.16);
pop(T.searches, 0.18); Q(T.finds, "switch_click_3", 0.2); Q(T.passages5, "ui_slide_in_3", 0.14);
/* scene 6 */
Q(T.lm - 0.7, "message_send_1", 0.13); Q(T.lm, "ui_confirm_3", 0.2);
[T.question, T.conv, T.passages6].forEach((a) => pop(a, 0.2)); Q(T.chooses, "switch_click_1", 0.2);
/* scene 7 */
pop(T.calls, 0.22); Q(T.calls + 0.1, "mouse_click_1", 0.16); Q(T.fetches, "notification_ping_1", 0.18); Q(T.fetches + 0.8, "ui_pop_3", 0.16); pop(T.missing, 0.22);
/* scene 8 */
Q(T.backward, "ui_slide_in_1", 0.14); Q(T.answer, "message_send_1", 0.14); Q(T.tts, "ui_confirm_1", 0.2); pop(T.tts + 0.1, 0.16);
Q(T.speaks, "ui_slide_in_3", 0.16); Q(T.natural, "notification_ping_1", 0.2); pop(T.natural + 0.05, 0.16);
/* scene 9 */
Q(T.fast, "ui_slide_in_1", 0.14); pop(T.smooth - 0.3, 0.16); Q(T.smooth, "switch_click_3", 0.16); Q(T.taking, "switch_click_3", 0.14);
Q(T.stops, "lock_snap_1", 0.2); Q(T.cuts, "switch_click_1", 0.2);
/* scene 10 */
Q(PIPE_OUT, "swish_fast_3", 0.2); pop(T.s10 + 0.3, 0.2);
[T.eleven, T.retell, T.vapi, T.synth].forEach((a) => { pop(a, 0.22); Q(a + 0.05, "impact_soft_1", 0.14); });
[T.create, T.configure, T.launch].forEach((a) => Q(a, "ui_confirm_3", 0.18));
pop(T.connect - 0.3, 0.2); [0, 0.3, 0.6].forEach((d) => pop(T.connect + d, 0.18));
/* scene 11 */
pop(T.lang11, 0.22); pop(T.voice11, 0.22); Q(T.work11, "success_chime_1", 0.14); Q(T.work11 + 0.7, "ui_confirm_2", 0.14);

/* ================= LAYOUT ================= */
const X = 60, BW = 560, CX = X + BW / 2;
const Y = { cust: 120, b1: 370, b2: 600, b3: 890, b4: 1190 };
const H = { cust: 170, b1: 150, b2: 205, b3: 220, b4: 150 };

const Box: React.FC<{ t: number; y: number; h: number; n: number; title: string; sub?: React.ReactNode; fill: string; fg: string; ghostAt: number; at: number; children?: React.ReactNode }> = ({ t, y, h, n, title, sub, fill, fg, ghostAt, at, children }) => {
  const g = prog(t, ghostAt, ghostAt + 0.6), p = eb(prog(t, at, at + 0.4)), pa = clamp(prog(t, at, at + 0.2));
  return (
    <>
      <div style={{ position: "absolute", left: X, top: y, width: BW, height: h, borderRadius: 30, border: `4px dashed ${C.forest}`, opacity: 0.4 * g * (1 - pa), display: "flex", alignItems: "center", gap: 14, padding: "0 24px", boxSizing: "border-box", ...FF, fontWeight: 700, fontSize: 30, color: C.forest }}>
        <span style={{ width: 44, height: 44, borderRadius: 22, border: `3px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{n}</span>{title}
      </div>
      <div style={{ position: "absolute", left: X, top: y, width: BW, height: h, borderRadius: 30, border: `4px solid ${C.forest}`, background: fill, color: fg, boxShadow: SH(10), opacity: pa, transform: `scale(${lerp(0.9, 1, p)})`, boxSizing: "border-box", padding: "0 24px", ...FF }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, height: 76, marginTop: h > 160 ? 18 : (h - 76) / 2 - (sub ? 16 : 0) }}>
          <span style={{ width: 44, height: 44, borderRadius: 22, border: `3px solid ${C.forest}`, background: C.sand, color: C.forest, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, flex: "none" }}>{n}</span>
          <div style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.1 }}>{title}</div>
        </div>
        {sub && <div style={{ position: "relative", marginTop: h > 160 ? 0 : -14, fontSize: 24, fontWeight: 500, opacity: 0.95, height: 44 }}>{sub}</div>}
        {children}
      </div>
    </>
  );
};

const Chip: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", background: C.white, color: C.forest, border: `3px solid ${C.forest}`, borderRadius: 30, padding: "6px 18px", fontWeight: 700, fontSize: 24, whiteSpace: "nowrap", ...FF, ...style }}>{children}</div>
);

/** a thing that glides from (x1,y1) to (x2,y2) between a..b and then vanishes */
const Glide: React.FC<{ t: number; a: number; b: number; x1: number; y1: number; x2: number; y2: number; children: React.ReactNode; hold?: boolean }> = ({ t, a, b, x1, y1, x2, y2, children, hold }) => {
  if (t < a || (!hold && t > b + 0.15)) return null;
  const p = eio(prog(t, a, b));
  const o = hold ? 1 : 1 - prog(t, b, b + 0.15);
  return <div style={{ position: "absolute", left: lerp(x1, x2, p), top: lerp(y1, y2, p), transform: "translate(-50%,-50%)", opacity: o * clamp(prog(t, a, a + 0.1)), zIndex: 5 }}>{children}</div>;
};

/* ================= SCENE 1-2: title, chips, black box ================= */
const Intro: React.FC<{ t: number }> = ({ t }) => {
  const out = 1 - prog(t, S1_OUT, S1_OUT + 0.4);
  const rings = [0, 0.8, 1.6].map((o) => ((t + o) % 2.4) / 2.4);
  const mph = eio(prog(t, T.s2, T.s2 + 0.7));          // mic circle -> question box
  const boxOut = 1 - prog(t, T.s3 - 0.15, T.s3 + 0.3);
  const size = lerp(330, 380, mph);
  const bob = Math.sin(t * 2.2) * 6 * mph;
  const chips = [["phone", "Answer calls", T.tChip1], ["cal", "Book appointments", T.tChip2], ["chat", "Handle customer queries", T.tChip3]] as const;
  return (
    <>
      {/* title */}
      <div style={{ position: "absolute", left: 0, width: W, top: 200, textAlign: "center", opacity: out * clamp(prog(t, 0.4, 0.9)), transform: `translateY(${(1 - eo(prog(t, 0.4, 1.0))) * 40}px)`, ...FF, color: C.forest }}>
        <div style={{ fontSize: 22, letterSpacing: 8, fontWeight: 700, color: C.orange }}>HOW IT WORKS</div>
        <div style={{ fontSize: 150, fontWeight: 700, lineHeight: 1.02, marginTop: 10 }}>AI Voice</div>
        <div style={{ display: "inline-block", fontSize: 150, fontWeight: 700, lineHeight: 1.02, background: C.mint, padding: "0 28px", borderRadius: 28 }}>Agents</div>
      </div>
      {/* mic circle -> "?" box */}
      <div style={{ position: "absolute", left: 540 - size / 2, top: lerp(830, 1000, mph) - size / 2 + bob, width: size, height: size, opacity: clamp(prog(t, 0.6, 1.0)) * boxOut, transform: `scale(${lerp(0.7, 1, eb(prog(t, 0.6, 1.1)))})` }}>
        {t < T.s2 && rings.map((r, i) => <div key={i} style={{ position: "absolute", inset: -r * 150, borderRadius: "50%", border: `5px solid ${C.orange}`, opacity: (1 - r) * 0.5 * out }} />)}
        <div style={{ position: "absolute", inset: 0, borderRadius: lerp(size / 2, 56, mph), background: mph < 0.5 ? C.orange : C.forest, border: `8px solid ${C.forest}`, boxShadow: SH(14), display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
          <div style={{ opacity: 1 - clamp(mph * 2), position: "absolute", color: C.white }}><Ico name="mic" size={170} sw={1.8} /></div>
          <div style={{ opacity: clamp(mph * 2 - 1), ...FF, fontSize: 240, fontWeight: 700, color: C.orange }}>?</div>
        </div>
      </div>
      {/* chips: calls, appointments, queries */}
      {chips.map(([ic, txt, at], i) => (
        <Pop key={txt} t={t} a={at} o0={S1_OUT} o1={S1_OUT + 0.4} style={{ left: 150, top: 1160 + i * 150, width: 780, height: 118 }}>
          <div style={{ width: 780, height: 118, borderRadius: 34, background: C.white, border: `4px solid ${C.forest}`, boxShadow: SH(8), display: "flex", alignItems: "center", gap: 24, padding: "0 30px", boxSizing: "border-box", color: C.forest, ...FF }}>
            <span style={{ width: 70, height: 70, borderRadius: 35, background: i === 1 ? C.orange : C.mint, border: `3px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", color: i === 1 ? C.white : C.forest }}><Ico name={ic} size={38} /></span>
            <span style={{ fontSize: 46, fontWeight: 700 }}>{txt}</span>
          </div>
        </Pop>
      ))}
      {/* scene 2 words */}
      <div style={{ position: "absolute", left: 90, width: W - 180, top: 300, textAlign: "center", ...FF, color: C.forest, fontWeight: 700, fontSize: 98, lineHeight: 1.12, opacity: boxOut }}>
        {["But", "what", "actually", "happens", "behind", "the", "scenes?"].map((w, i) => {
          const p = eo(prog(t, T.w2[i], T.w2[i] + 0.3));
          return <span key={i} style={{ display: "inline-block", marginRight: 22, opacity: p, transform: `translateY(${(1 - p) * 30}px)`, color: w === "scenes?" ? C.orange : C.forest }}>{w}</span>;
        })}
      </div>
    </>
  );
};

/* ================= PIPELINE (scenes 3-9) ================= */
const Pipeline: React.FC<{ t: number }> = ({ t }) => {
  const gp = 1 - prog(t, PIPE_OUT, PIPE_OUT + 0.45);
  const inP = eo(prog(t, T.s3 + 0.2, T.s3 + 0.8));
  if (gp <= 0 || t < T.s3 - 0.1) return null;
  const reply = prog(t, T.natural, T.natural + 0.35);
  const midY = (y: number, h: number) => y + h / 2;
  const railOn = prog(t, T.backward, T.backward + 0.6);
  const railFlow = clamp(prog(t, T.speaks, T.speaks + 0.4));
  const backFade = 1 - prog(t, T.backward, T.backward + 0.4);
  const turnA = prog(t, T.smooth - 0.3, T.smooth);
  const KS = T.stops + 0.2;
  const fAgent = prog(Math.min(t, KS), T.taking, T.taking + 1.6);
  const aX = 330, aMax = 440;
  const aEnd = aX + aMax * fAgent;
  const lane = (x: number, w: number, y: number, c: string, txt?: string) => (
    <div style={{ position: "absolute", left: x, top: y, width: Math.max(0, w), height: 44, borderRadius: 22, background: c, border: `3px solid ${C.forest}`, boxSizing: "border-box", display: w > 4 ? "block" : "none" }}>{txt}</div>
  );
  const loop = (() => {
    // fast dot along column down, then rail up
    const a = T.fast, d = 2.6;
    if (t < a || t > a + d + 0.2) return null;
    const u = ((t - a) / (d / 2)) % 1;
    const pts: [number, number][] = [[CX, 205], [CX, 1265], [28, 1265], [28, 195], [60, 195]];
    let tot = 0; const seg: number[] = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    let dist = u * tot, i = 0;
    while (i < seg.length - 1 && dist > seg[i]) { dist -= seg[i]; i++; }
    const q = dist / seg[i];
    const x = lerp(pts[i][0], pts[i + 1][0], q), y = lerp(pts[i][1], pts[i + 1][1], q);
    return <div style={{ position: "absolute", left: x - 20, top: y - 20, width: 40, height: 40, borderRadius: 20, background: C.orange, border: `4px solid ${C.forest}`, boxShadow: `0 0 0 10px rgba(255,122,61,0.3)`, zIndex: 9, opacity: 1 - prog(t, a + d, a + d + 0.2) }} />;
  })();
  return (
    <div style={{ position: "absolute", inset: 0, opacity: gp * inP, transform: `translateY(${(1 - inP) * 30}px) scale(${lerp(1, 0.97, 1 - gp)})` }}>
      {/* ---------- customer ---------- */}
      <Pop t={t} a={T.phones} style={{ left: X, top: Y.cust + 10, width: 150, height: 150 }}>
        <div style={{ width: 150, height: 150, borderRadius: 75, background: C.mint, border: `4px solid ${C.forest}`, boxShadow: SH(8), display: "flex", alignItems: "center", justifyContent: "center", color: C.forest, boxSizing: "border-box" }}><Ico name="phone" size={70} /></div>
      </Pop>
      <Pop t={t} a={T.q[0] - 0.2} style={{ left: 230, top: Y.cust, width: 390, height: H.cust }}>
        <div style={{ width: 390, height: H.cust, borderRadius: 34, background: reply > 0.5 ? C.mint : C.white, border: `4px solid ${C.forest}`, boxShadow: SH(10), boxSizing: "border-box", padding: "0 26px", display: "flex", alignItems: "center", position: "relative", color: C.forest, ...FF }}>
          <div style={{ position: "absolute", left: -20, top: 64, width: 0, height: 0, borderTop: "16px solid transparent", borderBottom: "16px solid transparent", borderRight: `22px solid ${C.forest}` }} />
          <div style={{ opacity: 1 - reply, fontWeight: 700, fontSize: 46, lineHeight: 1.15 }}>
            {["Where", "is", "my", "order?"].map((w, i) => <span key={i} style={{ marginRight: 12, display: "inline-block", opacity: eo(prog(t, T.q[i], T.q[i] + 0.2)) }}>{w}</span>)}
          </div>
          <div style={{ position: "absolute", left: 26, right: 26, opacity: reply, display: "flex", alignItems: "center", gap: 16 }}>
            <Ico name="speaker" size={54} />
            <div style={{ fontWeight: 700, fontSize: 36, lineHeight: 1.15 }}>Your order is on its way</div>
          </div>
        </div>
      </Pop>

      {/* ---------- arrows ---------- */}
      <Arrow t={t} a={T.ghost} x={CX} y1={Y.cust + H.cust} y2={Y.b1} />
      <Arrow t={t} a={T.ghost + 0.15} x={CX} y1={Y.b1 + H.b1} y2={Y.b2} />
      <Arrow t={t} a={T.ghost + 0.3} x={CX} y1={Y.b2 + H.b2} y2={Y.b3} />
      <Arrow t={t} a={T.ghost + 0.45} x={CX} y1={Y.b3 + H.b3} y2={Y.b4} />

      {/* ---------- boxes ---------- */}
      <Box t={t} y={Y.b1} h={H.b1} n={1} title="Speech to text" fill={C.orange} fg={C.white} ghostAt={T.ghost} at={T.speech}
        sub={<div style={{ position: "absolute", left: 0, top: -2, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ background: C.white, borderRadius: 14, padding: "4px 10px", border: `3px solid ${C.forest}` }}><Bars t={t} n={6} h={26} w={6} color={C.forest} on={t < T.writes + 0.2 ? 1 : 0.15} /></div>
          <span style={{ fontWeight: 700, fontSize: 30, opacity: prog(t, T.writes, T.writes + 0.2) }}>→</span>
          <div style={{ opacity: prog(t, T.writes, T.writes + 0.25), transform: `scale(${lerp(0.85, 1, eb(prog(t, T.writes, T.writes + 0.35)))})` }}><Pill bg={C.white} size={22}>Where is my order?</Pill></div></div>} />
      <Box t={t} y={Y.b2} h={H.b2} n={2} title="Embeddings" fill={C.mint} fg={C.forest} ghostAt={T.ghost + 0.1} at={T.emb}
        sub={<><span style={{ opacity: 1 - prog(t, T.numbers, T.numbers + 0.2) }}>turns words into numbers</span>
          <span style={{ position: "absolute", left: 0, top: 2, opacity: prog(t, T.numbers, T.numbers + 0.25), fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontWeight: 700, fontSize: 24, letterSpacing: 1 }}>[0.12  0.87  0.45  0.31 …]</span></>}>
        <div style={{ position: "absolute", left: 24, top: 146, display: "flex", gap: 10, alignItems: "center", opacity: prog(t, T.searches, T.searches + 0.25) }}>
          <span style={{ fontWeight: 700, fontSize: 20 }}>search:</span>
          {["Delivery policy", "Order status", "Returns"].map((r, i) => {
            const hit = i === 1 ? prog(t, T.finds, T.finds + 0.25) : 0;
            return <span key={r} style={{ background: hit > 0.5 ? C.orange : C.white, color: hit > 0.5 ? C.white : C.forest, border: `3px solid ${C.forest}`, borderRadius: 22, padding: "3px 12px", fontWeight: 700, fontSize: 19, whiteSpace: "nowrap" }}>{r}</span>;
          })}
        </div>
      </Box>
      <Box t={t} y={Y.b3} h={H.b3} n={3} title="Language model" fill={C.orange} fg={C.white} ghostAt={T.ghost + 0.2} at={T.lm}
        sub={<span style={{ opacity: 1 - prog(t, T.question - 0.1, T.question + 0.1) }}>understands, then decides</span>}>
        <div style={{ position: "absolute", left: 24, top: 100, display: "flex", gap: 12 }}>
          {([["question", T.question], ["history", T.conv], ["found info", T.passages6]] as const).map(([txt, at]) => (
            <div key={txt} style={{ opacity: clamp(prog(t, at, at + 0.2)), transform: `scale(${lerp(0.8, 1, eb(prog(t, at, at + 0.35)))})` }}><Pill bg={C.white} size={22}>{txt}</Pill></div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 24, top: 156, opacity: clamp(prog(t, T.chooses, T.chooses + 0.2)), transform: `scale(${lerp(0.8, 1, eb(prog(t, T.chooses, T.chooses + 0.35)))})` }}><Pill bg={C.forest} fg={C.white} size={22}>{t < T.answer - 0.1 ? "→ next move" : "→ writes the answer"}</Pill></div>
        <div style={{ position: "absolute", left: 24, top: 148, opacity: clamp(prog(t, T.chooses, T.chooses + 0.3)) * 0, height: 0 }} />
      </Box>
      <Box t={t} y={Y.b4} h={H.b4} n={4} title="Text to speech" fill={C.mint} fg={C.forest} ghostAt={T.ghost + 0.3} at={T.tts}
        sub={<div style={{ position: "absolute", left: 0, top: -2, display: "flex", alignItems: "center", gap: 12 }}>
          <Pill bg={C.white} size={20}>Your order is on its way</Pill>
          <span style={{ fontWeight: 700, fontSize: 30, opacity: prog(t, T.speaks, T.speaks + 0.2) }}>→</span>
          <div style={{ opacity: prog(t, T.speaks, T.speaks + 0.2), background: C.white, borderRadius: 14, padding: "4px 10px", border: `3px solid ${C.forest}` }}><Bars t={t} n={6} h={26} w={6} color={C.orange} /></div></div>} />

      {/* ---------- packets along the path ---------- */}
      <Glide t={t} a={T.sound} b={T.sound + 0.9} x1={CX} y1={Y.cust + H.cust + 8} x2={CX} y2={Y.b1 + 10} ><Bars t={t} h={54} /></Glide>
      <Glide t={t} a={T.emb - 0.7} b={T.emb + 0.05} x1={CX} y1={Y.b1 + H.b1 - 20} x2={CX} y2={Y.b2 + 30}><Pill bg={C.white} size={24}>Where is my order?</Pill></Glide>
      <Glide t={t} a={T.lm - 0.7} b={T.lm + 0.05} x1={CX} y1={Y.b2 + H.b2 - 20} x2={CX} y2={Y.b3 + 30}><Pill bg={C.white} size={24}>Where is my order?</Pill></Glide>
      <Glide t={t} a={T.answer} b={T.answer + 0.8} x1={CX} y1={Y.b3 + H.b3 - 10} x2={CX} y2={Y.b4 + 20}><Pill bg={C.white} size={22}>Your order is on its way</Pill></Glide>

      {/* found passage flies from the embeddings box into the language model */}
      <Glide t={t} a={T.passages5 + 0.2} b={T.passages5 + 1.0} x1={440} y1={Y.b2 + 175} x2={300} y2={Y.b3 + 118}><Pill bg={C.orange} fg={C.white} size={20}>Order status</Pill></Glide>

      {/* ---------- API card (scene 7) ---------- */}
      <div style={{ position: "absolute", left: 620, top: Y.b3 + 96, width: 70 * eo(prog(t, T.calls, T.calls + 0.3)), opacity: 1 - prog(t, T.backward, T.backward + 0.4), height: 8, background: C.forest, borderRadius: 4, backgroundImage: `repeating-linear-gradient(90deg, ${C.forest} 0 14px, transparent 14px 24px)` }} />
      <Pop t={t} a={T.calls} o0={T.backward} o1={T.backward + 0.4} style={{ left: 690, top: Y.b3, width: 330, height: 170 }}>
        <div style={{ width: 330, height: 170, borderRadius: 26, border: `4px solid ${C.forest}`, background: C.white, boxShadow: SH(8), padding: "16px 20px", boxSizing: "border-box", color: C.forest, ...FF }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 26 }}><Ico name="plug" size={30} />Business API</div>
          <div style={{ marginTop: 14, fontWeight: 500, fontSize: 21, opacity: 0.8 }}>order details</div>
          <div style={{ marginTop: 10, opacity: prog(t, T.fetches, T.fetches + 0.3) }}><Pill bg={C.mint} size={20}>Order 1042 · in transit</Pill></div>
        </div>
      </Pop>
      <Glide t={t} a={T.fetches} b={T.fetches + 0.8} x1={800} y1={Y.b3 + 130} x2={520} y2={Y.b3 + 150}><Pill bg={C.mint} size={20}>Order 1042</Pill></Glide>
      <Pop t={t} a={T.missing} o0={T.backward} o1={T.backward + 0.4} style={{ left: 680, top: Y.b3 + 205, width: 340, height: 130 }}>
        <div style={{ position: "relative", width: 340, height: 130, borderRadius: 30, background: C.mint, border: `4px solid ${C.forest}`, boxShadow: SH(8), boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px", textAlign: "center", color: C.forest, fontWeight: 700, fontSize: 30, lineHeight: 1.15, ...FF }}>
          <div style={{ position: "absolute", left: -24, top: 44, width: 0, height: 0, borderTop: "16px solid transparent", borderBottom: "16px solid transparent", borderRight: `22px solid ${C.forest}` }} />
          Which order number?
        </div>
      </Pop>

      {/* ---------- return rail (scene 8) ---------- */}
      <svg width={W} height={1400} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: railOn }}>
        <path d={`M ${X} ${midY(Y.b4, H.b4)} H 28 V ${midY(Y.cust, H.cust)} H ${X}`} fill="none" stroke={C.orange} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" opacity={0.28 + 0.0} />
        {railFlow > 0 && <path d={`M ${X} ${midY(Y.b4, H.b4)} H 28 V ${midY(Y.cust, H.cust)} H ${X}`} fill="none" stroke={C.orange} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="34 26" strokeDashoffset={-(t * 160) % 60} />}
        <polygon points={`${X + 2},${midY(Y.cust, H.cust) - 16} ${X + 2},${midY(Y.cust, H.cust) + 16} ${X + 24},${midY(Y.cust, H.cust)}`} fill={C.orange} opacity={0} />
      </svg>
      <Pop t={t} a={T.backward} o0={T.tts + 0.6} o1={T.tts + 1.2} style={{ left: 640, top: 1330, width: 400, height: 56 }}>
        <div style={{ ...FF, fontWeight: 700, fontSize: 34, color: C.orange, textAlign: "center", width: 400 }}>↺ path runs backward</div>
      </Pop>
      {/* sound bars travelling up the rail */}
      <Glide t={t} a={T.speaks} b={T.speaks + 1.3} x1={28} y1={midY(Y.b4, H.b4)} x2={28} y2={midY(Y.cust, H.cust)}><div style={{ background: C.sand, padding: "6px 8px", borderRadius: 12 }}><Bars t={t} n={4} h={40} w={7} /></div></Glide>

      {/* ---------- speed + turn taking (scene 9) ---------- */}
      {loop}
      <Pop t={t} a={T.smooth - 0.3} o0={PIPE_OUT - 0.4} o1={PIPE_OUT} style={{ left: 60, top: 1380, width: 960, height: 190 }}>
        <div style={{ width: 960, height: 190, position: "relative", ...FF, color: C.forest, opacity: turnA }}>
          <div style={{ position: "absolute", left: 0, top: 0, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: C.orange }}>TURN-TAKING</div>
          <div style={{ position: "absolute", left: 0, top: 50, fontWeight: 700, fontSize: 26 }}>Customer</div>
          <div style={{ position: "absolute", left: 0, top: 110, fontWeight: 700, fontSize: 26 }}>Agent</div>
        </div>
      </Pop>
      {t > T.smooth - 0.3 && t < PIPE_OUT && (
        <div style={{ position: "absolute", left: 0, top: 1380, opacity: turnA * (1 - prog(t, PIPE_OUT - 0.4, PIPE_OUT)) }}>
          {lane(240, 150 * prog(t, T.smooth, T.smooth + 0.6), 50, C.mint)}
          {lane(aX + 40, (aEnd - aX), 110, C.orange)}
          {t > T.cuts && lane(aEnd - 30, 220 * eo(prog(t, T.cuts, T.cuts + 0.7)), 50, C.mint)}
          {t > T.stops + 0.15 && <div style={{ position: "absolute", left: aEnd + 6, top: 108, ...FF, fontWeight: 700, fontSize: 30, color: C.forest, opacity: prog(t, T.stops + 0.15, T.stops + 0.35) }}>✋ agent stops</div>}
        </div>
      )}
      {/* sand backdrop under return rail text when needed is not required */}
      <div style={{ opacity: backFade * 0, position: "absolute" }} />
    </div>
  );
};

/* ================= SCENE 10: tools ================= */
const Tools: React.FC<{ t: number }> = ({ t }) => {
  const out = 1 - prog(t, T.s11 - 0.5, T.s11 - 0.1);
  if (t < T.s10 || out <= 0) return null;
  const logos: [string, number, number][] = [["elevenlabs", T.eleven, 0], ["retell", T.retell, 1], ["vapi", T.vapi, 2], ["synthflow", T.synth, 3]];
  const pills: [string, number, string, string][] = [["Create", T.create, C.mint, C.forest], ["Configure", T.configure, C.orange, C.white], ["Launch", T.launch, C.forest, C.white]];
  const sys: [string, string, number][] = [["cal", "Calendar", T.connect], ["box", "Orders", T.connect + 0.3], ["db", "Database", T.connect + 0.6]];
  return (
    <div style={{ position: "absolute", inset: 0, opacity: out }}>
      <Pop t={t} a={T.s10 + 0.3} style={{ left: 0, top: 130, width: W, textAlign: "center" }}>
        <div style={{ width: W, textAlign: "center", ...FF, fontWeight: 700, fontSize: 92, color: C.forest, lineHeight: 1.3 }}>Ready-made<br /><span style={{ background: C.mint, padding: "0 20px", borderRadius: 20 }}>tools</span></div>
      </Pop>
      {logos.map(([n, at, i]) => (
        <Pop key={n} t={t} a={at} style={{ left: 100, top: 400 + i * 190, width: 880, height: 160 }}>
          <div style={{ width: 880, height: 160, borderRadius: 34, background: C.white, border: `4px solid ${C.forest}`, boxShadow: SH(10), display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
            <Img src={staticFile(`dt_voice-agent/logos/${n}_logo.png`)} style={{ height: 96, maxWidth: 640, objectFit: "contain" }} />
          </div>
        </Pop>
      ))}
      {pills.map(([txt, at, bg, fg], i) => (
        <Pop key={txt} t={t} a={at} style={{ left: 100 + i * 300, top: 1190, width: 280, height: 90 }}>
          <div style={{ width: 280, height: 90, borderRadius: 45, background: bg, color: fg, border: `4px solid ${C.forest}`, boxShadow: SH(6), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 40, boxSizing: "border-box", ...FF }}>{txt}</div>
        </Pop>
      ))}
      <Pop t={t} a={T.connect - 0.3} style={{ left: 100, top: 1340, width: 130, height: 130 }}>
        <div style={{ width: 130, height: 130, borderRadius: 65, background: C.orange, border: `4px solid ${C.forest}`, boxShadow: SH(8), display: "flex", alignItems: "center", justifyContent: "center", color: C.white, boxSizing: "border-box" }}><Ico name="mic" size={64} /></div>
      </Pop>
      <div style={{ position: "absolute", left: 240, top: 1401, width: 140 * eo(prog(t, T.connect - 0.1, T.connect + 0.3)), height: 8, borderRadius: 4, backgroundImage: `repeating-linear-gradient(90deg, ${C.forest} 0 14px, transparent 14px 24px)` }} />
      {sys.map(([ic, txt, at], i) => (
        <Pop key={txt} t={t} a={at} style={{ left: 390 + i * 210, top: 1335, width: 190, height: 140 }}>
          <div style={{ width: 190, height: 140, borderRadius: 26, background: C.white, border: `4px solid ${C.forest}`, boxShadow: SH(6), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: C.forest, boxSizing: "border-box", ...FF }}><Ico name={ic} size={50} /><span style={{ fontWeight: 700, fontSize: 26 }}>{txt}</span></div>
        </Pop>
      ))}
    </div>
  );
};

/* ================= SCENE 11: close ================= */
const Close: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.s11 - 0.1) return null;
  const rows: [string, string, string, string, number, string][] = [
    ["spark", "Language model", C.mint, C.forest, T.lang11, "380"],
    ["mic", "Voice agent", C.orange, C.white, T.voice11, "700"],
    ["check", "Useful work done", C.forest, C.white, T.work11, "1020"],
  ];
  return (
    <>
      {rows.map(([ic, txt, bg, fg, at, y], i) => (
        <React.Fragment key={txt}>
          <Pop t={t} a={at} style={{ left: 130, top: Number(y), width: 820, height: 190 }}>
            <div style={{ width: 820, height: 190, borderRadius: 44, background: bg, color: fg, border: `5px solid ${C.forest}`, boxShadow: SH(12), display: "flex", alignItems: "center", justifyContent: "center", gap: 26, boxSizing: "border-box", fontWeight: 700, fontSize: 64, ...FF }}><Ico name={ic} size={84} />{txt}</div>
          </Pop>
          {i < 2 && <Arrow t={t} a={at + 0.35} x={540} y1={Number(y) + 190} y2={Number(rows[i + 1][5])} />}
        </React.Fragment>
      ))}
      <Pop t={t} a={T.work11 + 0.7} style={{ left: 0, top: 1360, width: W, height: 120 }}>
        <div style={{ width: W, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ ...FF, fontWeight: 700, fontSize: 54, color: C.forest }}>Saud Ahmad</div>
        </div>
      </Pop>
    </>
  );
};

/* ================= captions ================= */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.s10 - 0.2 && t < T.s11 - 0.2) { /* tools scene is full: captions stay but lower */ }
  const c = CAPS.find((x, i) => t >= (i === 0 ? 0.5 : x.t0) - 0.05 && t < x.t1 + 0.05);
  if (!c) return null;
  const a = (i0: number) => eo(prog(t, i0, i0 + 0.15));
  return (
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1640, textAlign: "center", ...FF, fontWeight: 700, fontSize: 60, color: C.forest, opacity: a(Math.max(c.t0, 0.5)), lineHeight: 1.15 }}>
      <span style={{ background: "rgba(246,239,228,0.92)", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "4px 18px", borderRadius: 18 }}>{c.text}</span>
    </div>
  );
};

/* ================= sound ================= */
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const VOICE_SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  for (const id of ["v01", "v02", "v03", "v04", "v05", "v06", "v07", "v08", "v09", "v10", "v11"]) {
    const a = LS(id), b = a + 1; void b;
  }
  return s;
})();
void VOICE_SEGS;

const Sound: React.FC = () => {
  const sorted = [...CUES].sort((a, b) => a.at - b.at);
  const MUSIC_LEN = 80;
  const lvl = (f: number) => {
    const t = f / FPS;
    return 0.10 * interpolate(t, [0, 1.2, END - 2.0, END - 0.05], [0.3, 1, 1, 0], cl) * (t > VOICE_END ? interpolate(t, [VOICE_END, VOICE_END + 0.6], [1, 1.5], cl) : 0.6);
  };
  return (
    <>
      <Audio src={staticFile("dt_voice-agent/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(MUSIC_LEN)} layout="none"><Audio src={staticFile("dt_voice-agent/music.mp3")} volume={(f) => lvl(f) * interpolate(f / FPS, [MUSIC_LEN - 4, MUSIC_LEN], [1, 0], cl)} /></Sequence>
      <Sequence from={sf(MUSIC_LEN - 4)} layout="none"><Audio src={staticFile("dt_voice-agent/music.mp3")} volume={(f) => lvl(f + sf(MUSIC_LEN - 4)) * interpolate(f / FPS, [0, 4], [0, 1], cl)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.4)} layout="none">
          <Audio src={staticFile(`dt_voice-agent/sfx/${c.file}.wav`)} volume={c.vol} />
        </Sequence>
      ))}
    </>
  );
};

/* ================= root ================= */
export const DtVoiceAgentVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ background: C.sand, overflow: "hidden" }}>
      <Intro t={t} />
      <Pipeline t={t} />
      <Tools t={t} />
      <Close t={t} />
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.sand, opacity: prog(t, END - 0.7, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
