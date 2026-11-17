import React from "react";
import { CARD, DIM, FPS, INK, LIME, PINK, SOFT, TOTAL, VIOLET, appear, clamp, eb, eio, eo, lerp, prog, w, ws } from "./common";
import { Big, Chip, FILL, Label, Pic, Scene, Svg, pulse } from "./Parts";
import { PB, PM } from "./fonts";

const END = TOTAL / FPS;

/* ---- scene windows ---- */
export const T = {
  s1: [0, ws("l11", "Level") - 0.3],
  s2: [ws("l11", "Level") - 0.3, ws("x1", "So") - 0.3],
  s3: [ws("x1", "So") - 0.3, ws("m11", "First") - 0.3],
  s4: [ws("m11", "First") - 0.3, ws("m21", "Second") - 0.3],
  s5: [ws("m21", "Second") - 0.3, ws("m31", "Third") - 0.3],
  s6: [ws("m31", "Third") - 0.3, ws("s1", "Even") - 0.3],
  s7: [ws("s1", "Even") - 0.3, ws("g1", "So") - 0.3],
  s8: [ws("g1", "So") - 0.3, ws("e1", "To") - 0.3],
  s9: [ws("e1", "To") - 0.3, END],
} as const;

type Seg = { a: number; b: number; to: number };
export const track = (t: number, init: number, segs: Seg[]) => {
  let v = init;
  for (const s of segs) {
    if (t >= s.b) { v = s.to; continue; }
    if (t > s.a) return lerp(v, s.to, eio(prog(t, s.a, s.b)));
    return v;
  }
  return v;
};

const two = (a: React.ReactNode, b: React.ReactNode, ca = VIOLET, sa = 90, sb = 116, cb = INK) => (
  <>
    <span style={{ color: ca, fontSize: sa }}>{a}</span>
    <br />
    <span style={{ color: cb, fontSize: sb }}>{b}</span>
  </>
);

/* =========================================================================================
   S1  hook: do you really need math to work in AI? it depends; three levels
   ========================================================================================= */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const dots = [LIME, PINK, VIOLET];
  const a3 = w("a3", "three");
  return (
    <Scene t={t} from={T.s1[0]} to={T.s1[1]}>
      <Big t={t} at={w("a1", "Do")} y={150} text={"DO YOU NEED\nMATH FOR AI?"} size={116} out={ws("a2", "The") - 0.1} />
      <Big t={t} at={w("a2", "depends")} y={150} text="IT DEPENDS" size={140} color={VIOLET} out={ws("a3", "So") - 0.1} />
      <Label t={t} at={w("a2", "what")} x={0} y={330} w={1080} size={46} text="on what you want to do" color={DIM} out={ws("a3", "So") - 0.1} />
      <Big t={t} at={a3} y={150} text={"3 LEVELS"} size={150} color={VIOLET} />
      <Pic t={t} at={w("a1", "math")} img="puzzled" x={90} y={620} w={900} h={600} rot={-1} />
      <Svg>
        {dots.map((c, i) => <circle key={i} cx={390 + i * 150} cy={1450} r={44 * eb(prog(t, a3 + 0.12 * i, a3 + 0.12 * i + 0.4))} fill={c} />)}
      </Svg>
    </Scene>
  );
};

/* =========================================================================================
   S2  three levels: use AI, train and improve, new methods
   ========================================================================================= */
const COLS = [
  { x: 60, h: 300, fill: LIME, num: INK },
  { x: 390, h: 540, fill: PINK, num: "#fff" },
  { x: 720, h: 780, fill: VIOLET, num: "#fff" },
];
const BASE = 1560;
export const Steps: React.FC<{ t: number; grow: [number, number, number]; lift?: [number, number, number]; o?: number }> = ({ t, grow, lift = [0, 0, 0], o = 1 }) => (
  <svg width={1080} height={1920} style={{ ...FILL, opacity: o }}>
    <rect x={30} y={BASE} width={1020} height={10} rx={5} fill={INK} opacity={0.85} />
    {COLS.map((c, i) => {
      const p = eb(prog(t, grow[i], grow[i] + 0.55));
      if (t < grow[i]) return null;
      const h = c.h * p, y = BASE - h - lift[i];
      return (
        <g key={i}>
          <rect x={c.x} y={y + 10} width={300} height={h} rx={26} fill={SOFT} />
          <rect x={c.x} y={y} width={300} height={h} rx={26} fill={c.fill} />
          <text x={c.x + 150} y={y + 112} textAnchor="middle" fontFamily={PB} fontWeight={700} fontSize={104} fill={c.num} opacity={clamp(p * 1.4 - 0.4)}>{i + 1}</text>
        </g>
      );
    })}
  </svg>
);

