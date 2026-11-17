import React from "react";
import { Img } from "remotion";
import { C, K, LS, NX, PUL, Pl, Q, clamp, eb, eio, eo, lerp, prog } from "./common";
import { Arrow, Pop, Sc, Sketch, T, img } from "./Parts";

/* "Arduino Nano vs STM32 Blue Pill" reel (1080x1920). Every picture lands on a spoken word (K = word start - 0.15 s).
   Nano = gold, left. Blue Pill = blue, right. Boards are real photo cutouts that breathe (float, sway, glow). */
const GOLD = C.copper;
const BLUE = "#9AD0FF";
const RED = "#FF6B6B";
const F = (id: string) => LS(id) - 0.25;
const A = (id: string, w: string, n = 1, snd: string | null = null, vol = 0.14) => {
  const v = K(id, w, n);
  if (snd) Q(v + 0.15, snd, vol);
  return v;
};

/* ============ cue times (all from words.json) ============ */
const b01 = { nano: K("b01", "Nano"), stm: K("b01", "STM32"), side: K("b01", "side") };
Q(b01.nano + 0.15, "bp_lift", 0.2); Q(b01.stm + 0.15, "bp_lift", 0.2); Q(b01.side + 0.1, "bp_pop", 0.16);
Pl("n", b01.side); Pl("b", b01.side + 0.3);

const b02 = {
  bp: A("b02", "STM32F103", 1, "bp_pop"), cor: A("b02", "Cortex", 1, "bp_pop", 0.1), m72: A("b02", "72MHz", 1, "bp_bar", 0.18),
  at: A("b02", "ATmega328", 1, "bp_pop"), m16: A("b02", "16MHz", 1, "bp_bar", 0.18), much: A("b02", "much", 1, "bp_hit", 0.18),
};
Pl("b", b02.bp); Pl("n", b02.at); Pl("b", b02.much);

const b03 = {
  ramH: F("b03") + 0.3, kb20: A("b03", "20KB", 1, "bp_bar", 0.16), flashH: K("b03", "flash"), kb64: A("b03", "64KB", 1, "bp_bar", 0.16),
  kb2: A("b03", "2KB", 1, "bp_bar", 0.16), kb32: A("b03", "32KB", 1, "bp_bar", 0.16), ten: A("b03", "10", 1, "bp_hit", 0.2),
};
Q(b03.flashH + 0.15, "bp_pop", 0.1);
Pl("b", b03.kb20); Pl("n", b03.kb2); Pl("b", b03.ten);

const b04 = {
  v33: A("b04", "3V", 1, "bp_pop"), v5: A("b04", "5V", 1, "bp_pop"), dig: K("b04", "digital"), tol: A("b04", "tolerant", 1, "bp_pop", 0.16),
  ana: A("b04", "analog", 1, "bp_flip", 0.18), ds: A("b04", "datasheet", 1, "bp_warn", 0.16),
};
Pl("b", b04.v33); Pl("n", b04.v5); Pl("b", b04.tol);

const b05 = {
  two: A("b05", "two", 1, "bp_pop"), ten: A("b05", "10", 1, "bp_pop", 0.12), conv: K("b05", "converters"),
  timers: A("b05", "timers", 1, "bp_pop", 0.12), usb: A("b05", "USB", 1, "bp_usb", 0.14), can: A("b05", "CAN", 1, "bp_pop", 0.12),
  nano: A("b05", "Nano", 1, "bp_lift", 0.14), bp: A("b05", "Blue", 1, "bp_lift", 0.14), a8: A("b05", "8", 1, "bp_pop"), p6: A("b05", "6", 1, "bp_pop"),
};
Pl("b", b05.bp); Pl("n", b05.nano);

const b06 = {
  robot: A("b06", "robot", 1, "bp_pop"), plant: A("b06", "plant", 1, "bp_pop"), motor: A("b06", "motor", 1, "bp_pop"),
  multi: A("b06", "multi", 1, "bp_pop"), both: A("b06", "Both", 1, "bp_win", 0.16),
};
Pl("n", b06.robot); Pl("n", b06.plant); Pl("b", b06.motor); Pl("b", b06.multi); Pl("n", b06.both); Pl("b", b06.both);

const b07 = {
  usb: A("b07", "USB", 1, "bp_usb", 0.16), ide: A("b07", "IDE", 1, "bp_pop"), up: A("b07", "upload", 1, "bp_bar", 0.14),
  st: A("b07", "ST", 1, "bp_pop"), ser: A("b07", "Serial", 1, "bp_pop"), unl: A("b07", "unless", 1, "bp_flip", 0.14),
  boot: A("b07", "bootloader", 1, "bp_win", 0.14),
};
Pl("n", b07.usb); Pl("b", b07.st);

