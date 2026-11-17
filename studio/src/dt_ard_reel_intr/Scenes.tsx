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

/* ================= Reel: Polling vs Interrupts ================= */
const k = K;
const RED = "#FF6B6B";
const PIN = "dt_ard_reel_intr/img/";

/** slotted encoder disc, rotates with `ang` (degrees) */
const EncDisc: React.FC<{ x: number; y: number; r: number; ang: number; o?: number }> = ({ x, y, r, ang, o = 1 }) => (
  <svg width={2 * r + 20} height={2 * r + 20} style={{ position: "absolute", left: x - r - 10, top: y - r - 10, opacity: o, overflow: "visible", ...WOBS }}>
    <g transform={`translate(${r + 10} ${r + 10}) rotate(${ang})`}>
      <circle r={r} fill="#14201B" stroke={C.ink} strokeWidth={7} />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-7} y={-r + 12} width={14} height={r * 0.32} rx={4} fill={C.mint} transform={`rotate(${i * 22.5})`} />)}
      <circle r={r * 0.16} fill={C.ink} />
    </g>
    <rect x={r + 10 - 18} y={2} width={36} height={r * 0.5} rx={8} fill="none" stroke={C.copper} strokeWidth={6} />
  </svg>
);

const tickSeen = (tn: number, P: number, ph: number) => { // a check happens at ph + m*P; a tick lasts 0.09 s
  const m = Math.ceil((tn - ph) / P);
  return ph + m * P <= tn + 0.09;
};

/** ticks scroll right -> left past the pin. Polling checks every P seconds; ticks nobody checked are MISSED. */
const TickTrain: React.FC<{ t: number; at: number; end: number; x: number; y: number; w: number; rate: number; P: number; out?: number }> = ({ t, at, end, x, y, w, rate, P, out }) => {
  if (t < at - 0.02) return null;
  const a = eo(prog(t, at, at + 0.4));
  let o = a * (out !== undefined ? 1 - prog(t, out, out + 0.3) : 1);
  if (o <= 0) return null;
  const V = 330, pinX = 120, gap = 1 / rate;
  const tt = Math.min(t, end);
  const first = Math.floor(at / gap) + 1;
  const items: React.ReactNode[] = [];
  let real = 0, seen = 0;
  for (let n = first; n * gap < tt + 3.2; n++) {
    const tn = n * gap;
    const px = pinX + (tn - tt) * V;
    const passed = tn <= tt;
    const ok = tickSeen(tn, P, at + 0.1);
    if (passed) { real++; if (ok) seen++; }
    if (px < pinX - 60 || px > w - 10) continue;
    const col = !passed ? C.mint : ok ? C.mint : RED;
    items.push(<rect key={n} x={px - 7} y={passed && !ok ? 20 : -2} width={16} height={passed && !ok ? 56 : 84} rx={5} fill={col} opacity={passed ? (ok ? 0.55 : 0.95) : 1} />);
    if (passed && !ok && tt - tn < 0.9) items.push(<text key={`x${n}`} x={px} y={100} fontSize={44} fontWeight={700} textAnchor="middle" fill={RED} fontFamily="DtMono">✗</text>);
  }
  const chk = Math.floor((tt - (at + 0.1)) / P);
  const since = tt - (at + 0.1 + chk * P);
  const flash = tt > at + 0.1 ? Math.exp(-since / 0.12) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 130, opacity: o }}>
      <svg width={w} height={130} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={0} y1={72} x2={w} y2={72} stroke={C.grey} strokeWidth={3} strokeDasharray="10 10" opacity={0.5} />
        {items}
        <rect x={pinX - 4} y={-8} width={8} height={96} rx={4} fill={C.copper} opacity={0.35 + 0.65 * flash} />
        <circle cx={pinX} cy={-14} r={10 + 10 * flash} fill={C.copper} opacity={0.35 + 0.65 * flash} />
      </svg>
      <div style={{ position: "absolute", left: pinX - 60, top: 108, whiteSpace: "nowrap" }}><T size={26} font="mono" color={C.copper} style={{ fontWeight: 700 }}>PIN CHECK</T></div>
      <div style={{ position: "absolute", left: pinX + 200, top: 108, whiteSpace: "nowrap" }}><T size={26} font="mono" color={C.grey} style={{ fontWeight: 700 }}>← TICKS</T></div>
      <div style={{ position: "absolute", right: 0, top: 170, textAlign: "right", whiteSpace: "nowrap" }}>
        <T size={44} font="mono" color={C.ink} style={{ fontWeight: 700 }}>REAL <span style={{ color: C.mint }}>{real}</span>   COUNTED <span style={{ color: seen < real ? RED : C.mint }}>{seen}</span></T>
      </div>
    </div>
  );
};

