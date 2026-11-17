import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, INK, LINE_END, LINE_START, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Badge, Brackets, CarTop, DetBox, FILL, Glitch, Glyph, Hud, Night, SensorKind, Tag, useT } from "./Parts";

/* ---------- shared transitions ---------- */
/** circle that opens from (x,y) at time `at` */
export const Iris: React.FC<React.PropsWithChildren<{ at: number; x?: number; y?: number; dur?: number }>> = ({ at, x = 540, y = 700, dur = 0.45, children }) => {
  const t = useT();
  const r = prog(t, at, at + dur, eo) * 2300;
  return <AbsoluteFill style={{ clipPath: `circle(${r}px at ${x}px ${y}px)` }}>{children}</AbsoluteFill>;
};
/** slides up from the bottom */
export const SlideUp: React.FC<React.PropsWithChildren<{ at: number; dur?: number }>> = ({ at, dur = 0.4, children }) => {
  const t = useT();
  const y = (1 - prog(t, at, at + dur, eo)) * 1920;
  return <AbsoluteFill style={{ transform: `translateY(${y}px)` }}>{children}</AbsoluteFill>;
};
/** cyan scan line that wipes top->bottom, revealing children below it */
export const ScanWipe: React.FC<React.PropsWithChildren<{ at: number; dur?: number }>> = ({ at, dur = 0.5, children }) => {
  const t = useT();
  const y = prog(t, at, at + dur, eio) * 1940;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 ${1920 - y}px 0)` }}>{children}</AbsoluteFill>
      {y > 0 && y < 1935 && <div style={{ position: "absolute", left: 0, top: y - 4, width: 1080, height: 8, background: CYAN, boxShadow: `0 0 40px 12px ${CYAN}` }} />}
    </AbsoluteFill>
  );
};

const Photo: React.FC<{ file: string; scale?: number; ox?: number; oy?: number; style?: React.CSSProperties }> = ({ file, scale = 1, ox = 540, oy = 960, style }) => (
  <div style={{ ...FILL, transform: `scale(${scale})`, transformOrigin: `${ox}px ${oy}px`, ...style }}>
    <Img src={staticFile(`selfdriving/${file}`)} style={{ position: "absolute", left: -100, top: 0, width: 1280, height: 1920 }} />
  </div>
);

/* ===================== 1. Hook: hologram X-ray cover, scanner band shows the real car, ERROR glitch ===================== */
// where the car sits in the cover pictures (screen px) — tuned to the generated image
export const COVER = { car: { x: 60, y: 400, w: 980, h: 640 }, labels: [
  { text: "LiDAR", x: 470, y: 462, lx: 250, ly: 300 },
  { text: "CAMERA", x: 560, y: 560, lx: 830, ly: 300 },
  { text: "RADAR", x: 700, y: 830, lx: 850, ly: 1140 },
  { text: "ULTRASONIC", x: 430, y: 950, lx: 250, ly: 1140 },
] };
export const HOOK_MISTAKE = () => wordAt(1, "mistake");
export const S1Hook: React.FC = () => {
  const t = useT();
  const mk = HOOK_MISTAKE();
  const out0 = LINE_START(2) - 0.35;
  const zoom = 1.0 + 0.07 * prog(t, 0, out0, lin) + 2.4 * prog(t, out0, out0 + 0.5, (x) => x * x * x);
  const { car } = COVER;
  const ox = car.x + car.w / 2, oy = car.y + car.h / 2;
  // scanner band: real photo inside a moving band
  const bandY = lerp(-300, 2000, prog(t, 0.25, 2.1, eio));
  const glitch = t < mk ? 0 : Math.max(0.25 * (1 - prog(t, mk + 0.9, out0, lin)), 1 - prog(t, mk, mk + 0.45, eo));
  const err = t >= mk;
  const lock = 1;   // cover frame: already locked on
  const boxC = err ? RED : CYAN;
  return (
    <AbsoluteFill style={{ background: "#020210", opacity: 1 - prog(t, out0 + 0.3, out0 + 0.5, lin) }}>
      <Glitch k={glitch}>
        <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${ox}px ${oy}px` }}>
          <Photo file="cover_holo.png" />
          {/* the real photo, only inside the scanner band */}
          <AbsoluteFill style={{ clipPath: `inset(${clamp(bandY, 0, 1920)}px 0 ${clamp(1920 - bandY - 260, 0, 1920)}px 0)` }}>
            <Photo file="cover_real.png" />
          </AbsoluteFill>
          {bandY > -260 && bandY < 1920 && <>
            <div style={{ position: "absolute", left: 0, top: bandY, width: 1080, height: 5, background: CYAN, boxShadow: `0 0 30px 8px ${CYAN}` }} />
            <div style={{ position: "absolute", left: 0, top: bandY + 255, width: 1080, height: 5, background: CYAN, boxShadow: `0 0 30px 8px ${CYAN}` }} />
          </>}
          <svg width={1080} height={1920} style={FILL}>
            {/* target box locks onto the car */}
            <Brackets x={car.x - 120 * (1 - lock)} y={car.y - 120 * (1 - lock)} w={car.w + 240 * (1 - lock)} h={car.h + 240 * (1 - lock)} color={boxC} len={60} sw={9} o={lock} />
            {/* sensor labels with leader lines */}
            {COVER.labels.map((l, i) => {
              const s = 1 + 0.12 * Math.sin(Math.PI * prog(t, 0.5 + i * 0.22, 0.8 + i * 0.22, lin));
              const k = clamp(s);
              return (
                <g key={i} opacity={err ? 0.35 : 1}>
                  <circle cx={l.x} cy={l.y} r={12 * k} fill={CYAN} />
                  <circle cx={l.x} cy={l.y} r={26 * k} fill="none" stroke={CYAN} strokeWidth={4} opacity={0.7} />
                  <line x1={l.x} y1={l.y} x2={lerp(l.x, l.lx, k)} y2={lerp(l.y, l.ly, k)} stroke={CYAN} strokeWidth={4} />
                  <g transform={`translate(${l.lx},${l.ly}) scale(${s})`}>
                    <rect x={-l.text.length * 13 - 16} y={-28} width={l.text.length * 26 + 32} height={52} rx={6} fill="rgba(7,6,26,0.82)" stroke={CYAN} strokeWidth={4} />
                    <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} fill={CYAN}>{l.text}</text>
                  </g>
                </g>
              );
            })}
          </svg>
        </AbsoluteFill>
        {/* red alarm wash */}
        {err && <AbsoluteFill style={{ background: RED, opacity: 0.22 * (0.6 + 0.4 * Math.sin(t * 18)) * (1 - prog(t, mk + 1.2, out0, lin) * 0.5), mixBlendMode: "screen" }} />}
      </Glitch>
      {/* fixed HUD */}
      <svg width={1080} height={1920} style={FILL}>
        <Brackets x={40} y={60} w={1000} h={1800} color={err ? RED : CYAN} len={80} sw={7} o={0.9} />
      </svg>
      <Hud x={80} y={92} text={err ? "● ERROR" : "● AUTONOMOUS"} color={err ? RED : CYAN} o={0.5 + 0.5 * (Math.floor(t * 3) % 2)} />
      <Hud x={1000} y={92} align="right" text={`${(12.4 + t * 1.7).toFixed(1)} m/s`} />
      <Hud x={80} y={1250} text={err ? "PATH CONFIDENCE  12%" : "SENSORS  6/6 ONLINE"} color={err ? RED : CYAN} o={1} size={28} />
      {err && <Tag x={540} y={230} text="⚠ MISTAKE" fill={RED} color={WHITE} size={64} s={pop(t, mk)} rot={-3} />}
    </AbsoluteFill>
  );
};

