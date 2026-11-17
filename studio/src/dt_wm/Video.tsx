import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile } from "remotion";
import { C, CAPS, CUES, FPS, K, KE, LS, LE, Q, TOTAL, VOICE_END, W, WI, WL, clamp, eb, eio, eo, lerp, prog, sf } from "./common";
import { FONT, loadFonts } from "./fonts";
import { Ico, Pill, Pop, SH, useT } from "./Parts";

export const DT_WM_TOTAL = TOTAL;
const FF: React.CSSProperties = { fontFamily: FONT };
const END = TOTAL / FPS;

/* ================= TIMES (all from the spoken words) ================= */
const T = {
  gpt: K("s01", "ChatGPT", 1, 0.1), or: K("s01", "or", 1, 0.05), claude: K("s01", "Claude", 1, 0.1),
  which: K("s01", "Which", 1, 0.05), conf: K("s01", "confidently"), made: K("s01", "made", 1, 0.1),
  s2: LS("s02"), first: K("s02", "first", 1, 0.05), why: K("s02", "why", 1, 0.05), ai: K("s02", "AI", 1, 0.05), models: K("s02", "models", 1, 0.05), things: K("s02", "things", 1, 0.05),
  s3: LS("s03"), doesnt: K("s03", "doesn't"), lookup: K("s03", "look"), facts: K("s03", "facts", 1, 0.05),
  predicts: K("s03", "predicts"), next: K("s03", "next"), patterns: K("s03", "patterns"), training: K("s03", "training"),
  s4: LS("s04"), well: K("s04", "well"), usually: K("s04", "usually"), right: K("s04", "right", 1, 0.05),
  obscure: K("s04", "obscure"), notEnough: K("s04", "not"), enough: K("s04", "enough"), info: K("s04", "information"),
  s5: LS("s05"), admitting: K("s05", "admitting"), that: K("s05", "that", 1, 0.05), produce: K("s05", "produce"), believable: K("s05", "believable"),
  name: K("s05", "name"), date: K("s05", "date"), fake: K("s05", "fake"), paper: K("s05", "paper", 1, 0.05), halluc: K("s05", "hallucination", 1, 0.15), aiH: K("s05", "AI", 1, 0.1),
  s6: LS("s06"), truthful: K("s06", "truthful"), wrong: K("s06", "wrong"), no: K("s06", "No", 1, 0.1), both: K("s06", "Both", 1, 0.1), can: K("s06", "can"),
  hall6: K("s06", "hallucinate"), depending: K("s06", "depending"), version: K("s06", "version"), question: K("s06", "question"), information: K("s06", "information"),
  s7a: LS("s07a"), reduce: K("s07a", "reduce"), one: K("s07a", "one"), instruction: K("s07a", "instruction"),
  s7b: LS("s07b"), add: K("s07a", "Add"), prompt: K("s07a", "prompt"),
  s7c: LS("s07c"), eliminate: K("s07c", "eliminate"), helps: K("s07c", "helps"), admit: K("s07c", "admit"), guessing: K("s07c", "guessing"),
  s8: LS("s08"), gpt8: K("s08", "ChatGPT", 1, 0.1), claude8: K("s08", "Claude", 1, 0.1), fake8: K("s08", "fake"), tell: K("s08", "Tell"), comments: K("s08", "comments"),
};
const E = {
  s1: T.s2 - 0.1, s2: T.s3 - 0.1, s3: T.s4 - 0.1, s4: T.s5 - 0.1, s5: T.s6 - 0.12, s6: T.s7a - 0.12,
  s7a: T.add - 0.15, s7b: T.s7c - 0.05, s7c: T.s8 - 0.1,
};

/* ================= SOUND CUES ================= */
const POPS = ["ui_pop_1", "ui_pop_2", "ui_pop_3", "ui_pop_4", "bubble_pop_1", "bubble_pop_2"];
let pi = 0;
const pop = (at: number, v = 0.2) => Q(at, POPS[pi++ % POPS.length], v);
const tk = (at: number, v = 0.1) => Q(at, "tick", v);
const hit = (at: number, v = 0.26) => Q(at, "impact_soft_1", v);
const slide = (at: number, v = 0.14) => Q(at, pi++ % 2 ? "ui_slide_in_1" : "ui_slide_in_3", v);