const b08 = {
  gen: A("b08", "generic", 1, "bp_pop"), off: A("b08", "official", 1, "bp_warn", 0.16), clone: A("b08", "clone", 1, "bp_pop"),
  wrong: A("b08", "wrong", 1, "bp_pop"), check: A("b08", "check", 1, "bp_win", 0.16),
};
Pl("b", b08.gen);

const b09 = {
  beg: A("b09", "beginners", 1, "bp_pop"), v5: A("b09", "5V", 1, "bp_pop"), speed: A("b09", "speed", 1, "bp_pop"),
  mem: A("b09", "memory", 1, "bp_pop"), feat: A("b09", "features", 1, "bp_pop"), which: A("b09", "which", 1, "bp_lift", 0.14),
  this1: A("b09", "This", 1, "bp_hit", 0.2), this2: A("b09", "this", 1, "bp_hit", 0.2), sub: A("b09", "Subscribe", 1, "bp_win", 0.2),
};
Pl("n", b09.beg); Pl("b", b09.speed); Pl("n", b09.this1); Pl("b", b09.this2);
export const SUB_AT = b09.sub;

/* ============ the two breathing boards ============ */
type Pz = { cx: number; cy: number; h: number };
const POSE: Record<string, Record<"n" | "b", Pz>> = {
  big: { n: { cx: 270, cy: 890, h: 720 }, b: { cx: 800, cy: 890, h: 850 } },
  head: { n: { cx: 150, cy: 345, h: 220 }, b: { cx: 930, cy: 345, h: 260 } },
  mid: { n: { cx: 270, cy: 600, h: 400 }, b: { cx: 810, cy: 610, h: 470 } },
};
const AR = { n: 569 / 1393, b: 280 / 723 };
const SHRINK = 5.2;
const MID_AT = LS("b09") - 0.3;
const poseAt = (t: number, who: "n" | "b"): Pz => {
  const k1 = eio(prog(t, SHRINK, SHRINK + 0.9)), k2 = eio(prog(t, MID_AT, MID_AT + 1.0));
  const a = POSE.big[who], b = POSE.head[who], c = POSE.mid[who];
  const m = (f: keyof Pz) => lerp(lerp(a[f], b[f], k1), c[f], k2);
  return { cx: m("cx"), cy: m("cy"), h: m("h") };
};
const bumpOf = (t: number, who: "n" | "b") => {
  let b = 0;
  for (const p of PUL) if (p.who === who && t >= p.at) b = Math.max(b, Math.exp(-(t - p.at) / 0.55) * prog(t, p.at, p.at + 0.08));
  return b;
};
const BOARD_OUT = SUB_AT - 0.1;

const Board: React.FC<{ t: number; who: "n" | "b" }> = ({ t, who }) => {
  const at = who === "n" ? b01.nano : b01.stm;
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.7));
  const ps = poseAt(t, who);
  const ph = who === "n" ? 0 : 1.7;
  const amp = clamp(ps.h / 720, 0.4, 1) * 14;
  const fy = amp * Math.sin((2 * Math.PI * t) / (who === "n" ? 3.6 : 3.9) + ph);
  const rot = 1.5 * Math.sin((2 * Math.PI * t) / (who === "n" ? 4.6 : 5.2) + ph * 1.3);
  const bump = bumpOf(t, who);
  const sc = 1 + 0.012 * Math.sin((2 * Math.PI * t) / 3.1 + ph) + 0.05 * bump;
  const glow = 0.45 + 0.15 * Math.sin((2 * Math.PI * t) / 2.8 + ph) + 0.7 * bump;
  const col = who === "n" ? "227,176,75" : "154,208,255";
  const w = ps.h * AR[who];
  const fade = 1 - prog(t, BOARD_OUT, BOARD_OUT + 0.35);
  const o = clamp(p * 2) * fade;
  const sh = fy / amp;
  return (
    <>
      <div style={{ position: "absolute", left: ps.cx - w * 0.6, top: ps.cy + ps.h / 2 + 4 - 10 * (ps.h / 720), width: w * 1.2, height: Math.max(10, 36 * (ps.h / 720)), borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(0,0,0,0.55), rgba(0,0,0,0) 70%)", opacity: o * (0.7 + 0.2 * sh), transform: `scaleX(${1 + sh * 0.1})` }} />
      <div style={{
        position: "absolute", left: ps.cx - w / 2, top: ps.cy - ps.h / 2 + fy + (1 - p) * 140, width: w, height: ps.h, opacity: o,
        transform: `rotate(${rot}deg) scale(${sc})`,
        filter: `drop-shadow(0 0 ${12 + 14 * glow}px rgba(${col},${Math.min(0.9, 0.3 + 0.4 * glow)})) drop-shadow(0 0 ${34 + 30 * glow}px rgba(${col},${Math.min(0.6, 0.15 + 0.2 * glow)}))`,
      }}>
        <Img src={img(who === "n" ? "nano_v.png" : "bluepill_v.png")} style={{ width: w, height: ps.h, display: "block" }} />
      </div>
    </>
  );
};