/** counter box (LEFT / RIGHT encoder ticks) */
const CountBox: React.FC<{ t: number; at: number; x: number; y: number; label: string; v: number; bad?: boolean; flash?: number }> = ({ t, at, x, y, label, v, bad, flash = 0 }) => (
  <Pop t={t} at={at} x={x} y={y} w={380} dy={10}>
    <div style={{ position: "relative", width: 380, height: 220 }}>
      <Sketch w={380} h={220} color={bad ? RED : C.mint} fill="rgba(7,38,28,0.88)" />
      <div style={{ position: "absolute", left: 0, right: 0, top: 22, textAlign: "center" }}><T size={30} font="mono" color={C.grey} style={{ fontWeight: 700, letterSpacing: 2 }}>{label}</T></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center" }}><T size={110} font="mono" color={bad ? RED : C.mint} style={{ fontWeight: 700, transform: `scale(${1 + 0.12 * flash})` }}>{v}</T></div>
    </div>
  </Pop>
);

/** top-down robot icon */
const RobotTop: React.FC<{ x: number; y: number; ang: number; s?: number }> = ({ x, y, ang, s = 1 }) => (
  <svg width={160} height={200} style={{ position: "absolute", left: x - 80, top: y - 100, overflow: "visible", transform: `rotate(${ang}deg) scale(${s})`, ...WOBS }}>
    <rect x={14} y={30} width={22} height={90} rx={8} fill="#14201B" stroke={C.ink} strokeWidth={6} />
    <rect x={124} y={30} width={22} height={90} rx={8} fill="#14201B" stroke={C.ink} strokeWidth={6} />
    <rect x={32} y={14} width={96} height={150} rx={26} fill="#1F7A4D" stroke={C.ink} strokeWidth={7} />
    <rect x={64} y={58} width={32} height={34} rx={5} fill="#14201B" />
    <circle cx={80} cy={142} r={10} fill={C.ink} />
    <path d="M80 -4 L66 16 H94 Z" fill={C.copper} />
  </svg>
);

/* ---------- V01: the question ---------- */
Q(k("r01", "microcontroller"), "pop_in", 0.14, 0.8);
Q(k("r01", "encoder"), "pop_in", 0.14, 0.8);
const V01: React.FC<{ t: number }> = ({ t }) => {
  const tEnc = k("r01", "encoder"), tPulse = k("r01", "pulse"), tHap = k("r01", "happens");
  const ang = t * 120;
  const beat = pulseAt(t, [tPulse, tPulse + 0.45, tPulse + 0.9, tPulse + 1.35], 0.3);
  return (
    <Sc t={t} from={S("r01")} to={S("r02")}>
      <Img2 t={t} at={0.05} name="b_ai_chip.png" x={330} y={250} w={420} glow={C.mint} />
      <Chip t={t} at={k("r01", "microcontroller")} x={W / 2} y={235} text="MICROCONTROLLER" color={C.mint} size={30} center />
      <Head t={t} at={tHap} y={700} text={<>WHAT <span style={{ color: C.copper }}>HAPPENED?</span></>} size={110} />
      <Pop t={t} at={tHap + 0.2} x={W / 2 - 40} y={560} w={80} dy={0}><div style={{ textAlign: "center" }}><T size={120} color={RED}>?</T></div></Pop>
      <Img2 t={t} at={k("r01", "motor") - 0.2} name="part_encmotor.png" x={190} y={900} w={700} pulse={0.03 * beat} />
      <Chip t={t} at={tEnc} x={W / 2} y={1500} text="MOTOR ENCODER" color={C.copper} size={40} center />
      {t > tPulse - 0.1 && <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {[0, 1, 2, 3].map((i) => { const a = pulseAt(t, [tPulse + i * 0.45], 0.4); return <rect key={i} x={760 + i * 60} y={880 - 50 * a} width={16} height={50 + 50 * a} rx={5} fill={C.mint} opacity={0.3 + 0.7 * a} />; })}
      </svg>}
      {void ang}
    </Sc>
  );
};