/* ===================== 2. Not one sensor — a team ===================== */
export const TEAM: { kind: SensorKind; label: string; a: number }[] = [
  { kind: "camera", label: "CAMERA", a: -90 },
  { kind: "lidar", label: "LiDAR", a: -30 },
  { kind: "radar", label: "RADAR", a: 30 },
  { kind: "ultra", label: "ULTRASONIC", a: 90 },
  { kind: "gps", label: "GPS + MAP", a: 150 },
  { kind: "imu", label: "MOTION", a: 210 },
];
export const TEAM_C = { x: 540, y: 690, r: 370 };
export const teamTimes = () => { const at = wordAt(2, "team"); return TEAM.map((_, i) => (i === 0 ? wordAt(2, "one") : at + (i - 1) * 0.12)); };
export const S2Team: React.FC = () => {
  const t = useT();
  const st = LINE_START(2);
  const seeAt = wordAt(2, "see");
  const times = teamTimes();
  const carS = pop(t, st - 0.1);
  const ring = prog(t, seeAt, seeAt + 0.9, eo);
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        {/* "how does it see" pulse */}
        {t > seeAt && <circle cx={TEAM_C.x} cy={TEAM_C.y} r={120 + 420 * ring} fill="none" stroke={CYAN} strokeWidth={10 * (1 - ring)} opacity={1 - ring} />}
        {/* links */}
        {TEAM.map((m, i) => {
          const s = clamp(pop(t, times[i]));
          const r = (m.a * Math.PI) / 180;
          const bx = TEAM_C.x + Math.cos(r) * TEAM_C.r, by = TEAM_C.y + Math.sin(r) * TEAM_C.r;
          return s > 0.01 ? <line key={i} x1={TEAM_C.x} y1={TEAM_C.y} x2={lerp(TEAM_C.x, bx, s)} y2={lerp(TEAM_C.y, by, s)} stroke={CYAN} strokeWidth={5} strokeDasharray="14 14" strokeDashoffset={-t * 60} opacity={0.7} /> : null;
        })}
        <CarTop x={TEAM_C.x} y={TEAM_C.y} s={1.25 * carS} glow={prog(t, times[1], times[1] + 0.4)} />
        {TEAM.map((m, i) => {
          const s = pop(t, times[i]);
          const r = (m.a * Math.PI) / 180;
          const k = clamp(s);
          const bx = lerp(TEAM_C.x, TEAM_C.x + Math.cos(r) * TEAM_C.r, k), by = lerp(TEAM_C.y, TEAM_C.y + Math.sin(r) * TEAM_C.r, k);
          return <Badge key={i} x={bx} y={by} kind={m.kind} label={m.label} s={s * 0.95} />;
        })}
      </svg>
      {/* "NOT ONE" strike on the lone camera, before the team arrives */}
      <Tag x={540} y={170} text="NOT ONE SENSOR…" s={pop(t, wordAt(2, "not")) * (1 - prog(t, times[1] - 0.1, times[1] + 0.1, lin))} fill={ORANGE} size={50} />
      <Tag x={540} y={170} text="A TEAM" s={pop(t, times[1])} fill={CYAN} size={64} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 3. Cameras: what the camera sees, detection boxes, no distance, struggles in the dark ===================== */
const VP = { x: 540, y: 560 };
export const camTimes = () => ({
  cars: wordAt(3, "cars"), people: wordAt(3, "people"), lanes: wordAt(3, "lanes"), lights: wordAt(3, "traffic"), signs: wordAt(3, "signs"),
  dist: wordAt(3, "distance"), dark: wordAt(3, "dark"),
});
export const S3Camera: React.FC = () => {
  const t = useT();
  const c = camTimes();
  const dark = prog(t, c.dark - 0.35, c.dark + 0.5, eio);
  const dash = (t * 1.6) % 1;
  const flick = dark > 0.3 ? (rnd(Math.floor(t * 12)) > 0.45 ? 1 : 0.15) : 1;
  const boxS = (at: number) => pop(t, at) * (dark > 0.5 ? flick * (1 - dark * 0.6) : 1);
  return (
    <AbsoluteFill>
      <Night grid={0} />
      {/* camera frame */}
      <div style={{ position: "absolute", left: 40, top: 120, width: 1000, height: 1150, borderRadius: 36, overflow: "hidden", border: `8px solid ${INK}`, boxShadow: `0 0 0 4px ${CYAN}, 12px 14px 0 ${INK}` }}>
        <svg width={1000} height={1150} viewBox="40 120 1000 1150" style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b2f86" /><stop offset="1" stopColor="#f08a5d" /></linearGradient>
          </defs>
          <rect x={40} y={120} width={1000} height={VP.y - 120} fill="url(#sky)" />
          {/* city */}
          {Array.from({ length: 12 }).map((_, i) => { const w = 60 + rnd(i) * 70, h = 80 + rnd(i + 20) * 200, x = 40 + i * 86; return <rect key={i} x={x} y={VP.y - h} width={w} height={h} fill={NIGHT3} stroke={INK} strokeWidth={4} />; })}
          {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={60 + rnd(i + 3) * 960} y={VP.y - 30 - rnd(i + 9) * 170} width={10} height={14} fill="#ffd27a" opacity={0.8} />)}
          <rect x={40} y={VP.y} width={1000} height={720} fill="#2b2a3c" />
          {/* sidewalks */}
          <path d={`M 40 ${VP.y + 30} L ${VP.x - 70} ${VP.y} L 120 1270 L 40 1270 Z`} fill="#4a4760" stroke={INK} strokeWidth={4} />
          <path d={`M 1040 ${VP.y + 30} L ${VP.x + 70} ${VP.y} L 960 1270 L 1040 1270 Z`} fill="#4a4760" stroke={INK} strokeWidth={4} />
          {/* lanes */}
          {[-1, 1].map((sd) => <line key={sd} x1={VP.x + sd * 55} y1={VP.y} x2={540 + sd * 400} y2={1270} stroke={WHITE} strokeWidth={8} />)}
          {Array.from({ length: 6 }).map((_, i) => {
            const k0 = (i + dash) / 6, k1 = (i + dash + 0.45) / 6;
            const y0 = VP.y + Math.pow(k0, 2.2) * 710, y1 = VP.y + Math.pow(k1, 2.2) * 710;
            return <line key={i} x1={540} y1={y0} x2={540} y2={y1} stroke="#ffd34d" strokeWidth={4 + 16 * k1} />;
          })}
          {/* lane highlight */}
          {[-1, 1].map((sd) => <line key={sd} x1={VP.x + sd * 55} y1={VP.y} x2={540 + sd * 400} y2={1270} stroke={CYAN} strokeWidth={14} opacity={clamp(pop(t, c.lanes)) * 0.85 * flick} />)}
          {/* car ahead (rear view) */}
          <g transform="translate(540,760)">
            <rect x={-110} y={-80} width={220} height={140} rx={26} fill="#d8dbef" stroke={INK} strokeWidth={7} />
            <rect x={-80} y={-118} width={160} height={52} rx={18} fill="#5a6fb0" stroke={INK} strokeWidth={6} />
            {[-1, 1].map((sd) => <rect key={sd} x={sd * 80 - 22} y={-36} width={44} height={22} rx={6} fill="#ff3048" stroke={INK} strokeWidth={4} />)}
            <rect x={-40} y={0} width={80} height={24} rx={4} fill={WHITE} stroke={INK} strokeWidth={4} />
            {[-1, 1].map((sd) => <rect key={sd} x={sd * 82 - 18} y={56} width={36} height={26} rx={6} fill={INK} />)}
          </g>
          {/* person on the left */}
          <g transform="translate(250,790)" stroke={INK} strokeWidth={7} strokeLinecap="round">
            <circle cx={0} cy={-150} r={24} fill="#f2c9a0" />
            <path d="M 0 -126 L 0 -50" stroke="#ff8c32" strokeWidth={30} />
            <path d={`M 0 -50 L ${-18 + 8 * Math.sin(t * 6)} 20 M 0 -50 L ${18 - 8 * Math.sin(t * 6)} 20`} strokeWidth={12} />
            <path d="M 0 -110 L -24 -70 M 0 -110 L 24 -72" strokeWidth={10} />
          </g>
          {/* traffic light */}
          <g transform="translate(860,300)">
            <line x1={0} y1={60} x2={0} y2={330} stroke={INK} strokeWidth={14} />
            <rect x={-36} y={-70} width={72} height={160} rx={14} fill={NIGHT} stroke={INK} strokeWidth={6} />
            {["#ff3048", "#ffbf3a", "#4dff9a"].map((col, i) => <circle key={i} cx={0} cy={-38 + i * 48} r={17} fill={col} opacity={i === 0 ? 1 : 0.25} />)}
          </g>
          {/* speed sign */}
          <g transform="translate(150,430)">
            <line x1={0} y1={40} x2={0} y2={230} stroke={INK} strokeWidth={12} />
            <circle cx={0} cy={0} r={46} fill={WHITE} stroke="#e8303f" strokeWidth={12} />
            <text x={0} y={14} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={40} fill={INK}>30</text>
          </g>
          {/* darkness */}
          <rect x={40} y={120} width={1000} height={1150} fill="#020210" opacity={dark * 0.82} />
          {dark > 0 && Array.from({ length: 140 }).map((_, i) => <rect key={i} x={40 + rnd(i + Math.floor(t * 15) * 3) * 1000} y={120 + rnd(i * 7 + Math.floor(t * 15)) * 1150} width={6} height={6} fill={WHITE} opacity={0.35 * dark} />)}
          {/* detection boxes */}
          <DetBox x={420} y={630} w={240} h={220} label="CAR" s={boxS(c.cars)} />
          <DetBox x={200} y={620} w={110} h={200} label="PERSON" s={boxS(c.people)} color={ORANGE} />
          <DetBox x={810} y={215} w={100} h={180} label="LIGHT" s={boxS(c.lights)} />
          <DetBox x={92} y={372} w={116} h={116} label="SIGN" s={boxS(c.signs)} />
          {/* distance unknown */}
          {t > c.dist && (
            <g transform={`translate(540,${600}) scale(${pop(t, c.dist)})`} opacity={1 - dark * 0.4}>
              <line x1={0} y1={360} x2={0} y2={40} stroke={ORANGE} strokeWidth={6} strokeDasharray="16 12" />
            </g>
          )}
        </svg>
        <Hud x={30} y={22} text={`● CAM 01`} color={RED} o={0.5 + 0.5 * (Math.floor(t * 2) % 2)} />
        <Hud x={960} y={22} align="right" text={dark > 0.4 ? "LOW LIGHT" : "1920×1080"} color={dark > 0.4 ? ORANGE : CYAN} />
      </div>
      <Tag x={540} y={590} text="DISTANCE: ??" s={pop(t, c.dist) * (1 - dark * 0.3)} fill={ORANGE} size={54} rot={-3} />
      <Tag x={540} y={1180} text="EYES" fill={CYAN} size={50} s={pop(t, LINE_START(3) + 0.25) * (1 - prog(t, c.cars - 0.2, c.cars, lin))} />
    </AbsoluteFill>
  );
};

