import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { Easing } from "remotion";
import { C, CAPS, CUES, FPS, K, LS, LE, Q, TOTAL, VOICE_END, W, clamp, eb, eio, eo, lerp, prog, sf } from "./common";
import { FONT, loadFonts } from "./fonts";
import { Ico, Pill, Pop, SH, useT } from "./Parts";

export const DT_RS_TOTAL = TOTAL;
const FF: React.CSSProperties = { fontFamily: FONT };
const END = TOTAL / FPS;
const BL = C.blue, LM = C.mint, OR = C.orange, INK = C.forest;

/* ================= TIMES (all from the spoken words) ================= */
const T = {
  gpt: K("s01", "ChatGPT", 1, 0.1), pauses: K("s01", "pauses", 1, 0.1), actually: K("s01", "actually"), doing: K("s01", "doing", 1, 0.1),
  s2: LS("s02"), standard: K("s02", "standard", 1, 0.1), predicts: K("s02", "predicts"), next: K("s02", "next"), token: K("s02", "token", 1, 0.1),
  one: K("s02", "one", 1, 0.05), another: K("s02", "another"), quick: K("s02", "quick", 1, 0.1), complex: K("s02", "complex"), reasoning2: K("s02", "reasoning", 1, 0.05),
  s3: LS("s03"), rm: K("s03", "Reasoning", 1, 0.1), internal: K("s03", "internal"), tokens: K("s03", "tokens"), chain: K("s03", "chain", 1, 0.1), thought: K("s03", "thought"),
  brk: K("s03", "break", 1, 0.1), smaller: K("s03", "smaller"), steps: K("s03", "steps"), different: K("s03", "different", 1, 0.1),
  s4: LS("s04"), how: K("s04", "How", 1, 0.05), reinf: K("s04", "reinforcement", 1, 0.1), learning: K("s04", "learning", 1, 0.1), tries: K("s04", "tries"), solutions: K("s04", "solutions"),
  reward: K("s04", "reward"), scores: K("s04", "scores"), results: K("s04", "results"), better: K("s04", "Better", 1, 0.1), higher: K("s04", "higher"), rewards: K("s04", "rewards"),
  s5: LS("s05"), training: K("s05", "training"), recog: K("s05", "recognize", 1, 0.1), mistakes: K("s05", "mistakes"), sw: K("s05", "switch", 1, 0.1), approach: K("s05", "approach"),
  s6: LS("s06"), thinking6: K("s06", "thinking", 1, 0.1), time6: K("s06", "time"), improve: K("s06", "improve"), math: K("s06", "math", 1, 0.1), coding: K("s06", "coding", 1, 0.1), logic: K("s06", "logic", 1, 0.1),
  s7: LS("s07"), trade: K("s07", "trade", 1, 0.2), compute: K("s07", "computing"), power: K("s07", "power"), costs: K("s07", "costs", 1, 0.2), higher7: K("s07", "higher", 1, 0.1), slower: K("s07", "slower", 1, 0.1), still: K("s07", "still", 1, 0.1), mist7: K("s07", "mistakes"),
  s8: LS("s08"), reasoning8: K("s08", "reasoning", 1, 0.1), chatbot: K("s08", "chatbot", 1, 0.1), tell: K("s08", "Tell", 1, 0.1), comments: K("s08", "comments"),
};
const E = {
  s1: T.s2 - 0.1, s2: T.s3 - 0.1, s3: T.s4 - 0.1, s4: T.s5 - 0.1, s5: T.s6 - 0.1, s6: T.s7 - 0.1, s7: T.s8 - 0.25,
};

/* ================= SOUND CUES ================= */
const POPS = ["ui_pop_1", "ui_pop_2", "ui_pop_3", "ui_pop_4", "bubble_pop_1", "bubble_pop_2"];
let pi = 0;
const pop = (at: number, v = 0.2) => Q(at, POPS[pi++ % POPS.length], v);
const tk = (at: number, v = 0.1) => Q(at, "tick", v);
const hit = (at: number, v = 0.26) => Q(at, "impact_soft_1", v);
const slide = (at: number, v = 0.13) => Q(at, pi++ % 2 ? "ui_slide_in_1" : "ui_slide_in_3", v);

