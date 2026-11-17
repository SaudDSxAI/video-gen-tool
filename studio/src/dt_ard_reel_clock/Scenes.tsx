import React from "react";
import { Img } from "remotion";
import { C, FPS, H, K, LS, NX, Q, W, clamp, eb, eo, lerp, prog } from "./common";
import { Photo, Pop, Sc, T, img } from "./Parts";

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

/* ================= r01: clock speed = 16 MHz ================= */
const k = K;
Q(0.5, "pop_in", 0.12, 0.5);
Q(k("r01", "fast"), "pop_in", 0.1, 0.5);
Q(k("r01", "chip"), "whoosh_soft", 0.09, 0.8);
Q(k("r01", "uno"), "pop_in", 0.1, 0.5);
Q(k("r01", "16"), "shimmer", 0.08, 1.4);
const V01: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={0} to={NX("r01")}>
    <Head t={t} at={Math.max(0.45, k("r01", "clock"))} y={215} text="CLOCK SPEED" size={118} color={C.copper} />
    <Head t={t} at={k("r01", "fast")} y={345} text="= HOW FAST THE CHIP WORKS" size={64} />
    <Img2 t={t} at={k("r01", "chip")} name="b_ai_chip.png" x={260} y={640} w={560} out={k("r01", "uno") - 0.05} glow={C.mint} />
    <UnoChip t={t} at={k("r01", "uno")} x={90} y={620} w={900} box={k("r01", "runs")} />
    <Pop t={t} at={k("r01", "16")} x={0} y={1420} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={200} color={C.copper}>16 MHz</T></div></Pop>
  </Sc>
);

