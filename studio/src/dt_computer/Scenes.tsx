import React from "react";
import { Img, staticFile } from "remotion";
import { C, K, LS, NX, Q, W, clamp, eb, eio, eo, lerp, prog } from "./common";
import { Arrow, Pop, Sc, Sketch, T } from "./Parts";

/* "How does a computer work?" reel (1080x1920). Every picture lands on a spoken word (K = word start - 0.15 s). */
const RED = "#FF6B6B";
const BLUE = "#9AD0FF";
const F = (id: string) => LS(id) - 0.25;
const A = (id: string, w: string, n = 1, snd: string | null = null, vol = 0.14) => {
  const v = K(id, w, n);
  if (snd) Q(v + 0.15, snd, vol);
  return v;
};
const mix = lerp;

/* ---------- drawn icons ---------- */
const Svg: React.FC<{ w: number; h: number; vb: string; children: React.ReactNode }> = ({ w, h, vb, children }) => (
  <svg width={w} height={h} viewBox={vb} style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IKeyboard: React.FC<{ w?: number }> = ({ w = 260 }) => (
  <Svg w={w} h={w * 0.55} vb="0 0 200 110">
    <rect x={6} y={10} width={188} height={90} rx={14} fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={6} />
    {[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => (r === 2 && c > 1 && c < 6) ? null : <rect key={`${r}${c}`} x={20 + c * 21} y={24 + r * 22} width={14} height={14} rx={3} fill={C.mint} opacity={0.75} />))}
    <rect x={62} y={68} width={76} height={14} rx={3} fill={C.mint} opacity={0.75} />
  </Svg>
);
const IScreen: React.FC<{ w?: number }> = ({ w = 260 }) => (
  <Svg w={w} h={w * 0.8} vb="0 0 200 160">
    <rect x={10} y={8} width={180} height={112} rx={12} fill="rgba(124,255,178,0.1)" stroke={C.ink} strokeWidth={7} />
    <path d="M80 120 V146 M120 120 V146 M60 148 H140" stroke={C.ink} strokeWidth={7} />
    <path d="M44 84 L74 58 L102 76 L146 36" stroke={C.mint} strokeWidth={8} />
  </Svg>
);
const IDrive: React.FC<{ w?: number }> = ({ w = 220 }) => (
  <Svg w={w} h={w * 0.6} vb="0 0 200 120">
    <rect x={8} y={14} width={184} height={92} rx={14} fill="rgba(227,176,75,0.12)" stroke={C.copper} strokeWidth={7} />
    <path d="M30 82 H110" stroke={C.copper} strokeWidth={7} />
    <circle cx={160} cy={82} r={8} fill={C.mint} />
  </Svg>
);
const IPhone: React.FC<{ w?: number }> = ({ w = 150 }) => (
  <Svg w={w} h={w * 1.8} vb="0 0 100 180">
    <rect x={10} y={6} width={80} height={168} rx={16} fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={6} />
    <rect x={30} y={46} width={18} height={18} rx={4} fill={C.mint} /><rect x={52} y={46} width={18} height={18} rx={4} fill={C.copper} />
    <rect x={30} y={68} width={18} height={18} rx={4} fill={C.copper} /><rect x={52} y={68} width={18} height={18} rx={4} fill={C.mint} />
    <path d="M38 22 H62" stroke={C.ink} strokeWidth={5} />
  </Svg>
);
const ILaptop: React.FC<{ w?: number }> = ({ w = 300 }) => (
  <Svg w={w} h={w * 0.62} vb="0 0 200 124">
    <rect x={30} y={8} width={140} height={86} rx={10} fill="rgba(124,255,178,0.1)" stroke={C.ink} strokeWidth={6} />
    <path d="M8 108 H192 L180 94 H20 Z" fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={6} />
    <rect x={56} y={30} width={26} height={26} rx={4} fill={C.mint} /><rect x={88} y={30} width={26} height={26} rx={4} fill={C.copper} />
    <rect x={120} y={30} width={26} height={26} rx={4} fill={C.mint} />
  </Svg>
);
const IBolt: React.FC<{ w?: number }> = ({ w = 150 }) => (
  <Svg w={w} h={w} vb="0 0 150 150"><path d="M88 8 L38 84 H72 L58 142 L112 62 H78 Z" fill="rgba(255,138,61,0.25)" stroke={C.orange} strokeWidth={8} /></Svg>
);
const Cross: React.FC<{ w?: number }> = ({ w = 90 }) => (
  <Svg w={w} h={w} vb="0 0 150 150"><circle cx={75} cy={75} r={62} fill="rgba(255,107,107,0.15)" stroke={RED} strokeWidth={9} /><path d="M46 46 L104 104 M104 46 L46 104" stroke={RED} strokeWidth={14} /></Svg>
);
const Check: React.FC<{ w?: number }> = ({ w = 80 }) => (
  <Svg w={w} h={w} vb="0 0 150 150"><circle cx={75} cy={75} r={62} fill="rgba(124,255,178,0.15)" stroke={C.mint} strokeWidth={9} /><path d="M42 78 L67 102 L110 52" stroke={C.mint} strokeWidth={14} /></Svg>
);