export const S2: React.FC<{ t: number }> = ({ t }) => {
  const g1 = w("l11", "Level"), g2 = w("l21", "Level"), g3 = w("l31", "Level");
  return (
    <Scene t={t} from={T.s2[0]} to={T.s2[1]}>
      <Steps t={t} grow={[g1, g2, g3]} />
      <Big t={t} at={g1} y={150} text={two("LEVEL 1", "USE AI")} size={120} out={ws("l21", "Level") - 0.15} />
      <Big t={t} at={g2} y={150} text={two("LEVEL 2", "TRAIN & IMPROVE", VIOLET, 90, 96)} size={120} out={ws("l31", "Level") - 0.15} />
      <Big t={t} at={g3} y={150} text={two("LEVEL 3", "NEW METHODS")} size={120} />
      {/* level 1 */}
      <Chip t={t} at={w("l12", "prompts")} x={210} y={1190} text="prompts" size={38} />
      <Chip t={t} at={w("l12", "API")} x={210} y={1110} text="API" size={38} bg={LIME} />
      <Label t={t} at={w("l13", "very")} x={60} y={1420} w={300} size={32} text="very little math" color={INK} />
      <Chip t={t} at={w("l14", "test")} x={250} y={1030} text="test the answers" size={34} bg={CARD} />
      <Chip t={t} at={w("l14", "wrong")} x={250} y={950} text="can be wrong" size={34} bg={PINK} color="#fff" />
      {/* level 2 */}
      <Chip t={t} at={w("l22", "existing")} x={540} y={950} text="existing model" size={34} />
      <Chip t={t} at={w("l22", "fine")} x={540} y={870} text="fine-tune" size={34} bg={LIME} />
      <Label t={t} at={w("l23", "working")} x={390} y={1200} w={300} size={32} text="a working feel" color="#fff" />
      <Label t={t} at={w("l23", "proofs")} x={390} y={1245} w={300} size={32} text="not proofs" color="#fff" />
      <Chip t={t} at={w("l25", "PyTorch")} x={540} y={790} text="PyTorch" size={34} bg={CARD} />
      {/* level 3 */}
      <Chip t={t} at={w("l31", "papers")} x={870} y={710} text="research papers" size={34} />
      <Label t={t} at={w("l32", "deeper")} x={720} y={960} w={300} size={32} text="deeper math" color="#fff" />
    </Scene>
  );
};

/* =========================================================================================
   S3  one example: house price from size and location
   ========================================================================================= */
export const HouseIcon: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <rect x={-150} y={0} width={300} height={230} rx={20} fill={SOFT} transform="translate(0 12)" />
    <rect x={-150} y={0} width={300} height={230} rx={20} fill={CARD} />
    <path d="M -190 12 L 0 -150 L 190 12 Z" fill={VIOLET} strokeLinejoin="round" />
    <rect x={-100} y={60} width={78} height={78} rx={12} fill={LIME} />
    <rect x={30} y={90} width={80} height={140} rx={14} fill={PINK} />
    <circle cx={96} cy={165} r={7} fill="#fff" />
  </g>
);
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const take = w("x2", "Take");
  const hs = appear(t, take);
  return (
    <Scene t={t} from={T.s3[0]} to={T.s3[1]}>
      <Big t={t} at={w("x1", "what")} y={170} text={"SO WHAT IS\nTHIS MATH?"} size={116} out={ws("x2", "Take") - 0.1} />
      <Big t={t} at={take} y={150} text={two("ONE EXAMPLE", "HOUSE PRICE")} size={116} />
      <Svg o={hs}><HouseIcon x={540} y={820} s={1.35} /></Svg>
      <Chip t={t} at={w("x2", "size")} x={230} y={1330} text="size" size={54} bg={LIME} />
      <Chip t={t} at={w("x2", "location")} x={850} y={1330} text="location" size={54} bg={CARD} />
      {t >= w("x2", "predicts") && (
        <Svg o={appear(t, w("x2", "predicts"))}>
          <g transform={`translate(830 700) rotate(${(1 - eb(prog(t, w("x2", "predicts"), w("x2", "predicts") + 0.4))) * 12})`}>
            <rect x={-110} y={-66} width={220} height={132} rx={30} fill={PINK} />
            <text x={0} y={28} textAnchor="middle" fontFamily={PB} fontWeight={700} fontSize={90} fill="#fff">$ ?</text>
          </g>
        </Svg>
      )}
    </Scene>
  );
};