/* ================= r02: a clock that beats ================= */
const TK = [k("r02", "tick", 1), k("r02", "tick", 2), k("r02", "tick", 3)];
Q(k("r02", "clock"), "pop_in", 0.1, 0.5);
Q(k("r02", "shows"), "whoosh_soft", 0.09, 0.8);
Q(k("r02", "steady"), "pop_in", 0.1, 0.5);
TK.forEach((a) => Q(a + 0.1, "tick", 0.22, 0.3));
const V02: React.FC<{ t: number }> = ({ t }) => {
  const pl = pulseAt(t, TK);
  const tilt = t > k("r02", "steady") ? 7 * Math.cos((Math.PI * (t - TK[0])) / 0.65) : 0;
  return (
    <Sc t={t} from={S("r02")} to={NX("r02")}>
      <Head t={t} at={k("r02", "clock")} y={215} text={<>A <span style={{ color: C.copper }}>CLOCK</span> INSIDE THE CHIP</>} size={84} />
      <ClockFace t={t} at={k("r02", "clock")} x={260} y={520} w={560} out={k("r02", "it") - 0.1} cross={k("r02", "shows")} />
      <Chip t={t} at={k("r02", "shows")} x={W / 2} y={1180} text="NOT FOR TELLING THE TIME" color="#FF6B6B" size={34} out={k("r02", "it") - 0.1} center />
      <Img2 t={t} at={k("r02", "steady") - 0.1} name="b_metronome.png" x={200} y={420} w={680} rot={tilt} pulse={0.03 * pl} />
      <Head t={t} at={k("r02", "steady")} y={1130} text="A STEADY BEAT" size={110} color={C.mint} />
      {TK.map((a, i) => {
        const on = t >= a ? 1 : 0;
        const pp = pulseAt(t, [a], 0.4);
        return (
          <Pop key={i} t={t} at={a} x={150 + i * 295} y={1360} dy={8}>
            <div style={{ width: 240, height: 120, borderRadius: 60, border: `6px solid ${C.mint}`, background: `rgba(124,255,178,${0.1 + 0.5 * pp * on})`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
              <T size={74} color={C.mint}>TICK</T>
            </div>
          </Pop>
        );
      })}
    </Sc>
  );
};

/* ================= r03: 16 million ticks, one tiny step ================= */
Q(k("r03", "mega"), "pop_in", 0.11, 0.5);
Q(k("r03", "16", 1), "pop_in", 0.1, 0.5);
Q(k("r03", "16", 2), "shimmer", 0.07, 1.2);
Q(k("r03", "second"), "pop_in", 0.11, 0.5);
Q(k("r03", "tick", 2), "tick", 0.2, 0.3);
Q(k("r03", "tiny"), "pop_in", 0.11, 0.5);
const cnt = (t: number) => Math.round(16_000_000 * eo(prog(t, k("r03", "16", 2), k("r03", "ticks") + 0.2)));
const V03a: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r03")} to={k("r03", "on") - 0.15}>
    <Head t={t} at={k("r03", "mega")} y={320} text={<>MEGA = <span style={{ color: C.copper }}>MILLION</span></>} size={116} />
    <Pop t={t} at={k("r03", "16", 1)} x={0} y={600} w={W}><div style={{ textAlign: "center" }}><T size={170} color={C.copper}>16 MHz</T></div></Pop>
    <Chip t={t} at={k("r03", "means", 2)} x={W / 2} y={860} text="MEANS" color={C.dim} size={34} center />
    <Pop t={t} at={k("r03", "16", 2)} x={0} y={960} w={W}><div style={{ textAlign: "center" }}><T size={160} color={C.mint}>{cnt(t).toLocaleString("en-US")}</T></div></Pop>
    <Pop t={t} at={k("r03", "second")} x={0} y={1200} w={W}><div style={{ textAlign: "center" }}><T size={100} color={C.ink}>TICKS EVERY SECOND</T></div></Pop>
  </Sc>
);
const stepT = Array.from({ length: 14 }, (_, i) => k("r03", "tick", 2) + 0.5 + i * 0.28);
const V03b: React.FC<{ t: number }> = ({ t }) => {
  const pl = pulseAt(t, stepT, 0.25);
  return (
    <Sc t={t} from={k("r03", "on") - 0.2} to={NX("r03")}>
      <Head t={t} at={k("r03", "on") - 0.15} y={300} text={<>1 TICK <span style={{ opacity: clamp(prog(t, k("r03", "tiny"), k("r03", "tiny") + 0.3)) }}>= 1 TINY STEP</span></>} size={100} />
      <Img2 t={t} at={k("r03", "on")} name="b_ai_chip.png" x={190} y={620} w={700} pulse={0.05 * pl} glow={C.mint} />
      {[0, 1, 2].map((i) => {
        const a = k("r03", "tiny") + 0.15 + i * 0.3;
        return <Chip key={i} t={t} at={a} x={W / 2 - 200 + i * 200} y={1480} text={`STEP ${i + 1}`} color={C.mint} size={34} center />;
      })}
    </Sc>
  );
};

/* ================= r04 + r05: one brain, many jobs, one at a time ================= */
Q(k("r04", "one"), "pop_in", 0.11, 0.5);
Q(k("r04", "jobs"), "pop_in", 0.11, 0.5);
Q(k("r04", "button"), "pop_in", 0.12, 0.5);
Q(k("r04", "led"), "pop_in", 0.12, 0.5);
Q(k("r04", "motor"), "pop_in", 0.12, 0.5);
Q(k("r05", "one", 1), "pop_in", 0.11, 0.5);
Q(k("r05", "notice"), "whoosh_soft", 0.1, 0.8);
Q(k("r05", "same"), "shimmer", 0.09, 1.6);
const JX = [215, 540, 845];            // job centres
const JY = 1080;                        // job top
const CHIPC = { x: 540, y: 600 };
const tS = k("r05", "then"), tF = k("r05", "ticks"), tN = k("r05", "notice");
const rate = (x: number) => 0.6 + 16 * prog(x, tF, tN);
const phaseAt = (t: number) => {
  if (t < tS) return 0;
  let p = 1;
  for (let x = tS; x < t; x += 1 / FPS) p += rate(x) / FPS;
  return p;
};
const V04: React.FC<{ t: number }> = ({ t }) => {
  const tOne = k("r05", "one", 1);
  const tick = t >= tOne;
  const ph = phaseAt(t);
  const job = t < tS ? 0 : Math.floor(ph) % 3;
  const all = eo(prog(t, tN, tN + 0.5));
  const w = [0, 1, 2].map((j) => (tick ? Math.max(t < tS ? (j === 0 ? 1 : 0) : j === job ? 1 : 0, all) : 0));
  const hop = tick ? 1 : 0;
  const mph = spin(t, k("r04", "motor"), () => (w[2] > 0.5 ? 1 : 0.0));
  const ledB = 0.08 + 0.92 * w[1];
  const bt = k("r04", "button");
  const jobAt = [bt, k("r04", "led"), k("r04", "motor")];
  return (
    <Sc t={t} from={S("r04")} to={NX("r05")}>
      <Head t={t} at={k("r04", "one")} y={215} text={<>ONE <span style={{ color: C.copper }}>BRAIN</span></>} size={104} out={tOne - 0.1} />
      <Head t={t} at={tOne - 0.05} y={215} text={<>ONE JOB <span style={{ color: C.mint }}>AT A TIME</span></>} size={96} />
      <Img2 t={t} at={k("r04", "brain")} name="b_ai_chip.png" x={CHIPC.x - 240} y={CHIPC.y - 230} w={480} glow={C.mint} pulse={0.03 * hop * (0.5 + 0.5 * Math.sin(t * 40))} />
      <Pop t={t} at={k("r04", "jobs")} x={0} y={1570} w={W} dy={10} out={tOne + 0.2}><div style={{ textAlign: "center" }}><T size={70} color={C.copper}>MANY JOBS</T></div></Pop>
      {/* beams from the chip to each job */}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOBS }}>
        {JX.map((x, j) => {
          const a = eo(prog(t, jobAt[j] + 0.1, jobAt[j] + 0.5));
          if (a <= 0) return null;
          return <path key={j} d={`M${CHIPC.x} ${CHIPC.y + 230} C${CHIPC.x} ${CHIPC.y + 330}, ${x} ${JY - 120}, ${x} ${JY - 10}`} stroke={w[j] > 0.2 ? C.mint : C.grey} strokeWidth={w[j] > 0.2 ? 11 : 5} opacity={(w[j] > 0.2 ? 1 : 0.4) * a} fill="none" strokeLinecap="round" strokeDasharray={w[j] > 0.2 ? "none" : "14 14"} />;
        })}
      </svg>
      <Img2 t={t} at={bt} name="part_button.png" x={JX[0] - 135} y={JY} w={270} glow={C.mint} pulse={0.08 * w[0]} />
      <Img2 t={t} at={jobAt[1]} name="part_led.png" x={JX[1] - 190} y={JY - 70} w={380} op={1} />
      <LedGlow t={t} cx={JX[1]} cy={JY - 70 + 380 * 0.17} w={380} b={jobAt[1] <= t ? ledB : 0} />
      <Motor t={t} at={jobAt[2]} x={JX[2] - 125} y={JY - 10} w={260} phase={mph} />
      {["BUTTON", "LED", "MOTOR"].map((nme, j) => (
        <Chip key={j} t={t} at={jobAt[j] + 0.15} x={JX[j]} y={1480} text={nme} color={w[j] > 0.2 ? C.mint : C.dim} size={34} center />
      ))}
      <Pop t={t} at={k("r05", "same") - 0.1} x={0} y={1550} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={86} color={C.copper}>LOOKS LIKE ALL AT ONCE</T></div></Pop>
    </Sc>
  );
};