/* ---------- building blocks ---------- */
const Head: React.FC<{ t: number; at: number; text: string; sub?: string; color?: string; out?: number }> = ({ t, at, text, sub, color = C.ink, out }) => (
  <Pop t={t} at={at} x={60} y={215} w={960} out={out} dy={-26}>
    <T size={88} color={color} style={{ textAlign: "center" }}>{text}</T>
    {sub && <T size={34} font="mono" color={C.mint} style={{ textAlign: "center", marginTop: 12, letterSpacing: 2 }}>{sub}</T>}
  </Pop>
);
const Lbl: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; color?: string; size?: number; out?: number }> = ({ t, at, x, y, w, text, color = C.mint, size = 46, out }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} out={out} dy={12}>
    <T size={size} color={color} font="hand" style={{ textAlign: "center" }}>{text}</T>
  </Pop>
);
const Box: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; label: string; sub?: string; color?: string; fs?: number; out?: number; children?: React.ReactNode }> = ({ t, at, x, y, w, h, label, sub, color = C.mint, fs = 56, out, children }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h} out={out}>
    <Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.88)" />
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
      {children}
      <T size={fs} color={color}>{label}</T>
      {sub && <T size={26} font="mono" color={C.grey}>{sub}</T>}
    </div>
  </Pop>
);
/** the CORE chip: square with pins and a label */
const Chip: React.FC<{ t: number; at: number; x: number; y: number; s: number; label?: string; color?: string; glow?: number; out?: number; sub?: string }> = ({ t, at, x, y, s, label = "CORE", color = C.copper, glow = 0, out, sub }) => {
  const pins = [0.2, 0.4, 0.6, 0.8];
  const pad = 26;
  return (
    <Pop t={t} at={at} x={x - pad} y={y - pad} w={s + pad * 2} h={s + pad * 2} out={out}>
      <svg width={s + pad * 2} height={s + pad * 2} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }} fill="none" strokeLinecap="round">
        <g stroke={color} strokeWidth={8}>
          {pins.map((p, i) => (
            <g key={i}>
              <path d={`M${pad + s * p} ${pad - 2} V4`} /><path d={`M${pad + s * p} ${pad + s + 2} V${s + pad * 2 - 4}`} />
              <path d={`M${pad - 2} ${pad + s * p} H4`} /><path d={`M${pad + s + 2} ${pad + s * p} H${s + pad * 2 - 4}`} />
            </g>
          ))}
        </g>
        <rect x={pad} y={pad} width={s} height={s} rx={22} stroke={glow > 0 ? C.mint : color} strokeWidth={9} fill={`rgba(${glow > 0 ? "124,255,178" : "227,176,75"},${0.1 + 0.25 * glow})`} />
      </svg>
      <div style={{ position: "absolute", left: pad, top: pad, width: s, height: s, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <T size={Math.round(s * 0.24)} color={glow > 0 ? C.mint : color}>{label}</T>
        {sub && <T size={Math.max(22, Math.round(s * 0.09))} font="mono" color={C.grey}>{sub}</T>}
      </div>
    </Pop>
  );
};
const Task: React.FC<{ t: number; at: number; x: number; y: number; n: string | number; color?: string; w?: number; h?: number; out?: number; done?: boolean; dim?: boolean }> = ({ t, at, x, y, n, color = C.copper, w = 130, h = 92, out, done, dim }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h} out={out} dy={14} style={{ opacity: dim ? 0.55 : 1 }}>
    <Sketch w={w} h={h} color={done ? C.mint : color} fill="rgba(7,38,28,0.9)" sw={5} r={18} />
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <T size={44} font="mono" color={done ? C.mint : C.ink}>{done ? "✓" : typeof n === "number" ? "T" : ""}{n}</T>
    </div>
  </Pop>
);
/** square wave (clock). speed = periods per second, per = number of periods across the width */
const Wave: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; per: number; speed: number; color?: string; out?: number }> = ({ t, at, x, y, w, h, per, speed, color = C.mint, out }) => {
  const pw = w / per;
  const off = ((t * speed) % 1) * pw;
  let d = "";
  for (let i = -1; i <= per + 1; i++) {
    const x0 = i * pw - off;
    d += `${i === -1 ? "M" : "L"}${x0} ${h} L${x0} 0 L${x0 + pw / 2} 0 L${x0 + pw / 2} ${h} `;
  }
  return (
    <Pop t={t} at={at} x={x} y={y} w={w} h={h + 10} out={out} dy={10}>
      <svg width={w} height={h + 10} style={{ position: "absolute", left: 0, top: 0, overflow: "hidden" }} viewBox={`0 -5 ${w} ${h + 10}`}>
        <path d={d} stroke={color} strokeWidth={7} fill="none" strokeLinejoin="round" />
      </svg>
    </Pop>
  );
};
const Hr: React.FC<{ c?: string }> = ({ c = C.mint }) => <div style={{ width: 120, height: 5, background: c, borderRadius: 3 }} />;