/* scene 1: logos arrive with a punchy hit (only 2 whooshes in the whole video) */
Q(T.gpt - 0.12, "whoosh_hit_1", 0.3); hit(T.gpt + 0.1, 0.3);
Q(T.or, "switch_click_3", 0.16);
Q(T.claude - 0.2, "whoosh_hit_3", 0.2); hit(T.claude + 0.1, 0.3);
pop(T.which, 0.16); pop(T.conf, 0.2); Q(T.conf + 0.1, "message_send_1", 0.12);
hit(T.made, 0.28); Q(T.made + 0.02, "error_buzz_1", 0.1);
/* scene 2 */
slide(E.s1 + 0.02); tk(T.first); pop(T.ai, 0.2); [T.why, T.models, T.things].forEach((a) => tk(a, 0.13));
Q(T.things + 0.25, "ui_confirm_2", 0.12);
/* scene 3 */
slide(E.s2 + 0.02, 0.12); pop(T.s3 + 0.2, 0.18); Q(T.lookup, "mouse_click_1", 0.14); Q(T.facts, "lock_snap_1", 0.22); hit(T.facts + 0.02, 0.2);
slide(T.predicts - 0.25, 0.14); Q(T.predicts, "keyboard_typing_1", 0.1);
Q(T.next, "data_blips_1", 0.12); [0, 0.14, 0.28].forEach((d) => pop(T.next + 0.05 + d, 0.12));
Q(T.patterns, "switch_click_1", 0.18); pop(T.training, 0.2); Q(T.training + 0.12, "ui_confirm_3", 0.14);
/* scene 4 */
slide(E.s3 + 0.02, 0.12); pop(T.well, 0.2); Q(T.well + 0.35, "data_blips_1", 0.1); Q(T.usually, "success_chime_1", 0.12);
pop(T.right + 0.05, 0.14);
pop(T.obscure - 0.1, 0.2); Q(T.obscure + 0.5, "data_blips_1", 0.08); Q(T.enough, "notification_ping_1", 0.16); Q(T.info, "ui_confirm_1", 0.14);
/* scene 5 */
slide(E.s4 + 0.02, 0.12); pop(T.s5 + 0.1, 0.16); pop(T.admitting, 0.2); Q(T.that, "lock_snap_1", 0.2);
Q(T.produce - 0.2, "message_send_1", 0.14); Q(T.produce, "ui_confirm_1", 0.2);
Q(T.believable, "success_chime_1", 0.12);
[T.name, T.date, T.fake].forEach((a) => { pop(a - 0.05, 0.22); Q(a + 0.12, "ui_confirm_3", 0.1); });
Q(T.aiH - 0.45, "riser_short_3", 0.14); Q(T.aiH, "boom_cinematic_4", 0.26); hit(T.aiH + 0.02, 0.3);
[0.35, 0.6, 0.85].forEach((d) => Q(T.aiH + d, "error_buzz_1", 0.05));
/* scene 6 */
slide(E.s5 + 0.02, 0.12); pop(T.s6 + 0.2, 0.18); pop(T.truthful - 0.1, 0.2); pop(T.wrong - 0.1, 0.2);
hit(T.no, 0.34); Q(T.no + 0.02, "lock_snap_1", 0.22);
pop(T.both, 0.2); Q(T.hall6, "notification_ping_1", 0.2); hit(T.hall6, 0.22);
[T.version, T.question, T.information].forEach((a) => { pop(a - 0.1, 0.22); Q(a + 0.1, "switch_click_3", 0.12); });
/* scene 7a */
slide(E.s6 + 0.02, 0.12); tk(T.reduce, 0.12); Q(T.one - 0.1, "ui_confirm_3", 0.2); hit(T.one, 0.28); tk(T.instruction, 0.13);
/* scene 7b/7c */
slide(T.add - 0.1, 0.16); Q(T.add + 0.1, "keyboard_typing_1", 0.1);
/* scene 8 */
slide(E.s7c + 0.02, 0.12); hit(T.gpt8, 0.28); pop(T.gpt8 - 0.05, 0.16); hit(T.claude8, 0.28); pop(T.claude8 - 0.05, 0.16);
hit(T.fake8, 0.3); Q(T.fake8 + 0.02, "error_buzz_1", 0.1);
pop(T.tell, 0.2); Q(T.tell + 0.25, "message_send_1", 0.14); [0.6, 1.0, 1.4].forEach((d) => pop(T.tell + d, 0.15)); Q(T.comments + 0.4, "success_chime_1", 0.14);

/* hits that shake the screen a little */
const SHAKES = [T.gpt + 0.1, T.claude + 0.1, T.made, T.aiH + 0.02, T.no, T.one, T.fake8];

/* ================= BASIC BUILDING BLOCKS ================= */
/** scene wrapper: visible from a-0.05 to b, slides/fades out in last 0.3s */
const Sc: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  if (t < a - 0.05 || t > b + 0.01) return null;
  const o = 1 - eio(prog(t, b - 0.3, b));
  return <div style={{ position: "absolute", inset: 0, opacity: o, transform: `translateY(${(1 - o) * -50}px)` }}>{children}</div>;
};

const Card: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: "absolute", background: C.white, border: `4px solid ${C.forest}`, borderRadius: 34, boxShadow: SH(10), boxSizing: "border-box", color: C.forest, ...FF, ...style }}>{children}</div>
);

const Stamp: React.FC<{ t: number; at: number; text: string; color?: string; rot?: number; size?: number; style?: React.CSSProperties }> = ({ t, at, text, color = C.orange, rot = -8, size = 64, style }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.2));
  const s = lerp(2.6, 1, p), settle = Math.sin(prog(t, at + 0.2, at + 0.5) * Math.PI) * 0.04;
  return (
    <div style={{ position: "absolute", opacity: clamp(p * 2), transform: `rotate(${rot}deg) scale(${s + settle})`, border: `8px solid ${color}`, color, background: "rgba(255,255,255,0.9)", borderRadius: 18, padding: "4px 26px", fontWeight: 700, fontSize: size, letterSpacing: 4, whiteSpace: "nowrap", boxShadow: SH(8), ...FF, ...style }}>{text}</div>
  );
};

/** impact burst: rings + rays at (x,y) */
const Burst: React.FC<{ t: number; at: number; x: number; y: number; color?: string; r?: number }> = ({ t, at, x, y, color = C.orange, r = 260 }) => {
  const p = prog(t, at, at + 0.55);
  if (p <= 0 || p >= 1) return null;
  const e = eo(p);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: 20 }}>
      {[1, 0.7].map((k, i) => <div key={i} style={{ position: "absolute", left: -r * e * k, top: -r * e * k, width: r * e * k * 2, height: r * e * k * 2, borderRadius: "50%", border: `${lerp(14, 2, p) * (i ? 0.6 : 1)}px solid ${color}`, opacity: (1 - p) * (i ? 0.6 : 0.9), boxSizing: "border-box" }} />)}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2, d0 = r * 0.35 * e + 40, d1 = r * 0.9 * e + 60;
        return <div key={i} style={{ position: "absolute", left: Math.cos(a) * d0, top: Math.sin(a) * d0, width: d1 - d0, height: 8, borderRadius: 4, background: color, opacity: (1 - p) * 0.9, transformOrigin: "0 50%", transform: `rotate(${a}rad)` }} />;
      })}
    </div>
  );
};

type Which = "gpt" | "claude";
/** real logos, plain and unaltered, on a neutral white tile */
const Logo: React.FC<{ t: number; at: number; which: Which; x: number; y: number; size?: number; label?: boolean; slamFrom?: number }> = ({ t, at, which, x, y, size = 320, label = true, slamFrom = 2.4 }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.26));
  const s = lerp(slamFrom, 1, p) + Math.sin(prog(t, at + 0.26, at + 0.6) * Math.PI) * 0.035;
  const mark = size * 0.56;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, zIndex: 10, opacity: clamp(p * 2.5), transform: `scale(${s})`, transformOrigin: "50% 50%" }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.22, background: C.white, border: `${Math.max(4, size * 0.016)}px solid ${C.forest}`, boxShadow: SH(size * 0.04), display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
        {which === "claude"
          ? <Img src={staticFile("dt_wm/logos/claude_spark.png")} style={{ width: mark, height: mark }} />
          : <Img src={staticFile("dt_wm/logos/openai_black.svg")} style={{ width: mark, height: mark }} />}
      </div>
      {label && <div style={{ textAlign: "center", marginTop: size * 0.07, fontSize: size * 0.15, fontWeight: 700, color: C.forest, ...FF }}>{which === "gpt" ? "ChatGPT" : "Claude"}</div>}
    </div>
  );
};

