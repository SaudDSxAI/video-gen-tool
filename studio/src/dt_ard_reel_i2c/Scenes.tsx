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

/* ================= Reel: I2C ================= */
const k = K;
const RED = "#FF6B6B";
const DEVS = [
  { img: "part_temp.png", label: "SENSOR", addr: "0x48", cx: 260 },
  { img: "part_oled.png", label: "DISPLAY", addr: "0x3C", cx: 540 },
  { img: "part_rtc.png", label: "CLOCK", addr: "0x68", cx: 820 },
];
const SCL_Y = 790, SDA_Y = 870, DEV_Y = 1000, DEV_W = 240;
const X_SCL = 480, X_SDA = 600;

const Mini: React.FC<{ t: number; at: number; x: number; y: number; out?: number }> = ({ t, at, x, y, out }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.4));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return (
    <svg width={96} height={78} style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${0.85 + 0.15 * p})`, overflow: "visible", ...WOBS }}>
      <rect x={4} y={4} width={88} height={52} rx={10} fill="#1F7A4D" stroke={C.ink} strokeWidth={5} />
      <rect x={34} y={18} width={28} height={24} rx={4} fill="#14201B" />
      {[22, 40, 58, 76].map((px) => <line key={px} x1={px} y1={58} x2={px} y2={74} stroke={C.grey} strokeWidth={6} strokeLinecap="round" />)}
    </svg>
  );
};

const Dev: React.FC<{ t: number; at: number; i: number; op?: number; glow?: number; pulse?: number }> = ({ t, at, i, op = 1, glow = 0, pulse = 0 }) => {
  const d = DEVS[i];
  return (
    <>
      {glow > 0 && <div style={{ position: "absolute", left: d.cx - 230, top: DEV_Y + DEV_W / 2 - 230, width: 460, height: 460, borderRadius: "50%", background: `radial-gradient(circle, rgba(124,255,178,${0.4 * glow}) 0%, rgba(124,255,178,0) 70%)` }} />}
      <Img2 t={t} at={at} name={d.img} x={d.cx - DEV_W / 2} y={DEV_Y} w={DEV_W} op={op} pulse={pulse} />
    </>
  );
};

/* ---------- V01: the problem ---------- */
Q(k("r01", "microcontroller"), "pop_in", 0.14, 0.8);
Q(k("r01", "sensor"), "pop_in", 0.14, 0.8);
Q(k("r01", "display"), "pop_in", 0.14, 0.8);
Q(k("r01", "real"), "pop_in", 0.14, 0.8);
Q(k("r01", "separate"), "whoosh_soft", 0.12, 1.0);
const V01: React.FC<{ t: number }> = ({ t }) => {
  const tPins = k("r01", "pins"), tSep = k("r01", "separate"), tEvery = k("r01", "every");
  const px = [450, 540, 630];
  const cols = [C.copper, C.mint, C.orange];
  return (
    <Sc t={t} from={S("r01")} to={S("r02")}>
      <Img2 t={t} at={0.05} name="b_ai_chip.png" x={330} y={240} w={420} glow={C.mint} />
      <Chip t={t} at={k("r01", "microcontroller")} x={W / 2} y={225} text="MICROCONTROLLER" color={C.mint} size={30} center />
      <Head t={t} at={k("r01", "running")} y={1290} text={<>RUNNING OUT OF <span style={{ color: RED }}>PINS</span></>} size={92} out={tEvery - 0.45} />
      {DEVS.map((d, i) => <Img2 key={i} t={t} at={[k("r01", "sensor"), k("r01", "display"), k("r01", "real")][i]} name={d.img} x={d.cx - 140} y={880} w={280} />)}
      <Chip t={t} at={k("r01", "sensor")} x={DEVS[0].cx} y={1170} text="SENSOR" size={34} center />
      <Chip t={t} at={k("r01", "display")} x={DEVS[1].cx} y={1170} text="DISPLAY" size={34} center />
      <Chip t={t} at={k("r01", "clock")} x={DEVS[2].cx} y={1170} text="CLOCK (RTC)" size={34} center />
      <Wires t={t} at={tSep} dur={0.9} paths={DEVS.map((d, i) => ({ d: `M${d.cx} 905 V790 H${px[i]} V640`, c: cols[i] }))} />
      <Pop t={t} at={tEvery} x={0} y={1290} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={92} color={C.copper}>A PIN FOR EACH?</T></div></Pop>
      <Pop t={t} at={tEvery + 0.25} x={W / 2 - 40} y={700} dy={0}><div style={{ display: "none" }}>{tPins}</div></Pop>
    </Sc>
  );
};

/* ---------- V02: Not with I2C ---------- */
Q(k("r02", "i2c"), "shimmer", 0.12, 1.4);
const V02: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r02")} to={S("r03")}>
    <Head t={t} at={k("r02", "not")} y={640} text="NOT WITH" size={140} color={C.ink} />
    <Head t={t} at={k("r02", "i2c")} y={800} text={<>I²C</>} size={400} color={C.mint} />
  </Sc>
);

/* ---------- BUS (r03..r05) ---------- */
const BusLines: React.FC<{ t: number; at: number; tScl: number; tSda: number }> = ({ t, at, tScl, tSda }) => {
  const v = (a: number) => eo(prog(t, at + a, at + a + 0.45));
  const h = (a: number) => eo(prog(t, at + a, at + a + 0.6));
  const cScl = t >= tScl ? C.copper : C.grey, cSda = t >= tSda ? C.mint : C.grey;
  const dash = (p: number) => ({ pathLength: 1, strokeDasharray: "1", strokeDashoffset: 1 - p } as const);
  const dots = eo(prog(t, at + 1.0, at + 1.4));
  if (t < at) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
      <g fill="none" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${X_SCL} 610 V${SCL_Y}`} stroke={cScl} {...dash(v(0))} />
        <path d={`M${X_SDA} 610 V${SDA_Y}`} stroke={cSda} {...dash(v(0.1))} />
        <path d={`M90 ${SCL_Y} H990`} stroke={cScl} {...dash(h(0.3))} />
        <path d={`M90 ${SDA_Y} H990`} stroke={cSda} {...dash(h(0.4))} />
        {DEVS.map((d, i) => (
          <g key={i} opacity={dots}>
            <path d={`M${d.cx - 28} ${DEV_Y + 40} V${SCL_Y}`} stroke={cScl} strokeWidth={6} />
            <path d={`M${d.cx + 28} ${DEV_Y + 40} V${SDA_Y}`} stroke={cSda} strokeWidth={6} />
          </g>
        ))}
      </g>
      <g opacity={dots}>{DEVS.map((d, i) => <g key={i}><circle cx={d.cx - 28} cy={SCL_Y} r={11} fill={cScl} /><circle cx={d.cx + 28} cy={SDA_Y} r={11} fill={cSda} /></g>)}</g>
    </svg>
  );
};