/* ============ cue times (all from words.json) ============ */
// c01
const c01 = { simplest: A("c01", "simplest", 1, "cp_clock"), core: A("c01", "core", 1, "cp_core", 0.2), task: A("c01", "task", 1, "cp_stack") };
// c02
const c02 = {
  input: A("c02", "input", 1, "cp_fetch"), kb: A("c02", "keyboard", 1), instr: A("c02", "instructions", 1, "cp_decode"),
  s1: A("c02", "step", 1, "cp_clock", 0.1), s2: A("c02", "step", 2, "cp_clock", 0.1), result: A("c02", "result", 1, "cp_calc"),
  output: A("c02", "output", 1, "cp_done", 0.12), screen: A("c02", "screen", 1),
};
// c03 (the TTS says "called registers" but the ASR dropped them: times set by hand from the voice energy at 25.4-26.0)
const c03 = {
  control: A("c03", "control", 1, "cp_decode"), instruction: A("c03", "instruction", 1, "cp_fetch"), alu: A("c03", "alu", 1, "cp_calc"),
  math: A("c03", "math", 1), numbers: A("c03", "numbers", 1, "cp_stack"), tiny: A("c03", "tiny", 1), slots: A("c03", "slots", 1),
  reg: (() => { Q(25.55 + 0.15, "cp_stack", 0.14); return 25.55; })(),
};
// c04
const c04 = {
  two: A("c04", "two", 1, "cp_stack"), first: A("c04", "first", 1, "cp_calc", 0.1), second: A("c04", "second", 1, "cp_fetch"), three: A("c04", "three", 1, "cp_stack"),
  four: A("c04", "four", 1, "cp_stack"), waits: A("c04", "waits", 1, "cp_alert", 0.12),
};
// c05
const c05 = {
  problem: A("c05", "problem", 1, "cp_alert", 0.16), stay: A("c05", "stay", 1), one: A("c05", "one", 1), time: A("c05", "time", 1), memory: A("c05", "memory", 1, "cp_core", 0.16),
  ram: A("c05", "ram", 1), tasks: A("c05", "tasks", 2, "cp_stack"), data: A("c05", "data", 1, "cp_fetch"),
};
// c06
const c06 = { files: A("c06", "files", 1, "cp_stack"), storage: A("c06", "storage", 1, "cp_fetch"), drive: A("c06", "drive", 1), loaded: A("c06", "loaded", 1, "cp_fetch", 0.16), ram: A("c06", "ram", 1, "cp_done", 0.1) };
// c07
const c07 = {
  clock1: A("c07", "clock", 1, "cp_core", 0.16), tick: A("c07", "tick", 1, "cp_clock", 0.16), ticks: A("c07", "ticks", 1, "cp_clock", 0.12),
  hertz: A("c07", "hertz", 1, "cp_calc"), giga: A("c07", "gigahertz", 1, "cp_core", 0.16), billion: A("c07", "billion", 1, "cp_fetch"), second: A("c07", "second", 1),
};
// c08
const c08 = { raise: A("c08", "raise", 1, "cp_fetch"), speed: A("c08", "speed", 1), ticks: A("c08", "ticks", 1, "cp_clock", 0.12), work: A("c08", "work", 1, "cp_calc"), done: A("c08", "done", 1, "cp_done", 0.1) };
// c09
const c09 = { fast: A("c09", "fast", 1, "cp_clock", 0.12), coming: A("c09", "coming", 1, "cp_stack"), longer: A("c09", "longer", 1, "cp_alert", 0.16), ramw: A("c09", "ram", 1) };
// c10
const c10 = { forever: A("c10", "forever", 1, "cp_alert", 0.14), faster: A("c10", "faster", 1, "cp_clock", 0.12), power: A("c10", "power", 1, "cp_calc"), hotter: A("c10", "hotter", 1, "cp_alert", 0.16) };
// c11
const c11 = { faster: A("c11", "faster", 1), second: A("c11", "second", 1, "cp_core", 0.2), tasks: A("c11", "tasks", 1, "cp_stack"), same: A("c11", "same", 1, "cp_done", 0.1) };
// c12
const c12 = { two: A("c12", "two", 1, "cp_core", 0.14), four: A("c12", "four", 1, "cp_core", 0.18), takes: A("c12", "takes", 1, "cp_fetch"), shorter: A("c12", "shorter", 1, "cp_done", 0.12) };
// c13
const c13 = {
  phones: A("c13", "phones", 1, "cp_stack"), computers: A("c13", "computers", 1, "cp_stack"), many: A("c13", "many", 1, "cp_core", 0.16),
  pi: A("c13", "pi", 1, "cp_fetch"), four: A("c13", "four", 1, "cp_core", 0.16), ghz: A("c13", "2", 1, "cp_clock", 0.12),
};
// c14
const c14 = { work: A("c14", "work", 1, "cp_stack"), split: A("c14", "split", 1, "cp_decode", 0.16), tasks: A("c14", "tasks", 1, "cp_done", 0.12) };
// c15
const c15 = {
  input: A("c15", "input", 1, "cp_fetch"), core: A("c15", "core", 1, "cp_core", 0.16), ram: A("c15", "ram", 1, "cp_stack"), storage: A("c15", "storage", 1, "cp_stack"),
  output: A("c15", "output", 1, "cp_done", 0.12), clock: A("c15", "clock", 1, "cp_clock", 0.16),
};
// c16
const c16 = { computer: A("c16", "computer", 1, "cp_done", 0.14), subscribe: A("c16", "subscribe", 1, "cp_core", 0.14) };

/* ============ scenes ============ */
const S01: React.FC<{ t: number }> = ({ t }) => {
  const chip = prog(t, c01.core, c01.core + 1.2);
  return (
    <Sc t={t} from={0} to={NX("c01")}>
      <Head t={t} at={0.1} text="How does a computer work?" />
      <Pop t={t} at={c01.simplest} x={60} y={560} w={960}><T size={44} font="mono" color={C.mint} style={{ textAlign: "center", letterSpacing: 2 }}>THE SIMPLEST COMPUTER</T></Pop>
      <Chip t={t} at={c01.core} x={360} y={900} s={360} glow={chip > 0.6 ? 1 : 0} sub="1 core" />
      <Task t={t} at={c01.task} x={475} y={700} n={1} w={130} h={92} />
      <Arrow t={t} at={c01.task + 0.3} x1={540} y1={800} x2={540} y2={880} color={C.copper} />
      <Lbl t={t} at={c01.core + 0.2} x={60} y={1380} w={960} text="one core, one task" color={C.ink} size={64} />
    </Sc>
  );
};