/* scene 1 */
Q(0.55, "ui_slide_in_3", 0.15); Q(T.gpt - 0.14, "whoosh_hit_1", 0.28); hit(T.gpt + 0.1, 0.26);
hit(T.pauses + 0.05, 0.22); pop(T.pauses + 0.35, 0.16); [0, 0.55, 1.1, 1.65].forEach((d) => tk(T.pauses + 0.7 + d, 0.12));
Q(T.doing, "ui_confirm_2", 0.2); hit(T.doing + 0.05, 0.24);
/* scene 2 */
slide(E.s1 + 0.02); pop(T.standard, 0.18);
[0, 0.2, 0.4, 0.6].forEach((d) => pop(T.predicts + d, 0.14)); pop(T.next + 0.3, 0.16);
[0, 1, 2, 3, 4].forEach((i) => tk(T.token + i * 0.09, 0.12)); Q(T.token + 0.55, "lock_snap_1", 0.2);
[0, 1, 2, 3, 4].forEach((i) => Q(T.one + i * 0.2, "scan_beep_1", 0.08));
Q(T.quick - 0.05, "power_up_2", 0.12); pop(T.quick + 0.05, 0.2);
pop(T.complex, 0.2); Q(T.reasoning2, "error_buzz_1", 0.1); hit(T.reasoning2, 0.26);
/* scene 3 */
slide(E.s2 + 0.02); pop(T.rm, 0.18); Q(T.rm + 0.2, "reveal_shimmer_1", 0.14);
[0, 0.4, 0.8].forEach((d) => pop(T.internal + d, 0.14));
Q(T.chain, "electric_zap_1", 0.12); hit(T.chain + 0.02, 0.2);
for (let i = 0; i < 5; i++) tk(T.chain + 0.3 + i * 0.28, 0.1);
Q(T.brk - 0.02, "glitch_3", 0.3); hit(T.brk, 0.26);
[T.brk + 0.2, T.smaller - 0.1, T.steps - 0.1].forEach((a) => { pop(a, 0.2); Q(a + 0.1, "switch_click_3", 0.12); });
Q(T.different - 0.05, "reveal_shimmer_1", 0.14); pop(T.different + 0.1, 0.18);
/* scene 4 */
slide(E.s3 + 0.02); pop(T.how, 0.16);
hit(T.reinf, 0.28); hit(T.learning, 0.28); Q(T.learning - 0.1, "riser_short_3", 0.1);
[T.tries - 0.1, T.tries + 0.4, T.solutions].forEach((a) => pop(a, 0.2));
[T.reward, T.scores, T.results - 0.3].forEach((a) => Q(a, "data_blips_1", 0.1));
Q(T.better, "ui_confirm_3", 0.2); Q(T.higher - 0.05, "magic_sparkle_1", 0.2); Q(T.higher, "success_chime_1", 0.14); Q(T.rewards, "rating_ding_4", 0.16);
/* scene 5 */
slide(E.s4 + 0.02); pop(T.training + 0.1, 0.2);
Q(T.recog - 0.05, "swish_fast_1", 0.14); Q(T.mistakes, "error_buzz_1", 0.1); hit(T.mistakes, 0.22);
Q(T.sw - 0.12, "robot_servo_1", 0.18); Q(T.sw + 0.3, "lock_snap_1", 0.18); Q(T.sw + 0.4, "success_chime_1", 0.14);
pop(T.recog + 0.2, 0.16); pop(T.sw + 0.7, 0.16);
/* scene 6 */
slide(E.s5 + 0.02); pop(T.thinking6, 0.2);
[T.time6 + 0.05, T.improve - 0.1, T.improve + 0.7].forEach((a) => { Q(a, "power_up_2", 0.07); pop(a + 0.05, 0.2); });
[T.math, T.coding, T.logic].forEach((a) => { pop(a, 0.22); Q(a + 0.1, "switch_click_3", 0.12); });
/* scene 7 */
slide(E.s6 + 0.02, 0.1); Q(T.trade - 0.1, "electric_zap_1", 0.14); hit(T.trade, 0.3);
pop(T.trade + 0.3, 0.16); Q(T.compute, "power_up_2", 0.1); Q(T.power, "data_blips_1", 0.1);
Q(T.costs - 0.1, "coins_1", 0.18); hit(T.costs, 0.26); Q(T.slower - 0.05, "clock_tick_1", 0.14); pop(T.slower, 0.2);
Q(T.still, "error_buzz_1", 0.12); hit(T.still + 0.02, 0.3); Q(T.still + 0.1, "boom_cinematic_4", 0.16);
/* scene 8 */
Q(E.s7 - 0.1, "whoosh_hit_3", 0.22); hit(E.s7 + 0.3, 0.2);
pop(T.reasoning8 - 0.1, 0.2); pop(T.chatbot - 0.1, 0.2); Q(T.chatbot + 0.1, "ui_confirm_3", 0.14);
Q(T.tell, "message_send_1", 0.16); [0.4, 0.9, 1.4].forEach((d) => pop(T.tell + d, 0.16)); Q(T.comments + 0.2, "success_chime_1", 0.14);

const SHAKES = [T.gpt + 0.1, T.doing + 0.05, T.reasoning2, T.brk, T.reinf, T.learning, T.mistakes, T.trade, T.costs, T.still];

/* ================= BUILDING BLOCKS ================= */
const Sc: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  if (t < a - 0.05 || t > b + 0.01) return null;
  const o = 1 - eio(prog(t, b - 0.28, b));
  return <div style={{ position: "absolute", inset: 0, opacity: o, transform: `translateY(${(1 - o) * -40}px) scale(${lerp(0.96, 1, o)})` }}>{children}</div>;
};

const Card: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode; fill?: string }> = ({ style, children, fill = C.white }) => (
  <div style={{ position: "absolute", background: fill, border: `6px solid ${INK}`, borderRadius: 36, boxShadow: SH(10), boxSizing: "border-box", color: INK, ...FF, ...style }}>{children}</div>
);

/** A: text that stretches then springs back (rubber) */
const Stretch: React.FC<{ t: number; a: number; children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({ t, a, children, size, color = INK, style }) => {
  const p = t - a;
  if (p < 0) return null;
  const k = Math.exp(-p * 5.5) * Math.cos(p * 18);
  const drop = Math.exp(-p * 9) * -120;
  return (
    <div style={{ position: "absolute", fontWeight: 700, fontSize: size, lineHeight: 1, color, opacity: clamp(p * 10), transform: `translateY(${drop}px) scale(${1 + 0.55 * k}, ${1 - 0.3 * k})`, transformOrigin: "50% 100%", whiteSpace: "nowrap", ...FF, ...style }}>{children}</div>
  );
};

/** C: letters drop in one by one with a bounce */
const DropLetters: React.FC<{ t: number; a: number; text: string; size: number; color?: string; gap?: number; style?: React.CSSProperties }> = ({ t, a, text, size, color = INK, gap = 0.09, style }) => (
  <div style={{ position: "absolute", display: "flex", fontWeight: 700, fontSize: size, lineHeight: 1, color, ...FF, ...style }}>
    {text.split("").map((ch, i) => {
      const p = prog(t, a + i * gap, a + i * gap + 0.55);
      const y = (1 - Easing.out(Easing.bounce)(p)) * -420;
      return <span key={i} style={{ display: "inline-block", opacity: clamp(p * 6), transform: `translateY(${y}px) rotate(${(1 - eo(p)) * (i % 2 ? 14 : -14)}deg)` }}>{ch}</span>;
    })}
  </div>
);

const Stamp: React.FC<{ t: number; at: number; text: string; color?: string; rot?: number; size?: number; style?: React.CSSProperties }> = ({ t, at, text, color = OR, rot = -8, size = 64, style }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.2));
  const s = lerp(2.6, 1, p) + Math.sin(prog(t, at + 0.2, at + 0.5) * Math.PI) * 0.04;
  return <div style={{ position: "absolute", opacity: clamp(p * 2), transform: `rotate(${rot}deg) scale(${s})`, border: `8px solid ${color}`, color, background: "rgba(255,255,255,0.94)", borderRadius: 18, padding: "4px 26px", fontWeight: 700, fontSize: size, letterSpacing: 4, whiteSpace: "nowrap", boxShadow: SH(8), ...FF, ...style }}>{text}</div>;
};

/** P: ripple / shockwave rings + rays */
const Burst: React.FC<{ t: number; at: number; x: number; y: number; color?: string; r?: number }> = ({ t, at, x, y, color = OR, r = 260 }) => {
  const p = prog(t, at, at + 0.6);
  if (p <= 0 || p >= 1) return null;
  const e = eo(p);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: 20 }}>
      {[1, 0.68].map((k, i) => <div key={i} style={{ position: "absolute", left: -r * e * k, top: -r * e * k, width: r * e * k * 2, height: r * e * k * 2, borderRadius: "50%", border: `${lerp(14, 2, p) * (i ? 0.6 : 1)}px solid ${color}`, opacity: (1 - p) * (i ? 0.6 : 0.9), boxSizing: "border-box" }} />)}
    </div>
  );
};