/* ===================== 4. LiDAR: 360° laser sweep, point cloud, exact distances, works at night ===================== */
const PL = { top: 120, cx: 540, cy: 540, rot: 50, persp: 1500 };
const CAR = { x: 540, y: 600 };
type Obj = { kind: "car" | "person" | "tree" | "wall"; x: number; y: number; r?: number; w?: number; h?: number };
const OBJS: Obj[] = [
  { kind: "car", x: 330, y: 180, w: 120, h: 230 },
  { kind: "car", x: 760, y: 60, w: 120, h: 230 },
  { kind: "car", x: 540, y: 1000, w: 120, h: 230 },
  { kind: "person", x: 860, y: 640, r: 26 },
  { kind: "person", x: 210, y: 820, r: 26 },
  { kind: "tree", x: 140, y: 420, r: 52 },
  { kind: "tree", x: 950, y: 960, r: 52 },
  { kind: "wall", x: 60, y: -100, w: 0, h: 1300 },
  { kind: "wall", x: 1020, y: -100, w: 0, h: 1300 },
];
type P = { x: number; y: number; a: number; d: number };
const POINTS: P[] = (() => {
  const pts: { x: number; y: number }[] = [];
  OBJS.forEach((o, oi) => {
    if (o.kind === "car") {
      const w = o.w!, h = o.h!;
      for (let k = 0; k < 2 * (w + h); k += 13) {
        let x, y;
        if (k < w) { x = o.x - w / 2 + k; y = o.y - h / 2; } else if (k < w + h) { x = o.x + w / 2; y = o.y - h / 2 + (k - w); } else if (k < 2 * w + h) { x = o.x + w / 2 - (k - w - h); y = o.y + h / 2; } else { x = o.x - w / 2; y = o.y + h / 2 - (k - 2 * w - h); }
        pts.push({ x: x + (rnd(k + oi) - 0.5) * 5, y: y + (rnd(k * 3 + oi) - 0.5) * 5 });
      }
    } else if (o.kind === "wall") {
      for (let k = 0; k < o.h!; k += 16) pts.push({ x: o.x + (rnd(k) - 0.5) * 10, y: o.y + k });
    } else {
      const n = o.kind === "tree" ? 30 : 14;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; const rr = o.r! * (0.7 + rnd(k + oi) * 0.4); pts.push({ x: o.x + Math.cos(a) * rr, y: o.y + Math.sin(a) * rr }); }
    }
  });
  // ground rings
  for (let ring = 1; ring <= 5; ring++) for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2; pts.push({ x: CAR.x + Math.cos(a) * ring * 105, y: CAR.y + Math.sin(a) * ring * 105 }); }
  return pts.map((p) => {
    let a = Math.atan2(p.y - CAR.y, p.x - CAR.x) + Math.PI / 2; // 0 = straight ahead
    a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return { ...p, a, d: Math.hypot(p.x - CAR.x, p.y - CAR.y) };
  });
})();
/** where a point of the tilted plane lands on screen */
const proj = (x: number, y: number) => {
  const a = (PL.rot * Math.PI) / 180;
  const yy = y - PL.cy;
  const y2 = yy * Math.cos(a), z2 = yy * Math.sin(a);
  const f = PL.persp / (PL.persp + z2);
  return { x: PL.cx + (x - PL.cx) * f, y: PL.top + PL.cy + y2 * f };
};
export const LIDAR_TAGS = [
  { obj: 0, text: "6.1 m", word: "exactly" },
  { obj: 3, text: "3.4 m", word: "far" },
  { obj: 1, text: "12.8 m", word: "everything" },
];
export const lidarStart = () => LINE_START(4) + 0.15;
export const S4Lidar: React.FC = () => {
  const t = useT();
  const st = lidarStart();
  const night = prog(t, wordAt(4, "night") - 0.3, wordAt(4, "night") + 0.4);
  const SPIN = 1.15;
  const sweep = Math.max(0, (t - st) / SPIN) * Math.PI * 2;  // total angle swept
  const beamA = sweep % (Math.PI * 2);
  const outline = 0.55 * (1 - night);
  return (
    <AbsoluteFill>
      <Night grid={0} glow="rgba(46,196,241,0.06)" />
      <div style={{ position: "absolute", left: 0, top: PL.top, width: 1080, height: 1080, transform: `perspective(${PL.persp}px) rotateX(${PL.rot}deg)`, transformOrigin: "540px 540px" }}>
        <svg width={1080} height={1200} viewBox="0 -60 1080 1200" style={{ position: "absolute", left: 0, top: -60, overflow: "visible" }}>
          {/* road */}
          <rect x={250} y={-400} width={580} height={1900} fill="#1f1d4a" opacity={1 - night * 0.7} />
          {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={535} y={-400 + i * 160 + ((t * 300) % 160)} width={10} height={80} fill={WHITE} opacity={0.4 * (1 - night)} />)}
          {/* plain objects (fade at night) */}
          {OBJS.map((o, i) => o.kind === "car" ? <CarTop key={i} x={o.x} y={o.y} s={0.95} body="#8f93b8" dome={false} /> : o.kind === "wall" ? null : (
            <circle key={i} cx={o.x} cy={o.y} r={o.r} fill={o.kind === "tree" ? "#2f6b5a" : ORANGE} stroke={INK} strokeWidth={6} />
          )).map((el, i) => <g key={i} opacity={outline}>{el}</g>)}
          {/* beam */}
          {t > st && (
            <g transform={`translate(${CAR.x},${CAR.y}) rotate(${(beamA * 180) / Math.PI - 90})`}>
              <path d="M 0 0 L 900 -110 A 900 900 0 0 1 900 110 Z" fill="url(#beamG)" />
              <line x1={0} y1={0} x2={900} y2={0} stroke={CYAN} strokeWidth={5} opacity={0.9} />
            </g>
          )}
          <defs>
            <radialGradient id="beamG" cx="0" cy="0" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={CYAN} stopOpacity="0.5" /><stop offset="1" stopColor={CYAN} stopOpacity="0" /></radialGradient>
          </defs>
          {/* point cloud */}
          {POINTS.map((p, i) => {
            if (t < st) return null;
            const passed = sweep >= p.a;
            if (!passed) return null;
            const since = ((beamA - p.a) + Math.PI * 2) % (Math.PI * 2);  // angle since the beam last passed
            const fresh = 1 - clamp(since / 1.2);
            const col = p.d < 300 ? ORANGE : p.d < 520 ? "#ffd34d" : CYAN;
            return <circle key={i} cx={p.x} cy={p.y} r={4.5 + 4 * fresh} fill={col} opacity={0.55 + 0.45 * fresh} />;
          })}
          <CarTop x={CAR.x} y={CAR.y} s={1.05} glow={1} />
        </svg>
      </div>
      {/* distance lines + tags drawn flat on top */}
      <svg width={1080} height={1920} style={FILL}>
        {LIDAR_TAGS.map((g, i) => {
          const at = wordAt(4, g.word);
          const s = clamp(prog(t, at, at + 0.35, eo));
          if (s <= 0) return null;
          const o = OBJS[g.obj];
          const a = proj(CAR.x, CAR.y), b = proj(o.x, o.y);
          return <line key={i} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, s)} y2={lerp(a.y, b.y, s)} stroke={WHITE} strokeWidth={5} strokeDasharray="12 10" />;
        })}
      </svg>
      {LIDAR_TAGS.map((g, i) => {
        const o = OBJS[g.obj];
        const b = proj(o.x, o.y);
        return <Tag key={i} x={b.x} y={b.y - 70} text={g.text} s={pop(t, wordAt(4, g.word) + 0.25)} fill={WHITE} mono size={40} />;
      })}
      <Hud x={80} y={110} text={`LiDAR  360°  ${Math.floor(clamp((t - st) * 0.9) * 100)}%`} />
      <Tag x={540} y={1210} text="☾ NIGHT: STILL SEES" fill={CYAN} size={46} s={pop(t, wordAt(4, "night") + 0.1)} />
    </AbsoluteFill>
  );
};

