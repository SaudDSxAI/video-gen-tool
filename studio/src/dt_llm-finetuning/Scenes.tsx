import React from "react";
import { B, C, ENT, TM, TOTAL, FPS, clamp, eb, eio, eo, lerp, prog, w } from "./common";
import { SANS, SERIF } from "./fonts";
import { Bubble, Bolt, Chip, MiniCard, NumTitle, Scene } from "./Parts";
import { LLM, mix } from "./LLM";

const END = TOTAL / FPS;
type P = { t: number };

/** fades its children out after `to` (and hides them) */
const Ph: React.FC<{ t: number; to: number; children: React.ReactNode }> = ({ t, to, children }) => {
  if (t > to + 0.3) return null;
  return <div style={{ position: "absolute", inset: 0, opacity: 1 - prog(t, to, to + 0.25) }}>{children}</div>;
};

const Meter: React.FC<{ t: number; at: number; y: number; label: string; val: number; color: string; icon: React.ReactNode; shake?: boolean }> = ({ t, at, y, label, val, color, icon, shake }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  const sx = shake ? Math.sin(t * 50) * 3 : 0;
  return (
    <div style={{ position: "absolute", left: 90 + sx, top: y, width: 900, height: 86, opacity: clamp(p), transform: `translateY(${(1 - p) * 26}px) scale(${0.85 + 0.15 * p})`, background: C.white, borderRadius: 43, boxShadow: "0 10px 24px rgba(30,27,46,0.22)", border: `6px solid ${C.indigoD}`, boxSizing: "border-box", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(0.1, val) * 100}%`, background: color, borderRadius: 38 }} />
      <div style={{ position: "absolute", left: 22, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 18, fontFamily: SANS, fontWeight: 800, fontSize: 40, color: C.ink }}>{icon}{label}</div>
    </div>
  );
};

const MemIcon: React.FC<{ s?: number }> = ({ s = 44 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill={C.ink} />{[7, 11, 15].map((k) => <g key={k}><rect x={k} y="1" width="2" height="4" fill={C.ink} /><rect x={k} y="19" width="2" height="4" fill={C.ink} /></g>)}<rect x="9" y="9" width="6" height="6" fill="#fff" /></svg>
);

const Arrow: React.FC<{ x: number; y: number; dir: 1 | -1; o: number }> = ({ x, y, dir, o }) => (
  <svg width="150" height="110" viewBox="0 0 150 110" style={{ position: "absolute", left: x - 75, top: y - 55, opacity: o, transform: `scaleX(${dir})` }}>
    <path d="M10 38 h70 v-30 l60 47 l-60 47 v-30 h-70z" fill={C.sun} stroke={C.ink} strokeWidth="5" strokeLinejoin="round" />
  </svg>
);

/** the small add-on card that plugs into the frozen model (LoRA) */
const AddOn: React.FC<{ t: number; at: number; y: number; hot: number }> = ({ t, at, y, hot }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.45));
  const run = eo(prog(t, at + 0.4, at + 0.7));
  const pulse = 1 + 0.03 * Math.sin(t * 9) * hot;
  return (
    <div style={{ position: "absolute", left: 540 - 200, top: y + (1 - p) * 240, width: 400, height: 170, opacity: clamp(p), transform: `scale(${pulse})` }}>
      {[-90, 90].map((dx) => <div key={dx} style={{ position: "absolute", left: 200 + dx - 10, top: -34, width: 20, height: 40, background: C.mint, borderRadius: 6, border: "4px solid #fff" }} />)}
      <div style={{ position: "absolute", inset: 0, background: C.white, borderRadius: 34, border: `7px solid ${C.mint}`, boxSizing: "border-box", boxShadow: hot > 0 ? `0 0 ${20 + 24 * hot}px ${C.mint}` : "0 14px 30px rgba(30,27,46,0.25)" }}>
        <div style={{ textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: C.mintD, marginTop: 12 }}>ADD-ON LAYERS</div>
        <svg width="386" height="100" viewBox="0 0 386 100" style={{ position: "absolute", left: 0, top: 52 }}>
          {[0, 1, 2].map((k) => {
            const x = 80 + k * 113, ang = -40 + 80 * Math.sin(t * 6 + k * 1.4) * run;
            return (
              <g key={k}>
                {run > 0.1 && <circle cx={x} cy={46} r={40} fill={C.coral} opacity={0.28 * run} />}
                <circle cx={x} cy={46} r="32" fill={mix(C.mint, C.coral, run * 0.8)} stroke="#fff" strokeWidth="5" />
                <line x1={x} y1={46} x2={x + 24 * Math.sin((ang * Math.PI) / 180)} y2={46 - 24 * Math.cos((ang * Math.PI) / 180)} stroke="#fff" strokeWidth="7" strokeLinecap="round" />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/* ---------- ONE cream scene: 1 hook, 2 full fine-tuning, 3 LoRA + QLoRA (the LLM stays on screen) ---------- */
const CX = 540;
const ROW1 = 985, ROW2 = 1095, ROW3 = 1205;
const MUCH = w("a3", "Much");
const L_CY = 665, L_S = 0.74, ADD_Y = 925, CHIP_Y = 1122, MET_Y = 1226;

export const SceneA: React.FC<P> = ({ t }) => {
  // layout: full-FT layout (cy 715, s .9) -> LoRA layout (cy 665, s .8); in QLoRA the model sinks to the add-on as it shrinks
  const mv = eio(prog(t, B.s3 - 0.05, B.s3 + 0.35));
  const sBase = lerp(0.9, L_S, mv), cyBase = lerp(715, L_CY, mv);
  const sq = eio(prog(t, TM.compressed, TM.compressed + 0.45));
  const sEff = sBase * (1 - 0.4 * sq);
  const cyEff = cyBase + 280 * (sBase - sEff);
  // dials
  const bump = eo(prog(t, TM.fine, TM.fine + 0.25)) * (1 - prog(t, 2.2, 2.6));
  const wave = (i: number) => eo(prog(t, TM.update + i * 0.06, TM.update + i * 0.06 + 0.25)) * (1 - prog(t, 12.6, 13.1));
  const lit = (i: number) => Math.max(bump * (0.55 + 0.45 * (((i * 7) % 5) / 4)), wave(i));
  const locked = (i: number) => eo(prog(t, TM.freeze + 0.1 + i * 0.045, TM.freeze + 0.1 + i * 0.045 + 0.2));
  const freeze = eo(prog(t, TM.freeze, TM.freeze + 0.6));
  let face: "smile" | "o" | "think" | "wow" = "smile";
  if (t >= TM.fine && t < 2.6) face = "think";
  if (t >= TM.lot && t < B.s3) face = "o";
  if (t >= TM.freeze && t < TM.train) face = "think";
  if (t >= TM.compressed) face = "o";
  if (t >= TM.model2) face = "wow";
  const arrowO = sq > 0 && t < TM.model2 + 0.2 ? Math.min(prog(t, TM.compressed, TM.compressed + 0.15), 1 - prog(t, TM.model2 - 0.05, TM.model2 + 0.2)) : 0;
  const ax = lerp(120, 250, sq);
  const mP = eio(prog(t, MUCH + 0.3, MUCH + 0.8));
  const memP = eio(prog(t, TM.compressed + 0.2, TM.compressed + 0.85));
  const hot = t >= TM.train ? 1 : 0;

  return (
    <Scene t={t} from={0} to={B.s5} mode="cream">
      <LLM t={t} at={0.05} cx={CX} cy={cyEff} s={sEff} lit={lit} freeze={freeze} squeeze={sq} face={face} shiver locked={locked} />
      {arrowO > 0 && <><Arrow x={ax} y={cyEff + 10} dir={1} o={arrowO} /><Arrow x={1080 - ax} y={cyEff + 10} dir={-1} o={arrowO} /></>}
      {t >= B.s3 && <AddOn t={t} at={TM.train} y={ADD_Y} hot={hot} />}

      {/* P1 hook */}
      <Ph t={t} to={B.s2}>
        <div style={{ position: "absolute", left: 40, top: 175, width: 1000, textAlign: "center", fontFamily: SERIF, fontSize: 112, lineHeight: 1.02, color: C.indigoD, opacity: eo(prog(t, TM.how, TM.how + ENT)), transform: `translateY(${(1 - eo(prog(t, TM.how, TM.how + ENT))) * -30}px)` }}>
          Fine-tuning<br /><span style={{ color: C.coral }}>methods</span>
        </div>
        <Chip t={t} at={TM.four} x={50} y={ROW1} text="1 · Full" bg={C.coral} size={46} />
        <Chip t={t} at={TM.four + 0.2} x={560} y={ROW1} text="2 · LoRA" bg={C.mintD} size={46} />
        <Chip t={t} at={TM.methods - 0.1} x={50} y={ROW2} text="3 · Instruct" bg={C.indigo} size={46} />
        <Chip t={t} at={TM.methods + 0.1} x={560} y={ROW2} text="4 · Prefer" bg={C.sun} color={C.ink} size={46} />
      </Ph>

      {/* P2 full fine-tuning */}
      {t >= B.s2 && (
        <Ph t={t} to={B.s3}>
          <NumTitle t={t} at={TM.one} no="1" text="Full fine-tuning" color={C.indigoD} badge={C.coral} size={82} />
          <Chip t={t} at={TM.every} x={540} y={ROW1} text="Every weight updated" bg={C.coral} center size={46} />
          <Chip t={t} at={TM.works} x={540} y={ROW2} text="Works well ✓" bg={C.mintD} center size={46} />
          <Meter t={t} at={TM.lot} y={ROW3} label="Computing power" val={eo(prog(t, TM.lot, TM.power + 0.55))} color={C.coral} icon={<Bolt s={44} c={C.ink} />} shake={t > TM.power + 0.5} />
        </Ph>
      )}

      {/* P3 LoRA, then QLoRA */}
      {t >= B.s3 && (
        <>
          <NumTitle t={t} at={TM.two} no="2" text="LoRA" color={C.indigoD} badge={C.mintD} size={92} />
          <Ph t={t} to={TM.qlora - 0.05}>
            <Chip t={t} at={TM.freeze + 0.3} x={50} y={CHIP_Y} text="Frozen" bg={C.iceD} size={44} />
            <Chip t={t} at={TM.small} x={290} y={CHIP_Y} text="Only add-ons learn" bg={C.mintD} size={44} />
            <Meter t={t} at={MUCH} y={MET_Y} label={mP > 0.5 ? "Much cheaper" : "Cost"} val={lerp(1, 0.14, mP)} color={mix(C.coral, C.mint, mP)} icon={<Bolt s={44} c={C.ink} />} />
          </Ph>
          <Chip t={t} at={TM.qlora} x={540} y={300} text="QLoRA" bg={C.sun} color={C.ink} center size={54} />
          <Chip t={t} at={TM.same} x={50} y={CHIP_Y} text="Same add-ons" bg={C.mintD} size={44} />
          <Chip t={t} at={TM.compressed} x={450} y={CHIP_Y} text="Compressed (4-bit)" bg={C.indigo} size={44} />
          <Meter t={t} at={TM.compressed + 0.1} y={MET_Y} label="Memory" val={lerp(1, 0.3, memP)} color={mix(C.coral, C.mint, memP)} icon={<MemIcon />} />
        </>
      )}
    </Scene>
  );
};

/* ---------- 3 instruction tuning (indigo): bad answer -> training examples -> follows the instruction ---------- */
export const SceneB: React.FC<P> = ({ t }) => {
  const CY5 = 985, S5 = 0.72;
  const Q2 = 27.0, FLY0 = 27.85, FLY1 = 28.4, BEF = 25.75;
  const fly = eio(prog(t, FLY0, FLY1));
  const pairs = [{ y: 400, q: TM.questions, a: TM.good }, { y: 570, q: Q2, a: Q2 + 0.25 }];
  const lit = (i: number) => eo(prog(t, TM.learns + i * 0.05, TM.learns + i * 0.05 + 0.25)) * (1 - prog(t, 29.9, 30.3));
  const face = t >= TM.learns ? "wow" : t >= FLY0 ? "o" : t < BEF ? "think" : "smile";
  const card = (key: string, at: number, y: number, isQ: boolean) => {
    if (t < at || fly >= 1) return null;
    const p = eb(prog(t, at, at + ENT));
    const x0 = isQ ? lerp(-520, 50, p) : lerp(1100, 560, p);
    const cx0 = x0 + 235, cy0 = y + 75;
    const x = lerp(cx0, 540, fly) - 235, yy = lerp(cy0, CY5, fly) - 75;
    return <MiniCard key={key} x={x} y={yy} w={470} h={150} head={isQ ? "Question?" : "Good answer"} headColor={isQ ? C.indigoD : C.mintD} line bg="#fff" border={isQ ? "transparent" : C.mint} check={!isQ} o={clamp(p) * (1 - prog(fly, 0.8, 1))} scale={lerp(1, 0.25, fly)} rot={isQ ? -2 : 2} />;
  };
  return (
    <Scene t={t} from={B.s5} to={B.s6} mode="indigo">
      <NumTitle t={t} at={TM.three} no="3" text="Instruction tuning" color="#fff" badge={C.coral} size={80} />
      <LLM t={t} at={B.s5 + 0.05} cx={540} cy={CY5} s={S5} lit={lit} face={face} />

      {/* before training: a bad answer */}
      <Ph t={t} to={BEF}>
        <Chip t={t} at={TM.instr} x={540} y={315} text="Before training" bg={C.coral} center size={40} />
        <Bubble t={t} at={TM.instr + 0.1} x={60} y={420} w={560} text="Summarize this" tail="left" size={50} />
        <Bubble t={t} at={TM.instr + 0.7} x={440} y={575} w={540} text="blah blah ???" bg="#D9D4EA" color={C.grey} tail="right" size={50} />
        {t >= TM.instr + 0.95 && <div style={{ position: "absolute", left: 930, top: 540, width: 70, height: 70, borderRadius: 35, background: C.coral, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 44, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${eb(prog(t, TM.instr + 0.95, TM.instr + 1.25))})`, boxShadow: "0 8px 18px rgba(0,0,0,0.3)" }}>✗</div>}
      </Ph>

      {/* training examples */}
      <Ph t={t} to={FLY0}>
        <Chip t={t} at={TM.questions - 0.05} x={540} y={315} text="Training examples" bg={C.mintD} center size={40} />
      </Ph>
      {pairs.map((pr, k) => (<React.Fragment key={k}>{card(`q${k}`, pr.q, pr.y, true)}{card(`a${k}`, pr.a, pr.y, false)}</React.Fragment>))}
      <Chip t={t} at={TM.learns} x={540} y={1215} text="Learns from examples" bg={C.mintD} center size={44} />

      {/* after training: follows the instruction */}
      <Chip t={t} at={TM.follow - 0.1} x={540} y={315} text="After training" bg={C.mintD} center size={40} />
      <Bubble t={t} at={TM.follow} x={60} y={420} w={560} text="Summarize this" tail="left" size={50} />
      <Bubble t={t} at={TM.instructions + 0.15} x={440} y={575} w={540} text="Short summary ✓" bg={C.mintD} color="#fff" tail="right" size={50} />
    </Scene>
  );
};