/* =========================================================================================
   S4  linear algebra: vector, matrix, tensor
   ========================================================================================= */
const Cell: React.FC<{ x: number; y: number; wd?: number; ht?: number; v: string; fill?: string; col?: string; o?: number; fs?: number }> = ({ x, y, wd = 130, ht = 96, v, fill = CARD, col = INK, o = 1, fs = 48 }) => (
  <g opacity={o}>
    <rect x={x} y={y + 7} width={wd} height={ht} rx={20} fill={SOFT} />
    <rect x={x} y={y} width={wd} height={ht} rx={20} fill={fill} />
    <text x={x + wd / 2} y={y + ht / 2 + fs * 0.35} textAnchor="middle" fontFamily={PB} fontWeight={700} fontSize={fs} fill={col}>{v}</text>
  </g>
);
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const vec = w("m13", "vector"), mat = w("m14", "table"), ten = w("m15", "tensors");
  const vo = appear(t, w("m13", "One")) * (1 - prog(t, mat - 0.1, mat + 0.15));
  const mo = appear(t, mat) * (1 - prog(t, ten - 0.1, ten + 0.15));
  const to = appear(t, ten);
  const V = ["120", "3", "8"], Vl = ["size", "rooms", "location"];
  const M = [["120", "3", "8"], ["85", "2", "6"], ["200", "5", "9"], ["60", "1", "4"]];
  return (
    <Scene t={t} from={T.s4[0]} to={T.s4[1]}>
      <Big t={t} at={w("m11", "linear")} y={150} text={two("FIRST", "LINEAR ALGEBRA", VIOLET, 80, 100)} size={100} />
      <Label t={t} at={w("m12", "stored")} x={0} y={420} w={1080} size={44} text="how the data is stored" color={DIM} />
      <Svg o={appear(t, w("m13", "One"))}><HouseIcon x={190} y={870} s={0.62} o={vo} /></Svg>
      <Svg o={vo}>
        {V.map((v, i) => <g key={i}><Cell x={470} y={730 + i * 120} v={v} fill={i === 0 ? LIME : i === 1 ? CARD : PINK} col={i === 2 ? "#fff" : INK} /><text x={630} y={730 + i * 120 + 62} fontFamily={PM} fontWeight={500} fontSize={34} fill={DIM}>{Vl[i]}</text></g>)}
        <path d="M 450 718 H 432 V 1076 H 450" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 610 718 H 628 V 1076 H 610" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0} />
      </Svg>
      <Chip t={t} at={vec} x={540} y={1180} text="VECTOR" size={64} bg={VIOLET} color="#fff" out={mat - 0.1} />
      <Svg o={mo}>
        {M.map((r, ri) => r.map((v, ci) => <Cell key={ri + "-" + ci} x={220 + ci * 245} y={640 + ri * 124} wd={225} v={v} fill={ci === 0 ? LIME : ci === 1 ? CARD : PINK} col={ci === 2 ? "#fff" : INK} />))}
      </Svg>
      <Chip t={t} at={mat} x={540} y={1210} text="MATRIX" size={64} bg={VIOLET} color="#fff" out={ten - 0.1} />
      <Svg o={to}>
        {[2, 1, 0].map((k) => (
          <g key={k} transform={`translate(${k * 50} ${-k * 50})`}>
            {M.slice(0, 3).map((r, ri) => r.map((v, ci) => <Cell key={ri + "-" + ci} x={200 + ci * 215} y={780 + ri * 108} wd={195} ht={88} v={k === 0 ? v : ""} fill={k === 0 ? (ci === 0 ? LIME : ci === 1 ? CARD : PINK) : k === 1 ? "#E4DDFF" : "#D2C8FA"} col={ci === 2 ? "#fff" : INK} fs={42} />))}
          </g>
        ))}
      </Svg>
      <Chip t={t} at={ten} x={540} y={1270} text="TENSOR" size={64} bg={VIOLET} color="#fff" />
    </Scene>
  );
};

