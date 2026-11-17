import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, wordAt as w } from "./common";
import { partR } from "./Build";
import { Bg, Chip, CropTop, FULL, FullPhoto, Phone, RobotSide, Tag, Title, WeedTop, useT } from "./Parts";
import { Bar, RobotTop } from "./Scenes2";

/* ============================================================ S6: how it drives itself */
export const s6Times = () => ({
  drive: w(6, "drive"), person: w(6, "person"), first: w(6, "first"), map: w(6, "map"), maps: w(6, "maps"), once: w(6, "once"),
  plans: w(6, "plans"), drives: w(6, "drives"), neat: w(6, "neat"),
  electric: w(6, "electric"), wheel: w(6, "wheel"), flexible: w(6, "flexible"), uneven: w(6, "uneven"),
  rtk: w(6, "rtk"), gps: w(6, "gps"), accurate: w(6, "accurate"), cm: w(6, "centimeter"),
  motion: w(6, "motion"), turn: w(6, "turn", 1), tilt: w(6, "tilt"),
  ahead: w(6, "ahead"), several: w(6, "sevri"), lidar: w(6, "lidar"), laser: w(6, "laser"), radar: w(6, "radar"), dust: w(6, "dust"), weather: w(6, "weather"),
  depth: w(6, "depth"), shape: w(6, "shape"), thermal: w(6, "thermal"), heat: w(6, "heat"), animal: w(6, "animal"),
  way: w(6, "way"), slows: w(6, "slows"), steers: w(6, "steers"), stops: w(6, "stops"),
  person2: w(6, "person", 2), close: w(6, "close"), sprayers: w(6, "sprayers"), off: w(6, "off"),
  unreliable: w(6, "unreliable"), breaks: w(6, "breaks"), pauses: w(6, "pauses"), alerts: w(6, "alerts"),
  testing: w(6, "testing"), real: w(6, "real"),
});

/** visibility window 0..1 with soft edges */
const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) => clamp((t - a) / fi) * (1 - clamp((t - (b - fo)) / fo));

/* ---------- serpentine route geometry (field map) ---------- */
const N_PASS = 7, XL = 210, XR = 1170, Y0 = 246, GAP = 96, RR = GAP / 2;
const PASS = XR - XL, ARC = Math.PI * RR, SEG = PASS + ARC, TOTAL_LEN = N_PASS * PASS + (N_PASS - 1) * ARC;
const routeD = (() => {
  let d = `M ${XL} ${Y0}`;
  for (let i = 0; i < N_PASS; i++) {
    const right = i % 2 === 0;
    d += ` H ${right ? XR : XL}`;
    if (i < N_PASS - 1) d += ` A ${RR} ${RR} 0 0 ${right ? 1 : 0} ${right ? XR : XL} ${Y0 + (i + 1) * GAP}`;
  }
  return d;
})();
const routePos = (u: number) => {
  u = clamp(u, 0, TOTAL_LEN);
  let i = Math.min(N_PASS - 1, Math.floor(u / SEG));
  let r = u - i * SEG;
  const right = i % 2 === 0, y = Y0 + i * GAP;
  if (r <= PASS) return { x: right ? XL + r : XR - r, y, h: right ? 0 : 180 };
  if (i >= N_PASS - 1) return { x: right ? XR : XL, y, h: right ? 0 : 180 };
  const phi = (r - PASS) / RR;
  return right
    ? { x: XR + RR * Math.sin(phi), y: y + RR - RR * Math.cos(phi), h: (phi * 180) / Math.PI }
    : { x: XL - RR * Math.sin(phi), y: y + RR - RR * Math.cos(phi), h: 180 - (phi * 180) / Math.PI };
};

/* ---------- small icons ---------- */
const SteeringWheel: React.FC<{ x: number; y: number; s: number; rot?: number }> = ({ x, y, s, rot = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
    <circle r={150} fill="none" stroke={DIM} strokeWidth={22} />
    <circle r={38} fill="#10161a" stroke={DIM} strokeWidth={10} />
    <path d="M-150 0 H-38 M38 0 H150 M0 38 V148" stroke={DIM} strokeWidth={22} strokeLinecap="round" />
  </g>
);
const Satellite: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = -25 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-16} y={-14} width={32} height={28} rx={5} fill="#10161a" stroke={TEXT} strokeWidth={3} />
    {[-1, 1].map((d) => (
      <g key={d} transform={`translate(${d * 56},0)`}>
        <rect x={-34} y={-16} width={68} height={32} fill="#0e2a46" stroke={SUN} strokeWidth={2.5} />
        <path d="M-17 -16 V16 M0 -16 V16 M17 -16 V16" stroke={SUN} strokeWidth={1.4} opacity={0.6} />
      </g>
    ))}
    <path d="M-22 0 H-18 M18 0 H22" stroke={TEXT} strokeWidth={3} />
    <path d="M0 14 V28" stroke={TEXT} strokeWidth={3} />
  </g>
);
const Person: React.FC<{ x: number; y: number; s?: number; o?: number; color?: string }> = ({ x, y, s = 1, o = 1, color = TEXT }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <circle r={34} fill="#15212a" stroke={color} strokeWidth={4} />
    <circle cy={-11} r={9} fill={color} />
    <path d="M-15 20 Q-15 3 0 3 Q15 3 15 20 Z" fill={color} />
  </g>
);

