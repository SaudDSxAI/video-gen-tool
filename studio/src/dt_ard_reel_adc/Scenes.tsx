import React from "react";
import { Img } from "remotion";
import { C, FPS, H, K, LS, NX, Q, VOICE_END, W, clamp, eb, eio, eo, lerp, prog } from "./common";
import { Arrow, Photo, Pop, Sc, Sketch, T, img } from "./Parts";

/* ===== Reel: PWM (vertical 1080x1920). Safe zone: x 60..1020, y 210..1600 ===== */
const GREY = "#8FA39A";
const S = (id: string) => LS(id) - 0.25;
const WOBS = { filter: "url(#wob)" } as const;

/* ---------- small pieces ---------- */
const Head: React.FC<{ t: number; at: number; y: number; text: React.ReactNode; size?: number; color?: string; out?: number }> = ({ t, at, y, text, size = 96, color = C.ink, out }) => (
  <Pop t={t} at={at} x={0} y={y} w={W} out={out} rot={-1}>
    <div style={{ textAlign: "center" }}><T size={size} color={color}>{text}</T></div>
  </Pop>
);

const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; size?: number; out?: number; center?: boolean }> = ({ t, at, x, y, text, color = C.mint, size = 34, out, center }) => (
  <Pop t={t} at={at} x={x} y={y} out={out} dy={10}>
    <div style={{ background: C.bg, border: `4px solid ${color}`, borderRadius: 14, padding: "6px 20px", whiteSpace: "nowrap", ...WOBS, ...(center ? { transform: "translateX(-50%)" } : {}) }}>
      <T size={size} font="mono" color={color} style={{ fontWeight: 700, letterSpacing: 1 }}>{text}</T>
    </div>
  </Pop>
);

/** duty function helper: start value, then steps [time, value] with a smooth 0.45 s move */
const dutyOf = (t: number, d0: number, steps: [number, number][]) => {
  let d = d0;
  for (const [a, v] of steps) d = lerp(d, v, eo(prog(t, a, a + 0.45)));
  return d;
};

/** square wave. ON part = mint (filled), OFF part = grey. speed = periods per second scrolling (0 = still). */
const Wave: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; duty: number; periods: number; speed?: number; t0?: number; labels?: number; labelSize?: number; avgAt?: number; levels?: number; out?: number }> = ({ t, at, x, y, w, h, duty, periods, speed = 0, t0 = 0, labels, labelSize = 34, avgAt, levels, out }) => {
  const p = eo(prog(t, at, at + 0.9));
  if (p <= 0) return null;
  let o = 1;
  if (out !== undefined) o = 1 - prog(t, out, out + 0.3);
  const P = w / periods;
  const ph = speed * Math.max(0, t - t0);
  const off = (ph % 1) * P;
  const hi = 0, lo = h;
  const segs: React.ReactNode[] = [];
  let d = "";
  for (let k = -1; k <= periods + 1; k++) {
    const a = k * P - off, b = a + duty * P, c = a + P;
    segs.push(<rect key={k} x={a} y={hi} width={Math.max(0, b - a)} height={h} fill={C.mint} opacity={0.18} />);
    d += `${k === -1 ? "M" : "L"}${a} ${lo} L${a} ${hi} L${b} ${hi} L${b} ${lo} L${c} ${lo} `;
  }
  const lb = labels !== undefined ? eo(prog(t, labels, labels + 0.4)) : 0;
  const onW = duty * P, offW = (1 - duty) * P;
  // first full period inside the box (still waves start at 0)
  const ax = P * 1;
  const avg = avgAt !== undefined ? eo(prog(t, avgAt, avgAt + 0.6)) : 0;
  const lv = levels !== undefined ? eo(prog(t, levels, levels + 0.4)) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o }}>
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs><clipPath id={`wc${Math.round(x)}${Math.round(y)}`}><rect x={0} y={-20} width={w * p} height={h + 40} /></clipPath></defs>
        <line x1={0} y1={lo} x2={w} y2={lo} stroke={GREY} strokeWidth={3} strokeDasharray="10 10" opacity={0.6} />
        <g clipPath={`url(#wc${Math.round(x)}${Math.round(y)})`}>
          {segs}
          <path d={d} stroke={C.mint} strokeWidth={8} fill="none" strokeLinejoin="round" />
          {/* OFF stretches drawn grey on top */}
          {Array.from({ length: periods + 3 }, (_, i) => {
            const k = i - 1, a = k * P - off + duty * P;
            return <line key={i} x1={a} y1={lo} x2={a + (1 - duty) * P} y2={lo} stroke={GREY} strokeWidth={9} strokeLinecap="round" />;
          })}
        </g>
        {lb > 0 && (
          <g opacity={lb}>
            {/* ON TIME bracket above one ON pulse */}
            <path d={`M${ax + 4} ${hi - 18} V${hi - 34} H${ax + onW - 4} V${hi - 18}`} stroke={C.mint} strokeWidth={5} fill="none" />
            {/* OFF TIME bracket below one OFF gap */}
            <path d={`M${ax + onW + 4} ${lo + 18} V${lo + 34} H${ax + P - 4} V${lo + 18}`} stroke={C.ink} strokeWidth={5} fill="none" />
          </g>
        )}
        {avg > 0 && (
          <g opacity={avg}>
            <line x1={0} y1={lo - duty * h} x2={w * avg} y2={lo - duty * h} stroke={C.copper} strokeWidth={7} strokeDasharray="22 12" />
          </g>
        )}
      </svg>
      {lb > 0 && (
        <>
          <div style={{ position: "absolute", left: ax + onW / 2, top: hi - 40 - labelSize * 1.15, transform: "translateX(-50%)", opacity: lb, whiteSpace: "nowrap" }}>
            <T size={labelSize} font="mono" color={C.mint} style={{ fontWeight: 700 }}>ON TIME</T>
          </div>
          <div style={{ position: "absolute", left: ax + onW + offW / 2, top: lo + 42, transform: "translateX(-50%)", opacity: lb, whiteSpace: "nowrap" }}>
            <T size={labelSize} font="mono" color={C.ink} style={{ fontWeight: 700 }}>OFF TIME</T>
          </div>
        </>
      )}
      {lv > 0 && (
        <>
          <div style={{ position: "absolute", left: -96, top: hi - 22, opacity: lv }}><T size={36} font="mono" color={C.mint} style={{ fontWeight: 700 }}>ON</T></div>
          <div style={{ position: "absolute", left: -110, top: lo - 22, opacity: lv }}><T size={36} font="mono" color={GREY} style={{ fontWeight: 700 }}>OFF</T></div>
        </>
      )}
      {avg > 0 && (
        <div style={{ position: "absolute", right: 0, top: lo - duty * h - 58, opacity: avg, background: C.bg, padding: "0 10px" }}>
          <T size={40} color={C.copper}>AVERAGE</T>
        </div>
      )}
    </div>
  );
};

