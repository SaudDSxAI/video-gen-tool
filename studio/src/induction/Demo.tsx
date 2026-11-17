import React from "react";
import { BG, COPPER, DIM, FPS, GLOW, INK, NORTH, TOTAL, clamp, eio, lerp, prog, w, ws } from "./common";
import { Big, CoilBack, CoilFront, Dial, FILL, Magnet, Mono, Pt, Scene, pulse, route } from "./Parts";

/* =====================================================================================
   The demo (script parts 2 to 6): one coil, one bar magnet, one meter.
   The needle is NOT animated by hand: it follows the RELATIVE speed between magnet and coil
   (Faraday: voltage depends on how fast the magnetic field through the coil changes).
   ===================================================================================== */
type Seg = { a: number; b: number; to: number };
const track = (t: number, init: number, segs: Seg[]) => {
  let v = init;
  for (const s of segs) {
    if (t >= s.b) { v = s.to; continue; }
    if (t > s.a) return lerp(v, s.to, eio(prog(t, s.a, s.b)));
    return v;
  }
  return v;
};

// ---- timeline anchors (seconds, from the voice) ----
const SWITCH = ws("p6a", "Now") + 0.1;                // the stage is rebuilt for "now do the opposite"
const CY = 760, RY = 112, CL = 340, NLOOP = 9;        // coil
const MW = 300;                                       // magnet width
const DX = 540, DY = 1330, DR = 150;                  // meter
const mAt = (t: number) =>
  t < SWITCH
    ? track(t, -230, [
        { a: w("p3a", "magnet") + 0.4, b: ws("p3b", "Hold") - 0.2, to: 190 },                       // bring close (slow)
        { a: ws("p4a", "Push") + 0.55, b: ws("p4a", "and") + 0.65, to: 540 },                        // push in
        { a: ws("p4b", "Pull") + 0.0, b: ws("p4b", "other") + 0.15, to: 150 },                       // pull out
        { a: ws("p5a", "Stop") + 0.0, b: ws("p5a", "drops") + 0.1, to: 540 },                        // push in again, then STOP
      ])
    : track(t, 300, [{ a: ws("p6d", "Only") + 0.1, b: ws("p6d", "between") + 0.3, to: 400 }]);
const cAt = (t: number) =>
  t < SWITCH
    ? 540
    : track(t, 790, [
        { a: ws("p6b", "move") - 0.1, b: ws("p6b", "over") + 0.5, to: 300 },                         // coil slides over the still magnet
        { a: ws("p6c", "The") + 0.1, b: ws("p6c", "happens") + 0.4, to: 790 },                       // and back
        { a: ws("p6d", "Only") + 0.1, b: ws("p6d", "between") + 0.3, to: 690 },                      // both move
      ]);
/** raw signal: relative speed times how close they are */
const sigRaw = (t: number) => {
  const h = 0.03;
  const rel = (x: number) => mAt(x) - cAt(x);
  const v = (rel(t + h) - rel(t - h)) / (2 * h);
  const d = Math.abs(rel(t));
  return clamp(v * 0.0054 * Math.exp(-Math.pow(d / 260, 2)), -1.2, 1.2);
};
/** meter needle: a damped reading of the signal (reads about 0.35 s of history) */
export const needleAt = (t: number) => {
  let s = 0, wsum = 0;
  for (let j = 0; j < 12; j++) { const wgt = Math.exp(-j * 0.28); s += sigRaw(t - j * 0.04) * wgt; wsum += wgt; }
  return clamp(s / wsum, -1, 1);
};
// cumulative needle value per frame (drives the moving dots)
const CUM: number[] = (() => { const a: number[] = [0]; for (let f = 1; f <= TOTAL; f++) a.push(a[f - 1] + needleAt(f / FPS) / FPS); return a; })();
const cumAt = (t: number) => { const f = clamp(t * FPS, 0, TOTAL - 1), i = Math.floor(f); return lerp(CUM[i], CUM[i + 1], f - i); };

export const DEMO_FROM = ws("p2a", "This") - 0.4;
export const DEMO_TO = ws("p6d", "matters") + 0.9;

