import React from "react";
import { AbsoluteFill } from "remotion";
import { Big, Label, Panel, Shot, fadeScene } from "./Parts";
import { COND, HUD, TECH } from "./fonts";
import { AMBER, BG, CYAN, LE, LS, SOFT, WHITE, appear, clamp, count, decay, eb, eo, lerp, prog, rnd, w } from "./common";

/* scene boundaries: every scene starts where the next line group starts, so nothing is cut mid-sentence */
export const B = {
  s1: 0, s2: LS("b1") - 0.15, s3: LS("s1a") - 0.15, s4: LS("e1") - 0.15, s5: LS("w1") - 0.15,
  s6: LS("d1") - 0.15, s7: LS("x1") - 0.15, s8: LS("m1") - 0.15, s9: LS("q1") - 0.15, end: LE("q1") + 1.2,
};

const typed = (text: string, t: number, at: number, cps = 32) => text.slice(0, Math.max(0, Math.floor((t - at) * cps)));

/* ------------------------------------------------------------------ little HUD icons (line style) */
const Ico: React.FC<{ n: "mic" | "crate" | "aim" | "compass" | "person" | "mountain" | "flag"; size: number; color: string; t?: number }> = ({ n, size, color, t = 0 }) => {
  const s = { stroke: color, strokeWidth: 3.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      {n === "mic" && <g {...s}><rect x="24" y="8" width="16" height="30" rx="8" /><path d="M16 30c0 10 7 17 16 17s16-7 16-17M32 47v10M23 57h18" /></g>}
      {n === "crate" && <g {...s}><path d="M8 22l24-12 24 12v26L32 60 8 48z" /><path d="M8 22l24 12 24-12M32 34v26" /></g>}
      {n === "aim" && <g {...s}><circle cx="32" cy="32" r="18" /><path d="M32 4v14M32 46v14M4 32h14M46 32h14" /><circle cx="32" cy="32" r="2.5" fill={color} /></g>}
      {n === "compass" && <g {...s}><circle cx="32" cy="32" r="24" /><path d="M32 12l7 20-7 20-7-20z" style={{ transform: `rotate(${Math.sin(t * 2) * 25 + 40}deg)`, transformOrigin: "32px 32px" }} /></g>}
      {n === "person" && <g {...s}><circle cx="32" cy="20" r="11" /><path d="M10 58c0-14 10-22 22-22s22 8 22 22" /></g>}
      {n === "mountain" && <g {...s}><path d="M4 54L24 18l12 20 8-12 16 28z" /><circle cx="46" cy="14" r="5" /></g>}
      {n === "flag" && <g {...s}><path d="M14 58V8M14 10h36l-8 12 8 12H14" /></g>}
    </svg>
  );
};

export const SegBar: React.FC<{ x: number; y: number; w: number; h: number; segs: number; fill: number; color: string; o?: number; blink?: number }> = ({ x, y, w: bw, h, segs, fill, color, o = 1, blink = 0 }) => {
  const gap = 5, sw = (bw - gap * (segs - 1)) / segs;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: bw, height: h, opacity: o, display: "flex", gap }}>
      {Array.from({ length: segs }, (_, i) => {
        const on = (i + 1) / segs <= fill + 1e-6, part = clamp((fill - i / segs) * segs);
        const lastOn = on && (i + 2) / segs > fill + 1e-6;
        return (
          <div key={i} style={{ width: sw, height: h, background: "rgba(255,255,255,0.13)", position: "relative", transform: "skewX(-14deg)" }}>
            <div style={{ position: "absolute", inset: 0, background: color, opacity: (on ? 1 : part > 0 ? part : 0) * (lastOn ? 1 - blink * 0.5 : 1), boxShadow: on ? `0 0 14px ${color}77` : "none" }} />
          </div>
        );
      })}
    </div>
  );
};