/** glow around the LED head (the part picture already shows the LED) */
const LedGlow: React.FC<{ t: number; cx: number; cy: number; w: number; b: number }> = ({ cx, cy, w, b }) => {
  if (b <= 0) return null;
  const r = w * (0.3 + 0.45 * b);
  return <div style={{ position: "absolute", left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,90,70,${0.8 * b}) 0%, rgba(255,60,40,${0.4 * b}) 35%, rgba(255,60,40,0) 70%)`, pointerEvents: "none" }} />;
};

/* ================= r06: faster clock = more steps, more power ================= */
Q(k("r06", "faster"), "pop_in", 0.11, 0.5);
Q(k("r06", "steps"), "pop_in", 0.11, 0.5);
Q(k("r06", "jobs"), "pop_in", 0.11, 0.5);
Q(k("r06", "power"), "whoosh_soft", 0.1, 0.8);
const Batt: React.FC<{ t: number; at: number; x: number; y: number; w: number; level: number; label: string; color: string; drain?: boolean }> = ({ t, at, x, y, w, level, label, color }) => {
  const p = eb(prog(t, at, at + 0.45));
  if (p <= 0) return null;
  const lv = 1 - (1 - level) * eo(prog(t, at + 0.2, at + 1.6));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p * 2), transform: `scale(${0.92 + 0.08 * p})` }}>
      <div style={{ position: "relative", width: w, height: 110, borderRadius: 20, border: `6px solid ${C.ink}`, boxSizing: "border-box", overflow: "hidden", ...WOBS }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv * 100}%`, background: color }} />
      </div>
      <div style={{ position: "absolute", right: -22, top: 30, width: 16, height: 40, background: C.ink, borderRadius: 4 }} />
      <div style={{ textAlign: "center", marginTop: 14 }}><T size={42} font="mono" color={C.ink} style={{ fontWeight: 700 }}>{label}</T></div>
    </div>
  );
};
const V06: React.FC<{ t: number }> = ({ t }) => {
  const dots = (n: number, at: number, y: number, col: string) => Array.from({ length: n }, (_, i) => (
    <Pop key={i} t={t} at={at + i * 0.1} x={150 + i * 62} y={y} dy={6}><div style={{ width: 44, height: 44, borderRadius: 12, background: col }} /></Pop>
  ));
  return (
    <Sc t={t} from={S("r06")} to={NX("r06")}>
      <Head t={t} at={k("r06", "faster")} y={215} text={<>FASTER <span style={{ color: C.copper }}>CLOCK</span></>} size={108} />
      <Chip t={t} at={k("r06", "faster") + 0.2} x={150} y={420} text="SLOW CLOCK" color={C.grey} size={30} />
      <Wave t={t} at={k("r06", "faster") + 0.2} x={150} y={490} w={780} h={90} duty={0.5} periods={4} speed={1.0} t0={k("r06", "faster")} />
      <Chip t={t} at={k("r06", "faster") + 0.5} x={150} y={780} text="FAST CLOCK" color={C.mint} size={30} />
      <Wave t={t} at={k("r06", "faster") + 0.5} x={150} y={850} w={780} h={90} duty={0.5} periods={16} speed={4} t0={k("r06", "faster")} />
      <Pop t={t} at={k("r06", "steps")} x={0} y={1090} w={W}><div style={{ textAlign: "center" }}><T size={70} color={C.ink}>= MORE STEPS EVERY SECOND</T></div></Pop>
      {dots(2, k("r06", "jobs"), 625, C.grey)}
      {dots(11, k("r06", "jobs") + 0.2, 985, C.mint).map((d, i) => d)}
      <Pop t={t} at={k("r06", "jobs")} x={0} y={1190} w={W}><div style={{ textAlign: "center" }}><T size={70} color={C.mint}>MORE JOBS FIT IN</T></div></Pop>
      <Batt t={t} at={k("r06", "power")} x={110} y={1340} w={330} level={0.85} label="SLOW" color={C.mint} />
      <Batt t={t} at={k("r06", "power") + 0.1} x={640} y={1340} w={330} level={0.35} label="FAST" color="#FF6B6B" />
      <Pop t={t} at={k("r06", "power")} x={0} y={1540} w={W}><div style={{ textAlign: "center" }}><T size={76} color={C.copper}>BUT MORE POWER USED</T></div></Pop>
    </Sc>
  );
};