const Bob: React.FC<{ t: number; a?: number; speed?: number; children: React.ReactNode }> = ({ t, a = 8, speed = 2, children }) => <div style={{ transform: `translateY(${Math.sin(t * speed) * a}px)` }}>{children}</div>;

const Meter: React.FC<{ p: number; color: string; w?: number; h?: number }> = ({ p, color, w = 640, h = 44 }) => (
  <div style={{ width: w, height: h, borderRadius: h, border: `4px solid ${C.forest}`, background: C.soft, overflow: "hidden", boxSizing: "border-box" }}>
    <div style={{ width: `${clamp(p) * 100}%`, height: "100%", background: color, borderRadius: h }} />
  </div>
);

const Words: React.FC<{ t: number; items: { w: string; at: number; color?: string }[]; size: number; style?: React.CSSProperties }> = ({ t, items, size, style }) => (
  <div style={{ textAlign: "center", fontWeight: 700, fontSize: size, lineHeight: 1.1, color: C.forest, ...FF, ...style }}>
    {items.map((it, i) => {
      const p = eo(prog(t, it.at, it.at + 0.28));
      return <span key={i} style={{ display: "inline-block", marginRight: size * 0.22, opacity: p, transform: `translateY(${(1 - p) * 34}px) scale(${lerp(0.9, 1, p)})`, color: it.color ?? C.forest }}>{it.w}</span>;
    })}
  </div>
);