/** S: sparks flying out with gravity */
const Sparks: React.FC<{ t: number; at: number; x: number; y: number; n?: number; spread?: number }> = ({ t, at, x, y, n = 22, spread = 330 }) => {
  const p = t - at;
  if (p < 0 || p > 1.3) return null;
  const cols = [LM, OR, BL, INK];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: 25 }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + (i % 3) * 0.2;
        const sp = spread * (0.45 + ((i * 37) % 10) / 14);
        const px = Math.cos(a) * sp * eo(clamp(p / 0.9));
        const py = Math.sin(a) * sp * eo(clamp(p / 0.9)) + 260 * p * p;
        const sz = 14 + (i % 4) * 6;
        return <div key={i} style={{ position: "absolute", left: px - sz / 2, top: py - sz / 2, width: sz, height: sz, borderRadius: i % 2 ? sz / 2 : 4, background: cols[i % 4], transform: `rotate(${p * 540 + i * 30}deg)`, opacity: 1 - clamp((p - 0.7) / 0.6) }} />;
      })}
    </div>
  );
};

/** H: 3D tilt wrapper */
const Tilt: React.FC<{ rx?: number; ry?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ rx = 0, ry = 0, children, style }) => (
  <div style={{ position: "absolute", perspective: 1500, ...style }}>
    <div style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, transformStyle: "preserve-3d", width: "100%", height: "100%" }}>{children}</div>
  </div>
);

const Bob: React.FC<{ t: number; a?: number; speed?: number; children: React.ReactNode }> = ({ t, a = 8, speed = 2, children }) => <div style={{ transform: `translateY(${Math.sin(t * speed) * a}px)` }}>{children}</div>;

const Circle: React.FC<{ size: number; fill: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ size, fill, children, style }) => (
  <div style={{ width: size, height: size, borderRadius: size / 2, background: fill, border: `${Math.max(4, size * 0.05)}px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", flex: "none", ...FF, ...style }}>{children}</div>
);

/* ================= SCENE 1: the pause ================= */
const S1: React.FC<{ t: number }> = ({ t }) => {
  const cam = lerp(1, 1.1, eio(prog(t, 0.5, E.s1)));
  const dots = [0, 1, 2].map((i) => 0.5 + 0.5 * Math.sin((t - T.pauses) * 5 - i * 1.2));
  const qP = eb(prog(t, T.doing, T.doing + 0.4));
  return (
    <Sc t={t} a={0} b={E.s1}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${cam})`, transformOrigin: "50% 58%" }}>
        <Stretch t={t} a={T.gpt} size={190} color={BL} style={{ left: 0, width: W, top: 250, textAlign: "center" }}>ChatGPT</Stretch>
        <Stretch t={t} a={T.pauses} size={190} color={OR} style={{ left: 0, width: W, top: 470, textAlign: "center" }}>pauses…</Stretch>
        <Pop t={t} a={T.pauses + 0.3} from={0.5} style={{ left: 120, top: 800, width: 840, height: 400 }}>
          <Card fill={C.card} style={{ position: "relative", width: 840, height: 400, borderRadius: 150, display: "flex", alignItems: "center", justifyContent: "center", gap: 46 }}>
            {dots.map((d, i) => <div key={i} style={{ width: 90, height: 90, borderRadius: 45, background: i === 1 ? OR : BL, border: `6px solid ${INK}`, transform: `translateY(${-d * 34}px) scale(${0.85 + d * 0.3})` }} />)}
            <div style={{ position: "absolute", opacity: qP, transform: `scale(${lerp(0.2, 1, qP)})`, left: 0, right: 0, textAlign: "center", fontSize: 300, fontWeight: 700, color: OR, background: C.card, borderRadius: 150, height: 388, lineHeight: "388px", display: qP > 0.01 ? "block" : "none" }}>?</div>
          </Card>
          <div style={{ position: "absolute", left: 160, top: 410, width: 80, height: 80, borderRadius: 40, background: C.card, border: `6px solid ${INK}` }} />
          <div style={{ position: "absolute", left: 100, top: 500, width: 44, height: 44, borderRadius: 22, background: C.card, border: `6px solid ${INK}` }} />
        </Pop>
        <Burst t={t} at={T.doing} x={540} y={1000} r={380} color={BL} />
      </div>
    </Sc>
  );
};