/** power bar 0..100 % */
const PowerBar: React.FC<{ t: number; at: number; x: number; y: number; w: number; v: number; label?: string; out?: number; ends?: [number, number]; mid?: number }> = ({ t, at, x, y, w, v, label = "POWER", out, ends, mid }) => {
  const p = eb(prog(t, at, at + 0.45));
  if (p <= 0) return null;
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const hgt = 64;
  const e0 = ends ? eo(prog(t, ends[0], ends[0] + 0.35)) : 0, e1 = ends ? eo(prog(t, ends[1], ends[1] + 0.35)) : 0;
  const m = mid !== undefined ? eo(prog(t, mid, mid + 0.4)) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `scale(${0.92 + 0.08 * p})` }}>
      <T size={30} font="mono" color={C.dim} style={{ marginBottom: 10, letterSpacing: 2 }}>{label}</T>
      <div style={{ position: "relative", width: w, height: hgt, borderRadius: 18, border: `4px solid ${C.ink}`, boxSizing: "border-box", overflow: "hidden", ...WOBS }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${v * 100}%`, background: `linear-gradient(90deg, ${C.copper}, ${C.mint})` }} />
      </div>
      {ends && (
        <>
          <div style={{ position: "absolute", left: 0, top: 120, opacity: 0.35 + 0.65 * e1, transform: `scale(${1 + 0.15 * e1 * (1 - prog(t, ends[1] + 0.35, ends[1] + 0.8))})`, transformOrigin: "left top" }}>
            <T size={40} font="mono" color={GREY} style={{ fontWeight: 700 }}>OFF</T>
          </div>
          <div style={{ position: "absolute", right: 0, top: 120, opacity: 0.35 + 0.65 * e0, transform: `scale(${1 + 0.15 * e0 * (1 - prog(t, ends[0] + 0.35, ends[0] + 0.8))})`, transformOrigin: "right top" }}>
            <T size={40} font="mono" color={C.mint} style={{ fontWeight: 700 }}>ON</T>
          </div>
        </>
      )}
      {m > 0 && (
        <div style={{ position: "absolute", left: w / 2, top: 120, transform: "translateX(-50%)", opacity: m, whiteSpace: "nowrap", textAlign: "center" }}>
          <T size={48} color={C.copper}>IN-BETWEEN</T>
        </div>
      )}
    </div>
  );
};

/** a two-part caption, e.g. "MORE ON TIME" + "= BRIGHTER" */
const Cap: React.FC<{ t: number; at: number; at2: number; out?: number; y: number; a: string; b: string; ca: string; size?: number; size2?: number; inline?: boolean }> = ({ t, at, at2, out, y, a, b, ca, size = 92, size2 = 80, inline }) => inline ? (
  <Pop t={t} at={at} x={0} y={y} w={W} out={out}><div style={{ textAlign: "center", whiteSpace: "nowrap" }}><T size={size} color={ca}>{a} <span style={{ color: C.ink, opacity: clamp(prog(t, at2, at2 + 0.25)) }}>{b}</span></T></div></Pop>
) : (
  <>
    <Pop t={t} at={at} x={0} y={y} w={W} out={out}><div style={{ textAlign: "center" }}><T size={size} color={ca}>{a}</T></div></Pop>
    <Pop t={t} at={at2} x={0} y={y + size * 1.05} w={W} out={out}><div style={{ textAlign: "center" }}><T size={size2} color={C.ink}>{b}</T></div></Pop>
  </>
);

/** LED picture with glow. b = brightness 0..1. (x,y) = top-left of the 600px art drawn at width w */
const Led: React.FC<{ t: number; at: number; x: number; y: number; w: number; b: number; out?: number }> = ({ t, at, x, y, w, b, out }) => {
  const p = eb(prog(t, at, at + 0.5));
  if (p <= 0) return null;
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const cx = x + w * 0.5, cy = y + w * 0.17;
  const r = w * (0.3 + 0.45 * b);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
      <div style={{ position: "absolute", left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,90,70,${0.85 * b}) 0%, rgba(255,60,40,${0.45 * b}) 35%, rgba(255,60,40,0) 70%)` }} />
      <Img src={img("part_led.png")} style={{ position: "absolute", left: x, top: y, width: w, filter: `brightness(${0.55 + 0.75 * b}) saturate(${0.7 + 0.6 * b})`, transform: `scale(${0.9 + 0.1 * p})` }} />
      <div style={{ position: "absolute", left: cx - w * 0.1, top: cy - w * 0.08, width: w * 0.2, height: w * 0.16, borderRadius: "50%", background: `rgba(255,240,220,${0.9 * b})`, filter: "blur(8px)" }} />
    </div>
  );
};