/* ---------- reusable: top-down field + route ---------- */
const FieldMap: React.FC<{ t: number; k: ReturnType<typeof s6Times> }> = ({ t, k }) => {
  const boundary = prog(t, k.map - 0.1, k.maps + 1.6);
  const planP = prog(t, k.plans - 0.1, k.drives - 0.2);
  const drv = clamp((t - (k.drives - 0.1)) / 2.3);
  const u = drv * TOTAL_LEN * 0.34;                         // robot goes a good way along the route
  const p = routePos(u);
  const surveyor = routePosBoundary(prog(t, k.maps - 0.2, k.maps + 1.3));
  return (
    <g>
      <rect x={140} y={170} width={1100} height={700} rx={18} fill="#2b1f18" opacity={prog(t, k.first - 0.2, k.first + 0.5)} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={140} y={Y0 + i * GAP - 14} width={1100} height={28} fill="#3a291f" opacity={0.7 * prog(t, k.first, k.first + 0.8)} />)}
      <rect x={140} y={170} width={1100} height={700} rx={18} fill="none" stroke={CYAN} strokeWidth={5} strokeDasharray={`${boundary * 3600} 4000`} strokeLinecap="round" />
      {[[140, 170], [1240, 170], [1240, 870], [140, 870]].map(([cx, cy], i) => {
        const s = pop(t, k.map + 0.1 + i * 0.3);
        return s > 0 ? <g key={i} transform={`translate(${cx},${cy}) scale(${s})`}><circle r={16} fill="#10161a" stroke={SUN} strokeWidth={5} /><circle r={5} fill={SUN} /></g> : null;
      })}
      {/* the person who walks the edge once */}
      {t > k.maps - 0.3 && t < k.maps + 1.5 && <g transform={`translate(${surveyor.x},${surveyor.y})`}><circle r={14} fill={TEXT} /><circle r={26} fill="none" stroke={TEXT} strokeWidth={3} opacity={0.5} /></g>}
      {/* the planned route */}
      <path d={routeD} fill="none" stroke={CYAN} strokeWidth={5} strokeDasharray="14 12" opacity={0.75 * planP} pathLength={1} style={{ strokeDasharray: `${planP} 1`, strokeDashoffset: 0 }} />
      <path d={routeD} fill="none" stroke="#cfe3ee" strokeWidth={5} strokeDasharray={`${u} 99999`} opacity={0.95} />
      {drv > 0 && <RobotTop x={p.x} y={p.y} rot={p.h} s={0.5} />}
      {t >= k.drives && t < k.drives + 0.5 && <circle cx={XL} cy={Y0} r={30 + (t - k.drives) * 140} fill="none" stroke={AMBER} strokeWidth={4} opacity={1 - (t - k.drives) * 2} />}
    </g>
  );
};
const routePosBoundary = (p: number) => {
  /* clockwise around the field rectangle */
  const per = [1100, 700, 1100, 700], tot = 3600; let d = p * tot;
  if (d < per[0]) return { x: 140 + d, y: 170 };
  d -= per[0]; if (d < per[1]) return { x: 1240, y: 170 + d };
  d -= per[1]; if (d < per[2]) return { x: 1240 - d, y: 870 };
  d -= per[2]; return { x: 140, y: 870 - Math.min(d, per[3]) };
};

/* ---------- side view: motor + suspension on uneven ground ---------- */
const Spring: React.FC<{ a: [number, number]; b: [number, number]; coils?: number; amp?: number }> = ({ a, b, coils = 7, amp = 12 }) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  let d = `M ${a[0]} ${a[1]}`;
  for (let i = 1; i < coils * 2; i++) {
    const f = i / (coils * 2), s = i % 2 ? 1 : -1;
    d += ` L ${a[0] + dx * f + nx * amp * s} ${a[1] + dy * f + ny * amp * s}`;
  }
  d += ` L ${b[0]} ${b[1]}`;
  return <path d={d} fill="none" stroke={SUN} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />;
};
const Suspension: React.FC<{ t: number; k: ReturnType<typeof s6Times> }> = ({ t, k }) => {
  const A = 6 + 46 * prog(t, k.flexible + 0.2, k.uneven + 0.8);
  const scroll = (t - k.electric) * 230;
  const gY = (x: number) => 820 - A * (Math.sin((x + scroll) * 0.0105) + 0.55 * Math.sin((x + scroll) * 0.0263 + 1.3));
  const R = 84, xr = 700, xf = 1180;
  const wy = (x: number) => Math.min(gY(x - 30), gY(x), gY(x + 30)) - R;
  const wyr = wy(xr), wyf = wy(xf);
  const bodyY = 560 + (wyr + wyf - 2 * 736) * 0.22;
  const tilt = Math.atan2(wyf - wyr, xf - xr) * 0.55;
  const rot = (px: number, py: number): [number, number] => [940 + px * Math.cos(tilt) - py * Math.sin(tilt), bodyY + px * Math.sin(tilt) + py * Math.cos(tilt)];
  const spr = pop(t, k.flexible);
  const mot = pop(t, k.electric + 0.1);
  let ground = `M 0 ${gY(0)}`;
  for (let x = 20; x <= 1920; x += 20) ground += ` L ${x} ${gY(x)}`;
  ground += " V 1000 H 0 Z";
  const wheels = [xr, xf].map((x, i) => {
    const cy = i === 0 ? wyr : wyf;
    return { x, cy };
  });
  return (
    <g>
      <path d={ground} fill="#241a14" stroke="#4a362a" strokeWidth={4} />
      {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={(((rnd(i) * 1920 - scroll) % 1920) + 1920) % 1920} cy={gY(0) + 40 + rnd(i + 9) * 100} r={2 + rnd(i + 3) * 3} fill="#4a362a" />)}
      {/* body */}
      <g transform={`translate(940,${bodyY}) rotate(${(tilt * 180) / Math.PI})`}>
        <path d="M-330 -10 L-290 -80 L290 -80 L338 -10 L338 30 L-330 30 Z" fill="rgba(255,176,32,0.08)" stroke={AMBER} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-310 -82 L-285 -112 H285 L316 -82 Z" fill="#0e2a46" stroke={SUN} strokeWidth={4} />
        <rect x={-200} y={-52} width={150} height={56} rx={8} fill="rgba(255,216,77,0.08)" stroke={SUN} strokeWidth={3} />
        <rect x={20} y={-52} width={90} height={56} rx={8} fill="rgba(79,216,255,0.08)" stroke={CYAN} strokeWidth={3} />
      </g>
      {/* suspension arms + springs */}
      {wheels.map((wh, i) => {
        const a = rot(i === 0 ? -240 : 240, 30);
        const arm = rot(i === 0 ? -200 : 200, 30);
        return (
          <g key={i}>
            <path d={`M ${arm[0]} ${arm[1]} L ${wh.x} ${wh.cy}`} stroke={AMBER} strokeWidth={9} strokeLinecap="round" />
            <circle cx={arm[0]} cy={arm[1]} r={10} fill={BG} stroke={AMBER} strokeWidth={4} />
            <g opacity={Math.min(1, spr)}><Spring a={[a[0], a[1]]} b={[wh.x - (i === 0 ? 10 : -10), wh.cy - 36]} /></g>
          </g>
        );
      })}
      {/* wheels with a motor in each hub */}
      {wheels.map((wh, i) => {
        const spin = (scroll / (2 * Math.PI * R)) * 360;
        return (
          <g key={i} transform={`translate(${wh.x},${wh.cy})`}>
            <circle r={R} fill="#14191d" stroke={AMBER} strokeWidth={6} />
            <circle r={R - 16} fill="none" stroke={AMBER} strokeWidth={2} opacity={0.5} />
            <g transform={`rotate(${spin})`}>
              {Array.from({ length: 18 }).map((_, j) => <path key={j} d={`M ${R - 17} 0 L ${R - 2} 0`} stroke={AMBER} strokeWidth={5} opacity={0.85} transform={`rotate(${j * 20})`} />)}
              <circle r={36} fill="#10161a" stroke={mot > 0 ? SUN : AMBER} strokeWidth={5} />
              {[0, 90, 180, 270].map((a) => <path key={a} d="M0 0 L26 0" stroke={SUN} strokeWidth={5} strokeLinecap="round" transform={`rotate(${a})`} />)}
            </g>
            {mot > 0 && <circle r={42 + 14 * Math.sin((t - k.electric) * 6 + i)} fill="none" stroke={SUN} strokeWidth={3} opacity={0.6 * Math.min(1, mot)} />}
          </g>
        );
      })}
    </g>
  );
};