/* =========================================================================================
   S5  calculus and gradient descent: a ball rolls down a bowl, the error shrinks
   ========================================================================================= */
const bowlY = (x: number) => 700 + 450 * (1 - Math.pow((x - 540) / 420, 2));
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const adj = ws("m22", "adjust"), STEP = 0.55;
  const N = 6;
  const bx = (k: number) => 540 + 300 * Math.pow(0.6, k);
  let x = bx(0);
  for (let k = 0; k < N; k++) {
    const a = adj + k * STEP;
    x = k === 0 ? lerp(bx(0), bx(1), eio(prog(t, a, a + 0.4))) : t >= a ? lerp(bx(k), bx(k + 1), eio(prog(t, a, a + 0.4))) : x;
  }
  // piecewise position
  let pos = bx(0);
  for (let k = 0; k < N; k++) { const a = adj + k * STEP; if (t >= a + 0.4) pos = bx(k + 1); else if (t >= a) { pos = lerp(bx(k), bx(k + 1), eio(prog(t, a, a + 0.4))); break; } else break; }
  void x;
  const by = bowlY(pos) - 52;
  const err = (1150 - bowlY(pos)) / 450;
  const stepNo = clamp(Math.floor((t - adj) / STEP) + 1, 0, N);
  const dirAt = w("m22", "adjust");
  const pts: string[] = [];
  for (let px = 120; px <= 960; px += 12) pts.push(`${px === 120 ? "M" : "L"} ${px} ${bowlY(px)}`);
  const bowl = appear(t, w("m21", "calculus"));
  return (
    <Scene t={t} from={T.s5[0]} to={T.s5[1]}>
      <Big t={t} at={w("m21", "calculus")} y={150} text={two("SECOND", "CALCULUS", VIOLET, 80, 112)} size={100} />
      <Svg o={bowl}>
        <path d={pts.join(" ")} fill="none" stroke={SOFT} strokeWidth={26} strokeLinecap="round" />
        <path d={pts.join(" ")} fill="none" stroke={VIOLET} strokeWidth={10} strokeLinecap="round" />
      </Svg>
      {t >= w("m22", "helps") && (
        <Svg o={appear(t, w("m22", "helps"))}>
          <circle cx={pos} cy={by + 8} r={46} fill={SOFT} />
          <circle cx={pos} cy={by} r={46} fill={PINK} />
          <circle cx={pos - 14} cy={by - 14} r={12} fill="#fff" opacity={0.6} />
          {t >= dirAt && stepNo < N && (
            <g opacity={clamp(1 - (stepNo - 0) * 0.0)} stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={`M ${pos + (pos > 540 ? -70 : 70)} ${by - 90} h ${(pos > 540 ? -1 : 1) * 70} m ${(pos > 540 ? 1 : -1) * 22} -22 l ${(pos > 540 ? -1 : 1) * 22} 22 l ${(pos > 540 ? 1 : -1) * -22} 22`} opacity={0} />
            </g>
          )}
          {/* error bar */}
          <rect x={60} y={700} width={64} height={450} rx={20} fill={SOFT} />
          <rect x={60} y={1150 - 450 * clamp(err)} width={64} height={450 * clamp(err)} rx={20} fill={PINK} />
        </Svg>
      )}
      <Label t={t} at={w("m22", "reduce")} x={20} y={1170} w={190} size={30} text="error" color={PINK} />
      <Label t={t} at={w("m22", "adjust")} x={0} y={1290} w={1080} size={46} text="adjust the model's numbers" color={INK} out={ws("m23", "Repeat") - 0.1} />
      <Label t={t} at={w("m23", "Repeat")} x={0} y={1290} w={1080} size={46} text="repeat many times" color={INK} />
      {t >= w("m23", "Repeat") && <Chip t={t} at={w("m23", "Repeat")} x={540} y={1380} text={`step ${stepNo}`} size={40} bg={CARD} />}
      <Chip t={t} at={w("m24", "gradient")} x={540} y={1500} text="GRADIENT DESCENT" size={56} bg={VIOLET} color="#fff" />
    </Scene>
  );
};