/* ---------- V02: polling ---------- */
Q(k("r02", "polling"), "pop_in", 0.14, 0.8);
Q(k("r02", "slow"), "pop_in", 0.12, 0.8);
const V02: React.FC<{ t: number }> = ({ t }) => {
  const tPol = k("r02", "polling"), tPin = k("r02", "pin"), tAgain = k("r02", "again"), tLoop = k("r02", "loop"), tSlow = k("r02", "slow"), tTemp = k("r02", "temperature");
  const chk = pulseAt(t, Array.from({ length: 14 }, (_, i) => tPin + i * 0.55), 0.35);
  const n = Math.max(0, Math.floor((t - tPin) / 0.55) + 1);
  const spin = (t - tLoop) * 200;
  return (
    <Sc t={t} from={S("r02")} to={S("r03")}>
      <Head t={t} at={tPol} y={225} text={<span style={{ color: C.copper }}>POLLING</span>} size={130} />
      <Img2 t={t} at={tPol} name="b_ai_chip.png" x={330} y={420} w={420} glow={C.copper} pulse={0.025 * chk} />
      {/* repeated "changed?" checks */}
      {Array.from({ length: Math.min(n, 4) }, (_, i) => {
        const idx = Math.max(0, n - 4) + i; const a = i + (n > 4 ? 0 : 0);
        return <Pop key={idx} t={t} at={tPin + idx * 0.55} x={620} y={820 + (idx % 4) * 62} dy={4} out={tPin + idx * 0.55 + 1.6}><T size={40} font="mono" color={C.copper} style={{ fontWeight: 700, whiteSpace: "nowrap" }}>CHANGED?</T></Pop>;
      })}
      <Pop t={t} at={tLoop} x={140} y={800} dy={6}><svg width={220} height={220} style={{ overflow: "visible" }}><g transform={`rotate(${spin} 110 110)`} fill="none" stroke={C.mint} strokeWidth={14} strokeLinecap="round"><path d="M110 20 A90 90 0 1 1 30 70" /><path d="M10 70 L34 74 L44 52" /></g></svg></Pop>
      <Chip t={t} at={tLoop} x={250} y={1050} text="LOOP" color={C.mint} size={44} center />
      {/* slow event */}
      <Head t={t} at={tSlow} y={1280} text={<>FINE FOR <span style={{ color: C.mint }}>SLOW</span> THINGS</>} size={84} />
      <Pop t={t} at={tTemp} x={W / 2 - 280} y={1420} w={560} dy={8}>
        <div style={{ textAlign: "center", border: `4px solid ${C.mint}`, borderRadius: 16, background: C.bg, padding: "10px 0", ...WOBS }}><T size={50} font="mono" color={C.mint} style={{ fontWeight: 700 }}>TEMPERATURE</T></div>
      </Pop>
      {void tAgain}
    </Sc>
  );
};

