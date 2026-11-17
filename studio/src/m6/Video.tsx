import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, CAPS, CLIP, END, FPS, TOTAL, clamp, eb, eo, prog, sf, w } from "./common";
import { FONT, loadFonts } from "./fonts";

type Sty = React.CSSProperties;
const bx = (x: number, y: number, wd: number, h: number, extra: Sty = {}): Sty => ({ position: "absolute", left: x, top: y, width: wd, height: h, ...extra });
const card = (bg: string, extra: Sty = {}): Sty => ({ background: bg, border: `5px solid ${C.ink}`, borderRadius: 24, boxShadow: `7px 7px 0 ${C.ink}`, boxSizing: "border-box", ...extra });
const pp = (t: number, at: number, d = 0.4): Sty => ({ opacity: clamp(prog(t, at, at + 0.18)), transform: `scale(${0.8 + 0.2 * eb(prog(t, at, at + d))})`, transformOrigin: "center" });
const fi = (t: number, at: number, d = 0.25): Sty => ({ opacity: clamp(prog(t, at, at + d)) });
const bump = (t: number, at: number) => (t < at ? 0 : Math.exp(-(t - at) * 5));

const T: React.FC<{ x: number; y: number; w: number; size: number; color?: string; weight?: number; align?: "left" | "center" | "right"; ls?: number; lh?: number; style?: Sty; children: React.ReactNode }> = ({ x, y, w: wd, size, color = C.ink, weight = 700, align = "left", ls = 0, lh = 1.08, style, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: wd, font: `${weight} ${size}px/${lh} ${FONT}`, color, textAlign: align, letterSpacing: ls, ...style }}>{children}</div>
);

const Pill: React.FC<{ t: number; at: number; children: React.ReactNode }> = ({ t, at, children }) => (
  <div style={{ position: "absolute", left: 90, top: 165, background: C.ink, color: C.yel, font: `700 27px ${FONT}`, letterSpacing: 4, padding: "9px 22px", borderRadius: 9, ...fi(t, at) }}>{children}</div>
);
const Title: React.FC<{ t: number; at: number; size?: number; color?: string; y?: number; children: React.ReactNode }> = ({ t, at, size = 84, color = C.ink, y = 225, children }) => (
  <T x={90} y={y} w={900} size={size} color={color} lh={1.02} style={pp(t, at)}>{children}</T>
);

const Cell: React.FC<{ x: number; y: number; w: number; h: number; col: string; label?: string; on?: number }> = ({ x, y, w: wd, h, col, label, on = 1 }) => (
  <div style={{ ...bx(x, y, wd, h), background: col, borderRadius: 12, opacity: 0.22 + 0.78 * on, transform: `scale(${0.9 + 0.1 * on})`, display: "flex", alignItems: "center", justifyContent: "center", font: `700 ${Math.min(26, h * 0.4)}px ${FONT}`, color: C.ink, border: `3px solid ${C.ink}`, boxSizing: "border-box" }}>{label}</div>
);
const KIND = ["S", "S", "P", "P", "P", "P", "E", "E", "E", "E", "E", "E"];
const KCOL: Record<string, string> = { S: C.yel, P: C.sky, E: C.pale };

const BarRow: React.FC<{ t: number; x?: number; y: number; label: string; val: number; max: number; color: string; at: number; dec?: number; unit?: string; wd?: number; size?: number }> = ({ t, x = 90, y, label, val, max, color, at, dec = 0, unit = "", wd = 900, size = 32 }) => {
  const p = eo(prog(t, at, at + 0.9));
  const txt = (val * p).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (
    <div style={bx(x, y, wd, 110, { opacity: clamp(prog(t, at - 0.05, at + 0.15)) })}>
      <T x={0} y={0} w={wd * 0.66} size={size} weight={700}>{label}</T>
      <T x={wd * 0.5} y={-2} w={wd * 0.5} size={size + 6} weight={700} align="right">{txt}{unit}</T>
      <div style={{ position: "absolute", left: 0, top: 50, width: wd, height: 52, background: "#E8DFC6", border: `4px solid ${C.ink}`, borderRadius: 16, boxSizing: "border-box", overflow: "hidden" }}>
        <div style={{ width: `${(val / max) * 100 * p}%`, height: "100%", background: color, borderRight: p > 0.02 ? `4px solid ${C.ink}` : "none", boxSizing: "border-box" }} />
      </div>
    </div>
  );
};