/** clock ticks scrolling on SCL and data blocks scrolling on SDA */
const Signals: React.FC<{ t: number; tScl: number; tSda: number; stop: number }> = ({ t, tScl, tSda, stop }) => {
  const aS = prog(t, tScl, tScl + 0.4) * (1 - prog(t, stop, stop + 0.4));
  const aD = prog(t, tSda, tSda + 0.4) * (1 - prog(t, stop, stop + 0.4));
  const L = 760, x0 = 210;
  const wd = [30, 52, 26, 44, 36, 60];
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      {aS > 0 && Array.from({ length: 15 }, (_, i) => {
        const x = x0 + ((i * 60 + (t - tScl) * 170) % L);
        return <rect key={i} x={x} y={SCL_Y - 40} width={18} height={30} rx={4} fill={C.copper} opacity={0.9 * aS} />;
      })}
      {aD > 0 && Array.from({ length: 10 }, (_, i) => {
        const x = x0 + ((i * 90 + (t - tSda) * 130) % L);
        return <rect key={i} x={x} y={SDA_Y + 14} width={wd[i % 6]} height={26} rx={6} fill={C.mint} opacity={0.85 * aD} />;
      })}
    </svg>
  );
};

const Packet: React.FC<{ t: number; a: number; at: number }> = ({ t, a, at }) => {
  // a = time packet leaves the chip. down the SDA wire, then along the line to every device
  const p1 = eo(prog(t, a, a + 0.7)), p2 = eio(prog(t, a + 0.7, a + 1.5));
  const hide = 1 - prog(t, at, at + 0.3);
  if (t < a || hide <= 0) return null;
  const Pill: React.FC<{ x: number; y: number }> = ({ x, y }) => (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", background: C.bg, border: `4px solid ${C.copper}`, borderRadius: 12, padding: "2px 12px", opacity: hide, ...WOBS }}>
      <T size={30} font="mono" color={C.copper} style={{ fontWeight: 700 }}>0x3C</T>
    </div>
  );
  if (p2 <= 0) return <Pill x={X_SDA} y={610 + (SDA_Y - 610) * p1} />;
  return <>{DEVS.map((d, i) => <Pill key={i} x={lerp(X_SDA, d.cx + 28, p2)} y={SDA_Y - 4} />)}</>;
};

