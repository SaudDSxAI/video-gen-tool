import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_START, NIGHT, NIGHT2, ORANGE, RED, SUN, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Brackets, DroneTop, FILL, Hud, Photo, Pill, useT } from "./Parts";

const tf = (p: { x: number; y: number }, s: number, o: { x: number; y: number }) => ({ x: o.x + (p.x - o.x) * s, y: o.y + (p.y - o.y) * s });
const Vignette: React.FC<{ k?: number }> = ({ k = 0.5 }) => <div style={{ ...FILL, background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(7,20,13,${k}) 100%)` }} />;

/* ===================== 1. Hook: drone over the crops at sunrise, nobody in the field ===================== */
const DR1 = { x: 279, y: 450 }, FARMER = { x: 1032, y: 656 };
export const S1Hook: React.FC = () => {
  const t = useT();
  const droneAt = wordAt(1, "drone"), entAt = wordAt(1, "entire"), fieldAt = wordAt(1, "field"), withAt = wordAt(1, "without"), walkAt = wordAt(1, "walking"), cropsAt = wordAt(1, "crops");
  const out0 = LINE_START(2) - 0.3;
  const sc = 1 + (1 - prog(t, 0.05, fieldAt + 0.15, eo)) * 0.28 + prog(t, fieldAt, out0, lin) * 0.06;
  const org = DR1;
  const kD = clamp(pop(t, droneAt - 0.05)) * (1 - prog(t, entAt - 0.1, entAt + 0.1, lin));
  const kF = clamp(pop(t, entAt - 0.05));
  const kW = clamp(pop(t, withAt - 0.02));
  const dp = tf(DR1, sc, org), fp = tf(FARMER, sc, org);
  const sweep = prog(t, entAt - 0.05, fieldAt + 0.35, eio);
  const flash = t < 0.45 ? 1 - t / 0.45 : 0;
  return (
    <AbsoluteFill style={{ background: "#020a05" }}>
      <AbsoluteFill style={{ transform: `scale(${sc})`, transformOrigin: `${org.x}px ${org.y}px` }}>
        <Photo file="hero_low.png" dx={-190} />
        {/* field highlight sweeping across the crops */}
        <svg width={1080} height={1920} style={FILL}>
          <defs><linearGradient id="fg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={GREEN} stopOpacity={0.0} /><stop offset="1" stopColor={GREEN} stopOpacity={0.5} /></linearGradient></defs>
          <rect x={-60} y={640} width={1200} height={760 * sweep} fill="url(#fg)" opacity={kF * (1 - prog(t, withAt - 0.15, withAt + 0.3, lin) * 0.6)} />
          {sweep > 0 && sweep < 1 && <rect x={-60} y={640 + 760 * sweep - 4} width={1200} height={8} fill={SUN} />}
          {kD > 0 && <Brackets x={DR1.x - 210} y={DR1.y - 150} w={420} h={300} color={SUN} len={52} sw={9} o={kD} />}
          {kW > 0 && <>
            <Brackets x={FARMER.x - 38} y={FARMER.y - 52} w={76} h={104} color={WHITE} len={22} sw={5} o={kW} />
            <circle cx={FARMER.x} cy={FARMER.y - 100} r={0} fill="none" />
          </>}
        </svg>
      </AbsoluteFill>
      <Vignette k={0.55} />
      <div style={{ ...FILL, background: "rgba(255,244,214,1)", opacity: flash * 0.5 }} />
      <Pill x={clamp(dp.x, 260, 700)} y={dp.y - 215 * sc} text="SPRAY DRONE" size={40} fill={SUN} s={kD * (1 - prog(t, entAt - 0.1, entAt + 0.1, lin))} rot={-3} />
      <Pill x={540} y={900} text="THE ENTIRE FIELD" size={54} fill={GREEN} s={kF * (1 - prog(t, withAt - 0.1, withAt + 0.15, lin))} rot={2} />
      <Pill x={clamp(fp.x - 250, 330, 760)} y={fp.y - 170} text="FARMER STAYS OUT" size={36} fill={WHITE} s={kW * (1 - prog(t, cropsAt + 0.55, cropsAt + 0.7, lin))} rot={-2} />
      {/* no walking: footprints crossed out */}
      {t > walkAt - 0.05 && (() => {
        const k = clamp(pop(t, walkAt));
        return (
          <svg width={1080} height={1920} style={FILL}>
            <g transform={`translate(540,1010) scale(${k})`} opacity={1 - prog(t, cropsAt + 0.55, cropsAt + 0.7, lin)}>
              <circle r={120} fill="rgba(7,20,13,0.55)" stroke={RED} strokeWidth={16} />
              {[[-34, -40, -12], [30, 18, 10]].map(([x, y, r], i) => (
                <g key={i} transform={`translate(${x},${y}) rotate(${r})`} fill={WHITE} stroke={INK} strokeWidth={4}>
                  <ellipse rx={20} ry={32} /><ellipse cx={-8} cy={-42} rx={7} ry={9} /><ellipse cx={4} cy={-46} rx={6} ry={8} /><ellipse cx={14} cy={-40} rx={6} ry={8} />
                </g>
              ))}
              <line x1={-84} y1={-84} x2={84} y2={84} stroke={RED} strokeWidth={16} strokeLinecap="round" />
            </g>
          </svg>
        );
      })()}
      <Hud x={70} y={96} text="● LIVE · SUNRISE" o={0.55 + 0.45 * (Math.floor(t * 2.5) % 2)} color={SUN} />
    </AbsoluteFill>
  );
};

/* ===================== 2. The farmer sets a flight path, the drone follows it ===================== */
const ROUTE = [{ x: 200, y: 470 }, { x: 880, y: 470 }, { x: 880, y: 740 }, { x: 200, y: 740 }, { x: 200, y: 1010 }, { x: 880, y: 1010 }];
const segLen = ROUTE.slice(1).map((p, i) => Math.hypot(p.x - ROUTE[i].x, p.y - ROUTE[i].y));
const TOTAL_LEN = segLen.reduce((a, b) => a + b, 0);
const posAt = (d: number) => {
  let r = clamp(d, 0, TOTAL_LEN);
  for (let i = 0; i < segLen.length; i++) {
    if (r <= segLen[i]) { const k = r / segLen[i]; return { x: lerp(ROUTE[i].x, ROUTE[i + 1].x, k), y: lerp(ROUTE[i].y, ROUTE[i + 1].y, k), ang: Math.atan2(ROUTE[i + 1].y - ROUTE[i].y, ROUTE[i + 1].x - ROUTE[i].x) }; }
    r -= segLen[i];
  }
  return { x: ROUTE[ROUTE.length - 1].x, y: ROUTE[ROUTE.length - 1].y, ang: 0 };
};
const routePath = (d: number) => {
  let r = clamp(d, 0, TOTAL_LEN); const pts = [`${ROUTE[0].x},${ROUTE[0].y}`];
  for (let i = 0; i < segLen.length; i++) {
    if (r <= 0) break;
    const k = Math.min(1, r / segLen[i]); pts.push(`${lerp(ROUTE[i].x, ROUTE[i + 1].x, k)},${lerp(ROUTE[i].y, ROUTE[i + 1].y, k)}`); r -= segLen[i];
  }
  return pts.join(" ");
};
export const routeTimes = () => ({ flight: wordAt(2, "flight"), path: wordAt(2, "path"), drone: wordAt(2, "drone"), follows: wordAt(2, "follows"), auto: wordAt(2, "automatically") });
export const S2Path: React.FC = () => {
  const t = useT();
  const farmerAt = wordAt(2, "farmer"), setsAt = wordAt(2, "sets"), { flight, path, drone, follows, auto } = routeTimes();
  const wp = ROUTE.map((_, i) => setsAt - 0.05 + i * ((path - setsAt + 0.2) / ROUTE.length));
  const draw = prog(t, flight, path + 0.15, eio) * TOTAL_LEN;
  const fly = prog(t, follows - 0.2, auto + 1.0, (x) => x) * TOTAL_LEN;
  const dpos = posAt(fly);
  const cardK = clamp(pop(t, farmerAt - 0.05));
  const first = t >= follows - 0.2;
  return (
    <AbsoluteFill>
      <Photo file="aerial_top.png" dim={0.28} />
      <svg width={1080} height={1920} style={FILL}>
        {/* painted (sprayed) trail */}
        {first && <polyline points={routePath(fly)} fill="none" stroke={GREEN} strokeWidth={96} strokeLinecap="round" strokeLinejoin="round" opacity={0.42} />}
        {/* planned route */}
        <polyline points={routePath(draw)} fill="none" stroke={CYAN} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 22" />
        <polyline points={routePath(draw)} fill="none" stroke={CYAN} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
        {ROUTE.map((p, i) => { const k = clamp(pop(t, wp[i])); if (k <= 0) return null; const r = (t - wp[i]) * 3; return (
          <g key={i} transform={`translate(${p.x},${p.y})`}>
            {r < 1 && <circle r={20 + r * 60} fill="none" stroke={WHITE} strokeWidth={4} opacity={1 - r} />}
            <circle r={20 * k} fill={SUN} stroke={INK} strokeWidth={6} /><text y={9} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={22} fill={INK}>{i + 1}</text>
          </g>); })}
        {/* the drone flying the route */}
        {t >= drone - 0.1 && <g transform={`translate(${dpos.x},${dpos.y}) rotate(${(dpos.ang * 180) / Math.PI + 90})`} opacity={clamp((t - drone + 0.1) / 0.2)}><DroneTop t={t} s={0.9} /></g>}
        {/* tablet */}
        <g transform={`translate(540,280) scale(${cardK})`}>
          <rect x={-380} y={-130} width={760} height={280} rx={36} fill={INK} stroke={CYAN} strokeWidth={8} />
          <rect x={-360} y={-110} width={720} height={240} rx={22} fill={NIGHT2} />
          <text x={-330} y={-66} fontFamily={MONO} fontWeight={700} fontSize={30} fill={CYAN}>FLIGHT PLAN</text>
          <g transform="translate(70,-92)">
            <rect x={-18} y={-12} width={290} height={222} rx={16} fill="rgba(61,220,132,0.16)" stroke={GREEN} strokeWidth={5} />
            <polyline points={routePath(draw).split(" ").map((p) => { const [x, y] = p.split(",").map(Number); return `${(x - 200) * 0.34 + 14},${(y - 470) * 0.34 + 28}`; }).join(" ")} fill="none" stroke={CYAN} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
          </g>
          <rect x={-340} y={50} width={250} height={52} rx={26} fill={t > path + 0.1 ? GREEN : "#2b4a3b"} /><text x={-215} y={86} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={28} fill={INK}>{t > path + 0.1 ? "✓ SAVED" : "SET PATH"}</text>
        </g>
      </svg>
      <Pill x={540} y={100} text="FARMER SETS A PATH" size={46} fill={SUN} s={pop(t, farmerAt - 0.1) * (1 - prog(t, drone - 0.1, drone + 0.1, lin))} rot={-2} />
      <Pill x={540} y={100} text="THEN IT FLIES ITSELF" size={46} fill={WHITE} s={pop(t, follows - 0.15)} rot={-2} />
      <Pill x={780} y={1130} text="AUTOPILOT ✓" size={46} fill={GREEN} s={pop(t, auto - 0.05)} rot={3} />
      <Hud x={70} y={1085} text={`GPS ROUTE · ${ROUTE.length} POINTS`} o={clamp(pop(t, path))} color={CYAN} size={26} />
    </AbsoluteFill>
  );
};

/* ===================== 3. Tank of liquid, sprays as it flies ===================== */
const TANK = { x: 525, y: 600 };
const NOZ = [{ x: 250, y: 548 }, { x: 725, y: 548 }, { x: 1037, y: 548 }];
export const S3Tank: React.FC = () => {
  const t = useT();
  const tankAt = wordAt(3, "tank"), liqAt = wordAt(3, "liquid"), sprAt = wordAt(3, "sprays"), cropsAt = wordAt(3, "crops"), flyAt = wordAt(3, "flies"), overAt = wordAt(3, "overhead");
  const st = LINE_START(3) - 0.3;
  const sc = 1.3 - prog(t, st, tankAt + 0.2, eo) * 0.3 + prog(t, sprAt, overAt + 0.6, lin) * 0.08;
  const org = TANK;
  const kT = clamp(pop(t, tankAt - 0.05)), kL = clamp(pop(t, liqAt - 0.05)), kS = clamp(pop(t, sprAt - 0.05));
  const gauge = lerp(0.35, 0.92, prog(t, liqAt - 0.05, liqAt + 0.6, eo));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${sc}) translateX(${-prog(t, flyAt, overAt + 0.6, lin) * 30}px)`, transformOrigin: `${org.x}px ${org.y}px` }}>
        <Photo file="drone_close.png" />
        <svg width={1080} height={1920} style={FILL}>
          {kT > 0 && <Brackets x={TANK.x - 205} y={TANK.y - 110} w={410} h={230} color={SUN} len={50} sw={9} o={kT * (1 - prog(t, sprAt - 0.1, sprAt + 0.1, lin))} />}
          {kS > 0 && NOZ.map((n, i) => (
            <g key={i}>
              <circle cx={n.x} cy={n.y} r={34 * kS} fill="none" stroke={CYAN} strokeWidth={6} />
              {Array.from({ length: 14 }).map((_, k) => { const p = ((t * 1.9 + k / 14 + i * 0.21) % 1); return <circle key={k} cx={n.x + (rnd(k + i * 9) - 0.5) * 160 * p} cy={n.y + 24 + p * 560} r={4 + rnd(k) * 5} fill={WHITE} opacity={(1 - p) * 0.8 * kS} />; })}
            </g>
          ))}
        </svg>
      </AbsoluteFill>
      <div style={{ ...FILL, background: "linear-gradient(to bottom, rgba(7,20,13,0) 62%, rgba(7,20,13,0.78) 92%)" }} />
      {/* tank level gauge */}
      <svg width={1080} height={1920} style={FILL}>
        <g transform={`translate(920,960) scale(${kL})`}>
          <rect x={-46} y={-250} width={92} height={500} rx={30} fill={INK} stroke={WHITE} strokeWidth={6} />
          <rect x={-34} y={236 - 472 * gauge} width={68} height={472 * gauge} rx={20} fill={CYAN} />
          <text y={-278} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={28} fill={WHITE}>TANK</text>
        </g>
      </svg>
      <Pill x={TANK.x - 10} y={TANK.y - 175 * sc} text="TANK" size={50} fill={SUN} s={kT * (1 - prog(t, liqAt - 0.05, liqAt + 0.1, lin))} rot={-3} />
      <Pill x={TANK.x - 10} y={TANK.y - 175 * sc} text="LIQUID" size={50} fill={CYAN} s={kL} rot={-3} />
      <Pill x={540} y={1160} text="SPRAYS AS IT FLIES" size={50} fill={GREEN} s={kS} rot={2} />
      <Hud x={70} y={96} text="● SPRAYING" o={clamp(pop(t, sprAt))} color={CYAN} />
      <Hud x={1010} y={96} align="right" text={`${Math.round(gauge * 100)}% TANK`} o={kL} color={WHITE} />
    </AbsoluteFill>
  );
};

