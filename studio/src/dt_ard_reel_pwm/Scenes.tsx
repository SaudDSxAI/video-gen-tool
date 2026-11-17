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

/** UNO photo + pin 9 box. Pin 9 = [0.586,0.075,0.617,0.205] of uno_r3.jpg (verified) */
const PIN9 = [0.586, 0.075, 0.617, 0.205];
const Uno: React.FC<{ t: number; at: number; x: number; y: number; w: number; box?: number; out?: number }> = ({ t, at, x, y, w, box, out }) => {
  const h = w * 0.75;
  const b = box !== undefined ? eo(prog(t, box, box + 0.5)) : 0;
  const [a1, b1, a2, b2] = PIN9;
  return (
    <Photo t={t} at={at} src="uno_r3.jpg" x={x} y={y} w={w} out={out}>
      {b > 0 && (
        <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <rect x={a1 * w - 8} y={b1 * h - 8} width={(a2 - a1) * w + 16} height={(b2 - b1) * h + 16} rx={8} fill="none" stroke={C.mint} strokeWidth={6} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - b} />
        </svg>
      )}
    </Photo>
  );
};
const pin9 = (x: number, y: number, w: number) => ({ x: x + ((PIN9[0] + PIN9[2]) / 2) * w, y: y + PIN9[1] * w * 0.75 });

/* ================= r01: what PWM is ================= */
const t01 = Math.max(0.45, K("r01", "pulse"));
Q(t01, "pop_in", 0.12, 0.5);
Q(K("r01", "pwm"), "shimmer", 0.07, 1.2);
Q(K("r01", "in"), "pop_in", 0.1, 0.5);
Q(K("r01", "pin"), "whoosh_soft", 0.09, 0.8);
Q(K("r01", "on"), "tick", 0.16, 0.3);
Q(K("r01", "off"), "tick", 0.16, 0.3);
const U1 = { x: 90, y: 640, w: 900 };
const V01: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={0} to={NX("r01")}>
    <Pop t={t} at={t01} x={0} y={220} w={W}><div style={{ textAlign: "center" }}><T size={92} color={C.ink}>PULSE <span style={{ opacity: clamp(prog(t, K("r01", "width"), K("r01", "width") + 0.2)) }}>WIDTH</span></T></div></Pop>
    <Pop t={t} at={K("r01", "modulation")} x={0} y={322} w={W}><div style={{ textAlign: "center" }}><T size={92} color={C.ink}>MODULATION <span style={{ color: C.copper, opacity: clamp(prog(t, K("r01", "pwm"), K("r01", "pwm") + 0.2)) }}>= PWM</span></T></div></Pop>
    <PowerBar t={t} at={K("r01", "in")} x={110} y={1370} w={860} v={0.5} label="POWER FROM THE PIN" ends={[K("r01", "on"), K("r01", "off")]} mid={K("r01", "in") + 0.3} />
    <Uno t={t} at={K("r01", "pin")} {...U1} box={K("r01", "pin") + 0.3} />
    <Chip t={t} at={K("r01", "pin") + 0.4} x={pin9(U1.x, U1.y, U1.w).x} y={U1.y - 78} text="PIN 9 (PWM ~)" center />
  </Sc>
);

/* ================= r02 + r03: the wave, ON TIME / OFF TIME ================= */
Q(K("r02", "switches"), "whoosh_soft", 0.09, 0.8);
Q(K("r02", "hundreds"), "pop_in", 0.1, 0.5);
Q(K("r03", "more", 1), "pop_in", 0.12, 0.5);
Q(K("r03", "power", 1), "tick", 0.12, 0.3);
Q(K("r03", "more", 3), "pop_in", 0.12, 0.5);
Q(K("r03", "power", 2), "tick", 0.12, 0.3);
const dut03 = (t: number) => dutyOf(t, 0.5, [[K("r03", "more", 1), 0.8], [K("r03", "more", 3), 0.2]]);
const V02: React.FC<{ t: number }> = ({ t }) => {
  const d = dut03(t);
  const pw = dutyOf(t, 0.5, [[K("r03", "power", 1), 0.8], [K("r03", "power", 2), 0.2]]);
  return (
    <Sc t={t} from={S("r02")} to={NX("r03")}>
      <Head t={t} at={K("r02", "switches")} y={220} text="ON, OFF, ON, OFF..." out={LS("r03") - 0.3} />
      <Head t={t} at={LS("r03") - 0.1} y={220} text={<><span style={{ color: C.mint }}>ON TIME</span> vs OFF TIME</>} />
      <Wave t={t} at={K("r02", "switches")} x={180} y={520} w={820} h={300} duty={0.5} periods={3} speed={1.6} t0={K("r02", "switches")} levels={K("r02", "on")} out={LS("r03") - 0.15} />
      <Chip t={t} at={K("r02", "hundreds")} x={W / 2} y={930} text="HUNDREDS OF TIMES A SECOND" color={C.copper} size={36} out={LS("r03") - 0.3} center />
      <Wave t={t} at={LS("r03") - 0.15} x={180} y={520} w={820} h={300} duty={d} periods={3} labels={LS("r03")} labelSize={38} levels={LS("r03") - 0.15} />
      <Cap t={t} at={K("r03", "more", 1)} at2={K("r03", "power", 1)} out={K("r03", "more", 3) - 0.3} y={1010} a="MORE ON TIME" b="= MORE POWER" ca={C.mint} />
      <Cap t={t} at={K("r03", "more", 3)} at2={K("r03", "power", 2)} y={1010} a="MORE OFF TIME" b="= LESS POWER" ca={GREY} />
      <PowerBar t={t} at={K("r03", "power", 1)} x={110} y={1290} w={860} v={pw} label={`POWER  ${Math.round(pw * 100)}%`} />
    </Sc>
  );
};