/** scene windows */
const STARTS = ["C01", "C02", "C03", "C04", "C05", "C06", "C07", "C08"].map((k, i) => (i === 0 ? -1 : CLIP(k).start - 0.3));
const Sc: React.FC<{ i: number; t: number; children: React.ReactNode }> = ({ i, t, children }) => {
  const a = STARTS[i], b = i + 1 < STARTS.length ? STARTS[i + 1] + 0.3 : END + 1;
  if (t < a - 0.01 || t > b + 0.01) return null;
  const o = Math.min(i === 0 ? 1 : prog(t, a, a + 0.3), i + 1 < STARTS.length ? 1 - prog(t, b - 0.3, b) : 1);
  return <AbsoluteFill style={{ opacity: o, transform: `translateY(${(1 - eo(prog(t, a, a + 0.35))) * (i === 0 ? 0 : 28)}px)` }}>{children}</AbsoluteFill>;
};

/* ---------- scene 1: the hook ---------- */
const S1 = (t: number) => {
  const pr = w("C01", "processors"), ap = w("C01", "Apple's"), it = w("C01", "Intel's"), pw = w("C01", "over"), how = w("C01", "So");
  const a4 = w("C01", "4"), i2 = w("C01", "2");
  return (
    <>
      <Pill t={t} at={0}>SAME TEST</Pill>
      <div style={{ opacity: 1 - prog(t, how - 0.15, how + 0.05) }}><Title t={t} at={0.1}>Same test.</Title></div>
      <div style={{ opacity: prog(t, how, how + 0.1) }}><Title t={t} at={how} size={100} color={C.blue} y={225}>HOW?</Title></div>
      {/* intel card */}
      <div style={{ ...bx(90, 370, 420, 380), ...card(C.card), ...pp(t, pr), transform: `scale(${(0.8 + 0.2 * eb(prog(t, pr, pr + 0.4))) * (1 + 0.05 * bump(t, it))})` }}>
        <div style={bx(35, 32, 340, 200, { background: C.gold, border: `5px solid ${C.ink}`, borderRadius: 18, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", font: `700 54px ${FONT}`, color: C.ink })}>CPU</div>
        <T x={10} y={252} w={380} size={30} align="center">Intel Core Ultra 9 386H</T>
        <T x={10} y={310} w={380} size={24} weight={500} color={C.grey} align="center">PC laptop chip</T>
      </div>
      {/* apple card */}
      <div style={{ ...bx(570, 370, 420, 380), ...card(C.card), transform: `scale(${(0.8 + 0.2 * eb(prog(t, pr + 0.3, pr + 0.7))) * (1 + 0.05 * bump(t, ap))})`, opacity: clamp(prog(t, pr + 0.3, pr + 0.5)) }}>
        {KIND.map((k, i) => <Cell key={i} x={34 + (i % 4) * 90} y={32 + Math.floor(i / 4) * 68} w={80} h={58} col={KCOL[k]} label={k} />)}
        <T x={10} y={252} w={380} size={30} align="center">Apple M6</T>
        <T x={10} y={310} w={380} size={24} weight={500} color={C.grey} align="center">Mac mini</T>
      </div>
      <div style={{ ...bx(90, 790, 900, 40), ...fi(t, ap) }}><T x={0} y={0} w={900} size={25} weight={700} color={C.grey} ls={3}>GEEKBENCH 6.7 · SINGLE CORE</T></div>
      <BarRow t={t} y={835} label="Apple M6" val={4698} max={4698} color={C.blue} at={a4} />
      <BarRow t={t} y={960} label="Intel Core Ultra 9 386H" val={2899} max={4698} color={C.yel} at={i2} />
      <div style={{ ...bx(150, 1105, 780, 190), ...card(C.yel), ...pp(t, pw) }}>
        <T x={0} y={14} w={770} size={74} align="center">43% LESS POWER</T>
        <T x={20} y={118} w={730} size={24} weight={500} align="center" lh={1.2}>Apple system vs Intel laptop · whole system, single-core test</T>
      </div>
    </>
  );
};

/* ---------- scene 2: traditional PC ---------- */
const bez = (u: number): [number, number] => {
  const p0 = [290, 1000], p1 = [290, 1150], p2 = [790, 1150], p3 = [790, 1000];
  const m = 1 - u;
  return [m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0], m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1]];
};
const S2 = (t: number) => {
  const cpu = w("C02", "processor", 0), ram = w("C02", "memory", 0), gpu = w("C02", "graphics", 0), vram = w("C02", "graphics", 1), pools = w("C02", "different"), pl = w("C02", "pools");
  const arr = (x1: number, y1: number, x2: number, y2: number, at: number) => (
    <g opacity={clamp(prog(t, at, at + 0.25))}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
      <circle cx={x1} cy={y1} r={9} fill={C.ink} /><circle cx={x2} cy={y2} r={9} fill={C.ink} />
    </g>
  );
  return (
    <>
      <Pill t={t} at={0.2}>A TRADITIONAL PC</Pill>
      <Title t={t} at={0.3}>Separate parts</Title>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {arr(290, 625, 290, 790, ram)}
        {arr(790, 625, 790, 790, vram)}
        {arr(500, 500, 580, 500, gpu)}
        <g opacity={clamp(prog(t, pl, pl + 0.3))}>
          <path d="M290 1000 C 290 1150, 790 1150, 790 1000" fill="none" stroke={C.ink} strokeWidth={7} strokeDasharray="4 18" strokeLinecap="round" />
          {[0, 1, 2].map((i) => { const u = ((t - pl) * 0.45 + i / 3) % 1; const [px, py] = bez(clamp(u)); return <rect key={i} x={px - 15} y={py - 15} width={30} height={30} rx={7} fill={C.blue} stroke={C.ink} strokeWidth={4} />; })}
        </g>
      </svg>
      <div style={{ ...bx(90, 390, 410, 235), ...card(C.yel), ...pp(t, cpu) }}><T x={0} y={50} w={400} size={66} align="center">CPU</T><T x={0} y={140} w={400} size={28} weight={500} align="center">the processor</T></div>
      <div style={{ ...bx(580, 390, 410, 235), ...card(C.gold), ...pp(t, gpu) }}><T x={0} y={50} w={400} size={66} align="center">GPU</T><T x={0} y={140} w={400} size={28} weight={500} align="center">graphics card</T></div>
      <div style={{ ...bx(90, 790, 410, 190), ...card(C.card), ...pp(t, ram) }}><T x={0} y={38} w={400} size={56} align="center">RAM</T><T x={0} y={118} w={400} size={28} weight={500} align="center">system memory</T></div>
      <div style={{ ...bx(580, 790, 410, 190), ...card(C.card), ...pp(t, vram) }}><T x={0} y={38} w={400} size={56} align="center">VRAM</T><T x={0} y={118} w={400} size={28} weight={500} align="center">graphics memory</T></div>
      {[90, 580].map((x, i) => (
        <div key={i} style={{ ...bx(x - 22, 770, 454, 232), border: `5px dashed ${C.blue}`, borderRadius: 30, boxSizing: "border-box", ...fi(t, pools + i * 0.25) }} />
      ))}
      <div style={{ ...bx(70, 1010, 220, 44), ...fi(t, pools) }}><T x={0} y={0} w={220} size={26} color={C.blue} ls={3}>POOL 1</T></div>
      <div style={{ ...bx(790, 1010, 220, 44), ...fi(t, pools + 0.25) }}><T x={0} y={0} w={200} size={26} color={C.blue} ls={3} align="right">POOL 2</T></div>
      <div style={{ ...bx(390, 1118, 300, 70), ...card(C.card, { borderRadius: 40 }), ...fi(t, pl) }}><T x={0} y={13} w={290} size={34} align="center">COPY</T></div>
    </>
  );
};

/* ---------- scene 3: Apple unified memory ---------- */
const S3 = (t: number) => {
  const head = CLIP("C03").start, um = w("C03", "unified"), one = w("C03", "pool", 0), noc = w("C03", "without"), c12 = w("C03", "12", 0), g12 = w("C03", "12", 1), chip = w("C03", "chip", 1), gb = w("C03", "32");
  const lit = (at: number, i: number) => clamp(prog(t, at + i * 0.1, at + i * 0.1 + 0.2));
  const glow = bump(t, chip) + 0.3 * bump(t, one);
  return (
    <>
      <Pill t={t} at={head}>APPLE'S WAY</Pill>
      <Title t={t} at={head + 0.1}>One chip</Title>
      <div style={{ ...bx(90, 370, 900, 640), ...card(C.blue), ...pp(t, head + 0.2), boxShadow: `7px 7px 0 ${C.ink}, 0 0 ${60 * glow}px ${C.sky}` }}>
        <T x={0} y={14} w={890} size={30} color="#fff" ls={4} align="center">APPLE M6 · ONE CHIP</T>
        <div style={bx(24, 66, 842, 546, { background: C.ink, borderRadius: 18 })} />
        <T x={64} y={92} w={330} size={26} color={C.yel} ls={2}>CPU · 12 CORES</T>
        <T x={496} y={92} w={330} size={26} color="#7DE0C3" ls={2}>GPU · 12 CORES</T>
        {KIND.map((k, i) => <Cell key={"c" + i} x={64 + (i % 4) * 90} y={134 + Math.floor(i / 4) * 78} w={80} h={68} col={KCOL[k]} label={k} on={lit(c12, i)} />)}
        {KIND.map((k, i) => <Cell key={"g" + i} x={496 + (i % 4) * 90} y={134 + Math.floor(i / 4) * 78} w={80} h={68} col="#7DE0C3" label="" on={lit(g12, i)} />)}
        <svg width={880} height={220} style={{ position: "absolute", left: 0, top: 376, overflow: "visible" }}>
          {[225, 657].map((x, i) => (<g key={i} opacity={clamp(prog(t, um + 0.2, um + 0.5))}><line x1={x} y1={8} x2={x} y2={62} stroke="#fff" strokeWidth={7} strokeLinecap="round" /><polygon points={`${x - 14},56 ${x + 14},56 ${x},76`} fill="#fff" /></g>))}
        </svg>
        <div style={{ ...bx(64, 462, 762, 118), background: C.yel, border: `5px solid ${C.ink}`, borderRadius: 18, boxSizing: "border-box", ...pp(t, um), boxShadow: `0 0 ${40 * (bump(t, one) + bump(t, gb))}px ${C.yel}` }}>
          <T x={0} y={14} w={752} size={36} align="center" ls={1}>UNIFIED MEMORY</T>
          <T x={0} y={62} w={752} size={30} weight={500} align="center">{t < gb ? "one shared pool" : "up to 32 GB, shared"}</T>
        </div>
      </div>
      <div style={{ ...bx(200, 1075, 680, 120), ...card(C.card), ...pp(t, noc) }}>
        <T x={0} y={14} w={670} size={44} align="center">NO COPYING</T>
        <T x={0} y={72} w={670} size={26} weight={500} align="center" color={C.grey}>between separate pools</T>
      </div>
    </>
  );
};

/* ---------- scene 4: single-core numbers ---------- */
const S4 = (t: number) => {
  const head = CLIP("C04").start, gk = w("C04", "Geekbench", 0), cb = w("C04", "Cinebench", 0), swapB = cb - 0.35, c = w("C04", "That's");
  const ph = t < swapB ? 0 : t < c - 0.1 ? 1 : 2;
  const aM6 = w("C04", "M6", 0), aIn = w("C04", "Intel", 0), aAm = w("C04", "AMD's", 0);
  const bM6 = w("C04", "M6", 1), bIn = w("C04", "123"), bAm = w("C04", "119");
  const s60 = w("C04", "60"), s80 = w("C04", "80");
  return (
    <>
      <Pill t={t} at={head}>SINGLE-CORE SPEED</Pill>
      <div style={{ opacity: ph === 0 ? 1 : 1 - prog(t, swapB - 0.2, swapB) }}><Title t={t} at={head + 0.1} size={70}>Geekbench 6.7</Title></div>
      <div style={{ opacity: ph === 1 ? prog(t, swapB, swapB + 0.2) : ph === 2 ? 1 - prog(t, c - 0.3, c - 0.1) : 0 }}><Title t={t} at={Math.max(swapB, 0)} size={70}>Cinebench 2024</Title></div>
      <div style={{ opacity: ph === 2 ? prog(t, c - 0.1, c + 0.1) : 0 }}><Title t={t} at={c} size={70}>How much faster?</Title></div>
      {ph === 0 && (<div style={{ opacity: 1 - prog(t, swapB - 0.25, swapB) }}>
        <BarRow t={t} y={420} label="Apple M6" val={4698} max={5000} color={C.blue} at={aM6} />
        <BarRow t={t} y={640} label="Intel Core Ultra 9 386H" val={2899} max={5000} color={C.yel} at={aIn} />
        <BarRow t={t} y={860} label="AMD Ryzen AI 9 HX 470" val={2881} max={5000} color={C.coral} at={aAm} />
      </div>)}
      {ph === 1 && (<div style={{ opacity: prog(t, swapB, swapB + 0.25) }}>
        <BarRow t={t} y={420} label="Apple M6" val={221} max={250} color={C.blue} at={bM6} />
        <BarRow t={t} y={640} label="Intel Core Ultra 9 386H" val={123} max={250} color={C.yel} at={bIn} dec={0} />
        <BarRow t={t} y={860} label="AMD Ryzen AI 9 HX 470" val={119} max={250} color={C.coral} at={bAm} />
      </div>)}
      {ph === 2 && (<>
        <div style={{ ...bx(110, 380, 860, 270), ...card(C.blue), ...pp(t, s60) }}>
          <T x={0} y={24} w={850} size={130} color="#fff" align="center">~60%</T>
          <T x={0} y={170} w={850} size={42} color="#fff" align="center">faster in Geekbench</T>
        </div>
        <div style={{ ...bx(110, 710, 860, 270), ...card(C.yel), ...pp(t, s80) }}>
          <T x={0} y={24} w={850} size={130} align="center">80–85%</T>
          <T x={0} y={170} w={850} size={42} align="center">faster in Cinebench</T>
        </div>
        <T x={90} y={1040} w={900} size={26} weight={500} color={C.grey} align="center" lh={1.25} style={fi(t, s80 + 0.4)}>M6 vs Intel Core Ultra 9 386H and AMD Ryzen AI 9 HX 470, single core, Notebookcheck</T>
      </>)}
    </>
  );
};

/* ---------- scene 5: power ---------- */
const S5 = (t: number) => {
  const head = CLIP("C05").start, who = w("C05", "whole"), a14 = w("C05", "14"), i25 = w("C05", "25"), per = w("C05", "Per"), p15 = w("C05", "15"), p4 = w("C05", "4", 1), three = w("C05", "three");
  return (
    <>
      <Pill t={t} at={head}>POWER USED</Pill>
      <Title t={t} at={head + 0.1}>Watts, one core</Title>
      <T x={90} y={345} w={900} size={25} weight={700} color={C.grey} ls={2} style={fi(t, who)}>WHOLE SYSTEM · CINEBENCH 2024 SINGLE-CORE</T>
      <BarRow t={t} y={395} label="Apple M6 Mac mini" val={14.5} max={30} color={C.blue} at={a14} dec={1} unit=" W" />
      <BarRow t={t} y={515} label="Intel laptop" val={25.4} max={30} color={C.yel} at={i25} dec={1} unit=" W" />
      <T x={90} y={700} w={900} size={25} weight={700} color={C.grey} ls={2} style={fi(t, per)}>POINTS PER WATT</T>
      <BarRow t={t} y={750} label="Apple M6" val={15.2} max={16} color={C.blue} at={p15} dec={1} />
      <BarRow t={t} y={870} label="Intel" val={4.85} max={16} color={C.yel} at={p4} dec={2} />
      <div style={{ ...bx(240, 1030, 600, 150), ...card(C.blue), ...pp(t, three) }}>
        <T x={0} y={14} w={590} size={78} color="#fff" align="center">≈ 3× better</T>
        <T x={0} y={104} w={590} size={26} weight={500} color="#fff" align="center">performance per watt</T>
      </div>
    </>
  );
};

/* ---------- scene 6: why it is fast ---------- */
const S6 = (t: number) => {
  const head = CLIP("C06").start, y20 = w("C06", "2020", 0), eight = w("C06", "eight"), whl = w("C06", "while"), four = w("C06", "four"), fixed = w("C06", "fixed"), est = w("C06", "These");
  const slot = (at: number, i: number) => clamp(prog(t, at + i * 0.09, at + i * 0.09 + 0.2));
  return (
    <>
      <Pill t={t} at={head}>WHY IT'S FAST</Pill>
      <Title t={t} at={head + 0.1}>Wider cores</Title>
      <div style={{ ...bx(90, 340, 900, 40), ...fi(t, y20) }}><T x={0} y={0} w={900} size={25} weight={700} color={C.grey} ls={2}>2020 ANALYSIS · APPLE A14 CORE (M1 FAMILY)</T></div>
      <T x={90} y={395} w={900} size={30} style={fi(t, eight - 0.3)}>Instructions decoded at once</T>
      <div style={{ opacity: clamp(prog(t, eight - 0.3, eight)) }}>
        <T x={90} y={450} w={300} size={26} weight={500}>Apple A14</T>
        {Array.from({ length: 8 }, (_, i) => <Cell key={i} x={90 + i * 112} y={490} w={100} h={80} col={C.blue} label={String(i + 1)} on={slot(eight, i)} />)}
      </div>
      <div style={{ opacity: clamp(prog(t, whl, whl + 0.2)) }}>
        <T x={90} y={610} w={400} size={26} weight={500}>Intel and AMD cores</T>
        {Array.from({ length: 4 }, (_, i) => <Cell key={i} x={90 + i * 112} y={650} w={100} h={80} col={C.yel} label={String(i + 1)} on={slot(four - 0.3, i)} />)}
      </div>
      <div style={{ opacity: clamp(prog(t, fixed - 0.2, fixed + 0.1)) }}>
        <T x={90} y={790} w={900} size={30}>Instruction length</T>
        <T x={90} y={840} w={500} size={26} weight={500}>ARM · all the same size</T>
        {Array.from({ length: 6 }, (_, i) => <Cell key={i} x={90 + i * 150} y={880} w={140} h={64} col={C.blue} on={slot(fixed, i)} />)}
      </div>
      <div style={{ opacity: clamp(prog(t, fixed + 0.9, fixed + 1.2)) }}>
        <T x={90} y={975} w={500} size={26} weight={500}>x86 · different sizes</T>
        {(() => { let x = 90; return [80, 190, 120, 250, 100, 150].map((wd, i) => { const el = <Cell key={i} x={x} y={1015} w={wd - 8} h={64} col={C.yel} on={slot(fixed + 1.1, i)} />; x += wd; return el; }); })()}
      </div>
      <div style={{ ...bx(90, 1135, 900, 120), background: C.ink, border: `5px solid ${C.ink}`, borderRadius: 24, boxSizing: "border-box", ...pp(t, est) }}>
        <T x={0} y={14} w={890} size={36} color={C.yel} align="center" ls={1}>2020 ESTIMATES</T>
        <T x={0} y={66} w={890} size={32} color="#fff" weight={500} align="center">not M6 specifications</T>
      </div>
    </>
  );
};

/* ---------- scene 7: layout + 2 nm ---------- */
const S7 = (t: number) => {
  const head = CLIP("C07").start, two = w("C07", "two", 0), four = w("C07", "four"), six = w("C07", "six"), bg = w("C07", "background"), nm = w("C07", "two", 1), tr = w("C07", "transistors");
  const lit = (at: number, i: number) => clamp(prog(t, at + i * 0.12, at + i * 0.12 + 0.25));
  const dots = 60, shown = Math.round(dots * eo(prog(t, tr, tr + 2.0)));
  return (
    <>
      <Pill t={t} at={head}>INSIDE THE M6</Pill>
      <Title t={t} at={head + 0.1}>12 CPU cores</Title>
      <T x={90} y={340} w={900} size={28} style={fi(t, two)}>2 super cores</T>
      {[0, 1].map((i) => <Cell key={i} x={90 + i * 215} y={380} w={200} h={90} col={C.yel} label="S" on={lit(two, i)} />)}
      <T x={90} y={490} w={900} size={28} style={fi(t, four)}>4 performance cores</T>
      {[0, 1, 2, 3].map((i) => <Cell key={i} x={90 + i * 160} y={530} w={148} h={80} col={C.sky} label="P" on={lit(four, i)} />)}
      <T x={90} y={630} w={900} size={28} style={fi(t, six)}>6 efficiency cores</T>
      {[0, 1, 2, 3, 4, 5].map((i) => <Cell key={i} x={90 + i * 150} y={670} w={138} h={70} col={C.pale} label="E" on={lit(six, i)} />)}
      <div style={{ ...bx(90, 775, 900, 150), ...card(C.card), ...pp(t, bg) }}>
        <T x={0} y={14} w={890} size={30} align="center">Background tasks → efficiency cores</T>
        {["Mail", "Sync", "Music"].map((s, i) => (
          <div key={s} style={{ ...bx(70 + i * 270, 74, 230, 56), background: C.pale, border: `4px solid ${C.ink}`, borderRadius: 28, boxSizing: "border-box", font: `700 28px ${FONT}`, color: C.ink, textAlign: "center", lineHeight: "48px", opacity: clamp(prog(t, bg + 0.3 + i * 0.25, bg + 0.5 + i * 0.25)) }}>{s}</div>
        ))}
      </div>
      <div style={{ ...bx(90, 975, 900, 290), background: C.ink, border: `5px solid ${C.ink}`, borderRadius: 24, boxSizing: "border-box", ...pp(t, nm) }}>
        <T x={30} y={26} w={380} size={110} color={C.yel}>2 nm</T>
        <T x={30} y={156} w={380} size={28} color="#fff" weight={500} lh={1.2}>Apple's first 2-nanometer chip</T>
        <div style={bx(450, 34, 420, 222)}>
          {Array.from({ length: dots }, (_, i) => <div key={i} style={{ position: "absolute", left: (i % 10) * 42 + 6, top: Math.floor(i / 10) * 36 + 6, width: 22, height: 22, borderRadius: 6, background: C.sky, opacity: i < shown ? 1 : 0.12 }} />)}
        </div>
        <T x={450} y={236} w={420} size={20} color="#fff" weight={500} align="center" style={{ top: 240 }}>more transistors, smaller die</T>
      </div>
    </>
  );
};

/* ---------- scene 8: honest ending ---------- */
const S8 = (t: number) => {
  const head = CLIP("C08").start, qual = w("C08", "Qualcomm's"), nine = w("C08", "9"), twenty = w("C08", "20"), diff = w("C08", "different"), still = w("C08", "Still"), so = w("C08", "So");
  const body = 1 - prog(t, so - 0.25, so - 0.05);
  const q = prog(t, so, so + 0.2);
  return (
    <>
      <Pill t={t} at={head}>BUT</Pill>
      <div style={{ opacity: body }}><Title t={t} at={head + 0.1} size={70}>Not every test</Title></div>
      <div style={{ opacity: q }}><Title t={t} at={so} size={68}>Which would you take?</Title></div>
      <div style={{ opacity: body }}>
        <T x={90} y={335} w={900} size={22} weight={700} color={C.grey} ls={1} style={fi(t, qual)}>ALL CORES · M6 VS SNAPDRAGON X2 ELITE EXTREME</T>
        <T x={90} y={385} w={600} size={28} style={fi(t, qual)}>Geekbench 6.7</T>
        <BarRow t={t} y={445} label="Apple M6" val={21302} max={24000} color={C.blue} at={qual + 0.3} size={28} />
        <BarRow t={t} y={550} label="Snapdragon" val={23204} max={24000} color={C.coral} at={nine - 0.4} size={28} />
        <div style={{ ...bx(820, 372, 170, 60), ...card(C.yel, { borderRadius: 16 }), ...pp(t, nine) }}><T x={0} y={4} w={160} size={36} align="center">+9%</T></div>
        <T x={90} y={685} w={600} size={28} style={fi(t, twenty - 1)}>Cinebench 2024</T>
        <BarRow t={t} y={745} label="Apple M6" val={1468} max={1900} color={C.blue} at={twenty - 0.9} size={28} />
        <BarRow t={t} y={850} label="Snapdragon" val={1761} max={1900} color={C.coral} at={twenty - 0.5} size={28} />
        <div style={{ ...bx(820, 672, 170, 60), ...card(C.yel, { borderRadius: 16 }), ...pp(t, twenty) }}><T x={0} y={4} w={160} size={36} align="center">+20%</T></div>
        <div style={{ ...bx(90, 1000, 900, 100), ...card(C.card), ...pp(t, diff) }}>
          <T x={0} y={12} w={890} size={32} align="center">Different machines</T>
          <T x={0} y={56} w={890} size={26} weight={500} color={C.grey} align="center">Mac mini · two laptops · a mini PC</T>
        </div>
        <div style={{ ...bx(90, 1130, 900, 140), ...card(C.blue), ...pp(t, still) }}>
          <T x={0} y={14} w={890} size={44} color="#fff" align="center">Apple leads in</T>
          <T x={0} y={72} w={890} size={40} color={C.yel} align="center">single-core speed + efficiency</T>
        </div>
      </div>
      <div style={{ opacity: q }}>
        <div style={{ ...bx(110, 440, 860, 250), ...card(C.blue), ...pp(t, so + 0.3) }}><T x={0} y={30} w={850} size={26} color={C.yel} ls={4} align="center">OPTION 1</T><T x={20} y={80} w={810} size={70} color="#fff" align="center" lh={1.05}>The fastest single core</T></div>
        <div style={{ ...bx(440, 710, 200, 90, { borderRadius: 45 }), ...card(C.ink, { borderRadius: 45 }), ...pp(t, so + 0.8) }}><T x={0} y={14} w={190} size={48} color={C.yel} align="center">OR</T></div>
        <div style={{ ...bx(110, 820, 860, 250), ...card(C.yel), ...pp(t, so + 1.1) }}><T x={0} y={30} w={850} size={26} ls={4} align="center">OPTION 2</T><T x={20} y={80} w={810} size={70} align="center" lh={1.05}>The most total power</T></div>
      </div>
    </>
  );
};

/* ---------- captions ---------- */
const Caption: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x) => t >= x.start - 0.02 && t < x.end);
  if (!c) return null;
  const o = clamp(prog(t, c.start - 0.02, c.start + 0.08));
  return (
    <div style={{ position: "absolute", left: 70, width: 940, top: 1335, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ background: C.card, border: `4px solid ${C.ink}`, borderRadius: 22, boxShadow: `5px 5px 0 ${C.ink}`, padding: "10px 26px", font: `700 46px/1.12 ${FONT}`, color: C.ink, textAlign: "center" }}>{c.text}</div>
    </div>
  );
};