/* ---------- 4 preference tuning (coral): A and B -> a person picks B -> the model learns B ---------- */
const Person: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <svg width={110 * s} height={120 * s} viewBox="0 0 110 120">
    <circle cx="55" cy="34" r="26" fill={C.white} />
    <path d="M8 118 q0 -52 47 -52 q47 0 47 52z" fill={C.white} />
  </svg>
);
const Thumb: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <svg width={70 * s} height={70 * s} viewBox="0 0 24 24"><path d="M2 10h4v11H2zM8 10l4-8c1.5 0 2.5 1 2.2 2.6L13.6 8H20a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 18.7 20H8z" fill="#fff" /></svg>
);
const Star: React.FC<{ fill: number; s?: number }> = ({ fill, s = 56 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.8z" fill={mix("#FFFFFF", C.sun, fill)} stroke={C.ink} strokeWidth="1.2" strokeOpacity={0.25} /></svg>
);
const Letters: React.FC<{ t: number; letters: string[]; ats: number[]; x: number; y: number; bg: string; color: string; sub: string }> = ({ t, letters, ats, x, y, bg, color, sub }) => {
  const p0 = eb(prog(t, ats[0], ats[0] + ENT));
  if (t < ats[0]) return null;
  return (
    <div style={{ position: "absolute", left: x - 230, top: y, width: 460, opacity: clamp(p0), transform: `translateY(${(1 - p0) * 24}px)` }}>
      <div style={{ background: bg, borderRadius: 70, padding: "14px 20px", display: "flex", justifyContent: "center", gap: 6, boxShadow: "0 10px 24px rgba(30,27,46,0.25)", minHeight: 96, boxSizing: "border-box" }}>
        {letters.map((l, i) => {
          const p = eb(prog(t, ats[i], ats[i] + 0.25));
          return <span key={i} style={{ fontFamily: SANS, fontWeight: 800, fontSize: 64, color, lineHeight: 1.1, opacity: clamp(p), display: "inline-block", transform: `translateY(${(1 - p) * -20}px) scale(${0.6 + 0.4 * p})` }}>{l}</span>;
        })}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, color: "#fff", textAlign: "center", marginTop: 10, lineHeight: 1.15 }}>{sub}</div>
    </div>
  );
};

