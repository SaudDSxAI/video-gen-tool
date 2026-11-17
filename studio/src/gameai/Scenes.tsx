import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { Big, Label, Panel, Shot, fadeScene } from "./Parts";
import { COND, HUD, TECH } from "./fonts";
import { AMBER, BG, CYAN, LE, LS, SOFT, WHITE, appear, clamp, count, decay, eb, eo, lerp, prog, rnd, w } from "./common";

/* ------------------------------------------------------------------ little HUD icons (line style) */
const Ico: React.FC<{ n: "mic" | "crate" | "aim" | "compass"; size: number; color: string; t?: number }> = ({ n, size, color, t = 0 }) => {
  const s = { stroke: color, strokeWidth: 3.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      {n === "mic" && <g {...s}><rect x="24" y="8" width="16" height="30" rx="8" /><path d="M16 30c0 10 7 17 16 17s16-7 16-17M32 47v10M23 57h18" />{[0, 1, 2].map((i) => <path key={i} d={`M${54 + i * 0},${24 - (Math.sin(t * 9 + i * 1.7) * 5 + 5)}v${(Math.sin(t * 9 + i * 1.7) * 10 + 14)}`} style={{ transform: `translateX(${i * 4 - 4}px)` }} />)}</g>}
      {n === "crate" && <g {...s}><path d="M8 22l24-12 24 12v26L32 60 8 48z" /><path d="M8 22l24 12 24-12M32 34v26" /></g>}
      {n === "aim" && <g {...s}><circle cx="32" cy="32" r="18" /><path d="M32 4v14M32 46v14M4 32h14M46 32h14" /><circle cx="32" cy="32" r="2.5" fill={color} /></g>}
      {n === "compass" && <g {...s}><circle cx="32" cy="32" r="24" /><path d="M32 12l7 20-7 20-7-20z" style={{ transform: `rotate(${Math.sin(t * 2) * 25 + 40}deg)`, transformOrigin: "32px 32px" }} /></g>}
    </svg>
  );
};

/* ------------------------------------------------------------------ segmented bar (health-bar style) */
export const SegBar: React.FC<{ x: number; y: number; w: number; h: number; segs: number; fill: number; color: string; mark?: number; o?: number }> = ({ x, y, w: bw, h, segs, fill, color, mark = -1, o = 1 }) => {
  const gap = 5, sw = (bw - gap * (segs - 1)) / segs;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: bw, height: h, opacity: o, display: "flex", gap }}>
      {Array.from({ length: segs }, (_, i) => {
        const on = (i + 1) / segs <= fill + 1e-6, part = clamp((fill - i / segs) * segs);
        return (
          <div key={i} style={{ width: sw, height: h, background: "rgba(255,255,255,0.13)", position: "relative", transform: "skewX(-14deg)" }}>
            <div style={{ position: "absolute", inset: 0, background: color, opacity: on ? 1 : part > 0 ? part : 0, boxShadow: on ? `0 0 14px ${color}77` : "none" }} />
            {mark >= 0 && Math.abs((i + 0.5) / segs - mark) < 0.5 / segs && <div style={{ position: "absolute", inset: 0, background: WHITE, opacity: 0.9 }} />}
          </div>
        );
      })}
    </div>
  );
};