/* ================= SCENE 2: predicts next token ================= */
const TOK = ["The", "capital", "of", "France", "is"];
const S2: React.FC<{ t: number }> = ({ t }) => {
  const hi = (t - T.one) / 0.2;
  const hiIdx = clamp(Math.floor(hi), 0, 4);
  const bar = eo(prog(t, T.quick, T.quick + 0.35));
  const wob = t > T.reasoning2 ? Math.sin((t - T.reasoning2) * 38) * 12 * Math.exp(-(t - T.reasoning2) * 4) : 0;
  return (
    <Sc t={t} a={E.s1} b={E.s2}>
      <Pop t={t} a={T.standard} style={{ left: 240, top: 160, width: 600 }}>
        <Pill bg={INK} fg="#fff" size={40} style={{ width: 600, justifyContent: "center", border: `4px solid ${INK}` }}>STANDARD MODEL</Pill>
      </Pop>
      <DropLetters t={t} a={T.token} text="TOKEN" size={190} color={BL} style={{ left: 190, top: 270 }} />
      <div style={{ position: "absolute", left: 0, top: 590, width: W, textAlign: "center", fontSize: 34, fontWeight: 700, color: C.dim, letterSpacing: 4, opacity: prog(t, T.token + 0.8, T.token + 1.1), ...FF }}>= A SMALL PIECE OF TEXT</div>
      <div style={{ position: "absolute", left: 60, top: 700, width: W - 120, display: "flex", justifyContent: "center", gap: 14, flexWrap: "nowrap" }}>
        {TOK.map((w, i) => {
          const a = T.predicts + i * 0.2 - (i === 4 ? 0 : 0);
          const p = eb(prog(t, a, a + 0.35));
          const on = t > T.one && hiIdx === i && t < T.another + 0.6;
          const isNext = i === 4;
          return (
            <div key={w} style={{ opacity: clamp(p * 3), transform: `translateY(${(1 - p) * -90}px) scale(${on ? 1.12 : 1})`, background: isNext ? OR : on ? LM : C.white, color: isNext ? "#fff" : INK, border: `${isNext ? 6 : 5}px ${isNext ? "dashed" : "solid"} ${INK}`, borderRadius: 26, padding: "10px 22px", fontWeight: 700, fontSize: 52, whiteSpace: "nowrap", boxShadow: SH(6), ...FF }}>{w}</div>
          );
        })}
      </div>
      <Pop t={t} a={T.next} from={0.5} style={{ left: 0, top: 860, width: W }}>
        <div style={{ textAlign: "center", fontSize: 38, fontWeight: 700, color: OR, letterSpacing: 3 }}>↑ NEXT TOKEN, ONE AFTER ANOTHER</div>
      </Pop>
      {/* fast answer bar (R) */}
      <Pop t={t} a={T.quick - 0.1} style={{ left: 70, top: 960, width: 940, height: 170 }}>
        <Card style={{ position: "relative", width: 940, height: 170, padding: "26px 36px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40, fontWeight: 700 }}><Ico name="bolt" size={46} sw={2.6} color={OR} /> Answers in a flash</div>
          <div style={{ marginTop: 18, height: 40, borderRadius: 20, background: C.soft, border: `4px solid ${INK}`, overflow: "hidden", boxSizing: "border-box" }}><div style={{ width: `${bar * 100}%`, height: "100%", background: LM }} /></div>
        </Card>
      </Pop>
      {/* complex problem (rushed answer) */}
      <Pop t={t} a={T.complex - 0.1} style={{ left: 70, top: 1190, width: 940, height: 360 }}>
        <Card style={{ position: "relative", width: 940, height: 360, padding: "28px 40px", transform: `translateX(${wob}px)` }}>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.dim, letterSpacing: 3 }}>A TRICKIER PROBLEM</div>
          <div style={{ marginTop: 10, fontSize: 120, fontWeight: 700 }}>17 × 24 = <span style={{ color: OR }}>418</span></div>
          <div style={{ position: "absolute", left: 40, bottom: 20, fontSize: 28, fontWeight: 500, color: C.dim }}>Illustrative quick guess</div>
          <Stamp t={t} at={T.reasoning2} text="RUSHED" size={46} rot={-7} style={{ right: 20, top: -36 }} />
        </Card>
      </Pop>
    </Sc>
  );
};