const Labels: React.FC<{ t: number }> = ({ t }) => {
  const k1 = eio(prog(t, SHRINK, SHRINK + 0.9)), k2 = eio(prog(t, MID_AT, MID_AT + 1.0));
  const fade = 1 - prog(t, BOARD_OUT, BOARD_OUT + 0.35);
  const big = (who: "n" | "b", text: string, at: number) => {
    if (t < at) return null;
    const ps = POSE.big[who];
    const o = clamp(eb(prog(t, at + 0.25, at + 0.7)) * 2) * (1 - prog(t, SHRINK - 0.1, SHRINK + 0.4));
    return <div key={who} style={{ position: "absolute", left: ps.cx - 260, width: 520, top: ps.cy + ps.h / 2 + 40, textAlign: "center", opacity: o }}><T size={46} font="mono" color={who === "n" ? GOLD : BLUE} style={{ fontWeight: 700, letterSpacing: 2 }}>{text}</T></div>;
  };
  const small = (who: "n" | "b", text: string) => {
    const ps = poseAt(t, who);
    const o = prog(t, SHRINK + 0.7, SHRINK + 1.2) * fade;
    if (o <= 0) return null;
    return <div key={who} style={{ position: "absolute", left: ps.cx - 160, width: 320, top: ps.cy + ps.h / 2 + 16, textAlign: "center", opacity: o }}><T size={lerp(22, 32, k2)} font="mono" color={who === "n" ? GOLD : BLUE} style={{ fontWeight: 700, letterSpacing: 2 }}>{text}</T></div>;
  };
  void k1;
  return (
    <>
      {big("n", "ARDUINO NANO", b01.nano)}{big("b", "STM32 BLUE PILL", b01.stm)}
      {small("n", "NANO")}{small("b", "BLUE PILL")}
    </>
  );
};
export const Boards: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Board t={t} who="n" /><Board t={t} who="b" /><Labels t={t} />
  </>
);