/* ---------- V03: fast encoder ticks get missed ---------- */
Q(k("r03", "fast"), "tick", 0.12, 0.6);
Q(k("r03", "misses"), "tick", 0.16, 0.6);
const V03: React.FC<{ t: number }> = ({ t }) => {
  const tFast = k("r03", "fast"), tTick = k("r03", "ticks"), tWh = k("r03", "wheel"), tBusy = k("r03", "busy"), tMiss = k("r03", "misses");
  const end = S("r04") + 0.2;
  return (
    <Sc t={t} from={S("r03")} to={S("r04")}>
      <Head t={t} at={k("r03", "motor")} y={225} text={<>MOTOR <span style={{ color: C.copper }}>ENCODER</span></>} size={100} />
      <Img2 t={t} at={k("r03", "motor")} name="part_encmotor.png" x={90} y={420} w={500} />
      <EncDisc x={800} y={600} r={130} ang={(t - tFast) * 360} o={eo(prog(t, tFast - 0.2, tFast + 0.3))} />
      <Chip t={t} at={tTick} x={800} y={780} text="1 TICK PER SMALL TURN" color={C.mint} size={26} center />
      <Pop t={t} at={tFast} x={0} y={980} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={80} color={C.mint}>FAST TICKS</T></div></Pop>
      <TickTrain t={t} at={tFast + 0.2} end={end} x={100} y={1130} w={880} rate={6} P={0.45} />
      <Pop t={t} at={tBusy} x={0} y={1450} w={W} dy={6} out={tMiss - 0.1}><div style={{ textAlign: "center" }}><T size={80} color={C.copper}>MICROCONTROLLER BUSY</T></div></Pop>
      <Pop t={t} at={tMiss} x={0} y={1450} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={92} color={RED}>MISSES SOME!</T></div></Pop>
      {void tWh}
    </Sc>
  );
};

/* ---------- ROBOT (r04 + first half of r05) ---------- */
Q(k("r04", "differential"), "pop_in", 0.14, 0.8);
Q(k("r04", "motor"), "pop_in", 0.12, 0.8);
Q(k("r04", "encoder"), "pop_in", 0.12, 0.8);
Q(k("r05", "misses"), "tick", 0.16, 0.6);
Q(k("r05", "thinks"), "pop_in", 0.14, 0.8);
const RATE = 7;   // encoder ticks per second shown on the counters
const Robot: React.FC<{ t: number }> = ({ t }) => {
  const tDiff = k("r04", "differential"), tMot = k("r04", "motor"), tEnc = k("r04", "encoder"), tStr = k("r04", "straight"), tBoth = k("r04", "both"), tSame = k("r04", "same");
  const tPol = k("r05", "polling"), tMis = k("r05", "misses"), tThink = k("r05", "thinks"), tLess = k("r05", "less"), tPos = k("r05", "position");
  const t0 = tEnc + 0.3;
  const right = Math.max(0, Math.floor((Math.min(t, tPos) - t0) * RATE));
  // left follows the same count until polling starts missing ticks, then slows down
  const left = Math.max(0, t < tMis ? Math.floor((t - t0) * RATE) : Math.floor((tMis - t0) * RATE + (Math.min(t, tPos) - tMis) * RATE * 0.55));
  const bad = t >= tMis;
  const rot = (t - t0) * 360 * 0.9;
  const fl = bad ? pulseAt(t, Array.from({ length: 6 }, (_, i) => tMis + 0.3 + i * 0.7), 0.3) : 0;
  const ringC = (x: number, y: number, r: number, at: number, c: string) => {
    const p = eo(prog(t, at, at + 0.4)); if (p <= 0) return null;
    return <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={7} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
  };
  return (
    <Sc t={t} from={S("r04")} to={tPos - 0.15}>
      <Head t={t} at={tDiff} y={225} text={<span style={{ color: C.mint }}>DIFFERENTIAL DRIVE</span>} size={88} />
      <Img2 t={t} at={tDiff - 0.1} name="part_robot2.png" x={170} y={300} w={740} glow={C.mint} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
        {ringC(398, 580, 46, tMot, C.mint)}{ringC(682, 580, 46, tMot, C.mint)}
        {ringC(322, 578, 34, tEnc, C.copper)}{ringC(758, 578, 34, tEnc, C.copper)}
      </svg>
      <Chip t={t} at={tMot} x={398} y={375} text="MOTOR" color={C.mint} size={28} center />
      <Chip t={t} at={tMot} x={682} y={375} text="MOTOR" color={C.mint} size={28} center />
      <Arrow t={t} at={tEnc} x1={290} y1={925} x2={318} y2={625} color={C.copper} sw={5} />
      <Arrow t={t} at={tEnc} x1={790} y1={925} x2={762} y2={625} color={C.copper} sw={5} />
      <Chip t={t} at={tEnc} x={250} y={930} text="ENCODER" color={C.copper} size={28} center />
      <Chip t={t} at={tEnc} x={830} y={930} text="ENCODER" color={C.copper} size={28} center />
      <CountBox t={t} at={tEnc + 0.1} x={110} y={1040} label="LEFT TICKS" v={left} bad={bad && t > tMis + 0.4} flash={fl} />
      <CountBox t={t} at={tEnc + 0.1} x={590} y={1040} label="RIGHT TICKS" v={right} />
      <Pop t={t} at={tSame} x={500} y={1090} w={80} dy={0} out={tMis - 0.05}><div style={{ textAlign: "center" }}><T size={110} color={C.mint}>=</T></div></Pop>
      <Pop t={t} at={tMis + 0.6} x={500} y={1090} w={80} dy={0}><div style={{ textAlign: "center" }}><T size={110} color={RED}>≠</T></div></Pop>
      <Pop t={t} at={tStr} x={0} y={1370} w={W} dy={8} out={tSame - 0.15}><div style={{ textAlign: "center" }}><T size={92} color={C.ink}>DRIVE STRAIGHT</T></div></Pop>
      <Pop t={t} at={tSame} x={0} y={1370} w={W} dy={8} out={tPol - 0.15}><div style={{ textAlign: "center" }}><T size={92} color={C.mint}>SAME TURNS</T></div></Pop>
      <Pop t={t} at={tMis} x={0} y={1370} w={W} dy={8} out={tThink - 0.1}><div style={{ textAlign: "center" }}><T size={92} color={RED}>LEFT TICKS MISSED</T></div></Pop>
      <Pop t={t} at={tThink} x={0} y={1370} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={80} color={RED}>THINKS: LEFT TURNED LESS</T></div></Pop>
      {void rot}{void tBoth}{void tLess}
    </Sc>
  );
};

