import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_END, LINE_START, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, VOICE_END, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Badge, Brackets, CarTop, FILL, Glitch, Hud, Night, SensorKind, Tag, useT } from "./Parts";

/* ===================== 8. Fusion: the computer joins every sensor; one is weak, another covers ===================== */
const LAYERS: { kind: SensorKind; label: string; color: string }[] = [
  { kind: "camera", label: "CAMERA", color: "#7fd8ff" },
  { kind: "lidar", label: "LiDAR", color: "#ffd34d" },
  { kind: "radar", label: "RADAR", color: ORANGE },
  { kind: "ultra", label: "ULTRA", color: "#c79bff" },
  { kind: "gps", label: "MAP", color: GREEN },
];
const LayerArt: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const c = LAYERS[i].color;
  const cars = [[180, 170], [430, 120], [470, 430]];
  switch (i) {
    case 0: return <g>{cars.map(([x, y], k) => <rect key={k} x={x - 50} y={y - 70} width={100} height={140} fill="none" stroke={c} strokeWidth={8} rx={6} />)}<rect x={260} y={300} width={60} height={110} fill="none" stroke={c} strokeWidth={8} /></g>;
    case 1: return <g>{Array.from({ length: 90 }).map((_, k) => { const a = (k / 90) * Math.PI * 2; const r = 150 + 90 * rnd(k); return <circle key={k} cx={320 + Math.cos(a) * r} cy={320 + Math.sin(a) * r} r={6} fill={c} />; })}</g>;
    case 2: return <g>{[90, 170, 250].map((r) => <path key={r} d={`M ${320 - r * 0.6} ${330 - r * 0.8} A ${r} ${r} 0 0 1 ${320 + r * 0.6} ${330 - r * 0.8}`} fill="none" stroke={c} strokeWidth={9} />)}</g>;
    case 3: return <g>{[40, 80, 120].map((r) => <circle key={r} cx={320} cy={320} r={r + ((t * 40) % 40)} fill="none" stroke={c} strokeWidth={7} opacity={0.8} />)}</g>;
    default: return <g>{[140, 320, 500].map((x) => <line key={x} x1={x} y1={20} x2={x} y2={620} stroke={c} strokeWidth={10} opacity={0.7} />)}{[160, 460].map((y) => <line key={y} x1={20} y1={y} x2={620} y2={y} stroke={c} strokeWidth={10} opacity={0.7} />)}</g>;
  }
};
export const fusionTimes = () => ({ computer: wordAt(8, "computer"), joins: wordAt(8, "joins"), weak: wordAt(8, "weak"), covers: wordAt(8, "covers") });
export const S8Fusion: React.FC = () => {
  const t = useT();
  const f = fusionTimes();
  const st = LINE_START(8) - 0.25;
  const merge = prog(t, f.joins, f.joins + 0.8, eio);
  const weak = prog(t, f.weak - 0.1, f.weak + 0.4);
  const cover = prog(t, f.covers - 0.1, f.covers + 0.35, eo);
  const chipS = pop(t, f.computer - 0.1);
  return (
    <AbsoluteFill>
      <Night />
      <div style={{ position: "absolute", left: 220, top: 330, width: 640, height: 640, perspective: 1800 }}>
        {LAYERS.map((l, i) => {
          const s = clamp(pop(t, st + 0.12 * i));
          const z = lerp((2 - i) * 150, 0, merge);
          const dimCam = i === 0 ? weak * (1 - cover * 0.3) : 0;
          const glow = (i === 1 || i === 2) ? cover : 0;
          return (
            <div key={i} style={{
              position: "absolute", left: 0, top: 0, width: 640, height: 640, borderRadius: 40,
              transform: `rotateX(58deg) rotateZ(-38deg) translateZ(${z}px) scale(${s})`,
              background: merge > 0.95 ? "transparent" : `rgba(29,26,82,${0.55 - merge * 0.5})`,
              border: `6px solid ${glow > 0 ? CYAN : l.color}`, boxShadow: glow > 0 ? `0 0 ${60 * glow}px ${CYAN}` : "none",
              opacity: (merge > 0.95 && i > 0 ? 0.9 : 1) * (1 - dimCam * 0.75),
            }}>
              <svg width={640} height={640} style={{ position: "absolute", left: 0, top: 0 }}><LayerArt i={i} t={t} /></svg>
            </div>
          );
        })}
        {/* fused world view: our car in the middle */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 640, height: 640, transform: `rotateX(58deg) rotateZ(-38deg) translateZ(4px)`, opacity: merge }}>
          <svg width={640} height={640} style={{ position: "absolute", left: 0, top: 0 }}><CarTop x={320} y={330} s={0.8} glow={1} /></svg>
        </div>
      </div>
      {/* fog over the camera when it is weak */}
      <AbsoluteFill style={{ opacity: weak * 0.55, background: "radial-gradient(circle at 50% 42%, rgba(210,214,240,0.75), rgba(210,214,240,0.15) 55%, transparent 75%)" }} />
      {/* layer labels (before merging) */}
      {LAYERS.map((l, i) => (
        <Tag key={i} x={930} y={430 + i * 110 - (2 - i) * 20} text={l.label} fill={l.color} size={34} s={clamp(pop(t, st + 0.12 * i + 0.2)) * (1 - merge)} />
      ))}
      {/* the computer */}
      <svg width={1080} height={1920} style={FILL}>
        <Badge x={540} y={210} kind="chip" s={chipS} ring={ORANGE} label={merge > 0.5 ? "ONE PICTURE" : "COMPUTER"} />
        {/* status row */}
        {LAYERS.map((l, i) => {
          const x = 140 + i * 200, y = 1130;
          const s = pop(t, f.joins + 0.5 + i * 0.06) * 0.62;
          const isWeak = i === 0 && weak > 0.5;
          const isCover = (i === 1 || i === 2) && cover > 0.3;
          return <Badge key={i} x={x} y={y} kind={l.kind} s={s} ring={isWeak ? ORANGE : isCover ? GREEN : CYAN} dim={isWeak ? 0.7 : 0} />;
        })}
      </svg>
      <Tag x={140} y={1030} text="WEAK" fill={ORANGE} size={36} s={pop(t, f.weak + 0.1)} rot={-4} />
      <Tag x={440} y={1030} text="COVERING ✓" fill={GREEN} size={36} s={pop(t, f.covers + 0.05)} rot={2} />
    </AbsoluteFill>
  );
};