/* ================= r07: 16 MHz is enough ================= */
Q(k("r07", "projects"), "pop_in", 0.11, 0.5);
Q(k("r07", "16"), "shimmer", 0.09, 1.4);
Q(k("r07", "enough"), "pop_in", 0.11, 0.5);
const V07: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r07")} to={NX("r07")}>
    <Head t={t} at={k("r07", "most")} y={300} text="MOST ARDUINO PROJECTS" size={86} />
    <Img2 t={t} at={k("r07", "projects")} name="part_button.png" x={80} y={560} w={290} />
    <Img2 t={t} at={k("r07", "projects") + 0.15} name="part_led.png" x={390} y={500} w={330} />
    <Img2 t={t} at={k("r07", "projects") + 0.3} name="part_motor1.png" x={760} y={540} w={260} />
    <Pop t={t} at={k("r07", "16")} x={0} y={1100} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={250} color={C.copper}>16 MHz</T></div></Pop>
    <Pop t={t} at={k("r07", "more")} x={0} y={1440} w={W}><div style={{ textAlign: "center" }}><T size={100} color={C.mint}>= MORE THAN ENOUGH</T></div></Pop>
  </Sc>
);

/* ================= r08: Subscribe ================= */
Q(k("r08", "subscribe"), "shimmer", 0.08, 1.6);
const V08: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r08")} to={NX("r08") + 3}>
    <Pop t={t} at={k("r08", "subscribe")} x={0} y={1090} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);

void lerp; void Led; void PowerBar; void Cap; void Wires; void Part; void dutyOf; void H;
export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V01 t={t} /><V02 t={t} /><V03a t={t} /><V03b t={t} /><V04 t={t} /><V06 t={t} /><V07 t={t} /><V08 t={t} />
  </>
);