/* ================= r04: LED ================= */
Q(K("r04", "example"), "whoosh_soft", 0.09, 0.8);
Q(K("r04", "led"), "pop_in", 0.12, 0.5);
Q(K("r04", "more", 1), "pop_in", 0.11, 0.5);
Q(K("r04", "brighter"), "shimmer", 0.07, 1.2);
Q(K("r04", "more", 2), "pop_in", 0.11, 0.5);
const U4 = { x: 200, y: 690, w: 680 };
const P4 = pin9(U4.x, U4.y, U4.w);
const LED4 = { w: 300, x: P4.x - 300 * 0.425, y: 280 };
const dut04 = (t: number) => dutyOf(t, 0.5, [[K("r04", "more", 1), 0.85], [K("r04", "more", 2), 0.15]]);
const V04: React.FC<{ t: number }> = ({ t }) => {
  const d = dut04(t);
  const legY = LED4.y + LED4.w * 0.96;
  const rx = P4.x, gx = LED4.x + LED4.w * 0.585;
  return (
    <Sc t={t} from={S("r04")} to={NX("r04")}>
      <Head t={t} at={K("r04", "example")} y={200} text={<>EXAMPLE 1: <span style={{ color: C.mint }}>LED</span></>} size={88} />
      <Uno t={t} at={K("r04", "led") - 0.2} {...U4} box={K("r04", "led")} />
      <Wires t={t} at={K("r04", "led")} paths={[
        { d: `M${rx} ${legY} V${legY + 18}`, c: C.copper },
        { d: `M${rx} ${legY + 78} V${P4.y}`, c: C.copper },
        { d: `M${gx} ${legY} V${legY + 40} H${gx + 90}`, c: C.ink },
      ]} />
      {/* resistor + ground symbol */}
      <Pop t={t} at={K("r04", "led") + 0.2} x={rx - 18} y={legY + 18} dy={6}>
        <div style={{ width: 36, height: 60, borderRadius: 10, background: "#D9B98A", border: `3px solid ${C.ink}`, boxSizing: "border-box" }}>
          {[10, 22, 34].map((yy, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: yy, height: 6, background: ["#7A4A2A", "#111", "#C0392B"][i] }} />)}
        </div>
      </Pop>
      <Pop t={t} at={K("r04", "led") + 0.3} x={gx + 90} y={legY + 22} dy={6}>
        <svg width={60} height={50}><g stroke={C.ink} strokeWidth={5} strokeLinecap="round"><path d="M4 18 H56" /><path d="M14 30 H46" /><path d="M24 42 H36" /><path d="M0 18 H0" /></g></svg>
      </Pop>
      <Chip t={t} at={K("r04", "led") + 0.3} x={gx + 160} y={legY + 20} text="GND" color={C.dim} size={26} />
      <Chip t={t} at={K("r04", "led") + 0.3} x={rx - 260} y={legY + 26} text="resistor" color={C.dim} size={26} />
      <Led t={t} at={K("r04", "led")} {...LED4} b={d} />
      <Wave t={t} at={K("r04", "more", 1) - 0.3} x={150} y={1290} w={780} h={90} duty={d} periods={4} labels={K("r04", "more", 1)} labelSize={28} />
      <Cap t={t} at={K("r04", "more", 1)} at2={K("r04", "brighter")} out={K("r04", "more", 2) - 0.3} y={1490} a="MORE ON TIME" b="= BRIGHTER" ca={C.mint} size={70} inline />
      <Cap t={t} at={K("r04", "more", 2)} at2={K("r04", "dimmer")} y={1490} a="MORE OFF TIME" b="= DIMMER" ca={GREY} size={70} inline />
    </Sc>
  );
};