/* ===================== 5. Radar: radio waves, far ahead + speed, through rain and fog ===================== */
export const radarPings = () => { const a = LINE_START(5); const out: number[] = []; for (let x = a + 0.1; x < LINE_END(5) + 0.2; x += 0.62) out.push(x); return out; };
export const S5Radar: React.FC = () => {
  const t = useT();
  const pings = radarPings();
  const rainK = prog(t, wordAt(5, "rain") - 0.6, wordAt(5, "rain") + 0.2);
  const fogK = prog(t, wordAt(5, "fog") - 0.4, wordAt(5, "fog") + 0.4);
  const farAt = wordAt(5, "far"), spdAt = wordAt(5, "speed");
  const me = { x: 540, y: 1060 }, them = { x: 540, y: 330 + Math.sin(t * 1.3) * 10 };
  const dash = (t * 420) % 180;
  return (
    <AbsoluteFill>
      <Night grid={0.04} />
      <svg width={1080} height={1920} style={FILL}>
        <rect x={280} y={0} width={520} height={1300} fill="#1f1d4a" />
        <line x1={280} y1={0} x2={280} y2={1300} stroke={WHITE} strokeWidth={6} opacity={0.5} />
        <line x1={800} y1={0} x2={800} y2={1300} stroke={WHITE} strokeWidth={6} opacity={0.5} />
        {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={535} y={-180 + i * 180 + dash} width={10} height={90} fill={WHITE} opacity={0.5} />)}
        <CarTop x={them.x} y={them.y} s={0.9} body="#c9cce6" dome={false} brake={1} />
        {/* outgoing waves (cyan) and echoes (orange) */}
        {pings.map((p, i) => {
          const k = (t - p) / 0.75;
          if (k < 0 || k > 1.6) return null;
          const r = 60 + k * 650;
          const echo = (t - p - 0.55) / 0.6;
          return (
            <g key={i}>
              {k <= 1 && <path d={`M ${me.x - r * Math.sin(0.55)} ${me.y - 110 - r * Math.cos(0.55)} A ${r} ${r} 0 0 1 ${me.x + r * Math.sin(0.55)} ${me.y - 110 - r * Math.cos(0.55)}`} fill="none" stroke={CYAN} strokeWidth={10 * (1 - k) + 3} opacity={1 - k * 0.7} />}
              {echo > 0 && echo < 1 && (() => { const er = 40 + echo * 560; return <path d={`M ${them.x - er * Math.sin(0.4)} ${them.y + 110 + er * Math.cos(0.4)} A ${er} ${er} 0 0 0 ${them.x + er * Math.sin(0.4)} ${them.y + 110 + er * Math.cos(0.4)}`} fill="none" stroke={ORANGE} strokeWidth={8 * (1 - echo) + 2} opacity={1 - echo} />; })()}
            </g>
          );
        })}
        <CarTop x={me.x} y={me.y} s={1.05} glow={0.6} />
        {t > farAt && <Brackets x={them.x - 95} y={them.y - 150} w={190} h={300} color={ORANGE} len={36} sw={8} o={clamp(pop(t, farAt))} />}
      </svg>
      {/* rain */}
      <svg width={1080} height={1920} style={{ ...FILL, opacity: rainK }}>
        {Array.from({ length: 110 }).map((_, i) => {
          const x0 = rnd(i) * 1300 - 110, sp = 1700 + rnd(i + 5) * 700;
          const y = ((rnd(i + 9) * 1920 + t * sp) % 2100) - 100;
          return <line key={i} x1={x0 - y * 0.18} y1={y} x2={x0 - y * 0.18 - 14} y2={y + 60} stroke="#9fd8ff" strokeWidth={4} opacity={0.55} />;
        })}
      </svg>
      {/* fog */}
      <AbsoluteFill style={{ opacity: fogK * 0.85, background: "linear-gradient(180deg, rgba(200,205,235,0.9) 0%, rgba(200,205,235,0.55) 45%, rgba(200,205,235,0) 75%)" }} />
      <Tag x={760} y={170} text="62 m AHEAD" s={pop(t, farAt + 0.1)} fill={WHITE} mono size={42} />
      <Tag x={360} y={500} text="SPEED 48 km/h" s={pop(t, spdAt + 0.05)} fill={ORANGE} mono size={42} rot={-2} />
      {/* still sees through rain + fog */}
      <Tag x={540} y={1210} text="RAIN ✓  FOG ✓" s={pop(t, wordAt(5, "fog") + 0.35)} fill={CYAN} size={48} />
    </AbsoluteFill>
  );
};