/* ================= SCENE 3: chain of thought, shatter into steps ================= */
const SHARDS = [
  { poly: "0% 0%, 55% 0%, 40% 50%, 0% 40%", dx: -420, dy: -260, rot: -28 },
  { poly: "55% 0%, 100% 0%, 100% 45%, 40% 50%", dx: 430, dy: -300, rot: 24 },
  { poly: "0% 40%, 40% 50%, 30% 100%, 0% 100%", dx: -380, dy: 320, rot: 20 },
  { poly: "40% 50%, 100% 45%, 100% 100%, 30% 100%", dx: 420, dy: 340, rot: -22 },
];
const ProblemFace: React.FC = () => (
  <Card fill={C.white} style={{ position: "relative", width: 900, height: 280, display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
    <span style={{ fontSize: 34, fontWeight: 700, color: C.dim, position: "absolute", left: 40, top: 22, letterSpacing: 3 }}>PROBLEM</span>
    <span style={{ fontSize: 130, fontWeight: 700, marginTop: 30 }}>17 × 24 = ?</span>
  </Card>
);
const STEPS = [
  { text: "17 × 20 = 340", at: T.brk + 0.2, fill: C.white },
  { text: "17 × 4 = 68", at: T.smaller - 0.1, fill: C.white },
  { text: "340 + 68 = 408", at: T.steps - 0.1, fill: LM },
];
const S3: React.FC<{ t: number }> = ({ t }) => {
  const pIn = eb(prog(t, T.rm + 0.2, T.rm + 0.8));
  const ry = lerp(55, 0, pIn) + Math.sin(t * 0.9) * 3;
  const shat = prog(t, T.brk, T.brk + 0.8);
  const chainOn = t > T.chain && t < T.brk + 0.2;
  const fadeChain = 1 - prog(t, T.brk, T.brk + 0.2);
  const dotP = clamp((t - (T.chain + 0.3)) / 1.4);
  const chips = [{ x: 60, y: 690, text: "hmm…", at: T.internal }, { x: 540, y: 740, text: "try 17 × 20", at: T.internal + 0.4 }, { x: 150, y: 900, text: "then 17 × 4…", at: T.internal + 0.8 }];
  return (
    <Sc t={t} a={E.s2} b={E.s3}>
      <Pop t={t} a={T.rm} style={{ left: 240, top: 150, width: 600 }}>
        <Pill bg={BL} fg="#fff" size={40} style={{ width: 600, justifyContent: "center", border: `4px solid ${INK}` }}>REASONING MODEL</Pill>
      </Pop>
      {/* problem card: 3D tilt in, then shatters */}
      {t < T.brk + 0.9 && (
        <Tilt rx={0} ry={ry} style={{ left: 90, top: 310, width: 900, height: 280, zIndex: 6 }}>
          {shat <= 0 ? <div style={{ opacity: clamp(pIn * 3) }}><ProblemFace /></div> : SHARDS.map((s, i) => {
            const e = eo(shat);
            return <div key={i} style={{ position: "absolute", left: 0, top: 0, width: 900, height: 280, clipPath: `polygon(${s.poly})`, transform: `translate(${s.dx * e}px, ${s.dy * e + 260 * shat * shat}px) rotate(${s.rot * e}deg)`, opacity: 1 - clamp((shat - 0.45) / 0.55) }}><ProblemFace /></div>;
          })}
        </Tilt>
      )}
      {/* hidden thinking tokens */}
      {t < T.brk + 0.05 && chips.map((c, i) => (
        <Pop key={i} t={t} a={c.at} from={0.5} o0={T.brk - 0.1} o1={T.brk + 0.1} style={{ left: c.x, top: c.y }}>
          <Bob t={t + i} a={8}><div style={{ border: `5px dashed ${INK}`, borderRadius: 30, padding: "8px 26px", fontSize: 46, fontWeight: 700, background: C.card, ...FF }}>{c.text}</div></Bob>
        </Pop>
      ))}
      <Pop t={t} a={T.tokens} o0={T.brk - 0.1} o1={T.brk + 0.1} from={0.9} style={{ left: 0, top: 1040, width: W }}>
        <div style={{ textAlign: "center", fontSize: 34, fontWeight: 700, color: OR, letterSpacing: 3 }}>EXTRA TOKENS BEFORE THE ANSWER</div>
      </Pop>
      {/* chain of thought title + chain */}
      {t > T.chain && t < T.brk + 0.25 && (
        <div style={{ opacity: fadeChain }}>
          <Stretch t={t} a={T.chain} size={96} color={INK} style={{ left: 0, width: W, top: 1130, textAlign: "center" }}>CHAIN OF THOUGHT</Stretch>
          <div style={{ position: "absolute", left: 120, top: 1370, width: 840, height: 20, borderRadius: 10, background: BL, transformOrigin: "0 50%", transform: `scaleX(${eo(prog(t, T.chain + 0.1, T.chain + 0.7))})` }} />
          {[0, 1, 2, 3, 4].map((i) => {
            const p = eb(prog(t, T.chain + 0.15 + i * 0.12, T.chain + 0.5 + i * 0.12));
            return <div key={i} style={{ position: "absolute", left: 120 + i * 210 - 45, top: 1380 - 45, width: 90, height: 90, borderRadius: 45, background: i === 4 ? LM : C.white, border: `6px solid ${INK}`, transform: `scale(${p})`, boxShadow: SH(5) }} />;
          })}
          <div style={{ position: "absolute", left: 120 + dotP * 840 - 28, top: 1380 - 28, width: 56, height: 56, borderRadius: 28, background: OR, border: `5px solid ${INK}`, boxShadow: `0 0 40px 12px rgba(255,122,26,0.55)`, opacity: dotP > 0 && dotP < 1 ? 1 : 0 }} />
        </div>
      )}
      {/* the step cards */}
      <div style={{ position: "absolute", left: 100, top: 330 + 100, width: 12, height: 640 * eo(prog(t, T.brk + 0.3, T.steps + 0.3)), background: BL, borderRadius: 6, opacity: t > T.brk ? 1 : 0 }} />
      {STEPS.map((s, i) => {
        const p = eb(prog(t, s.at, s.at + 0.4));
        return (
          <div key={i} style={{ position: "absolute", left: 150, top: 330 + i * 250, width: 840, height: 200, opacity: clamp(p * 3), transform: `translateX(${(1 - p) * 220}px) rotateY(${(1 - p) * -35}deg)` }}>
            <Card fill={s.fill} style={{ position: "relative", width: 840, height: 200, display: "flex", alignItems: "center", gap: 30, padding: "0 36px" }}>
              <Circle size={96} fill={i === 2 ? OR : BL} style={{ color: "#fff", fontSize: 54, fontWeight: 700 }}>{i + 1}</Circle>
              <span style={{ fontSize: 66, fontWeight: 700 }}>{s.text}</span>
              {i === 2 && <span style={{ position: "absolute", right: 28 }}><Ico name="check" size={70} sw={3.6} color={INK} /></span>}
            </Card>
          </div>
        );
      })}
      {/* another approach */}
      <Pop t={t} a={T.different} from={0.6} style={{ left: 150, top: 1120, width: 840, height: 220 }}>
        <div style={{ width: 840, height: 220, borderRadius: 36, border: `6px dashed ${INK}`, background: C.card, display: "flex", alignItems: "center", gap: 28, padding: "0 36px", boxSizing: "border-box", ...FF, color: INK }}>
          <Circle size={96} fill={LM}><Ico name="refresh" size={56} sw={2.6} /></Circle>
          <div><div style={{ fontSize: 32, fontWeight: 700, color: OR, letterSpacing: 3 }}>ANOTHER WAY</div><div style={{ fontSize: 56, fontWeight: 700 }}>17 × 25 − 17 = 408</div></div>
        </div>
      </Pop>
    </Sc>
  );
};

/* ================= SCENE 4: reinforcement learning ================= */
const TRIES = [{ n: "Try 1", v: 3, at: T.tries - 0.1 }, { n: "Try 2", v: 9, at: T.tries + 0.4 }, { n: "Try 3", v: 6, at: T.solutions }];
const S4: React.FC<{ t: number }> = ({ t }) => {
  const how = 1 - eio(prog(t, T.reinf - 0.25, T.reinf));
  const scoreP = (t - T.reward) / (T.results - T.reward + 0.4);
  const best = eo(prog(t, T.better, T.better + 0.4));
  return (
    <Sc t={t} a={E.s3} b={E.s4}>
      {how > 0.01 && t < T.reinf && (
        <div style={{ position: "absolute", left: 60, width: W - 120, top: 300, textAlign: "center", fontSize: 130, fontWeight: 700, lineHeight: 1.05, opacity: how * eo(prog(t, T.how, T.how + 0.3)), transform: `scale(${lerp(0.9, 1, eo(prog(t, T.how, T.how + 0.4)))})`, ...FF }}>
          How do they <span style={{ color: OR }}>learn</span> this?
        </div>
      )}
      <Stretch t={t} a={T.reinf} size={104} color={BL} style={{ left: 0, width: W, top: 170, textAlign: "center" }}>REINFORCEMENT</Stretch>
      <div style={{ position: "absolute", left: 0, width: W, top: 300, textAlign: "center", opacity: t > T.learning ? 1 : 0 }}>
        <Stretch t={t} a={T.learning} size={164} color={INK} style={{ left: 0, width: W, top: 0, textAlign: "center" }}>
          <span style={{ position: "relative", display: "inline-block", padding: "0 26px" }}><span style={{ position: "absolute", left: 0, right: 0, top: 28, bottom: -4, background: LM, borderRadius: 26, border: `6px solid ${INK}`, transform: "rotate(-2deg)", zIndex: -1 }} />LEARNING</span>
        </Stretch>
      </div>
      {TRIES.map((tr, i) => {
        const p = eb(prog(t, tr.at, tr.at + 0.4));
        const isBest = i === 1;
        const cnt = Math.round(tr.v * clamp(scoreP));
        const hl = isBest ? best : 0;
        return (
          <div key={i} style={{ position: "absolute", left: 70, top: 640 + i * 250, width: 940, height: 210, opacity: clamp(p * 3), transform: `translateX(${(1 - p) * -200}px) scale(${1 + hl * 0.04})`, zIndex: isBest ? 5 : 1 }}>
            <Card fill={isBest && hl > 0.3 ? LM : C.white} style={{ position: "relative", width: 940, height: 210, display: "flex", alignItems: "center", gap: 30, padding: "0 36px", boxShadow: SH(10 + hl * 6) }}>
              <Circle size={90} fill={i === 1 ? OR : BL} style={{ color: "#fff", fontSize: 44, fontWeight: 700 }}>{i + 1}</Circle>
              <div style={{ width: 190, fontSize: 56, fontWeight: 700 }}>{tr.n}</div>
              <div style={{ flex: 1 }}>
                <div style={{ height: 46, borderRadius: 23, background: C.soft, border: `5px solid ${INK}`, overflow: "hidden", boxSizing: "border-box" }}>
                  <div style={{ width: `${(tr.v / 10) * 100 * eo(clamp(scoreP))}%`, height: "100%", background: isBest ? OR : BL }} />
                </div>
              </div>
              <div style={{ width: 130, textAlign: "right", fontSize: 64, fontWeight: 700 }}>{scoreP > 0 ? cnt : "–"}<span style={{ fontSize: 34, color: C.dim }}>/10</span></div>
              {isBest && t > T.higher && <span style={{ position: "absolute", right: -24, top: -34, transform: `scale(${eb(prog(t, T.higher, T.higher + 0.4))}) rotate(14deg)` }}><Circle size={100} fill={OR}><Ico name="star" size={58} color="#fff" sw={2.4} /></Circle></span>}
            </Card>
          </div>
        );
      })}
      <Pop t={t} a={T.reward} from={0.8} style={{ left: 0, top: 1420, width: W }}>
        <div style={{ textAlign: "center", fontSize: 40, fontWeight: 700, color: INK, letterSpacing: 4 }}>REWARD SCORE</div>
      </Pop>
      <div style={{ position: "absolute", left: 70, top: 1500, fontSize: 28, fontWeight: 500, color: C.dim, ...FF }}>Illustrative scores</div>
      <Sparks t={t} at={T.higher} x={780} y={900} />
      <Burst t={t} at={T.higher} x={540} y={900} r={420} color={LM} />
    </Sc>
  );
};

/* ================= SCENE 5: spot the mistake, switch approach (3D flip) ================= */
const S5: React.FC<{ t: number }> = ({ t }) => {
  const flip = eio(prog(t, T.sw, T.sw + 0.65));
  const ang = flip * 180;
  const swipe = eo(prog(t, T.recog, T.recog + 0.45));
  const shake = t > T.mistakes && t < T.sw ? Math.sin((t - T.mistakes) * 40) * 6 * Math.exp(-(t - T.mistakes) * 3) : 0;
  return (
    <Sc t={t} a={E.s4} b={E.s5}>
      <Pop t={t} a={T.training + 0.05} style={{ left: 290, top: 190, width: 500 }}>
        <Pill bg={flip > 0.5 ? LM : OR} fg={flip > 0.5 ? INK : "#fff"} size={44} style={{ width: 500, justifyContent: "center" }}>{flip > 0.5 ? "FIXED" : "A MISTAKE"}</Pill>
      </Pop>
      <Pop t={t} a={T.training + 0.2} style={{ left: 90, top: 330, width: 900, height: 520 }}>
        <Tilt rx={6} ry={0} style={{ left: 0, top: 0, width: 900, height: 520 }}>
          <div style={{ position: "relative", width: 900, height: 520, transform: `translateX(${shake}px) rotateY(${ang}deg)`, transformStyle: "preserve-3d" }}>
            <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }}>
              <Card style={{ position: "relative", width: 900, height: 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 40, fontWeight: 700, color: C.dim, letterSpacing: 3 }}>STEP 2</div>
                <div style={{ position: "relative", fontSize: 140, fontWeight: 700, marginTop: 10 }}>17 × 4 = <span style={{ color: OR }}>78</span>
                  <div style={{ position: "absolute", left: 360, bottom: 6, height: 14, width: 320 * swipe, background: OR, borderRadius: 8, transform: "rotate(-3deg)" }} />
                </div>
                <Stamp t={t} at={T.mistakes} text="WRONG" size={54} rot={-8} style={{ right: 30, top: 24 }} />
              </Card>
            </div>
            <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
              <Card fill={LM} style={{ position: "relative", width: 900, height: 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 3 }}>NEW APPROACH</div>
                <div style={{ fontSize: 140, fontWeight: 700, marginTop: 10 }}>17 × 4 = 68</div>
                <span style={{ position: "absolute", right: 36, top: 30 }}><Circle size={110} fill={OR}><Ico name="check" size={70} color="#fff" sw={3.6} /></Circle></span>
              </Card>
            </div>
          </div>
        </Tilt>
      </Pop>
      <Pop t={t} a={T.recog + 0.15} style={{ left: 120, top: 1010, width: 840, height: 140 }}>
        <Card style={{ position: "relative", width: 840, height: 140, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", borderRadius: 40 }}>
          <Circle size={84} fill={OR}><Ico name="search" size={46} color="#fff" sw={2.6} /></Circle><span style={{ fontSize: 50, fontWeight: 700 }}>Spots the mistake</span>
        </Card>
      </Pop>
      <Pop t={t} a={T.sw + 0.6} style={{ left: 120, top: 1200, width: 840, height: 140 }}>
        <Card fill={LM} style={{ position: "relative", width: 840, height: 140, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", borderRadius: 40 }}>
          <Circle size={84} fill={BL}><Ico name="refresh" size={46} color="#fff" sw={2.6} /></Circle><span style={{ fontSize: 50, fontWeight: 700 }}>Switches approach</span>
        </Card>
      </Pop>
      <Burst t={t} at={T.sw + 0.55} x={540} y={590} r={400} color={LM} />
    </Sc>
  );
};

/* ================= SCENE 6: more thinking time ================= */
const BARS = [{ l: "Short", h: 170, at: T.time6 + 0.05, c: C.soft }, { l: "Medium", h: 330, at: T.improve - 0.1, c: BL }, { l: "Long", h: 500, at: T.improve + 0.7, c: OR }];
const AREAS = [{ t: "Math", g: "÷", at: T.math }, { t: "Coding", g: "</>", at: T.coding }, { t: "Logic", g: "→", at: T.logic }];
const S6: React.FC<{ t: number }> = ({ t }) => {
  const zoom = lerp(1, 1.08, eio(prog(t, T.improve, T.math)));
  return (
    <Sc t={t} a={E.s5} b={E.s6}>
      <Stretch t={t} a={T.thinking6} size={120} color={INK} style={{ left: 0, width: W, top: 170, textAlign: "center" }}>MORE THINKING</Stretch>
      <Stretch t={t} a={T.time6} size={150} color={BL} style={{ left: 0, width: W, top: 320, textAlign: "center" }}>TIME ↑</Stretch>
      <div style={{ position: "absolute", left: 70, top: 560, width: 940, height: 680, transform: `scale(${zoom})`, transformOrigin: "50% 100%" }}>
        <Pop t={t} a={T.time6} from={0.9} style={{ left: 0, top: 0, width: 940, height: 680 }}>
          <Card fill={C.card} style={{ position: "relative", width: 940, height: 680, padding: 36 }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: C.dim, letterSpacing: 3 }}>PERFORMANCE ↑</div>
            <div style={{ position: "absolute", left: 60, right: 60, bottom: 90, height: 520, display: "flex", alignItems: "flex-end", justifyContent: "space-around" }}>
              {BARS.map((b, i) => {
                const p = eb(prog(t, b.at, b.at + 0.6));
                return (
                  <div key={i} style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ width: 230, height: b.h * p, background: b.c, border: `6px solid ${INK}`, borderRadius: 26, boxShadow: SH(8), transformOrigin: "bottom" }} />
                  </div>
                );
              })}
            </div>
            <div style={{ position: "absolute", left: 60, right: 60, bottom: 30, display: "flex", justifyContent: "space-around", fontSize: 38, fontWeight: 700 }}>
              {BARS.map((b) => <div key={b.l} style={{ width: 230, textAlign: "center" }}>{b.l}</div>)}
            </div>
            <div style={{ position: "absolute", right: 40, top: 40, fontSize: 26, fontWeight: 500, color: C.dim }}>Illustrative</div>
          </Card>
        </Pop>
      </div>
      {AREAS.map((a, i) => (
        <Pop key={a.t} t={t} a={a.at} from={0.5} style={{ left: 70 + i * 322, top: 1330, width: 296, height: 220 }}>
          <Card style={{ position: "relative", width: 296, height: 220, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 34 }} fill={i === 1 ? LM : C.white}>
            <div style={{ fontSize: 76, fontWeight: 700, color: i === 1 ? INK : BL, lineHeight: 1 }}>{a.g}</div>
            <div style={{ fontSize: 46, fontWeight: 700 }}>{a.t}</div>
          </Card>
        </Pop>
      ))}
    </Sc>
  );
};

/* ================= SCENE 7: trade-off, split screen ================= */
const S7: React.FC<{ t: number }> = ({ t }) => {
  const wipe = eio(prog(t, T.trade - 0.15, T.trade + 0.4));
  const fillC = eo(prog(t, T.compute, T.power + 0.5));
  return (
    <Sc t={t} a={E.s6} b={E.s7}>
      {/* split line wipes down */}
      <div style={{ position: "absolute", left: 534, top: 160, width: 12, height: 1290 * wipe, background: INK, borderRadius: 6, zIndex: 8 }} />
      {/* left: better answers */}
      <div style={{ position: "absolute", left: 40, top: 160, width: 480, height: 1290, opacity: wipe, transform: `translateX(${(1 - wipe) * -120}px) perspective(1400px) rotateY(${(1 - wipe) * 25}deg)` }}>
        <Card fill={LM} style={{ position: "relative", width: 480, height: 1290, padding: 36, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 3, marginTop: 10 }}>THE GAIN</div>
          <Circle size={240} fill={BL}><Ico name="check" size={150} color="#fff" sw={3.4} /></Circle>
          <div style={{ fontSize: 70, fontWeight: 700, textAlign: "center", lineHeight: 1.05 }}>Better<br />answers</div>
          <div style={{ fontSize: 40, fontWeight: 700, textAlign: "center", color: C.dim }}>math · code · logic</div>
        </Card>
      </div>
      {/* right: the cost */}
      <div style={{ position: "absolute", left: 560, top: 160, width: 480, height: 1290, opacity: wipe, transform: `translateX(${(1 - wipe) * 120}px) perspective(1400px) rotateY(${(1 - wipe) * -25}deg)` }}>
        <Card fill="#FFE4D1" style={{ position: "relative", width: 480, height: 1290, padding: 36 }}>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 3, marginTop: 10, textAlign: "center" }}>THE PRICE</div>
          <Pop t={t} a={T.compute - 0.2} from={0.8} style={{ left: 36, top: 100, width: 408 }}>
            <div style={{ fontSize: 40, fontWeight: 700, textAlign: "center" }}>More computing power</div>
            <div style={{ marginTop: 18, height: 64, borderRadius: 32, background: C.white, border: `5px solid ${INK}`, overflow: "hidden", boxSizing: "border-box" }}><div style={{ width: `${fillC * 92}%`, height: "100%", background: OR }} /></div>
          </Pop>
          <Pop t={t} a={T.costs - 0.1} style={{ left: 36, top: 380, width: 408, height: 270 }}>
            <Card fill="#fff" style={{ position: "relative", width: 408, height: 270, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 34 }}>
              <Circle size={110} fill={OR}><Ico name="coin" size={64} color="#fff" sw={2.4} /></Circle>
              <div style={{ fontSize: 56, fontWeight: 700 }}>Higher costs</div>
            </Card>
          </Pop>
          <Pop t={t} a={T.slower - 0.1} style={{ left: 36, top: 700, width: 408, height: 270 }}>
            <Card fill="#fff" style={{ position: "relative", width: 408, height: 270, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 34 }}>
              <Circle size={110} fill={BL}><Ico name="clock" size={64} color="#fff" sw={2.4} /></Circle>
              <div style={{ fontSize: 56, fontWeight: 700 }}>Slower</div>
            </Card>
          </Pop>
        </Card>
      </div>
      <Stamp t={t} at={T.still} text="STILL CAN BE WRONG" size={62} rot={-4} style={{ left: 120, top: 1330, zIndex: 30 }} />
      <Burst t={t} at={T.still} x={540} y={1380} r={380} />
    </Sc>
  );
};

