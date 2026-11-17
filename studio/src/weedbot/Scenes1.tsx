import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, rnd, SEC_START, wordAt as w } from "./common";
import { Bg, Chip, CropTop, Droplet, FULL, FullPhoto, PhotoCard, RobotSide, Tag, Title, WeedTop, useT } from "./Parts";

/* ============================================================ S1: the hook */
export const s1Times = () => ({
  find: w(1, "find"), spray: w(1, "spray"), only: w(1, "only"), isnt: w(1, "isn't"), real: w(1, "real"), concept: w(1, "concept"), exist: w(1, "exist"),
  lets: w(1, "exist") + 0.3, works: w(1, "exist") + 0.9,
});
const WEED_N = { x: 760, y: 640 };   // the weed in hook_macro.png (picture coordinates)

export const S1: React.FC = () => {
  const t = useT();
  const k = s1Times();
  const conv = prog(t, k.isnt - 0.2, k.isnt + 2.4);              // photo -> blueprint
  const toBlue = prog(t, k.lets - 0.3, k.lets + 0.9);            // robot photo -> empty blueprint
  const fall = prog(t, k.spray + 0.05, k.only + 0.55, (x) => x * x);
  const hit = clamp((t - (k.only + 0.55)) / 1.2);
  const ring = prog(t, k.find - 0.1, k.find + 0.9, eo);
  const pull = prog(t, 0.5, k.isnt, eio);
  return (
    <AbsoluteFill style={{ background: BG }}>
      {/* A: the weed */}
      {t < k.isnt + 2.6 && (
        <AbsoluteFill style={{ opacity: 1 - prog(t, k.isnt + 0.3, k.isnt + 1.5) }}>
          <FullPhoto file="hook_macro.png" t={t} from={0.5} to={k.isnt + 1} z0={1.0} z1={1.3} x0={0} x1={-30} y0={0} y1={-60}>
            {/* hide the real droplet once ours takes over */}
            <foreignObject x={730} y={170} width={80} height={90} opacity={prog(t, k.spray - 0.1, k.spray + 0.05)}>
              <div style={{ width: 80, height: 90, backdropFilter: "blur(22px)", WebkitMaskImage: "radial-gradient(ellipse at 50% 50%, #000 35%, transparent 72%)", maskImage: "radial-gradient(ellipse at 50% 50%, #000 35%, transparent 72%)" }} />
            </foreignObject>
            {/* target lock on the weed */}
            <g opacity={ring}>
              <circle cx={WEED_N.x + 20} cy={WEED_N.y - 20} r={175} fill="none" stroke={MAGENTA} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring} transform={`rotate(-90 ${WEED_N.x + 20} ${WEED_N.y - 20})`} />
              <circle cx={WEED_N.x + 20} cy={WEED_N.y - 20} r={175 + 30 * (1 - ring)} fill="none" stroke={MAGENTA} strokeWidth={2} opacity={0.5} />
              {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], i) => (
                <path key={i} d={`M ${WEED_N.x + 20 + sx * 205} ${WEED_N.y - 20 + sy * 150} h ${-sx * 38} M ${WEED_N.x + 20 + sx * 205} ${WEED_N.y - 20 + sy * 150} v ${-sy * 38}`} stroke={MAGENTA} strokeWidth={6} strokeLinecap="round" fill="none" />
              ))}
            </g>
            {/* the droplet */}
            {fall > 0 && hit < 0.01 && <Droplet x={WEED_N.x + 10} y={lerp(235, WEED_N.y - 120, fall)} s={1.2 + fall * 0.4} color={CYAN} />}
            {hit > 0 && (
              <g>
                <ellipse cx={WEED_N.x + 10} cy={WEED_N.y - 120} rx={20 + hit * 130} ry={6 + hit * 30} fill="none" stroke={CYAN2} strokeWidth={4} opacity={1 - hit} />
                <ellipse cx={WEED_N.x + 10} cy={WEED_N.y - 120} rx={10 + hit * 80} ry={4 + hit * 18} fill="none" stroke={CYAN} strokeWidth={3} opacity={(1 - hit) * 0.8} />
                {Array.from({ length: 9 }).map((_, i) => { const a = (i / 9) * Math.PI * 2; const r = hit * (50 + rnd(i) * 70); return <circle key={i} cx={WEED_N.x + 10 + Math.cos(a) * r} cy={WEED_N.y - 120 + Math.sin(a) * r * 0.45 - Math.sin(hit * 3.14) * 40} r={4 * (1 - hit) + 1} fill={CYAN2} opacity={1 - hit} />; })}
              </g>
            )}
          </FullPhoto>
          <Chip x={1110} y={470 - pull * 40} text="WEED FOUND" color={MAGENTA} s={pop(t, k.find + 0.5)} />
          <Chip x={1110} y={540 - pull * 40} text="ONLY THIS ONE GETS SPRAYED" color={CYAN} size={22} s={pop(t, k.only + 0.3)} />
        </AbsoluteFill>
      )}
      {/* B: the picture of the robot turns into a blueprint */}
      {t >= k.isnt - 0.2 && t < k.lets + 1.4 && (
        <AbsoluteFill style={{ opacity: prog(t, k.isnt, k.isnt + 1.2) * (1 - toBlue) }}>
          <FullPhoto file="master.png" t={t} from={k.isnt} to={k.lets + 1} z0={1.0} z1={1.1}
            filter={`grayscale(${conv}) sepia(${conv * 0.8}) hue-rotate(${conv * 150}deg) saturate(${1 + conv * 1.6}) brightness(${1 - conv * 0.38}) contrast(${1 + conv * 0.2})`} dim={conv * 0.45}>
            <g opacity={conv}>
              <rect x={0} y={0} width={1536} height={1024} fill="url(#bg1)" />
              <defs><pattern id="bg1" width={32} height={32} patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke={CYAN} strokeOpacity={0.22} strokeWidth={1} /></pattern></defs>
            </g>
            <rect x={-40 + prog(t, k.isnt, k.isnt + 1.6, eio) * 1700} y={0} width={6} height={1024} fill={CYAN} opacity={conv < 1 && conv > 0 ? 0.9 : 0} />
          </FullPhoto>
          <div style={{ position: "absolute", left: 960, top: 540, transform: `translate(-50%,-50%) rotate(-5deg) scale(${1 + (1 - pop(t, k.concept)) * 1.6})`, opacity: clamp((t - k.concept) * 6) * (1 - toBlue), border: `8px solid ${AMBER}`, color: AMBER, fontFamily: MONO, fontWeight: 700, fontSize: 150, letterSpacing: 18, padding: "10px 50px 22px 66px", borderRadius: 14, background: "rgba(15,20,24,0.55)", boxShadow: `0 0 80px ${AMBER}55` }}>CONCEPT</div>
        </AbsoluteFill>
      )}
      {/* C: the empty blueprint, with a ghost of the finished robot */}
      {t >= k.lets - 0.3 && (
        <AbsoluteFill style={{ opacity: toBlue }}>
          <Bg t={t} />
          <svg width={1920} height={1080} style={FULL}>
            <RobotSide x={460} y={210} s={1} dim={0.2 + 0.12 * Math.sin((t - k.lets) * 3)} stroke={3} />
            <rect x={0} y={150 + prog(t, k.lets, k.works + 0.8, eio) * 640} width={1920} height={3} fill={CYAN} opacity={0.45} />
          </svg>
          <Title x={960} y={110} text="Let's build it" o={prog(t, k.lets + 0.1, k.lets + 0.8)} size={64} align="center" />
        </AbsoluteFill>
      )}
      <Tag o={prog(t, k.isnt + 1.2, k.isnt + 2)} />
    </AbsoluteFill>
  );
};