/* ================================================================== 1: the AI teammate (p1-p4) */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const end = B.s2;
  const tPubg = w("p1", "pubg"), tTeam = w("p1", "teammate"), tHuman = w("p1", "human");
  const tSpeak = w("p2", "speak"), tList = w("p2", "listens"), p2s = LS("p2") - 0.1;
  const p3s = LS("p3") - 0.1, tFind = w("p3", "find"), tMove = w("p3", "move"), tFight = w("p3", "fight");
  const p4s = LS("p4") - 0.1, tTested = w("p4", "tested"), tAI = w("p4", "ai"), tLim = w("p4", "limited-time"), tBeta = w("p4", "beta");
  const title = appear(t, tPubg - 0.05, 0.35) * (1 - prog(t, p2s - 0.25, p2s));
  const lock = eo(prog(t, tTeam - 0.4, tTeam + 0.15));
  const zf = 1.05 + 0.15 * prog(t, 0, p2s);
  const shake = decay(t, tPubg, 0.35) * 10;
  const chips = [
    { n: "crate" as const, label: "FINDS LOOT", sub: "SCOUTS EVERY ROOM", at: tFind },
    { n: "compass" as const, label: "MOVES", sub: "AROUND THE MAP", at: tMove },
    { n: "aim" as const, label: "FIGHTS", sub: "ALONGSIDE YOU", at: tFight },
  ];
  const wave = (i: number) => 14 + Math.abs(Math.sin(t * 11 + i * 1.3) * Math.cos(t * 5 + i)) * 100;
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, 0, end, 0.2) }}>
      <Shot t={t} img="g1_squad" from={0} to={p2s} z0={1.05} z1={1.2} py0={20} py1={-40} filter="brightness(0.82) saturate(1.05)" fade={0.01} />
      <Shot t={t} img="g2_voice" from={p2s - 0.02} to={p3s} z0={1.08} z1={1.2} px0={-14} px1={14} filter="brightness(0.8) saturate(1.1)" glitch={[p2s]} />
      <Shot t={t} img="g3_loot" from={p3s - 0.02} to={tFight - 0.1} z0={1.08} z1={1.22} px0={14} px1={-14} filter="brightness(0.88) saturate(1.1)" glitch={[p3s, tMove - 0.1]} />
      <Shot t={t} img="g1_squad" from={tFight - 0.12} to={p4s} z0={1.2} z1={1.34} px0={-40} px1={30} py0={-20} py1={-60} filter="brightness(0.82) saturate(1.1) hue-rotate(-6deg)" glitch={[tFight - 0.12]} />
      <Shot t={t} img="g1_squad" from={p4s - 0.02} to={end} z0={1.1} z1={1.3} px0={30} px1={-30} py0={-10} py1={-40} filter="brightness(0.55) saturate(1.1)" glitch={[p4s]} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.7) 0%, transparent 28%, transparent 55%, rgba(5,8,13,0.85) 100%)" }} />
      {/* p1: reticle locks onto the teammate */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: (1 - prog(t, p2s - 0.2, p2s)) * clamp(prog(t, tTeam - 0.4, tTeam)) }}>
        <g transform={`translate(${540 + 365 * zf} ${960 - 30 * zf + shake}) rotate(${(1 - lock) * 60}) scale(${0.75 + (1 - lock) * 1.4})`} stroke={CYAN} strokeWidth="5" fill="none">
          <circle r="150" strokeDasharray="30 18" opacity={0.9} />
          <path d="M-200 0H-120M120 0H200M0-200V-120M0 120V200" />
          <path d="M-165-165v-45h45M165-165v-45h-45M-165 165v45h45M165 165v45h-45" strokeWidth="6" />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 205 + shake * 0.3, textAlign: "center", opacity: title }}>
        <div style={{ fontFamily: COND, fontWeight: 800, fontSize: 330, lineHeight: 0.86, color: WHITE, transform: `scale(${1 + (1 - eb(prog(t, tPubg - 0.05, tPubg + 0.35))) * 0.5})`, letterSpacing: 6, textShadow: "0 8px 40px rgba(0,0,0,0.6)" }}>PUBG</div>
      </div>
      <div style={{ opacity: (1 - prog(t, p2s - 0.25, p2s)) }}>
        <Panel x={104} y={560} w={872} h={150} accent={CYAN} o={appear(t, tTeam, 0.35)}>
          <div style={{ position: "absolute", left: 30, top: 20, fontFamily: TECH, fontSize: 26, letterSpacing: 4, color: SOFT }}>TEAMMATE · SLOT 2</div>
          <div style={{ position: "absolute", left: 30, top: 58, fontFamily: COND, fontWeight: 800, fontSize: 70, lineHeight: 1, color: WHITE, letterSpacing: 2 }}>HUMAN <span style={{ color: tHuman <= t ? AMBER : SOFT }}>{t >= tHuman + 0.1 ? "▸ NO" : "▸ ?"}</span></div>
        </Panel>
      </div>
      {/* p2: speak -> listens */}
      <div style={{ opacity: appear(t, tSpeak - 0.1, 0.3) * (1 - prog(t, p3s - 0.15, p3s)) }}>
        <Big x={0} y={300} w={1080} align="center" text="you speak" size={190} color={WHITE} o={appear(t, tSpeak - 0.05, 0.35)} />
        <svg width={1080} height={300} style={{ position: "absolute", left: 0, top: 560 }}>
          {Array.from({ length: 27 }, (_, i) => {
            const h = wave(i) * (t < tList - 0.2 ? 1 : 0.35 + 0.65 * Math.max(0, 1 - prog(t, tList - 0.2, tList + 0.4)) + 0.2);
            return <rect key={i} x={110 + i * 34} y={150 - h / 2} width={18} height={h} rx={4} fill={t >= tList - 0.1 ? CYAN : WHITE} opacity={0.9} />;
          })}
        </svg>
        <Big x={0} y={860} w={1080} align="center" text="it listens" size={190} color={CYAN} o={appear(t, tList - 0.1, 0.35)} glow={1} />
      </div>
      {/* p3: three abilities */}
      <div>
        {chips.map((c, i) => {
          const on = prog(t, c.at - 0.05, c.at + 0.25), lit = t >= c.at - 0.05;
          const o = on * (1 - prog(t, p4s - 0.1, p4s + 0.1));
          return (
            <Panel key={i} x={104} y={330 + i * 215} w={872} h={185} accent={lit ? CYAN : "rgba(255,255,255,0.3)"} o={o}>
              <div style={{ position: "absolute", left: 32, top: 40 }}><Ico n={c.n} size={104} color={CYAN} t={t} /></div>
              <div style={{ position: "absolute", left: 180, top: 30, fontFamily: COND, fontWeight: 800, fontSize: 92, lineHeight: 1, color: WHITE, letterSpacing: 2 }}>{c.label}</div>
              <div style={{ position: "absolute", left: 184, top: 132, fontFamily: TECH, fontSize: 26, letterSpacing: 4, color: CYAN }}>{c.sub}</div>
              <div style={{ position: "absolute", left: 0, bottom: 0, width: 872 * eo(prog(t, c.at, c.at + 0.5)), height: 5, background: CYAN, opacity: 0.8 }} />
            </Panel>
          );
        })}
      </div>
      {/* p4: it was really tested */}
      <div style={{ opacity: appear(t, tTested - 0.1, 0.2) }}>
        <div style={{ position: "absolute", left: 0, width: 1080, top: 300, textAlign: "center", transform: `rotate(-4deg) scale(${1 + (1 - eb(prog(t, tTested - 0.05, tTested + 0.3))) * 0.8})`, opacity: appear(t, tTested - 0.05, 0.2) }}>
          <span style={{ display: "inline-block", padding: "0 34px 8px", border: `10px solid ${AMBER}`, fontFamily: COND, fontWeight: 800, fontSize: 250, lineHeight: 1, color: AMBER, letterSpacing: 6, background: "rgba(6,8,13,0.55)" }}>TESTED</span>
        </div>
        <Big x={0} y={640} w={1080} align="center" text="AI teammate" size={170} color={CYAN} o={appear(t, tAI - 0.1, 0.4)} glow={1} />
        <Panel x={104} y={880} w={872} h={210} accent={AMBER} o={appear(t, tLim - 0.1, 0.4)}>
          <div style={{ position: "absolute", left: 30, top: 24, fontFamily: TECH, fontSize: 28, letterSpacing: 4, color: SOFT }}>PUBG ALLY · BETA</div>
          <div style={{ position: "absolute", left: 30, top: 66, fontFamily: COND, fontWeight: 800, fontSize: 80, lineHeight: 1, color: WHITE }}>LIMITED-TIME</div>
          <div style={{ position: "absolute", right: 30, top: 66, fontFamily: COND, fontWeight: 800, fontSize: 80, lineHeight: 1, color: AMBER, opacity: appear(t, tBeta - 0.1, 0.3) }}>BETA</div>
          <SegBar x={30} y={160} w={812} h={20} segs={30} fill={1 - 0.6 * prog(t, tLim, B.s2)} color={AMBER} blink={Math.sin(t * 10) * 0.5 + 0.5} />
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== 2: bigger (b1) */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s2, b = B.s3;
  const tBut = w("b1", "but"), tAI = w("b1", "ai"), tCh = w("b1", "change"), tGam = w("b1", "gaming"), tMuch = w("b1", "much"), tBig = w("b1", "bigger");
  const grow = eo(prog(t, tBig - 0.05, tBig + 0.5));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="g4_rpg" from={a} to={tMuch} z0={1.04} z1={1.14} px0={-20} px1={10} filter="brightness(0.9) saturate(1.1)" fade={0.2} />
      <Shot t={t} img="g5_scifi" from={tMuch - 0.1} to={b} z0={1.0} z1={1.3} px0={0} px1={-10} filter="brightness(0.85) saturate(1.2)" glitch={[tMuch - 0.1]} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.6) 0%, transparent 30%, transparent 55%, rgba(5,8,13,0.85) 100%)" }} />
      <Big x={0} y={290} w={1080} align="center" text="but" size={150} color={AMBER} o={appear(t, tBut - 0.05, 0.3)} />
      <Big x={0} y={430} w={1080} align="center" text="AI" size={330} color={CYAN} o={appear(t, tAI - 0.05, 0.3)} glow={1} />
      <Big x={0} y={720} w={1080} align="center" text="could change" size={110} color={WHITE} o={appear(t, tCh - 0.05, 0.3)} />
      <Big x={0} y={830} w={1080} align="center" text="gaming" size={190} color={WHITE} o={appear(t, tGam - 0.05, 0.3)} />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 1030, textAlign: "center", opacity: appear(t, tMuch - 0.05, 0.3), transform: `scale(${0.9 + 0.3 * grow})` }}>
        <span style={{ display: "inline-block", padding: "0 30px 8px", background: CYAN, color: BG, fontFamily: COND, fontWeight: 800, fontSize: 130, lineHeight: 1, transform: "skewX(-7deg)" }}>{t >= tBig - 0.05 ? "MUCH BIGGER" : "MUCH"}</span>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== 3: the shopkeeper (s1a, s1b) */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s3, b = B.s4;
  const tShop = w("s1a", "shopkeeper"), tRep = w("s1b", "repeating"), tSame = w("s1b", "same"), tAct = w("s1b", "actually"), tResp = w("s1b", "respond"), tWhat = w("s1b", "what");
  const boxO = appear(t, tShop - 0.1, 0.35);
  const loopN = Math.min(3, 1 + Math.floor(Math.max(0, t - tRep) / 0.55));
  const phase2 = t >= tAct - 0.05;
  const hello = "Welcome, traveller! Care to browse my wares?";
  const ask = "Got anything for a long road?";
  const reply = "Lantern oil. You'll want it past the ridge.";
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="n1_shop_m" from={a} to={b} z0={1.02} z1={1.16} py0={0} py1={-30} filter="brightness(0.85) saturate(1.1)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.55) 0%, transparent 25%, transparent 45%, rgba(5,8,13,0.88) 100%)" }} />
      <Label x={104} y={190} w={872} text="NPC · SHOPKEEPER" mono size={26} color={CYAN} ls={5} o={appear(t, a + 0.2, 0.4)} />
      {/* NPC box */}
      <div style={{ opacity: boxO }}>
        <Panel x={104} y={640} w={872} h={250} accent={phase2 ? CYAN : AMBER}>
          <div style={{ position: "absolute", left: 30, top: 20, fontFamily: TECH, fontSize: 26, letterSpacing: 4, color: phase2 ? CYAN : SOFT }}>SHOPKEEPER</div>
          <div style={{ position: "absolute", left: 30, top: 66, width: 810, fontFamily: HUD, fontWeight: 700, fontSize: 48, lineHeight: 1.18, color: WHITE }}>
            {phase2 ? (t < tWhat - 0.1 ? "..." : typed(reply, t, tWhat - 0.1, 42)) : typed(hello, t, tShop, 36)}
          </div>
          {!phase2 && t >= tRep && (
            <div style={{ position: "absolute", right: 24, bottom: 14, fontFamily: COND, fontWeight: 800, fontSize: 60, lineHeight: 1, color: AMBER, opacity: appear(t, tRep, 0.2) }}>↻ SAME LINE ×{loopN}</div>
          )}
        </Panel>
      </div>
      {/* you */}
      {phase2 && (
        <div>
          <Panel x={184} y={920} w={792} h={150} accent={CYAN} o={appear(t, tResp - 0.1, 0.25)}>
            <div style={{ position: "absolute", left: 30, top: 16, fontFamily: TECH, fontSize: 24, letterSpacing: 4, color: CYAN }}>YOU</div>
            <div style={{ position: "absolute", left: 30, top: 54, width: 730, fontFamily: HUD, fontWeight: 700, fontSize: 44, lineHeight: 1.15, color: WHITE }}>{typed(ask, t, tResp - 0.1, 46)}</div>
          </Panel>
          <div style={{ position: "absolute", left: 104, width: 872, top: 1110, textAlign: "center", opacity: appear(t, tWhat, 0.3) }}>
            <span style={{ display: "inline-block", padding: "2px 24px 6px", background: CYAN, color: BG, fontFamily: COND, fontWeight: 800, fontSize: 72, lineHeight: 1, transform: "skewX(-7deg)", letterSpacing: 2 }}>REPLIES TO YOU</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ================================================================== 4: enemies that learn (e1) */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s4, b = B.s5;
  const tImag = w("e1", "imagine"), tEn = w("e1", "enemies"), tLearn = w("e1", "learn"), tStrat = w("e1", "strategies"), tForce = w("e1", "forcing"), tChange = w("e1", "change"), tPlay = w("e1", "play");
  const pA = "M80 480 C 250 480, 300 300, 420 280 S 650 110, 720 80";
  const pB = "M80 480 C 160 330, 120 170, 330 130 S 600 40, 720 80";
  const drawA = eo(prog(t, a + 0.5, tLearn + 0.3));
  const blocked = eo(prog(t, tForce - 0.1, tForce + 0.3));
  const drawB = eo(prog(t, tChange - 0.1, tPlay + 0.4));
  const status = t < tLearn ? "OBSERVING YOUR ROUTE" : t < tForce - 0.1 ? "LEARNING YOUR STRATEGY" : t < tChange - 0.1 ? "ROUTE BLOCKED" : "YOU ADAPT";
  const sc = t < tForce - 0.1 ? CYAN : t < tChange - 0.1 ? AMBER : CYAN;
  const pulse = Math.sin(t * 8) * 0.5 + 0.5;
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="n2_enemies" from={a} to={b} z0={1.02} z1={1.22} px0={-20} px1={20} filter="brightness(0.5) saturate(1.05)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.55), rgba(5,8,13,0.5) 60%, rgba(5,8,13,0.85))" }} />
      <Label x={104} y={190} w={872} text="ENEMY AI" mono size={26} color={CYAN} ls={6} o={appear(t, tEn - 0.1, 0.4)} />
      <Panel x={104} y={240} w={872} h={780} accent={sc} o={appear(t, tEn - 0.1, 0.4)}>
        <div style={{ position: "absolute", left: 30, top: 22, fontFamily: COND, fontWeight: 800, fontSize: 64, lineHeight: 1, color: sc, letterSpacing: 2 }}>{status}</div>
        <svg width={800} height={560} viewBox="0 0 800 560" style={{ position: "absolute", left: 36, top: 150 }}>
          {Array.from({ length: 9 }, (_, i) => <path key={"v" + i} d={`M${i * 100} 0V560`} stroke="rgba(255,255,255,0.07)" strokeWidth="2" />)}
          {Array.from({ length: 6 }, (_, i) => <path key={"h" + i} d={`M0 ${i * 100}H800`} stroke="rgba(255,255,255,0.07)" strokeWidth="2" />)}
          {/* the route you always take */}
          <path d={pA} pathLength={1} stroke={AMBER} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${drawA} 1`} opacity={1 - 0.65 * blocked} />
          {/* the route after you adapt */}
          <path d={pB} pathLength={1} stroke={CYAN} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${drawB} 1`} />
          {/* enemy learns where you pass */}
          <g opacity={appear(t, tLearn, 0.4)}>
            <circle cx="420" cy="280" r={70 + 22 * pulse} fill={CYAN} opacity={0.12} />
            <circle cx="420" cy="280" r="70" stroke={CYAN} strokeWidth="4" fill="none" strokeDasharray="14 10" />
            <path d="M420 250l24 44h-48z" fill={CYAN} />
          </g>
          <g opacity={appear(t, tStrat, 0.4)}>
            <path d="M330 330l22 40h-44z" fill={CYAN} />
            <path d="M500 200l22 40h-44z" fill={CYAN} />
          </g>
          {/* blocked cross */}
          <g opacity={blocked} stroke={AMBER} strokeWidth="12" strokeLinecap="round"><path d="M390 250l60 60M450 250l-60 60" /></g>
          <circle cx="80" cy="480" r="16" fill={WHITE} />
          <circle cx="720" cy="80" r="16" fill="none" stroke={WHITE} strokeWidth="5" />
        </svg>
        <div style={{ position: "absolute", left: 30, bottom: 22, fontFamily: TECH, fontSize: 24, letterSpacing: 3, color: SOFT }}>ROUTE ▸ <span style={{ color: AMBER }}>YOURS</span>  ·  <span style={{ color: CYAN }}>NEW</span></div>
      </Panel>
    </AbsoluteFill>
  );
};