/* ===================== 6. Ultrasonic: reversing to a wall, ripples, beeps ===================== */
export const parkBeeps = () => {
  const a = LINE_START(6) + 0.2, b = LINE_END(6) + 0.35;
  const out: number[] = []; let x = a;
  while (x < b) { out.push(x); const k = (x - a) / (b - a); x += lerp(0.42, 0.11, k); }
  return out;
};
export const S6Ultra: React.FC = () => {
  const t = useT();
  const a = LINE_START(6) - 0.2, b = LINE_END(6) + 0.3;
  const k = prog(t, a, b, eio);
  const carY = lerp(560, 840, k);
  const rear = carY + 1.15 * 122;
  const wallY = 1110;
  const gap = wallY - rear;
  const meters = (gap / 300) * 1.5;
  const near = 1 - clamp((gap - 30) / 300);
  const col = near > 0.7 ? RED : near > 0.4 ? ORANGE : "#4dff9a";
  return (
    <AbsoluteFill>
      <Night grid={0.05} />
      <svg width={1080} height={1920} style={FILL}>
        {/* parking lines */}
        {[300, 780].map((x) => <line key={x} x1={x} y1={420} x2={x} y2={wallY} stroke={WHITE} strokeWidth={8} opacity={0.6} />)}
        {/* wall */}
        <defs><clipPath id="wallClip"><rect x={160} y={wallY} width={760} height={110} /></clipPath></defs>
        <rect x={160} y={wallY} width={760} height={110} fill="#6b4a5a" />
        <g clipPath="url(#wallClip)">{Array.from({ length: 2 }).map((_, r) => Array.from({ length: 10 }).map((__, c) => <rect key={`${r}-${c}`} x={160 + c * 95 - (r % 2) * 47} y={wallY + r * 55} width={95} height={55} fill="none" stroke={INK} strokeWidth={4} opacity={0.6} />))}</g>
        <rect x={160} y={wallY} width={760} height={110} fill="none" stroke={INK} strokeWidth={8} />
        {/* ripples from four rear sensors */}
        {[-48, -16, 16, 48].map((dx, si) => Array.from({ length: 4 }).map((_, ri) => {
          const ph = ((t * 1.6 + ri * 0.25 + si * 0.07) % 1);
          const r = 10 + ph * Math.max(30, gap);
          return t > a ? <path key={`${si}-${ri}`} d={`M ${540 + dx * 1.15 - r * 0.7} ${rear + r * 0.7} A ${r} ${r} 0 0 0 ${540 + dx * 1.15 + r * 0.7} ${rear + r * 0.7}`} fill="none" stroke={col} strokeWidth={5} opacity={(1 - ph) * 0.8} /> : null;
        }))}
        <CarTop x={540} y={carY} s={1.15} brake={1} />
        {/* distance meter */}
        <g transform="translate(940,560)">
          <rect x={-34} y={0} width={68} height={480} rx={34} fill={NIGHT2} stroke={INK} strokeWidth={6} />
          {Array.from({ length: 8 }).map((_, i) => { const on = i < Math.round(near * 8); const c2 = i > 5 ? RED : i > 2 ? ORANGE : "#4dff9a"; return <rect key={i} x={-22} y={430 - i * 56} width={44} height={44} rx={10} fill={on ? c2 : "#2a2860"} />; })}
        </g>
      </svg>
      <Tag x={720} y={wallY - 70} text={`${Math.max(0.3, meters).toFixed(1)} m`} s={pop(t, wordAt(6, "close"))} fill={col === RED ? RED : WHITE} color={col === RED ? WHITE : INK} mono size={46} />
      <Tag x={540} y={300} text="VERY CLOSE" fill={ORANGE} size={54} s={pop(t, wordAt(6, "close") + 0.05) * (1 - prog(t, wordAt(6, "wall") - 0.1, wordAt(6, "wall"), lin))} rot={-2} />
      <Tag x={540} y={300} text="PARKING" fill={CYAN} size={54} s={pop(t, wordAt(6, "parking"))} rot={2} />
    </AbsoluteFill>
  );
};