/* ============================================================ S2: the problem */
const FX = 150, FY = 150, FW = 1620, FH = 740, ROWS = 5;
const CROPS = (() => {
  const a: { x: number; y: number }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < 13; c++) a.push({ x: FX + 70 + c * 120 + (r % 2) * 20, y: FY + (FH / ROWS) * (r + 0.5) });
  return a;
})();
const WEEDS = [
  { x: 330, y: 255 }, { x: 560, y: 360 }, { x: 820, y: 225 }, { x: 410, y: 560 }, { x: 700, y: 640 }, { x: 980, y: 480 },
  { x: 1220, y: 330 }, { x: 1330, y: 700 }, { x: 1540, y: 520 }, { x: 900, y: 790 }, { x: 1110, y: 620 }, { x: 250, y: 740 },
];
export const s2Times = () => ({
  compete: w(2, "compete"), water: w(2, "water"), sun: w(2, "sunlight"), food: w(2, "nutrients"), harvest: w(2, "harvest"),
  removing: w(2, "removing"), time: w(2, "time"), labour: w(2, "labor"), killer: w(2, "killer"),
  spraying: w(2, "spraying"), wastes: w(2, "wastes"), affect: w(2, "affect"), plants: w(2, "plants"),
  what: w(2, "what"), find: w(2, "find"), treat: w(2, "treat", 1), thatweed: w(2, "weed", 4),
  researchers: w(2, "researchers"), targeted: w(2, "targeted"), our: w(2, "our"), adds: w(2, "adds"), solar: w(2, "solar"), self: w(2, "self"),
});