Q(k("r03", "devices"), "pop_in", 0.14, 0.8);
Q(k("r03", "two"), "whoosh_soft", 0.12, 1.0);
Q(k("r03", "scl"), "tick", 0.12, 0.6);
Q(k("r03", "sda"), "tick", 0.12, 0.6);
Q(k("r05", "address", 1), "pop_in", 0.12, 0.8);
Q(k("r05", "sends"), "whoosh_soft", 0.1, 1.2);
Q(k("r05", "matching"), "shimmer", 0.12, 1.2);
const Bus: React.FC<{ t: number }> = ({ t }) => {
  const tDev = k("r03", "devices"), tTwo = k("r03", "two"), tScl = k("r03", "scl"), tSda = k("r03", "sda");
  const tWhich = k("r04", "which"), tKnow = k("r04", "know");
  const tAddr = k("r05", "address", 1), tHouse = k("r05", "house"), tEvery = k("r05", "every");
  const tSend = k("r05", "sends"), tMatch = k("r05", "matching"), tResp = k("r05", "responds"), tIgn = k("r05", "ignore");
  const dim = 1 - 0.65 * eo(prog(t, tIgn - 0.15, tIgn + 0.4));
  const gl = eo(prog(t, tMatch, tMatch + 0.5)) * (1 - 0.35 * prog(t, tIgn, tIgn + 0.5));
  return (
    <Sc t={t} from={S("r03")} to={S("r06")}>
      <Img2 t={t} at={S("r03") + 0.1} name="b_ai_chip.png" x={330} y={240} w={420} glow={C.mint} />
      <Chip t={t} at={k("r03", "i2c")} x={W / 2} y={225} text="MICROCONTROLLER" color={C.mint} size={30} center />
      <BusLines t={t} at={tTwo} tScl={tScl} tSda={tSda} />
      <Signals t={t} tScl={tScl} tSda={tSda} stop={tWhich} />
      {DEVS.map((d, i) => {
        const at = tDev + i * 0.3;
        const o = i === 1 ? 1 : dim;
        return (
          <React.Fragment key={i}>
            <Dev t={t} at={at} i={i} op={o} glow={i === 1 ? gl : 0} />
            <Chip t={t} at={at + 0.1} x={d.cx} y={1255} text={d.label} size={32} center />
            <Pop t={t} at={tAddr + i * 0.2} x={d.cx - 80} y={1325} w={160} dy={8} out={undefined}>
              <div style={{ textAlign: "center", border: `4px solid ${C.copper}`, borderRadius: 12, background: C.bg, opacity: o, ...WOBS }}><T size={44} font="mono" color={C.copper} style={{ fontWeight: 700 }}>{d.addr}</T></div>
            </Pop>
            {/* "?" over each device while the question is asked */}
            <Pop t={t} at={tKnow + i * 0.15} x={d.cx - 30} y={DEV_Y - 40 + 0} w={60} dy={6} out={tEvery - 0.1}><div style={{ textAlign: "center" }}><T size={84} color={RED}>?</T></div></Pop>
          </React.Fragment>
        );
      })}
      <Chip t={t} at={tResp} x={DEVS[1].cx} y={1395} text="✓ RESPONDS" color={C.mint} size={30} center />
      <Chip t={t} at={tIgn} x={DEVS[0].cx} y={1395} text="IGNORE" color={GREY} size={30} center />
      <Chip t={t} at={tIgn + 0.15} x={DEVS[2].cx} y={1395} text="IGNORE" color={GREY} size={30} center />
      <Packet t={t} a={tSend - 0.15} at={tMatch - 0.1} />
      {/* captions (bottom) */}
      <Pop t={t} at={tTwo} x={0} y={1500} w={W} dy={8} out={tScl - 0.15}><div style={{ textAlign: "center" }}><T size={92} color={C.ink}>JUST 2 WIRES</T></div></Pop>
      <Chip t={t} at={tScl} x={110} y={722} text="SCL" color={C.copper} size={30} />
      <Chip t={t} at={tSda} x={110} y={918} text="SDA" color={C.mint} size={30} />
      <Pop t={t} at={k("r03", "clock")} x={0} y={1500} w={W} dy={8} out={tSda - 0.15}><div style={{ textAlign: "center" }}><T size={92} color={C.copper}>SCL = CLOCK</T></div></Pop>
      <Pop t={t} at={k("r03", "data")} x={0} y={1500} w={W} dy={8} out={S("r04") - 0.1}><div style={{ textAlign: "center" }}><T size={92} color={C.mint}>SDA = DATA</T></div></Pop>
      <Pop t={t} at={tWhich} x={0} y={1500} w={W} dy={8} out={tHouse - 0.2}><div style={{ textAlign: "center" }}><T size={92} color={RED}>WHICH DEVICE?</T></div></Pop>
      <Pop t={t} at={tHouse} x={0} y={1500} w={W} dy={8} out={tSend - 0.3}><div style={{ textAlign: "center", whiteSpace: "nowrap" }}><T size={80} color={C.copper}>ADDRESS = HOUSE NUMBER</T></div></Pop>
      <Pop t={t} at={tSend} x={0} y={1500} w={W} dy={8} out={tMatch - 0.2}><div style={{ textAlign: "center" }}><T size={84} color={C.ink}>ADDRESS FIRST</T></div></Pop>
      <Pop t={t} at={tMatch} x={0} y={1500} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={84} color={C.mint}>ONLY ONE REPLIES</T></div></Pop>
    </Sc>
  );
};