/* ============ building blocks ============ */
const Svg: React.FC<{ w: number; h: number; vb: string; children: React.ReactNode }> = ({ w, h, vb, children }) => (
  <svg width={w} height={h} viewBox={vb} style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const Check: React.FC<{ w?: number }> = ({ w = 80 }) => (
  <Svg w={w} h={w} vb="0 0 150 150"><circle cx={75} cy={75} r={62} fill="rgba(124,255,178,0.15)" stroke={C.mint} strokeWidth={9} /><path d="M42 78 L67 102 L110 52" stroke={C.mint} strokeWidth={14} /></Svg>
);
const Warn: React.FC<{ w?: number; color?: string }> = ({ w = 80, color = C.orange }) => (
  <Svg w={w} h={w} vb="0 0 150 150"><path d="M75 14 L140 128 H10 Z" fill={`${color}33`} stroke={color} strokeWidth={9} /><path d="M75 56 V92" stroke={color} strokeWidth={13} /><circle cx={75} cy={112} r={8} fill={color} /></Svg>
);
const IRobot: React.FC<{ w?: number; color?: string }> = ({ w = 200, color = GOLD }) => (
  <Svg w={w} h={w * 0.8} vb="0 0 200 160">
    <path d="M100 30 V12" stroke={color} strokeWidth={7} /><circle cx={100} cy={10} r={7} fill={color} />
    <rect x={58} y={30} width={84} height={62} rx={14} fill={`${color}22`} stroke={color} strokeWidth={7} />
    <circle cx={82} cy={58} r={8} fill={C.ink} /><circle cx={118} cy={58} r={8} fill={C.ink} /><path d="M84 78 H116" stroke={C.ink} strokeWidth={6} />
    <rect x={72} y={98} width={56} height={26} rx={8} fill={`${color}22`} stroke={color} strokeWidth={7} />
    <circle cx={64} cy={140} r={14} stroke={color} strokeWidth={7} /><circle cx={136} cy={140} r={14} stroke={color} strokeWidth={7} />
  </Svg>
);
const IPlant: React.FC<{ w?: number; color?: string }> = ({ w = 200, color = GOLD }) => (
  <Svg w={w} h={w * 0.8} vb="0 0 200 160">
    <path d="M68 108 H132 L122 152 H78 Z" fill={`${color}22`} stroke={color} strokeWidth={7} />
    <path d="M100 108 V58" stroke={C.mint} strokeWidth={7} />
    <path d="M100 84 Q70 70 64 40 Q98 42 100 84 Z" fill="rgba(124,255,178,0.25)" stroke={C.mint} strokeWidth={6} />
    <path d="M100 70 Q132 56 138 26 Q104 30 100 70 Z" fill="rgba(124,255,178,0.25)" stroke={C.mint} strokeWidth={6} />
    <path d="M172 34 Q188 62 172 74 Q156 62 172 34 Z" fill="rgba(154,208,255,0.35)" stroke={BLUE} strokeWidth={6} />
  </Svg>
);
const IMotor: React.FC<{ w?: number; color?: string; rot?: number }> = ({ w = 200, color = BLUE, rot = 0 }) => (
  <Svg w={w} h={w * 0.8} vb="0 0 200 160">
    <rect x={30} y={62} width={100} height={64} rx={12} fill={`${color}22`} stroke={color} strokeWidth={7} />
    <rect x={130} y={86} width={40} height={16} rx={4} fill={color} />
    <g transform={`rotate(${rot} 170 94)`}><path d="M170 66 V122 M142 94 H198" stroke={C.ink} strokeWidth={6} /></g>
    <path d="M60 40 Q100 8 140 40" stroke={C.mint} strokeWidth={7} /><path d="M140 40 l-14 -2 m14 2 l-2 14" stroke={C.mint} strokeWidth={7} />
  </Svg>
);
const ISensors: React.FC<{ w?: number; color?: string }> = ({ w = 200, color = BLUE }) => (
  <Svg w={w} h={w * 0.8} vb="0 0 200 160">
    <rect x={20} y={40} width={80} height={80} rx={12} fill={`${color}22`} stroke={color} strokeWidth={7} />
    <circle cx={60} cy={80} r={14} fill={color} />
    <path d="M118 66 Q134 80 118 94" stroke={C.mint} strokeWidth={7} /><path d="M134 54 Q160 80 134 106" stroke={C.mint} strokeWidth={7} /><path d="M150 42 Q188 80 150 118" stroke={C.mint} strokeWidth={7} />
  </Svg>
);

const Head: React.FC<{ t: number; at: number; text: string; wide?: boolean }> = ({ t, at, text, wide }) => (
  <Pop t={t} at={at} x={wide ? 60 : 235} y={wide ? 222 : 262} w={wide ? 960 : 610} dy={-26}>
    <T size={wide ? 92 : 84} style={{ textAlign: "center" }}>{text}</T>
  </Pop>
);
const Tag: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; color: string; size?: number; align?: "left" | "center" }> = ({ t, at, x, y, w, text, color, size = 26, align = "left" }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} dy={8}><T size={size} font="mono" color={color} style={{ fontWeight: 700, letterSpacing: 2, textAlign: align }}>{text}</T></Pop>
);
const Box: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; label: string; sub?: string; color: string; fs?: number; out?: number; dash?: boolean }> = ({ t, at, x, y, w, h, label, sub, color, fs = 60, out, dash }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h} out={out}>
    <Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.88)" dash={dash} />
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <T size={fs} color={color} style={{ textAlign: "center" }}>{label}</T>
      {sub && <T size={26} font="mono" color={C.grey} style={{ textAlign: "center" }}>{sub}</T>}
    </div>
  </Pop>
);

const VBar: React.FC<{ t: number; at: number; x: number; w: number; base: number; hmax: number; color: string; val: number; unit: string }> = ({ t, at, x, w, base, hmax, color, val, unit }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.9));
  const top = base - hmax * p;
  return (
    <>
      <div style={{ position: "absolute", left: x, top, width: w, height: hmax * p, boxSizing: "border-box", border: `6px solid ${color}`, borderBottom: "none", borderRadius: "20px 20px 0 0", background: `linear-gradient(${color}66, ${color}18)`, filter: "url(#wob)" }} />
      <div style={{ position: "absolute", left: x - 50, width: w + 100, top: top - 104, textAlign: "center", opacity: clamp(p * 3) }}>
        <T size={92} color={color}>{Math.round(val * p)}<span style={{ fontSize: 46 }}> {unit}</span></T>
      </div>
    </>
  );
};
const HBar: React.FC<{ t: number; at: number; x: number; y: number; len: number; color: string; val: number; unit: string; h?: number }> = ({ t, at, x, y, len, color, val, unit, h = 60 }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.9));
  return (
    <>
      <div style={{ position: "absolute", left: x, top: y, width: Math.max(6, len * p), height: h, boxSizing: "border-box", border: `5px solid ${color}`, borderRadius: 14, background: `linear-gradient(90deg, ${color}77, ${color}22)`, filter: "url(#wob)" }} />
      <div style={{ position: "absolute", left: x + Math.max(6, len * p) + 16, top: y + h / 2 - 27, opacity: clamp(p * 3) }}>
        <T size={44} font="mono" color={color} style={{ fontWeight: 700, whiteSpace: "nowrap" }}>{Math.round(val * p)} {unit}</T>
      </div>
    </>
  );
};