/** particles flowing along a quadratic curve */
const Flow: React.FC<{ t: number; a: [number, number]; b: [number, number]; bend?: number; n?: number; speed?: number; color: string; r?: number; o?: number; seed?: number; shape?: "drop" | "dot" | "ray" }> = ({
  t, a, b, bend = -60, n = 10, speed = 0.4, color, r = 7, o = 1, seed = 0, shape = "dot",
}) => (
  <g opacity={o}>
    {Array.from({ length: n }).map((_, i) => {
      const p = ((t * speed + rnd(i + seed) + i / n) % 1 + 1) % 1;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + bend;
      const x = (1 - p) * (1 - p) * a[0] + 2 * (1 - p) * p * mx + p * p * b[0];
      const y = (1 - p) * (1 - p) * a[1] + 2 * (1 - p) * p * my + p * p * b[1];
      const f = Math.sin(p * Math.PI);
      if (shape === "drop") return <Droplet key={i} x={x} y={y} s={0.55 * f + 0.15} color={color} o={f} />;
      if (shape === "ray") return <path key={i} d={`M ${x} ${y} l 18 18`} stroke={color} strokeWidth={4} strokeLinecap="round" opacity={f} />;
      return <circle key={i} cx={x} cy={y} r={r * f + 1} fill={color} opacity={f} />;
    })}
  </g>
);