/** spin phase = integral of duty over time (so speed follows duty) */
const spin = (t: number, from: number, dutyAt: (x: number) => number) => {
  let s = 0;
  for (let x = from; x < t; x += 1 / FPS) s += dutyAt(x) / FPS;
  return s;
};

/** one gear motor + a dashed ring around the wheel that turns at the motor's speed */
const Motor: React.FC<{ t: number; at: number; x: number; y: number; w: number; phase: number; out?: number }> = ({ t, at, x, y, w, phase, out }) => {
  const p = eb(prog(t, at, at + 0.5));
  if (p <= 0) return null;
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const h = w * (371 / 300);
  const cx = w * 0.25, cy = h * 0.32, rx = w * 0.32, ry = h * 0.33;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `scale(${0.9 + 0.1 * p})` }}>
      <Img src={img("part_motor1.png")} style={{ position: "absolute", left: 0, top: 0, width: w }} />
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={C.mint} strokeWidth={9} strokeLinecap="round" strokeDasharray="34 26" strokeDashoffset={-phase * 900} opacity={0.95} />
      </svg>
    </div>
  );
};

const Part: React.FC<{ t: number; at: number; name: string; x: number; y: number; w: number; out?: number }> = ({ t, at, name, x, y, w, out }) => {
  const p = eb(prog(t, at, at + 0.5));
  if (p <= 0) return null;
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return <Img src={img(name)} style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - p) * 20}px) scale(${0.9 + 0.1 * p})` }} />;
};

/** wires drawn over the full frame */
const Wires: React.FC<{ t: number; at: number; paths: { d: string; c: string }[]; dur?: number }> = ({ t, at, paths, dur = 0.6 }) => {
  const p = eo(prog(t, at, at + dur));
  if (p <= 0) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
      {paths.map((q, i) => <path key={i} d={q.d} stroke={q.c} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />)}
    </svg>
  );
};


/* ---------- UNO photo with the main chip boxed (verified rect of uno_r3.jpg) ---------- */
const CHIP = [0.475, 0.58, 0.9, 0.745];
const UnoChip: React.FC<{ t: number; at: number; x: number; y: number; w: number; box?: number; out?: number }> = ({ t, at, x, y, w, box, out }) => {
  const h = w * 0.75;
  const b = box !== undefined ? eo(prog(t, box, box + 0.5)) : 0;
  const [a1, b1, a2, b2] = CHIP;
  return (
    <Photo t={t} at={at} src="uno_r3.jpg" x={x} y={y} w={w} out={out}>
      {b > 0 && (
        <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <rect x={a1 * w - 8} y={b1 * h - 8} width={(a2 - a1) * w + 16} height={(b2 - b1) * h + 16} rx={10} fill="none" stroke={C.mint} strokeWidth={7} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - b} />
        </svg>
      )}
    </Photo>
  );
};

/** a picture that pops in, with an optional pulse (scale) and tilt */
const Img2: React.FC<{ t: number; at: number; name: string; x: number; y: number; w: number; out?: number; pulse?: number; rot?: number; glow?: string; op?: number }> = ({ t, at, name, x, y, w, out, pulse = 0, rot = 0, glow, op = 1 }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2) * op;
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  if (o <= 0) return null;
  return (
    <Img src={img(name)} style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - p) * 24}px) scale(${(0.9 + 0.1 * p) * (1 + pulse)}) rotate(${rot}deg)`, filter: glow ? `drop-shadow(0 0 ${22 + 30 * pulse}px ${glow})` : undefined }} />
  );
};

/** decay pulse that fires at each time in `ts` */
const pulseAt = (t: number, ts: number[], len = 0.28) => {
  let v = 0;
  for (const a of ts) if (t >= a) v = Math.max(v, Math.exp(-(t - a) / (len / 3)) * (t - a < 1.2 ? 1 : 0));
  return v;
};