/* ============ scenes ============ */
const S01: React.FC<{ t: number }> = ({ t }) => {
  const seg = (at: number, color: string, text: string) => {
    const p = eb(prog(t, at, at + 0.45));
    return <span style={{ display: "inline-block", opacity: clamp(p * 2), transform: `translateY(${(1 - p) * -30}px) scale(${0.9 + 0.1 * p})`, color, margin: "0 14px" }}>{text}</span>;
  };
  return (
    <Sc t={t} from={0} to={SHRINK + 0.1}>
      <div style={{ position: "absolute", left: 20, top: 250, width: 1040, textAlign: "center", whiteSpace: "nowrap" }}>
        <T size={118}>{seg(b01.nano, GOLD, "Nano")}{seg(b01.nano + 0.8, C.ink, "vs")}{seg(b01.stm, BLUE, "Blue Pill")}</T>
      </div>
      <Pop t={t} at={b01.side} x={60} y={1530} w={960} dy={10}><T size={40} font="mono" color={C.mint} style={{ textAlign: "center", letterSpacing: 6, fontWeight: 700 }}>SIDE BY SIDE</T></Pop>
    </Sc>
  );
};

const S02: React.FC<{ t: number }> = ({ t }) => {
  const base = 1440, hmax = 640;
  const hn = hmax * 16 / 72;
  const badge = eb(prog(t, b02.much, b02.much + 0.5));
  return (
    <Sc t={t} from={F("b02")} to={NX("b02") - 0.1}>
      <Head t={t} at={F("b02") + 0.1} text="Clock speed" />
      <div style={{ position: "absolute", left: 90, top: base, width: 900, height: 5, background: "rgba(240,239,237,0.35)", borderRadius: 3 }} />
      <VBar t={t} at={b02.m16} x={170} w={240} base={base} hmax={hn} color={GOLD} val={16} unit="MHz" />
      <VBar t={t} at={b02.m72} x={670} w={240} base={base} hmax={hmax} color={BLUE} val={72} unit="MHz" />
      <Tag t={t} at={b02.at} x={110} y={base + 22} w={360} text="ATmega328" color={GOLD} size={34} align="center" />
      <Tag t={t} at={b02.bp} x={610} y={base + 22} w={360} text="STM32F103" color={BLUE} size={34} align="center" />
      <Tag t={t} at={b02.cor} x={610} y={base + 72} w={360} text="Arm Cortex-M3" color={C.grey} size={26} align="center" />
      {badge > 0 && (
        <div style={{ position: "absolute", left: 405, top: 940, width: 270, height: 190, opacity: clamp(badge * 2), transform: `scale(${0.8 + 0.2 * badge}) rotate(-4deg)` }}>
          <Sketch w={270} h={190} color={C.mint} fill="rgba(7,38,28,0.92)" />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <T size={104} color={C.mint}>4.5×</T><T size={26} font="mono" color={C.grey}>clock speed</T>
          </div>
        </div>
      )}
    </Sc>
  );
};

const S03: React.FC<{ t: number }> = ({ t }) => {
  const x0 = 110, k = 700 / 64;
  const badge = eb(prog(t, b03.ten, b03.ten + 0.5));
  return (
    <Sc t={t} from={F("b03")} to={NX("b03") - 0.1}>
      <Head t={t} at={F("b03") + 0.1} text="Memory" />
      <Tag t={t} at={b03.ramH} x={x0} y={580} w={300} text="RAM" color={C.mint} size={52} />
      <Tag t={t} at={b03.ramH + 0.1} x={x0 + 150} y={598} w={500} text="working memory" color={C.grey} size={26} />
      <Tag t={t} at={b03.kb2} x={x0} y={662} w={300} text="NANO" color={GOLD} size={24} />
      <HBar t={t} at={b03.kb2} x={x0} y={698} len={2 * k} color={GOLD} val={2} unit="KB" />
      <Tag t={t} at={b03.kb20} x={x0} y={782} w={300} text="BLUE PILL" color={BLUE} size={24} />
      <HBar t={t} at={b03.kb20} x={x0} y={818} len={20 * k} color={BLUE} val={20} unit="KB" />
      <Tag t={t} at={b03.flashH} x={x0} y={950} w={300} text="FLASH" color={C.mint} size={52} />
      <Tag t={t} at={b03.flashH + 0.1} x={x0 + 190} y={968} w={500} text="program storage" color={C.grey} size={26} />
      <Tag t={t} at={b03.kb32} x={x0} y={1032} w={300} text="NANO" color={GOLD} size={24} />
      <HBar t={t} at={b03.kb32} x={x0} y={1068} len={32 * k} color={GOLD} val={32} unit="KB" />
      <Tag t={t} at={b03.kb64} x={x0} y={1152} w={300} text="BLUE PILL" color={BLUE} size={24} />
      <HBar t={t} at={b03.kb64} x={x0} y={1188} len={64 * k} color={BLUE} val={64} unit="KB" />
      {badge > 0 && (
        <div style={{ position: "absolute", left: 190, top: 1330, width: 700, height: 190, opacity: clamp(badge * 2), transform: `scale(${0.85 + 0.15 * badge}) rotate(-2deg)` }}>
          <Sketch w={700} h={190} color={C.mint} fill="rgba(7,38,28,0.92)" />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
            <T size={118} color={C.mint}>10×</T><T size={58} color={C.ink}>more RAM</T>
          </div>
        </div>
      )}
    </Sc>
  );
};