/* ================================================================== 5: worlds that react (w1) */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s5, b = B.s6;
  const tWorlds = w("w1", "worlds"), tDiff = w("w1", "differently"), tChoices = w("w1", "choices"), tMaking = w("w1", "making"), tPlay = w("w1", "playthrough"), tUnique = w("w1", "unique");
  const reveal = eo(prog(t, tDiff - 0.1, tDiff + 0.6));
  const runs = [{ n: "RUN 01", at: tMaking + 0.1 }, { n: "RUN 02", at: tPlay - 0.05 }, { n: "RUN 03", at: tPlay + 0.55 }];
  const stamp = eb(prog(t, tUnique - 0.05, tUnique + 0.3));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="n3_world" from={a} to={b} z0={1.0} z1={1.12} filter="brightness(0.95) saturate(1.1)" fade={0.2} />
      {/* right half stays dark until the world "reacts" */}
      <div style={{ position: "absolute", left: 540, top: 0, width: 540, height: 1920, background: BG, opacity: 0.88 * (1 - reveal) }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.6) 0%, transparent 28%, transparent 58%, rgba(5,8,13,0.85) 100%)" }} />
      <div style={{ position: "absolute", left: 538, top: 160, width: 4, height: 1130, background: WHITE, opacity: 0.85 * appear(t, tWorlds, 0.4), boxShadow: `0 0 20px ${WHITE}` }} />
      <Label x={0} y={200} w={1080} align="center" text="SAME GAME WORLD" mono size={26} color={WHITE} ls={6} o={appear(t, tWorlds - 0.1, 0.4)} />
      <Big x={50} y={270} w={470} align="center" text="saved" size={130} color={CYAN} o={appear(t, tWorlds + 0.2, 0.4)} glow={1} />
      <Big x={560} y={270} w={470} align="center" text="burned" size={130} color={AMBER} o={appear(t, tDiff, 0.4)} glow={1} />
      <Label x={0} y={430} w={1080} align="center" text="YOUR CHOICE" size={44} color={WHITE} ls={10} o={appear(t, tChoices - 0.1, 0.4)} />
      {runs.map((r, i) => (
        <Panel key={r.n} x={104 + i * 296} y={1060} w={280} h={96} accent={i === 1 ? AMBER : CYAN} o={appear(t, r.at, 0.3)}>
          <div style={{ position: "absolute", left: 24, top: 16, fontFamily: COND, fontWeight: 800, fontSize: 60, color: WHITE, letterSpacing: 3 }}>{r.n}</div>
        </Panel>
      ))}
      <div style={{ position: "absolute", left: 0, width: 1080, top: 1180, textAlign: "center", opacity: clamp(stamp * 1.4), transform: `scale(${0.8 + 0.2 * stamp}) rotate(-3deg)` }}>
        <span style={{ display: "inline-block", padding: "0 40px 8px", background: CYAN, color: BG, fontFamily: COND, fontWeight: 800, fontSize: 130, lineHeight: 1, letterSpacing: 4 }}>ALL UNIQUE</span>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== 6: developers (d1) */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s6, b = B.s7;
  const tDev = w("d1", "developers"), tChar = w("d1", "characters"), tEnv = w("d1", "environments"), tMis = w("d1", "missions"), tFast = w("d1", "faster");
  const rows = [
    { n: "person" as const, label: "NEW CHARACTERS", at: tChar - 0.3 },
    { n: "mountain" as const, label: "ENVIRONMENTS", at: tEnv - 0.3 },
    { n: "flag" as const, label: "MISSIONS", at: tMis - 0.3 },
  ];
  const fz = eb(prog(t, tFast - 0.1, tFast + 0.3));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="n4_dev" from={a} to={b} z0={1.02} z1={1.2} px0={20} px1={-20} filter="blur(3px) brightness(0.5) saturate(1.05)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.5), rgba(5,8,13,0.55) 60%, rgba(5,8,13,0.85))" }} />
      <Label x={104} y={190} w={872} text="GAME DEVELOPERS  +  AI" mono size={26} color={CYAN} ls={6} o={appear(t, tDev - 0.1, 0.4)} />
      {rows.map((r, i) => {
        const on = eo(prog(t, r.at, r.at + 0.35));
        const fill = eo(prog(t, r.at + 0.1, r.at + 1.0));
        return (
          <div key={i} style={{ opacity: on, transform: `translateX(${(1 - on) * 80}px)` }}>
            <Panel x={104} y={260 + i * 235} w={872} h={205} accent={CYAN}>
              <div style={{ position: "absolute", left: 32, top: 30 }}><Ico n={r.n} size={100} color={CYAN} /></div>
              <div style={{ position: "absolute", left: 170, top: 22, fontFamily: COND, fontWeight: 800, fontSize: 86, lineHeight: 1, color: WHITE, letterSpacing: 2 }}>{r.label}</div>
              <SegBar x={172} y={140} w={560} h={26} segs={24} fill={fill} color={CYAN} />
              <div style={{ position: "absolute", right: 30, top: 128, fontFamily: TECH, fontSize: 26, letterSpacing: 3, color: fill > 0.99 ? CYAN : SOFT }}>{fill > 0.99 ? "READY" : "BUILD"}</div>
            </Panel>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, width: 1080, top: 1010, textAlign: "center", opacity: clamp(fz * 1.5), transform: `scale(${0.7 + 0.3 * fz})` }}>
        <span style={{ display: "inline-block", padding: "0 44px 8px", background: AMBER, color: BG, fontFamily: COND, fontWeight: 800, fontSize: 170, lineHeight: 1, transform: "skewX(-9deg)", letterSpacing: 4, boxShadow: `0 0 60px ${AMBER}77` }}>FASTER</span>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================== 7: some explored, some still developing (x1) */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s7, b = B.s8;
  const tIdeas = w("x1", "ideas"), tAlready = w("x1", "already"), tExp = w("x1", "explored"), tOthers = w("x1", "others"), tStill = w("x1", "still"), tDevl = w("x1", "developing");
  const f1 = eo(prog(t, tAlready, tExp + 0.5));
  const f2 = 0.55 * eo(prog(t, tOthers, tDevl + 0.6));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="g5_scifi" from={a} to={b} z0={1.04} z1={1.2} filter="blur(6px) brightness(0.42) saturate(1.1)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.5), rgba(5,8,13,0.7))" }} />
      <Label x={104} y={190} w={872} text="THESE IDEAS" mono size={26} color={SOFT} ls={6} o={appear(t, tIdeas - 0.1, 0.4)} />
      <Panel x={104} y={290} w={872} h={330} accent={CYAN} o={appear(t, tAlready - 0.1, 0.4)}>
        <div style={{ position: "absolute", left: 32, top: 22, fontFamily: TECH, fontSize: 28, letterSpacing: 5, color: SOFT }}>SOME</div>
        <div style={{ position: "absolute", left: 30, top: 60, fontFamily: COND, fontWeight: 800, fontSize: 98, lineHeight: 1, color: WHITE, letterSpacing: 2 }}>ALREADY <span style={{ color: CYAN }}>EXPLORED</span></div>
        <SegBar x={32} y={215} w={808} h={42} segs={32} fill={f1} color={CYAN} />
        <div style={{ position: "absolute", right: 30, top: 270, fontFamily: COND, fontWeight: 800, fontSize: 40, color: CYAN, opacity: prog(t, tExp + 0.4, tExp + 0.7) }}>✓ IN PROGRESS NOW</div>
      </Panel>
      <Panel x={104} y={690} w={872} h={330} accent={AMBER} o={appear(t, tOthers - 0.1, 0.4)}>
        <div style={{ position: "absolute", left: 32, top: 22, fontFamily: TECH, fontSize: 28, letterSpacing: 5, color: SOFT }}>OTHERS</div>
        <div style={{ position: "absolute", left: 30, top: 60, fontFamily: COND, fontWeight: 800, fontSize: 98, lineHeight: 1, color: WHITE, letterSpacing: 2 }}>STILL <span style={{ color: AMBER }}>DEVELOPING</span></div>
        <SegBar x={32} y={215} w={808} h={42} segs={32} fill={f2} color={AMBER} blink={Math.floor(t * 3) % 2} />
        <div style={{ position: "absolute", right: 30, top: 270, fontFamily: COND, fontWeight: 800, fontSize: 40, color: AMBER, opacity: prog(t, tDevl, tDevl + 0.3) }}>LOADING{".".repeat(1 + (Math.floor(t * 3) % 3))}</div>
      </Panel>
    </AbsoluteFill>
  );
};