/** simple clock face */
const ClockFace: React.FC<{ t: number; at: number; x: number; y: number; w: number; out?: number; cross?: number }> = ({ t, at, x, y, w, out, cross }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  if (o <= 0) return null;
  const r = w / 2, cx = r, cy = r;
  const c = cross !== undefined ? eo(prog(t, cross, cross + 0.35)) : 0;
  const a1 = (t * 40) * Math.PI / 180, a2 = (t * 3.3) * Math.PI / 180;
  return (
    <svg width={w} height={w} style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${0.9 + 0.1 * p})`, overflow: "visible", ...WOBS }}>
      <circle cx={cx} cy={cy} r={r - 8} fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={9} />
      {Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return <line key={i} x1={cx + (r - 30) * Math.sin(a)} y1={cy - (r - 30) * Math.cos(a)} x2={cx + (r - 50) * Math.sin(a)} y2={cy - (r - 50) * Math.cos(a)} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />; })}
      <line x1={cx} y1={cy} x2={cx + (r - 70) * Math.sin(a1)} y2={cy - (r - 70) * Math.cos(a1)} stroke={C.copper} strokeWidth={9} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={cx + (r - 110) * Math.sin(a2)} y2={cy - (r - 110) * Math.cos(a2)} stroke={C.ink} strokeWidth={11} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={11} fill={C.ink} />
      {c > 0 && (
        <g stroke="#FF6B6B" strokeWidth={22} strokeLinecap="round">
          <line x1={-20} y1={-20} x2={-20 + (w + 40) * c} y2={-20 + (w + 40) * c} />
          <line x1={w + 20} y1={-20} x2={w + 20 - (w + 40) * c} y2={-20 + (w + 40) * c} />
        </g>
      )}
    </svg>
  );
};

/* ================= helpers for this reel ================= */
const k = K;
const clampv = (v: number) => Math.min(1, Math.max(0, v));
const SW = (t: number, on: number[]) => on.reduce((s, a) => s + (t >= a ? 1 : 0), 0) % 2 === 1; // toggles at each time

/** wall light switch + bulb. on = lit */
const LightSwitch: React.FC<{ t: number; at: number; cx: number; y: number; on: boolean; out?: number }> = ({ t, at, cx, y, on, out }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return (
    <div style={{ position: "absolute", left: cx - 200, top: y, width: 400, height: 640, opacity: o, transform: `scale(${0.9 + 0.1 * p})` }}>
      <svg width={400} height={640} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...WOBS }}>
        {on && <circle cx={200} cy={120} r={170} fill="url(#bulbg)" />}
        <defs><radialGradient id="bulbg"><stop offset="0%" stopColor="rgba(255,214,90,0.85)" /><stop offset="60%" stopColor="rgba(255,190,60,0.25)" /><stop offset="100%" stopColor="rgba(255,190,60,0)" /></radialGradient></defs>
        <circle cx={200} cy={120} r={62} fill={on ? "#FFD65A" : "#3A4B44"} stroke={C.ink} strokeWidth={8} />
        <rect x={172} y={180} width={56} height={40} rx={8} fill={C.grey} stroke={C.ink} strokeWidth={6} />
        <rect x={110} y={330} width={180} height={280} rx={28} fill="rgba(240,239,237,0.08)" stroke={C.ink} strokeWidth={8} />
        <rect x={150} y={375} width={100} height={190} rx={18} fill="rgba(7,38,28,0.9)" stroke={C.ink} strokeWidth={6} />
        <rect x={160} y={on ? 385 : 470} width={80} height={85} rx={14} fill={on ? C.mint : GREY} stroke={C.ink} strokeWidth={5} />
      </svg>
    </div>
  );
};

/** stick figure; walk = swing phase, flip = face left */
const Person: React.FC<{ x: number; y: number; s: number; walk: number; o: number }> = ({ x, y, s, walk, o }) => {
  const sw = Math.sin(walk * 9) * 22;
  return (
    <svg width={300} height={560} style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${s})`, transformOrigin: "top left", overflow: "visible" }}>
      <g stroke={C.ink} strokeWidth={14} strokeLinecap="round" fill="none">
        <circle cx={150} cy={70} r={50} fill="rgba(240,239,237,0.12)" />
        <path d="M150 120 V330" />
        <path d={`M150 170 L${110 + sw} 270`} /><path d={`M150 170 L${190 - sw} 270`} />
        <path d={`M150 330 L${110 - sw} 520`} /><path d={`M150 330 L${190 + sw} 520`} />
      </g>
    </svg>
  );
};

const Thermo: React.FC<{ t: number; at: number; x: number; y: number; level: number; out?: number; sc?: number }> = ({ t, at, x, y, level, out, sc = 1 }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const top = 40, bot = 330, lv = top + (bot - top) * (1 - clampv(level));
  return (
    <svg width={160} height={470} style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${(0.9 + 0.1 * p) * sc})`, transformOrigin: "top left", overflow: "visible", ...WOBS }}>
      <rect x={55} y={10} width={50} height={350} rx={25} fill="rgba(240,239,237,0.08)" stroke={C.ink} strokeWidth={8} />
      <circle cx={80} cy={395} r={62} fill="#FF6B6B" stroke={C.ink} strokeWidth={8} />
      <rect x={68} y={lv} width={24} height={bot + 45 - lv} rx={10} fill="#FF6B6B" />
      {[0.2, 0.4, 0.6, 0.8].map((q, i) => <line key={i} x1={110} y1={top + (bot - top) * (1 - q)} x2={140} y2={top + (bot - top) * (1 - q)} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />)}
    </svg>
  );
};

/** the voltage bar */
const VBar: React.FC<{ t: number; at: number; x: number; y: number; w: number; v: number; out?: number }> = ({ t, at, x, y, w, v, out }) => {
  const p = eb(prog(t, at, at + 0.45));
  if (p <= 0) return null;
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `scale(${0.95 + 0.05 * p})` }}>
      <div style={{ position: "relative", width: w, height: 76, borderRadius: 22, border: `6px solid ${C.ink}`, boxSizing: "border-box", overflow: "hidden", ...WOBS }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${v * 100}%`, background: `linear-gradient(90deg, ${C.copper}, ${C.mint})` }} />
      </div>
    </div>
  );
};