/* header pins of the Blue Pill (stm32-base pin order); not 5 V tolerant: PA0-PA7, PB0, PB1, PB5, PC13-PC15 (ST DS5319) */
const TOP = ["G", "G", "3.3", "R", "B11", "B10", "B1", "B0", "A7", "A6", "A5", "A4", "A3", "A2", "A1", "A0", "C15", "C14", "C13", "VB"];
const BOT = ["B12", "B13", "B14", "B15", "A8", "A9", "A10", "A11", "A12", "A15", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "5V", "G", "3.3"];
const NFT = new Set(["B1", "B0", "A7", "A6", "A5", "A4", "A3", "A2", "A1", "A0", "C15", "C14", "C13", "B5"]);
const PWR = new Set(["G", "3.3", "R", "VB", "5V"]);
const NOS = [...TOP, ...BOT].filter((p) => NFT.has(p));
const PinRow: React.FC<{ t: number; y: number; pins: string[]; row: number }> = ({ t, y, pins, row }) => (
  <>
    {pins.map((p, i) => {
      const show = b04.dig + (row * 20 + i) * 0.012;
      if (t < show) return null;
      const kind = PWR.has(p) ? "pwr" : NFT.has(p) ? "no" : "ft";
      const tFt = b04.tol + (row * 20 + i) * 0.012;
      const tNo = b04.ana + NOS.indexOf(p) * 0.045;
      const on = kind === "ft" ? t >= tFt : kind === "no" ? t >= tNo : false;
      const ts = kind === "ft" ? tFt : tNo;
      const q = on ? prog(t, ts, ts + 0.3) : 1;
      const sc = on ? 1 + 0.25 * Math.sin(Math.PI * q) : 1;
      const col = !on ? "rgba(240,239,237,0.55)" : kind === "ft" ? C.mint : RED;
      const bg = !on ? "rgba(240,239,237,0.06)" : kind === "ft" ? "rgba(124,255,178,0.22)" : "rgba(255,107,107,0.28)";
      return (
        <div key={`${row}-${i}`} style={{ position: "absolute", left: 60 + i * 48, top: y, width: 42, height: 58, boxSizing: "border-box", border: `3px solid ${col}`, background: bg, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${sc})`, opacity: clamp(prog(t, show, show + 0.2)) }}>
          <span style={{ fontFamily: "DtMono", fontWeight: 700, fontSize: 16, color: col }}>{p}</span>
        </div>
      );
    })}
  </>
);
const S04: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b04")} to={NX("b04") - 0.1}>
    <Head t={t} at={F("b04") + 0.1} text="Voltage" />
    <Box t={t} at={b04.v5} x={70} y={570} w={450} h={200} label="5 V" sub="Nano logic" color={GOLD} fs={100} />
    <Box t={t} at={b04.v33} x={560} y={570} w={450} h={200} label="3.3 V" sub="Blue Pill logic" color={BLUE} fs={100} />
    <Tag t={t} at={b04.dig} x={60} y={830} w={960} text="BLUE PILL HEADER PINS" color={C.grey} size={26} align="center" />
    <PinRow t={t} y={880} pins={TOP} row={0} />
    <PinRow t={t} y={950} pins={BOT} row={1} />
    <Pop t={t} at={b04.tol} x={140} y={1040} w={380} dy={8}><div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 30, height: 30, borderRadius: 6, background: C.mint }} /><T size={30} font="mono" color={C.mint} style={{ fontWeight: 700 }}>5 V tolerant</T></div></Pop>
    <Pop t={t} at={b04.ana} x={580} y={1040} w={380} dy={8}><div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 30, height: 30, borderRadius: 6, background: RED }} /><T size={30} font="mono" color={RED} style={{ fontWeight: 700 }}>3.3 V only</T></div></Pop>
    <Pop t={t} at={b04.ana + 0.3} x={60} y={1120} w={960}><T size={52} font="hand" color={RED} style={{ textAlign: "center" }}>NOT 5 V tolerant: all analog pins</T></Pop>
    <Pop t={t} at={b04.ana + 0.5} x={60} y={1195} w={960} dy={8}><T size={28} font="mono" color={C.grey} style={{ textAlign: "center" }}>A0–A7 · B0 · B1 · B5 · C13–C15</T></Pop>
    <Box t={t} at={b04.ds} x={170} y={1300} w={740} h={150} label="Check the datasheet" color={C.mint} fs={72} />
    <Tag t={t} at={b04.ds + 0.4} x={60} y={1485} w={960} text="Source: ST datasheet DS5319 (STM32F103x8/xB)" color={C.dim} size={22} align="center" />
  </Sc>
);

const S05: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b05")} to={NX("b05") - 0.1}>
    <Head t={t} at={F("b05") + 0.1} text="Features" />
    <Pop t={t} at={b05.nano} x={80} y={570} w={920} h={390}><Sketch w={920} h={390} color={GOLD} fill="rgba(7,38,28,0.88)" /></Pop>
    <Tag t={t} at={b05.nano} x={120} y={592} w={500} text="ARDUINO NANO" color={GOLD} size={26} />
    <Pop t={t} at={b05.a8} x={110} y={650} w={860} dy={12}><T size={88} color={GOLD}>8 analog inputs</T></Pop>
    <Pop t={t} at={b05.p6} x={110} y={790} w={860} dy={12}><T size={88} color={GOLD}>6 PWM outputs</T></Pop>
    <Pop t={t} at={b05.bp} x={80} y={1010} w={920} h={480}><Sketch w={920} h={480} color={BLUE} fill="rgba(7,38,28,0.88)" /></Pop>
    <Tag t={t} at={b05.bp} x={120} y={1032} w={500} text="STM32 BLUE PILL" color={BLUE} size={26} />
    <Pop t={t} at={b05.two} x={110} y={1082} w={860} dy={12}><T size={92} color={BLUE}>2 × 12-bit ADC</T></Pop>
    <Pop t={t} at={b05.conv} x={110} y={1187} w={860} dy={8}><T size={26} font="mono" color={C.grey}>ADC = analog to digital converter</T></Pop>
    <Pop t={t} at={b05.ten} x={110} y={1242} w={860} dy={12}><T size={64} font="hand" color={C.mint}>up to 10 analog inputs</T></Pop>
    <Box t={t} at={b05.timers} x={110} y={1340} w={270} h={110} label="Timers" color={BLUE} fs={56} />
    <Box t={t} at={b05.usb} x={405} y={1340} w={270} h={110} label="USB" color={BLUE} fs={56} />
    <Box t={t} at={b05.can} x={700} y={1340} w={270} h={110} label="CAN" color={BLUE} fs={56} />
  </Sc>
);

const PCard: React.FC<{ t: number; at: number; x: number; y: number; label: string; color: string; icon: React.ReactNode }> = ({ t, at, x, y, label, color, icon }) => (
  <Pop t={t} at={at} x={x} y={y} w={440} h={330}>
    <Sketch w={440} h={330} color={color} fill="rgba(7,38,28,0.88)" />
    <div style={{ position: "absolute", left: 0, top: 22, width: 440, display: "flex", justifyContent: "center" }}>{icon}</div>
    <div style={{ position: "absolute", left: 16, top: 196, width: 408, textAlign: "center" }}><T size={46} font="hand" color={color}>{label}</T></div>
  </Pop>
);
const S06: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b06")} to={NX("b06") - 0.1}>
    <Head t={t} at={F("b06") + 0.1} text="Projects" />
    <PCard t={t} at={b06.robot} x={70} y={580} label="Small robot" color={GOLD} icon={<IRobot />} />
    <PCard t={t} at={b06.plant} x={70} y={940} label="Automatic plant watering" color={GOLD} icon={<IPlant />} />
    <PCard t={t} at={b06.motor} x={570} y={580} label="Faster motor controller" color={BLUE} icon={<IMotor rot={t * 120} />} />
    <PCard t={t} at={b06.multi} x={570} y={940} label="Multi-sensor robot" color={BLUE} icon={<ISensors />} />
    <Pop t={t} at={b06.both} x={90} y={1330} w={900} h={170}>
      <Sketch w={900} h={170} color={C.mint} fill="rgba(124,255,178,0.12)" />
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
        <Check w={90} /><T size={68} color={C.mint}>Both handle many projects</T>
      </div>
    </Pop>
  </Sc>
);

const S07: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b07")} to={NX("b07") - 0.1}>
    <Head t={t} at={F("b07") + 0.1} text="Setup" />
    <Tag t={t} at={F("b07") + 0.3} x={70} y={570} w={600} text="ARDUINO NANO" color={GOLD} size={28} />
    <Box t={t} at={b07.usb} x={70} y={620} w={250} h={190} label="USB" sub="plug in" color={GOLD} fs={72} />
    <Arrow t={t} at={b07.usb + 0.9} x1={330} y1={715} x2={392} y2={715} color={GOLD} />
    <Box t={t} at={b07.ide} x={400} y={620} w={250} h={190} label="Arduino IDE" sub="pick the board" color={GOLD} fs={54} />
    <Arrow t={t} at={b07.ide + 0.9} x1={660} y1={715} x2={722} y2={715} color={GOLD} />
    <Box t={t} at={b07.up} x={730} y={620} w={250} h={190} label="Upload" sub="done" color={GOLD} fs={64} />
    <Tag t={t} at={b07.st - 0.5} x={70} y={900} w={600} text="STM32 BLUE PILL (generic)" color={BLUE} size={28} />
    <Box t={t} at={b07.st} x={70} y={950} w={400} h={190} label="ST-Link" sub="programmer" color={BLUE} fs={72} />
    <Pop t={t} at={b07.st + 0.6} x={470} y={1010} w={140} dy={8}><T size={56} font="hand" color={C.ink} style={{ textAlign: "center" }}>or</T></Pop>
    <Box t={t} at={b07.ser} x={610} y={950} w={400} h={190} label="USB-serial" sub="adapter" color={BLUE} fs={62} />
    <Pop t={t} at={b07.unl} x={70} y={1215} w={940} h={190}>
      <Sketch w={940} h={190} color={C.mint} dash fill="rgba(124,255,178,0.08)" />
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, padding: "0 30px" }}>
        {t >= b07.boot ? <Check w={80} /> : null}
        <T size={56} font="hand" color={C.mint} style={{ textAlign: "center" }}>unless it already has a bootloader</T>
      </div>
    </Pop>
  </Sc>
);

const WCard: React.FC<{ t: number; at: number; y: number; text: string; color: string; icon?: React.ReactNode; h?: number }> = ({ t, at, y, text, color, icon, h = 150 }) => (
  <Pop t={t} at={at} x={90} y={y} w={900} h={h}>
    <Sketch w={900} h={h} color={color} fill="rgba(7,38,28,0.9)" />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 28, padding: "0 40px" }}>
      {icon ?? <Warn w={86} color={color} />}
      <T size={62} color={color}>{text}</T>
    </div>
  </Pop>
);
const S08: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b08")} to={NX("b08") - 0.1}>
    <Head t={t} at={F("b08") + 0.1} text="Careful" />
    <WCard t={t} at={b08.gen} y={580} text="A generic board" color={BLUE} icon={<Warn w={86} color={BLUE} />} />
    <WCard t={t} at={b08.off} y={760} text="Not an official ST board" color={C.orange} />
    <WCard t={t} at={b08.clone} y={940} text="Some have clone chips" color={C.orange} />
    <WCard t={t} at={b08.wrong} y={1120} text="Some: wrong USB resistor" color={C.orange} />
    <WCard t={t} at={b08.check} y={1340} h={190} text="Check before buying" color={C.mint} icon={<Check w={100} />} />
  </Sc>
);

const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; color: string }> = ({ t, at, x, y, text, color }) => (
  <Pop t={t} at={at} x={x} y={y} w={450} h={104}>
    <Sketch w={450} h={104} color={color} fill="rgba(7,38,28,0.9)" r={24} />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={54} color={color}>{text}</T></div>
  </Pop>
);
const S09: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("b09")} to={SUB_AT - 0.1}>
    <Head t={t} at={F("b09") + 0.1} text="Verdict" wide />
    <Chip t={t} at={b09.beg} x={45} y={960} text="Beginners" color={GOLD} />
    <Chip t={t} at={b09.v5} x={45} y={1090} text="5 V projects" color={GOLD} />
    <Chip t={t} at={b09.speed} x={585} y={960} text="More speed" color={BLUE} />
    <Chip t={t} at={b09.mem} x={585} y={1090} text="More memory" color={BLUE} />
    <Chip t={t} at={b09.feat} x={585} y={1220} text="Hardware features" color={BLUE} />
    <Pop t={t} at={b09.which} x={40} y={1420} w={1000} dy={14}><T size={88} style={{ textAlign: "center" }}>Which would you choose?</T></Pop>
  </Sc>
);

const S10: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={SUB_AT} to={SUB_AT + 60}>
    <Pop t={t} at={SUB_AT + 0.5} x={290} y={1010} w={500} h={150}>
      <Sketch w={500} h={150} color={GOLD} fill="rgba(227,176,75,0.2)" />
      <div style={{ position: "absolute", left: 0, top: 0, width: 500, height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={72} color={GOLD}>SUBSCRIBE</T></div>
    </Pop>
    <Pop t={t} at={SUB_AT + 0.9} x={60} y={1200} w={960}><T size={44} font="mono" color={C.mint} style={{ textAlign: "center", letterSpacing: 3 }}>for more</T></Pop>
  </Sc>
);

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <S01 t={t} /><S02 t={t} /><S03 t={t} /><S04 t={t} /><S05 t={t} /><S06 t={t} /><S07 t={t} /><S08 t={t} /><S09 t={t} /><S10 t={t} />
  </>
);
void eio;