/* ---------- V06: 128 -> 112 ---------- */
Q(k("r06", "128"), "shimmer", 0.12, 1.4);
Q(k("r06", "reserved"), "tick", 0.14, 0.6);
Q(k("r06", "112"), "pop_in", 0.14, 0.8);
const BITS = "1011010";
const V06: React.FC<{ t: number }> = ({ t }) => {
  const t7 = k("r06", "7"), t128 = k("r06", "128"), tRes = k("r06", "reserved"), t112 = k("r06", "112"), tUse = k("r06", "usable");
  const fill = eo(prog(t, t128 - 0.1, t128 + 1.5));
  const shown = Math.floor(fill * 128);
  const res = eo(prog(t, tRes, tRes + 0.5));
  const sw = 1 - prog(t, t112 - 0.1, t112 + 0.2);
  return (
    <Sc t={t} from={S("r06")} to={S("r07")}>
      <Head t={t} at={t7} y={225} text={<><span style={{ color: C.mint }}>7-BIT</span> ADDRESS</>} size={96} />
      {BITS.split("").map((b, i) => (
        <Pop key={i} t={t} at={t7 + 0.15 + i * 0.09} x={125 + i * 120} y={370} w={96} dy={8}>
          <div style={{ border: `5px solid ${C.ink}`, borderRadius: 14, textAlign: "center", background: "rgba(240,239,237,0.06)", ...WOBS }}><T size={64} font="mono" color={b === "1" ? C.mint : C.grey} style={{ fontWeight: 700 }}>{b}</T></div>
        </Pop>
      ))}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: shown }, (_, i) => {
          const c = i % 16, r = Math.floor(i / 16);
          const reserved = i < 8 || i >= 120;
          const col = reserved && res > 0 ? RED : C.mint;
          const pop = reserved ? 1 + 0.35 * Math.sin(Math.PI * Math.min(1, res)) : 1;
          return <circle key={i} cx={105 + c * 58} cy={600 + r * 58} r={20 * pop} fill={col} opacity={reserved && res > 0 ? 1 : 0.85} />;
        })}
      </svg>
      {sw > 0 && <Pop t={t} at={t128} x={0} y={1100} w={W} dy={8} out={t112 - 0.1}><div style={{ textAlign: "center" }}><T size={220} color={C.copper}>128</T></div></Pop>}
      <Chip t={t} at={tRes} x={W / 2} y={1390} text="16 RESERVED" color={RED} size={40} center out={tUse - 0.2} />
      <Pop t={t} at={k("r06", "up")} x={0} y={1070} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={56} font="mono" color={C.grey} style={{ fontWeight: 700 }}>UP TO</T></div></Pop>
      <Pop t={t} at={t112} x={0} y={1135} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={220} color={C.mint}>112</T></div></Pop>
      <Chip t={t} at={tUse} x={W / 2} y={1450} text="USABLE ADDRESSES" color={C.mint} size={40} center />
    </Sc>
  );
};