/* ================================================================== S1: the AI teammate */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("h1a");
  const tPubg = w("h1a", "pubg"), tAI = w("h1a", "ai"), tTeam = w("h1a", "teammate");
  const tL = w("h1b", "listens"), tLo = w("h1b", "loots"), tF = w("h1b", "fights"), tN = w("h1b", "navigates"), tOwn = w("h1b", "own");
  const end = LE("h1b") + 0.5;
  const title = appear(t, tPubg - 0.05, 0.35) * (1 - prog(t, tL - 0.25, tL + 0.05));
  const ally = appear(t, tAI - 0.05, 0.4) * (1 - prog(t, tL - 0.25, tL + 0.05));
  const lock = eo(prog(t, tTeam - 0.4, tTeam + 0.15));
  const grid = appear(t, tL - 0.2, 0.4) * (1 - prog(t, end - 0.2, end + 0.15));
  const cells = [
    { n: "mic" as const, label: "LISTENS", sub: "TO YOUR VOICE", at: tL },
    { n: "crate" as const, label: "LOOTS", sub: "ON ITS OWN", at: tLo },
    { n: "aim" as const, label: "FIGHTS", sub: "ON ITS OWN", at: tF },
    { n: "compass" as const, label: "NAVIGATES", sub: "ON ITS OWN", at: tN },
  ];
  const shake = decay(t, tPubg, 0.35) * 10;
  const zf = 1.05 + 0.15 * prog(t, 0, tL - 0.1);
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, 0, end, 0.2) }}>
      <Shot t={t} img="g1_squad" from={0} to={tL - 0.1} z0={1.05} z1={1.2} py0={20} py1={-40} filter="brightness(0.82) saturate(1.05)" glitch={[]} fade={0.01} />
      <Shot t={t} img="g2_voice" from={tL - 0.12} to={tLo - 0.1} z0={1.08} z1={1.2} px0={-14} px1={14} filter="brightness(0.85) saturate(1.1)" glitch={[tL - 0.12]} />
      <Shot t={t} img="g3_loot" from={tLo - 0.12} to={tF - 0.1} z0={1.08} z1={1.2} px0={14} px1={-14} filter="brightness(0.88) saturate(1.1)" glitch={[tLo - 0.12]} />
      <Shot t={t} img="g1_squad" from={tF - 0.12} to={end} z0={1.2} z1={1.34} px0={-40} px1={30} py0={-20} py1={-60} filter="brightness(0.82) saturate(1.1) hue-rotate(-6deg)" glitch={[tF - 0.12]} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.7) 0%, transparent 28%, transparent 55%, rgba(5,8,13,0.85) 100%)" }} />
      {/* targeting reticle locks on the teammate */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: (1 - prog(t, tL - 0.2, tL + 0.1)) * clamp(prog(t, a + 0.3, a + 0.7)) }}>
        <g transform={`translate(${540 + 365 * zf} ${960 - 30 * zf + shake}) rotate(${(1 - lock) * 60}) scale(${0.75 + (1 - lock) * 1.4})`} stroke={CYAN} strokeWidth="5" fill="none">
          <circle r="150" strokeDasharray="30 18" opacity={0.9} />
          <path d="M-200 0H-120M120 0H200M0-200V-120M0 120V200" />
          <path d="M-165-165v-45h45M165-165v-45h-45M-165 165v45h45M165 165v45h-45" strokeWidth="6" />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 205 + shake * 0.3, textAlign: "center", opacity: title }}>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 330, lineHeight: 0.86, color: WHITE, transform: `scale(${1 + (1 - eb(prog(t, tPubg - 0.05, tPubg + 0.35))) * 0.5})`, letterSpacing: 6, textShadow: "0 8px 40px rgba(0,0,0,0.6)" }}>PUBG</div>
      </div>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 520, textAlign: "center", opacity: ally, transform: `translateY(${(1 - ally) * 24}px)` }}>
        <span style={{ fontFamily: COND, fontWeight: 800, fontSize: 170, lineHeight: 1, color: CYAN, letterSpacing: 8, textShadow: `0 0 36px ${CYAN}99` }}>AI ALLY</span>
        <div style={{ fontFamily: TECH, fontSize: 30, letterSpacing: 8, color: WHITE, opacity: 0.85, marginTop: 6 }}>YOUR NEW TEAMMATE</div>
      </div>
      {/* ability grid */}
      <div style={{ opacity: grid }}>
        {cells.map((c, i) => {
          const on = prog(t, c.at - 0.05, c.at + 0.2), lit = t >= c.at - 0.05;
          const x = 104 + (i % 2) * 456, y = 770 + Math.floor(i / 2) * 250;
          return (
            <Panel key={i} x={x} y={y} w={416} h={218} accent={lit ? CYAN : "rgba(255,255,255,0.3)"} o={0.4 + 0.6 * on}>
              <div style={{ position: "absolute", left: 28, top: 34 }}><Ico n={c.n} size={88} color={lit ? CYAN : SOFT} t={t} /></div>
              <div style={{ position: "absolute", left: 136, top: 44, fontFamily: COND, fontWeight: 800, fontSize: 56, lineHeight: 1, color: lit ? WHITE : SOFT, letterSpacing: 2 }}>{c.label}</div>
              <div style={{ position: "absolute", left: 138, top: 118, fontFamily: TECH, fontSize: 24, letterSpacing: 3, color: lit ? CYAN : SOFT }}>{c.sub}</div>
              <div style={{ position: "absolute", left: 28, bottom: 24, width: 360 * on, height: 5, background: CYAN, opacity: 0.8 }} />
            </Panel>
          );
        })}
      </div>
      <Label x={0} y={1290} w={1080} align="center" mono text="ALLY DUO MODE  ·  RTX GPU REQUIRED" size={24} color={SOFT} o={grid * appear(t, tOwn, 0.5)} ls={5} />
    </AbsoluteFill>
  );
};