/* ---------- artificial horizon + heading dial ---------- */
const Horizon: React.FC<{ x: number; y: number; tilt: number; on: number }> = ({ x, y, tilt, on }) => (on <= 0.01 ? null : (
  <g transform={`translate(${x},${y}) scale(${on})`}>
    <defs><clipPath id="hz"><circle r={110} /></clipPath></defs>
    <g clipPath="url(#hz)">
      <g transform={`rotate(${-tilt})`}>
        <rect x={-200} y={-200} width={400} height={200} fill="#12304f" /><rect x={-200} y={0} width={400} height={200} fill="#3a291f" />
        <path d="M-200 0 H200" stroke={TEXT} strokeWidth={3} />
        {[-40, -20, 20, 40].map((o) => <path key={o} d={`M -26 ${o} H 26`} stroke={TEXT} strokeWidth={2} opacity={0.5} />)}
      </g>
    </g>
    <circle r={110} fill="none" stroke={AMBER} strokeWidth={6} />
    <path d="M-60 0 H-18 M18 0 H60" stroke={AMBER} strokeWidth={7} strokeLinecap="round" /><circle r={7} fill={AMBER} />
  </g>
));
const Heading: React.FC<{ x: number; y: number; a: number; on: number }> = ({ x, y, a, on }) => (on <= 0.01 ? null : (
  <g transform={`translate(${x},${y}) scale(${on})`}>
    <circle r={110} fill="#10181d" stroke="#2a3a44" strokeWidth={5} />
    {Array.from({ length: 24 }).map((_, i) => <path key={i} d={`M 0 -98 V ${i % 6 === 0 ? -80 : -88}`} stroke={DIM} strokeWidth={i % 6 === 0 ? 4 : 2} transform={`rotate(${i * 15})`} />)}
    <g transform={`rotate(${a})`}><path d="M0 -84 L12 10 H-12 Z" fill={CYAN} /><path d="M0 84 L8 10 H-8 Z" fill="#2a3a44" /></g>
    <circle r={9} fill={TEXT} />
  </g>
));

/* ---------- the robot on the sensors stage ---------- */
const STAGE = { x: 330, y: 330, s: 0.85 };
const toStage = (lx: number, ly: number): [number, number] => [STAGE.x + lx * STAGE.s, STAGE.y + ly * STAGE.s];