/* ================= SCENE 8: circle wipe, comments ================= */
const COMM = [{ w: 600, at: 0.5, c: LM }, { w: 520, at: 0.95, c: OR }, { w: 660, at: 1.4, c: C.soft }];
const S8: React.FC<{ t: number }> = ({ t }) => {
  const w0 = E.s7 - 0.1;
  const R = eio(prog(t, w0, w0 + 0.7)) * 150;
  if (t < w0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, background: BL, clipPath: `circle(${R}% at 50% 50%)`, ...FF }}>
      <Pop t={t} a={T.reasoning8 - 0.2} from={0.6} style={{ left: 60, top: 220, width: 440, height: 270 }}>
        <Card fill={LM} style={{ position: "relative", width: 440, height: 270, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 36 }}>
          <Circle size={90} fill={BL}><Ico name="check" size={54} color="#fff" sw={3.4} /></Circle>
          <div style={{ fontSize: 44, fontWeight: 700, textAlign: "center", lineHeight: 1.05 }}>Reasoning<br />model</div>
        </Card>
      </Pop>
      <Pop t={t} a={T.chatbot - 0.2} from={0.6} style={{ left: 580, top: 220, width: 440, height: 270 }}>
        <Card fill="#fff" style={{ position: "relative", width: 440, height: 270, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 36 }}>
          <Circle size={90} fill={OR}><Ico name="x" size={54} color="#fff" sw={3.4} /></Circle>
          <div style={{ fontSize: 44, fontWeight: 700, textAlign: "center", lineHeight: 1.05 }}>Regular<br />chatbot</div>
        </Card>
      </Pop>
      <Pop t={t} a={T.chatbot + 0.5} from={0.3} style={{ left: 490, top: 310, width: 100, height: 100 }}><Circle size={100} fill={OR} style={{ color: "#fff", fontSize: 34, fontWeight: 700 }}>vs</Circle></Pop>
      <Pop t={t} a={T.tell - 0.1} style={{ left: 60, top: 640, width: 960, height: 700 }}>
        <Card style={{ position: "relative", width: 960, height: 700, padding: "30px 40px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 52, fontWeight: 700 }}><Ico name="chat" size={60} sw={2.2} /> Comments</div>
          {COMM.map((c, i) => {
            const p = eb(prog(t, T.tell + c.at, T.tell + c.at + 0.4));
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 40, opacity: clamp(p * 2.5), transform: `translateY(${(1 - p) * 60}px)` }}>
                <Circle size={104} fill={c.c}><Ico name="user" size={56} sw={2.2} /></Circle>
                <div>
                  <div style={{ width: 220, height: 22, borderRadius: 11, background: INK }} />
                  <div style={{ width: c.w - 200, height: 22, borderRadius: 11, background: C.soft, marginTop: 16 }} />
                  <div style={{ width: c.w - 330, height: 22, borderRadius: 11, background: C.soft, marginTop: 12 }} />
                </div>
              </div>
            );
          })}
        </Card>
      </Pop>
      <Pop t={t} a={T.comments + 0.2} from={0.9} style={{ left: 0, top: 1450, width: W }}>
        <div style={{ textAlign: "center", fontSize: 46, fontWeight: 700, letterSpacing: 6, color: "#fff" }}>SAUD AHMAD</div>
      </Pop>
    </div>
  );
};