/* ================= r05: motor + motor driver ================= */
Q(K("r05", "example"), "whoosh_soft", 0.09, 0.8);
Q(K("r05", "motor", 1), "pop_in", 0.12, 0.5);
Q(K("r05", "driver"), "pop_in", 0.12, 0.5);
Q(K("r05", "more", 1), "pop_in", 0.11, 0.5);
Q(K("r05", "more", 2), "pop_in", 0.11, 0.5);
const U5 = { x: 200, y: 770, w: 680 };
const P5 = pin9(U5.x, U5.y, U5.w);
const DRV = { x: 340, y: 345, w: 330 };
const MOT = { x: 770, y: 340, w: 250 };
const BAT = { x: 40, y: 345, w: 270 };
const dut05 = (t: number) => dutyOf(t, 0.5, [[K("r05", "more", 1), 0.85], [K("r05", "more", 2), 0.15]]);
const V05: React.FC<{ t: number }> = ({ t }) => {
  const d = dut05(t);
  const ph = spin(t, K("r05", "motor", 1), dut05);
  const inX = DRV.x + DRV.w * 0.6, inY = DRV.y + DRV.w * 0.79;
  const oX = DRV.x + DRV.w * 0.8, oY = DRV.y + DRV.w * 0.66;
  const mh = MOT.w * (371 / 300);
  const m1 = { x: MOT.x + MOT.w * 0.475, y: MOT.y + mh * 0.96 }, m2 = { x: MOT.x + MOT.w * 0.62, y: MOT.y + mh * 0.96 };
  const bR = { x: BAT.x + BAT.w * 0.99, y: BAT.y + BAT.w * 0.12 }, bB = { x: BAT.x + BAT.w * 0.99, y: BAT.y + BAT.w * 0.16 };
  const pIn = { x: DRV.x + DRV.w * 0.24, y: DRV.y + DRV.w * 0.76 };
  return (
    <Sc t={t} from={S("r05")} to={NX("r05")}>
      <Head t={t} at={K("r05", "example")} y={180} text={<>EXAMPLE 2: <span style={{ color: C.mint }}>MOTOR</span></>} size={78} />
      <Uno t={t} at={K("r05", "motor", 1) - 0.2} {...U5} box={K("r05", "driver")} />
      <Part t={t} at={K("r05", "driver")} name="p2_battery.png" x={BAT.x} y={BAT.y - BAT.w * 0.1} w={BAT.w} />
      <Part t={t} at={K("r05", "driver") - 0.1} name="part_driver.png" x={DRV.x} y={DRV.y} w={DRV.w} />
      <Wires t={t} at={K("r05", "driver") + 0.2} paths={[
        { d: `M${P5.x} ${P5.y} V${inY + 60} H${inX} V${inY}`, c: C.copper },
        { d: `M${oX} ${oY} C${oX + 80} ${oY}, ${m1.x - 40} ${m1.y + 60}, ${m1.x} ${m1.y}`, c: "#E74C3C" },
        { d: `M${oX} ${oY + 26} C${oX + 90} ${oY + 26}, ${m2.x} ${m2.y + 70}, ${m2.x} ${m2.y}`, c: "#222" },
        { d: `M${bR.x} ${bR.y} C${bR.x + 60} ${bR.y}, ${pIn.x - 60} ${pIn.y + 90}, ${pIn.x} ${pIn.y}`, c: "#E74C3C" },
        { d: `M${bB.x} ${bB.y} C${bB.x + 40} ${bB.y}, ${pIn.x - 20} ${pIn.y + 110}, ${pIn.x + 26} ${pIn.y}`, c: "#222" },
      ]} />
      <Motor t={t} at={K("r05", "motor", 1)} {...MOT} phase={ph} />
      <Chip t={t} at={K("r05", "motor", 1) + 0.2} x={MOT.x + MOT.w / 2} y={290} text="MOTOR" color={C.ink} size={26} center />
      <Chip t={t} at={K("r05", "driver")} x={DRV.x + DRV.w / 2} y={290} text="MOTOR DRIVER" color={C.copper} size={26} center />
      <Chip t={t} at={K("r05", "driver") + 0.2} x={BAT.x + BAT.w / 2} y={290} text="BATTERY" color={C.ink} size={26} center />
      <Wave t={t} at={K("r05", "more", 1) - 0.3} x={150} y={1360} w={780} h={80} duty={d} periods={4} labels={K("r05", "more", 1)} labelSize={28} />
      <Cap t={t} at={K("r05", "more", 1)} at2={K("r05", "faster")} out={K("r05", "more", 2) - 0.3} y={1540} a="MORE ON TIME" b="= FASTER" ca={C.mint} size={68} inline />
      <Cap t={t} at={K("r05", "more", 2)} at2={K("r05", "slower")} y={1540} a="MORE OFF TIME" b="= SLOWER" ca={GREY} size={68} inline />
    </Sc>
  );
};