/* =========================================================================================
   S6  probability and statistics: a prediction with a range of doubt
   ========================================================================================= */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const unc = w("m32", "uncertainty"), perf = w("m32", "performs"), pr = w("m33", "predict"), wr = w("m33", "wrong");
  const mu = 500, sg = 110, base = 1200;
  const pts: string[] = [];
  for (let px = 100; px <= 980; px += 10) pts.push(`${px === 100 ? "M" : "L"} ${px} ${base - 420 * Math.exp(-Math.pow(px - mu, 2) / (2 * sg * sg))}`);
  const area = pts.join(" ") + ` L 980 ${base} L 100 ${base} Z`;
  const cv = appear(t, w("m31", "probability"));
  return (
    <Scene t={t} from={T.s6[0]} to={T.s6[1]}>
      <Big t={t} at={w("m31", "probability")} y={150} text={two("THIRD", "PROBABILITY\n& STATISTICS", VIOLET, 80, 92)} size={92} />
      <Svg o={cv}>
        <path d={area} fill={SOFT} opacity={0.9} />
        <path d={pts.join(" ")} fill="none" stroke={VIOLET} strokeWidth={10} strokeLinecap="round" />
        <rect x={80} y={base} width={920} height={10} rx={5} fill={INK} />
      </Svg>
      {t >= unc && <Svg o={appear(t, unc)}><rect x={mu - sg} y={base - 330} width={sg * 2} height={330} rx={24} fill={PINK} opacity={0.35} /></Svg>}
      <Label t={t} at={unc} x={mu - 200} y={base + 30} w={400} size={36} text="doubt (uncertainty)" color={PINK} />
      {t >= pr && <Svg o={appear(t, pr)}><rect x={mu - 5} y={base - 470} width={10} height={470} rx={5} fill={INK} /><circle cx={mu} cy={base - 470} r={26} fill={VIOLET} /></Svg>}
      <Label t={t} at={pr} x={mu - 200} y={base - 560} w={400} size={36} text="prediction" color={VIOLET} />
      {t >= wr && <Svg o={appear(t, wr)}><circle cx={740} cy={base - 20} r={30} fill={LIME} /><path d={`M ${mu + 20} ${base - 60} H ${715}`} stroke={INK} strokeWidth={7} strokeLinecap="round" strokeDasharray="2 14" fill="none" /></Svg>}
      <Label t={t} at={wr} x={600} y={base - 130} w={280} size={36} text="actual price" color={INK} />
      <Chip t={t} at={perf} x={540} y={1450} text="how well it performs" size={44} bg={CARD} />
    </Scene>
  );
};

/* =========================================================================================
   S7  Stanford course and prerequisites, not a gate for everyone
   ========================================================================================= */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const pa = w("s1", "probability"), ca = w("s1", "multivariable"), la = w("s1", "linear"), dp = w("s2", "deep"), gt = w("s3", "gate");
  const cardO = appear(t, w("s1", "Stanford"));
  const open = eb(prog(t, gt, gt + 0.7));
  return (
    <Scene t={t} from={T.s7[0]} to={T.s7[1]}>
      <Big t={t} at={w("s1", "Stanford")} y={150} text={"A STANFORD\nML COURSE"} size={108} out={dp - 0.1} />
      <Big t={t} at={dp} y={150} text={"FOR GOING\nDEEP"} size={118} color={VIOLET} out={gt - 0.1} />
      <Big t={t} at={gt} y={150} text={"NOT A GATE\nFOR EVERYONE"} size={104} color={PINK} />
      <Svg o={cardO}>
        <rect x={150} y={540 + 12} width={780} height={300} rx={40} fill={SOFT} />
        <rect x={150} y={540} width={780} height={300} rx={40} fill={CARD} />
        <text x={540} y={690} textAnchor="middle" fontFamily={PB} fontWeight={700} fontSize={130} fill={VIOLET}>CS229</text>
        <text x={540} y={770} textAnchor="middle" fontFamily={PM} fontWeight={500} fontSize={48} fill={DIM}>Machine Learning</text>
      </Svg>
      <Label t={t} at={w("s1", "prerequisites")} x={0} y={900} w={1080} size={38} text="prerequisites" color={DIM} />
      <Chip t={t} at={pa} x={330} y={980} text="probability" size={46} bg={LIME} />
      <Chip t={t} at={ca} x={330} y={1080} text="multivariable calculus" size={40} bg={CARD} />
      <Chip t={t} at={la} x={330} y={1180} text="linear algebra" size={46} bg={PINK} color="#fff" />
      {t >= gt && (
        <Svg o={appear(t, gt)}>
          <g transform="translate(790 1080)">
            <rect x={-130} y={-120} width={26} height={300} rx={10} fill={INK} />
            <rect x={104} y={-120} width={26} height={300} rx={10} fill={INK} />
            <g transform={`translate(-104 0) scale(${1 - 0.85 * open} 1)`}><rect x={0} y={-90} width={104} height={200} rx={12} fill={VIOLET} /></g>
            <g transform={`translate(104 0) scale(${-(1 - 0.85 * open)} 1)`}><rect x={0} y={-90} width={104} height={200} rx={12} fill={VIOLET} /></g>
          </g>
        </Svg>
      )}
    </Scene>
  );
};