const S02: React.FC<{ t: number }> = ({ t }) => {
  const r = prog(t, c02.result, c02.result + 0.9);
  const lit = (a: number) => (t >= a ? 1 : 0);
  return (
    <Sc t={t} from={F("c02")} to={NX("c02")}>
      <Box t={t} at={c02.input} x={290} y={250} w={500} h={300} label="INPUT" sub="keyboard" color={BLUE} fs={64}><IKeyboard w={240} /></Box>
      <Arrow t={t} at={c02.input + 0.5} x1={540} y1={560} x2={540} y2={720} color={BLUE} />
      <Chip t={t} at={F("c02") + 0.1} x={390} y={760} s={300} glow={lit(c02.instr)} />
      {/* instruction list */}
      <Pop t={t} at={c02.instr} x={60} y={790} w={280}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[1, 2, 3].map((n) => (
            <div key={n} style={{ opacity: t >= (n === 1 ? c02.instr : n === 2 ? c02.s1 : c02.s2) ? 1 : 0.35 }}>
              <T size={34} font="mono" color={t >= (n === 1 ? c02.instr : n === 2 ? c02.s1 : c02.s2) ? C.mint : C.grey}>{n}. step</T>
            </div>
          ))}
        </div>
      </Pop>
      <Lbl t={t} at={c02.instr} x={60} y={730} w={300} text="instructions" color={C.copper} size={40} />
      <Arrow t={t} at={c02.result} x1={540} y1={1110} x2={540} y2={1290} color={C.mint} />
      {r > 0 && r < 1 && <div style={{ position: "absolute", left: 540 - 22, top: mix(1110, 1290, eio(r)) - 22, width: 44, height: 44, borderRadius: 22, background: C.mint, boxShadow: `0 0 30px ${C.mint}` }} />}
      <Box t={t} at={c02.output} x={290} y={1320} w={500} h={270} label="OUTPUT" sub="screen" color={C.mint} fs={64}><IScreen w={170} /></Box>
    </Sc>
  );
};

const S03: React.FC<{ t: number }> = ({ t }) => {
  const slotsN = Math.floor(clamp((t - c03.tiny) / (c03.slots - c03.tiny + 0.2)) * 5 + (t >= c03.tiny ? 1 : 0));
  return (
    <Sc t={t} from={F("c03")} to={NX("c03")}>
      <Pop t={t} at={F("c03") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.copper} style={{ textAlign: "center" }}>INSIDE THE CORE</T></Pop>
      <Pop t={t} at={F("c03") + 0.1} x={80} y={340} w={920} h={1230}><Sketch w={920} h={1230} color={C.copper} dash fill="rgba(227,176,75,0.05)" sw={6} /></Pop>
      <Box t={t} at={c03.control} x={150} y={420} w={780} h={250} label="CONTROL UNIT" sub="reads each instruction" color={C.orange} fs={64} />
      <Pop t={t} at={c03.instruction} x={380} y={690} w={320} dy={-30}>
        <div style={{ border: `4px solid ${C.copper}`, borderRadius: 14, background: C.bg, padding: "6px 0", textAlign: "center" }}><T size={34} font="mono" color={C.ink}>instruction</T></div>
      </Pop>
      <Arrow t={t} at={c03.alu - 0.1} x1={540} y1={730} x2={540} y2={810} color={C.orange} />
      <Box t={t} at={c03.alu} x={150} y={830} w={780} h={260} label="ALU" sub="does the math" color={C.mint} fs={78} />
      <Arrow t={t} at={c03.numbers} x1={540} y1={1100} x2={540} y2={1190} color={C.mint} />
      <Pop t={t} at={c03.tiny - 0.1} x={150} y={1200} w={780} h={300}>
        <Sketch w={780} h={300} color={BLUE} fill="rgba(7,38,28,0.88)" />
        <div style={{ position: "absolute", left: 40, top: 150, display: "flex", gap: 20 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ width: 110, height: 90, borderRadius: 12, border: `4px solid ${BLUE}`, background: i < slotsN ? "rgba(154,208,255,0.3)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {i < slotsN && <T size={36} font="mono" color={C.ink}>{[2, 3, 5, 0, 7][i]}</T>}
            </div>
          ))}
        </div>
        {t >= c03.reg && <div style={{ position: "absolute", left: 0, top: 24, width: 780, textAlign: "center" }}><T size={60} color={BLUE}>REGISTERS</T></div>}
      </Pop>
      <Lbl t={t} at={c03.numbers} x={150} y={1520} w={780} text="numbers held in tiny slots" color={C.grey} size={36} />
    </Sc>
  );
};