/** the level of the analog signal over the whole reel (0..1) */
const wander = (t: number) => 0.5 + 0.36 * Math.sin(t * 0.9) + 0.1 * Math.sin(t * 2.3 + 1);
const A1 = k("r05", "0", 2), A2 = k("r05", "maximum"), A3 = k("r05", "half");
const R6 = k("r06", "voltage");
const level = (t: number) => {
  if (t < A1) return wander(t);
  if (t < A2) return lerp(wander(A1), 0, eio(prog(t, A1, A1 + 0.6)));
  if (t < A3) return lerp(0, 1, eio(prog(t, A2, A2 + 0.8)));
  if (t < R6) return lerp(1, 0.5, eio(prog(t, A3, A3 + 0.8)));
  return 0.5 + (wander(t) - 0.5) * eo(prog(t, R6, R6 + 1.4));
};
const num = (t: number) => Math.round(level(t) * 1023);

/* ================= r01: digital = two states ================= */
const tOn = k("r01", "on"), tOff = k("r01", "off");
const FL = [k("r01", "light"), k("r01", "light") + 0.7, k("r01", "light") + 1.4, k("r01", "light") + 2.1];
Q(0.05, "pop_in", 0.1, 0.5);
Q(k("r01", "two"), "pop_in", 0.11, 0.5);
Q(tOn, "tick", 0.2, 0.3);
Q(tOff, "tick", 0.2, 0.3);
Q(k("r01", "light"), "whoosh_soft", 0.09, 0.8);
const V01: React.FC<{ t: number }> = ({ t }) => {
  const on = t >= tOn && t < tOff ? true : t >= tOff ? SW(t, FL.filter((a) => a <= t).concat([])) : false;
  const lit = t >= tOn && t < tOff ? true : t >= FL[0] ? SW(t, FL) : false;
  void on;
  return (
    <Sc t={t} from={-1} to={NX("r01")}>
      <Head t={t} at={0.05} y={215} text={<>DIGITAL <span style={{ color: C.mint }}>PIN</span></>} size={118} />
      <Head t={t} at={k("r01", "two")} y={350} text="ONLY TWO STATES" size={72} color={C.copper} />
      <Img2 t={t} at={0.1} name="b_ai_chip.png" x={340} y={500} w={400} glow={C.mint} />
      <Pop t={t} at={tOn} x={110} y={600} dy={8}><div style={{ background: C.bg, border: `5px solid ${C.mint}`, borderRadius: 16, padding: "4px 26px", ...WOBS }}><T size={92} color={C.mint}>ON</T></div></Pop>
      <Pop t={t} at={tOff} x={760} y={600} dy={8}><div style={{ background: C.bg, border: `5px solid ${GREY}`, borderRadius: 16, padding: "4px 22px", ...WOBS }}><T size={92} color={GREY}>OFF</T></div></Pop>
      <LightSwitch t={t} at={k("r01", "light") - 0.4} cx={540} y={950} on={lit} />
      <Chip t={t} at={k("r01", "light") - 0.2} x={W / 2} y={1620} text="JUST LIKE A LIGHT SWITCH" color={C.copper} size={32} center />
    </Sc>
  );
};

