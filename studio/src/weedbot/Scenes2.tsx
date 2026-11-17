import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO, MONT } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, SEC_END, SEC_START, wordAt as w } from "./common";
import { partR, partTimes } from "./Build";
import { Bg, Chip, CropTop, FULL, FullPhoto, PhotoCard, Phone, RobotSide, Tag, Title, mix, useT } from "./Parts";

/* ---------------------------------------------------------------- small widgets */
export const Bar: React.FC<{ x: number; y: number; w: number; v: number; label: string; color: string; o?: number; warn?: boolean }> = ({ x, y, w: ww, v, label, color, o = 1, warn }) => (
  <g transform={`translate(${x},${y})`} opacity={o}>
    <text x={0} y={-12} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={3} fill={DIM}>{label}</text>
    <rect x={0} y={0} width={ww} height={26} rx={13} fill="#0b1115" stroke={warn ? RED : "#2a3a44"} strokeWidth={2} />
    <rect x={3} y={3} width={Math.max(10, (ww - 6) * clamp(v))} height={20} rx={10} fill={warn ? RED : color} />
  </g>
);
const SkyCycle: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => {
  /* p 0..1 : sun -> cloud -> evening/moon */
  const sun = 1 - prog(p, 0.25, 0.45), cloud = prog(p, 0.25, 0.4) * (1 - prog(p, 0.62, 0.78)), moon = prog(p, 0.66, 0.85);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-130} y={-100} width={260} height={200} rx={18} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
      <g opacity={sun}>
        <circle r={32} fill={SUN} />
        {Array.from({ length: 10 }).map((_, i) => <path key={i} d="M 44 0 H 60" stroke={SUN} strokeWidth={5} strokeLinecap="round" transform={`rotate(${i * 36 + p * 200})`} />)}
      </g>
      <g opacity={cloud}><ellipse cx={-14} cy={6} rx={50} ry={24} fill="#8da0ab" /><ellipse cx={22} cy={-8} rx={36} ry={26} fill="#a9bac4" /><ellipse cx={46} cy={10} rx={34} ry={20} fill="#8da0ab" /></g>
      <g opacity={moon}><path d="M-18 -38 A 40 40 0 1 0 30 20 A 32 32 0 0 1 -18 -38 Z" fill="#cfe3ee" /><circle cx={38} cy={-30} r={3} fill="#cfe3ee" /><circle cx={-40} cy={-20} r={2.4} fill="#cfe3ee" /></g>
    </g>
  );
};
const PlugOff: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (s <= 0.01 ? null : (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-46} y={-62} width={92} height={70} rx={16} fill="none" stroke={DIM} strokeWidth={7} />
    <path d="M-22 -62 V-92 M22 -62 V-92" stroke={DIM} strokeWidth={9} strokeLinecap="round" />
    <path d="M0 8 V50 Q 0 70 -30 70 H -60" stroke={DIM} strokeWidth={8} fill="none" strokeLinecap="round" />
    <path d="M-80 -90 L80 70" stroke={RED} strokeWidth={11} strokeLinecap="round" />
  </g>
));