/* ===================== 9-11. The intersection: AI predicts + drives → mistake → safe stop → remote helper ===================== */
const ROAD = { x0: 400, x1: 680, y0: 470, y1: 750 };
/** our car position at time tt (seconds) */
export const myCar = (tt: number) => {
  const d0 = wordAt(9, "drives"), w = wordAt(10, "wrong"), slow = wordAt(11, "slows"), stop = wordAt(11, "stops");
  let y = 1180, x = 610, rot = 0;
  y = lerp(1180, 980, prog(tt, LINE_START(9) - 0.3, d0, eo));
  y = lerp(y, 860, prog(tt, d0, w + 0.2, lin));
  const sl = prog(tt, slow - 0.2, stop + 0.6, eo);
  y = y - 90 * sl;                              // rolls a little further, slowing
  x = lerp(610, 720, prog(tt, slow + 0.1, stop + 0.6, eio));
  rot = 18 * Math.sin(Math.PI * prog(tt, slow + 0.1, stop + 0.6, eio));
  return { x, y, rot };
};
const OTHERS = (tt: number, a: number) => {
  const k = (tt - a);
  return [
    { kind: "car", x: lerp(-150, 240, clamp(k / 2.5)), y: 680, rot: 90 },
    { kind: "bike", x: 445, y: lerp(260, 380, clamp(k / 3)), rot: 180 },
    { kind: "person", x: lerp(760, 820, clamp(k / 3)), y: 440, rot: 0 },
  ];
};
export const Intersection: React.FC<{ tt: number; replay?: boolean }> = ({ tt, replay = false }) => {
  const a = LINE_START(9) - 0.3;
  const ev = wordAt(9, "everyone");
  const wrong = wordAt(10, "wrong");
  const err = tt >= wrong - 0.05 && tt < LINE_START(11) + 0.1;
  const paths = clamp(prog(tt, ev - 0.1, ev + 0.6, eo));
  const plan = clamp(prog(tt, wordAt(9, "decides"), wordAt(9, "decides") + 0.5, eo));
  const me = myCar(tt);
  const o = OTHERS(tt, a);
  const stopAt = wordAt(11, "stops");
  const hazard = tt > stopAt ? (Math.floor((tt - stopAt) * 3) % 2 ? 1 : 0) : 0;
  return (
    <svg width={1080} height={1920} style={FILL}>
      {/* roads */}
      <rect x={ROAD.x0} y={0} width={ROAD.x1 - ROAD.x0} height={1400} fill="#25234f" />
      <rect x={0} y={ROAD.y0} width={1080} height={ROAD.y1 - ROAD.y0} fill="#25234f" />
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={ROAD.x0 + 40 + i * 28} y={ROAD.y1 + 10} width={16} height={60} fill={WHITE} opacity={0.6} />)}
      {Array.from({ length: 8 }).map((_, i) => <rect key={`t${i}`} x={ROAD.x0 + 40 + i * 28} y={ROAD.y0 - 70} width={16} height={60} fill={WHITE} opacity={0.6} />)}
      <line x1={540} y1={0} x2={540} y2={ROAD.y0 - 80} stroke="#ffd34d" strokeWidth={6} strokeDasharray="40 30" />
      <line x1={540} y1={ROAD.y1 + 80} x2={540} y2={1400} stroke="#ffd34d" strokeWidth={6} strokeDasharray="40 30" />
      <line x1={0} y1={610} x2={ROAD.x0 - 80} y2={610} stroke="#ffd34d" strokeWidth={6} strokeDasharray="40 30" />
      <line x1={ROAD.x1 + 80} y1={610} x2={1080} y2={610} stroke="#ffd34d" strokeWidth={6} strokeDasharray="40 30" />
      {/* curb parking zone on the right */}
      <rect x={655} y={630} width={130} height={280} fill="none" stroke={tt > stopAt - 0.5 ? GREEN : "transparent"} strokeWidth={6} strokeDasharray="18 12" />
      {/* predicted paths of everyone else */}
      {paths > 0 && (
        <g opacity={paths} fill="none" strokeWidth={9} strokeLinecap="round" strokeDasharray="20 16" strokeDashoffset={-tt * 70}>
          <path d={`M ${o[0].x + 120} 680 L ${lerp(o[0].x + 120, 1000, paths)} 680`} stroke={ORANGE} />
          <path d={`M 445 ${o[1].y + 80} Q 445 560 ${lerp(445, 300, paths)} ${lerp(500, 560, paths)}`} stroke={ORANGE} />
          <path d={`M ${o[2].x + 40} 440 L ${lerp(o[2].x + 40, 1000, paths)} 440`} stroke={ORANGE} />
        </g>
      )}
      {/* our plan */}
      {plan > 0 && (
        <path d={`M ${me.x} ${me.y - 140} L ${me.x} ${lerp(me.y - 140, 160, plan)}`} fill="none" stroke={err ? RED : CYAN} strokeWidth={22} strokeLinecap="round" opacity={0.85} />
      )}
      {/* others */}
      <CarTop x={o[0].x} y={o[0].y} rot={o[0].rot} s={0.75} body="#c9cce6" dome={false} />
      <g transform={`translate(${o[1].x},${o[1].y})`}>
        <rect x={-10} y={-50} width={20} height={100} rx={8} fill={INK} />
        <circle cx={0} cy={0} r={22} fill={GREEN} stroke={INK} strokeWidth={6} />
      </g>
      <g transform={`translate(${o[2].x},${o[2].y})`}><circle cx={0} cy={0} r={28} fill={ORANGE} stroke={INK} strokeWidth={7} /><circle cx={0} cy={0} r={12} fill="#f2c9a0" /></g>
      {/* us */}
      <CarTop x={me.x} y={me.y} rot={me.rot} s={0.95} glow={replay ? 0 : 0.7} hazard={hazard} brake={tt > wordAt(11, "slows") ? 1 : 0} />
      {err && <Brackets x={me.x - 100} y={me.y - 160} w={200} h={320} color={RED} len={40} sw={9} />}
    </svg>
  );
};
export const S9to11Drive: React.FC = () => {
  const t = useT();
  const wrong = wordAt(10, "wrong");
  const g = t < wrong - 0.05 ? 0 : t < wrong + 0.25 ? 1 : Math.max(0, 1 - (t - wrong - 0.25) / 0.6) * 0.6;
  const helperAt = wordAt(11, "remote");
  const hS = pop(t, helperAt - 0.1);
  const me = myCar(t);
  const guide = prog(t, wordAt(11, "guide"), wordAt(11, "guide") + 0.8, eo);
  return (
    <AbsoluteFill>
      <Night grid={0.04} />
      <Glitch k={g} seed={3}>
        <Intersection tt={t} />
        {t >= wrong - 0.05 && t < LINE_START(11) + 0.1 && <AbsoluteFill style={{ background: RED, opacity: 0.18, mixBlendMode: "screen" }} />}
      </Glitch>
      <Tag x={540} y={170} text="AI: PREDICT + PLAN" fill={CYAN} size={46} s={pop(t, wordAt(9, "ai")) * (1 - prog(t, wrong - 0.1, wrong, lin))} />
      <Tag x={540} y={170} text="⚠ WRONG" fill={RED} color={WHITE} size={64} s={pop(t, wrong) * (1 - prog(t, LINE_START(11) - 0.1, LINE_START(11) + 0.1, lin))} rot={-3} />
      <Tag x={790} y={1180} text="SAFE STOP" fill={GREEN} size={48} s={pop(t, wordAt(11, "safe"))} />
      {/* remote helper bubble */}
      {hS > 0.01 && (
        <>
          <svg width={1080} height={1920} style={FILL}>
            {[0, 0.33, 0.66].map((d, i) => { const ph = (t * 1.2 + d) % 1; const x = lerp(820, me.x, ph), y = lerp(390, me.y, ph); return <circle key={i} cx={x} cy={y} r={10} fill={CYAN} opacity={clamp(hS) * (1 - ph * 0.5)} />; })}
            <line x1={820} y1={390} x2={me.x} y2={me.y} stroke={CYAN} strokeWidth={4} strokeDasharray="10 14" opacity={0.6 * clamp(hS)} />
            {/* the helper draws a suggested path around */}
            {guide > 0 && <path d={`M ${me.x} ${me.y - 130} C ${me.x} 600 ${me.x - 120} 520 ${me.x - 130} ${lerp(me.y - 130, 200, guide)}`} fill="none" stroke={GREEN} strokeWidth={12} strokeDasharray="22 16" strokeLinecap="round" />}
          </svg>
          <div style={{ position: "absolute", left: 820 - 170, top: 320 - 170, width: 340, height: 340, borderRadius: "50%", overflow: "hidden", border: `10px solid ${CYAN}`, boxShadow: `10px 12px 0 ${INK}, 0 0 50px ${CYAN}88`, transform: `scale(${hS})` }}>
            <Img src={staticFile("selfdriving/helper_ink.png")} style={{ position: "absolute", width: 560, height: 840, left: -132, top: -110 }} />
          </div>
          <Tag x={820} y={530} text="REMOTE HELPER" fill={WHITE} size={38} s={pop(t, helperAt + 0.2)} />
        </>
      )}
    </AbsoluteFill>
  );
};