/* ================= r02: motion sensor ================= */
const tMov = k("r02", "detects"), tOnS = k("r02", "on"), tNo = k("r02", "no"), tOffS = k("r02", "off");
Q(k("r02", "motion"), "pop_in", 0.11, 0.5);
Q(tMov, "whoosh_soft", 0.09, 0.8);
Q(tOnS, "tick", 0.22, 0.3);
Q(tNo, "whoosh_soft", 0.09, 0.8);
Q(tOffS, "tick", 0.22, 0.3);
const V02: React.FC<{ t: number }> = ({ t }) => {
  const enter = eo(prog(t, tMov, tMov + 1.6)), leave = eo(prog(t, tNo, tNo + 1.8));
  const px = lerp(1150, 700, enter) + (leave > 0 ? lerp(0, 600, leave) : 0);
  const present = t >= tMov && t < tNo + 0.9;
  const sig = t >= tOnS && t < tOffS;
  const arcs = present ? 0.6 + 0.4 * Math.sin(t * 9) : 0;
  return (
    <Sc t={t} from={S("r02")} to={NX("r02")}>
      <Head t={t} at={k("r02", "motion")} y={215} text={<>MOTION <span style={{ color: C.mint }}>SENSOR</span></>} size={104} />
      <Img2 t={t} at={k("r02", "motion")} name="part_pir.png" x={30} y={440} w={520} />
      {present && (
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: arcs, ...WOBS }}>
          {[0, 1, 2].map((i) => <path key={i} d={`M${540 + i * 55} ${590 - i * 40} Q${590 + i * 55} 660 ${540 + i * 55} ${730 + i * 40}`} stroke={C.mint} strokeWidth={9} fill="none" strokeLinecap="round" opacity={1 - i * 0.28} />)}
        </svg>
      )}
      <Person x={px} y={470} s={0.95} walk={t} o={present ? 1 : 0} />
      <Pop t={t} at={tMov} x={0} y={1120} w={W} dy={6}><div style={{ textAlign: "center", opacity: t < tNo ? 1 : 0.0 }}><T size={60} font="mono" color={C.dim}>MOVEMENT</T></div></Pop>
      <Pop t={t} at={tNo} x={0} y={1120} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={60} font="mono" color={C.dim}>NO MOVEMENT</T></div></Pop>
      <div style={{ position: "absolute", left: 190, top: 1230, width: 700, height: 280, borderRadius: 36, border: `8px solid ${sig ? C.mint : GREY}`, background: sig ? "rgba(124,255,178,0.16)" : "rgba(143,163,154,0.08)", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", opacity: clamp(prog(t, tMov, tMov + 0.4)), ...WOBS }}>
        <T size={150} color={sig ? C.mint : GREY}>{sig ? "ON = 1" : t >= tOffS ? "OFF = 0" : "SIGNAL"}</T>
      </div>
      <Chip t={t} at={tMov + 0.3} x={W / 2} y={1170 + 400} text="DIGITAL OUTPUT" color={C.dim} size={30} center />
    </Sc>
  );
};

/* ================= r03: gradual things -> analog input ================= */
Q(k("r03", "but"), "pop_in", 0.1, 0.5);
Q(k("r03", "changes"), "whoosh_soft", 0.09, 0.8);
Q(k("r03", "temperature"), "pop_in", 0.11, 0.5);
Q(k("r03", "light"), "pop_in", 0.11, 0.5);
Q(k("r03", "analog"), "shimmer", 0.09, 1.4);
const V03: React.FC<{ t: number }> = ({ t }) => {
  const g = k("r03", "gradually");
  const draw = eo(prog(t, g, g + 1.4));
  const tl = clampv(prog(t, k("r03", "temperature"), k("r03", "temperature") + 3.2));
  const sunPulse = 1 + 0.06 * Math.sin(t * 5);
  return (
    <Sc t={t} from={S("r03")} to={NX("r03")}>
      <Head t={t} at={k("r03", "but")} y={215} text="NOT JUST ON / OFF" size={92} out={k("r03", "changes") - 0.15} />
      <Head t={t} at={k("r03", "changes")} y={215} text={<>CHANGES <span style={{ color: C.copper }}>GRADUALLY</span></>} size={92} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
        <path d="M110 760 C 300 760, 330 700, 480 620 S 760 500, 970 470" stroke={C.mint} strokeWidth={12} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
        <line x1={110} y1={780} x2={970} y2={780} stroke={GREY} strokeWidth={4} strokeDasharray="10 12" opacity={draw} />
      </svg>
      <Chip t={t} at={g + 0.3} x={W / 2} y={820} text="SMOOTH, LITTLE BY LITTLE" color={C.mint} size={30} center />
      <Thermo t={t} at={k("r03", "temperature")} x={190} y={940} level={tl} />
      <Chip t={t} at={k("r03", "temperature") + 0.15} x={270} y={1450} text="TEMPERATURE" color={C.ink} size={30} center />
      <Img2 t={t} at={k("r03", "light")} name="part_light.png" x={600} y={900} w={360} pulse={sunPulse - 1} glow="rgba(255,210,70,0.9)" />
      <Chip t={t} at={k("r03", "light") + 0.15} x={780} y={1450} text="LIGHT" color={C.ink} size={30} center />
      <Head t={t} at={k("r03", "analog")} y={1530} text={<>ANALOG <span style={{ color: C.mint }}>INPUT</span></>} size={110} />
    </Sc>
  );
};