/* =========================================================================================
   S8  do not wait: start small, the math makes sense when something strange happens
   ========================================================================================= */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const a2 = w("g2", "Start"), a3 = w("g3", "When"), strange = w("g3", "strange"), mk = w("g3", "makes");
  return (
    <Scene t={t} from={T.s8[0]} to={T.s8[1]}>
      <Big t={t} at={w("g1", "So")} y={170} text={"DON'T WAIT TO\nFEEL READY"} size={108} out={a2 - 0.1} />
      <Big t={t} at={a2} y={150} text={"START SMALL\nLEARN AS YOU GO"} size={100} color={VIOLET} out={a3 - 0.1} />
      <Big t={t} at={strange} y={170} text={"SOMETHING\nSTRANGE?"} size={118} color={PINK} out={mk - 0.1} />
      <Big t={t} at={mk} y={150} text={"THE MATH\nMAKES SENSE"} size={118} color={VIOLET} />
      <Pic t={t} at={a2} img="builder" x={90} y={620} w={900} h={600} rot={1} out={strange - 0.05} />
      <Pic t={t} at={mk} img="lightbulb" x={90} y={620} w={900} h={600} rot={-1} />
    </Scene>
  );
};

/* =========================================================================================
   S9  takeaway: the three levels again, start before you master the math, follow for more
   ========================================================================================= */
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const e1 = w("e1", "use"), e2 = w("e2", "train"), e3 = w("e3", "develop"), e4 = w("e4", "start"), e5 = w("e5", "better"), e6 = w("e6", "Follow");
  const stepsO = 1 - prog(t, e4 - 0.1, e4 + 0.2);
  const lift: [number, number, number] = [30 * pulse(t, e1, 1.4), 30 * pulse(t, e2, 1.4), 30 * pulse(t, e3, 1.4)];
  return (
    <Scene t={t} from={T.s9[0]} to={T.s9[1]}>
      <Steps t={t} grow={[T.s9[0] - 1, T.s9[0] - 1, T.s9[0] - 1]} lift={lift} o={stepsO} />
      <Big t={t} at={e1} y={150} text={two("USE AI", "VERY LITTLE MATH", VIOLET, 96, 80)} size={96} out={e2 - 0.1} />
      <Big t={t} at={e2} y={150} text={two("TRAIN & IMPROVE", "MORE MATH", VIOLET, 84, 100)} size={96} out={e3 - 0.1} />
      <Big t={t} at={e3} y={150} text={two("NEW METHODS", "DEEPER MATH", VIOLET, 84, 100)} size={96} out={e4 - 0.1} />
      <Big t={t} at={e4} y={170} text={"START BEFORE\nYOU MASTER IT"} size={118} color={INK} out={e6 - 0.1} />
      <Label t={t} at={e5} x={0} y={640} w={1080} size={44} text="the more you understand" color={DIM} out={e6 - 0.1} />
      <Chip t={t} at={w("e5", "build")} x={540} y={760} text="build" size={84} bg={LIME} out={e6 - 0.1} />
      <Chip t={t} at={w("e5", "fix")} x={540} y={930} text="fix" size={84} bg={PINK} color="#fff" out={e6 - 0.1} />
      <Chip t={t} at={w("e5", "improve")} x={540} y={1100} text="improve" size={84} bg={VIOLET} color="#fff" out={e6 - 0.1} />
      <Big t={t} at={e6} y={640} text={"FOLLOW\nFOR MORE"} size={150} color={VIOLET} />
      <Label t={t} at={e6 + 0.3} x={0} y={1010} w={1080} size={52} text="Saud Ahmad" color={INK} />
    </Scene>
  );
};
void FPS; void eo;