/* ================= SCENE 1: the question ================= */
const S1: React.FC<{ t: number }> = ({ t }) => {
  const bubbleP = eb(prog(t, T.conf - 0.1, T.conf + 0.35));
  return (
    <Sc t={t} a={0} b={E.s1}>
      <Pop t={t} a={0.35} from={0.8} style={{ left: 0, top: 150, width: W }}><div style={{ textAlign: "center", fontSize: 34, fontWeight: 700, letterSpacing: 8, color: C.orange, ...FF }}>ONE QUESTION</div></Pop>
      <Words t={t} size={92} style={{ position: "absolute", left: 60, width: W - 120, top: 230 }}
        items={[{ w: "Which", at: T.which }, { w: "AI", at: T.which + 0.2 }, { w: "makes", at: T.which + 0.4 }, { w: "things", at: T.which + 0.7, color: C.orange }, { w: "up", at: T.which + 0.9, color: C.orange }, { w: "more?", at: T.which + 1.1 }]} />
      <Logo t={t} at={T.gpt} which="gpt" x={290} y={740} size={340} />
      <Logo t={t} at={T.claude} which="claude" x={790} y={740} size={340} />
      <Burst t={t} at={T.gpt} x={290} y={740} />
      <Burst t={t} at={T.claude} x={790} y={740} color={C.mint} />
      <Pop t={t} a={T.or} from={0.3} style={{ left: 540 - 56, top: 740 - 56, width: 112, height: 112, zIndex: 12 }}>
        <div style={{ width: 112, height: 112, borderRadius: 56, background: C.orange, border: `5px solid ${C.forest}`, boxShadow: SH(6), display: "flex", alignItems: "center", justifyContent: "center", color: C.white, fontWeight: 700, fontSize: 48, ...FF }}>VS</div>
      </Pop>
      {/* confident answer */}
      <div style={{ position: "absolute", left: 120, top: 1160, width: 840, opacity: clamp(bubbleP * 2), transform: `scale(${lerp(0.8, 1, bubbleP)})`, transformOrigin: "50% 0" }}>
        <Card style={{ position: "relative", padding: "40px 44px", borderRadius: 44 }}>
          <div style={{ position: "absolute", left: 380, top: -34, width: 0, height: 0, borderLeft: "30px solid transparent", borderRight: "30px solid transparent", borderBottom: `34px solid ${C.forest}` }} />
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <span style={{ width: 80, height: 80, borderRadius: 40, background: C.mint, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ico name="check" size={46} sw={3} /></span>
            <div style={{ fontSize: 50, fontWeight: 700, lineHeight: 1.15 }}>"I'm 100% sure. Here is your answer!"</div>
          </div>
        </Card>
        <Pop t={t} a={T.conf + 0.1} style={{ left: 30, top: -4, transform: "none" }}>{null}</Pop>
        <Stamp t={t} at={T.made} text="MADE UP" rot={-7} size={92} style={{ left: 330, top: 175 }} />
      </div>
      <Burst t={t} at={T.made} x={700} y={1330} r={300} />
    </Sc>
  );
};

/* ================= SCENE 2: why? ================= */
const S2: React.FC<{ t: number }> = ({ t }) => {
  const qs = [{ x: 150, y: 330, at: T.why, s: 150 }, { x: 860, y: 520, at: T.models, s: 190 }, { x: 250, y: 1330, at: T.things, s: 170 }, { x: 820, y: 1360, at: T.things + 0.2, s: 120 }];
  return (
    <Sc t={t} a={E.s1} b={E.s2}>
      <Pop t={t} a={T.ai - 0.1} style={{ left: 540 - 110, top: 260, width: 220, height: 220 }}>
        <Bob t={t} a={10}>
          <div style={{ width: 220, height: 220, borderRadius: 110, background: C.mint, border: `6px solid ${C.forest}`, boxShadow: SH(10), display: "flex", alignItems: "center", justifyContent: "center", color: C.forest }}><Ico name="brain" size={130} sw={1.7} /></div>
        </Bob>
      </Pop>
      <Words t={t} size={78} style={{ position: "absolute", left: 80, width: W - 160, top: 540, color: C.dim }} items={[{ w: "But", at: E.s1 + 0.2 }, { w: "first,", at: T.first }]} />
      <Words t={t} size={124} style={{ position: "absolute", left: 60, width: W - 120, top: 660 }}
        items={[{ w: "Why", at: T.why }, { w: "do", at: T.why + 0.15 }, { w: "AI", at: T.ai, color: C.orange }, { w: "models", at: T.models }, { w: "make", at: T.models + 0.3 }, { w: "things", at: T.things, color: C.orange }, { w: "up?", at: T.things + 0.28, color: C.orange }]} />
      {qs.map((q, i) => (
        <Pop key={i} t={t} a={q.at} from={0.2} style={{ left: q.x - q.s / 2, top: q.y - q.s / 2, width: q.s, height: q.s }}>
          <div style={{ transform: `translateY(${Math.sin(t * 2.2 + i * 1.7) * 14}px) rotate(${Math.sin(t * 1.6 + i) * 8}deg)`, width: q.s, height: q.s, borderRadius: q.s / 2, background: i % 2 ? C.white : C.orange, color: i % 2 ? C.orange : C.white, border: `5px solid ${C.forest}`, boxShadow: SH(6), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: q.s * 0.7, ...FF }}>?</div>
        </Pop>
      ))}
    </Sc>
  );
};

/* ================= SCENE 3: it does not look up, it predicts ================= */
const S3: React.FC<{ t: number }> = ({ t }) => {
  const strike = eio(prog(t, T.lookup, T.facts));
  const cursor = Math.floor(t * 2.4) % 2 === 0;
  const cand = [["blue", 0.72], ["clear", 0.2], ["falling", 0.08]] as const;
  const pick = prog(t, T.patterns, T.patterns + 0.4);
  return (
    <Sc t={t} a={E.s2} b={E.s3}>
      {/* A: look up (crossed out) */}
      <Pop t={t} a={T.s3 + 0.1} style={{ left: 90, top: 130, width: 900, height: 270 }}>
        <Card style={{ position: "relative", width: 900, height: 270, display: "flex", alignItems: "center", gap: 28, padding: "0 40px", opacity: lerp(1, 0.55, strike) }}>
          <span style={{ width: 110, height: 110, borderRadius: 55, background: C.mint, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}><Ico name="search" size={60} sw={2.4} /></span>
          <div style={{ position: "relative" }}>
            <div style={{ fontSize: 58, fontWeight: 700 }}>Looks up facts</div>
            <div style={{ fontSize: 32, fontWeight: 500, color: C.dim, marginTop: 6 }}>like a search engine</div>
            <div style={{ position: "absolute", left: -12, top: 36, height: 10, width: `${strike * 112}%`, background: C.orange, borderRadius: 6, transform: "rotate(-2deg)" }} />
          </div>
          <Pop t={t} a={T.facts} from={0.2} style={{ right: 30, top: 70, width: 120, height: 120 }}>
            <div style={{ width: 120, height: 120, borderRadius: 60, background: C.orange, border: `5px solid ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.white }}><Ico name="x" size={72} sw={3.4} /></div>
          </Pop>
        </Card>
      </Pop>
      {/* B: predicts */}
      <Pop t={t} a={T.predicts - 0.1} style={{ left: 60, top: 470, width: 960, height: 770 }}>
        <Card style={{ position: "relative", width: 960, height: 770, padding: "36px 44px" }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: C.orange, letterSpacing: 3 }}>PREDICTS THE NEXT WORD</div>
          <div style={{ marginTop: 20, fontSize: 84, fontWeight: 700, display: "flex", alignItems: "center", gap: 20 }}>
            The sky is
            <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 250, height: 100, borderRadius: 22, background: pick > 0.5 ? C.mint : C.soft, border: `4px ${pick > 0.5 ? "solid" : "dashed"} ${C.forest}`, fontSize: 70 }}>
              {pick > 0.5 ? "blue" : cursor && t > T.predicts ? "|" : ""}
            </span>
          </div>
          <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 26 }}>
            {cand.map(([w, v], i) => {
              const gp = eo(prog(t, T.next + 0.05 + i * 0.14, T.next + 0.7 + i * 0.14));
              const top = i === 0;
              return (
                <div key={w} style={{ display: "flex", alignItems: "center", gap: 22, opacity: clamp(gp * 3) }}>
                  <div style={{ width: 190, fontSize: 48, fontWeight: 700 }}>{w}</div>
                  <div style={{ flex: 1, height: 58, borderRadius: 30, background: C.soft, border: `4px solid ${C.forest}`, overflow: "hidden", boxSizing: "border-box" }}>
                    <div style={{ width: `${v * 100 * gp}%`, height: "100%", background: top ? C.orange : C.mint }} />
                  </div>
                  <div style={{ width: 110, fontSize: 44, fontWeight: 700, textAlign: "right" }}>{Math.round(v * 100 * gp)}%</div>
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 44, bottom: 26, fontSize: 28, fontWeight: 500, color: C.dim }}>Illustrative example</div>
        </Card>
      </Pop>
      {/* training data feeds the patterns */}
      <Pop t={t} a={T.training - 0.1} style={{ left: 190, top: 1320, width: 700, height: 160 }}>
        <div style={{ width: 700, height: 160, borderRadius: 40, background: C.forest, border: `4px solid ${C.forest}`, boxShadow: `10px 10px 0 ${C.orange}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 24, color: C.white, ...FF }}>
          <Ico name="db" size={76} sw={1.9} /><span style={{ fontSize: 52, fontWeight: 700 }}>Training data</span>
        </div>
      </Pop>
      {t > T.training && <div style={{ position: "absolute", left: 536, top: 1250, width: 8, height: 70 * eo(prog(t, T.training, T.training + 0.3)), background: C.orange, borderRadius: 4, transformOrigin: "bottom" }} />}
    </Sc>
  );
};

/* ================= SCENE 4: famous vs obscure ================= */
const S4: React.FC<{ t: number }> = ({ t }) => {
  const dim = prog(t, T.obscure - 0.2, T.obscure + 0.3);
  const fillA = eo(prog(t, T.well + 0.3, T.usually + 0.4)) * 0.92;
  const fillB = eo(prog(t, T.obscure + 0.6, T.enough + 0.6)) * 0.14;
  return (
    <Sc t={t} a={E.s3} b={E.s4}>
      <Pop t={t} a={T.well - 0.35} style={{ left: 70, top: 200, width: 940, height: 600 }}>
        <Card style={{ position: "relative", width: 940, height: 600, padding: "40px 48px", opacity: lerp(1, 0.6, dim), transform: `scale(${lerp(1, 0.97, dim)})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <span style={{ width: 130, height: 130, borderRadius: 65, background: C.mint, border: `5px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ico name="star" size={76} sw={2.2} /></span>
            <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.05 }}>Well-known<br />topic</div>
          </div>
          <div style={{ marginTop: 44, fontSize: 36, fontWeight: 700, color: C.dim }}>Reliable information</div>
          <div style={{ marginTop: 14 }}><Meter p={fillA} color={C.mint} w={844} h={64} /></div>
          <Pop t={t} a={T.usually} from={0.4} style={{ left: 48, top: 440 }}>
            <Pill bg={C.mint} size={48} style={{ padding: "10px 30px" }}><Ico name="check" size={44} sw={3.4} /> Usually right</Pill>
          </Pop>
        </Card>
      </Pop>
      <Pop t={t} a={T.obscure - 0.35} style={{ left: 70, top: 900, width: 940, height: 640 }}>
        <Card style={{ position: "relative", width: 940, height: 640, padding: "40px 48px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <span style={{ width: 130, height: 130, borderRadius: 65, background: C.soft, border: `5px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ico name="help" size={80} sw={2.2} /></span>
            <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.05 }}>Obscure person<br />or event</div>
          </div>
          <div style={{ marginTop: 44, fontSize: 36, fontWeight: 700, color: C.dim }}>Reliable information</div>
          <div style={{ marginTop: 14 }}><Meter p={fillB} color={C.orange} w={844} h={64} /></div>
          <Pop t={t} a={T.enough - 0.1} from={0.4} style={{ left: 48, top: 470 }}>
            <Pill bg={C.orange} fg={C.white} size={44} style={{ padding: "10px 30px" }}><Ico name="warn" size={44} sw={2.6} /> Not enough</Pill>
          </Pop>
        </Card>
      </Pop>
    </Sc>
  );
};

/* ================= SCENE 5: believable but fake = hallucination ================= */
const CHIPS = [
  { ic: "user", label: "A REALISTIC NAME", text: "Dr. A. Whitfield", at: T.name, y: 500 },
  { ic: "cal", label: "A CONVINCING DATE", text: "March 14, 1987", at: T.date, y: 730 },
  { ic: "file", label: "A FAKE RESEARCH PAPER", text: "Journal of Applied Cognition, 2019", at: T.fake, y: 960 },
] as const;
const S5: React.FC<{ t: number }> = ({ t }) => {
  const ghost = eo(prog(t, T.admitting - 0.1, T.admitting + 0.25)) * (1 - eo(prog(t, T.that + 0.3, T.that + 0.8)));
  const reveal = prog(t, T.aiH, T.aiH + 0.3);
  return (
    <Sc t={t} a={E.s4} b={E.s5}>
      {/* "I don't know" being skipped */}
      {ghost > 0.01 && (
        <div style={{ position: "absolute", left: 190, top: 150, width: 700, height: 150, opacity: ghost, transform: `scale(${lerp(0.9, 1, ghost)})` }}>
          <div style={{ width: 700, height: 150, borderRadius: 40, border: `6px dashed ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 62, fontWeight: 700, color: C.dim, ...FF, boxSizing: "border-box" }}>"I don't know"</div>
          <Pop t={t} a={T.that} from={0.3} style={{ left: 290, top: 10, width: 130, height: 130 }}>
            <div style={{ width: 130, height: 130, borderRadius: 65, background: C.orange, border: `5px solid ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.white }}><Ico name="x" size={80} sw={3.4} /></div>
          </Pop>
        </div>
      )}
      {/* the model produces */}
      <Pop t={t} a={T.produce - 0.1} style={{ left: 290, top: 170, width: 500, height: 220 }}>
        <div style={{ width: 500, height: 220, borderRadius: 44, background: C.forest, border: `4px solid ${C.forest}`, boxShadow: `10px 10px 0 ${C.orange}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, color: C.white, ...FF }}>
          <Ico name="spark" size={88} sw={1.8} color={C.mint} /><span style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.05 }}>The AI<br />answers</span>
        </div>
      </Pop>
      {t > T.produce + 0.1 && <div style={{ position: "absolute", left: 536, top: 400, width: 8, height: 90 * eo(prog(t, T.produce + 0.1, T.produce + 0.4)), background: C.forest, borderRadius: 4 }} />}
      <Pop t={t} a={T.believable - 0.05} from={0.5} style={{ left: 250, top: 400, width: 600, height: 60, display: "none" }}>{null}</Pop>
      {CHIPS.map((c, i) => {
        const shakeX = reveal > 0 && reveal < 1 ? Math.sin(t * 60) * 8 * (1 - reveal) : 0;
        return (
          <Pop key={c.label} t={t} a={c.at - 0.1} style={{ left: 80, top: c.y, width: 920, height: 190 }}>
            <Card style={{ position: "relative", width: 920, height: 190, padding: "0 38px", display: "flex", alignItems: "center", gap: 30, transform: `translateX(${shakeX}px)` }}>
              <span style={{ width: 106, height: 106, borderRadius: 53, background: C.mint, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}><Ico name={c.ic} size={58} sw={2.2} /></span>
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: C.dim, letterSpacing: 2 }}>{c.label}</div>
                <div style={{ fontSize: i === 2 ? 42 : 56, fontWeight: 700, lineHeight: 1.1, marginTop: 6 }}>{c.text}</div>
              </div>
              <div style={{ position: "absolute", right: 30, top: 24, opacity: 1 - reveal }}><Pill bg={C.mint} size={26}><Ico name="check" size={26} sw={3.4} /> looks real</Pill></div>
              <Stamp t={t} at={T.aiH + 0.1 + i * 0.12} text="MADE UP" size={40} rot={-6} style={{ right: -16, top: -30 }} />
            </Card>
          </Pop>
        );
      })}
      {/* HALLUCINATION banner */}
      {t >= T.aiH && (
        <div style={{ position: "absolute", left: 40, top: 1230, width: W - 80, textAlign: "center", opacity: clamp(prog(t, T.aiH, T.aiH + 0.1) * 3), transform: `scale(${lerp(2.2, 1, eo(prog(t, T.aiH, T.aiH + 0.25)))})`, ...FF }}>
          <div style={{ display: "inline-block", background: C.orange, color: C.white, border: `6px solid ${C.forest}`, boxShadow: SH(12), borderRadius: 30, padding: "18px 44px" }}>
            <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 6 }}>AI</div>
            <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1 }}>HALLUCINATION</div>
          </div>
        </div>
      )}
      <Burst t={t} at={T.aiH} x={540} y={1360} r={420} />
    </Sc>
  );
};

/* ================= SCENE 6: both can hallucinate ================= */
const FACT = [
  { ic: "box", text: "Model version", at: T.version },
  { ic: "help", text: "The question", at: T.question },
  { ic: "db", text: "Information available", at: T.information },
] as const;
const S6: React.FC<{ t: number }> = ({ t }) => {
  const noP = T.no;
  const pillsOut = 1 - eo(prog(t, noP, noP + 0.25));
  const wob = (k: number) => { const p = prog(t, T.hall6, T.hall6 + 0.7); return Math.sin(p * Math.PI * 5 + k) * 5 * (1 - p); };
  return (
    <Sc t={t} a={E.s5} b={E.s6}>
      <Logo t={t} at={E.s5 + 0.1} which="gpt" x={290} y={290} size={250} label={false} slamFrom={1.4} />
      <Logo t={t} at={E.s5 + 0.2} which="claude" x={790} y={290} size={250} label={false} slamFrom={1.4} />
      {/* warning badges, both */}
      {[290, 790].map((x, i) => (
        <Pop key={x} t={t} a={T.hall6 - 0.05 + i * 0.12} from={0.2} style={{ left: x + 70, top: 130, width: 100, height: 100, zIndex: 14 }}>
          <div style={{ width: 100, height: 100, borderRadius: 50, background: C.orange, border: `5px solid ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.white, transform: `rotate(${wob(i)}deg)` }}><Ico name="warn" size={58} sw={2.6} /></div>
        </Pop>
      ))}
      <div style={{ position: "absolute", left: 540 - 8, top: 120, width: 0, height: 0, display: "none" }} />
      {/* two questions */}
      {pillsOut > 0.01 && (
        <div style={{ opacity: pillsOut }}>
          <Pop t={t} a={T.truthful - 0.2} style={{ left: 120, top: 520, width: 840 }}>
            <Pill bg={C.white} size={46} style={{ width: 840, justifyContent: "center", padding: "16px 20px", boxSizing: "border-box" }}><Ico name="check" size={46} sw={3.4} /> One is always truthful?</Pill>
          </Pop>
          <Pop t={t} a={T.wrong - 0.2} style={{ left: 120, top: 650, width: 840 }}>
            <Pill bg={C.white} size={46} style={{ width: 840, justifyContent: "center", padding: "16px 20px", boxSizing: "border-box" }}><Ico name="x" size={46} sw={3.4} /> The other always wrong?</Pill>
          </Pop>
        </div>
      )}
      <Stamp t={t} at={noP} text="NO." size={190} rot={-5} style={{ left: 330, top: 500 }} />
      <Burst t={t} at={noP} x={540} y={640} r={380} />
      <Pop t={t} a={T.both - 0.05} style={{ left: 60, top: 860, width: 960 }}>
        <Pill bg={C.orange} fg={C.white} size={58} style={{ width: 960, justifyContent: "center", padding: "16px 20px", boxSizing: "border-box", boxShadow: SH(8) }}><Ico name="warn" size={58} sw={2.6} /> Both can hallucinate</Pill>
      </Pop>
      <Pop t={t} a={T.depending - 0.1} from={0.9} style={{ left: 0, top: 995, width: W }}>
        <div style={{ textAlign: "center", fontSize: 38, fontWeight: 700, letterSpacing: 8, color: C.orange, ...FF }}>IT DEPENDS ON</div>
      </Pop>
      {FACT.map((f, i) => (
        <Pop key={f.text} t={t} a={f.at - 0.12} style={{ left: 120, top: 1070 + i * 150, width: 840, height: 124 }}>
          <Card style={{ position: "relative", width: 840, height: 130, display: "flex", alignItems: "center", gap: 28, padding: "0 34px", borderRadius: 36 }}>
            <span style={{ width: 80, height: 80, borderRadius: 40, background: i === 1 ? C.orange : C.mint, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", color: i === 1 ? C.white : C.forest, flex: "none" }}><Ico name={f.ic} size={44} sw={2.2} /></span>
            <span style={{ fontSize: 54, fontWeight: 700 }}>{f.text}</span>
          </Card>
        </Pop>
      ))}
    </Sc>
  );
};

/* ================= SCENE 7: the prompt ================= */
const S7a: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} a={E.s6} b={E.s7a}>
    <Words t={t} size={130} style={{ position: "absolute", left: 60, width: W - 120, top: 230 }} items={[{ w: "Reduce", at: T.reduce }, { w: "it", at: T.reduce + 0.25 }, { w: "with", at: T.reduce + 0.45 }]} />
    <Pop t={t} a={T.one - 0.05} from={0.3} style={{ left: 540 - 190, top: 560, width: 380, height: 380 }}>
      <Bob t={t} a={10}>
        <div style={{ width: 380, height: 380, borderRadius: 190, background: C.orange, border: `8px solid ${C.forest}`, boxShadow: SH(16), display: "flex", alignItems: "center", justifyContent: "center", color: C.white, fontWeight: 700, fontSize: 280, ...FF }}>1</div>
      </Bob>
    </Pop>
    <Burst t={t} at={T.one} x={540} y={750} r={340} color={C.mint} />
    <Words t={t} size={124} style={{ position: "absolute", left: 40, width: W - 80, top: 1020 }} items={[{ w: "instruction", at: T.instruction, color: C.orange }]} />
    <Pop t={t} a={T.instruction + 0.2} from={0.3} style={{ left: 540 - 70, top: 1190, width: 140, height: 140 }}>
      <div style={{ width: 140, height: 140, borderRadius: 70, background: C.mint, border: `5px solid ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.forest }}><Ico name="shield" size={84} sw={2} /></div>
    </Pop>
  </Sc>
);

/* words of the quoted prompt, in spoken order */
const QI = WI("Prioritize", T.s7b);
const RULES = [
  { ic: "target", n: 4, color: C.orange },
  { ic: "shield", n: 10, color: C.mint },
  { ic: "ban", n: 7, color: C.orange },
].map((r, i, arr) => ({ ...r, start: arr.slice(0, i).reduce((a, x) => a + x.n, 0) }));

const Prompt: React.FC<{ t: number }> = ({ t }) => {
  const shrink = eio(prog(t, T.s7c - 0.05, T.s7c + 0.5));
  const scale = lerp(1, 0.52, shrink);
  const p0 = eb(prog(t, T.add - 0.1, T.add + 0.4));
  return (
    <div style={{ position: "absolute", left: 60, top: lerp(170, 70, shrink), width: 960, transformOrigin: "50% 0", transform: `scale(${scale * lerp(0.9, 1, p0)})`, opacity: clamp(p0 * 2) }}>
      <div style={{ background: C.forest, border: `4px solid ${C.forest}`, borderRadius: 40, boxShadow: `12px 12px 0 ${C.orange}`, overflow: "hidden", ...FF }}>
        <div style={{ height: 90, display: "flex", alignItems: "center", gap: 14, padding: "0 32px", color: C.white, borderBottom: "3px solid rgba(255,255,255,0.18)" }}>
          {[C.orange, C.mint, C.sand].map((c, i) => <span key={i} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}
          <span style={{ marginLeft: 20, fontSize: 32, fontWeight: 700, letterSpacing: 5, opacity: 0.85 }}>YOUR PROMPT</span>
        </div>
        <div style={{ padding: "28px 32px 36px", display: "flex", flexDirection: "column", gap: 24 }}>
          {RULES.map((r, ri) => {
            const first = WL[QI + r.start], last = WL[QI + r.start + r.n - 1];
            const boxP = eb(prog(t, first.start - 0.2, first.start + 0.2));
            return (
              <div key={ri} style={{ display: "flex", gap: 26, alignItems: "flex-start", background: "rgba(255,255,255,0.08)", border: "3px solid rgba(255,255,255,0.18)", borderRadius: 28, padding: "24px 28px", minHeight: ri === 1 ? 300 : 220, opacity: 0.28 + 0.72 * clamp(boxP * 2.5), transform: `translateX(${(1 - boxP) * 40}px)` }}>
                <span style={{ width: 100, height: 100, borderRadius: 50, background: r.color, border: `4px solid ${C.sand}`, display: "inline-flex", alignItems: "center", justifyContent: "center", color: r.color === C.mint ? C.forest : C.white, flex: "none" }}><Ico name={r.ic} size={54} sw={2.2} /></span>
                <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.18, color: C.white }}>
                  {Array.from({ length: r.n }, (_, k) => {
                    const w = WL[QI + r.start + k];
                    const p = eo(prog(t, w.start - 0.08, w.start + 0.2));
                    const hot = ["accuracy", "invent", "say", "so", "clearly"].includes(w.word.toLowerCase().replace(/[^a-z]/g, ""));
                    return <span key={k} style={{ display: "inline-block", marginRight: 14, opacity: p, transform: `translateY(${(1 - p) * 16}px)`, color: hot ? (r.color === C.mint ? C.mint : "#FFB48F") : C.white }}>{w.word}</span>;
                  })}
                </div>
                {t > last.end && t < last.end + 0.4 && <div style={{ position: "absolute", right: 60, marginTop: 4, opacity: 1 - prog(t, last.end + 0.2, last.end + 0.4) }}><Ico name="check" size={44} color={C.mint} sw={3.4} /></div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
/* sound for each rule: tick when it appears, confirm when it ends */
RULES.forEach((r) => {
  const first = WL[QI + r.start], last = WL[QI + r.start + r.n - 1];
  pop(first.start - 0.22, 0.16); Q(last.end, "ui_confirm_3", 0.14);
});
Q(WL[QI].start, "keyboard_typing_1", 0.1);

const S7c: React.FC<{ t: number }> = ({ t }) => {
  const drop = eio(prog(t, T.helps - 0.1, T.helps + 0.9));
  const lvl = lerp(0.96, 0.34, drop);
  return (
    <>
      <Pop t={t} a={T.eliminate - 0.3} style={{ left: 70, top: 800, width: 940, height: 470 }}>
        <Card style={{ position: "relative", width: 940, height: 470, padding: "34px 44px" }}>
          <div style={{ fontSize: 38, fontWeight: 700, color: C.dim, letterSpacing: 3 }}>MADE-UP ANSWERS</div>
          <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 20 }}>
            <Meter p={lvl} color={drop > 0.5 ? C.mint : C.orange} w={700} h={78} />
            <div style={{ fontSize: 66, fontWeight: 700, width: 150, textAlign: "right" }}>{Math.round(lvl * 100)}%</div>
          </div>
          <div style={{ position: "relative", marginTop: 12, height: 60 }}>
            <div style={{ position: "absolute", left: 0, top: 0, fontSize: 30, fontWeight: 700, color: C.dim }}>0 = never</div>
          </div>
          <Stamp t={t} at={T.eliminate + 0.55} text="NOT ZERO" size={56} rot={-5} style={{ left: 500, top: 270 }} />
          <Pop t={t} a={T.helps} from={0.4} style={{ left: 44, top: 320 }}>
            <Pill bg={C.mint} size={50} style={{ padding: "10px 30px" }}><Ico name="check" size={46} sw={3.4} /> It helps</Pill>
          </Pop>
        </Card>
      </Pop>
      <Pop t={t} a={T.admit - 0.2} style={{ left: 120, top: 1340, width: 840 }}>
        <Card style={{ position: "relative", width: 840, padding: "30px 40px", borderRadius: 44, background: C.mint }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Ico name="shield" size={64} sw={2.2} />
            <div style={{ fontSize: 46, fontWeight: 700, lineHeight: 1.15 }}>"I'm not sure about this."</div>
          </div>
        </Card>
        <Stamp t={t} at={T.guessing} text="NO GUESSING" size={50} rot={5} color={C.orange} style={{ left: 250, top: -42 }} />
      </Pop>
    </>
  );
};

const S7: React.FC<{ t: number }> = ({ t }) => (
  <>
    <S7a t={t} />
    <Sc t={t} a={T.add - 0.1} b={E.s7c}>
      <Prompt t={t} />
      <S7c t={t} />
    </Sc>
  </>
);

/* ================= SCENE 8: comments ================= */
const COMM = [
  { w: 640, at: 0.55, c: C.mint }, { w: 540, at: 0.95, c: C.orange }, { w: 700, at: 1.35, c: C.soft },
];
const S8: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} a={E.s7c} b={END + 1}>
    <Logo t={t} at={T.gpt8} which="gpt" x={290} y={340} size={250} label={false} slamFrom={1.8} />
    <Logo t={t} at={T.claude8} which="claude" x={790} y={340} size={250} label={false} slamFrom={1.8} />
    <Burst t={t} at={T.gpt8} x={290} y={340} r={220} />
    <Burst t={t} at={T.claude8} x={790} y={340} r={220} color={C.mint} />
    <Pop t={t} a={T.claude8 - 0.3} from={0.3} style={{ left: 540 - 44, top: 340 - 44, width: 88, height: 88, zIndex: 12 }}>
      <div style={{ width: 88, height: 88, borderRadius: 44, background: C.orange, border: `5px solid ${C.forest}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.white, fontWeight: 700, fontSize: 40, ...FF }}>or</div>
    </Pop>
    {/* a fake claim */}
    <Pop t={t} a={T.s8 + 1.6} style={{ left: 120, top: 600, width: 840 }}>
      <Card style={{ position: "relative", width: 840, padding: "34px 40px", borderRadius: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <span style={{ width: 80, height: 80, borderRadius: 40, background: C.mint, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}><Ico name="file" size={44} sw={2.2} /></span>
          <div style={{ fontSize: 48, fontWeight: 700, lineHeight: 1.15 }}>"Here is the exact source!"</div>
        </div>
      </Card>
      <Stamp t={t} at={T.fake8} text="FAKE" size={110} rot={-8} style={{ left: 560, top: 105 }} />
    </Pop>
    <Burst t={t} at={T.fake8} x={700} y={730} r={320} />
    {/* comment section */}
    <Pop t={t} a={T.tell - 0.1} style={{ left: 60, top: 930, width: 960, height: 520 }}>
      <Card style={{ position: "relative", width: 960, height: 520, padding: "30px 40px", background: C.white }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 46, fontWeight: 700 }}>
          <Ico name="chat" size={56} sw={2.2} /> Comments
        </div>
        {COMM.map((c, i) => {
          const p = eb(prog(t, T.tell + c.at, T.tell + c.at + 0.4));
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 34, opacity: clamp(p * 2.5), transform: `translateY(${(1 - p) * 50}px)` }}>
              <span style={{ width: 92, height: 92, borderRadius: 46, background: c.c, border: `4px solid ${C.forest}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}><Ico name="user" size={50} sw={2.2} /></span>
              <div>
                <div style={{ width: 200, height: 20, borderRadius: 10, background: C.forest, opacity: 0.85 }} />
                <div style={{ width: c.w - 200, height: 20, borderRadius: 10, background: C.soft, marginTop: 14 }} />
                <div style={{ width: c.w - 330, height: 20, borderRadius: 10, background: C.soft, marginTop: 10 }} />
              </div>
            </div>
          );
        })}
      </Card>
    </Pop>
    <Pop t={t} a={T.comments + 0.2} from={0.9} style={{ left: 0, top: 1520, width: W }}>
      <div style={{ textAlign: "center", fontSize: 40, fontWeight: 700, letterSpacing: 4, color: C.orange, ...FF }}>SAUD AHMAD</div>
    </Pop>
  </Sc>
);

/* ================= captions, background, sound ================= */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x, i) => t >= (i === 0 ? 0.5 : x.t0) - 0.05 && t < x.t1 + 0.05);
  if (!c) return null;
  const a = eo(prog(t, Math.max(c.t0, 0.5), Math.max(c.t0, 0.5) + 0.15));
  return (
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1660, textAlign: "center", ...FF, fontWeight: 700, fontSize: 60, color: C.forest, opacity: a, lineHeight: 1.15 }}>
      <span style={{ background: "rgba(246,239,228,0.94)", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "4px 18px", borderRadius: 18 }}>{c.text}</span>
    </div>
  );
};

const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.forest} 2.5px, transparent 2.6px)`, backgroundSize: "54px 54px", opacity: 0.09 }} />
    {[{ x: 140, y: 380, r: 260, c: C.mint, s: 0.3 }, { x: 960, y: 1000, r: 320, c: C.soft, s: 0.22 }, { x: 200, y: 1500, r: 240, c: "#FFD6C0", s: 0.27 }].map((b, i) => (
      <div key={i} style={{ position: "absolute", left: b.x - b.r + Math.sin(t * b.s * 2 + i) * 40, top: b.y - b.r + Math.cos(t * b.s * 2 + i * 2) * 50, width: b.r * 2, height: b.r * 2, borderRadius: "50%", background: b.c, opacity: 0.45 }} />
    ))}
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 10, background: "rgba(15,61,62,0.08)" }}>
      <div style={{ width: `${clamp(t / END) * 100}%`, height: "100%", background: C.orange }} />
    </div>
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
      <Audio src={staticFile("dt_wm/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(MUSIC_LEN)} layout="none"><Audio src={staticFile("dt_wm/music.mp3")} volume={(f) => lvl(f) * interpolate(f / FPS, [MUSIC_LEN - 4, MUSIC_LEN], [1, 0], cl)} /></Sequence>
      <Sequence from={sf(MUSIC_LEN - 4)} layout="none"><Audio src={staticFile("dt_wm/music.mp3")} volume={(f) => lvl(f + sf(MUSIC_LEN - 4)) * interpolate(f / FPS, [0, 4], [0, 1], cl)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.6)} layout="none">
          <Audio src={staticFile(`dt_wm/sfx/${c.file}.wav`)} volume={(f) => c.vol * interpolate(f / FPS, [1.2, 1.6], [1, 0], cl)} />
        </Sequence>
      ))}
    </>
  );
};

/* ================= root ================= */
export const DtWmVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  const sh = SHAKES.reduce((a, s) => { const d = t - s; return d >= 0 && d < 0.6 ? a + Math.exp(-d * 9) * Math.sin(d * 70) : a; }, 0);
  return (
    <AbsoluteFill style={{ background: C.sand, overflow: "hidden" }}>
      <Background t={t} />
      <AbsoluteFill style={{ transform: `translate(${sh * 9}px, ${sh * -7}px)` }}>
        <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} />
      </AbsoluteFill>
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.sand, opacity: prog(t, END - 0.7, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
void KE; void LE;