/* ---------- sound ---------- */
type Cue = { at: number; file: string; vol: number; len: number };
const q = (at: number, file: string, vol: number, len = 0.5): Cue => ({ at: Math.max(0, at - 0.04), file, vol, len });
const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const pop = (at: number, v = 0.1) => c.push(q(at + 0.05, "ui_pop_1", v, 0.3));
  const tick = (at: number, v = 0.12) => c.push(q(at, "tick", v, 0.2));
  // scene changes (soft click) at each clip start
  ["C02", "C03", "C04", "C05", "C06", "C07", "C08"].forEach((k) => c.push(q(CLIP(k).start - 0.3, "switch_click_1", 0.12, 0.35)));
  // S1
  [w("C01", "processors"), w("C01", "processors") + 0.3].forEach((x) => pop(x));
  [w("C01", "4"), w("C01", "2")].forEach((x) => c.push(q(x, "data_blips_1", 0.07, 0.9)));
  c.push(q(w("C01", "over"), "impact_soft_1", 0.16, 0.4)); c.push(q(w("C01", "So"), "ui_confirm_2", 0.1, 0.7));
  // S2
  ["processor", "memory", "graphics"].forEach((x) => pop(w("C02", x, 0)));
  pop(w("C02", "graphics", 1)); c.push(q(w("C02", "different"), "ui_pop_2", 0.1, 0.3)); c.push(q(w("C02", "pools"), "lock_snap_1", 0.1, 0.4));
  // S3
  c.push(q(w("C03", "unified"), "ui_pop_2", 0.12, 0.3)); c.push(q(w("C03", "pool", 0), "ui_confirm_2", 0.08, 0.6)); c.push(q(w("C03", "without"), "impact_soft_1", 0.14, 0.4));
  for (let i = 0; i < 12; i++) { tick(w("C03", "12", 0) + i * 0.1, 0.09); tick(w("C03", "12", 1) + i * 0.1, 0.09); }
  c.push(q(w("C03", "chip", 1), "reveal_shimmer_1", 0.08, 0.9)); pop(w("C03", "32"), 0.1);
  // S4
  [w("C04", "M6", 0), w("C04", "Intel", 0), w("C04", "AMD's"), w("C04", "M6", 1), w("C04", "123"), w("C04", "119")].forEach((x) => c.push(q(x, "data_blips_1", 0.07, 0.9)));
  c.push(q(w("C04", "60"), "impact_soft_1", 0.16, 0.4)); c.push(q(w("C04", "80"), "impact_soft_1", 0.16, 0.4));
  // S5
  [w("C05", "14"), w("C05", "25"), w("C05", "15"), w("C05", "4", 1)].forEach((x) => c.push(q(x, "data_blips_1", 0.07, 0.9)));
  c.push(q(w("C05", "three"), "ui_confirm_2", 0.12, 0.7));
  // S6
  for (let i = 0; i < 8; i++) tick(w("C06", "eight") + i * 0.09, 0.09);
  for (let i = 0; i < 4; i++) tick(w("C06", "four") - 0.3 + i * 0.09, 0.09);
  pop(w("C06", "fixed")); pop(w("C06", "fixed") + 1.1); c.push(q(w("C06", "These"), "notification_ping_1", 0.1, 0.6));
  // S7
  [w("C07", "two", 0), w("C07", "four"), w("C07", "six")].forEach((x, k) => { for (let i = 0; i < [2, 4, 6][k]; i++) tick(x + i * 0.12, 0.09); });
  pop(w("C07", "background")); c.push(q(w("C07", "two", 1), "impact_soft_1", 0.14, 0.4)); c.push(q(w("C07", "transistors"), "reveal_shimmer_1", 0.08, 1.0));
  // S8
  pop(w("C08", "Qualcomm's")); pop(w("C08", "9")); pop(w("C08", "20")); pop(w("C08", "different")); c.push(q(w("C08", "Still"), "ui_confirm_2", 0.1, 0.7));
  c.push(q(w("C08", "So") + 0.3, "ui_pop_2", 0.1, 0.3)); c.push(q(w("C08", "So") + 0.8, "ui_pop_1", 0.1, 0.3)); c.push(q(w("C08", "So") + 1.1, "ui_pop_2", 0.1, 0.3));
  return c.sort((a, b) => a.at - b.at);
};
export const CUES = buildCues();
const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len)), fade = Math.max(2, Math.round(0.08 * FPS));
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`m6/sfx/${c.file}.wav`)} volume={(f) => c.vol * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const SEGS = (() => { const s: { a: number; b: number }[] = []; CAPS.forEach((x) => { const l = s[s.length - 1]; if (l && x.start - l.b < 0.6) l.b = Math.max(l.b, x.end); else s.push({ a: x.start, b: x.end }); }); return s; })();
const speech = (t: number) => SEGS.reduce((m, s) => Math.max(m, Math.min(prog(t, s.a - 0.2, s.a + 0.1), 1 - prog(t, s.b + 0.05, s.b + 0.4))), 0);

export const M6Sound: React.FC<{ music: boolean }> = ({ music }) => (
  <>
    <Audio src={staticFile("m6/voice.mp3")} volume={1} />
    {music ? <Audio src={staticFile("m6/music.mp3")} volume={(f) => { const t = f / FPS; return Math.max(0, (0.075 - 0.04 * speech(t)) * Math.min(1, t / 1.0) * Math.min(1, (END - t) / 2.5)); }} /> : null}
    {CUES.map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);

export const M6_TOTAL = TOTAL;
export const M6Video: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, #FFF8E0 0, ${C.bg} 62%)` }} />
      <Sc i={0} t={t}>{S1(t)}</Sc>
      <Sc i={1} t={t}>{S2(t)}</Sc>
      <Sc i={2} t={t}>{S3(t)}</Sc>
      <Sc i={3} t={t}>{S4(t)}</Sc>
      <Sc i={4} t={t}>{S5(t)}</Sc>
      <Sc i={5} t={t}>{S6(t)}</Sc>
      <Sc i={6} t={t}>{S7(t)}</Sc>
      <Sc i={7} t={t}>{S8(t)}</Sc>
      <Caption t={t} />
      <M6Sound music={MUSIC_ON} />
    </AbsoluteFill>
  );
};
export const MUSIC_ON = true;