/* ================================================================== S2: the twist */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("t1") - 0.35, b = LE("t2") + 0.4;
  const tFut = w("t1", "future"), tGam = w("t1", "gaming"), tBut = w("t2", "but"), tPeople = w("t2", "people"), tSure = w("t2", "sure");
  const swap = tBut - 0.12;
  const bigA = appear(t, tFut - 0.1, 0.4) * (1 - prog(t, swap - 0.1, swap + 0.1));
  const bigB = appear(t, tGam - 0.05, 0.4) * (1 - prog(t, swap - 0.1, swap + 0.1));
  const butO = appear(t, tBut - 0.05, 0.3);
  const sure = eb(prog(t, tSure - 0.15, tSure + 0.3));
  const warn = Math.sin(t * 8) * 0.5 + 0.5;
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.25) }}>
      <Shot t={t} img="g4_rpg" from={a} to={tFut + 0.35} z0={1.06} z1={1.2} px0={-20} px1={20} filter="brightness(0.9) saturate(1.1)" fade={0.25} />
      <Shot t={t} img="g5_scifi" from={tFut + 0.3} to={swap} z0={1.06} z1={1.18} px0={20} px1={-10} filter="brightness(0.95) saturate(1.15)" glitch={[tFut + 0.3]} />
      <Shot t={t} img="g6_artist" from={swap} to={b} z0={1.06} z1={1.2} px0={0} px1={-20} filter="grayscale(0.6) brightness(0.7) contrast(1.05)" glitch={[swap]} tintColor={AMBER} tintA={0.45} dim={0.25} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.55) 0%, transparent 30%, transparent 55%, rgba(5,8,13,0.8) 100%)" }} />
      {/* t1: the shiny version */}
      <Label x={0} y={330} w={1080} align="center" text="SOUNDS LIKE" color={WHITE} size={44} ls={10} o={appear(t, a + 0.4, 0.4) * (1 - prog(t, swap - 0.1, swap + 0.1))} />
      <Big x={0} y={400} w={1080} align="center" text="THE FUTURE" size={230} color={CYAN} o={bigA} glow={1} />
      <Big x={0} y={620} w={1080} align="center" text="OF GAMING" size={230} color={WHITE} o={bigB} />
      {/* t2: the doubt */}
      <div style={{ position: "absolute", left: 0, width: 1080, top: 300, textAlign: "center", opacity: butO }}>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 360, lineHeight: 0.85, color: AMBER, transform: `scale(${1 + (1 - eb(prog(t, tBut - 0.05, tBut + 0.3))) * 0.4})`, textShadow: `0 0 40px ${AMBER}88` }}>BUT</div>
      </div>
      <Label x={0} y={720} w={1080} align="center" text="THE PEOPLE MAKING THESE GAMES" color={WHITE} size={44} ls={5} o={appear(t, tPeople - 0.1, 0.4)} />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 800, textAlign: "center", opacity: clamp(sure * 1.6), transform: `scale(${0.8 + 0.2 * sure})` }}>
        <div style={{ display: "inline-block", padding: "6px 36px 12px", background: "rgba(8,12,20,0.88)", borderLeft: `10px solid ${AMBER}`, borderRight: `10px solid ${AMBER}`, fontFamily: COND, fontWeight: 800, fontSize: 168, lineHeight: 1, color: AMBER, letterSpacing: 3, boxShadow: `0 0 ${30 + 30 * warn}px ${AMBER}66` }}>NOT SO SURE</div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== S3: 52% vs 18% */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("s1") - 0.35, b = LE("s2") + 0.5;
  const t52 = w("s1", "52%"), tHurt = w("s1", "hurting"), t18 = w("s2", "18%"), t24 = w("s2", "2024");
  const n52 = count(t, t52 - 0.05, 52, 1.2), p52 = eo(prog(t, t52 - 0.05, t52 + 1.2));
  const n18 = count(t, t18 - 0.05, 18, 0.7);
  const mark = prog(t, t24 - 0.1, t24 + 0.4);
  const arc = eo(prog(t, t18 + 0.35, t18 + 0.9));
  const BX = 104, BW = 872, BY = 1000;
  const hurt = appear(t, tHurt - 0.1, 0.4);
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.25) }}>
      <Shot t={t} img="g8_gamer" from={a} to={b} z0={1.1} z1={1.24} filter="blur(7px) brightness(0.5) saturate(0.9)" fade={0.25} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.4), rgba(5,8,13,0.75))" }} />
      <Label x={104} y={286} w={872} text="Generative AI is hurting gaming" size={39} color={WHITE} ls={4} o={appear(t, a + 0.4, 0.4)} />
      <Label x={104} y={352} w={872} mono text="SHARE OF GAME INDUSTRY PROFESSIONALS WHO AGREE" size={24} color={SOFT} ls={3} o={appear(t, a + 0.6, 0.4)} />
      <div style={{ position: "absolute", left: 90, top: 400, opacity: appear(t, t52 - 0.1, 0.25), fontFamily: COND, fontWeight: 800, fontSize: 520, lineHeight: 0.9, color: AMBER, textShadow: `0 0 ${50 * (1 - p52 * 0.5)}px ${AMBER}77`, letterSpacing: 2 }}>
        {n52}<span style={{ fontSize: 260 }}>%</span>
      </div>
      <SegBar x={BX} y={BY} w={BW} h={70} segs={50} fill={0.52 * p52} color={AMBER} mark={mark > 0.5 ? 0.18 : -1} o={appear(t, t52 - 0.1, 0.3)} />
      {/* the 2024 marker */}
      <div style={{ position: "absolute", left: BX + BW * 0.18 - 70, top: BY + 90, width: 140, textAlign: "center", opacity: mark }}>
        <div style={{ width: 4, height: 40 * mark, background: WHITE, margin: "-60px auto 10px", transformOrigin: "bottom" }} />
        <div style={{ fontFamily: TECH, fontSize: 30, letterSpacing: 4, color: SOFT }}>2024</div>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 96, lineHeight: 1, color: WHITE, opacity: prog(t, t18 - 0.1, t18 + 0.1) }}>{n18}%</div>
      </div>
      {/* the jump */}
      <div style={{ position: "absolute", left: BX + BW * 0.18, top: BY - 70, width: BW * 0.34 * arc, height: 6, background: AMBER, opacity: 0.95 }} />
      <div style={{ position: "absolute", left: BX + BW * 0.52 - 150, top: BY + 96, width: 300, textAlign: "center", opacity: arc }}>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 96, lineHeight: 1, color: AMBER }}>+{Math.round(34 * arc)}</div>
        <div style={{ fontFamily: TECH, fontSize: 26, letterSpacing: 4, color: AMBER }}>POINTS</div>
      </div>
      <Label x={0} y={1290} w={1080} align="center" mono text="GDC · STATE OF THE GAME INDUSTRY SURVEYS" size={24} color={SOFT} ls={4} o={appear(t, a + 1.2, 0.5)} />
    </AbsoluteFill>
  );
};