const Section: React.FC<{ t: number; harvestP: number; kk: ReturnType<typeof s2Times> }> = ({ t, harvestP, kk }) => {
  const c = prog(t, kk.compete - 0.3, kk.compete + 0.6, eo);
  const rob = prog(t, kk.compete + 1, kk.harvest, eio);         // the weed wins more and more
  const px = 1130, py = 150;
  return (
    <g opacity={c} transform={`translate(0,${(1 - c) * 20})`}>
      <rect x={px} y={py} width={700} height={640} rx={16} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
      {/* soil */}
      <rect x={px + 2} y={py + 390} width={696} height={248} rx={14} fill="#2b1f18" />
      <path d={`M ${px + 2} ${py + 390} H ${px + 698}`} stroke="#5a4130" strokeWidth={3} />
      {/* sun */}
      <g transform={`translate(${px + 600},${py + 70})`}>
        <circle r={36} fill={SUN} opacity={0.9} />
        {Array.from({ length: 12 }).map((_, i) => <path key={i} d="M 48 0 H 66" stroke={SUN} strokeWidth={5} strokeLinecap="round" transform={`rotate(${i * 30 + t * 20})`} opacity={0.8} />)}
      </g>
      {/* crop plant */}
      <g transform={`translate(${px + 230},${py + 390})`}>
        <path d={`M0 0 C -10 -${60 - rob * 20} -20 -${110 - rob * 30} -${46 - rob * 12} -${150 - rob * 40} M0 0 C 14 -70 30 -${120 - rob * 30} ${52 - rob * 10} -${150 - rob * 36}`} stroke={GREEN} strokeWidth={9} fill="none" strokeLinecap="round" />
        <ellipse cx={-52 + rob * 12} cy={-(150 - rob * 40)} rx={44 - rob * 10} ry={16 - rob * 3} fill={GREEN} opacity={0.85} transform={`rotate(-24 ${-52 + rob * 12} ${-(150 - rob * 40)})`} />
        <ellipse cx={58 - rob * 10} cy={-(150 - rob * 36)} rx={44 - rob * 10} ry={16 - rob * 3} fill={GREEN} opacity={0.85} transform={`rotate(24 ${58 - rob * 10} ${-(150 - rob * 36)})`} />
        <path d="M0 0 C -20 40 -30 80 -60 140 M0 0 C 10 50 10 90 20 170 M0 0 C 30 40 50 70 90 120" stroke="#79c98f" strokeWidth={3.5} fill="none" opacity={0.7} />
      </g>
      {/* weed */}
      <g transform={`translate(${px + 470},${py + 390})`}>
        <path d="M0 0 C 0 -60 -4 -100 -6 -150" stroke={MAGENTA} strokeWidth={9} fill="none" strokeLinecap="round" />
        {[[-70, -120, -30], [60, -135, 28], [-48, -175 - rob * 12, -52], [54, -190 - rob * 12, 50], [0, -215 - rob * 20, 0]].map(([lx, ly, rt], i) => (
          <ellipse key={i} cx={lx} cy={ly} rx={46 + rob * 14} ry={18 + rob * 5} fill={MAGENTA} opacity={0.75} transform={`rotate(${rt} ${lx} ${ly})`} />
        ))}
        <path d="M0 0 C -30 50 -40 90 -80 150 M0 0 C 0 60 6 110 0 180 M0 0 C 30 50 50 80 100 130 M0 0 C 10 40 40 60 60 100" stroke="#ff8cc3" strokeWidth={3.5} fill="none" opacity={0.75} />
      </g>
      {/* flows: water up from soil to both roots, sun to both, food to both. weed gets more as rob grows */}
      <Flow t={t} a={[px + 140, py + 560]} b={[px + 220, py + 470]} color={CYAN} shape="drop" n={4} speed={0.35} seed={1} o={clamp((t - kk.water + 0.2) * 3) * (1 - rob * 0.7)} />
      <Flow t={t} a={[px + 560, py + 570]} b={[px + 470, py + 480]} color={CYAN} shape="drop" n={4 + Math.round(rob * 6)} speed={0.45} seed={4} o={clamp((t - kk.water + 0.2) * 3)} />
      <Flow t={t} a={[px + 520, py + 100]} b={[px + 360, py + 215]} color={SUN} shape="ray" n={5} speed={0.4} seed={9} o={clamp((t - kk.sun + 0.2) * 3) * (1 - rob * 0.6)} />
      <Flow t={t} a={[px + 560, py + 100]} b={[px + 480, py + 150]} color={SUN} shape="ray" n={4 + Math.round(rob * 6)} speed={0.5} seed={12} o={clamp((t - kk.sun + 0.2) * 3)} />
      <Flow t={t} a={[px + 80, py + 600]} b={[px + 180, py + 520]} color={GREEN} n={4} speed={0.3} seed={15} r={5} o={clamp((t - kk.food + 0.2) * 3) * (1 - rob * 0.7)} />
      <Flow t={t} a={[px + 650, py + 590]} b={[px + 500, py + 500]} color={GREEN} n={4 + Math.round(rob * 6)} speed={0.4} seed={19} r={5} o={clamp((t - kk.food + 0.2) * 3)} />
      {/* shade on the crop */}
      <path d={`M ${px + 410} ${py + 200} L ${px + 330} ${py + 390} H ${px + 150} Z`} fill="#000" opacity={0.28 * rob} />
      <Chip x={px + 40} y={py + 440 + 0} text="WATER" color={CYAN} size={22} s={pop(t, kk.water)} />
      <Chip x={px + 40} y={py + 38} text="SUNLIGHT" color={SUN} size={22} s={pop(t, kk.sun)} />
      <Chip x={px + 40} y={py + 488} text="NUTRIENTS" color={GREEN} size={22} s={pop(t, kk.food)} />
      {/* harvest meter */}
      <g transform={`translate(${px + 30},${py + 590})`} opacity={pop(t, kk.harvest - 1.6) > 0.1 ? 1 : 0}>
        <text x={0} y={-10} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={3} fill={DIM}>HARVEST</text>
        <rect x={0} y={4} width={640} height={22} rx={11} fill="#0b1115" stroke="#2a3a44" strokeWidth={2} />
        <rect x={3} y={7} width={Math.max(8, 634 * (1 - harvestP * 0.5))} height={16} rx={8} fill={harvestP > 0.5 ? RED : GREEN} />
      </g>
    </g>
  );
};

