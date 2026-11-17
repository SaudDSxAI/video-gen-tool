import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, wordAt as w, TOTAL, FPS, VOICE_END } from "./common";
import { partR } from "./Build";
import { ANCHOR, Bg, Chip, CropTop, FULL, Glyph, RobotSide, Tag, Title, WeedTop, useT } from "./Parts";
import type { PartKey } from "./Parts";

/* ============================================================ S8: the limits, the building blocks, the question */
export const s8Times = () => ({
  chall: w(8, "challenges"), wind: w(8, "wind"), droplets: w(8, "droplets"), target: w(8, "target"),
  nozzles: w(8, "nozzles"), clog: w(8, "clog"), ai: w(8, "ai"), mis: w(8, "misidentify"), plant: w(8, "plant"),
  some: w(8, "some"), more: w(8, "more"), treatment: w(8, "treatment"),
  resist: w(8, "resistant"), killer: w(8, "killer"), time: w(8, "time"), wider: w(8, "wider"), manage: w(8, "management"),
  most: w(8, "most"), joining: w(8, "joining"), reliable: w(8, "reliable"), engineering: w(8, "engineering"), testing: w(8, "testing"),
  but: w(8, "but"), blocks: w(8, "blocks"), exist: w(8, "exist"),
  solar: w(8, "solar"), precise: w(8, "precise"), machine: w(8, "machine"), obstacle: w(8, "obstacle"), targeted: w(8, "targeted"), shown: w(8, "shown"),
  exciting: w(8, "exciting"), happens: w(8, "happens"), built: w(8, "built"), together: w(8, "together"),
  would: w(8, "would"), trust: w(8, "trust"), farm: w(8, "farm", 1), comments: w(8, "comments"), follow: w(8, "follow"), concepts: w(8, "concepts"), technology: w(8, "technology"),
});
const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) => clamp((t - a) / fi) * (1 - clamp((t - (b - fo)) / fo));

const Panel: React.FC<{ x: number; y: number; w: number; h: number; o: number; color: string; label: string; children?: React.ReactNode }> = ({ x, y, w: ww, h, o, color, label, children }) => (
  <g transform={`translate(${x},${y + (1 - o) * 24})`} opacity={o}>
    <rect width={ww} height={h} rx={16} fill="#111a20" stroke="#2a3a44" strokeWidth={3} />
    <rect width={ww} height={6} rx={3} y={0} fill={color} opacity={0.9} />
    <text x={22} y={42} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={3} fill={color}>{label}</text>
    {children}
  </g>
);