/* ================================================================== S4: the divide */
const Row: React.FC<{ y: number; img: string; tag: string; num: number; to: number; color: string; at: number; t: number; o: number }> = ({ y, img, tag, num, to, color, at, t, o }) => {
  const p = eo(prog(t, at - 0.05, at + 0.9));
  const inn = appear(t, at - 0.2, 0.4);
  return (
    <div style={{ opacity: o * inn, transform: `translateX(${(1 - inn) * 80}px)` }}>
      <Panel x={104} y={y} w={872} h={350} accent={color}>
        <div style={{ position: "absolute", left: 30, top: 28, width: 270, height: 290, overflow: "hidden", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 40px), calc(100% - 40px) 100%, 0 100%)" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${staticFile(`gameai/img/${img}.png`)})`, backgroundSize: "cover", backgroundPosition: "50% 40%", filter: "brightness(0.9) saturate(1.1)" }} />
        </div>
        <div style={{ position: "absolute", left: 330, top: 30, width: 520, fontFamily: TECH, fontSize: 27, letterSpacing: 3, color: SOFT, lineHeight: 1.25 }}>{tag}</div>
        <div style={{ position: "absolute", left: 326, top: 60, fontFamily: COND, fontWeight: 800, fontSize: 250, lineHeight: 1, color, letterSpacing: 1 }}>{Math.round(num * p)}<span style={{ fontSize: 120 }}>%</span></div>
        <SegBar x={330} y={286} w={520} h={34} segs={25} fill={(to / 100) * p} color={color} />
      </Panel>
    </div>
  );
};
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("d1") - 0.35, b = LE("d2") + 0.55;
  const t58 = w("d1", "58%"), t30 = w("d1", "30%"), tArt = w("d2", "artists"), tStrong = w("d2", "strongest");
  const rowsO = 1 - prog(t, tArt - 0.3, tArt + 0.1);
  const bigO = appear(t, tArt - 0.1, 0.4);
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.25) }}>
      <Shot t={t} img="g7_office" from={a} to={tArt - 0.1} z0={1.08} z1={1.2} filter="blur(8px) brightness(0.42)" fade={0.25} />
      <Shot t={t} img="g6_artist" from={tArt - 0.12} to={b} z0={1.06} z1={1.22} px0={10} px1={-24} filter="brightness(0.62) saturate(0.9)" glitch={[tArt - 0.12]} dim={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.5), rgba(5,8,13,0.75))" }} />
      <Label x={104} y={262} w={872} text="Use AI at work" size={44} color={WHITE} ls={5} o={appear(t, a + 0.4, 0.4) * rowsO} />
      <Row t={t} y={340} img="g7_office" tag="PUBLISHING · SUPPORT · MARKETING" num={58} to={58} color={CYAN} at={t58} o={rowsO} />
      <Row t={t} y={720} img="g6_artist" tag="GAME STUDIOS" num={30} to={30} color={AMBER} at={t30} o={rowsO} />
      <div style={{ position: "absolute", left: 104, top: 1100, width: 872, opacity: rowsO * appear(t, t30 + 0.9, 0.5), fontFamily: TECH, fontSize: 24, letterSpacing: 3, color: SOFT }}>SHARE OF RESPONDENTS USING AI TOOLS</div>
      <Big x={0} y={330} w={1080} align="center" text="ARTISTS &" size={230} color={WHITE} o={bigO} />
      <Big x={0} y={535} w={1080} align="center" text="DESIGNERS" size={230} color={WHITE} o={appear(t, w("d2", "designers") - 0.1, 0.4)} />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 800, textAlign: "center", opacity: appear(t, tStrong - 0.1, 0.4), transform: `translateX(${(1 - appear(t, tStrong - 0.1, 0.4)) * -60}px)` }}>
        <span style={{ display: "inline-block", padding: "4px 30px 10px", background: AMBER, color: BG, fontFamily: COND, fontWeight: 800, fontSize: 128, lineHeight: 1, transform: "skewX(-7deg)" }}>STRONGEST CRITICS</span>
      </div>
      <Panel x={104} y={990} w={872} h={92} accent={AMBER} o={appear(t, tStrong + 0.15, 0.4)}>
        <div style={{ position: "absolute", left: 28, top: 22, fontFamily: TECH, fontSize: 28, letterSpacing: 2, color: WHITE }}>VISUAL & TECHNICAL ARTISTS</div>
        <div style={{ position: "absolute", right: 28, top: 14, fontFamily: COND, fontWeight: 800, fontSize: 60, color: AMBER }}>64% NEGATIVE</div>
      </Panel>
      <Panel x={104} y={1100} w={872} h={92} accent={AMBER} o={appear(t, tStrong + 0.4, 0.4)}>
        <div style={{ position: "absolute", left: 28, top: 22, fontFamily: TECH, fontSize: 28, letterSpacing: 2, color: WHITE }}>GAME DESIGN & NARRATIVE</div>
        <div style={{ position: "absolute", right: 28, top: 14, fontFamily: COND, fontWeight: 800, fontSize: 60, color: AMBER }}>63% NEGATIVE</div>
      </Panel>
    </AbsoluteFill>
  );
};