const Clock: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={64} fill="#111a20" stroke={AMBER} strokeWidth={6} />
    {Array.from({ length: 12 }).map((_, i) => <path key={i} d="M 0 -52 V -44" stroke={AMBER} strokeWidth={3} transform={`rotate(${i * 30})`} />)}
    <path d="M0 0 V-42" stroke={TEXT} strokeWidth={6} strokeLinecap="round" transform={`rotate(${t * 220})`} />
    <path d="M0 0 V-28" stroke={AMBER} strokeWidth={7} strokeLinecap="round" transform={`rotate(${t * 18})`} />
    <circle r={6} fill={AMBER} />
  </g>
);
const Person: React.FC<{ x: number; y: number; t: number; i: number }> = ({ x, y, t, i }) => {
  const bob = Math.sin(t * 5 + i) * 5;
  return (
    <g transform={`translate(${x},${y + bob})`}>
      <circle cx={0} cy={-52} r={13} fill="none" stroke={AMBER} strokeWidth={5} />
      <path d={`M0 -38 L 14 ${-6 + bob * 0.4} M0 -38 V ${6}`} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
      <path d={`M0 6 L -14 40 M0 6 L 14 40`} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
const Jug: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M-34 -46 H18 L34 -24 V50 H-34 Z" fill="rgba(255,90,78,0.1)" stroke={RED} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-20} y={-62} width={30} height={16} rx={4} fill="none" stroke={RED} strokeWidth={5} />
    <rect x={-27} y={14 + Math.sin(t * 2) * 3} width={54} height={30} fill={RED} opacity={0.4} />
    <path d="M-12 -4 H 12" stroke={RED} strokeWidth={5} />
  </g>
);

/** the top-down field used for "spray everything" and "treat only the weed" */
const FieldTop: React.FC<{ t: number; kk: ReturnType<typeof s2Times> }> = ({ t, kk }) => {
  const a0 = kk.spraying + 0.3, a1 = kk.wastes - 0.1;           // whole-field sweep
  const sweep = prog(t, a0, a1, eio);
  const bandX = FX + sweep * FW;
  const showWaste = prog(t, kk.wastes - 0.1, kk.wastes + 0.6);
  const drift = prog(t, kk.affect - 0.1, kk.affect + 1.6);
  const phaseB = t >= kk.what - 0.3;
  const scan = prog(t, kk.find - 0.2, kk.find + 2.0, eio);
  const fade = phaseB ? prog(t, kk.what - 0.3, kk.what + 0.5) : 0;
  const crop3 = [18, 33, 47];
  return (
    <g>
      <rect x={FX} y={FY} width={FW} height={FH} rx={14} fill="#2b1f18" stroke="#3b2c22" strokeWidth={3} />
      {Array.from({ length: ROWS }).map((_, i) => <rect key={i} x={FX} y={FY + (FH / ROWS) * (i + 0.5) - 20} width={FW} height={40} fill="#3a291f" />)}
      {CROPS.map((c, i) => <CropTop key={i} x={c.x} y={c.y} s={0.8} rot={rnd(i) * 70} />)}
      {WEEDS.map((p, i) => <WeedTop key={i} x={FX + p.x - 0} y={FY + p.y * 0.95 - 20} s={1.35} rot={rnd(i + 20) * 360} color="#ff4fa6" />)}
      {/* phase A: spray everything */}
      {!phaseB || fade < 1 ? (
        <g opacity={1 - fade}>
          <rect x={FX} y={FY} width={Math.max(0, bandX - FX)} height={FH} rx={14} fill={CYAN} opacity={0.22} />
          {sweep > 0 && sweep < 1 && <rect x={bandX - 5} y={FY - 20} width={10} height={FH + 40} rx={5} fill={CYAN2} opacity={0.9} />}
          {sweep > 0 && sweep < 1 && Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={bandX - rnd(i) * 70} cy={FY + rnd(i + 7) * FH} r={3 + rnd(i + 3) * 3} fill={CYAN2} opacity={0.7} />)}
          {/* wasted: bare spots */}
          {Array.from({ length: 14 }).map((_, i) => {
            const x = FX + 120 + rnd(i + 40) * (FW - 240), y = FY + 60 + rnd(i + 50) * (FH - 120);
            return <g key={i} opacity={showWaste * (x < bandX ? 1 : 0)} transform={`translate(${x},${y})`}><circle r={22} fill="none" stroke="#9aa9b1" strokeWidth={3} strokeDasharray="4 5" /><path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="#9aa9b1" strokeWidth={4} strokeLinecap="round" /></g>;
          })}
          {/* drift onto crops */}
          {crop3.map((ci, i) => {
            const c = CROPS[ci];
            const p = clamp(drift * 1.6 - i * 0.25);
            return (
              <g key={i} opacity={p > 0 ? 1 : 0}>
                <Flow t={t} a={[c.x - 180, c.y + 110]} b={[c.x, c.y]} bend={-40} n={5} speed={0.8} color={CYAN2} r={5} o={drift * (1 - clamp((t - kk.plants - 0.6) * 1.5))} seed={i * 7} />
                <circle cx={c.x} cy={c.y} r={40} fill="none" stroke={RED} strokeWidth={5} opacity={clamp(p * 2 - 0.8)} />
              </g>
            );
          })}
        </g>
      ) : null}
      {/* phase B: find each weed, treat only that weed */}
      {phaseB && (
        <g opacity={fade}>
          <rect x={FX} y={FY} width={FW} height={FH} rx={14} fill="#2b1f18" opacity={0} />
          {/* scanner */}
          {scan > 0 && scan < 1 && <rect x={FX + scan * FW - 3} y={FY - 20} width={6} height={FH + 40} fill={CYAN} opacity={0.9} />}
          {WEEDS.map((p, i) => {
            const wx = FX + p.x, wy = FY + p.y * 0.95 - 20;
            const found = clamp((t - (kk.find - 0.2 + (p.x / FW) * 2.2 * 0.92 + (FX / FW) * 2)) * 4);
            const shot = clamp((t - (kk.treat + 0.15 + i * 0.28)) * 3.2);
            return (
              <g key={i}>
                <circle cx={wx} cy={wy} r={34} fill="none" stroke={MAGENTA} strokeWidth={4.5} opacity={found} strokeDasharray="6 5" />
                {shot > 0 && shot < 1 && <Droplet x={wx} y={wy - 120 * (1 - shot)} s={0.9} />}
                {shot >= 1 && <circle cx={wx} cy={wy} r={34 + 10 * Math.sin(clamp((t - (kk.treat + 0.15 + i * 0.28) - 0.33) * 2) * 3.14)} fill={CYAN} opacity={0.28} />}
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};

export const S2: React.FC<{ trayFly?: number }> = () => {
  const t = useT();
  const kk = s2Times();
  const harvestP = prog(t, kk.compete + 2, kk.harvest + 0.4);
  const A = t < kk.removing - 0.2;
  const B = t >= kk.removing - 0.4 && t < kk.spraying - 0.1;
  const C = t >= kk.spraying - 0.4;
  const D = t >= kk.what - 0.2;
  const ob = (a: number, b: number) => prog(t, a, a + 0.5) * (1 - prog(t, b - 0.5, b));
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Bg t={t} />
      <svg width={1920} height={1080} style={FULL}>
        {A && <Section t={t} harvestP={harvestP} kk={kk} />}
        {B && (
          <g opacity={ob(kk.removing - 0.4, kk.spraying - 0.1)}>
            <rect x={1130} y={150} width={700} height={640} rx={16} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
            <g opacity={pop(t, kk.time) > 0.05 ? 1 : 0.15}>
              <Clock x={1280} y={330} t={t - kk.time} s={pop(t, kk.time)} />
              <text x={1280} y={440} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={4} fill={AMBER}>TIME</text>
            </g>
            <g opacity={pop(t, kk.labour) > 0.05 ? 1 : 0}>
              <g transform={`translate(1480,330) scale(${pop(t, kk.labour)})`}>{[-50, 0, 50].map((dx, i) => <Person key={i} x={dx} y={0} t={t} i={i} />)}</g>
              <text x={1480} y={440} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={4} fill={AMBER}>LABOUR</text>
            </g>
            <g opacity={pop(t, kk.killer) > 0.05 ? 1 : 0}>
              <g transform={`translate(1680,330) scale(${pop(t, kk.killer)})`}><Jug x={0} y={0} t={t} /></g>
              <text x={1680} y={440} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={4} fill={RED}>WEEDKILLER</text>
            </g>
            <g opacity={clamp((t - kk.killer) * 2)}>
              <text x={1480} y={560} textAnchor="middle" fontFamily={MONO} fontWeight={500} fontSize={24} letterSpacing={3} fill={DIM}>THE BIGGER THE FIELD, THE BIGGER ALL THREE</text>
            </g>
          </g>
        )}
        {C && (
          <g opacity={prog(t, kk.spraying - 0.4, kk.spraying + 0.3)}>
            <FieldTop t={t} kk={kk} />
          </g>
        )}
      </svg>
      {A && (
        <>
          <PhotoCard file="field_weedy.png" x={80} y={150} w={1000} h={640} t={t} from={SEC_START(2)} to={kk.removing} o={ob(SEC_START(2) - 0.1, kk.removing - 0.1)} bracket={MAGENTA} />
          <Chip x={130} y={206} text="WEEDS EVERYWHERE" color={MAGENTA} size={24} s={pop(t, SEC_START(2) + 0.5)} />
          <Title x={140} y={820} text="Weeds fight crops for everything" o={prog(t, kk.compete, kk.compete + 0.7)} size={44} />
        </>
      )}
      {B && (
        <>
          <PhotoCard file="hand_weeding.png" x={80} y={150} w={1000} h={640} t={t} from={kk.removing} to={kk.spraying} o={ob(kk.removing - 0.4, kk.spraying - 0.1)} bracket={AMBER} />
          <Title x={140} y={820} text="Taking them out is slow work" o={prog(t, kk.removing, kk.removing + 0.7)} size={44} />
        </>
      )}
      {C && (
        <>
          <Chip x={160} y={110} text="SPRAY THE WHOLE FIELD" color={CYAN} s={pop(t, kk.spraying) * (1 - prog(t, kk.what - 0.5, kk.what - 0.1))} />
          <Chip x={160} y={955} text="WASTED" color="#9aa9b1" s={pop(t, kk.wastes) * (1 - prog(t, kk.what - 0.5, kk.what - 0.1))} />
          <Chip x={420} y={955} text="DRIFTS ONTO CROPS" color={RED} s={pop(t, kk.affect) * (1 - prog(t, kk.what - 0.5, kk.what - 0.1))} />
        </>
      )}
      {D && (
        <>
          <Chip x={160} y={110} text="FIND EACH WEED" color={MAGENTA} s={pop(t, kk.find)} />
          <Chip x={560} y={110} text="TREAT ONLY THAT WEED" color={CYAN} s={pop(t, kk.treat)} />
          <div style={{ position: "absolute", right: 150, top: 108, transform: `translateY(-50%) rotate(-3deg) scale(${1 + (1 - pop(t, kk.researchers + 0.2)) * 0.8})`, opacity: clamp((t - kk.researchers - 0.2) * 5), border: `5px solid ${GREEN}`, color: GREEN, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 5, padding: "4px 20px 8px", borderRadius: 10, background: "rgba(15,20,24,0.8)" }}>SHOWN BY RESEARCHERS</div>
        </>
      )}
      {/* "our concept goes further": sun + no driver */}
      {t >= kk.our - 0.1 && (
        <AbsoluteFill>
          <AbsoluteFill style={{ background: `rgba(10,14,17,${0.78 * prog(t, kk.our - 0.1, kk.our + 0.4) * (1 - prog(t, kk.self + 1.4, kk.self + 2.1))})` }} />
          <svg width={1920} height={1080} style={FULL}>
            <g transform={`translate(${lerp(640, 600, 0)},${lerp(520, 520, 0)}) scale(${pop(t, kk.solar - 0.2) * (1 - prog(t, kk.self + 1.2, kk.self + 2.0))})`}>
              <circle r={130} fill="none" stroke={SUN} strokeWidth={8} />
              <circle r={64} fill={SUN} />
              {Array.from({ length: 12 }).map((_, i) => <path key={i} d="M 92 0 H 118" stroke={SUN} strokeWidth={8} strokeLinecap="round" transform={`rotate(${i * 30 + t * 30})`} />)}
              <text y={200} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} letterSpacing={6} fill={SUN}>SOLAR</text>
            </g>
            <g transform={`translate(1280,520) scale(${pop(t, kk.self - 0.1) * (1 - prog(t, kk.self + 1.2, kk.self + 2.0))})`}>
              <circle r={130} fill="none" stroke={AMBER} strokeWidth={8} />
              <circle r={78} fill="none" stroke={AMBER} strokeWidth={9} />
              <circle r={14} fill={AMBER} />
              <path d="M-78 0 H-14 M78 0 H14 M0 14 V78" stroke={AMBER} strokeWidth={9} strokeLinecap="round" />
              <path d="M-110 -110 L110 110" stroke={RED} strokeWidth={12} strokeLinecap="round" opacity={clamp((t - kk.self - 0.5) * 3)} />
              <text y={200} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} letterSpacing={6} fill={AMBER}>NO DRIVER</text>
            </g>
          </svg>
        </AbsoluteFill>
      )}
      <Tag />
    </AbsoluteFill>
  );
};