const S04: React.FC<{ t: number }> = ({ t }) => {
  const X0 = 560;
  const run = (t < c04.second ? 1 : t < c04.three + 3 ? 2 : 2);
  const t1done = t >= c04.first + 0.9;
  const t1 = t >= c04.second ? 1 : 0;
  const pos = (i: number) => X0 - i * 150 + (i >= 1 ? 150 * eo(prog(t, c04.second, c04.second + 0.5)) : 0);
  const waitOn = t >= c04.waits;
  return (
    <Sc t={t} from={F("c04")} to={NX("c04")}>
      <Pop t={t} at={F("c04") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>MORE TASKS</T></Pop>
      <Chip t={t} at={F("c04") + 0.1} x={730} y={810} s={240} glow={run ? 1 : 0} sub={t < c04.second ? "T1" : "T2"} />
      {/* queue left of the core */}
      <Task t={t} at={c04.two} x={X0} y={850} n={1} done={t1done} out={c04.second} />
      <Task t={t} at={c04.two + 0.25} x={pos(1)} y={850} n={2} color={C.copper} dim={false} />
      <Task t={t} at={c04.three} x={pos(2)} y={850} n={3} dim={waitOn} />
      <Task t={t} at={c04.four} x={pos(3)} y={850} n={4} dim={waitOn} />
      <Arrow t={t} at={c04.two + 0.5} x1={X0 + 140} y1={896} x2={700} y2={896} color={C.copper} sw={5} />
      <Pop t={t} at={c04.first + 0.9} x={60} y={640} w={960} dy={10}><T size={44} font="mono" color={C.mint} style={{ textAlign: "center" }}>{t < c04.second ? "T1 finished ✓" : ""}</T></Pop>
      {waitOn && (
        <Pop t={t} at={c04.waits} x={60} y={1080} w={960}>
          <T size={72} color={RED} style={{ textAlign: "center" }}>each task waits</T>
          <T size={34} font="mono" color={C.grey} style={{ textAlign: "center", marginTop: 10 }}>for the one before it</T>
        </Pop>
      )}
      <Lbl t={t} at={c04.three} x={60} y={1260} w={960} text="one after another" color={C.copper} size={52} />
    </Sc>
  );
};

const S05: React.FC<{ t: number }> = ({ t }) => {
  const ramOn = t >= c05.memory;
  return (
    <Sc t={t} from={F("c05")} to={NX("c05")}>
      <Pop t={t} at={c05.problem} x={60} y={215} w={960} dy={-20}><T size={92} color={RED} style={{ textAlign: "center" }}>PROBLEM #1</T></Pop>
      <Chip t={t} at={F("c05") + 0.1} x={90} y={760} s={250} glow={1} sub="1 at a time" />
      {!ramOn && [0, 1, 2].map((i) => <Task key={i} t={t} at={c05.stay + i * 0.2} x={410 + i * 0} y={650 + i * 130} n={i + 2} out={c05.memory} />)}
      <Pop t={t} at={c05.stay} x={60} y={1190} w={960}><T size={58} color={C.ink} style={{ textAlign: "center" }}>where do the waiting tasks stay?</T></Pop>
      <Pop t={t} at={c05.stay + 0.1} x={620} y={560} dy={0} out={c05.memory}><T size={200} color={RED}>?</T></Pop>
      <Box t={t} at={c05.memory} x={500} y={560} w={500} h={560} label="RAM" sub="main memory" color={C.mint} fs={86} />
      {ramOn && [0, 1, 2].map((i) => <Task key={i} t={t} at={c05.tasks + i * 0.2} x={560 + (i % 2) * 190} y={820 + Math.floor(i / 2) * 120} n={i + 2} w={150} />)}
      <Arrow t={t} at={c05.ram} x1={400} y1={880} x2={490} y2={880} color={C.mint} sw={6} />
      <Lbl t={t} at={c05.data} x={500} y={1130} w={500} text="tasks + their data" color={C.grey} size={38} />
    </Sc>
  );
};

const S06: React.FC<{ t: number }> = ({ t }) => {
  const p = eio(prog(t, c06.loaded, c06.loaded + 0.9));
  return (
    <Sc t={t} from={F("c06")} to={NX("c06")}>
      <Pop t={t} at={F("c06") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>STORAGE → RAM</T></Pop>
      <Box t={t} at={c06.storage} x={60} y={640} w={420} h={400} label="STORAGE" sub="programs and files" color={C.copper} fs={56}><IDrive w={190} /></Box>
      <Box t={t} at={c06.ram - 0.1} x={600} y={640} w={420} h={400} label="RAM" sub="used right now" color={C.mint} fs={74} />
      <Task t={t} at={c06.files} x={180} y={1100} n="app" w={150} out={c06.loaded + 0.8} />
      <Task t={t} at={c06.files + 0.2} x={330} y={1100} n="file" w={150} out={c06.loaded + 0.8} />
      {t >= c06.loaded && t < c06.loaded + 1.4 && (
        <>
          <div style={{ position: "absolute", left: mix(180, 640, p), top: 1100 - 140 * Math.sin(p * Math.PI) * 0.2, opacity: 1 - prog(t, c06.loaded + 0.8, c06.loaded + 1.3) }}><Task t={t} at={0} x={0} y={0} n="app" w={150} /></div>
        </>
      )}
      <Arrow t={t} at={c06.loaded - 0.1} x1={490} y1={840} x2={590} y2={840} color={C.mint} sw={7} />
      {t >= c06.loaded + 0.8 && (<><Task t={t} at={c06.loaded + 0.8} x={660} y={1100} n="app" w={150} /><Task t={t} at={c06.loaded + 0.95} x={830} y={1100} n="file" w={150} /></>)}
      <Lbl t={t} at={c06.loaded} x={60} y={1330} w={960} text="loaded into RAM when needed" color={C.mint} size={56} />
    </Sc>
  );
};

const S07: React.FC<{ t: number }> = ({ t }) => {
  const big = eio(prog(t, c07.billion, c07.billion + 1.2));
  const n = Math.floor(big * 1_000_000_000);
  const tickOn = (Math.floor((t - c07.tick) * 2.4) % 2 === 0);
  return (
    <Sc t={t} from={F("c07")} to={NX("c07")}>
      <Pop t={t} at={F("c07") + 0.1} x={60} y={215} w={960} dy={-20}><T size={92} color={C.orange} style={{ textAlign: "center" }}>THE CLOCK</T></Pop>
      <Chip t={t} at={F("c07") + 0.1} x={410} y={1130} s={260} glow={t >= c07.ticks && tickOn ? 1 : 0} sub="works on ticks" />
      <Wave t={t} at={c07.clock1} x={90} y={470} w={900} h={170} per={6} speed={1.2} color={C.orange} />
      <Lbl t={t} at={c07.clock1} x={90} y={400} w={900} text="a steady tick" color={C.orange} size={44} />
      <Arrow t={t} at={c07.ticks} x1={540} y1={660} x2={540} y2={730} color={C.orange} sw={7} />
      <Arrow t={t} at={c07.billion} x1={540} y1={1010} x2={540} y2={1090} color={C.orange} sw={7} />
      <Pop t={t} at={c07.hertz} x={60} y={740} w={460}><T size={56} font="mono" color={C.ink}>Hz = ticks</T><T size={40} font="mono" color={C.grey}>per second</T></Pop>
      <Pop t={t} at={c07.giga} x={560} y={740} w={460}><T size={86} color={C.mint}>1 GHz</T></Pop>
      {t >= c07.billion && (
        <Pop t={t} at={c07.billion} x={60} y={900} w={960} dy={6}>
          <T size={74} font="mono" color={C.copper} style={{ textAlign: "center" }}>{n.toLocaleString("en-US")}</T>
          <T size={38} font="mono" color={C.grey} style={{ textAlign: "center" }}>ticks every second</T>
        </Pop>
      )}
    </Sc>
  );
};

const S08: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("c08")} to={NX("c08")}>
    <Pop t={t} at={F("c08") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>RAISE THE CLOCK SPEED</T></Pop>
    <Lbl t={t} at={F("c08") + 0.2} x={90} y={440} w={900} text="slower clock" color={C.grey} size={44} />
    <Wave t={t} at={F("c08") + 0.2} x={90} y={510} w={900} h={130} per={3} speed={0.8} color={C.grey} />
    <Arrow t={t} at={c08.raise} x1={540} y1={690} x2={540} y2={800} color={C.orange} sw={8} />
    <Lbl t={t} at={c08.speed} x={90} y={830} w={900} text="faster clock" color={C.orange} size={52} />
    <Wave t={t} at={c08.speed} x={90} y={910} w={900} h={130} per={9} speed={1.6} color={C.orange} />
    <Pop t={t} at={c08.ticks} x={60} y={1120} w={960}><T size={60} color={C.ink} style={{ textAlign: "center" }}>more ticks per second</T></Pop>
    <Pop t={t} at={c08.work} x={60} y={1260} w={960}><T size={78} color={C.mint} style={{ textAlign: "center" }}>= more work done</T></Pop>
    <Pop t={t} at={c08.done} x={440} y={1420} dy={6}><Check w={110} /></Pop>
  </Sc>
);

const S09: React.FC<{ t: number }> = ({ t }) => {
  const n = t < c09.coming ? 0 : Math.min(14, Math.floor((t - c09.coming) / 0.36) + 1);
  const cols = 4;
  return (
    <Sc t={t} from={F("c09")} to={NX("c09")}>
      <Pop t={t} at={F("c09") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>KEEP ADDING TASKS</T></Pop>
      <Chip t={t} at={F("c09") + 0.1} x={110} y={420} s={240} glow={t >= c09.fast ? 1 : 0} sub="fast clock" />
      <Wave t={t} at={c09.fast} x={420} y={470} w={560} h={110} per={7} speed={1.8} color={C.orange} />
      <Box t={t} at={F("c09") + 0.3} x={90} y={780} w={900} h={640} label="" color={C.mint} fs={44} />
      <Lbl t={t} at={F("c09") + 0.4} x={90} y={800} w={900} text="RAM · waiting list" color={C.mint} size={44} />
      {Array.from({ length: n }, (_, i) => (
        <Task key={i} t={t} at={c09.coming + i * 0.36} x={130 + (i % cols) * 215} y={930 + Math.floor(i / cols) * 130} n={i + 2} w={180} />
      ))}
      <Pop t={t} at={c09.longer} x={60} y={1470} w={960}><T size={70} color={RED} style={{ textAlign: "center" }}>the list gets longer</T></Pop>
    </Sc>
  );
};

const S10: React.FC<{ t: number }> = ({ t }) => {
  const heat = eo(prog(t, c10.hotter, c10.hotter + 1.2));
  return (
    <Sc t={t} from={F("c10")} to={NX("c10")}>
      <Pop t={t} at={F("c10") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>NOT FOREVER</T></Pop>
      <Pop t={t} at={c10.forever} x={800} y={330} dy={8}><Cross w={110} /></Pop>
      <Lbl t={t} at={F("c10") + 0.3} x={60} y={350} w={740} text="keep raising the clock?" color={C.grey} size={46} />
      <Wave t={t} at={F("c10") + 0.3} x={90} y={470} w={900} h={120} per={5 + Math.round(prog(t, c10.faster, c10.hotter) * 8)} speed={1.4 + prog(t, c10.faster, c10.hotter) * 2} color={C.orange} />
      <Arrow t={t} at={c10.faster} x1={540} y1={650} x2={540} y2={760} color={C.orange} sw={8} />
      <Pop t={t} at={c10.faster} x={60} y={780} w={960}><T size={60} color={C.orange} style={{ textAlign: "center" }}>faster clock</T></Pop>
      <Pop t={t} at={c10.power} x={140} y={900} w={300}><div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}><IBolt w={190} /><T size={54} color={C.orange}>more power</T></div></Pop>
      <Pop t={t} at={c10.hotter} x={600} y={900} w={340}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <svg width={150} height={300} viewBox="0 0 150 300" style={{ filter: "url(#wob)" }}>
            <rect x={55} y={10} width={40} height={200} rx={20} stroke={C.ink} strokeWidth={7} fill="none" />
            <circle cx={75} cy={240} r={42} stroke={C.ink} strokeWidth={7} fill="rgba(255,107,107,0.35)" />
            <rect x={63} y={mix(190, 40, heat)} width={24} height={mix(60, 210, heat)} rx={10} fill={RED} />
          </svg>
          <T size={54} color={RED}>hotter</T>
        </div>
      </Pop>
      <Pop t={t} at={c10.hotter + 0.3} x={60} y={1330} w={960}><T size={44} font="mono" color={C.grey} style={{ textAlign: "center" }}>higher clock = more power and heat</T></Pop>
    </Sc>
  );
};

const S11: React.FC<{ t: number }> = ({ t }) => {
  const two = t >= c11.second;
  return (
    <Sc t={t} from={F("c11")} to={NX("c11")}>
      <Pop t={t} at={F("c11") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>TRY SOMETHING DIFFERENT</T></Pop>
      <Chip t={t} at={F("c11") + 0.1} x={two ? 110 : 390} y={700} s={two ? 330 : 300} glow={t >= c11.tasks ? 1 : 0} label="CORE" sub={two ? "#1" : "1 faster core"} />
      {!two && <Pop t={t} at={c11.faster} x={780} y={620} dy={6}><Cross w={110} /></Pop>}
      {two && <Chip t={t} at={c11.second} x={640} y={700} s={330} glow={t >= c11.tasks ? 1 : 0} label="CORE" sub="#2" color={C.mint} />}
      {two && <Task t={t} at={c11.tasks} x={235} y={1130} n={1} w={140} />}
      {two && <Task t={t} at={c11.tasks + 0.25} x={765} y={1130} n={2} w={140} color={C.mint} />}
      {two && <Arrow t={t} at={c11.tasks} x1={305} y1={1120} x2={305} y2={1060} color={C.copper} sw={5} />}
      {two && <Arrow t={t} at={c11.tasks + 0.25} x1={835} y1={1120} x2={835} y2={1060} color={C.mint} sw={5} />}
      {two && <Pop t={t} at={c11.same} x={60} y={1330} w={960}><T size={76} color={C.mint} style={{ textAlign: "center" }}>at the same time</T></Pop>}
    </Sc>
  );
};

const S12: React.FC<{ t: number }> = ({ t }) => {
  const four = t >= c12.four;
  const left = t < c12.takes ? 8 : Math.max(2, 8 - Math.floor((t - c12.takes) / 0.45) - 1);
  const pos4 = [[100, 470], [380, 470], [100, 770], [380, 770]];
  const pos2 = [[100, 620], [380, 620]];
  return (
    <Sc t={t} from={F("c12")} to={NX("c12")}>
      <Pop t={t} at={F("c12") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>MORE CORES</T></Pop>
      {(four ? pos4 : pos2).map(([x, y], i) => (
        <Chip key={`${four}${i}`} t={t} at={i < 2 && !four ? c12.two + i * 0.15 : four ? c12.four + i * 0.12 : c12.two} x={x} y={y} s={210} label="CORE" sub={`#${i + 1}`} color={i % 2 ? C.mint : C.copper} glow={t >= c12.takes ? 1 : 0} />
      ))}
      <Box t={t} at={F("c12") + 0.3} x={730} y={440} w={290} h={770} label="" color={C.mint} fs={50} />
      <Lbl t={t} at={F("c12") + 0.3} x={730} y={370} w={290} text="waiting list" color={C.mint} size={44} />
      {Array.from({ length: left }, (_, i) => <Task key={i} t={t} at={F("c12") + 0.5 + i * 0.06} x={780} y={480 + i * 82} n={i + 1} w={190} h={68} />)}
      <Arrow t={t} at={c12.takes} x1={724} y1={700} x2={650} y2={640} color={C.mint} sw={6} />
      <Pop t={t} at={c12.takes} x={60} y={1260} w={960}><T size={56} color={C.ink} style={{ textAlign: "center" }}>each core takes a task</T></Pop>
      <Pop t={t} at={c12.shorter} x={60} y={1370} w={960}><T size={76} color={C.mint} style={{ textAlign: "center" }}>the list gets shorter</T></Pop>
    </Sc>
  );
};

const S13: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("c13")} to={NX("c13")}>
    <Pop t={t} at={F("c13") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>MANY CORES</T></Pop>
    <Pop t={t} at={c13.phones} x={150} y={360} w={200}><IPhone w={170} /></Pop>
    <Pop t={t} at={c13.computers} x={520} y={420} w={420}><ILaptop w={380} /></Pop>
    <Lbl t={t} at={c13.many} x={60} y={740} w={960} text="phones and computers have many cores" color={C.mint} size={48} />
    <Pop t={t} at={c13.pi} x={110} y={900} w={860} h={560}>
      <Sketch w={860} h={560} color={C.copper} fill="rgba(7,38,28,0.92)" />
      <div style={{ position: "absolute", left: 0, top: 30, width: 860, textAlign: "center" }}><T size={64} color={C.copper}>RASPBERRY PI 5</T></div>
      <div style={{ position: "absolute", left: 0, top: 150, width: 860, display: "flex", justifyContent: "center", gap: 28 }}>
        {[0, 1, 2, 3].map((i) => (
          t >= c13.four + i * 0.12 ? <div key={i} style={{ width: 150, height: 150, borderRadius: 20, border: `6px solid ${C.mint}`, background: "rgba(124,255,178,0.18)", display: "flex", alignItems: "center", justifyContent: "center" }}><T size={40} font="mono" color={C.mint}>core</T></div> : <div key={i} style={{ width: 150, height: 150 }} />
        ))}
      </div>
      {t >= c13.four && <div style={{ position: "absolute", left: 0, top: 340, width: 860, textAlign: "center" }}><T size={64} color={C.ink}>4 cores</T></div>}
      {t >= c13.ghz && <div style={{ position: "absolute", left: 0, top: 440, width: 860, textAlign: "center" }}><T size={64} color={C.orange}>2.4 GHz</T></div>}
    </Pop>
  </Sc>
);

const S14: React.FC<{ t: number }> = ({ t }) => {
  const sp = eio(prog(t, c14.split, c14.split + 0.9));
  const xs = [90, 330, 570, 810];
  return (
    <Sc t={t} from={F("c14")} to={NX("c14")}>
      <Pop t={t} at={F("c14") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>SPLIT THE WORK</T></Pop>
      {sp < 0.02 ? (
        <Pop t={t} at={c14.work} x={190} y={520} w={700} h={200}>
          <Sketch w={700} h={200} color={C.copper} fill="rgba(227,176,75,0.18)" />
          <div style={{ position: "absolute", left: 0, top: 0, width: 700, height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={72} color={C.copper}>ONE BIG JOB</T></div>
        </Pop>
      ) : xs.map((x, i) => (
        <div key={i} style={{ position: "absolute", left: mix(190 + i * 175, x, sp), top: mix(520, 560 + (i % 2) * 0, sp), width: mix(175, 190, sp), height: 200, borderRadius: 16, border: `6px solid ${i % 2 ? C.mint : C.copper}`, background: "rgba(7,38,28,0.9)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <T size={44} font="mono" color={C.ink}>part {i + 1}</T>
        </div>
      ))}
      {sp > 0.5 && xs.map((x, i) => <Arrow key={i} t={t} at={c14.split + 0.5} x1={x + 95} y1={780} x2={x + 95} y2={900} color={i % 2 ? C.mint : C.copper} sw={6} />)}
      {xs.map((x, i) => <Chip key={i} t={t} at={c14.split + 0.5 + i * 0.1} x={x + 5} y={920} s={180} label="CORE" sub={`#${i + 1}`} color={i % 2 ? C.mint : C.copper} glow={sp > 0.9 ? 1 : 0} />)}
      <Pop t={t} at={c14.tasks} x={60} y={1260} w={960}><T size={66} color={C.mint} style={{ textAlign: "center" }}>separate tasks = cores help most</T></Pop>
    </Sc>
  );
};

const S15: React.FC<{ t: number }> = ({ t }) => {
  const ring = prog(t, c15.clock, c15.clock + 0.8);
  return (
    <Sc t={t} from={F("c15")} to={NX("c15")}>
      <Pop t={t} at={F("c15") + 0.1} x={60} y={215} w={960} dy={-20}><T size={84} color={C.ink} style={{ textAlign: "center" }}>THE WHOLE COMPUTER</T></Pop>
      <Box t={t} at={c15.input} x={70} y={400} w={380} h={190} label="INPUT" color={BLUE} fs={60} />
      <Arrow t={t} at={c15.core - 0.1} x1={380} y1={600} x2={470} y2={720} color={BLUE} />
      <Chip t={t} at={c15.core} x={380} y={720} s={320} glow={1} />
      {ring > 0 && <div style={{ position: "absolute", left: 380 - 70, top: 720 - 70, width: 460, height: 460, borderRadius: 60, border: `6px dashed ${C.orange}`, opacity: ring, transform: `scale(${0.9 + 0.1 * ring})` }} />}
      <Box t={t} at={c15.ram} x={640} y={400} w={380} h={190} label="RAM" color={C.mint} fs={64} />
      <Arrow t={t} at={c15.ram + 0.3} x1={760} y1={600} x2={660} y2={720} color={C.mint} />
      <Box t={t} at={c15.storage} x={640} y={1170} w={380} h={190} label="STORAGE" color={C.copper} fs={54} />
      <Arrow t={t} at={c15.storage + 0.3} x1={900} y1={1160} x2={900} y2={610} color={C.copper} sw={6} />
      <Lbl t={t} at={c15.storage + 0.6} x={730} y={860} w={160} text="loads" color={C.copper} size={40} />
      <Box t={t} at={c15.output} x={70} y={1170} w={380} h={190} label="OUTPUT" color={C.mint} fs={60} />
      <Arrow t={t} at={c15.output - 0.2} x1={470} y1={1080} x2={330} y2={1160} color={C.mint} />
      <Pop t={t} at={c15.clock} x={60} y={1460} w={960}><T size={64} color={C.orange} style={{ textAlign: "center" }}>all in step with the clock</T></Pop>
    </Sc>
  );
};

const S16: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("c16")} to={NX("c16") + 5}>
    <Pop t={t} at={c16.computer} x={60} y={720} w={960} dy={-20}><T size={104} color={C.ink} style={{ textAlign: "center" }}>Which computer are you using right now?</T></Pop>
    <Pop t={t} at={c16.computer + 1.6} x={60} y={1120} w={960}><T size={60} font="mono" color={C.mint} style={{ textAlign: "center" }}>tell me in the comments</T></Pop>
    <Pop t={t} at={c16.subscribe} x={290} y={1290} w={500} h={150}>
      <Sketch w={500} h={150} color={C.copper} fill="rgba(227,176,75,0.2)" />
      <div style={{ position: "absolute", left: 0, top: 0, width: 500, height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={72} color={C.copper}>SUBSCRIBE</T></div>
    </Pop>
  </Sc>
);

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <S01 t={t} /><S02 t={t} /><S03 t={t} /><S04 t={t} /><S05 t={t} /><S06 t={t} /><S07 t={t} /><S08 t={t} />
    <S09 t={t} /><S10 t={t} /><S11 t={t} /><S12 t={t} /><S13 t={t} /><S14 t={t} /><S15 t={t} /><S16 t={t} />
  </>
);
export const SUB_AT = c16.computer;
void W; void Img; void staticFile; void eb;