/* ---------- the four small failure demos ---------- */
const WindDemo: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const wind = prog(t, a, a + 0.8);
  return (
    <g>
      <rect x={196} y={70} width={90} height={26} rx={8} fill="#10161a" stroke={AMBER} strokeWidth={4} />
      <path d="M241 96 V110" stroke={AMBER} strokeWidth={8} strokeLinecap="round" />
      {Array.from({ length: 14 }).map((_, j) => {
        const ph = ((t * 0.8 + j / 14) % 1);
        const x = 241 + wind * 210 * ph * ph + (rnd(j) - 0.5) * 8, y = 118 + ph * 190;
        return <path key={j} d="M0 -9 C 5 -1 6 3 6 5 A6 6 0 0 1 -6 5 C -6 3 -5 -1 0 -9 Z" transform={`translate(${x},${y})`} fill={CYAN} opacity={0.9 * (1 - ph * 0.5)} />;
      })}
      <WeedTop x={241} y={318} s={1.2} />
      <circle cx={241} cy={318} r={34} fill="none" stroke={MAGENTA} strokeWidth={3} />
      {[0, 1, 2].map((r) => (
        <g key={r} transform={`translate(${470 + ((t * 120 + r * 90) % 280)},${140 + r * 56})`} opacity={wind * (1 - ((t * 120 + r * 90) % 280) / 280)}>
          <path d="M-60 0 H40 M20 -16 L44 0 L20 16" fill="none" stroke={CYAN2} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  );
};
const ClogDemo: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const c = prog(t, a, a + 0.7);
  return (
    <g>
      <rect x={196} y={70} width={90} height={26} rx={8} fill="#10161a" stroke={AMBER} strokeWidth={4} />
      <path d="M232 96 V120 H250 V96" fill="#10161a" stroke={AMBER} strokeWidth={5} strokeLinejoin="round" />
      {/* spray cone shrinks to a dribble */}
      <path d={`M 241 122 L ${241 - 70 * (1 - c) - 6} 300 L ${241 + 70 * (1 - c) + 6} 300 Z`} fill={CYAN} opacity={0.5 * (1 - c * 0.8)} />
      {c > 0.1 && <circle cx={241} cy={123} r={11 * c} fill="#6b7a84" stroke={DIM} strokeWidth={3} />}
      {c > 0.5 && <path d="M 241 130 V 220" stroke={CYAN} strokeWidth={4} strokeDasharray="4 14" strokeDashoffset={-t * 60} />}
      {c > 0.4 && <path d="M 200 180 L 282 262 M 282 180 L 200 262" stroke={RED} strokeWidth={9} strokeLinecap="round" opacity={c} />}
      <WeedTop x={241} y={318} s={1.2} />
    </g>
  );
};
const MisDemo: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const box = pop(t, a), x = prog(t, b - 0.2, b + 0.4);
  return (
    <g>
      <CropTop x={241} y={210} s={2.3} rot={15} />
      <CropTop x={90} y={290} s={1.2} rot={50} /><CropTop x={400} y={290} s={1.2} rot={80} />
      <g transform={`translate(241,210) scale(${box})`}>
        <rect x={-76} y={-76} width={152} height={152} fill="none" stroke={MAGENTA} strokeWidth={5} strokeDasharray="14 8" />
        <rect x={-76} y={-110} width={116} height={32} fill={MAGENTA} />
        <text x={-66} y={-86} fontFamily={MONO} fontWeight={700} fontSize={22} fill={BG} letterSpacing={2}>WEED?</text>
      </g>
      {x > 0 && <circle cx={241} cy={210} r={30 + x * 55} fill="none" stroke={CYAN} strokeWidth={5} opacity={1 - x * 0.6} />}
      {x > 0.4 && <path d="M 190 160 L 292 262 M 292 160 L 190 262" stroke={RED} strokeWidth={9} strokeLinecap="round" opacity={clamp((x - 0.4) * 3)} />}
    </g>
  );
};
const AgainDemo: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const one = prog(t, a, a + 0.6), two = prog(t, a + 1.2, a + 1.9);
  const alive = 1 - two;
  return (
    <g>
      <WeedTop x={241} y={210} s={3.2 * (0.8 + 0.2 * alive)} rot={20} o={lerp(1, 0.5, one) * alive + 0.05} />
      {one > 0 && <circle cx={241} cy={210} r={40 + one * 60} fill="none" stroke={CYAN} strokeWidth={5} opacity={clamp(1 - (one - 0.3) * 1.4) * 0.9} />}
      {two > 0 && <circle cx={241} cy={210} r={40 + two * 60} fill="none" stroke={CYAN} strokeWidth={5} opacity={clamp(1 - (two - 0.3) * 1.4) * 0.9} />}
      <g transform="translate(480,150)">
        <rect width={300} height={52} rx={10} fill="rgba(15,20,24,0.8)" stroke={CYAN} strokeWidth={3} opacity={one} />
        <text x={150} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={24} fill={CYAN} letterSpacing={3} opacity={one}>TREATMENT 1</text>
        <g transform="translate(0,76)" opacity={two}><rect width={300} height={52} rx={10} fill="rgba(15,20,24,0.8)" stroke={GREEN} strokeWidth={3} /><text x={150} y={34} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={24} fill={GREEN} letterSpacing={3}>TREATMENT 2</text></g>
      </g>
    </g>
  );
};

/* ---------- resistance illustration ---------- */
const Generation: React.FC<{ stage: number; x: number; y: number; o: number; label: string; sub: string; col: string }> = ({ stage, x, y, o, label, sub, col }) => {
  const dots = Array.from({ length: 30 }).map((_, i) => ({ x: 40 + (i % 6) * 58 + (rnd(i) - 0.5) * 16, y: 70 + Math.floor(i / 6) * 58 + (rnd(i + 3) - 0.5) * 14, tough: i === 4 || i === 21 }));
  return (
    <g transform={`translate(${x},${y + (1 - o) * 24})`} opacity={o}>
      <rect width={400} height={400} rx={16} fill="#2b1f18" stroke="#3b2c22" strokeWidth={3} />
      {dots.map((d, i) => {
        const tough = d.tough || (stage >= 2 && i % 3 === 1) || stage === 3;
        const show = stage === 0 || stage === 1 ? (stage === 0 ? true : d.tough) : stage === 2 ? d.tough || i % 3 === 1 : true;
        if (!show) return null;
        return (
          <g key={i}>
            <WeedTop x={d.x} y={d.y} s={0.95} rot={rnd(i + 9) * 360} color={tough ? CYAN : MAGENTA} />
            {tough && <circle cx={d.x} cy={d.y} r={28} fill="none" stroke={CYAN2} strokeWidth={3} />}
          </g>
        );
      })}
      <text x={0} y={440} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={3} fill={col}>{label}</text>
      <text x={0} y={474} fontFamily={MONO} fontWeight={500} fontSize={20} letterSpacing={2} fill={DIM}>{sub}</text>
    </g>
  );
};