/* ---------- thermal / depth overlays ---------- */
const Panel: React.FC<{ x: number; y: number; w: number; h: number; label: string; color: string; o: number; children: React.ReactNode }> = ({ x, y, w: ww, h, label, color, o, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: ww, height: h, opacity: o, borderRadius: 16, overflow: "hidden", border: `3px solid ${color}`, boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 36px ${color}33`, background: "#0a0f12" }}>
    {children}
    <div style={{ position: "absolute", left: 16, top: 14, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: TEXT, background: "rgba(15,20,24,0.78)", padding: "5px 14px", borderRadius: 7 }}>{label}</div>
  </div>
);

/* ============================================================ the scene */
export const S6: React.FC = () => {
  const t = useT();
  const k = s6Times();
  const pr = partR(t);

  const A = win(t, 0, k.first + 0.2, 0.01, 0.45);                       // steering wheel
  const B = win(t, k.first, k.electric + 0.1, 0.5, 0.7);                // map + route
  const C = win(t, k.electric - 0.2, k.rtk - 0.4, 0.6, 0.7);            // wheels + suspension
  const D = win(t, k.rtk - 0.4, k.radar - 0.3, 0.7, 0.6);               // robot stage (gps, imu, lidar)
  const R1 = win(t, k.radar - 0.3, k.depth - 0.2, 0.5, 0.5);           // radar through dust
  const E = win(t, k.depth - 0.2, k.way - 0.2, 0.5, 0.6);              // depth + thermal
  const F = win(t, k.way - 0.2, k.person2 - 0.6, 0.6, 0.6);            // obstacle behaviours
  const G = win(t, k.person2 - 0.6, k.unreliable - 0.4, 0.6, 0.6);     // person near, sprayers off
  const H = win(t, k.unreliable - 0.4, k.testing - 0.5, 0.6, 0.6);     // gps lost, pause, alert
  const I = win(t, k.testing - 0.5, 1e9, 0.6, 0.01);                    // needs testing

  /* sensors stage values */
  const imuA = prog(t, k.motion - 0.1, k.motion + 0.6);
  const imuOut = 1 - prog(t, k.ahead - 0.5, k.ahead - 0.1);
  const rock = Math.sin((t - k.motion) * 2.6) * 7 * imuA * (1 - prog(t, k.ahead - 0.2, k.ahead + 0.5));
  const headA = Math.sin((t - k.motion) * 1.4) * 70 * imuA;

  return (
    <AbsoluteFill>
      <Bg t={t} />

      {/* ---------------- A: no driver ---------------- */}
      {A > 0.01 && (
        <AbsoluteFill style={{ opacity: A }}>
          <svg width={1920} height={1080} style={FULL}>
            <SteeringWheel x={960} y={500} s={1.25} rot={Math.sin(t * 1.3) * 5} />
            <path d="M 760 300 L 1160 700" stroke={RED} strokeWidth={26} strokeLinecap="round" strokeDasharray="1 1" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 - prog(t, k.person - 0.35, k.person + 0.25) }} />
          </svg>
          <Title x={960} y={170} text="How does it drive itself?" align="center" size={64} o={prog(t, k.drive - 0.5, k.drive + 0.3)} />
          <Chip x={960} y={870} text="NO DRIVER, NO REMOTE CONTROL" color={RED} size={30} align="center" s={pop(t, k.person - 0.2)} />
        </AbsoluteFill>
      )}

      {/* ---------------- B: map the field once, plan the route ---------------- */}
      {B > 0.01 && (
        <AbsoluteFill style={{ opacity: B }}>
          <svg width={1920} height={1080} style={FULL}>
            <FieldMap t={t} k={k} />
            <Phone x={1560} y={500} s={1.05}
              map={(
                <g transform="translate(-93,-60) scale(0.17) translate(-140,-170)">
                  <rect x={140} y={170} width={1100} height={700} rx={18} fill="#2b1f18" stroke={CYAN} strokeWidth={10} />
                  <path d={routeD} fill="none" stroke={CYAN} strokeWidth={9} style={{ strokeDasharray: 1, strokeDashoffset: 1 - prog(t, k.plans - 0.1, k.drives - 0.2) }} pathLength={1} />
                </g>
              )} />
            <text x={1560} y={600} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} letterSpacing={3} fill={CYAN} opacity={prog(t, k.plans, k.plans + 0.5)}>ROUTE READY</text>
          </svg>
          <Chip x={140} y={110} text="1  MAP THE FIELD ONCE" color={SUN} size={28} s={pop(t, k.map)} />
          <Chip x={760} y={110} text="2  THE ROBOT PLANS THE ROUTE" color={CYAN} size={28} s={pop(t, k.plans)} />
          <Chip x={1240} y={915} text="NEAT PASSES" color={GREEN} size={26} align="right" s={pop(t, k.neat)} />
        </AbsoluteFill>
      )}

      {/* ---------------- C: a motor in every wheel + suspension ---------------- */}
      {C > 0.01 && (
        <AbsoluteFill style={{ opacity: C }}>
          <svg width={1920} height={1080} style={FULL}><Suspension t={t} k={k} /></svg>
          <Chip x={150} y={170} text="AN ELECTRIC MOTOR IN EVERY WHEEL" color={SUN} size={28} s={pop(t, k.electric)} />
          <Chip x={150} y={250} text="FLEXIBLE SUSPENSION" color={AMBER} size={28} s={pop(t, k.flexible)} />
          <Chip x={150} y={330} text="UNEVEN GROUND, STILL LEVEL" color={GREEN} size={28} s={pop(t, k.uneven)} />
        </AbsoluteFill>
      )}

      {/* ---------------- D: robot stage: GPS, motion sensor, LiDAR ---------------- */}
      {D > 0.01 && (
        <AbsoluteFill style={{ opacity: D }}>
          <svg width={1920} height={1080} style={FULL}>
            {/* satellites + RTK correction */}
            {(() => {
              const gps = toStage(230, 150);
              const sats: [number, number][] = [[560, 150], [900, 110], [1260, 170]];
              const ps = prog(t, k.rtk - 0.2, k.rtk + 0.8) * (1 - prog(t, k.motion - 0.3, k.motion + 0.2));
              return (
                <g opacity={ps}>
                  {sats.map(([sx, sy], i) => (
                    <g key={i}>
                      <Satellite x={sx} y={sy + Math.sin(t + i) * 6} s={0.7} rot={-20 + i * 14} />
                      <path d={`M ${sx} ${sy + 28} L ${gps[0]} ${gps[1] - 12}`} stroke={CYAN} strokeWidth={3} strokeDasharray="10 10" strokeDashoffset={-t * 80} opacity={0.8} />
                    </g>
                  ))}
                  {/* ground reference station */}
                  <g opacity={prog(t, k.gps + 0.6, k.gps + 1.4)} transform="translate(1560,630)">
                    <path d="M0 0 V -120 M-30 0 L 0 -120 L 30 0" fill="none" stroke={DIM} strokeWidth={5} />
                    <circle cy={-130} r={10} fill={CYAN} />
                    {[1, 2, 3].map((q) => <path key={q} d={`M ${-14 - q * 14} ${-146 - q * 6} A ${22 + q * 14} ${22 + q * 14} 0 0 1 ${14 + q * 14} ${-146 - q * 6}`} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.9 - q * 0.22 + 0.1 * Math.sin(t * 5 - q)} />)}
                    <path d={`M -10 -130 L ${gps[0] - 1560 + 6} ${gps[1] - 630}`} stroke={CYAN2} strokeWidth={2.5} strokeDasharray="4 12" strokeDashoffset={t * 60} opacity={0.7} />
                  </g>
                  {/* accuracy comparison */}
                  <g transform="translate(1530,330)" opacity={prog(t, k.accurate - 0.3, k.accurate + 0.4)}>
                    <rect x={-190} y={-120} width={380} height={290} rx={16} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
                    <text y={-86} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={3} fill={DIM}>POSITION ERROR</text>
                    <circle cy={30} r={prog(t, k.accurate, k.accurate + 0.7) * 104 * (1 - 0.92 * prog(t, k.cm - 0.2, k.cm + 0.8))} fill={CYAN} opacity={0.18} stroke={CYAN} strokeWidth={4} />
                    <path d="M-120 30 H120 M0 -60 V120" stroke="#2a3a44" strokeWidth={2} />
                    <circle cy={30} r={6} fill={SUN} />
                    <text y={158} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={18} letterSpacing={2} fill={GREEN} opacity={prog(t, k.cm, k.cm + 0.6)}>ABOUT 1 CM</text>
                  </g>
                </g>
              );
            })()}
            {/* the robot, with its new parts */}
            <g transform={`rotate(${rock},${STAGE.x + 500 * STAGE.s},${STAGE.y + 540 * STAGE.s})`}>
              <RobotSide x={STAGE.x} y={STAGE.y} s={STAGE.s} r={pr} wheelRot={t * 40}
                glow={{ gps: pulse(t, k.gps - 0.1, k.gps + 1.8), lidar: pulse(t, k.lidar - 0.1, k.lidar + 1.8), radar: pulse(t, k.radar - 0.1, k.radar + 1.8) }}
                lidarRot={t * 9} batt={0.85} />
            </g>
            {/* motion sensor dials */}
            <Horizon x={1480} y={600} tilt={rock * 2.2} on={pop(t, k.motion) * imuOut} />
            <Heading x={1700} y={600} a={headA} on={pop(t, k.turn - 0.1) * imuOut} />
            {/* what is ahead: objects + lidar points */}
            {(() => {
              const sw = prog(t, k.ahead - 0.1, k.ahead + 0.6);
              const L = toStage(500, 166);
              const objs = [
                { x: 1290, y: 760, kind: "rock" }, { x: 1470, y: 700, kind: "tree" }, { x: 1660, y: 770, kind: "post" },
              ];
              const lid = prog(t, k.lidar - 0.3, k.lidar + 0.5) * (1 - prog(t, k.radar - 0.5, k.radar - 0.1));
              return (
                <g opacity={sw * (1 - prog(t, k.radar - 0.5, k.radar - 0.1))}>
                  <path d="M 1190 840 H 1860" stroke="#2c3d47" strokeWidth={2} strokeDasharray="10 8" />
                  {objs.map((o, i) => (
                    <g key={i} transform={`translate(${o.x},${o.y})`} opacity={prog(t, k.ahead + i * 0.15, k.ahead + 0.5 + i * 0.15)}>
                      {o.kind === "rock" && <path d="M-50 80 L-36 20 L10 -4 L52 30 L58 80 Z" fill="#232c32" stroke={DIM} strokeWidth={4} />}
                      {o.kind === "tree" && <g><path d="M0 80 V10" stroke={DIM} strokeWidth={8} /><circle cy={-20} r={50} fill="#1b2b24" stroke={GREEN} strokeWidth={4} /></g>}
                      {o.kind === "post" && <g><rect x={-9} y={-40} width={18} height={120} fill="#232c32" stroke={DIM} strokeWidth={4} /></g>}
                    </g>
                  ))}
                  {/* a laser fan: rays to each object, rings pulsing outward, points where it hits */}
                  {lid > 0 && objs.map((o, i) => {
                    const hy = o.y + (o.kind === "tree" ? -20 : 10);
                    return <path key={`r${i}`} d={`M ${L[0]} ${L[1]} L ${o.x - 40} ${hy}`} stroke={RED} strokeWidth={2.5} strokeDasharray="6 12" strokeDashoffset={-t * 120} opacity={lid * 0.55} />;
                  })}
                  {lid > 0 && [0, 1, 2].map((q) => {
                    const rr = 160 + ((t * 300 + q * 240) % 720);
                    return <path key={q} d={`M ${L[0] + rr * Math.cos(0.08)} ${L[1] + rr * Math.sin(0.08)} A ${rr} ${rr} 0 0 1 ${L[0] + rr * Math.cos(0.72)} ${L[1] + rr * Math.sin(0.72)}`} fill="none" stroke={RED} strokeWidth={3} opacity={lid * (1 - (rr - 160) / 720) * 0.7} />;
                  })}
                  {lid > 0 && objs.map((o, i) => Array.from({ length: 16 }).map((_, j) => {
                    const a = (j / 15) * Math.PI;
                    const rx = o.kind === "post" ? 11 : 52, ry = o.kind === "post" ? 60 : o.kind === "tree" ? 50 : 40;
                    const cy = o.y + 20 - (o.kind === "tree" ? 40 : 0);
                    const px = o.x - Math.cos(a) * rx * 0.9, py = cy - Math.sin(a) * ry;
                    return <circle key={`${i}-${j}`} cx={px} cy={py} r={4.5} fill={RED} opacity={lid * (0.45 + 0.55 * Math.max(0, Math.sin(t * 5 - j * 0.4 + i)))} />;
                  }))}
                </g>
              );
            })()}
          </svg>
          {/* sensor selector row */}
          <svg width={1920} height={1080} style={FULL}>
            {(() => {
              const items: [string, number, string][] = [["LIDAR", k.lidar, RED], ["RADAR", k.radar, CYAN], ["DEPTH CAMERAS", k.depth, GREEN], ["THERMAL", k.thermal, MAGENTA]];
              const o = prog(t, k.several - 0.3, k.several + 0.4);
              return (
                <g opacity={o} transform="translate(560,125)">
                  <text x={-120} y={9} fontFamily={MONO} fontWeight={700} fontSize={18} letterSpacing={3} fill={DIM}>SEES AHEAD</text>
                  {items.map(([lab, at, col], i) => {
                    const on = t >= at;
                    return (
                      <g key={lab} transform={`translate(${60 + i * 230},0)`}>
                        <rect x={-10} y={-24} width={206} height={46} rx={10} fill="rgba(15,20,24,0.85)" stroke={on ? col : "#34454f"} strokeWidth={3} />
                        <text x={93} y={8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} letterSpacing={2} fill={on ? col : "#5b6e79"}>{lab}</text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}
          </svg>
          <Chip x={150} y={200} text="RTK GPS: WHERE AM I?" color={CYAN} size={26} s={pop(t, k.rtk) * (1 - prog(t, k.motion - 0.4, k.motion - 0.1))} />
          <Chip x={150} y={200} text="MOTION SENSOR" color={SUN} size={26} s={pop(t, k.motion) * imuOut} />
          <Chip x={1480} y={760} text="TILT" color={AMBER} size={22} align="center" s={pop(t, k.tilt - 0.2) * imuOut} />
          <Chip x={1700} y={760} text="TURN" color={CYAN} size={22} align="center" s={pop(t, k.turn - 0.1) * imuOut} />
          <Chip x={1480} y={470} text="LEVEL, TILT AND HEADING" color={DIM} size={18} align="center" s={pop(t, k.motion) * imuOut} />
          <Chip x={1450} y={900} text="LASER LIGHT MEASURES DISTANCE" color={RED} size={24} align="center" s={pop(t, k.laser - 0.3) * (1 - prog(t, k.radar - 0.5, k.radar - 0.1))} />
        </AbsoluteFill>
      )}

      {/* ---------------- R1: radar through dust ---------------- */}
      {R1 > 0.01 && (
        <AbsoluteFill style={{ opacity: R1 }}>
          <FullPhoto file="robot_dust.png" t={t} from={k.radar - 0.3} to={k.depth} z0={1.05} z1={1.12} x0={-20} x1={-70}>
            {[0, 1, 2, 3, 4].map((q) => {
              const rr = ((t * 260 + q * 110) % 550) + 30;
              const a0 = -0.6, a1 = 0.45, cx = 1095, cy = 440;
              return <path key={q} d={`M ${cx + rr * Math.cos(a0)} ${cy + rr * Math.sin(a0)} A ${rr} ${rr} 0 0 1 ${cx + rr * Math.cos(a1)} ${cy + rr * Math.sin(a1)}`} fill="none" stroke={CYAN2} strokeWidth={5} opacity={clamp(1 - rr / 580) * prog(t, k.radar, k.radar + 0.4)} />;
            })}
            <circle cx={1095} cy={440} r={11} fill={CYAN} />
          </FullPhoto>
          <Chip x={960} y={150} text="RADAR WORKS THROUGH DUST AND BAD WEATHER" color={CYAN} size={34} align="center" s={pop(t, k.radar + 0.2)} />
          <Chip x={1530} y={620} text="DUST" color={SUN} size={26} align="center" s={pop(t, k.dust)} />
          <Chip x={1530} y={700} text="BAD WEATHER" color={DIM} size={26} align="center" s={pop(t, k.weather)} />
        </AbsoluteFill>
      )}

      {/* ---------------- E: depth camera + thermal camera ---------------- */}
      {E > 0.01 && (
        <AbsoluteFill style={{ opacity: E }}>
          {/* depth */}
          <div style={{ position: "absolute", inset: 0, opacity: 1 - prog(t, k.thermal - 0.4, k.thermal) }}>
            <Panel x={70} y={150} w={860} h={640} label="NORMAL CAMERA" color={DIM} o={1}>
              <Img src={staticFile("weedbot/field_weedy.png")} style={{ position: "absolute", left: -20, top: 0, width: 900, height: 640, objectFit: "cover" }} />
            </Panel>
            <Panel x={990} y={150} w={860} h={640} label="DEPTH CAMERA" color={GREEN} o={prog(t, k.depth - 0.2, k.depth + 0.5)}>
              <Img src={staticFile("weedbot/field_weedy.png")} style={{ position: "absolute", left: -20, top: 0, width: 900, height: 640, objectFit: "cover", filter: "grayscale(1) contrast(1.6) brightness(0.9)" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#0b2a7a 0%,#1fa0c8 40%,#7dffb0 70%,#ffd84d 100%)", mixBlendMode: "color", opacity: 0.95 }} />
              <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.0) 0, rgba(0,0,0,0.0) 28px, rgba(255,255,255,0.12) 29px, rgba(0,0,0,0) 30px)`, opacity: prog(t, k.shape - 0.3, k.shape + 0.6) }} />
              <div style={{ position: "absolute", left: 0, right: 0, top: ((t - k.depth) * 380) % 640, height: 4, background: GREEN, boxShadow: `0 0 24px ${GREEN}`, opacity: 0.7 }} />
            </Panel>
          </div>
          {/* thermal */}
          <div style={{ position: "absolute", inset: 0, opacity: prog(t, k.thermal - 0.3, k.thermal + 0.3) }}>
            <Panel x={70} y={150} w={860} h={640} label="NORMAL CAMERA" color={DIM} o={1}>
              <Img src={staticFile("weedbot/rabbit_hidden.png")} style={{ position: "absolute", left: -20, top: 0, width: 900, height: 640, objectFit: "cover", filter: "brightness(0.8)" }} />
              <div style={{ position: "absolute", left: 120, bottom: 54, fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 3, color: DIM, background: "rgba(15,20,24,0.7)", padding: "4px 12px", borderRadius: 6, opacity: prog(t, k.heat - 0.5, k.heat) }}>ANYTHING IN THERE?</div>
            </Panel>
            <Panel x={990} y={150} w={860} h={640} label="THERMAL CAMERA (ILLUSTRATION)" color={MAGENTA} o={prog(t, k.thermal - 0.1, k.thermal + 0.5)}>
              <Img src={staticFile("weedbot/rabbit_hidden.png")} style={{ position: "absolute", left: -20, top: 0, width: 900, height: 640, objectFit: "cover", filter: "grayscale(1) contrast(1.3) brightness(0.55)" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#3a0a5a 0%,#12206a 60%,#0a1450 100%)", mixBlendMode: "color", opacity: 0.95 }} />
              {(() => { const hot = prog(t, k.heat - 0.2, k.heat + 0.6); return (
                <div style={{ position: "absolute", left: 175, top: 215, width: 220, height: 270, borderRadius: "50%", background: "radial-gradient(closest-side, #fff7c0 0%, #ffd84d 28%, #ff7a1a 55%, rgba(255,40,120,0.45) 82%, rgba(0,0,0,0) 100%)", mixBlendMode: "screen", filter: "blur(6px)", opacity: hot * (0.85 + 0.15 * Math.sin(t * 6)) }} />
              ); })()}
              {(() => { const s = pop(t, k.animal); return s > 0.01 ? (
                <div style={{ position: "absolute", left: 140, top: 190, width: 300, height: 320, border: `4px solid ${AMBER}`, borderRadius: 12, transform: `scale(${s})`, boxShadow: `0 0 30px ${AMBER}66` }}>
                  <div style={{ position: "absolute", left: -4, top: -44, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: BG, background: AMBER, padding: "4px 12px", borderRadius: 6 }}>ANIMAL</div>
                </div>
              ) : null; })()}
            </Panel>
          </div>
          <Chip x={960} y={880} text="DEPTH CAMERAS SEE THE SHAPE OF THINGS" color={GREEN} size={28} align="center" s={pop(t, k.shape - 0.2) * (1 - prog(t, k.thermal - 0.4, k.thermal))} />
          <Chip x={960} y={880} text="THERMAL SEES HEAT: A PERSON OR AN ANIMAL HIDING IN THE PLANTS" color={MAGENTA} size={26} align="center" s={pop(t, k.heat)} />
        </AbsoluteFill>
      )}

      {/* ---------------- F: slow down / steer around / stop ---------------- */}
      {F > 0.01 && (
        <AbsoluteFill style={{ opacity: F }}>
          <svg width={1920} height={1080} style={FULL}>
            {[0, 1, 2].map((i) => {
              const px = 110 + i * 600, W2 = 540;
              const at = [k.slows, k.steers, k.stops][i];
              const col = [AMBER, CYAN, RED][i];
              const p = prog(t, at - 0.1, at + 1.8, eo);
              const cx = px + W2 / 2;
              const oy = 330;
              // robot
              let rx = cx, ry = lerp(780, 600, 0);
              let sp = 0.55;
              if (i === 0) { ry = lerp(780, 520, p); sp = lerp(0.55, 0.12, prog(t, at, at + 1.6)); }
              if (i === 1) { const q = prog(t, at - 0.1, at + 2.4, eio); ry = lerp(780, 160, q); rx = cx + Math.sin(q * Math.PI) * 150; sp = 0.42; }
              if (i === 2) { ry = lerp(780, 500, prog(t, at - 0.1, at + 0.5, (x) => x)); sp = lerp(0.55, 0, prog(t, at - 0.1, at + 0.5)); }
              if (t < at - 0.1) { ry = lerp(780, 700, prog(t, k.way - 0.2, at)); }
              const drive = i === 0 ? t >= at - 0.1 : i === 1 ? t >= at - 0.1 : true;
              void drive;
              const near = clamp((780 - ry) / 280);
              return (
                <g key={i}>
                  <rect x={px} y={170} width={W2} height={700} rx={16} fill="#2b1f18" stroke="#3b2c22" strokeWidth={3} />
                  {[0, 1, 2, 3, 4].map((r) => <rect key={r} x={px} y={235 + r * 140} width={W2} height={30} fill="#3a291f" opacity={0.7} />)}
                  {/* obstacle */}
                  <g transform={`translate(${cx},${oy})`}>
                    <path d="M-62 40 L-44 -24 L8 -46 L58 -6 L66 40 Z" fill="#232c32" stroke={DIM} strokeWidth={5} />
                    {i === 2 && p > 0.8 && <circle r={96} fill="none" stroke={RED} strokeWidth={4} opacity={0.6 + 0.4 * Math.sin(t * 10)} />}
                  </g>
                  {/* detection arcs in front of the robot */}
                  {[1, 2, 3].map((q) => <path key={q} d={`M ${rx - q * 60} ${ry - 60 - q * 40} A ${q * 80} ${q * 80} 0 0 1 ${rx + q * 60} ${ry - 60 - q * 40}`} fill="none" stroke={col} strokeWidth={3} opacity={0.5 - q * 0.1} />)}
                  {/* the steered path */}
                  {i === 1 && <path d={Array.from({ length: 41 }).map((_, j) => { const q = j / 40; return `${j ? "L" : "M"} ${cx + Math.sin(q * Math.PI) * 150} ${lerp(780, 160, eio(q))}`; }).join(" ")} fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="10 10" opacity={0.6 * prog(t, at - 0.1, at + 0.5)} />}
                  <RobotTop x={rx} y={ry} rot={-90} s={0.8} />
                  {/* speed bar */}
                  <Bar x={px + 20} y={820} w={W2 - 40} v={sp} label="SPEED" color={t >= at - 0.1 ? col : DIM} warn={i === 2 && sp < 0.03} />
                  {i === 2 && sp < 0.03 && (
                    <g transform={`translate(${cx},${ry + 140})`} opacity={prog(t, at + 0.3, at + 0.6)}>
                      <path d="M-26 -62 H26 L62 -26 V26 L26 62 H-26 L-62 26 V-26 Z" fill={RED} stroke="#fff" strokeWidth={4} />
                      <text y={13} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={32} fill="#fff" letterSpacing={2}>STOP</text>
                    </g>
                  )}
                  {void near}
                </g>
              );
            })}
          </svg>
          <Chip x={380} y={120} text="SLOWS DOWN" color={AMBER} size={30} align="center" s={pop(t, k.slows)} />
          <Chip x={980} y={120} text="STEERS AROUND" color={CYAN} size={30} align="center" s={pop(t, k.steers)} />
          <Chip x={1580} y={120} text="STOPS" color={RED} size={30} align="center" s={pop(t, k.stops)} />
          <Chip x={960} y={925} text="SOMETHING IN THE WAY" color={DIM} size={22} align="center" s={pop(t, k.way - 0.3) * (1 - prog(t, k.slows + 0.5, k.slows + 1.0))} />
        </AbsoluteFill>
      )}

      {/* ---------------- G: a person comes close: sprayers off ---------------- */}
      {G > 0.01 && (
        <AbsoluteFill style={{ opacity: G }}>
          {(() => {
            const px = 760, py = 540;
            const walk = prog(t, k.person2 - 0.4, k.close + 0.4, eio);
            const pX = lerp(1560, 1120, walk), pY = lerp(240, 470, walk);
            const dist = Math.hypot(pX - px, pY - py);
            const near = dist < 400;
            const off = prog(t, k.sprayers - 0.1, k.off + 0.3);
            const ringR = 360;
            return (
              <svg width={1920} height={1080} style={FULL}>
                <rect x={100} y={150} width={1720} height={760} rx={18} fill="#2b1f18" />
                {[0, 1, 2, 3, 4].map((r) => <rect key={r} x={100} y={225 + r * 150} width={1720} height={36} fill="#3a291f" opacity={0.8} />)}
                {Array.from({ length: 12 }).map((_, j) => [0, 1, 2, 3, 4].map((r) => <CropTop key={`${j}-${r}`} x={170 + j * 150} y={243 + r * 150} s={0.8} rot={rnd(j * 7 + r) * 60} />))}
                {/* safety ring */}
                <circle cx={px + 100} cy={py} r={ringR} fill={near ? RED : CYAN} opacity={near ? 0.1 + 0.05 * Math.sin(t * 9) : 0.05} />
                <circle cx={px + 100} cy={py} r={ringR} fill="none" stroke={near ? RED : CYAN} strokeWidth={5} strokeDasharray="22 14" strokeDashoffset={-t * 40} opacity={prog(t, k.person2 - 0.6, k.person2 - 0.1)} />
                {/* robot + sprayers */}
                <RobotTop x={px} y={py} rot={0} s={2.4} />
                <rect x={px + 190} y={py - 160} width={16} height={320} rx={6} fill="#10161a" stroke={AMBER} strokeWidth={4} />
                {Array.from({ length: 9 }).map((_, i) => {
                  const ny = py - 140 + i * 35;
                  const on = 1 - off;
                  return (
                    <g key={i}>
                      <circle cx={px + 210} cy={ny} r={9} fill={on > 0.5 ? CYAN : "#10161a"} stroke={on > 0.5 ? CYAN2 : "#4a5d68"} strokeWidth={3} />
                      {on > 0.02 && <path d={`M ${px + 218} ${ny} L ${px + 290 + 20 * Math.sin(t * 9 + i)} ${ny - 10} L ${px + 290 + 20 * Math.sin(t * 9 + i)} ${ny + 10} Z`} fill={CYAN} opacity={0.5 * on} />}
                    </g>
                  );
                })}
                <Person x={pX} y={pY} s={1.5} color={near ? RED : TEXT} o={prog(t, k.person2 - 0.6, k.person2 - 0.1)} />
                {near && <circle cx={pX} cy={pY} r={44 + 8 * Math.sin(t * 9)} fill="none" stroke={RED} strokeWidth={4} opacity={0.8} />}
              </svg>
            );
          })()}
          <Chip x={960} y={100} text="A PERSON OR AN ANIMAL COMES CLOSE" color={TEXT} size={30} align="center" s={pop(t, k.person2 - 0.4)} />
          <Chip x={960} y={942} text="SPRAYERS SWITCH OFF" color={RED} size={34} align="center" s={pop(t, k.sprayers)} />
        </AbsoluteFill>
      )}

      {/* ---------------- H: GPS unreliable / something breaks -> pause + alert ---------------- */}
      {H > 0.01 && (
        <AbsoluteFill style={{ opacity: H }}>
          <svg width={1920} height={1080} style={FULL}>
            {/* gps lost */}
            <g transform="translate(330,340)" opacity={pop(t, k.unreliable - 0.2)}>
              <rect x={-200} y={-190} width={400} height={400} rx={20} fill="#111a20" stroke={RED} strokeWidth={4} />
              <Satellite x={0} y={-60} s={1.0} rot={-20} />
              {[0, 1, 2].map((q) => <path key={q} d={`M ${-30 - q * 24} ${40 + q * 8} A ${40 + q * 24} ${40 + q * 24} 0 0 0 ${30 + q * 24} ${40 + q * 8}`} fill="none" stroke={RED} strokeWidth={5} opacity={(Math.sin(t * 11 + q * 1.5) > 0.2 ? 1 : 0.15)} strokeDasharray="6 8" />)}
              <path d="M-90 -120 L90 100" stroke={RED} strokeWidth={14} strokeLinecap="round" opacity={prog(t, k.unreliable + 0.4, k.unreliable + 0.9)} />
              <text y={178} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={3} fill={RED}>GPS UNRELIABLE</text>
            </g>
            {/* something breaks: cracked gear */}
            <g transform="translate(330,770)" opacity={pop(t, k.breaks - 0.2)}>
              <rect x={-200} y={-120} width={400} height={240} rx={20} fill="#111a20" stroke={RED} strokeWidth={4} />
              <g transform="translate(0,-14)">
                {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={-12} y={-70} width={24} height={26} rx={4} fill="#10161a" stroke={AMBER} strokeWidth={4} transform={`rotate(${i * 36})`} />)}
                <circle r={52} fill="#10161a" stroke={AMBER} strokeWidth={6} /><circle r={20} fill="none" stroke={AMBER} strokeWidth={5} />
                <path d="M 8 -52 L -6 -22 L 12 -6 L -10 24 L 6 52" fill="none" stroke={RED} strokeWidth={7} strokeLinejoin="round" opacity={prog(t, k.breaks, k.breaks + 0.35)} />
              </g>
              <text y={98} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={3} fill={RED}>SOMETHING BREAKS</text>
            </g>
            {/* arrows into the robot */}
            <path d="M 540 340 H 760" stroke={RED} strokeWidth={5} strokeDasharray="14 12" strokeDashoffset={-t * 60} opacity={prog(t, k.unreliable + 0.6, k.unreliable + 1.0)} />
            <path d="M 540 770 H 760" stroke={RED} strokeWidth={5} strokeDasharray="14 12" strokeDashoffset={-t * 60} opacity={prog(t, k.breaks + 0.3, k.breaks + 0.7)} />
            {/* robot pauses */}
            <g transform="translate(920,555)">
              <rect x={-150} y={-160} width={300} height={330} rx={20} fill="rgba(15,20,24,0.75)" stroke="#2a3a44" strokeWidth={3} opacity={0} />
              <RobotTop x={0} y={0} rot={0} s={1.9} />
              {t >= k.pauses && (
                <g transform="translate(0,-170)" opacity={prog(t, k.pauses - 0.1, k.pauses + 0.3)}>
                  <rect x={-34} y={-34} width={68} height={68} rx={16} fill="#1c2a33" stroke={AMBER} strokeWidth={4} />
                  <path d="M-12 -16 V16 M12 -16 V16" stroke={AMBER} strokeWidth={9} strokeLinecap="round" />
                </g>
              )}
            </g>
            {/* alert to the farmer */}
            <path d="M 1100 555 H 1390" stroke={AMBER} strokeWidth={5} strokeDasharray="14 12" strokeDashoffset={-t * 70} opacity={prog(t, k.alerts - 0.5, k.alerts)} />
            <Phone x={1580} y={540} s={1.1} title="Robot paused" body="GPS signal lost" color={RED} card={prog(t, k.alerts, k.alerts + 0.6)} />
          </svg>
          <Chip x={920} y={290} text="THE ROBOT PAUSES" color={AMBER} size={32} align="center" s={pop(t, k.pauses)} />
          <Chip x={1580} y={900} text="AND ALERTS THE FARMER" color={RED} size={28} align="center" s={pop(t, k.alerts)} />
        </AbsoluteFill>
      )}

      {/* ---------------- I: needs a lot of testing ---------------- */}
      {I > 0.01 && (
        <AbsoluteFill style={{ opacity: I }}>
          <svg width={1920} height={1080} style={FULL}>
            {[["OBSTACLE STOP", 0], ["PERSON / ANIMAL SWITCH-OFF", 1], ["GPS LOSS", 2], ["HARDWARE FAULT", 3]].map(([lab, i]) => {
              const a = k.testing - 1.6 + (i as number) * 0.35;
              const o = prog(t, a, a + 0.4);
              return (
                <g key={lab as string} transform={`translate(430,${300 + (i as number) * 110})`} opacity={o}>
                  <rect x={0} y={-36} width={1060} height={80} rx={14} fill="#111a20" stroke="#2a3a44" strokeWidth={3} />
                  <rect x={24} y={-20} width={48} height={48} rx={8} fill="none" stroke={DIM} strokeWidth={5} />
                  <text x={100} y={14} fontFamily={MONO} fontWeight={700} fontSize={34} letterSpacing={3} fill={TEXT}>{lab as string}</text>
                  <text x={1030} y={12} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={3} fill={AMBER}>TO BE TESTED</text>
                </g>
              );
            })}
          </svg>
          <Title x={960} y={150} text="Safety needs a lot of testing" align="center" size={58} o={prog(t, k.testing - 2.0, k.testing - 1.4)} />
          <div style={{ position: "absolute", left: 960, top: 800, transform: `translate(-50%,-50%) rotate(-4deg) scale(${pop(t, k.testing)})`, border: `6px solid ${AMBER}`, color: AMBER, fontFamily: MONO, fontWeight: 700, fontSize: 54, letterSpacing: 8, padding: "10px 36px", borderRadius: 12, background: "rgba(15,20,24,0.85)", boxShadow: `0 0 40px ${AMBER}44`, whiteSpace: "nowrap" }}>BEFORE ANY REAL USE</div>
        </AbsoluteFill>
      )}
      <Tag />
    </AbsoluteFill>
  );
};