/* ================================================================== 8: more alive (m1) */
const ecg = (x: number, beat: number) => {
  const p = ((x / 872) * 5) % 1; // 5 beats across
  let y = 0;
  if (p > 0.40 && p < 0.46) y = -(p - 0.40) / 0.06 * 70 * beat;
  else if (p >= 0.46 && p < 0.52) y = (-70 + (p - 0.46) / 0.06 * 200) * beat;
  else if (p >= 0.52 && p < 0.58) y = (130 - (p - 0.52) / 0.06 * 130) * beat;
  else if (p > 0.72 && p < 0.88) y = -Math.sin((p - 0.72) / 0.16 * Math.PI) * 24 * beat;
  return y;
};
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s8, b = B.s9;
  const tOne = w("m1", "one"), tClear = w("m1", "clear"), tAI = w("m1", "ai"), tMore = w("m1", "more"), tAlive = w("m1", "alive"), tThan = w("m1", "than");
  const draw = eo(prog(t, a + 0.3, LE("m1")));
  const beat = 0.35 + 0.65 * eo(prog(t, tMore, tAlive + 0.4));
  const pts = Array.from({ length: 88 }, (_, i) => { const x = i * 10; return `${x},${ecg(x, beat)}`; }).join(" ");
  const pop = eb(prog(t, tAlive - 0.05, tAlive + 0.35));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) }}>
      <Shot t={t} img="g4_rpg" from={a} to={b} z0={1.0} z1={1.25} px0={0} px1={-20} py0={30} py1={-30} filter="brightness(0.8) saturate(1.2)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.65) 0%, transparent 30%, transparent 55%, rgba(5,8,13,0.85) 100%)" }} />
      <Label x={0} y={200} w={1080} align="center" text="ONE THING IS CLEAR" mono size={30} color={WHITE} ls={8} o={appear(t, tOne - 0.05, 0.4)} />
      <Big x={0} y={290} w={1080} align="center" text="AI" size={260} color={CYAN} o={appear(t, tAI - 0.05, 0.3)} glow={1} />
      <Big x={0} y={560} w={1080} align="center" text="more" size={170} color={WHITE} o={appear(t, tMore - 0.05, 0.3)} />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 700, textAlign: "center", opacity: clamp(pop * 1.4), transform: `scale(${0.7 + 0.3 * pop})` }}>
        <span style={{ fontFamily: COND, fontWeight: 800, fontSize: 330, lineHeight: 1, color: CYAN, letterSpacing: 4, textShadow: `0 0 ${50 + 30 * Math.sin(t * 6)}px ${CYAN}99` }}>ALIVE</span>
      </div>
      <Big x={0} y={1010} w={1080} align="center" text="than ever" size={110} color={WHITE} o={appear(t, tThan - 0.05, 0.3)} />
      <svg width={872} height={300} viewBox="0 0 880 300" style={{ position: "absolute", left: 104, top: 1130, opacity: appear(t, a + 0.3, 0.4) }}>
        <defs><clipPath id="ecgc"><rect x="0" y="0" width={880 * draw} height="300" /></clipPath></defs>
        <g transform="translate(0 110) scale(1 0.72)" clipPath="url(#ecgc)"><polyline points={pts} fill="none" stroke={CYAN} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /></g>
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== 9: your call (q1) */
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const a = B.s9, b = B.end;
  const tBut = w("q1", "but"), tWould = w("q1", "would"), tEnjoy = w("q1", "enjoy"), tPlaying = w("q1", "playing"), tOr = w("q1", "or"), tRuin = w("q1", "ruin"), tGaming = w("q1", "gaming");
  const blink = Math.floor(t * 2.2) % 2 === 0 ? 1 : 0;
  const sel = t > LE("q1") + 0.3 ? (Math.floor((t - LE("q1") - 0.3) / 0.8) % 2) : -1;
  const ruin = eb(prog(t, tRuin - 0.1, tRuin + 0.3));
  return (
    <AbsoluteFill style={{ opacity: fadeScene(t, a, b, 0.2) * (1 - prog(t, b - 0.6, b)) }}>
      <Shot t={t} img="g2_voice" from={a} to={b} z0={1.04} z1={1.22} py0={0} py1={-40} filter="brightness(0.6) saturate(1.15)" fade={0.2} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,13,0.65), rgba(5,8,13,0.35) 40%, rgba(5,8,13,0.88))" }} />
      <Label x={0} y={200} w={1080} align="center" text="YOUR CALL" mono size={30} color={AMBER} ls={10} o={appear(t, tBut - 0.1, 0.4)} />
      <Big x={0} y={290} w={1080} align="center" text="would you" size={130} color={WHITE} o={appear(t, tWould - 0.05, 0.3)} />
      <Big x={0} y={410} w={1080} align="center" text="enjoy" size={300} color={CYAN} o={appear(t, tEnjoy - 0.05, 0.3)} glow={1} />
      <Big x={0} y={700} w={1080} align="center" text="playing with AI?" size={120} color={WHITE} o={appear(t, tPlaying - 0.05, 0.3)} />
      <Panel x={160} y={880} w={760} h={140} accent={sel === 0 ? CYAN : "rgba(255,255,255,0.3)"} o={appear(t, tOr - 0.05, 0.3)}>
        <div style={{ position: "absolute", left: 36, top: 22, fontFamily: COND, fontWeight: 800, fontSize: 84, letterSpacing: 4, color: sel === 0 ? CYAN : WHITE }}>{sel === 0 ? "▸ " : ""}I'D ENJOY IT</div>
      </Panel>
      <div style={{ opacity: clamp(ruin * 1.4), transform: `scale(${0.85 + 0.15 * ruin})` }}>
        <Panel x={160} y={1050} w={760} h={140} accent={AMBER}>
          <div style={{ position: "absolute", left: 36, top: 22, fontFamily: COND, fontWeight: 800, fontSize: 84, letterSpacing: 4, color: sel === 1 ? AMBER : WHITE }}>{sel === 1 ? "▸ " : ""}IT RUINS GAMING</div>
        </Panel>
      </div>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 1230, textAlign: "center", fontFamily: TECH, fontSize: 28, letterSpacing: 6, color: SOFT, opacity: appear(t, tGaming + 0.3, 0.4) * (0.5 + 0.5 * blink) }}>COMMENT YOUR PICK ▾</div>
    </AbsoluteFill>
  );
};