/* ---------- "wires": everything must work together ---------- */
const WIRE_PARTS: PartKey[] = ["solar", "battery", "tank", "cams", "leds", "nozzles", "gps", "lidar", "radar"];

/* ============================================================ the scene */
export const S8: React.FC = () => {
  const t = useT();
  const k = s8Times();
  const pr = partR(t);
  const H = k.together;

  const C1 = win(t, 0, k.resist - 0.4, 0.01, 0.5);
  const C2a = win(t, k.resist - 0.4, k.wider - 0.5, 0.5, 0.5);
  const C2b = win(t, k.wider - 0.5, k.most - 0.3, 0.5, 0.5);
  const C3 = win(t, k.most - 0.3, k.but - 0.2, 0.5, 0.5);
  const C4 = win(t, k.but - 0.2, k.happens + 1.2, 0.5, 0.01);
  const BP = win(t, k.happens + 0.1, H + 0.6, 0.8, 0.9);
  const PH = prog(t, H - 0.3, H + 0.9);

  /* stage-2 "cards" */
  const cards: { k: PartKey; label: string; at: number }[] = [
    { k: "solar", label: "SOLAR-POWERED FARM ROBOTS", at: k.solar },
    { k: "gps", label: "PRECISE POSITIONING", at: k.precise },
    { k: "cams", label: "MACHINE VISION", at: k.machine },
    { k: "lidar", label: "OBSTACLE DETECTION", at: k.obstacle },
    { k: "nozzles", label: "TARGETED SPRAYING", at: k.targeted },
  ];
  const merge = prog(t, k.happens - 0.4, k.happens + 0.8, eio);

  const fadeOut = clamp((t - (VOICE_END + 0.5)) / (TOTAL / FPS - VOICE_END - 0.6));

  return (
    <AbsoluteFill>
      <Bg t={t} />

      {/* ---------------- C1: challenges ---------------- */}
      {C1 > 0.01 && (
        <AbsoluteFill style={{ opacity: C1 }}>
          <svg width={1920} height={1080} style={FULL}>
            <Panel x={100} y={170} w={820} h={370} o={prog(t, k.wind - 0.3, k.wind + 0.3)} color={CYAN} label="WIND"><WindDemo t={t} a={k.droplets - 0.2} /></Panel>
            <Panel x={1000} y={170} w={820} h={370} o={prog(t, k.clog - 0.5, k.clog + 0.1)} color={AMBER} label="NOZZLES"><ClogDemo t={t} a={k.clog - 0.1} /></Panel>
            <Panel x={100} y={575} w={820} h={370} o={prog(t, k.ai - 0.3, k.ai + 0.3)} color={MAGENTA} label="THE AI"><MisDemo t={t} a={k.mis - 0.2} b={k.plant} /></Panel>
            <Panel x={1000} y={575} w={820} h={370} o={prog(t, k.some - 0.3, k.some + 0.3)} color={GREEN} label="SOME WEEDS"><AgainDemo t={t} a={k.more - 0.3} /></Panel>
          </svg>
          <Chip x={960} y={100} text="BUT THERE ARE STILL CHALLENGES" color={RED} size={32} align="center" s={pop(t, k.chall - 0.3)} />
          <Chip x={690} y={228} text="WIND BLOWS DROPLETS AWAY" color={CYAN} size={22} align="center" s={pop(t, k.droplets)} fill="rgba(15,20,24,0.9)" />
          <Chip x={1590} y={228} text="NOZZLES CAN CLOG" color={AMBER} size={22} align="center" s={pop(t, k.clog)} fill="rgba(15,20,24,0.9)" />
          <Chip x={690} y={633} text="THE AI CAN MISIDENTIFY A PLANT" color={MAGENTA} size={22} align="center" s={pop(t, k.mis)} fill="rgba(15,20,24,0.9)" />
          <Chip x={1590} y={633} text="MORE THAN ONE TREATMENT" color={GREEN} size={22} align="center" s={pop(t, k.more)} fill="rgba(15,20,24,0.9)" />
        </AbsoluteFill>
      )}

      {/* ---------------- C2a: resistance ---------------- */}
      {C2a > 0.01 && (
        <AbsoluteFill style={{ opacity: C2a }}>
          <svg width={1920} height={1080} style={FULL}>
            <Generation stage={0} x={100} y={260} o={prog(t, k.resist, k.resist + 0.5)} label="BEFORE" sub="MOSTLY EASY TO KILL" col={MAGENTA} />
            <Generation stage={1} x={540} y={260} o={prog(t, k.killer, k.killer + 0.5)} label="SPRAY" sub="THE TOUGH ONES SURVIVE" col={CYAN} />
            <Generation stage={2} x={980} y={260} o={prog(t, k.time - 0.1, k.time + 0.5)} label="AGAIN AND AGAIN" sub="THEY MULTIPLY" col={CYAN} />
            <Generation stage={3} x={1420} y={260} o={prog(t, k.time + 0.6, k.time + 1.1)} label="OVER TIME" sub="RESISTANT" col={RED} />
            {[0, 1, 2].map((i) => <path key={i} d={`M ${505 + i * 440} 460 H ${535 + i * 440}`} stroke={DIM} strokeWidth={6} strokeLinecap="round" opacity={prog(t, [k.killer, k.time, k.time + 0.6][i], [k.killer, k.time, k.time + 0.6][i] + 0.5)} />)}
          </svg>
          <Chip x={960} y={140} text="WEEDS CAN BECOME RESISTANT TO A WEEDKILLER" color={RED} size={32} align="center" s={pop(t, k.resist - 0.2)} />
          <Chip x={960} y={900} text="ILLUSTRATION ONLY, NOT A MEASURED NUMBER" color={DIM} size={19} align="center" s={pop(t, k.time)} />
        </AbsoluteFill>
      )}

      {/* ---------------- C2b: a wider plan ---------------- */}
      {C2b > 0.01 && (
        <AbsoluteFill style={{ opacity: C2b }}>
          {(() => {
            const join = prog(t, k.wider - 0.3, k.manage - 0.2, eio);
            const lx = lerp(250, 520, join), rx = lerp(1230, 960, join);
            return (
              <svg width={1920} height={1080} style={FULL}>
                <g transform={`translate(${lx},330)`}>
                  <path d="M0 0 H400 V130 a 40 40 0 1 1 0 80 V400 H0 Z" fill="rgba(255,176,32,0.1)" stroke={AMBER} strokeWidth={6} strokeLinejoin="round" />
                  <text x={200} y={180} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={56} fill={AMBER}>ROBOT</text>
                  <g transform="translate(200,290) scale(1.6)"><Glyph k="nozzles" c={AMBER} /></g>
                </g>
                <g transform={`translate(${rx},330)`}>
                  <path d="M0 0 H400 V400 H0 V210 a 40 40 0 1 0 0 -80 Z" fill="rgba(238,243,245,0.07)" stroke={TEXT} strokeWidth={6} strokeLinejoin="round" />
                  <text x={200} y={170} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={44} fill={TEXT}>OTHER</text>
                  <text x={200} y={226} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={44} fill={TEXT}>METHODS</text>
                </g>
                <rect x={470} y={290} width={1000} height={480} rx={26} fill="none" stroke={GREEN} strokeWidth={5} strokeDasharray="22 14" opacity={prog(t, k.manage - 0.3, k.manage + 0.4)} />
              </svg>
            );
          })()}
          <Chip x={960} y={170} text="A WIDER WEED MANAGEMENT PLAN" color={GREEN} size={40} align="center" s={pop(t, k.wider - 0.2)} />
        </AbsoluteFill>
      )}

      {/* ---------------- C3: joining it all up is the hard part ---------------- */}
      {C3 > 0.01 && (
        <AbsoluteFill style={{ opacity: C3 }}>
          {(() => {
            const rx = 460, ry = 190, rs = 1.0;
            const chip = { x: rx + ANCHOR.computer.x * rs, y: ry + ANCHOR.computer.y * rs };
            const wires = prog(t, k.joining, k.reliable + 0.4);
            return (
              <svg width={1920} height={1080} style={FULL}>
                <RobotSide x={rx} y={ry} s={rs} r={pr} wheelRot={0} batt={0.85} />
                {WIRE_PARTS.map((pk, i) => {
                  const a = (ANCHOR as Record<string, { x: number; y: number }>)[pk];
                  const ax = rx + a.x * rs, ay = ry + a.y * rs;
                  const lift = 70 + (i % 3) * 38;
                  const d = `M ${ax} ${ay} C ${ax} ${ay - lift} ${chip.x} ${chip.y - lift - 40} ${chip.x} ${chip.y}`;
                  const p = clamp(wires * 1.6 - i * 0.07);
                  return (
                    <g key={pk}>
                      <path d={d} fill="none" stroke={CYAN} strokeWidth={4} pathLength={1} strokeDasharray={`${p} 1`} opacity={0.85} />
                      {p >= 1 && <path d={d} fill="none" stroke={CYAN2} strokeWidth={5} strokeDasharray="6 40" strokeDashoffset={-t * 90 - i * 10} opacity={0.9} />}
                      <circle cx={ax} cy={ay} r={9} fill={BG} stroke={CYAN2} strokeWidth={3} opacity={p} />
                    </g>
                  );
                })}
                <circle cx={chip.x} cy={chip.y} r={20 + 8 * Math.sin(t * 6)} fill="none" stroke={CYAN2} strokeWidth={4} opacity={wires} />
              </svg>
            );
          })()}
          <Chip x={960} y={140} text="JOINING ALL OF THIS INTO ONE RELIABLE ROBOT" color={CYAN} size={34} align="center" s={pop(t, k.joining - 0.2)} />
          <Chip x={600} y={845} text="A LOT OF ENGINEERING" color={AMBER} size={34} align="center" s={pop(t, k.engineering - 0.1)} />
          <Chip x={1230} y={845} text="AND FIELD TESTING" color={GREEN} size={34} align="center" s={pop(t, k.testing - 0.2)} />
        </AbsoluteFill>
      )}

      {/* ---------------- C4: the building blocks already exist ---------------- */}
      {C4 > 0.01 && (
        <AbsoluteFill style={{ opacity: C4 }}>
          <svg width={1920} height={1080} style={FULL}>
            {cards.map((c, i) => {
              const o = prog(t, c.at - 0.2, c.at + 0.4, eo);
              const tx = 960 + (i - 2) * 350, ty = 540;
              const fx = lerp(tx, 960, merge * merge), fy = lerp(ty, 520, merge * merge);
              const sc = lerp(1, 0.25, merge * merge);
              const ok = pop(t, k.shown + 0.1 + i * 0.22);
              return (
                <g key={c.k} transform={`translate(${fx},${fy + (1 - o) * 40}) scale(${sc})`} opacity={o * (1 - clamp((merge - 0.7) * 3.3))}>
                  <rect x={-155} y={-190} width={310} height={380} rx={20} fill="#111a20" stroke={t >= k.shown + 0.1 + i * 0.22 ? GREEN : "#2a3a44"} strokeWidth={4} />
                  <g transform="translate(0,-70) scale(3.6)"><Glyph k={c.k} c={c.k === "solar" ? SUN : AMBER} /></g>
                  <text x={0} y={70} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={21} fill={TEXT}>{c.label.split(" ").slice(0, 2).join(" ")}</text>
                  <text x={0} y={104} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={21} fill={TEXT}>{c.label.split(" ").slice(2).join(" ")}</text>
                  <g transform={`translate(110,-160) scale(${ok})`}><circle r={26} fill={GREEN} /><path d="M-12 0 L-3 10 L13 -10" fill="none" stroke={BG} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></g>
                  <rect x={-90} y={134} width={180} height={8} rx={4} fill="#0b1115" /><rect x={-90} y={134} width={180 * clamp(ok)} height={8} rx={4} fill={GREEN} />
                </g>
              );
            })}
          </svg>
          <Title x={960} y={140} text="The building blocks already exist" align="center" size={58} o={prog(t, k.but, k.but + 0.5) * (1 - prog(t, k.exciting - 0.6, k.exciting - 0.1))} />
          <Chip x={960} y={850} text="ALL SHOWN TO WORK" color={GREEN} size={34} align="center" s={pop(t, k.shown) * (1 - prog(t, k.exciting - 0.6, k.exciting - 0.1))} />
        </AbsoluteFill>
      )}

      {/* ---------------- the blueprint pulse before the reveal ---------------- */}
      {BP > 0.01 && (
        <AbsoluteFill style={{ opacity: BP }}>
          <svg width={1920} height={1080} style={FULL}>
            <RobotSide x={460} y={190} s={1} wheelRot={t * 20} glow={{ computer: 1, battery: 1, solar: 1, nozzles: 1, gps: 1, lidar: 1, radar: 1, cams: 1, tank: 1, motors: 1 }} sunHit={0.6} />
            {[0, 1, 2].map((q) => { const rr = ((t - k.happens) * 280 + q * 220) % 700; return <circle key={q} cx={960} cy={470} r={rr} fill="none" stroke={CYAN} strokeWidth={3} opacity={clamp(1 - rr / 700) * 0.5} />; })}
          </svg>
          <Title x={960} y={110} text="What happens when they work together?" align="center" size={60} o={prog(t, k.exciting, k.exciting + 0.6)} />
        </AbsoluteFill>
      )}

      {/* ---------------- the payoff: the robot in the field + the question ---------------- */}
      {PH > 0.01 && (
        <AbsoluteFill style={{ opacity: PH }}>
          <div style={{ position: "absolute", left: -12, top: -108, width: 1944, height: 1296, transform: `scale(${lerp(1.0, 1.07, prog(t, H - 0.3, TOTAL / FPS, (x) => x))})`, transformOrigin: "972px 648px" }}>
            <Img src={staticFile("weedbot/robot_sunset.png")} style={{ position: "absolute", inset: 0, width: 1944, height: 1296 }} />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(10,14,17,0) 52%, rgba(10,14,17,0.5) 100%)" }} />
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
          <Title x={1610} y={300} text="Would you trust" align="center" size={72} o={prog(t, k.would - 0.1, k.would + 0.5)} />
          <Title x={1610} y={388} text="a robot like this?" align="center" size={72} o={prog(t, k.would + 0.3, k.would + 0.9)} />
          <Title x={1610} y={496} text="to look after weeds on a farm" align="center" size={32} color={AMBER} o={prog(t, k.farm - 0.8, k.farm - 0.2)} />
          {/* comment bubble */}
          {(() => {
            const s = pop(t, k.comments - 0.3);
            const typing = prog(t, k.comments + 0.4, k.follow - 0.4);
            return s > 0.01 ? (
              <svg width={1920} height={1080} style={FULL}>
                <g transform={`translate(1600,720) scale(${s * 0.95})`}>
                  <path d="M-250 -110 H250 a 28 28 0 0 1 28 28 V70 a 28 28 0 0 1 -28 28 H-120 L-190 150 L-180 98 H-250 a 28 28 0 0 1 -28 -28 V-82 a 28 28 0 0 1 28 -28 Z" fill="rgba(15,20,24,0.88)" stroke={CYAN} strokeWidth={5} />
                  <circle cx={-205} cy={-50} r={26} fill={AMBER} /><rect x={-160} y={-62} width={230} height={14} rx={7} fill={TEXT} opacity={0.85} /><rect x={-160} y={-36} width={160} height={12} rx={6} fill={DIM} />
                  <circle cx={-205} cy={34} r={26} fill={GREEN} /><rect x={-160} y={22} width={280} height={14} rx={7} fill={TEXT} opacity={0.85 * typing} /><rect x={-160} y={48} width={200} height={12} rx={6} fill={DIM} opacity={typing} />
                  {[0, 1, 2].map((q) => <circle key={q} cx={150 + q * 26} cy={40} r={8} fill={CYAN} opacity={(1 - typing) * (0.4 + 0.6 * Math.max(0, Math.sin(t * 7 - q)))} />)}
                </g>
              </svg>
            ) : null;
          })()}
          {/* follow */}
          {(() => {
            const s = pop(t, k.follow - 0.2);
            const done = prog(t, k.concepts + 0.4, k.concepts + 0.9);
            return s > 0.01 ? (
              <div style={{ position: "absolute", left: 1600, top: 930, transform: `translate(-50%,-50%) scale(${s * (1 + 0.04 * Math.sin(t * 5) * (1 - done))})`, display: "flex", alignItems: "center", gap: 18, padding: "16px 44px", borderRadius: 60, background: done > 0.5 ? "rgba(74,222,128,0.18)" : AMBER, border: `4px solid ${done > 0.5 ? GREEN : AMBER}`, color: done > 0.5 ? GREEN : BG, fontFamily: MONT, fontWeight: 800, fontSize: 46, letterSpacing: 2, boxShadow: `0 0 40px ${done > 0.5 ? GREEN : AMBER}55` }}>
                {done > 0.5 ? "FOLLOWING" : "+ FOLLOW"}
              </div>
            ) : null;
          })()}
        </AbsoluteFill>
      )}

      <Tag />
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut * fadeOut, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