/* ===================== 4. One hour = 30 to 40 acres ===================== */
export const acreTimes = () => ({ hour: wordAt(4, "hour"), typical: wordAt(4, "typical"), cover: wordAt(4, "cover"), n30: wordAt(4, "30"), n40: wordAt(4, "40"), acres: wordAt(4, "acres") });
export const S4Hour: React.FC = () => {
  const t = useT();
  const oneAt = wordAt(4, "one"), { hour, typical, cover, n30, n40, acres } = acreTimes();
  const P = prog(t, hour, acres + 0.15, lin);                       // one hour passes while the speech runs
  const fieldK = clamp(pop(t, typical - 0.05));
  const rows = 9, FX = 150, FY = 650, FW = 780, FH = 560;
  const rowH = FH / rows;
  const f = P * rows, cur = Math.floor(Math.min(rows - 1, f)), within = f - cur;
  const dx = (cur % 2 === 0 ? within : 1 - within) * FW;
  const acresN = Math.round(P * 36);
  const clockK = clamp(pop(t, oneAt - 0.1));
  const ang = P * 360;
  return (
    <AbsoluteFill>
      <Photo file="aerial_top.png" dim={0.62} dx={-100} />
      <svg width={1080} height={1920} style={FILL}>
        {/* clock */}
        <g transform={`translate(540,330) scale(${clockK})`}>
          <circle r={178} fill={INK} stroke={WHITE} strokeWidth={9} />
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={-146} x2={0} y2={-166} stroke={WHITE} strokeWidth={i % 3 === 0 ? 9 : 4} transform={`rotate(${i * 30})`} />)}
          <path d={`M 0 0 L 0 -150 A 150 150 0 ${ang > 180 ? 1 : 0} 1 ${Math.sin((ang * Math.PI) / 180) * 150} ${-Math.cos((ang * Math.PI) / 180) * 150} Z`} fill={SUN} opacity={0.35} />
          <line x1={0} y1={0} x2={0} y2={-140} stroke={SUN} strokeWidth={10} strokeLinecap="round" transform={`rotate(${ang})`} />
          <circle r={14} fill={SUN} stroke={INK} strokeWidth={5} />
          <text y={92} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={30} fill={WHITE}>1 HOUR</text>
        </g>
        {/* field with painted rows */}
        <g transform={`translate(540,${FY + FH / 2}) scale(${fieldK}) translate(-540,${-(FY + FH / 2)})`}>
          <rect x={FX - 14} y={FY - 14} width={FW + 28} height={FH + 28} rx={26} fill={INK} stroke={GREEN} strokeWidth={8} />
          <rect x={FX} y={FY} width={FW} height={FH} rx={14} fill="#1a4a2c" />
          {Array.from({ length: rows }).map((_, r) => {
            const done = r < cur ? 1 : r === cur ? within : 0; const ltr = r % 2 === 0;
            return <rect key={r} x={ltr ? FX : FX + FW * (1 - done)} y={FY + r * rowH + 3} width={FW * done} height={rowH - 6} fill={GREEN} opacity={0.9} />;
          })}
          {Array.from({ length: rows }).map((_, r) => <line key={r} x1={FX} x2={FX + FW} y1={FY + r * rowH} y2={FY + r * rowH} stroke={INK} strokeWidth={2} opacity={0.4} />)}
          {t > typical + 0.1 && P < 1 && <g transform={`translate(${FX + dx},${FY + cur * rowH + rowH / 2}) rotate(${cur % 2 === 0 ? 90 : -90})`}><DroneTop t={t} s={0.42} /></g>}
        </g>
      </svg>
      {/* acre counter */}
      <div style={{ position: "absolute", left: 540, top: 1262, transform: `translate(-50%,-50%) scale(${clamp(pop(t, cover))})`, fontFamily: MONO, fontWeight: 700, fontSize: 60, color: SUN, background: INK, border: `6px solid ${SUN}`, borderRadius: 24, padding: "4px 28px 8px", whiteSpace: "nowrap" }}>
        {t >= n40 + 0.35 ? "30 – 40 ACRES" : `${String(acresN).padStart(2, "0")} ACRES`}
      </div>
      <Pill x={540} y={150} text="JUST ONE HOUR" size={48} fill={SUN} s={pop(t, oneAt - 0.1) * (1 - prog(t, cover - 0.1, cover + 0.1, lin))} rot={-2} />
      <Pill x={540} y={1105 + 0} text="TYPICAL SPRAY DRONE" size={34} fill={WHITE} s={0} />
      <Pill x={660} y={598} text="A TYPICAL SPRAYING DRONE" size={34} fill={WHITE} s={pop(t, typical) * (1 - prog(t, n30 - 0.1, n30 + 0.1, lin))} rot={2} />
      <Pill x={660} y={598} text="≈ 30 TO 40 ACRES" size={44} fill={GREEN} s={pop(t, n30 - 0.05)} rot={2} />
      <div style={{ display: "none" }}>{NIGHT}{ORANGE}</div>
    </AbsoluteFill>
  );
};