/** top-down robot sprite (solar roof seen from above) */
export const RobotTop: React.FC<{ x: number; y: number; rot?: number; s?: number; glow?: number; sun?: boolean }> = ({ x, y, rot = 0, s = 1, glow = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {glow > 0 && <rect x={-72} y={-54} width={144} height={108} rx={18} fill={SUN} opacity={0.2 * glow} />}
    {[[-52, -46], [52, -46], [-52, 46], [52, 46]].map(([wx, wy], i) => <rect key={i} x={wx - 17} y={wy - 11} width={34} height={22} rx={6} fill="#10161a" stroke={AMBER} strokeWidth={3} />)}
    <rect x={-62} y={-38} width={124} height={76} rx={12} fill="#0e2a46" stroke={glow > 0 ? mix(AMBER, SUN, glow) : AMBER} strokeWidth={4} />
    {[-31, 0, 31].map((cx) => <path key={cx} d={`M ${cx} -38 V 38`} stroke={SUN} strokeWidth={1.4} opacity={0.5} />)}
    <path d="M-62 0 H62" stroke={SUN} strokeWidth={1.4} opacity={0.5} />
    <circle cx={0} cy={0} r={9} fill="#10161a" stroke={AMBER} strokeWidth={3} />
    <path d="M62 -14 L78 -8 V8 L62 14" fill="none" stroke={AMBER} strokeWidth={3} />
  </g>
);

/* ---------------------------------------------------------------- S3: the body */
export const s3Times = () => ({
  body: w(3, "body"), solar: w(3, "solar"), battery: w(3, "battery"), everything: w(3, "everything"), wheel: w(3, "wheel"), computer: w(3, "computer"), cameras: w(3, "cameras"),
  lights: w(3, "lights"), sprayers: w(3, "sprayers"), backup: w(3, "backup"), clouds: w(3, "clouds"), evenings: w(3, "evenings"),
  low: w(3, "low"), station: w(3, "station"), parks: w(3, "parks"), sunny: w(3, "sunny"), panels: w(3, "panels", 1), message: w(3, "message"), phone: w(3, "phone"),
  tank: w(3, "tank"), lasts: w(3, "lasts"), runs: w(3, "runs"), edge: w(3, "edge"), refills: w(3, "stops"),
});

export const S3: React.FC = () => {
  const t = useT();
  const k = s3Times();
  const pt = partTimes();
  const r = partR(t, pt);
  const v1 = t < k.low - 0.3;
  const v2 = t >= k.low - 0.5 && t < k.tank - 0.3;
  const v3 = t >= k.tank - 0.5 && t < k.edge - 0.4;
  const v4 = t >= k.edge - 0.6;
  const fade = (a: number, b: number) => prog(t, a, a + 0.5) * (1 - prog(t, b - 0.5, b));
  const rx = 240, ry = 165, rs = 1.12;
  const RL = (lx: number, ly: number) => ({ x: rx + lx * rs, y: ry + ly * rs });
  /* power list on the right */
  const list: [string, number][] = [["WHEEL MOTORS", k.wheel], ["COMPUTER", k.computer], ["CAMERAS", k.cameras], ["LIGHTS", k.lights], ["SPRAYERS", k.sprayers]];
  const pwr = (a: number) => prog(t, a - 0.15, a + 0.7, eo);
  const skyP = prog(t, k.backup, k.evenings + 1.2, eio);
  const battLevel = v1 ? 0.55 + 0.3 * prog(t, pt.battery + 0.4, pt.battery + 2.2) - 0.35 * pulse(skyP, 0.55, 0.95) : 0.8;
  const glowSolar = r.solar && r.solar > 0.9;
  /* ---- map for "low charge" ---- */
  const parkT = prog(t, k.parks - 0.2, k.sunny + 1.6, eio);
  const robotX = lerp(520, 1060, parkT), robotY = lerp(640, 430, parkT);
  const charge = prog(t, k.sunny + 1.4, k.phone + 1.6);
  const lowBatt = lerp(0.12, 0.12, 0) + 0.7 * charge;
  /* ---- tank view ---- */
  const tankLevel = 0.95 - 0.82 * prog(t, k.lasts + 0.2, k.runs + 0.8, eio) + 0.85 * prog(t, k.refills + 0.4, k.refills + 2.2, eo);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Bg t={t} />
      {(v1 || v3) && (
        <AbsoluteFill style={{ opacity: v1 ? fade(k.body - 0.4, k.low) : fade(k.tank - 0.4, k.edge) }}>
          <svg width={1920} height={1080} style={FULL}>
            <g>
              <RobotSide x={rx} y={ry} s={rs} r={{ ...r, ...(v3 ? { tank: pt.tank < t ? r.tank : 0 } : {}) }} wheelRot={t * 40} batt={battLevel}
                tank={tankLevel} sunHit={v1 && glowSolar ? pulse(skyP, 0, 0.5) * 0.9 + 0.2 : 0}
                glow={{ battery: v1 ? pulse(t, pt.battery + 0.6, pt.battery + 1.8) * 0.8 : 0, tank: v3 ? pulse(t, pt.tank + 0.4, pt.tank + 1.6) : 0, motors: v1 ? pwr(k.wheel) * 0.8 : 0 }} />
              {/* sun + energy rays */}
              {v1 && r.solar !== undefined && r.solar > 0.05 && (
                <g opacity={r.solar}>
                  <g transform="translate(1180,120)">
                    <circle r={44} fill={SUN} />
                    {Array.from({ length: 12 }).map((_, i) => <path key={i} d="M 62 0 H 84" stroke={SUN} strokeWidth={6} strokeLinecap="round" transform={`rotate(${i * 30 + t * 20})`} />)}
                  </g>
                  {Array.from({ length: 9 }).map((_, i) => {
                    const p = ((t * 0.55 + i / 9) % 1);
                    const sx = 1150 - p * (1150 - RL(520 - i * 40, 190).x), sy = 160 + p * (RL(0, 190).y - 160);
                    return <circle key={i} cx={sx} cy={sy} r={5} fill={SUN} opacity={Math.sin(p * Math.PI) * 0.9} />;
                  })}
                </g>
              )}
              {/* power lines from the battery */}
              <g transform={`translate(${rx},${ry}) scale(${rs})`} fill="none" stroke={SUN} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                {v1 && <path d="M500 222 V 234 H 425 V 246" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog(t, pt.battery + 0.3, pt.battery + 1.0)} opacity={0.95} />}
                {[
                  ["M425 320 V 384 H 260 V 440", k.wheel, "M425 384 H 740 V 440"],
                  ["M520 283 H 576", k.computer],
                  ["M634 248 V 232 H 851 V 240", k.cameras],
                  ["M470 320 V 338 H 520 V 346", k.lights],
                  ["M380 320 V 396 H 356", k.sprayers],
                ].map((e, i) => {
                  const a = e[1] as number;
                  return (
                    <g key={i} opacity={v1 ? 1 : 0}>
                      <path d={e[0] as string} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pwr(a)} />
                      {e[2] && <path d={e[2] as string} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pwr(a)} />}
                    </g>
                  );
                })}
              </g>
              {/* little sockets that light up when power arrives (the real parts replace them later) */}
              {v1 && ([
                [RL(576, 283), k.computer], [RL(851, 270), k.cameras], [RL(520, 352), k.lights], [RL(356, 396), k.sprayers], [RL(260, 440), k.wheel], [RL(740, 440), k.wheel],
              ] as [{ x: number; y: number }, number][]).map(([p, a], i) => (
                <circle key={i} cx={p.x} cy={p.y} r={10 + 6 * pulse(t, a + 0.5, a + 1.2)} fill={pwr(a) > 0.95 ? SUN : "none"} stroke={SUN} strokeWidth={3} opacity={clamp(pwr(a) * 2)} />
              ))}
            </g>
          </svg>
          {v1 && <Chip x={rx + 120} y={ry + 640} text="SOLAR PANELS CHARGE THE BATTERY" color={SUN} size={24} s={pop(t, k.battery + 0.9)} />}
          {/* the list on the right */}
          {v1 && list.map(([label, a], i) => (
            <div key={label} style={{ position: "absolute", left: 1450, top: 420 + i * 72, opacity: clamp((t - a + 0.1) * 5), transform: `translateX(${(1 - eo(clamp((t - a + 0.1) * 3))) * 40}px)`, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 20, height: 20, borderRadius: 10, background: SUN, boxShadow: `0 0 18px ${SUN}` }} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 3, color: TEXT }}>{label}</div>
            </div>
          ))}
          {v1 && <Title x={1450} y={350} text="POWERS" o={prog(t, k.everything - 0.2, k.everything + 0.5)} size={34} color={SUN} />}
          {v1 && (
            <svg width={1920} height={1080} style={{ ...FULL, opacity: prog(t, k.backup - 0.2, k.backup + 0.6) * (1 - prog(t, k.low - 0.8, k.low - 0.3)) }}>
              <SkyCycle x={1650} y={150} p={skyP} />
              <Bar x={1510} y={290 + 770 * 0} w={240} v={battLevel} label="BATTERY" color={SUN} o={0} />
            </svg>
          )}
          {v1 && <Chip x={1650} y={272} text="BACKUP KEEPS IT GOING" color={AMBER} size={19} align="center" s={pop(t, k.backup + 0.4) * (1 - prog(t, k.low - 0.8, k.low - 0.3))} />}
          {/* tank view extras */}
          {v3 && (
            <>
              <svg width={1920} height={1080} style={FULL}>
                <Bar x={1300} y={700} w={440} v={tankLevel} label="TANK LEVEL" color={CYAN} warn={tankLevel < 0.2} o={prog(t, k.lasts - 0.3, k.lasts + 0.4)} />
              </svg>
              <Chip x={rx + 60} y={ry + 140} text="TINY SPRAYS, SO IT LASTS" color={CYAN} size={24} s={pop(t, k.lasts)} />
              <Chip x={1300} y={790} text="LOW: STOPS SAFELY" color={RED} size={24} s={pop(t, k.runs + 0.5)} />
            </>
          )}
        </AbsoluteFill>
      )}
      {/* ---------- map view: the charge gets low ---------- */}
      {v2 && (
        <AbsoluteFill style={{ opacity: fade(k.low - 0.5, k.tank - 0.3) }}>
          <svg width={1920} height={1080} style={FULL}>
            <defs>
              <radialGradient id="sh" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity={0.7} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
              <radialGradient id="sn" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={SUN} stopOpacity={0.35} /><stop offset="1" stopColor={SUN} stopOpacity={0} /></radialGradient>
            </defs>
            <rect x={90} y={120} width={1180} height={760} rx={18} fill="#1f3a28" stroke="#2f5a3d" strokeWidth={3} />
            {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M 90 ${160 + i * 62} H 1270`} stroke="#2b5037" strokeWidth={18} opacity={0.55} />)}
            {/* shade of trees + sunny patch */}
            {[[330, 330, 300, 220], [380, 700, 330, 190], [760, 760, 260, 130]].map(([cx, cy, rx2, ry2], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx2} ry={ry2} fill="url(#sh)" />)}
            {[[220, 300], [250, 690], [700, 780]].map(([cx, cy], i) => (<g key={i} opacity={0.9}><circle cx={cx} cy={cy} r={46} fill="#0f2a1a" stroke="#3b7a50" strokeWidth={3} /><circle cx={cx} cy={cy} r={22} fill="#3b7a50" opacity={0.6} /></g>))}
            <ellipse cx={1060} cy={430} rx={230} ry={170} fill="url(#sn)" />
            <ellipse cx={1060} cy={430} rx={200} ry={140} fill="none" stroke={SUN} strokeWidth={4} strokeDasharray="14 12" opacity={clamp((t - k.sunny + 0.3) * 3)} />
            <g transform="translate(1250,150)" opacity={clamp((t - k.sunny + 0.3) * 3)}><circle r={22} fill={SUN} />{Array.from({ length: 8 }).map((_, i) => <path key={i} d="M 30 0 H 42" stroke={SUN} strokeWidth={4} strokeLinecap="round" transform={`rotate(${i * 45 + t * 25})`} />)}</g>
            {/* path + robot */}
            <path d="M520 640 Q 780 640 1060 430" fill="none" stroke={AMBER} strokeWidth={4} strokeDasharray="10 12" opacity={clamp((t - k.parks + 0.2) * 3) * 0.8} />
            <RobotTop x={robotX} y={robotY} rot={-lerp(0, 38, 1) * (1 - parkT) - 0} s={1.05} glow={parkT >= 1 ? 0.5 + 0.5 * Math.sin((t - k.sunny) * 5) : 0} />
            {parkT >= 1 && Array.from({ length: 8 }).map((_, i) => { const p = ((t * 0.7 + i / 8) % 1); return <circle key={i} cx={robotX - 60 + rnd(i) * 120} cy={robotY - 80 + p * 70 * -1 + 40} r={4} fill={SUN} opacity={Math.sin(p * Math.PI)} />; })}
            <Bar x={110} y={160 + 0} w={260} v={lowBatt} label="BATTERY" color={SUN} warn={lowBatt < 0.2} o={prog(t, k.low - 0.2, k.low + 0.5)} />
            <Phone x={1580} y={520} s={1.12} card={prog(t, k.message - 0.2, k.message + 0.7)} title="Battery low" body="Charging in the sun" color={SUN} o={prog(t, k.panels, k.panels + 0.6)} />
          </svg>
          <PlugOff x={1400} y={900} s={0} />
          <Chip x={120} y={915} text="NO CHARGING STATION" color={DIM} s={pop(t, k.station)} />
          <svg width={1920} height={1080} style={FULL}><PlugOff x={440} y={962} s={0} /></svg>
          <Chip x={500} y={240} text="SHADE" color={DIM} size={22} s={pop(t, k.low + 0.6)} />
          <Chip x={1060} y={260} text="SUNNY SPOT" color={SUN} size={22} align="center" s={pop(t, k.sunny)} />
          <Chip x={1060} y={620} text="CHARGES FROM ITS OWN PANELS" color={SUN} size={22} align="center" s={pop(t, k.panels)} />
          {/* crossed plug icon */}
          <svg width={1920} height={1080} style={FULL}>
            <g opacity={prog(t, k.station - 0.1, k.station + 0.4) * (1 - prog(t, k.parks + 0.6, k.parks + 1.2))}>
              <rect x={700} y={170} width={460} height={190} rx={20} fill="rgba(10,14,17,0.88)" stroke="#2a3a44" strokeWidth={3} />
              <PlugOff x={830} y={285} s={0.82} />
              <text x={940} y={296} fontFamily={MONT} fontWeight={800} fontSize={34} fill={TEXT}>No charging</text>
              <text x={940} y={336} fontFamily={MONT} fontWeight={800} fontSize={34} fill={TEXT}>station</text>
            </g>
          </svg>
        </AbsoluteFill>
      )}
      {/* ---------- the tank runs low, the robot stops at the field edge ---------- */}
      {v4 && (
        <AbsoluteFill style={{ opacity: prog(t, k.edge - 0.6, k.edge - 0.1) }}>
          <FullPhoto file="robot_refill.png" t={t} from={k.edge - 0.6} to={SEC_END(3) + 0.4} z0={1.0} z1={1.12} x0={20} x1={-30} y0={0} y1={0} />
          <AbsoluteFill style={{ background: "linear-gradient(to right, rgba(15,20,24,0.45), transparent 45%)" }} />
          <svg width={1920} height={1080} style={FULL}>
            <Bar x={90} y={880} w={460} v={tankLevel} label="TANK LEVEL" color={CYAN} warn={tankLevel < 0.2} o={1} />
            <Phone x={1680} y={330} s={0.8} o={prog(t, k.edge + 0.1, k.edge + 0.5)} card={prog(t, k.edge + 0.1, k.edge + 0.9)} title="Tank low" body="Refill at the field edge" color={CYAN} />
          </svg>
          <Chip x={90} y={150} text="STOPS SAFELY AT THE EDGE" color={AMBER} s={pop(t, k.edge)} />
          <Chip x={90} y={215} text="THE FARMER REFILLS IT" color={CYAN} s={pop(t, k.refills)} />
        </AbsoluteFill>
      )}
      <Tag />
    </AbsoluteFill>
  );
};
