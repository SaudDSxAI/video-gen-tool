import React from "react";
import { AbsoluteFill, Audio, Easing, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import plan from "../../public/dt_ragvdb/plan.json";

/* RAG, embeddings and vector databases. Style D (kinetic type) in cream, black and Upwork lime #C6F432.
   All timing comes from plan.json (real word times of the voice). Nothing below y=1480, nothing right of x=970 except panels up to 1010. */
const FPS = 30, W = 1080, H = 1920;
const WD = (plan as any).W as { w: string; a: number; b: number }[];
const CAPS = (plan as any).capItems as { a: number; b: number; text: string }[];
export const RAG_TOTAL = Math.ceil((plan as any).TOTAL * FPS);
const BG = "#FAF7F0", INK = "#111111", LIME = "#C6F432", GREY = "#D9D4C7", WHITE = "#FFFFFF";
const FONT = "DtRag";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const vis = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
const wt = (word: string, occ = 0) => {
  const xs = WD.filter((x) => x.w.replace(/[^a-z0-9'-]/g, "") === word);
  return xs.length > occ ? xs[occ].a : 0;
};
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

let fontsStarted = false;
const loadFonts = () => {
  if (fontsStarted) return; fontsStarted = true;
  const h = delayRender("rag fonts");
  const f = (file: string, weight: string) => new FontFace(FONT, `url(${staticFile(`dt_ragvdb/fonts/${file}`)}) format("woff2")`, { weight });
  Promise.all([f("montserrat-latin-700-normal.woff2", "700"), f("montserrat-latin-800-normal.woff2", "800"), f("montserrat-latin-900-normal.woff2", "900")].map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
};
const FF: React.CSSProperties = { fontFamily: `${FONT}, Montserrat, sans-serif` };

/* ---------- primitives ---------- */
type TxProps = { x: number; y: number; size: number; text: string; weight?: number; fill?: string; anchor?: "start" | "middle" | "end"; ls?: number; op?: number; outline?: boolean; rot?: number };
const Tx: React.FC<TxProps> = ({ x, y, size, text, weight = 800, fill = INK, anchor = "middle", ls = 0, op = 1, outline = false, rot = 0 }) => (
  <text x={x} y={y} fontSize={size} fontWeight={weight} textAnchor={anchor} letterSpacing={ls} opacity={op} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
    fill={outline ? "none" : fill} stroke={outline ? INK : "none"} strokeWidth={outline ? 4 : 0} style={FF}>{text}</text>
);
const Chip: React.FC<{ x: number; y: number; w: number; h: number; text: string; fill?: string; size?: number; s?: number; op?: number; rx?: number; col?: string; sw?: number }> = ({ x, y, w, h, text, fill = WHITE, size = 28, s = 1, op = 1, rx, col = INK, sw = 4 }) => (
  <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${s}) translate(${-w / 2},${-h / 2})`} opacity={op}>
    <rect width={w} height={h} rx={rx ?? h / 2} fill={fill} stroke={INK} strokeWidth={sw} />
    <text x={w / 2} y={h / 2 + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={800} fill={col} style={FF}>{text}</text>
  </g>
);
const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; p?: number; op?: number }> = ({ x1, y1, x2, y2, p = 1, op = 1 }) => {
  const ex = lerp(x1, x2, p), ey = lerp(y1, y2, p), a = Math.atan2(y2 - y1, x2 - x1);
  return (
    <g opacity={op} stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M${x1} ${y1} L${ex} ${ey}`} />
      {p > 0.85 && <path d={`M${x2 - 28 * Math.cos(a - 0.5)} ${y2 - 28 * Math.sin(a - 0.5)} L${x2} ${y2} L${x2 - 28 * Math.cos(a + 0.5)} ${y2 - 28 * Math.sin(a + 0.5)}`} />}
    </g>
  );
};
const Lines: React.FC<{ x: number; y: number; w: number; n?: number; gap?: number; op?: number }> = ({ x, y, w, n = 5, gap = 22, op = 0.8 }) => (
  <g>{Array.from({ length: n }).map((_, i) => <rect key={i} x={x} y={y + i * gap} width={w * [0.9, 0.65, 0.85, 0.55, 0.75, 0.6, 0.8][i % 7]} height={9} rx={4.5} fill={INK} opacity={op} />)}</g>
);
const Doc: React.FC<{ x: number; y: number; w: number; h: number; tag?: string; lime?: boolean; rot?: number; s?: number; op?: number }> = ({ x, y, w, h, tag, lime, rot = 0, s = 1, op = 1 }) => (
  <g transform={`translate(${x + w / 2},${y + h / 2}) rotate(${rot}) scale(${s}) translate(${-w / 2},${-h / 2})`} opacity={op}>
    <rect width={w} height={h} fill={lime ? LIME : WHITE} stroke={INK} strokeWidth={5} />
    <Lines x={w * 0.14} y={h * 0.3} w={w * 0.72} n={Math.max(3, Math.floor((h * 0.6) / 22))} />
    {tag && <g><rect x={-5} y={-30} width={tag.length * 15 + 26} height={32} fill={LIME} stroke={INK} strokeWidth={4} /><text x={8} y={-6} fontSize={21} fontWeight={800} fill={INK} style={FF}>{tag}</text></g>}
  </g>
);
const Header: React.FC<{ tag: string; n: number; op: number }> = ({ tag, n, op }) => (
  <g opacity={op}>
    <Tx x={70} y={172} size={30} text={tag} anchor="start" ls={8} />
    <Tx x={1010} y={172} size={30} text={`${n}/6`} anchor="end" ls={4} />
    <rect x={70} y={200} width={940} height={4} fill={INK} />
  </g>
);

/* ---------- neural network (the embedding model) ---------- */
const LAYERS = [5, 7, 7, 6, 4];
const NeuralNet: React.FC<{ x: number; y: number; w: number; h: number; pulse: number; label: string; s?: number }> = ({ x, y, w, h, pulse, label, s = 1 }) => {
  const pad = 70, lx = (i: number) => pad + (i * (w - 2 * pad)) / (LAYERS.length - 1);
  const ny = (i: number, j: number) => { const n = LAYERS[i]; return 70 + ((j + 0.5) * (h - 120)) / n; };
  const edges: React.ReactNode[] = [];
  for (let i = 0; i < LAYERS.length - 1; i++) for (let j = 0; j < LAYERS[i]; j++) for (let k = 0; k < LAYERS[i + 1]; k++) {
    const lit = pulse > 0 && Math.abs(pulse * (LAYERS.length - 1) - (i + 0.5)) < 0.55;
    edges.push(<line key={`${i}-${j}-${k}`} x1={lx(i)} y1={ny(i, j)} x2={lx(i + 1)} y2={ny(i + 1, k)} stroke={INK} strokeWidth={lit ? 2.2 : 1.2} opacity={lit ? 0.7 : 0.22} />);
  }
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < LAYERS.length; i++) for (let j = 0; j < LAYERS[i]; j++) {
    const lit = pulse > 0 && pulse * (LAYERS.length - 1) >= i - 0.2 && pulse * (LAYERS.length - 1) < i + 1.4;
    const done = pulse >= 1 && i === LAYERS.length - 1;
    nodes.push(<circle key={`${i}-${j}`} cx={lx(i)} cy={ny(i, j)} r={i === 0 || i === LAYERS.length - 1 ? 17 : 14} fill={lit || done ? LIME : WHITE} stroke={INK} strokeWidth={4} />);
  }
  return (
    <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${s}) translate(${-w / 2},${-h / 2})`}>
      <rect width={w} height={h} rx={26} fill={WHITE} stroke={INK} strokeWidth={5} />
      {edges}{nodes}
      <g><rect x={26} y={-34} width={label.length * 21 + 36} height={50} rx={25} fill={LIME} stroke={INK} strokeWidth={5} /><text x={26 + (label.length * 21 + 36) / 2} y={0} textAnchor="middle" fontSize={28} fontWeight={800} fill={INK} style={FF} letterSpacing={2}>{label}</text></g>
      <text x={lx(0)} y={h - 22} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK} style={FF} letterSpacing={3}>TEXT</text>
      <text x={lx(LAYERS.length - 1)} y={h - 22} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK} style={FF} letterSpacing={3}>NUMBERS</text>
    </g>
  );
};

const VecRow: React.FC<{ x: number; y: number; label?: string; vals: string[]; s?: number; star?: boolean; w?: number }> = ({ x, y, label, vals, s = 1, star, w = 940 }) => {
  const lw = label ? 210 : 0, bw = (w - lw - (label ? 30 : 0)) / vals.length;
  return (
    <g transform={`translate(${x},${y + 32}) scale(${s}) translate(0,-32)`} opacity={clamp(s * 2)}>
      {label && <Chip x={0} y={0} w={lw} h={64} text={label} size={26} />}
      {label && <Arrow x1={lw + 4} y1={32} x2={lw + 30} y2={32} />}
      {vals.map((v, i) => <Chip key={i} x={lw + (label ? 34 : 0) + i * bw} y={0} w={bw - 10} h={64} text={v} fill={LIME} size={26} rx={12} />)}
      {star && <polygon points={Array.from({ length: 10 }).map((_, i) => `${w + 30 + (30 * (i % 2 === 0 ? 1 : 0.43)) * Math.cos((i * Math.PI) / 5 - Math.PI / 2)},${32 + (30 * (i % 2 === 0 ? 1 : 0.43)) * Math.sin((i * Math.PI) / 5 - Math.PI / 2)}`).join(" ")} fill={INK} />}
    </g>
  );
};

/* ---------- 3D-ish database cylinder ---------- */
const Cylinder: React.FC<{ cx: number; y: number; w: number; h: number; s?: number; fill?: string }> = ({ cx, y, w, h, s = 1, fill = WHITE }) => {
  const rx = w / 2, ry = h * 0.17, seg = (h - 2 * ry) / 3;
  return (
    <g transform={`translate(${cx},${y + h / 2}) scale(${s}) translate(${-cx},${-(y + h / 2)})`}>
      <path d={`M${cx - rx} ${y + ry} L${cx - rx} ${y + h - ry} A${rx} ${ry} 0 0 0 ${cx + rx} ${y + h - ry} L${cx + rx} ${y + ry}`} fill={fill} stroke={INK} strokeWidth={5} />
      {[1, 2].map((i) => <path key={i} d={`M${cx - rx} ${y + ry + seg * i} A${rx} ${ry} 0 0 0 ${cx + rx} ${y + ry + seg * i}`} fill="none" stroke={INK} strokeWidth={5} />)}
      <ellipse cx={cx} cy={y + ry} rx={rx} ry={ry} fill={LIME} stroke={INK} strokeWidth={5} />
      {[0, 1, 2].map((i) => <circle key={i} cx={cx + rx * 0.62} cy={y + ry + seg * (i + 0.78)} r={7} fill={INK} />)}
    </g>
  );
};

/* ---------- map of vectors (scatter) ---------- */
type Pt = { x: number; y: number; k: number };
const CL = [{ x: 290, y: 690, n: "LEAVE" }, { x: 600, y: 470, n: "SALARY" }, { x: 800, y: 740, n: "SECURITY" }];
const PTS: Pt[] = (() => {
  const o: Pt[] = [];
  CL.forEach((c, k) => { for (let j = 0; j < 8; j++) { const a = rnd(k * 31 + j * 7) * 6.28, r = 20 + rnd(k * 17 + j * 3) * 85; o.push({ x: c.x + Math.cos(a) * r * 1.25, y: c.y + Math.sin(a) * r * 0.85, k }); } });
  return o;
})();
const STAR = { x: 400, y: 500 };
const NEAR = PTS.map((p, i) => ({ i, d: p.k === 0 ? (p.x - STAR.x) ** 2 + (p.y - STAR.y) ** 2 : 1e9 })).sort((a, b) => a.d - b.d).slice(0, 3).map((q) => q.i);
const SCORES = ["0.92", "0.89", "0.85"];
const RMAX = Math.sqrt(Math.max(...NEAR.map((i) => (PTS[i].x - STAR.x) ** 2 + (PTS[i].y - STAR.y) ** 2))) + 32;

/* ---------- scene helper: each scene fades in/out ---------- */
export const RagMain: React.FC<{ silent?: boolean; freeze?: number }> = ({ silent, freeze }) => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = freeze !== undefined ? freeze : frame / FPS;
  const nodes: React.ReactNode[] = [];
  const TOTAL = (plan as any).TOTAL as number;
  const sc = (a: number, b: number) => vis(t, a, b, 0.2, 0.22);

  /* ===== S1 : the knowledge (0 - 8.85) ===== */
  {
    const a = 0, b = 8.85, o = sc(a, b);
    if (t < b && o > 0) {
      const bub = eb(prog(t, 1.1, 1.5)), bld = eb(prog(t, 2.4, 2.8)), box = eb(prog(t, 3.5, 3.9)), hl = prog(t, 4.45, 4.85);
      nodes.push(<g key="s1" opacity={o}>
        <Header tag="THE KNOWLEDGE" n={1} op={1} />
        <g transform={`translate(0,${(1 - eo(prog(t, 0.3, 0.7))) * 60})`} opacity={eo(prog(t, 0.3, 0.6))}>
          <Tx x={70} y={410} size={132} text="AI" anchor="start" weight={900} ls={-4} />
          <rect x={250} y={300} width={730} height={140} fill={LIME} transform="rotate(-2 615 370)" opacity={prog(t, 0.9, 1.2)} />
          <Tx x={270} y={410} size={132} text="CHATBOT" anchor="start" weight={900} ls={-4} />
        </g>
        <Tx x={70} y={560} size={104} text="FOR A COMPANY" anchor="start" weight={900} outline op={eo(prog(t, 2.2, 2.6))} ls={-3} />
        {/* chatbot bubble */}
        <g transform={`translate(70,650) scale(${bub})`} style={{ transformOrigin: "0 0" }}>
          <path d="M0 0 H250 V150 H90 L40 200 V150 H0 Z" fill={LIME} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <Tx x={125} y={100} size={80} text="AI" weight={900} />
        </g>
        <Arrow x1={350} y1={725} x2={450} y2={725} p={prog(t, 2.0, 2.4)} op={prog(t, 2.0, 2.2)} />
        {/* company building */}
        <g transform={`translate(480,640) scale(${bld})`} style={{ transformOrigin: "0 0" }}>
          <rect x={0} y={20} width={210} height={190} fill={WHITE} stroke={INK} strokeWidth={6} />
          <rect x={65} y={-20} width={80} height={44} fill={INK} />
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={22 + c * 60} y={44 + r * 46} width={34} height={28} fill={r === 2 && c === 1 ? INK : LIME} stroke={INK} strokeWidth={3} />))}
          <Tx x={105} y={262} size={26} text="COMPANY" ls={4} />
        </g>
        {/* knowledge box */}
        <g opacity={box} transform={`translate(0,${(1 - box) * 30})`}>
          <rect x={150} y={1010} width={780} height={260} rx={14} fill={WHITE} stroke={INK} strokeWidth={6} />
          <rect x={150} y={966} width={330} height={52} rx={10} fill={LIME} stroke={INK} strokeWidth={6} />
          <Tx x={315} y={1004} size={28} text="KNOWLEDGE BASE" ls={2} />
        </g>
        <rect x={160} y={1160} width={760} height={0} />
        {/* falling documents */}
        {Array.from({ length: 9 }).map((_, i) => {
          const t0 = 6.05 + i * 0.22, p = eio(prog(t, t0, t0 + 0.75));
          if (t < t0) return null;
          const tx = 215 + i * 78, ty = 1055 + (i % 3) * 22, sx = 150 + ((i * 197) % 780), sy = 270;
          const tags = ["PDF", "DOC", "FAQ", "POLICY", "REPORT", "PDF", "DOC", "FAQ", "HR"];
          return <Doc key={i} x={lerp(sx, tx, p)} y={lerp(sy, ty, p)} w={96} h={124} tag={tags[i]} lime={i % 3 === 0} rot={lerp(-12 + i * 3, (i % 2 ? 4 : -4), p)} s={lerp(1.15, 0.9, p)} />;
        })}
        {t > 7.5 && <Chip x={280} y={1195} w={520} h={64} text="HUNDREDS OF DOCUMENTS" fill={LIME} size={28} s={eb(prog(t, 7.5, 7.85))} />}
      </g>);
    }
  }

  /* ===== S2a : chunking (8.85 - 13.5) ===== */
  {
    const a = 8.85, b = 13.5, o = sc(a, b);
    if (t >= a && t < b) {
      const dp = eb(prog(t, 9.4, 9.8)), cut = prog(t, 10.25, 11.4), sep = eio(prog(t, 11.5, 12.2)), lab = eb(prog(t, 12.3, 12.7));
      const hs = [0, 1, 2, 3].map((i) => 380 + i * 145 + sep * i * 32);
      nodes.push(<g key="s2a" opacity={o}>
        <Header tag="CHUNKS AND VECTORS" n={2} op={1} />
        <Tx x={540} y={300} size={44} text="ONE DOCUMENT" ls={8} op={0.8 * dp} />
        {[0, 1, 2, 3].map((i) => {
          const y = hs[i], x = 340 + (i % 2 ? 1 : -1) * sep * 14;
          return <g key={i} transform={`rotate(${sep * (i % 2 ? 2.5 : -2.5)} 540 ${y + 72})`} opacity={dp}>
            <rect x={x} y={y} width={400} height={140} fill={i === 1 || i === 3 ? LIME : WHITE} stroke={INK} strokeWidth={5} />
            <Lines x={x + 40} y={y + 30} w={320} n={4} gap={26} />
            {sep > 0.3 && <Tx x={x + 330} y={y + 124} size={26} text={`#${i + 1}`} op={sep} />}
          </g>;
        })}
        {/* scissor cut lines */}
        {[0, 1, 2].map((i) => <line key={i} x1={300} y1={380 + (i + 1) * 145 - 2} x2={300 + 480 * clamp(cut * 3 - i)} y2={380 + (i + 1) * 145 - 2} stroke={INK} strokeWidth={6} strokeDasharray="16 12" opacity={1 - sep} />)}
        {cut > 0 && sep < 0.5 && <text x={300 + 480 * clamp(cut * 3 - Math.floor(cut * 3))} y={380 + (Math.min(2, Math.floor(cut * 3)) + 1) * 145 + 18} fontSize={58} style={FF}>✂</text>}
        <g transform={`translate(0,${(1 - lab) * 24})`} opacity={lab}>
          <rect x={250} y={1150} width={580} height={130} fill={LIME} transform="rotate(-2 540 1215)" />
          <Tx x={540} y={1248} size={104} text="CHUNKS" weight={900} ls={-2} />
        </g>
      </g>);
    }
  }

  /* ===== S2b : embedding model (13.5 - 20.3) ===== */
  {
    const a = 13.5, b = 20.3, o = sc(a, b);
    const V = [["0.21", "-0.74", "0.58", "0.09"], ["0.90", "0.12", "-0.33", "0.47"], ["-0.45", "0.67", "0.08", "-0.21"], ["0.33", "-0.18", "0.72", "0.55"]];
    if (t >= a && t < b) {
      const P0 = 15.76, pulse = (i: number) => prog(t, P0 + i * 0.7, P0 + i * 0.7 + 0.95);
      const cp = prog(t, 13.6, 14.0);
      const netOp = eb(prog(t, 14.7, 15.2));
      nodes.push(<g key="s2b" opacity={o}>
        <Header tag="CHUNKS AND VECTORS" n={2} op={1} />
        {[0, 1, 2, 3].map((i) => {
          const sentIn = prog(t, P0 + i * 0.7 - 0.55, P0 + i * 0.7);
          const x = 70 + i * 238;
          const y = lerp(270, 520, eio(sentIn));
          const op = eo(cp) * (sentIn >= 1 ? 0 : 1);
          return <g key={i} opacity={op}>
            <rect x={x} y={y} width={214} height={sentIn > 0 ? 70 : 118} fill={i % 2 ? LIME : WHITE} stroke={INK} strokeWidth={5} />
            {sentIn === 0 && <Lines x={x + 24} y={y + 30} w={166} n={3} gap={24} />}
            <Tx x={x + 107} y={y - 12} size={22} text={`CHUNK ${i + 1}`} ls={3} />
          </g>;
        })}
        <g opacity={netOp} transform={`translate(0,${(1 - netOp) * 30})`}>
          <NeuralNet x={70} y={560} w={940} h={400} pulse={Math.max(0, ...[0, 1, 2, 3].map((i) => { const p = pulse(i); return p > 0 && p < 1 ? p : 0; }))} label="EMBEDDING MODEL" />
        </g>
        {V.map((v, i) => { const s = eb(prog(t, P0 + i * 0.7 + 0.85, P0 + i * 0.7 + 1.2)); return s > 0 ? <VecRow key={i} x={70} y={1020 + i * 82} label={`CHUNK ${i + 1}`} vals={v} s={s} /> : null; })}
        {t > 19.2 && <Chip x={700} y={970} w={310} h={48} text="VECTORS" fill={INK} col={LIME} size={26} s={eb(prog(t, 19.2, 19.55))} />}
      </g>);
    }
  }

  /* ===== S2c : meaning (20.3 - 28.1) ===== */
  {
    const a = 20.3, b = 28.1, o = sc(a, b);
    if (t >= a && t < b) {
      const cards = [{ txt: "annual leave", v: [0.82, 0.11, -0.4, 0.55], t0: 20.9, cx: 215 }, { txt: "vacation days", v: [0.8, 0.14, -0.37, 0.52], t0: 21.9, cx: 540 }, { txt: "server crash", v: [-0.6, 0.75, 0.2, -0.45], t0: 24.3, cx: 865 }];
      const eq = eb(prog(t, 23.9, 24.3)), diff = eb(prog(t, 25.0, 25.4)), notW = eo(prog(t, 26.1, 26.5));
      nodes.push(<g key="s2c" opacity={o}>
        <Header tag="MEANING" n={2} op={1} />
        <rect x={70} y={300} width={500} height={130} fill={LIME} transform="rotate(-2 320 365)" opacity={prog(t, 21.8, 22.1)} />
        <Tx x={90} y={402} size={104} text="MEANING" anchor="start" weight={900} ls={-3} op={eo(prog(t, 20.6, 21.0))} />
        {cards.map((c, i) => {
          const p = eb(prog(t, c.t0, c.t0 + 0.4)), x0 = c.cx - 140;
          return <g key={i} opacity={clamp(p * 2)} transform={`translate(0,${(1 - clamp(p)) * 30})`}>
            <Chip x={x0} y={520} w={280} h={70} text={c.txt} size={28} fill={i === 2 ? WHITE : LIME} />
            <rect x={x0} y={620} width={280} height={300} rx={18} fill={WHITE} stroke={INK} strokeWidth={5} />
            <line x1={x0 + 20} x2={x0 + 260} y1={770} y2={770} stroke={INK} strokeWidth={2} opacity={0.4} />
            {c.v.map((v, j) => { const bh = Math.abs(v) * 130 * prog(t, c.t0 + 0.2, c.t0 + 0.7), bx = x0 + 30 + j * 62; return <rect key={j} x={bx} y={v >= 0 ? 770 - bh : 770} width={42} height={bh} fill={i === 2 ? INK : LIME} stroke={INK} strokeWidth={3} />; })}
            <Tx x={c.cx} y={955} size={24} text={c.v.map((v) => v.toFixed(2)).join("  ")} weight={700} />
          </g>;
        })}
        <Chip x={420} y={1000} w={240} h={70} text="= SIMILAR" fill={INK} col={LIME} size={30} s={eq} />
        <Arrow x1={215} y1={985} x2={415} y2={1030} p={eq} op={eq} />
        <Arrow x1={540} y1={985} x2={540} y2={998} p={eq} op={0} />
        <Chip x={730} y={1000} w={270} h={70} text="DIFFERENT" fill={WHITE} size={30} s={diff} />
        <Tx x={540} y={1190} size={96} text="NOT JUST WORDS" weight={900} outline op={notW} ls={-3} />
      </g>);
    }
  }

  /* ===== S3 : vector database (28.1 - 38.75) ===== */
  {
    const a = 28.1, b = 38.75, o = sc(a, b);
    if (t >= a && t < b) {
      const cyl = eb(prog(t, 28.5, 29.0)), tab = eio(prog(t, 32.3, 32.9));
      const ROWS = [["001", "0.21 -0.74 0.58", "Annual leave", "HR_policy p.4"], ["002", "0.90 0.12 -0.33", "Expense claims", "Finance p.2"], ["003", "-0.45 0.67 0.08", "Password rules", "IT_guide p.1"], ["004", "0.33 -0.18 0.72", "Vacation days", "HR_policy p.5"], ["005", "0.12 0.58 -0.21", "Salary dates", "Payroll p.1"]];
      const ready = eb(prog(t, 37.5, 37.9));
      const scan = prog(t, 34.3, 36.2);
      nodes.push(<g key="s3" opacity={o}>
        <Header tag="VECTOR DATABASE" n={3} op={1} />
        {/* chips flying in */}
        {[0, 1, 2, 3].map((i) => { const t0 = 29.1 + i * 0.5, p = eio(prog(t, t0, t0 + 0.7)); return p > 0 && p < 1 ? <g key={i} opacity={1 - p * 0.3}><Chip x={lerp(120 + i * 220, 440, p)} y={lerp(560, 330, p)} w={200} h={46} text={["0.21 -0.74", "TEXT", "0.90 0.12", "TEXT"][i]} fill={i % 2 ? WHITE : LIME} size={22} s={1 - p * 0.5} /></g> : null; })}
        <Cylinder cx={540} y={250} w={250} h={230} s={cyl} />
        <Tx x={540} y={535} size={36} text="VECTOR DATABASE" ls={4} op={eo(prog(t, 31.7, 32.1))} weight={900} />
        {/* search bar */}
        {t > 33.3 && <g opacity={eo(prog(t, 33.3, 33.7))}>
          <rect x={160} y={565} width={760} height={62} rx={31} fill={WHITE} stroke={INK} strokeWidth={5} />
          <circle cx={205} cy={594} r={13} fill="none" stroke={INK} strokeWidth={5} /><line x1={214} y1={603} x2={226} y2={615} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <Tx x={250} y={605} size={26} text="search by meaning..." anchor="start" weight={700} op={0.7} />
        </g>}
        {/* table */}
        <g opacity={tab} transform={`translate(0,${(1 - tab) * 40})`}>
          <rect x={70} y={660} width={940} height={74} fill={INK} />
          {[["ID", 100], ["VECTOR", 205], ["TEXT CHUNK", 540], ["SOURCE", 790]].map(([n, x]) => <Tx key={n as string} x={x as number} y={708} size={24} text={n as string} anchor="start" fill={LIME} ls={3} />)}
          {ROWS.map((r, i) => {
            const rp = eb(prog(t, 32.5 + i * 0.28, 32.9 + i * 0.28)), y = 734 + i * 100, hit = scan > 0 && scan < 1 && Math.abs(scan * 5 - (i + 0.5)) < 0.5;
            return <g key={i} opacity={clamp(rp * 2)} transform={`translate(0,${(1 - clamp(rp)) * 20})`}>
              <rect x={70} y={y} width={940} height={100} fill={hit ? LIME : WHITE} stroke={INK} strokeWidth={4} />
              <Tx x={100} y={y + 60} size={28} text={r[0]} anchor="start" />
              <rect x={190} y={y + 22} width={320} height={56} rx={28} fill={LIME} stroke={INK} strokeWidth={4} /><Tx x={350} y={y + 60} size={24} text={r[1] + " ..."} weight={700} />
              <Tx x={540} y={y + 60} size={26} text={r[2]} anchor="start" weight={700} />
              <Tx x={790} y={y + 60} size={22} text={r[3]} anchor="start" weight={700} op={0.7} />
            </g>;
          })}
          <rect x={72} y={1236} width={170} height={36} fill={WHITE} stroke={INK} strokeWidth={3} opacity={1} /><Tx x={157} y={1262} size={20} text="EXAMPLE" ls={4} />
        </g>
        {t > 37.5 && <g transform={`translate(720,1290) scale(${ready}) translate(-720,-1290)`}>
          <rect x={430} y={1262} width={580} height={64} rx={32} fill={LIME} stroke={INK} strokeWidth={5} /><Tx x={720} y={1305} size={28} text="KNOWLEDGE BASE READY" ls={1} />
        </g>}
      </g>);
    }
  }

  /* ===== S4 : the question (38.75 - 47.0) ===== */
  {
    const a = 38.75, b = 47.0, o = sc(a, b);
    if (t >= a && t < b) {
      const Q = "What is the company's annual leave policy?";
      const n = Math.floor(Q.length * eio(prog(t, 39.55, 42.05)));
      const typed = Q.slice(0, n), cut = typed.length > 24 ? typed.lastIndexOf(" ", 24) : -1;
      const l1 = cut > 0 ? typed.slice(0, cut) : typed, l2 = cut > 0 ? typed.slice(cut + 1) : "";
      const cw = eb(prog(t, 39.0, 39.4)), go = eio(prog(t, 43.1, 43.8)), p2 = prog(t, 44.1, 45.4), vec = eb(prog(t, 45.5, 45.9));
      nodes.push(<g key="s4" opacity={o}>
        <Header tag="THE QUESTION" n={4} op={1} />
        <g transform={`translate(540,440) scale(${cw}) translate(-540,-440)`}>
          <rect x={70} y={280} width={940} height={320} rx={28} fill={WHITE} stroke={INK} strokeWidth={6} />
          <path d="M70 330 V308 Q70 280 98 280 H982 Q1010 280 1010 308 V330 Z" fill={INK} />
          {[0, 1, 2].map((i) => <circle key={i} cx={110 + i * 34} cy={305} r={8} fill={i === 0 ? LIME : WHITE} />)}
          <rect x={120} y={380} width={720} height={170} rx={30} fill={LIME} stroke={INK} strokeWidth={5} />
          <Tx x={150} y={445} size={48} text={l1} anchor="start" weight={800} />
          <Tx x={150} y={510} size={48} text={l2 + (n < Q.length && Math.floor(t * 3) % 2 === 0 ? "|" : "")} anchor="start" weight={800} />
          <circle cx={925} cy={465} r={50} fill={WHITE} stroke={INK} strokeWidth={5} /><circle cx={925} cy={450} r={15} fill={INK} /><path d="M893 495 Q925 460 957 495" fill={INK} />
        </g>
        <Arrow x1={540} y1={620} x2={540} y2={698} p={go} op={go} />
        <g opacity={eo(prog(t, 43.4, 43.9))}><NeuralNet x={70} y={740} w={940} h={330} pulse={p2 > 0 && p2 < 1 ? p2 : p2 >= 1 ? 1 : 0} label="SAME EMBEDDING MODEL" /></g>
        {vec > 0 && <VecRow x={90} y={1140} vals={["0.18", "-0.69", "0.61", "0.05"]} s={vec} star w={860} />}
        {vec > 0 && <Tx x={540} y={1250} size={26} text="THE QUESTION, AS A VECTOR" ls={5} op={vec} />}
      </g>);
    }
  }

  /* ===== S5 : similarity search (47.0 - 59.85) ===== */
  {
    const a = 47.0, b = 59.85, o = sc(a, b);
    if (t >= a && t < b) {
      const pan = eo(prog(t, 47.1, 47.6)), star = eb(prog(t, 47.8, 48.2));
      const cmp = prog(t, 48.3, 50.2), ring = eio(prog(t, 51.3, 52.4)), R = ring * RMAX;
      const near = (i: number) => NEAR.includes(i);
      const inRing = (p: Pt) => (p.x - STAR.x) ** 2 + (p.y - STAR.y) ** 2 < R * R;
      const resP = (i: number) => eb(prog(t, 56.9 + i * 0.25, 57.3 + i * 0.25));
      nodes.push(<g key="s5" opacity={o}>
        <Header tag="SIMILARITY SEARCH" n={5} op={1} />
        <g opacity={pan}>
          <rect x={70} y={250} width={940} height={640} rx={14} fill={WHITE} stroke={INK} strokeWidth={5} />
          {CL.map((c) => <Tx key={c.n} x={c.x} y={c.y + 140} size={24} text={c.n} ls={4} op={0.6} />)}
          {/* comparison lines to every vector */}
          {cmp > 0 && cmp < 1 && PTS.map((p, i) => i / PTS.length < cmp ? <line key={i} x1={STAR.x} y1={STAR.y} x2={p.x} y2={p.y} stroke={INK} strokeWidth={1.6} opacity={0.35} /> : null)}
          {ring > 0 && <circle cx={STAR.x} cy={STAR.y} r={R} fill={LIME} fillOpacity={0.22 * (1 - ring * 0.35)} stroke={INK} strokeWidth={5} opacity={1} />}
          {PTS.map((p, i) => {
            const hit = ring > 0 && near(i) && inRing(p), mark = ring >= 1 && near(i);
            return <circle key={i} cx={p.x} cy={p.y} r={mark ? 21 : 15} fill={mark ? LIME : ring >= 1 ? GREY : WHITE} stroke={mark || hit ? INK : ring >= 1 ? "#9b968a" : INK} strokeWidth={mark ? 6 : 4} />;
          })}
          {ring >= 1 && NEAR.map((pi, j) => <g key={j}><line x1={STAR.x} y1={STAR.y} x2={PTS[pi].x} y2={PTS[pi].y} stroke={INK} strokeWidth={5} strokeDasharray="3 12" strokeLinecap="round" /><Chip x={PTS[pi].x - 40} y={PTS[pi].y + 28} w={80} h={36} text={SCORES[j]} fill={INK} col={LIME} size={20} s={eb(prog(t, 52.2 + j * 0.2, 52.5 + j * 0.2))} /></g>)}
          {ring >= 1 && [{ x: 640, y: 420, v: "0.21" }, { x: 790, y: 650, v: "0.18" }].map((q, j) => <Tx key={j} x={q.x} y={q.y} size={20} text={q.v} weight={700} op={0.6 * prog(t, 52.6, 52.9)} />)}
          <g transform={`translate(${STAR.x},${STAR.y}) scale(${star})`}>
            <polygon points={Array.from({ length: 10 }).map((_, i) => `${(38 * (i % 2 === 0 ? 1 : 0.43)) * Math.cos((i * Math.PI) / 5 - Math.PI / 2)},${(38 * (i % 2 === 0 ? 1 : 0.43)) * Math.sin((i * Math.PI) / 5 - Math.PI / 2)}`).join(" ")} fill={INK} />
          </g>
          <Tx x={STAR.x} y={STAR.y - 56} size={22} text="YOUR QUESTION" ls={3} op={star} />
        </g>
        {t > 52.8 && <Chip x={70} y={910} w={420} h={52} text="TOP 3 · CLOSEST MEANING" fill={LIME} size={24} s={eb(prog(t, 52.8, 53.2))} />}
        {t > 54.2 && <g opacity={eo(prog(t, 54.2, 54.6))}>
          <Chip x={70} y={985} w={380} h={74} text="annual leave policy" size={26} />
          <Chip x={470} y={985} w={70} h={74} text="=" fill={LIME} size={40} />
          <Chip x={560} y={985} w={450} h={74} text="vacation days carry-over" size={26} fill={LIME} />
          <Tx x={540} y={1100} size={24} text="DIFFERENT WORDS, SAME MEANING" ls={5} />
        </g>}
        {t > 56.9 && <g>
          <Tx x={540} y={1160} size={24} text="ORIGINAL TEXT OF THE TOP 3" ls={5} op={prog(t, 56.9, 57.2)} />
          {["Leave policy p.4", "Vacation days p.5", "Time-off FAQ"].map((s, i) => <Chip key={i} x={70 + i * 320} y={1190} w={300} h={84} text={s} size={24} fill={LIME} s={resP(i)} rx={14} />)}
        </g>}
      </g>);
    }
  }

  /* ===== S6a : the answer (59.85 - 69.2) ===== */
  {
    const a = 59.85, b = 69.25, o = sc(a, b);
    if (t >= a && t < b) {
      const pr = eb(prog(t, 60.6, 61.0)), go = eio(prog(t, 63.3, 63.9)), llm = eb(prog(t, 63.6, 64.1)), pl = prog(t, 64.5, 65.5), ans = eb(prog(t, 66.9, 67.4)), src = eb(prog(t, 68.6, 69.0));
      nodes.push(<g key="s6a" opacity={o}>
        <Header tag="THE ANSWER" n={6} op={1} />
        <g transform={`translate(540,420) scale(${pr}) translate(-540,-420)`}>
          <rect x={70} y={270} width={940} height={300} rx={20} fill={WHITE} stroke={INK} strokeWidth={5} />
          <rect x={90} y={240} width={170} height={48} rx={24} fill={INK} /><Tx x={175} y={274} size={24} text="PROMPT" fill={LIME} ls={3} />
          <Chip x={100} y={310} w={880} h={64} text="QUESTION: annual leave policy?" fill={INK} col={WHITE} size={28} s={prog(t, 62.2, 62.6)} rx={14} />
          {["leave policy p.4", "vacation days p.5", "time-off FAQ"].map((s, i) => <Chip key={i} x={100 + i * 296} y={400} w={284} h={64} text={s} size={22} fill={LIME} s={eb(prog(t, 61.1 + i * 0.12, 61.5 + i * 0.12))} rx={12} />)}
          <Tx x={540} y={525} size={22} text="CONTEXT FROM THE COMPANY'S DOCUMENTS" ls={4} op={prog(t, 61.4, 61.8)} />
        </g>
        <Arrow x1={540} y1={595} x2={540} y2={670} p={go} op={go} />
        <g transform={`translate(540,830) scale(${llm}) translate(-540,-830)`}>
          <rect x={70} y={690} width={940} height={280} rx={26} fill={WHITE} stroke={INK} strokeWidth={5} />
          <rect x={96} y={656} width={500} height={50} rx={25} fill={LIME} stroke={INK} strokeWidth={5} /><Tx x={346} y={691} size={26} text="LARGE LANGUAGE MODEL" ls={1} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={120} y={730 + i * 56} width={780} height={38} rx={19} fill={pl * 4 > i && pl * 4 < i + 1.6 ? LIME : WHITE} stroke={INK} strokeWidth={4} />)}
          {[0, 1, 2, 3].map((i) => Array.from({ length: 8 }).map((_, j) => <circle key={`${i}-${j}`} cx={170 + j * 100} cy={749 + i * 56} r={7} fill={INK} opacity={0.75} />))}
          <Tx x={950} y={870} size={20} text="LLM" weight={900} />
        </g>
        <g transform={`translate(0,${(1 - clamp(ans)) * 40})`} opacity={clamp(ans * 2)}>
          <Arrow x1={540} y1={985} x2={540} y2={1035} />
          <path d="M70 1050 H1010 V1200 H150 L100 1250 V1200 H70 Z" fill={WHITE} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <Tx x={110} y={1115} size={40} text="Annual leave: 25 days a year" anchor="start" />
          <Tx x={110} y={1170} size={24} text="(example answer)" anchor="start" weight={700} op={0.6} />
        </g>
        {src > 0 && <g><Chip x={640} y={1222} w={330} h={50} text="SOURCE: HR_policy p.4" fill={LIME} size={21} s={src} /></g>}
      </g>);
    }
  }

  /* ===== S6b : RAG (69.25 - end) ===== */
  {
    const a = 69.25, o = vis(t, a, TOTAL + 1, 0.2, 0.01);
    if (t >= a) {
      const rg = eb(prog(t, 70.9, 71.3)), w1 = eb(prog(t, 72.2, 72.6)), w2 = eb(prog(t, 72.65, 73.05)), w3 = eb(prog(t, 73.15, 73.55));
      const hit = (x: number) => { const p = prog(t, x, x + 0.5); return p > 0 && p < 1 ? (1 - p) * 14 : 0; };
      nodes.push(<g key="s6b" opacity={o} transform={`translate(${(rnd(Math.floor(t * 60)) - 0.5) * hit(70.9)},${(rnd(Math.floor(t * 60) + 3) - 0.5) * hit(70.9)})`}>
        <Header tag="THE WHOLE IDEA" n={6} op={1} />
        <g transform={`translate(540,520) scale(${0.7 + 0.3 * rg}) translate(-540,-520)`} opacity={clamp(rg * 1.5)}>
          <rect x={90} y={300} width={900} height={330} fill={LIME} transform="rotate(-2 540 465)" />
          <Tx x={540} y={560} size={290} text="RAG" weight={900} ls={-8} />
        </g>
        {[["R", "ETRIEVAL", w1, 820], ["A", "UGMENTED", w2, 950], ["G", "ENERATION", w3, 1080]].map(([l, r, s, y], i) => (
          <g key={i} transform={`translate(0,${(1 - (s as number)) * 30})`} opacity={clamp((s as number) * 1.5)}>
            <circle cx={170} cy={(y as number) - 34} r={52} fill={INK} /><Tx x={170} y={(y as number) - 8} size={72} text={l as string} fill={LIME} weight={900} />
            <Tx x={236} y={(y as number) - 8} size={88} text={r as string} anchor="start" weight={900} ls={-2} />
          </g>
        ))}
      </g>);
    }
  }

  /* ---------- captions ---------- */
  const cap = CAPS.find((c) => t >= c.a && t < c.b);
  const capO = cap ? eo(prog(t, cap.a, cap.a + 0.1)) : 0;
  const capFs = cap ? Math.min(54, 960 / (cap.text.length * 0.6)) : 50;

  return (
    <AbsoluteFill style={{ background: BG }}>
      {!silent && <Audio src={staticFile("dt_ragvdb/voice.mp3")} volume={1} />}
      {!silent && <Audio src={staticFile("dt_ragvdb/sfx.wav")} volume={0.28} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {nodes}
        {cap && <text x={540} y={1395} textAnchor="middle" fontSize={capFs} fontWeight={800} fill={INK} opacity={capO} style={FF}>{cap.text}</text>}
      </svg>
    </AbsoluteFill>
  );
};