export const SceneC: React.FC<P> = ({ t }) => {
  const R = [TM.rlhf, TM.rlhf + 0.55, TM.rlhf + 1.05, TM.rlhf + 1.65];
  const D = [TM.dpo, TM.dpo + 0.45, TM.dpo + 0.85];
  const tapAt = TM.prefer;
  const tap = eo(prog(t, tapAt, tapAt + 0.25));
  const aDim = 1 - 0.6 * tap;
  const face = t >= tapAt ? "wow" : t >= TM.teach ? "think" : "smile";
  const learnAt = tapAt + 0.3;
  const lit = (i: number) => eo(prog(t, learnAt + i * 0.03, learnAt + 0.3 + i * 0.03));
  const pA = eb(prog(t, TM.which, TM.which + ENT)), pB = eb(prog(t, TM.ans5, TM.ans5 + ENT));
  const flyP = eio(prog(t, tapAt, tapAt + 0.4));
  const bIn = eio(prog(t, learnAt, learnAt + 0.45));
  const CARD_Y = 1030, LCY = 815;
  const bx = lerp(560, 540 - 235 * 0.3, bIn), by = lerp(CARD_Y, LCY - 60, bIn);
  return (
    <Scene t={t} from={B.s6} to={B.s7} mode="coral">
      <NumTitle t={t} at={TM.four2} no="4" text="Preference tuning" color="#fff" badge={C.indigoD} size={76} />
      <Letters t={t} letters={["R", "L", "H", "F"]} ats={R} x={285} y={330} bg="#fff" color={C.indigoD} sub="learns from human ratings" />
      <Letters t={t} letters={["D", "P", "O"]} ats={D} x={795} y={330} bg={C.sun} color={C.ink} sub="learns from picked answers" />
      {/* RLHF: a person rates with stars */}
      {t >= R[1] && (
        <div style={{ position: "absolute", left: 285 - 150, top: 495, width: 300, display: "flex", justifyContent: "center", gap: 2, opacity: eo(prog(t, R[1], R[1] + 0.3)) }}>
          {[0, 1, 2, 3, 4].map((k) => <Star key={k} s={58} fill={eb(prog(t, R[1] + 0.35 + k * 0.28, R[1] + 0.35 + k * 0.28 + 0.2))} />)}
        </div>
      )}
      {/* DPO: pick the better of two */}
      {t >= D[1] && (
        <div style={{ position: "absolute", left: 795 - 150, top: 490, width: 300, display: "flex", justifyContent: "center", gap: 26, opacity: eo(prog(t, D[1], D[1] + 0.3)) }}>
          {["A", "B"].map((l) => {
            const win = l === "B" && t >= D[2] + 0.35;
            return (
              <div key={l} style={{ width: 110, height: 78, borderRadius: 18, background: "#fff", border: `6px solid ${win ? C.mint : "transparent"}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: 40, color: win ? C.mintD : C.grey, boxShadow: "0 8px 18px rgba(30,27,46,0.25)", opacity: l === "A" && t >= D[2] + 0.35 ? 0.5 : 1 }}>{l}{win ? " ✓" : ""}</div>
            );
          })}
        </div>
      )}
      <LLM t={t} at={B.s6 + 0.05} cx={540} cy={LCY} s={0.62} lit={lit} face={face} />
      {/* the model writes two answers */}
      {t >= TM.which && (
        <svg width="1080" height="90" viewBox="0 0 1080 90" style={{ position: "absolute", left: 0, top: 955, opacity: clamp(pA) }}>
          <path d="M450 15 L300 75" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray="4 14" />
          {t >= TM.ans5 && <path d="M630 15 L780 75" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray="4 14" opacity={clamp(pB)} />}
        </svg>
      )}
      {t >= TM.which && (
        <div style={{ position: "absolute", left: 50, top: CARD_Y, width: 470, height: 170, opacity: clamp(pA) * aDim, transform: `scale(${0.75 + 0.25 * pA})` }}>
          <MiniCard x={0} y={0} w={470} h={170} head="Answer A" headColor={C.grey} line />
          {tap > 0.4 && <div style={{ position: "absolute", right: -16, top: -16, width: 56, height: 56, borderRadius: 28, background: C.coral, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", border: "4px solid #fff" }}>✗</div>}
        </div>
      )}
      {t >= TM.ans5 && (
        <div style={{ position: "absolute", left: bx, top: by, width: 470, height: 170, opacity: clamp(pB) * (1 - prog(bIn, 0.7, 1)), transform: `scale(${(0.75 + 0.25 * pB + 0.05 * tap) * lerp(1, 0.3, bIn)})`, transformOrigin: "50% 50%" }}>
          <MiniCard x={0} y={0} w={470} h={170} head="Answer B" headColor={C.indigoD} line border={tap > 0.5 ? C.mint : "transparent"} check={tap > 0.5} />
        </div>
      )}
      {t >= TM.people && (
        <div style={{ position: "absolute", left: 70, top: 1225, opacity: eo(prog(t, TM.people, TM.people + ENT)), transform: `translateY(${(1 - eo(prog(t, TM.people, TM.people + ENT))) * 20}px)` }}><Person s={1} /></div>
      )}
      {t >= tapAt && (
        <div style={{ position: "absolute", left: lerp(190, 880, flyP), top: lerp(1240, 1110, flyP), width: 100, height: 100, borderRadius: 50, background: C.mintD, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(0.6 + 0.4 * eb(prog(t, tapAt, tapAt + 0.2))) * (1 - prog(bIn, 0.2, 0.9))})`, boxShadow: "0 10px 24px rgba(30,27,46,0.3)" }}><Thumb s={1.05} /></div>
      )}
      <Chip t={t} at={learnAt} x={590} y={1240} text="Model learns B-style answers" bg={C.indigoD} center size={36} />
    </Scene>
  );
};

/* ---------- end card: Follow for more ---------- */
export const SceneD: React.FC<P> = ({ t }) => {
  const FOLLOW = w("a6", "Follow"), MORE = w("a6", "for");
  const p1 = eb(prog(t, FOLLOW, FOLLOW + ENT)), p2 = eb(prog(t, MORE, MORE + ENT)), p3 = eb(prog(t, MORE + 0.3, MORE + 0.3 + ENT));
  const bob = Math.sin(t * 5) * 8;
  return (
    <Scene t={t} from={B.s7} to={END + 1} mode="indigo">
      <LLM t={t} at={B.s7 + 0.05} cx={540} cy={560 + bob} s={0.62} face="wow" lit={(i) => eo(prog(t, FOLLOW + i * 0.03, FOLLOW + 0.3 + i * 0.03))} />
      <div style={{ position: "absolute", left: 40, top: 800, width: 1000, textAlign: "center", fontFamily: SERIF, fontSize: 130, lineHeight: 1.0, color: "#fff" }}>
        <div style={{ opacity: clamp(p1), transform: `translateY(${(1 - p1) * 40}px)` }}>Follow</div>
        <div style={{ opacity: clamp(p2), transform: `translateY(${(1 - p2) * 40}px)`, color: C.sun }}>for more</div>
      </div>
      {t >= MORE + 0.3 && (
        <div style={{ position: "absolute", left: 0, width: 1080, top: 1105, display: "flex", justifyContent: "center", opacity: clamp(p3), transform: `scale(${0.8 + 0.2 * p3})` }}>
          <div style={{ background: C.coral, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 54, padding: "20px 52px", borderRadius: 80, boxShadow: "0 14px 30px rgba(0,0,0,0.3)" }}>+ Saud Ahmad</div>
        </div>
      )}
    </Scene>
  );
};