/* ===================== 7. GPS + map + motion sensor ===================== */
const ROUTE: [number, number][] = [[200, 1180], [200, 860], [470, 860], [470, 560], [820, 560], [820, 260]];
const routeAt = (k: number) => {
  const segs = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = clamp(k) * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) { const a = ROUTE[i], b = ROUTE[i + 1]; const u = d / segs[i]; return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 90 }; }
    d -= segs[i];
  }
  const l = ROUTE[ROUTE.length - 1]; return { x: l[0], y: l[1], ang: 0 };
};
export const S7Gps: React.FC = () => {
  const t = useT();
  const st = LINE_START(7) - 0.2, en = LINE_END(7) + 0.3;
  const k = prog(t, st, en, lin);
  const pos = routeAt(k);
  const mapK = pop(t, wordAt(7, "map"));
  const gpsAt = wordAt(7, "gps");
  const imuAt = wordAt(7, "motion");
  const imuS = pop(t, imuAt);
  const turn = Math.sin(t * 2.2);
  return (
    <AbsoluteFill>
      <Night grid={0} />
      <svg width={1080} height={1920} style={FILL}>
        {/* streets */}
        <g opacity={0.35 + 0.65 * clamp(mapK)}>
          {[200, 470, 820].map((x) => <line key={x} x1={x} y1={140} x2={x} y2={1260} stroke={NIGHT3} strokeWidth={56} />)}
          {[260, 560, 860, 1180].map((y) => <line key={y} x1={60} y1={y} x2={1020} y2={y} stroke={NIGHT3} strokeWidth={56} />)}
          <line x1={60} y1={1260} x2={1020} y2={200} stroke={NIGHT3} strokeWidth={40} />
          {[[300, 380], [620, 380], [620, 700], [300, 700], [640, 1000], [330, 1010], [920, 900], [920, 400]].map(([x, y], i) => <rect key={i} x={x - 70} y={y - 70} width={140} height={140} rx={14} fill={NIGHT2} stroke={INK} strokeWidth={4} />)}
        </g>
        {/* route */}
        <polyline points={ROUTE.map((p) => p.join(",")).join(" ")} fill="none" stroke={CYAN} strokeWidth={14} strokeDasharray="26 18" strokeDashoffset={-t * 80} opacity={clamp(mapK)} strokeLinecap="round" strokeLinejoin="round" />
        {/* satellites */}
        {[[150, 120], [540, 70], [930, 120]].map(([x, y], i) => {
          const s = clamp(pop(t, gpsAt + i * 0.1));
          return (
            <g key={i} opacity={s}>
              <line x1={x} y1={y} x2={pos.x} y2={pos.y} stroke={WHITE} strokeWidth={3} strokeDasharray="8 14" strokeDashoffset={-t * 120} opacity={0.6} />
              <g transform={`translate(${x},${y}) rotate(${20 - i * 20}) scale(${s})`}>
                <rect x={-18} y={-18} width={36} height={36} rx={6} fill={WHITE} stroke={INK} strokeWidth={5} />
                <rect x={-70} y={-12} width={46} height={24} fill={CYAN} stroke={INK} strokeWidth={4} />
                <rect x={24} y={-12} width={46} height={24} fill={CYAN} stroke={INK} strokeWidth={4} />
              </g>
            </g>
          );
        })}
        {/* you-are-here pulse */}
        {[0, 0.5].map((d, i) => { const ph = ((t + d) % 1); return <circle key={i} cx={pos.x} cy={pos.y} r={30 + ph * 110} fill="none" stroke={CYAN} strokeWidth={6} opacity={(1 - ph) * clamp(pop(t, gpsAt))} />; })}
        <CarTop x={pos.x} y={pos.y} rot={pos.ang} s={0.55} />
        {/* motion sensor (IMU) panel */}
        {imuS > 0.01 && (
          <g transform={`translate(800,1080) scale(${imuS})`}>
            <rect x={-200} y={-150} width={400} height={280} rx={30} fill={NIGHT2} stroke={CYAN} strokeWidth={6} />
            <g transform="translate(-90,-10)">
              <circle cx={0} cy={0} r={78} fill="none" stroke={WHITE} strokeWidth={6} />
              <ellipse cx={0} cy={0} rx={78} ry={Math.abs(78 * Math.cos(t * 2.6))} fill="none" stroke={CYAN} strokeWidth={6} />
              <ellipse cx={0} cy={0} rx={Math.abs(78 * Math.sin(t * 1.9))} ry={78} fill="none" stroke={ORANGE} strokeWidth={6} />
              <circle cx={0} cy={0} r={9} fill={WHITE} />
            </g>
            <text x={10} y={-40} fontFamily={MONO} fontWeight={700} fontSize={30} fill={CYAN}>TURN</text>
            <text x={10} y={2} fontFamily={MONO} fontWeight={700} fontSize={38} fill={WHITE}>{`${turn >= 0 ? "↻" : "↺"} ${Math.abs(turn * 14).toFixed(0)}°/s`}</text>
            <text x={10} y={56} fontFamily={MONO} fontWeight={700} fontSize={30} fill={CYAN}>SPEED</text>
            <text x={10} y={98} fontFamily={MONO} fontWeight={700} fontSize={38} fill={WHITE}>{`${(31 + Math.sin(t * 1.3) * 3).toFixed(0)} km/h`}</text>
          </g>
        )}
      </svg>
      <Tag x={330} y={1210} text="YOU ARE HERE" fill={CYAN} size={42} s={pop(t, wordAt(7, "where"))} />
      <Hud x={80} y={1290} text={`GPS  ${(25.2048 + k * 0.004).toFixed(4)}°N  ${(55.2708 + k * 0.006).toFixed(4)}°E`} o={clamp(pop(t, gpsAt))} size={26} />
    </AbsoluteFill>
  );
};

export { Badge, Glyph };