/* ================= r06: too fast -> average ================= */
Q(K("r06", "switches"), "whoosh_soft", 0.09, 0.8);
Q(K("r06", "eyes"), "pop_in", 0.11, 0.5);
Q(K("r06", "motor", 1), "pop_in", 0.11, 0.5);
Q(K("r06", "average"), "shimmer", 0.07, 1.2);
Q(K("r06", "led"), "tick", 0.12, 0.3);
Q(K("r06", "motor", 2), "tick", 0.12, 0.3);
const D6 = 0.3;
const V06: React.FC<{ t: number }> = ({ t }) => {
  const eyes = K("r06", "eyes"), steady = K("r06", "motor", 1);
  // slow-motion blink (1.5 per second) before "motor", then steady at the average
  const slow = t < steady;
  const bl = slow ? (((t - eyes) * 1.5) % 1 < D6 ? 1 : 0.02) : D6;
  const ph = spin(t, steady, () => D6);
  return (
    <Sc t={t} from={S("r06")} to={NX("r06")}>
      <Head t={t} at={K("r06", "switches")} y={200} text="TOO FAST TO SEE" color={C.copper} size={92} />
      <Wave t={t} at={K("r06", "switches")} x={150} y={400} w={800} h={220} duty={D6} periods={12} speed={6} t0={K("r06", "switches")} avgAt={K("r06", "average")} />
      <Chip t={t} at={K("r06", "fast")} x={W / 2} y={690} text="UNO PIN 9: ~490 TIMES A SECOND" color={C.ink} size={30} center />
      <Led t={t} at={eyes} x={110} y={820} w={340} b={bl} />
      <Chip t={t} at={eyes + 0.1} x={280} y={1220} text="SLOW MOTION" color={C.dim} size={28} out={steady - 0.2} center />
      <Chip t={t} at={steady} x={280} y={1220} text="REAL SPEED" color={C.mint} size={28} center />
      <Motor t={t} at={steady} x={620} y={850} w={300} phase={ph} />
      <Chip t={t} at={K("r06", "stop")} x={770} y={1240} text="CAN'T STOP" color={C.mint} size={28} center />
      <Chip t={t} at={K("r06", "average")} x={W / 2} y={1340} text="THEY FEEL THE AVERAGE" color={C.copper} size={40} center />
      <Pop t={t} at={K("r06", "dimmer")} x={130} y={1450} w={300}><div style={{ textAlign: "center" }}><T size={80} color={C.ink}>DIMMER</T></div></Pop>
      <Pop t={t} at={K("r06", "slower")} x={620} y={1450} w={300}><div style={{ textAlign: "center" }}><T size={80} color={C.ink}>SLOWER</T></div></Pop>
    </Sc>
  );
};

/* ================= r07: That is PWM ================= */
Q(K("r07", "pwm"), "shimmer", 0.08, 1.4);
const V07: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r07")} to={NX("r07")}>
    <Head t={t} at={K("r07", "that")} y={560} text="THAT IS" size={120} />
    <Head t={t} at={K("r07", "pwm")} y={700} text="PWM" size={280} color={C.copper} />
    <Wave t={t} at={K("r07", "pwm")} x={140} y={1110} w={800} h={160} duty={0.6} periods={4} />
  </Sc>
);

/* ================= r08: Subscribe ================= */
Q(K("r08", "subscribe"), "shimmer", 0.08, 1.6);
const V08: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("r08")} to={NX("r08") + 3}>
    <Pop t={t} at={K("r08", "subscribe")} x={0} y={1090} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);

void lerp;
export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V01 t={t} /><V02 t={t} /><V04 t={t} /><V05 t={t} /><V06 t={t} /><V07 t={t} /><V08 t={t} />
  </>
);