/* ---------- MAP: the path drifts ---------- */
Q(k("r05", "drifts"), "tick", 0.16, 0.6);
Q(k("r05", "veer"), "tick", 0.16, 0.6);
const MapScene: React.FC<{ t: number }> = ({ t }) => {
  const tPos = k("r05", "position"), tEst = k("r05", "estimate"), tDr = k("r05", "drifts"), tVeer = k("r05", "veer"), tCourse = k("r05", "course");
  const u = eio(prog(t, tEst, tCourse + 0.5));
  const P = (q: number) => ({ x: 540 + 300 * q * q, y: 1480 - 930 * q });
  const pts: string[] = [];
  for (let q = 0; q <= u + 1e-6; q += 0.02) { const p = P(q); pts.push(`${p.x},${p.y}`); }
  const head = P(u), ang = Math.atan2(600 * u, 930) * 180 / Math.PI;
  const dash = eo(prog(t, tPos, tPos + 0.6));
  return (
    <Sc t={t} from={tPos - 0.15} to={S("r06")}>
      <Head t={t} at={tPos} y={225} text="POSITION ESTIMATE" size={84} />
      <Pop t={t} at={tDr} x={0} y={335} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={110} color={RED}>DRIFTS</T></div></Pop>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
        <path d="M540 1480 V550" stroke={C.mint} strokeWidth={8} strokeDasharray="26 18" strokeLinecap="round" fill="none" pathLength={1} opacity={0.85} strokeDashoffset={0} style={{ clipPath: `inset(${(1 - dash) * 100}% 0 0 0)` }} />
        {pts.length > 1 && <polyline points={pts.join(" ")} fill="none" stroke={RED} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      <Chip t={t} at={tPos + 0.2} x={110} y={1000} text="WHAT IT THINKS" color={C.mint} size={28} />
      <Chip t={t} at={tDr + 0.2} x={700} y={930} text="WHERE IT GOES" color={RED} size={28} />
      <RobotTop x={head.x} y={head.y} ang={ang} s={0.9} />
      <Pop t={t} at={tCourse} x={0} y={1560} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={100} color={RED}>OFF COURSE</T></div></Pop>
      {void tVeer}
    </Sc>
  );
};

/* ---------- V06: the interrupt fix ---------- */
Q(k("r06", "interrupt"), "shimmer", 0.12, 1.4);
Q(k("r06", "signals"), "whoosh_soft", 0.1, 1.0);
Q(k("r06", "counts"), "tick", 0.16, 0.6);
Q(k("r06", "missed"), "shimmer", 0.12, 1.2);
const V06: React.FC<{ t: number }> = ({ t }) => {
  const tFix = k("r06", "fix"), tInt = k("r06", "interrupt"), tPin = k("r06", "pin"), tSig = k("r06", "signals"), tPause = k("r06", "pauses"), tCode = k("r06", "code");
  const tCount = k("r06", "counts"), tCarry = k("r06", "carries"), tMiss = k("r06", "missed");
  const sig = eo(prog(t, tPin, tSig + 0.5));
  const BX = 90, BW = 900, BY = 880;
  const run1 = prog(t, tPause - 3.0, tPause);       // main code runs, then is paused
  const hand = prog(t, tCount, tCount + 0.55);
  const run2 = prog(t, tCarry, tCarry + 1.3);
  const seg1 = 380, seg2 = 120, seg3 = BW - seg1 - seg2;
  return (
    <Sc t={t} from={S("r06")} to={S("r07")}>
      <Head t={t} at={tFix} y={225} text={<>THE FIX: <span style={{ color: C.mint }}>INTERRUPT</span></>} size={96} />
      {/* encoder -> pin -> chip */}
      <Img2 t={t} at={tPin - 0.3} name="part_encmotor.png" x={60} y={380} w={440} />
      <Img2 t={t} at={tPin - 0.3} name="b_ai_chip.png" x={620} y={360} w={380} glow={C.mint} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
        <path d="M470 520 H640" stroke={C.copper} strokeWidth={9} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - sig} />
        {sig > 0.1 && sig < 1 && <circle cx={470 + 170 * sig} cy={520} r={20} fill={C.copper} />}
      </svg>
      <Chip t={t} at={tSig} x={560} y={430} text="TICK!" color={C.copper} size={36} center />
      <Chip t={t} at={tPin} x={810} y={340} text="PIN" color={C.mint} size={28} center />
      {/* timeline: main code -> paused -> count -> carry on */}
      {t >= tPause - 3.1 && (
        <div style={{ position: "absolute", left: BX, top: BY, width: BW, height: 90, opacity: eo(prog(t, tPause - 3.1, tPause - 2.7)) }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: BW, height: 90, border: `5px solid ${C.grey}`, borderRadius: 20, boxSizing: "border-box", opacity: 0.4, ...WOBS }} />
          <div style={{ position: "absolute", left: 5, top: 5, width: seg1 * run1 - 5 > 0 ? seg1 * run1 - 5 : 0, height: 80, borderRadius: 16, background: C.mint }} />
          <div style={{ position: "absolute", left: seg1, top: 5, width: seg2 * hand, height: 80, borderRadius: 16, background: C.copper }} />
          <div style={{ position: "absolute", left: seg1 + seg2, top: 5, width: seg3 * run2 - 5 > 0 ? seg3 * run2 - 5 : 0, height: 80, borderRadius: 16, background: C.mint }} />
        </div>
      )}
      <Pop t={t} at={tPause - 3.0} x={BX} y={BY - 70} dy={4}><T size={34} font="mono" color={C.mint} style={{ fontWeight: 700 }}>MAIN CODE</T></Pop>
      <Chip t={t} at={tPause} x={BX + seg1} y={BY + 120} text="⏸ PAUSED" color={C.grey} size={30} center out={tCarry - 0.1} />
      <Chip t={t} at={tCount} x={BX + seg1 + seg2 / 2} y={BY - 100} text="COUNT +1" color={C.copper} size={30} center />
      <Chip t={t} at={tCarry} x={BX + seg1 + seg2 + 190} y={BY + 120} text="▶ CARRIES ON" color={C.mint} size={30} center />
      <Pop t={t} at={tMiss} x={0} y={1180} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={110} color={C.mint}>✓ NO TICK MISSED</T></div></Pop>
      {void tInt}{void tCode}
    </Sc>
  );
};