/* ================= captions, background, sound ================= */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x, i) => t >= (i === 0 ? 0.5 : x.t0) - 0.05 && t < x.t1 + 0.05);
  if (!c) return null;
  const s = Math.max(c.t0, 0.5);
  const a = eo(prog(t, s, s + 0.15));
  return (
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1660, textAlign: "center", ...FF, fontWeight: 700, fontSize: 60, color: INK, opacity: a, lineHeight: 1.15 }}>
      <span style={{ background: "rgba(255,255,255,0.95)", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "4px 18px", borderRadius: 18 }}>{c.text}</span>
    </div>
  );
};

/** I: parallax depth. grid, big blobs and small floaters move at different speeds */
const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ backgroundImage: `radial-gradient(${INK} 2.6px, transparent 2.7px)`, backgroundSize: "60px 60px", backgroundPosition: `${t * 6}px ${t * 10}px`, opacity: 0.08 }} />
    {[{ x: 120, y: 420, r: 280, c: "rgba(47,107,255,0.10)", s: 0.25 }, { x: 980, y: 1050, r: 340, c: "rgba(182,242,60,0.28)", s: 0.18 }, { x: 160, y: 1480, r: 250, c: "rgba(255,122,26,0.10)", s: 0.3 }].map((b, i) => (
      <div key={i} style={{ position: "absolute", left: b.x - b.r + Math.sin(t * b.s * 2 + i) * 50, top: b.y - b.r + Math.cos(t * b.s * 2 + i * 2) * 60 - t * 4, width: b.r * 2, height: b.r * 2, borderRadius: "50%", background: b.c }} />
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div key={i} style={{ position: "absolute", left: (i * 211 + 60) % 1000 + Math.sin(t * 0.8 + i) * 18, top: (((i * 397 + 150) % 1500) + 1500 - t * (22 + i * 5)) % 1500 + 100, width: 18 + (i % 3) * 8, height: 18 + (i % 3) * 8, borderRadius: i % 2 ? "50%" : 5, background: i % 3 === 0 ? LM : i % 3 === 1 ? BL : OR, opacity: 0.55, transform: `rotate(${t * 40 + i * 30}deg)` }} />
    ))}
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 10, background: "rgba(15,26,46,0.08)" }}><div style={{ width: `${clamp(t / END) * 100}%`, height: "100%", background: OR }} /></div>
  </AbsoluteFill>
);

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const Sound: React.FC = () => {
  const sorted = [...CUES].sort((a, b) => a.at - b.at);
  const MUSIC_LEN = 80;
  const lvl = (f: number) => {
    const t = f / FPS;
    return 0.10 * interpolate(t, [0, 1.2, END - 2.0, END - 0.05], [0.3, 1, 1, 0], cl) * (t > VOICE_END ? interpolate(t, [VOICE_END, VOICE_END + 0.6], [1, 1.5], cl) : 0.6);
  };
  return (
    <>
      <Audio src={staticFile("dt_rs/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(MUSIC_LEN)} layout="none"><Audio src={staticFile("dt_rs/music.mp3")} volume={(f) => lvl(f) * interpolate(f / FPS, [MUSIC_LEN - 4, MUSIC_LEN], [1, 0], cl)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.6)} layout="none">
          <Audio src={staticFile(`dt_rs/sfx/${c.file}.wav`)} volume={(f) => c.vol * interpolate(f / FPS, [1.2, 1.6], [1, 0], cl)} />
        </Sequence>
      ))}
    </>
  );
};

/* ================= root ================= */
export const DtRsVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  const sh = SHAKES.reduce((a, s) => { const d = t - s; return d >= 0 && d < 0.6 ? a + Math.exp(-d * 9) * Math.sin(d * 70) : a; }, 0);
  return (
    <AbsoluteFill style={{ background: C.white, overflow: "hidden", fontFamily: FONT }}>
      <Background t={t} />
      <AbsoluteFill style={{ transform: `translate(${sh * 8}px, ${sh * -6}px)` }}>
        <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} />
      </AbsoluteFill>
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.white, opacity: prog(t, END - 0.7, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
void LE;