/* ---------- V07: ideal vs practice ---------- */
Q(k("r07", "112"), "pop_in", 0.14, 0.8);
Q(k("r07", "conflict"), "tick", 0.16, 0.6);
Q(k("r07", "400"), "shimmer", 0.12, 1.4);
const V07: React.FC<{ t: number }> = ({ t }) => {
  const t112 = k("r07", "112"), tPr = k("r07", "practice"), tTwo = k("r07", "two"), tSame = k("r07", "same"), tCon = k("r07", "conflict");
  const tEv = k("r07", "every"), tSpec = k("r07", "specification"), tCap = k("r07", "capacitance"), t400 = k("r07", "400");
  const tStd = k("r07", "standard"), tFast = k("r07", "fast");
  const loadEnd = tEv + 2.9;
  const fill = lerp(0, 0.78, eo(prog(t, tEv + 0.4, loadEnd))) + 0.22 * eo(prog(t, t400, t400 + 0.7));
  const full = eo(prog(t, t400, t400 + 0.7));
  const barCol = full > 0.5 ? RED : C.mint;
  const BX = 100, BW = 880, BY = 910;
  return (
    <Sc t={t} from={S("r07")} to={S("r08")}>
      <Head t={t} at={t112} y={225} text={<>IDEAL: <span style={{ color: C.mint }}>112</span></>} size={100} />
      <Head t={t} at={tPr} y={360} text={<>IN PRACTICE: <span style={{ color: C.copper }}>FEWER</span></>} size={88} />
      {/* same address */}
      <Img2 t={t} at={tTwo} name="part_temp.png" x={170} y={690} w={300} out={tEv - 0.2} />
      <Img2 t={t} at={tTwo + 0.25} name="part_temp.png" x={610} y={690} w={300} out={tEv - 0.2} />
      <Pop t={t} at={tSame} x={260} y={1010} w={120} dy={6} out={tEv - 0.2}><div style={{ textAlign: "center", border: `4px solid ${C.copper}`, borderRadius: 12, background: C.bg, ...WOBS }}><T size={44} font="mono" color={C.copper} style={{ fontWeight: 700 }}>0x48</T></div></Pop>
      <Pop t={t} at={tSame + 0.2} x={700} y={1010} w={120} dy={6} out={tEv - 0.2}><div style={{ textAlign: "center", border: `4px solid ${C.copper}`, borderRadius: 12, background: C.bg, ...WOBS }}><T size={44} font="mono" color={C.copper} style={{ fontWeight: 700 }}>0x48</T></div></Pop>
      <Pop t={t} at={tCon} x={0} y={1140} w={W} dy={8} out={tEv - 0.2}><div style={{ textAlign: "center" }}><T size={110} color={RED}>✗ CONFLICT</T></div></Pop>
      {/* bus load */}
      {Array.from({ length: 8 }, (_, i) => <Mini key={i} t={t} at={tEv + 0.1 + i * 0.32} x={100 + i * 106} y={730} />)}
      <Pop t={t} at={tEv} x={0} y={820} w={W} dy={6} out={tCap - 0.1}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.grey} style={{ fontWeight: 700, letterSpacing: 3 }}>BUS LOAD</T></div></Pop>
      <Pop t={t} at={tCap} x={0} y={820} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.copper} style={{ fontWeight: 700, letterSpacing: 3 }}>BUS CAPACITANCE</T></div></Pop>
      {t >= tEv - 0.02 && (
        <div style={{ position: "absolute", left: BX, top: BY, width: BW, height: 80, opacity: eo(prog(t, tEv, tEv + 0.4)) }}>
          <div style={{ position: "absolute", inset: 0, border: `5px solid ${C.ink}`, borderRadius: 20, boxSizing: "border-box", overflow: "hidden", ...WOBS }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: full > 0.5 ? `linear-gradient(90deg, ${C.copper}, ${RED})` : `linear-gradient(90deg, ${C.mint}, ${C.copper})` }} />
          </div>
          {full > 0 && <div style={{ position: "absolute", right: -6, top: -28, width: 8, height: 136, background: barCol, opacity: full }} />}
        </div>
      )}
      <Chip t={t} at={tSpec} x={W / 2} y={1070} text="I²C SPEC SAYS" color={C.copper} size={36} center />
      <Pop t={t} at={t400} x={0} y={1140} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={210} color={C.copper}>400 pF</T></div></Pop>
      <Pop t={t} at={t400 + 0.2} x={0} y={1380} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={56} color={RED}>MAX</T></div></Pop>
      <Chip t={t} at={tStd} x={290} y={1500} text="STANDARD MODE" color={C.ink} size={34} center />
      <Chip t={t} at={tFast} x={760} y={1500} text="FAST MODE" color={C.ink} size={34} center />
    </Sc>
  );
};