/* ================================================================== S5: your call */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("c1") - 0.35, b = LE("c3") + 1.2;
  const tAI = w("c1", "ai"), tPlay = w("c1", "play"), tC2 = LS("c2"), tHow = w("c2", "how"), tC3 = LS("c3"), tYou = w("c3", "you");
  const out1 = 1 - prog(t, tC2 - 0.25, tC2 + 0.05), out2 = 1 - prog(t, tC3 - 0.25, tC3 + 0.05);
  const blink = Math.floor(t * 2.2) % 2 === 0 ? 1 : 0;
  const sel = Math.floor((t - (tC3 + 1.1)) / 0.85);
  const menu = ["YES", "NO", "NOT SURE"];
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.25) * (1 - prog(t, b - 0.6, b)) }}>
      <Shot t={t} img="g8_gamer" from={a} to={b} z0={1.04} z1={1.24} py0={0} py1={-50} filter="brightness(0.7) saturate(1.15)" fade={0.25} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.6), rgba(5,8,13,0.2) 40%, rgba(5,8,13,0.85))" }} />
      {/* c1 */}
      <div style={{ opacity: out1 }}>
        <Big x={0} y={360} w={1080} align="center" text="AI" size={360} color={CYAN} o={appear(t, tAI - 0.1, 0.4)} glow={1} />
        <Big x={0} y={660} w={1080} align="center" text="can now play" size={150} color={WHITE} o={appear(t, tPlay - 0.1, 0.4)} />
        <Big x={0} y={810} w={1080} align="center" text="alongside you" size={150} color={WHITE} o={appear(t, w("c1", "alongside") - 0.1, 0.4)} />
      </div>
      {/* c2 */}
      <div style={{ opacity: Math.min(out2, appear(t, tC2 - 0.05, 0.4)) }}>
        <Big x={90} y={330} w={900} text="But what happens when it starts" size={104} color={WHITE} o={appear(t, tC2, 0.4)} />
        <Big x={90} y={530} w={900} text="changing" size={210} color={AMBER} o={appear(t, w("c2", "changing") - 0.1, 0.4)} />
        <Big x={90} y={740} w={900} text="how games" size={150} color={WHITE} o={appear(t, tHow - 0.1, 0.4)} />
        <Big x={90} y={880} w={900} text="are made?" size={150} color={WHITE} o={appear(t, w("c2", "made") - 0.2, 0.4)} />
      </div>
      {/* c3 */}
      <div style={{ opacity: appear(t, tC3 - 0.05, 0.4) }}>
        <Big x={60} y={330} w={960} align="center" text="Is that a" size={150} color={WHITE} o={1} />
        <Big x={60} y={460} w={960} align="center" text="future" size={330} color={CYAN} o={appear(t, w("c3", "future") - 0.15, 0.4)} glow={1} />
        <Big x={60} y={745} w={960} align="center" text="you want?" size={190} color={WHITE} o={appear(t, tYou - 0.1, 0.4)} />
        <span style={{ position: "absolute", left: 800, top: 760, width: 18, height: 150, background: AMBER, opacity: blink * appear(t, tYou, 0.3) }} />
        {menu.map((m, i) => {
          const act = ((sel % 3) + 3) % 3 === i && t > tC3 + 1.1;
          const o = appear(t, tC3 + 0.9 + i * 0.12, 0.4);
          return (
            <Panel key={m} x={240} y={1010 + i * 112} w={600} h={92} accent={act ? AMBER : "rgba(255,255,255,0.28)"} o={o}>
              <div style={{ position: "absolute", left: 36, top: 14, fontFamily: COND, fontWeight: 800, fontSize: 60, letterSpacing: 4, color: act ? AMBER : SOFT }}>{act ? "▸ " : "  "}{m}</div>
            </Panel>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