/* ================= r04 + r05 + r06: voltage -> ADC -> number ================= */
const BX = 110, BW = 860, BY = 450;
const tAn = k("r04", "analog", 1), tVolt = k("r04", "voltage", 1), tZero = k("r04", "zero"), tSup = k("r04", "supply"), t3 = k("r04", "3", 1);
const tNums = k("r04", "numbers"), tCont = k("r04", "continuous"), tBuilt = k("r04", "built"), tADC = k("r04", "adc"), tAnA = k("r04", "analog", 2);
const t10 = k("r05", "10"), tRng = k("r05", "ranges"), t1023 = k("r05", "1023", 1);
const tSen = k("r06", "sensor's"), tCh1 = k("r06", "changes", 1), tNum = k("r06", "number", 1);
const tTemp = k("r06", "temperature"), tLight = k("r06", "light"), tKnob = k("r06", "knob");
Q(tAn, "pop_in", 0.11, 0.5);
Q(tVolt, "whoosh_soft", 0.09, 0.8);
Q(tZero, "pop_in", 0.1, 0.5);
Q(tSup, "pop_in", 0.1, 0.5);
Q(t3, "pop_in", 0.1, 0.5);
Q(tNums, "pop_in", 0.11, 0.5);
Q(tCont, "whoosh_soft", 0.1, 0.8);
Q(tADC, "shimmer", 0.1, 1.4);
Q(k("r05", "converts"), "whoosh_soft", 0.1, 0.8);
Q(t10, "pop_in", 0.1, 0.5);
Q(t1023, "pop_in", 0.11, 0.5);
Q(A1, "tick", 0.2, 0.3);
Q(A2, "pop_in", 0.12, 0.5);
Q(A3, "pop_in", 0.12, 0.5);
Q(tSen, "pop_in", 0.1, 0.5);
Q(tNum, "pop_in", 0.11, 0.5);
Q(tTemp, "pop_in", 0.1, 0.5);
Q(tLight, "pop_in", 0.1, 0.5);
Q(tKnob, "pop_in", 0.1, 0.5);
const bin = (t: number) => Array.from({ length: 10 }, (_, i) => (Math.sin(Math.floor(t * 6) * 12.9 + i * 7.3) > 0 ? "1" : "0")).join("");
const V04: React.FC<{ t: number }> = ({ t }) => {
  const v = level(t);
  const adcOn = t >= tADC;
  const noX = tADC - 0.1;
  const xp = eo(prog(t, tCont, tCont + 0.4)) * (1 - prog(t, noX, noX + 0.3));
  const numShown = t >= tNums;
  const display = adcOn ? String(num(t)) : bin(t);
  const mono = !adcOn;
  return (
    <Sc t={t} from={S("r04")} to={NX("r06")}>
      {/* headings */}
      <Head t={t} at={tAn} y={215} text={<>ANALOG <span style={{ color: C.mint }}>PIN</span></>} size={112} out={tNums - 0.2} />
      <Head t={t} at={tNums} y={215} text={<>CHIPS USE <span style={{ color: C.copper }}>NUMBERS</span></>} size={96} out={tBuilt - 0.2} />
      <Head t={t} at={tBuilt} y={215} text={<>THE <span style={{ color: C.copper }}>ADC</span></>} size={118} out={k("r05", "converts") - 0.2} />
      <Head t={t} at={k("r05", "converts")} y={215} text={<>VOLTAGE <span style={{ color: C.mint }}>→ NUMBER</span></>} size={100} out={tSen - 0.2} />
      <Head t={t} at={tSen} y={215} text={<>SENSOR <span style={{ color: C.mint }}>CHANGES</span></>} size={100} out={tNum - 0.2} />
      <Head t={t} at={tNum} y={215} text={<>NUMBER <span style={{ color: C.copper }}>CHANGES</span></>} size={100} />
      <Img2 t={t} at={tVolt + 0.4} name="b_ai_chip.png" x={340} y={800} w={400} out={tNums - 0.2} glow={C.mint} />
      <Chip t={t} at={tVolt + 0.6} x={W / 2 - 200} y={1190} text="ANALOG PIN" color={C.mint} size={32} out={tNums - 0.2} center />
      {t < tNums - 0.1 && <Arrow t={t} at={tVolt + 0.6} x1={540} y1={BY + 90} x2={540} y2={790} color={C.mint} dur={0.5} />}
      {/* voltage bar */}
      <Chip t={t} at={tVolt} x={BX} y={BY - 78} text="VOLTAGE" color={C.dim} size={32} />
      <VBar t={t} at={tVolt} x={BX} y={BY} w={BW} v={v} />
      <Chip t={t} at={tZero} x={BX + 20} y={BY + 100} text="0 V" color={C.ink} size={36} center />
      <Chip t={t} at={tSup} x={BX + BW - 120} y={BY + 100} text="SUPPLY" color={C.ink} size={36} center />
      <Chip t={t} at={t3} x={BX + BW - 120} y={BY + 168} text="3.3 V or 5 V" color={C.copper} size={32} center out={A1 - 0.3} />
      {/* not continuous */}
      {xp > 0 && (
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: xp }}>
          <g stroke="#FF6B6B" strokeWidth={22} strokeLinecap="round"><line x1={BX} y1={BY - 20} x2={BX + BW} y2={BY + 96} /><line x1={BX + BW} y1={BY - 20} x2={BX} y2={BY + 96} /></g>
        </svg>
      )}
      <Chip t={t} at={tCont} x={W / 2} y={BY + 250} text="NOT A CONTINUOUS VOLTAGE" color="#FF6B6B" size={30} out={noX} center />
      {/* ADC box */}
      <Pop t={t} at={tBuilt} x={290} y={800} w={500} h={250} dy={14}>
        <Sketch w={500} h={250} color={C.copper} fill="rgba(227,176,75,0.12)" sw={7} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 30, textAlign: "center" }}><T size={140} color={C.copper}>ADC</T></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 190, textAlign: "center", opacity: clamp(prog(t, tAnA, tAnA + 0.3)) }}><T size={24} font="mono" color={C.ink} style={{ fontWeight: 700 }}>ANALOG → DIGITAL CONVERTER</T></div>
      </Pop>
      <Chip t={t} at={t10} x={W / 2 + 200} y={770} text="10-BIT" color={C.mint} size={34} center />
      {/* arrows */}
      <Arrow t={t} at={tADC} x1={540} y1={BY + 88} x2={540} y2={790} color={C.mint} dur={0.5} />
      <Arrow t={t} at={tADC + 0.5} x1={540} y1={1050} x2={540} y2={1180} color={C.mint} dur={0.5} />
      {/* number display */}
      <Pop t={t} at={tNums} x={190} y={1190} w={700} h={250} dy={12}>
        <Sketch w={700} h={250} color={C.mint} fill="rgba(124,255,178,0.10)" sw={7} />
        <div style={{ position: "absolute", left: 0, right: 0, top: mono ? 92 : 28, textAlign: "center" }}>
          {mono ? <T size={74} font="mono" color={C.mint} style={{ letterSpacing: 6, fontWeight: 700 }}>{display}</T> : <T size={170} color={C.mint}>{display}</T>}
        </div>
      </Pop>
      {numShown && <Chip t={t} at={tNums + 0.1} x={190} y={1135} text={adcOn ? "NUMBER" : "NUMBERS: 1 AND 0"} color={C.dim} size={28} />}
      <Chip t={t} at={tRng} x={W / 2} y={1470} text="0  …  1023" color={C.copper} size={44} center out={A1 - 0.3} />
      {/* r05 value callouts */}
      <Pop t={t} at={A1} x={0} y={1470} w={W} dy={8} out={A2 - 0.25}><div style={{ textAlign: "center" }}><T size={90} color={GREY}>0 V = 0</T></div></Pop>
      <Pop t={t} at={A2} x={0} y={1470} w={W} dy={8} out={A3 - 0.25}><div style={{ textAlign: "center" }}><T size={90} color={C.mint}>MAX = 1023</T></div></Pop>
      <Pop t={t} at={A3} x={0} y={1470} w={W} dy={8} out={tSen - 0.4}><div style={{ textAlign: "center" }}><T size={90} color={C.copper}>HALF ≈ 512</T></div></Pop>
      {/* r06 sensors */}
      <Thermo t={t} at={tTemp} x={150} y={1470} level={level(t)} sc={0.42} />
      <Img2 t={t} at={tLight} name="part_light.png" x={430} y={1470} w={210} pulse={0.05 * Math.sin(t * 5)} glow="rgba(255,210,70,0.8)" />
      <Img2 t={t} at={tKnob} name="part_pot.png" x={760} y={1450} w={200} rot={Math.sin(t * 1.6) * 25} />
    </Sc>
  );
};