/* ---------- V08: typical setup ---------- */
Q(k("r08", "10"), "pop_in", 0.14, 0.8);
Q(k("r08", "20"), "pop_in", 0.14, 0.8);
const V08: React.FC<{ t: number }> = ({ t }) => {
  const tTyp = k("r08", "typical"), t10 = k("r08", "10"), t20 = k("r08", "20"), tDev = k("r08", "devices"), tDep = k("r08", "depending");
  const tHw = k("r08", "hardware"), tWi = k("r08", "wiring"), tSp = k("r08", "speed");
  return (
    <Sc t={t} from={S("r08")} to={VOICE_END + 2}>
      <Head t={t} at={tTyp} y={225} text="TYPICAL SETUP" size={96} />
      <Img2 t={t} at={tTyp + 0.1} name="b_ai_chip.png" x={330} y={400} w={420} out={t10 - 0.1} glow={C.mint} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: eo(prog(t, tTyp + 0.5, tTyp + 0.9)) * (1 - prog(t, t10 - 0.1, t10 + 0.2)), ...WOBS }}>
        <g fill="none" strokeWidth={9} strokeLinecap="round">
          <path d="M480 730 V850 M150 850 H930" stroke={C.copper} /><path d="M600 730 V910 M150 910 H930" stroke={C.mint} />
          {[230, 540, 850].map((cx) => <g key={cx}><path d={`M${cx - 20} 1000 V850`} stroke={C.copper} strokeWidth={6} /><path d={`M${cx + 20} 1000 V910`} stroke={C.mint} strokeWidth={6} /></g>)}
        </g>
      </svg>
      {[182, 492, 802].map((x, i) => <Mini key={i} t={t} at={tTyp + 0.6 + i * 0.15} x={x} y={1000} out={t10 - 0.1} />)}
      <Pop t={t} at={t10} x={0} y={340} w={W} dy={10}><div style={{ textAlign: "center", whiteSpace: "nowrap" }}><T size={300} color={C.mint}>10<span style={{ color: C.ink }}>–</span><span style={{ opacity: clamp(prog(t, t20 - 0.05, t20 + 0.2)), color: C.copper }}>20</span></T></div></Pop>
      <Pop t={t} at={tDev} x={0} y={680} w={W} dy={8}><div style={{ textAlign: "center" }}><T size={110} color={C.ink}>DEVICES</T></div></Pop>
      {Array.from({ length: 10 }, (_, i) => <Mini key={`a${i}`} t={t} at={t10 + 0.05 + i * 0.05} x={70 + i * 94} y={860} />)}
      {Array.from({ length: 10 }, (_, i) => <Mini key={`b${i}`} t={t} at={t20 + 0.05 + i * 0.05} x={70 + i * 94} y={960} />)}
      <Pop t={t} at={tDep} x={0} y={1130} w={W} dy={6}><div style={{ textAlign: "center" }}><T size={44} font="mono" color={C.grey} style={{ fontWeight: 700, letterSpacing: 4 }}>DEPENDS ON</T></div></Pop>
      <Chip t={t} at={tHw} x={290} y={1230} text="HARDWARE" color={C.copper} size={40} center />
      <Chip t={t} at={tWi} x={565} y={1230} text="WIRING" color={C.copper} size={40} center />
      <Chip t={t} at={tSp} x={820} y={1230} text="SPEED" color={C.copper} size={40} center />
    </Sc>
  );
};

void lerp; void Led; void PowerBar; void Cap; void Wires; void Part; void dutyOf; void ClockFace; void UnoChip; void Motor; void pulseAt; void Wave; void H; void LS; void FPS; void eio; void NX; void Arrow; void Photo; void Sketch;
export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V01 t={t} /><V02 t={t} /><Bus t={t} /><V06 t={t} /><V07 t={t} /><V08 t={t} />
  </>
);
