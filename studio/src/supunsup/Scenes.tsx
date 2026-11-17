import React from "react";
import { AbsoluteFill } from "remotion";
import { MONT } from "../fonts";
import { CATC, DOGC, INK, K, LIME, MINT, PINK, RED, VIOLET, YEL, clamp, eio, eo, lerp, pop, prog, rnd } from "./common";
import { Big, Cap, Pill, Tile, useT } from "./Parts";

const GREYRING = "#6c5ca8";
const decay = (t: number, at: number, d = 0.5) => (t < at ? 0 : clamp(1 - (t - at) / d));
const shake = (t: number, at: number) => { const d = decay(t, at, 0.4); return Math.sin((t - at) * 70) * 12 * d; };

/* ============================================================= A: the hook (0 - 4.5 s) */
export const SceneA: React.FC<{ fixedT?: number }> = ({ fixedT }) => {
  const t0 = useT();
  const t = fixedT ?? t0;
  const k = K();
  const bob = Math.sin(t * 3.2) * 5;
  const cap = prog(t, k.teacher - 0.5, k.teacher - 0.12, eo);
  const row2 = prog(t, k.other - 0.25, k.other + 0.22, eo);
  const t1 = fixedT !== undefined ? 1 : pop(t + 0.14, 0.02);
  const text1 = prog(t, k.teacher - 0.55, k.teacher - 0.1, eo);
  const text2 = prog(t, k.noTeacher - 0.2, k.noTeacher + 0.25, eo);
  const sx = shake(t, k.atAll);
  const flash = 0;
  return (
    <AbsoluteFill>
      <Big x={540} y={270} text="2 WAYS AI LEARNS" color={YEL} size={92} align="center" w={1040} sc={fixedT !== undefined ? 1 : 0.8 + 0.2 * pop(t + 0.14, 0.04)} />
      {/* row 1: the teacher */}
      <Tile img="cat1" x={90} y={430 + bob} s={300} sc={0.55 + 0.45 * t1} ring={LIME} glow={36} />
      <Cap x={372} y={452 + bob + (1 - cap) * -170} color={LIME} o={cap} rot={-14} />
      <Pill x={240} y={738 + bob} text="CAT" color={CATC} sc={pop(t, k.teacher + 0.12)} />
      <Big x={460 + (1 - text1) * 520} y={468} text={"WITH A\nTEACHER"} color={LIME} size={104} o={text1} w={600} />
      {/* row 2: no teacher */}
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translateX(${sx}px)` }}>
        <Tile img="dog1" x={lerp(-420, 90, row2)} y={806 - bob} s={300} ring={GREYRING} gray={0.85} dim={0.3} glow={0} o={row2} />
        <div style={{ position: "absolute", left: lerp(-420, 90, row2), top: 806 - bob, width: 300, height: 300, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONT, fontWeight: 800, fontSize: 190, color: "#fff", opacity: row2 * (0.8 + 0.2 * Math.sin(t * 6)), WebkitTextStroke: `16px ${INK}`, paintOrder: "stroke fill" }}>?</div>
        <Cap x={372} y={826 - bob} color={GREYRING} o={row2 * 0.75} rot={-14} x_={prog(t, k.noTeacher, k.noTeacher + 0.25, eo)} />
        <Big x={460 + (1 - text2) * 520} y={846} text={"NO\nTEACHER"} color={VIOLET} size={104} o={text2} w={600} />
      </div>
      {flash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: flash }} />}
    </AbsoluteFill>
  );
};

/* ============================================================= B: supervised, labelled photos (4.5 - 10.3 s) */
const B_TILES = [
  { img: "cat1", x: 160, y: 345, lab: "CAT", c: CATC },
  { img: "dog1", x: 580, y: 345, lab: "DOG", c: DOGC },
  { img: "cat2", x: 160, y: 715, lab: "CAT", c: CATC },
  { img: "dog2", x: 580, y: 715, lab: "DOG", c: DOGC },
];
const ModeChip: React.FC<{ t: number; at: number; text: string; color: string; y?: number }> = ({ t, at, text, color, y = 268 }) => (
  <Big x={540} y={y} text={text} color={color} size={70} align="center" w={1040} sc={0.7 + 0.3 * pop(t, at)} o={clamp((t - at) * 8)} />
);
export const SceneB: React.FC = () => {
  const t = useT();
  const k = K();
  const at = [k.cat1, k.dog1, k.cat2, k.dog2];
  const p = prog(t, k.show - 0.4, k.show + 0.15, eio);       // big title glides to the top
  const intro = 1 - p;
  return (
    <AbsoluteFill>
      <Cap x={540} y={470 + p * -80} s={1.6} color={LIME} o={clamp((t - k.supervised + 0.2) * 6) * intro} rot={-8} />
      <Big x={540} y={lerp(640, 268, p)} text="SUPERVISED" color={LIME} size={70} align="center" w={1040} sc={lerp(1.9, 1, p) * (0.8 + 0.2 * pop(t, k.supervised - 0.1))} o={clamp((t - k.supervised + 0.1) * 8)} />
      <Big x={540} y={800} text={"LEARNING WITH LABELS"} color="#fff" size={52} align="center" w={1040} o={clamp((t - k.supervised - 0.5) * 4) * intro} />
      {B_TILES.map((b, i) => {
        const a = prog(t, k.show + i * 0.12, k.show + 0.5 + i * 0.12, eo);
        const side = i % 2 === 0 ? -1 : 1;
        const hit = decay(t, at[i], 0.55);
        const labs = pop(t, k.labels + 0.02 + i * 0.09);
        return (
          <React.Fragment key={i}>
            <Tile img={b.img} x={b.x + side * 720 * (1 - a)} y={b.y + 60 * (1 - a)} s={340} rot={side * 14 * (1 - a)} sc={1 + 0.07 * hit} ring={t >= at[i] ? b.c : "#ffffff"} glow={hit * 70} o={a} />
            <Pill x={b.x + 170} y={b.y + 340 + 4} text={b.lab} color={b.c} sc={labs * (1 + 0.28 * hit)} size={50} />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/* ============================================================= C: it names new photos; spam filter (10.2 - 14.7 s) */
const Scan: React.FC<{ x: number; y: number; s: number; p: number }> = ({ x, y, s, p }) =>
  p > 0 && p < 1 ? <div style={{ position: "absolute", left: x - 10, top: y + p * s - 6, width: s + 20, height: 12, borderRadius: 6, background: LIME, boxShadow: `0 0 34px 10px ${LIME}aa`, opacity: 0.95 }} /> : null;

const MAILS = [
  { y: 390, text: "FREE PRIZE!!!", spam: true },
  { y: 600, text: "LUNCH AT 1?", spam: false },
  { y: 810, text: "YOUR NOTES", spam: false },
];
const Mail: React.FC<{ y: number; text: string; x?: number; o?: number; sc?: number; border: string }> = ({ y, text, x = 100, o = 1, sc = 1, border }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 880, height: 170, opacity: o, transform: `scale(${sc})`, borderRadius: 30, background: "#201552", border: `7px solid ${border}`, boxShadow: "0 18px 40px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", paddingLeft: 34 }}>
    <svg width={110} height={84} viewBox="0 0 110 84"><rect x={4} y={4} width={102} height={76} rx={12} fill="none" stroke="#fff" strokeWidth={8} /><path d="M10 12 L55 46 L100 12" fill="none" stroke="#fff" strokeWidth={8} strokeLinejoin="round" /></svg>
    <div style={{ marginLeft: 34, fontFamily: MONT, fontWeight: 800, fontSize: 44, color: "#fff", letterSpacing: 1 }}>{text}</div>
  </div>
);

export const SceneC: React.FC = () => {
  const t = useT();
  const k = K();
  const c1End = k.spam - 0.45;
  const c1 = 1 - prog(t, c1End, c1End + 0.3, eio);          // photos part visible
  const c2 = prog(t, c1End + 0.1, c1End + 0.45, eo);        // email part visible
  const aIn = (d: number) => prog(t, k.now - 0.2 + d, k.now + 0.3 + d, eo);
  const scan1 = (t - (k.name - 0.05)) / 0.55;
  const scan2 = (t - (k.newPhotos + 0.25)) / 0.55;
  const done1 = t >= k.name + 0.5, done2 = t >= k.newPhotos + 0.8;
  const stamp = pop(t, k.spam);
  const out = prog(t, k.spam + 0.5, k.spam + 1.0, ein_);
  const ok = pop(t, k.filter + 0.05);
  return (
    <AbsoluteFill>
      <ModeChip t={t} at={0} text={c2 > 0.5 ? "SPAM FILTER" : "SUPERVISED"} color={LIME} />
      <div style={{ opacity: c1 }}>
        {/* what it learned from */}
        {["cat1", "dog1", "cat2", "dog2"].map((im, i) => (
          <Tile key={i} img={im} x={259 + i * 144} y={350} s={130} r={18} ringW={5} ring={i % 2 === 0 ? CATC : DOGC} o={0.9} />
        ))}
        {/* two NEW photos */}
        <Tile img="cat3" x={110} y={520 + (1 - aIn(0)) * 500} s={400} o={aIn(0)} ring="#fff" glow={done1 ? 50 : 0} />
        <Tile img="dog3" x={570} y={520 + (1 - aIn(0.14)) * 500} s={400} o={aIn(0.14)} ring="#fff" glow={done2 ? 50 : 0} />
        <Scan x={110} y={520} s={400} p={scan1} />
        <Scan x={570} y={520} s={400} p={scan2} />
        {!done1 && <Pill x={310} y={965} text="?" color="#cfc6ff" sc={aIn(0.1)} size={54} />}
        {!done2 && <Pill x={770} y={965} text="?" color="#cfc6ff" sc={aIn(0.2)} size={54} />}
        {done1 && <Pill x={310} y={965} text="CAT ✓" color={CATC} sc={pop(t, k.name + 0.5)} size={54} />}
        {done2 && <Pill x={770} y={965} text="DOG ✓" color={DOGC} sc={pop(t, k.newPhotos + 0.8)} size={54} />}
        <Big x={540} y={1010} text="THE AI NAMED THEM" color={LIME} size={36} align="center" w={1000} o={done1 ? clamp((t - k.name - 0.6) * 4) : 0} />
      </div>
      <div style={{ opacity: c2 }}>
        {MAILS.map((m, i) => {
          const rise = prog(t, c1End + 0.15 + i * 0.1, c1End + 0.55 + i * 0.1, eo);
          const gone = m.spam ? out : 0;
          return <Mail key={i} y={m.y + (1 - rise) * 120} x={100 + gone * 1100} o={rise * (1 - gone * 0.4)} sc={1} border={m.spam && t >= k.spam ? RED : "#ffffff"} text={m.text} />;
        })}
        <Pill x={780} y={475} text="SPAM" color={RED} textColor="#fff" sc={stamp * 1.25} size={86} rot={-12} o={out < 0.9 ? 1 : 0} />
        {[1, 2].map((i) => <Pill key={i} x={850} y={MAILS[i].y + 85} text="INBOX ✓" color={LIME} sc={ok} size={36} />)}
        <Big x={540} y={1020} text="LEARNED FROM LABELLED EMAILS" color={LIME} size={34} align="center" w={1040} o={clamp((t - k.spam - 0.3) * 3)} />
      </div>
    </AbsoluteFill>
  );
};
function ein_(x: number) { return x * x * x; }

/* ============================================================= D+E: unsupervised pile, then groups (14.6 - 22.7 s) */
const ORDER = ["cat1", "dog2", "cat3", "dog1", "dog3", "cat2", "dog4", "cat4"];
const PILE = [
  { x: 120, y: 395, r: -12 }, { x: 395, y: 372, r: 9 }, { x: 700, y: 400, r: -7 }, { x: 240, y: 585, r: 14 },
  { x: 560, y: 575, r: -10 }, { x: 770, y: 610, r: 8 }, { x: 150, y: 770, r: -6 }, { x: 470, y: 780, r: 12 },
];
const clusterPos = (img: string) => {
  const cat = img.startsWith("cat");
  const n = parseInt(img.slice(3), 10) - 1;
  const x0 = cat ? 112 : 582, y0 = 525;
  return { x: x0 + (n % 2) * 204, y: y0 + Math.floor(n / 2) * 204 };
};
export const SceneDE: React.FC = () => {
  const t = useT();
  const k = K();
  const move = prog(t, k.groups - 0.05, k.groups + 0.95, eio);
  const rings = prog(t, k.alike, k.alike + 0.5, eo);
  const jit = (1 - move) * clamp((t - k.just) / 0.25) * (t < k.groups - 0.05 ? 1 : 0.5);
  const noL = pop(t, k.noLabels);
  const never = pop(t, k.never);
  const word = pop(t, k.word + 0.05);
  const ringBox = (x: number, y: number, w: number, h: number, c: string, p: number) => (
    <rect x={x} y={y} width={w} height={h} rx={36} fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} style={{ filter: `drop-shadow(0 0 14px ${c})` }} />
  );
  return (
    <AbsoluteFill>
      <ModeChip t={t} at={k.unsup - 0.1} text="UNSUPERVISED" color={VIOLET} />
      {ORDER.map((im, i) => {
        const fall = prog(t, k.unsup + 0.1 + i * 0.09, k.unsup + 0.62 + i * 0.09, eo);
        const bounce = Math.sin(clamp((t - k.unsup - 0.5 - i * 0.09) / 0.4) * Math.PI) * 16 * (t < k.groups ? 1 : 0);
        const p = PILE[i], c = clusterPos(im);
        const flo = (1 - move) * 7;
        const x = lerp(p.x, c.x, move) + Math.sin(t * 2.1 + i * 2.3) * flo + Math.sin(t * 40 + i * 2.3) * 9 * jit;
        const y = lerp(p.y, c.y, move) + (1 - fall) * -760 - bounce + Math.cos(t * 1.7 + i) * flo + Math.cos(t * 37 + i) * 8 * jit;
        const s = lerp(232, 190, move);
        return <Tile key={im} img={im} x={x} y={y} s={s} rot={lerp(p.r, 0, move) * (0.7 + 0.3 * fall)} o={Math.min(1, fall * 3)} ring={move > 0.9 ? (im.startsWith("cat") ? MINT : PINK) : "#fff"} ringW={move > 0.9 ? 7 : 8} r={26} />;
      })}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {ringBox(80, 497, 444, 450, MINT, rings)}
        {ringBox(554, 497, 444, 450, PINK, rings)}
      </svg>
      <Pill x={302} y={462} text={never > 0.05 ? "???" : "GROUP 1"} color={MINT} sc={pop(t, k.alike + 0.2) * (1 + 0.2 * decay(t, k.never, 0.4))} size={40} />
      <Pill x={776} y={462} text={never > 0.05 ? "???" : "GROUP 2"} color={PINK} sc={pop(t, k.alike + 0.3) * (1 + 0.2 * decay(t, k.never, 0.4))} size={40} />
      {/* no labels in the pile */}
      <Pill x={540} y={1055} text="LABEL" color="#cfc6ff" sc={noL * (t < k.groups - 0.1 ? 1 : 0)} size={64} strike={clamp((t - k.noLabels - 0.15) * 5)} />
      {/* it never learns the word cat */}
      <Pill x={540} y={1050} text="CAT" color={CATC} sc={word} size={64} strike={clamp((t - k.word - 0.35) * 5)} o={t >= k.groups - 0.1 ? 1 : 0} />
    </AbsoluteFill>
  );
};

/* ============================================================= F: the comparison + call to action (22.5 - 30 s) */
const MiniTile: React.FC<{ img: string; x: number; y: number; s: number; ring: string; sc: number }> = ({ img, x, y, s, ring, sc }) => <Tile img={img} x={x} y={y} s={s} r={20} ringW={6} ring={ring} sc={sc} />;
export const SceneF: React.FC = () => {
  const t = useT();
  const k = K();
  const c1 = pop(t, k.answer - 0.15);
  const c2 = pop(t, k.figures - 0.2);
  const cta = pop(t, 26.65);
  const tilePop = (i: number) => pop(t, k.answer + 0.2 + i * 0.1);
  return (
    <AbsoluteFill>
      {/* card 1 */}
      <div style={{ position: "absolute", left: 90, top: 300, width: 900, height: 360, borderRadius: 44, background: "#1d1450", border: `9px solid ${LIME}`, transform: `scale(${0.8 + 0.2 * c1})`, opacity: clamp(c1 * 2), boxShadow: `0 0 50px ${LIME}55` }}>
        <div style={{ position: "absolute", left: 40, top: 26, fontFamily: MONT, fontWeight: 800, fontSize: 44, color: LIME, letterSpacing: 3 }}>SUPERVISED</div>
        <Big x={40} y={86} text="HAS AN ANSWER KEY" color="#fff" size={62} w={820} />
        {["cat1", "dog1", "cat2", "dog2"].map((im, i) => (
          <React.Fragment key={i}>
            <MiniTile img={im} x={50 + i * 205} y={200} s={140} ring={i % 2 === 0 ? CATC : DOGC} sc={tilePop(i)} />
            <Pill x={120 + i * 205} y={354} text={i % 2 === 0 ? "CAT" : "DOG"} color={i % 2 === 0 ? CATC : DOGC} size={28} sc={tilePop(i)} />
          </React.Fragment>
        ))}
      </div>
      {/* card 2 */}
      <div style={{ position: "absolute", left: 90, top: 710, width: 900, height: 360, borderRadius: 44, background: "#1d1450", border: `9px solid ${VIOLET}`, transform: `scale(${0.8 + 0.2 * c2})`, opacity: clamp(c2 * 2), boxShadow: `0 0 50px ${VIOLET}55` }}>
        <div style={{ position: "absolute", left: 40, top: 26, fontFamily: MONT, fontWeight: 800, fontSize: 44, color: VIOLET, letterSpacing: 3 }}>UNSUPERVISED</div>
        <Big x={40} y={86} text="FIGURES IT OUT ALONE" color="#fff" size={62} w={820} />
        <svg width={900} height={360} style={{ position: "absolute", left: 0, top: 0 }}>
          <rect x={44} y={194} width={398} height={158} rx={26} fill="none" stroke={MINT} strokeWidth={6} opacity={clamp(c2)} strokeDasharray="12 10" />
          <rect x={462} y={194} width={398} height={158} rx={26} fill="none" stroke={PINK} strokeWidth={6} opacity={clamp(c2)} strokeDasharray="12 10" />
        </svg>
        {["cat1", "cat3", "dog1", "dog3"].map((im, i) => <MiniTile key={i} img={im} x={(i < 2 ? 70 : 488) + (i % 2) * 190} y={206} s={134} ring={i < 2 ? MINT : PINK} sc={pop(t, k.figures + 0.1 + i * 0.1)} />)}
      </div>
      {/* call to action */}
      <Big x={540} y={1160} text={"SEND THIS TO SOMEONE\nLEARNING AI"} color={YEL} size={62} align="center" w={1040} sc={0.7 + 0.3 * cta + 0.03 * Math.sin(t * 7) * cta} o={clamp(cta * 2)} />
    </AbsoluteFill>
  );
};