export const Demo: React.FC<{ t: number }> = ({ t }) => {
  const m = mAt(t), c = cAt(t), nd = needleAt(t);
  const showMagnet = t >= w("p3a", "magnet");
  const cl = c - CL / 2, cr = c + CL / 2, cb = CY + RY;
  const left: Pt[] = [[DX - 150, DY], [DX - 150, 1100], [cl, 1100], [cl, cb]];
  const mid: Pt[] = [[cl, cb], [cr, cb]];
  const right: Pt[] = [[cr, cb], [cr, 1160], [DX + 150, 1160], [DX + 150, DY]];
  const loop = route([...left, ...mid.slice(1), ...right.slice(1), [DX - 150, DY]]);
  const lenL = route(left).total, lenM = route(mid).total, lenR = route(right).total;
  const phase = cumAt(t) * 380;
  const dots: Pt[] = [];
  for (let i = 0; i < Math.floor(loop.total / 64); i++) {
    const s = i * 64 + phase, d = ((s % loop.total) + loop.total) % loop.total;
    if (d > lenL && d < lenL + lenM) continue;          // inside the coil span: hidden
    if (d > lenL + lenM + lenR) continue;               // across the meter: hidden
    dots.push(loop.at(s));
  }
  const dotO = clamp(Math.abs(nd) * 9);
  const halo = clamp(Math.abs(nd) * 1.2);
  // motion chevrons next to whichever thing is being moved
  const vm = (mAt(t + 0.05) - mAt(t - 0.05)) / 0.1, vc = (cAt(t + 0.05) - cAt(t - 0.05)) / 0.1;
  const chev = (x: number, y: number, v: number, col: string) => {
    const a = clamp(Math.abs(v) / 120);
    if (a < 0.05) return null;
    const dir = Math.sign(v);
    return <g opacity={a} transform={`translate(${x} ${y})`}>{[0, 1, 2].map((i) => <path key={i} d={`M ${dir * (i * 36 - 30)} -26 l ${dir * 22} 26 l ${dir * -22} 26`} fill="none" stroke={col} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />)}</g>;
  };
  const swO = t < SWITCH - 0.02 ? 1 - prog(t, SWITCH - 0.35, SWITCH - 0.02) : prog(t, SWITCH + 0.02, SWITCH + 0.4);
  const mO = clamp(prog(t, w("p2c", "meter") - 0.1, w("p2c", "meter") + 0.3));
  const T = { coil: ws("p2a", "coil") - 0.15, meter: ws("p2c", "meter") - 0.15, batt: ws("p2d", "No") - 0.15, zero: ws("p2e", "zero") - 0.3 };
  return (
    <Scene t={t} from={DEMO_FROM} to={DEMO_TO}>
      <div style={{ ...FILL, opacity: swO }}>
        <svg width={1080} height={1920} style={FILL}>
          {/* halo around the coil when current flows */}
          <ellipse cx={c} cy={CY} rx={CL / 2 + 70} ry={RY + 70} fill={COPPER} opacity={0.13 * halo} />
          {/* wires */}
          <g fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={mO}>
            <path d={route(left).d} /><path d={route(right).d} />
          </g>
          <CoilBack cx={c} cy={CY} len={CL} ry={RY} n={NLOOP} />
          {showMagnet && <Magnet cx={m} cy={CY} w={MW} h={100} />}
          <CoilFront cx={c} cy={CY} len={CL} ry={RY} n={NLOOP} />
          {showMagnet && chev(m + Math.sign(vm || 1) * 0, CY - 210, vm, INK)}
          {chev(c, CY - 250, vc, COPPER)}
          {/* current dots */}
          <g opacity={dotO * mO}>{dots.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r={20} fill={GLOW} opacity={0.28} /><circle cx={p[0]} cy={p[1]} r={10} fill={GLOW} /></g>)}</g>
          <g opacity={mO}><Dial cx={DX} cy={DY} r={DR} v={nd} label="" /></g>
        </svg>
        <Mono t={t} at={T.coil} x={c - 150} y={CY - RY - 170} w={300} text="coil" out={ws("p3a", "Now") - 0.1} />
        <Mono t={t} at={T.meter} x={DX - 150} y={DY + DR + 28} w={300} text="meter" />
        {/* no battery */}
        {t >= T.batt && t < ws("p3a", "Now") - 0.2 && (() => {
          const p = clamp(prog(t, T.batt, T.batt + 0.3));
          return (
            <svg width={1080} height={1920} style={{ ...FILL, opacity: p * (1 - prog(t, ws("p2e", "The") - 0.05, ws("p2e", "The") + 0.2)) }}>
              <g transform="translate(540 1590)">
                <rect x={-100} y={-44} width={190} height={88} rx={12} fill="none" stroke={INK} strokeWidth={8} />
                <rect x={90} y={-20} width={22} height={40} fill={INK} />
                <rect x={-84} y={-28} width={70} height={56} fill={DIM} opacity={0.4} />
                <path d="M -128 -64 L 138 64 M 138 -64 L -128 64" stroke={NORTH} strokeWidth={14} strokeLinecap="round" />
              </g>
            </svg>
          );
        })()}
      </div>
      {/* big words */}
      <Big t={t} at={T.zero} y={140} text={<>meter reads <span style={{ color: GLOW }}>ZERO</span></>} size={110} out={ws("p3a", "Now") - 0.3} />
      <Big t={t} at={ws("p3b", "Hold") - 0.15} y={140} text={<>still <span style={{ color: GLOW }}>ZERO</span></>} size={130} out={ws("p4a", "Push") - 0.2} />
      <Big t={t} at={ws("p4a", "Push") - 0.2} y={150} text="PUSH IN" size={130} color={INK} out={ws("p4b", "Pull") - 0.2} />
      <Big t={t} at={ws("p4b", "Pull") - 0.2} y={150} text="PULL OUT" size={130} color={INK} out={ws("p5a", "Stop") - 0.2} />
      <Big t={t} at={ws("p5a", "Stop") - 0.2} y={150} text="STOP" size={130} color={NORTH} out={ws("p5b", "So") - 0.2} />
      <Big t={t} at={ws("p5c", "The") - 0.2} y={140} text={<>the <span style={{ color: GLOW }}>MOVEMENT</span></>} size={120} out={ws("p6a", "Now") - 0.1} />
      <Big t={t} at={ws("p6a", "Now") + 0.15} y={150} text="THE OPPOSITE" size={110} out={ws("p6b", "Keep") + 1.0} />
      <Big t={t} at={ws("p6b", "move") - 0.35} y={150} text="MOVE THE COIL" size={110} color={COPPER} out={ws("p6d", "Only") - 0.2} />
      <Big t={t} at={ws("p6d", "Only") - 0.2} y={140} text={<>only the<br /><span style={{ color: GLOW }}>MOVEMENT BETWEEN</span><br />them</>} size={86} />
      <Mono t={t} at={ws("p6b", "Keep") - 0.2} x={m - 200} y={CY + 150} w={400} text="magnet held still" out={ws("p6b", "move") + 0.4} />
    </Scene>
  );
};