/* ===================== 12. Recorded → replay (rewind) → fix found ===================== */
export const recTimes = () => ({ rec: wordAt(12, "recorded"), replay: wordAt(12, "replay"), fix: wordAt(12, "fix") });
export const S12Replay: React.FC = () => {
  const t = useT();
  const r = recTimes();
  const st = LINE_START(12) - 0.25;
  const wrong = wordAt(10, "wrong");
  // what the monitor shows: rewind from "now" back to the mistake, then pause on it
  const rw = prog(t, r.replay - 0.15, r.replay + 0.9, eio);
  const tt = r.replay < t ? lerp(LINE_START(11) + 2, wrong + 0.1, rw) : wrong - 1.2 + (t - st) * 0.5;
  const rewinding = t > r.replay - 0.15 && t < r.replay + 0.9;
  const tc = Math.max(0, tt);
  const mm = Math.floor(tc / 60), ss = Math.floor(tc % 60), ff = Math.floor((tc % 1) * 30);
  const fixS = pop(t, r.fix);
  const inS = prog(t, st, st + 0.4, eo);
  return (
    <AbsoluteFill>
      <Night />
      {/* monitor */}
      <div style={{ position: "absolute", left: 90, top: 230, width: 900, height: 800, borderRadius: 30, overflow: "hidden", border: `8px solid ${INK}`, boxShadow: `0 0 0 5px ${rewinding ? ORANGE : CYAN}, 12px 14px 0 ${INK}`, transform: `scale(${0.85 + 0.15 * inS})`, opacity: inS, background: NIGHT }}>
        <div style={{ position: "absolute", left: -90 * 0.83 - 20, top: -230, width: 1080, height: 1920, transform: "scale(0.9)", transformOrigin: "540px 600px" }}>
          <Intersection tt={tt} replay />
        </div>
        {/* VHS lines while rewinding */}
        {rewinding && Array.from({ length: 6 }).map((_, i) => <div key={i} style={{ position: "absolute", left: 0, top: rnd(Math.floor(t * 30) + i) * 800, width: 900, height: 6 + rnd(i + Math.floor(t * 30)) * 20, background: "rgba(255,255,255,0.35)" }} />)}
        {/* magnifier on the mistake */}
        {t > r.fix - 0.4 && (() => { const m = prog(t, r.fix - 0.4, r.fix, eo); const me = myCar(tt); return (
          <svg width={900} height={800} style={{ position: "absolute", left: 0, top: 0 }}>
            <circle cx={me.x * 0.9 - 30} cy={(me.y - 600) * 0.9 + 600 - 230} r={150 * m} fill="none" stroke={GREEN} strokeWidth={12} />
          </svg>
        ); })()}
        <div style={{ position: "absolute", left: 24, top: 18, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: RED, opacity: Math.floor(t * 2) % 2 ? 1 : 0.4 }}>● REC</div>
        <div style={{ position: "absolute", right: 24, top: 18, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: WHITE }}>{`${rewinding ? "◀◀ " : ""}00:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}:${String(ff).padStart(2, "0")}`}</div>
      </div>
      {/* timeline: every second recorded */}
      <svg width={1080} height={1920} style={FILL}>
        <rect x={90} y={1090} width={900} height={40} rx={20} fill={NIGHT2} stroke={INK} strokeWidth={5} />
        {Array.from({ length: 30 }).map((_, i) => { const on = prog(t, r.rec - 0.6, r.rec + 0.5, lin) * 30 > i; return <rect key={i} x={104 + i * 29.3} y={1100} width={20} height={20} rx={4} fill={on ? CYAN : "#2a2860"} />; })}
        <line x1={104 + 30 * 29.3 * clamp((tt - (wrong - 4)) / 8)} y1={1070} x2={104 + 30 * 29.3 * clamp((tt - (wrong - 4)) / 8)} y2={1150} stroke={rewinding ? ORANGE : WHITE} strokeWidth={6} />
        <circle cx={104 + 30 * 29.3 * 0.5} cy={1110} r={16} fill={RED} opacity={prog(t, r.replay + 0.6, r.replay + 0.9)} />
      </svg>
      <Tag x={540} y={160} text="EVERY SECOND SAVED" fill={WHITE} size={46} s={pop(t, r.rec) * (1 - prog(t, r.fix - 0.15, r.fix, lin))} />
      <Tag x={540} y={160} text="FIX FOUND ✓" fill={GREEN} size={60} s={fixS} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 13. One software update sends the fix to every car ===================== */
const FLEET = Array.from({ length: 30 }, (_, i) => ({ x: 150 + (i % 5) * 195 + ((Math.floor(i / 5) % 2) * 40 - 20), y: 560 + Math.floor(i / 5) * 122, rot: rnd(i) > 0.5 ? 0 : 180 }));
const WAVE = { x: 540, y: 250 };
export const updateTimes = () => { const at = wordAt(13, "sends"); const speed = 900; return { at, speed, cars: FLEET.map((c) => at + Math.hypot(c.x - WAVE.x, c.y - WAVE.y) / speed) }; };
export const S13Update: React.FC = () => {
  const t = useT();
  const u = updateTimes();
  const upAt = wordAt(13, "update");
  const st = LINE_START(13) - 0.25;
  const r = Math.max(0, t - u.at) * u.speed;
  const pct = clamp((t - u.at) / (Math.max(...u.cars) - u.at + 0.1));
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        {/* the fix: a cloud with a package */}
        <g transform={`translate(${WAVE.x},${WAVE.y}) scale(${pop(t, st)})`}>
          <path d="M -150 50 Q -190 50 -190 10 Q -190 -40 -130 -40 Q -110 -110 -30 -100 Q 30 -150 90 -90 Q 170 -100 175 -20 Q 210 0 190 40 Q 180 55 150 55 Z" fill={WHITE} stroke={INK} strokeWidth={8} />
          <text x={0} y={22} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={46} fill={INK}>FIX v2</text>
        </g>
        {t > u.at && r < 1800 && <circle cx={WAVE.x} cy={WAVE.y} r={r} fill="none" stroke={CYAN} strokeWidth={14} opacity={0.8 * (1 - r / 1800)} />}
        {t > u.at && r > 140 && r < 1900 && <circle cx={WAVE.x} cy={WAVE.y} r={r - 120} fill="none" stroke={CYAN} strokeWidth={5} opacity={0.4} />}
        {FLEET.map((c, i) => {
          const got = t >= u.cars[i];
          const s = pop(t, st + 0.15 + (i % 7) * 0.04) * 0.42;
          return (
            <g key={i}>
              <CarTop x={c.x} y={c.y} rot={c.rot} s={s} body={got ? CYAN : "#8f93b8"} dome />
              {got && <g transform={`translate(${c.x + 50},${c.y - 50}) scale(${clamp(pop(t, u.cars[i])) * 0.9})`}><circle r={24} fill={GREEN} stroke={INK} strokeWidth={5} /><path d="M -11 0 L -3 9 L 12 -9" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></g>}
            </g>
          );
        })}
        {/* progress */}
        <rect x={140} y={1238} width={800} height={34} rx={17} fill={NIGHT2} stroke={INK} strokeWidth={5} opacity={prog(t, upAt, upAt + 0.3)} />
        <rect x={146} y={1244} width={788 * pct} height={22} rx={11} fill={GREEN} />
      </svg>
      <Hud x={540} y={1280} align="center" text={`UPDATING ${Math.round(pct * 100)}%`} color={GREEN} o={prog(t, upAt, upAt + 0.3)} />
      <Tag x={540} y={455} text="EVERY CAR" fill={CYAN} size={50} s={pop(t, wordAt(13, "every"))} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 14. Human: one driver learns. Fleet: all learn ===================== */
const Bulb: React.FC<{ x: number; y: number; on: number; s?: number }> = ({ x, y, on, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {on > 0 && <circle r={50} fill="#ffd34d" opacity={0.35 * on} />}
    <circle r={26} fill={on > 0.5 ? "#ffd34d" : "#4a4870"} stroke={INK} strokeWidth={6} />
    <rect x={-12} y={22} width={24} height={16} rx={4} fill={WHITE} stroke={INK} strokeWidth={5} />
  </g>
);
export const learnTimes = () => ({ one: wordAt(14, "one"), all: wordAt(14, "all"), self: wordAt(14, "self") });
export const S14Learn: React.FC = () => {
  const t = useT();
  const l = learnTimes();
  const st = LINE_START(14) - 0.25;
  const allOn = (i: number) => clamp(pop(t, l.all + i * 0.035));
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        {/* top: the human */}
        <g opacity={clamp(pop(t, st))}>
          <rect x={60} y={150} width={960} height={500} rx={36} fill={NIGHT2} stroke={INK} strokeWidth={6} />
          <g transform="translate(540,450)">
            <circle cx={0} cy={-90} r={56} fill="#f2c9a0" stroke={INK} strokeWidth={8} />
            <path d="M -110 110 Q -110 -10 0 -10 Q 110 -10 110 110 Z" fill={ORANGE} stroke={INK} strokeWidth={8} />
          </g>
          <Bulb x={540} y={250} on={clamp(pop(t, l.one))} s={1.3} />
          {[200, 330, 750, 880].map((x, i) => <g key={i} opacity={0.45}><circle cx={x} cy={430} r={34} fill="#8f93b8" stroke={INK} strokeWidth={5} /><path d={`M ${x - 60} 560 Q ${x - 60} 480 ${x} 480 Q ${x + 60} 480 ${x + 60} 560 Z`} fill="#8f93b8" stroke={INK} strokeWidth={5} /><Bulb x={x} y={350} on={0} s={0.7} /></g>)}
        </g>
        {/* bottom: the fleet */}
        <g opacity={clamp(pop(t, l.self - 0.1))}>
          <rect x={60} y={700} width={960} height={560} rx={36} fill={NIGHT2} stroke={INK} strokeWidth={6} />
          {Array.from({ length: 10 }).map((_, i) => {
            const x = 170 + (i % 5) * 185, y = 870 + Math.floor(i / 5) * 230;
            return <g key={i}><CarTop x={x} y={y + 40} s={0.42} body={allOn(i) > 0.5 ? CYAN : "#8f93b8"} /><Bulb x={x} y={y - 60} on={allOn(i)} s={0.8} /></g>;
          })}
        </g>
      </svg>
      <Tag x={540} y={640} text="1 DRIVER LEARNS" fill={ORANGE} size={44} s={pop(t, l.one + 0.15)} />
      <Tag x={540} y={1250} text="ALL CARS LEARN" fill={CYAN} size={54} s={pop(t, l.all + 0.3)} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 15. CTA ===================== */
export const ctaTimes = () => ({ ride: wordAt(15, "ride"), comment: wordAt(15, "comment"), follow: wordAt(15, "follow") });
export const S15End: React.FC = () => {
  const t = useT();
  const c = ctaTimes();
  const st = LINE_START(15) - 0.25;
  const ang = t * 140;
  const tap = prog(t, c.follow + 0.25, c.follow + 0.45, eo);
  const followed = t > c.follow + 0.45;
  return (
    <AbsoluteFill>
      <Night glow="rgba(46,196,241,0.18)" />
      <svg width={1080} height={1920} style={FILL}>
        <g transform={`translate(540,700)`}>
          {[0, 1, 2].map((i) => <circle key={i} r={260 + i * 70} fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="10 22" opacity={0.35} transform={`rotate(${ang * (i % 2 ? -0.5 : 1)})`} />)}
          <path d="M 0 0 L 420 -60 A 420 420 0 0 1 420 60 Z" fill={CYAN} opacity={0.18} transform={`rotate(${ang})`} />
        </g>
        <CarTop x={540} y={700} s={1.7 * clamp(pop(t, st))} glow={1} />
      </svg>
      <div style={{ position: "absolute", left: 60, width: 960, top: 150, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 92, lineHeight: 1.05, color: WHITE, WebkitTextStroke: `12px ${INK}`, paintOrder: "stroke fill", transform: `scale(${pop(t, c.ride - 0.2)})` }}>
        WOULD YOU <span style={{ color: CYAN }}>RIDE</span> IN ONE?
      </div>
      <Tag x={330} y={1150} text="YES" fill={GREEN} size={60} s={pop(t, c.ride + 0.3)} rot={-3} />
      <Tag x={750} y={1150} text="NO WAY" fill={ORANGE} size={60} s={pop(t, c.ride + 0.45)} rot={3} />
      {/* comment + follow, below the captions */}
      <Tag x={280} y={1740} text="COMMENT" fill={WHITE} size={52} s={pop(t, c.comment)} />
      <div style={{
        position: "absolute", left: 760, top: 1740, transform: `translate(-50%,-50%) scale(${pop(t, c.follow) * (1 - 0.1 * tap * (1 - tap) * 4)})`,
        background: followed ? GREEN : RED, color: followed ? INK : WHITE, border: `6px solid ${INK}`, borderRadius: 999, padding: "8px 34px 12px",
        fontFamily: MONT, fontWeight: 800, fontSize: 52, whiteSpace: "nowrap", boxShadow: `6px 7px 0 ${INK}`,
      }}>{followed ? "FOLLOWING ✓" : "+ FOLLOW"}</div>
      {/* tap cursor */}
      {t > c.follow && t < c.follow + 1.6 && (
        <svg width={1080} height={1920} style={FILL}>
          <g transform={`translate(${lerp(1000, 800, prog(t, c.follow, c.follow + 0.3, eo))},${lerp(1910, 1770, prog(t, c.follow, c.follow + 0.3, eo))}) scale(${1 - 0.15 * tap * (1 - tap) * 4})`}>
            <path d="M 0 0 L 0 70 L 18 54 L 32 86 L 46 80 L 32 48 L 56 48 Z" fill={WHITE} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        </svg>
      )}
    </AbsoluteFill>
  );
};
export const END_HOLD = () => VOICE_END;