/* ================= r07 + r08: 2 states vs 1,024 levels, loop ================= */
Q(k("r07", "digital"), "pop_in", 0.11, 0.5);
Q(k("r07", "two"), "pop_in", 0.11, 0.5);
Q(k("r07", "10"), "pop_in", 0.11, 0.5);
Q(k("r07", "1024"), "shimmer", 0.1, 1.4);
const V07: React.FC<{ t: number }> = ({ t }) => {
  const f = eo(prog(t, k("r07", "1024") - 0.3, k("r07", "1024") + 1.6));
  const cols = 64, rows = 16, tot = cols * rows;
  const shown = Math.floor(f * tot);
  return (
    <Sc t={t} from={S("r07")} to={VOICE_END + 2}>
      <Head t={t} at={k("r07", "digital")} y={230} text={<>DIGITAL = <span style={{ color: C.mint }}>2 STATES</span></>} size={96} />
      <Pop t={t} at={k("r07", "two")} x={260} y={420} dy={8}><div style={{ width: 210, height: 210, borderRadius: 105, background: C.mint, ...WOBS }} /></Pop>
      <Pop t={t} at={k("r07", "two") + 0.2} x={610} y={420} dy={8}><div style={{ width: 210, height: 210, borderRadius: 105, background: GREY, ...WOBS }} /></Pop>
      <Head t={t} at={k("r07", "10")} y={800} text={<>10-BIT ADC = <span style={{ color: C.copper }}>1,024</span></>} size={92} />
      <Pop t={t} at={k("r07", "adc")} x={0} y={920} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={96} color={C.copper}>LEVELS</T></div></Pop>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: shown }, (_, i) => {
          const c = i % cols, r = Math.floor(i / cols);
          return <circle key={i} cx={110 + c * 13.5 + 5} cy={1120 + r * 17} r={5} fill={C.copper} opacity={0.35 + 0.65 * (c / cols)} />;
        })}
      </svg>
      <Pop t={t} at={k("r07", "levels")} x={0} y={1420} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={150} color={C.mint}>1,024</T></div></Pop>
      <Pop t={t} at={k("r08", "therefore")} x={0} y={1590} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={96} color={C.ink}>THEREFORE,</T></div></Pop>
    </Sc>
  );
};

void lerp; void Led; void PowerBar; void Cap; void Wires; void Part; void dutyOf; void ClockFace; void UnoChip; void Motor; void pulseAt; void Wave; void H; void LS; void FPS; void eio;
export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V01 t={t} /><V02 t={t} /><V03 t={t} /><V04 t={t} /><V07 t={t} />
  </>
);