/* ---------- V07: wrap up ---------- */
Q(k("r07", "keep"), "pop_in", 0.14, 0.8);
Q(k("r07", "polling"), "pop_in", 0.14, 0.8);
Q(k("r07", "interrupts"), "pop_in", 0.14, 0.8);
const V07: React.FC<{ t: number }> = ({ t }) => {
  const tKeep = k("r07", "keep"), tShort = k("r07", "short"), tPol = k("r07", "polling"), tSlow = k("r07", "slow"), tInt = k("r07", "interrupts"), tFast = k("r07", "fast");
  return (
    <Sc t={t} from={S("r07")} to={VOICE_END + 2}>
      <Head t={t} at={tKeep} y={225} text={<>KEEP THE HANDLER <span style={{ color: C.copper }}>SHORT</span></>} size={80} />
      <Pop t={t} at={tKeep + 0.1} x={110} y={420} w={860} dy={8}>
        <div style={{ position: "relative", height: 90 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 160 * eo(prog(t, tShort - 0.3, tShort + 0.4)), height: 90, borderRadius: 18, background: C.copper }} />
          <div style={{ position: "absolute", left: 180, top: 22 }}><T size={42} font="mono" color={C.copper} style={{ fontWeight: 700, whiteSpace: "nowrap" }}>✓ COUNT +1</T></div>
        </div>
      </Pop>
      <Pop t={t} at={tShort} x={110} y={560} w={860} dy={8}>
        <div style={{ position: "relative", height: 90 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 860, height: 90, borderRadius: 18, background: "rgba(255,107,107,0.35)", border: `4px solid ${RED}`, boxSizing: "border-box" }} />
          <div style={{ position: "absolute", left: 30, top: 22 }}><T size={42} font="mono" color={RED} style={{ fontWeight: 700, whiteSpace: "nowrap" }}>✗ LONG TASK</T></div>
        </div>
      </Pop>
      {/* two cards */}
      <Pop t={t} at={tPol} x={90} y={900} w={420} h={560} dy={10}>
        <Sketch w={420} h={560} color={C.copper} fill="rgba(7,38,28,0.88)" />
        <div style={{ position: "absolute", left: 0, right: 0, top: 40, textAlign: "center" }}><T size={64} color={C.copper}>POLLING</T></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", opacity: eo(prog(t, tSlow - 0.1, tSlow + 0.3)) }}><T size={80} color={C.ink}>SLOW</T><T size={44} font="mono" color={C.grey} style={{ marginTop: 14 }}>TEMPERATURE</T></div>
      </Pop>
      <Pop t={t} at={tInt} x={570} y={900} w={420} h={560} dy={10}>
        <Sketch w={420} h={560} color={C.mint} fill="rgba(7,38,28,0.88)" />
        <div style={{ position: "absolute", left: 0, right: 0, top: 40, textAlign: "center" }}><T size={58} color={C.mint}>INTERRUPTS</T></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", opacity: eo(prog(t, tFast - 0.1, tFast + 0.3)) }}><T size={80} color={C.ink}>FAST</T><T size={44} font="mono" color={C.grey} style={{ marginTop: 14 }}>ENCODER</T></div>
      </Pop>
    </Sc>
  );
};

void lerp; void Led; void PowerBar; void Cap; void Wires; void Part; void dutyOf; void ClockFace; void UnoChip; void Motor; void Wave; void H; void LS; void FPS; void eio; void NX; void Arrow; void Photo; void RobotTop; void PIN; void clamp;
export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V01 t={t} /><V02 t={t} /><V03 t={t} /><Robot t={t} /><MapScene t={t} /><V06 t={t} /><V07 t={t} />
  </>
);
