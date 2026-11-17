import React from "react";
import { Img } from "remotion";
import { C, K, LS, NX, Q, clamp, eb, prog } from "./common";
import { Arrow, Pop, Sc, Sketch, T, img } from "./Parts";

/* "Microprocessor vs Microcontroller" reel (1080x1920). Every picture lands on a spoken word (K = word start - 0.15 s).
   Microprocessor = blue, microcontroller = gold. Comparison scenes are stacked top-to-bottom in the order they are spoken. */
const GOLD = C.copper;
const BLUE = "#9AD0FF";
const RED = "#FF6B6B";
const F = (id: string) => LS(id) - 0.25;
const A = (id: string, w: string, n = 1, snd: string | null = null, vol = 0.14) => {
  const v = K(id, w, n);
  if (snd) Q(v + 0.15, snd, vol);
  return v;
};

/* ============ cue times (all from words.json) ============ */
Q(0.05, "mp_swell", 0.1);
const m01 = { mpu: K("m01", "Microprocessor"), mcu: A("m01", "microcontroller", 1, "mp_pop"), jobs: A("m01", "jobs", 1, "mp_snap"), diff: A("m01", "difference", 1, "mp_pop") };
Q(m01.mpu + 0.2, "mp_pop", 0.14);

const m02 = {
  cpu: A("m02", "microprocessor", 1, null), proc: A("m02", "processing", 1, "mp_chip"), brain: A("m02", "brain", 1, "mp_pop"),
  instr: A("m02", "instructions", 1, "mp_pop", 0.1), alone: A("m02", "alone", 1, "mp_snap", 0.12), ext: A("m02", "external", 1, "mp_chip"),
  prog: A("m02", "program", 1, "mp_pop"), data: A("m02", "data", 1, "mp_pop"),
};
Q(m02.ext + 0.2, "mp_wire", 0.14);

const m03 = {
  mcu: A("m03", "microcontroller", 1, null), chip: A("m03", "chip", 1, "mp_chip"), proc: A("m03", "processor", 1, "mp_snap"),
  mem: A("m03", "memory", 1, "mp_snap"), pins: A("m03", "pins", 1, "mp_snap"), small: A("m03", "small", 1, "mp_pop"), chip2: K("m03", "chip", 2),
};

const m04 = {
  nano: A("m04", "Nano", 1, "mp_swell", 0.1), atm: A("m04", "ATmega328", 1, "mp_pop"), mcu: K("m04", "microcontroller"), chip: A("m04", "chip", 1, "mp_chip"),
  mhz: A("m04", "16MHz", 1, "mp_tick", 0.16), kb32: A("m04", "32KB", 1, "mp_tick", 0.16), kb2: A("m04", "2KB", 1, "mp_tick", 0.16), pins: A("m04", "pins", 1, "mp_pop"),
};

const m05 = {
  pi: A("m05", "Raspberry", 1, "mp_swell", 0.1), cores: A("m05", "4", 1, "mp_tick", 0.16), ghz: A("m05", "2", 1, "mp_tick", 0.16),
  ram: A("m05", "1", 1, "mp_tick", 0.16), sd: A("m05", "microSD", 1, "mp_pop"),
};

const m06 = {
  pi: K("m06", "Pi"), full: A("m06", "full", 1, "mp_pop"), os: A("m06", "Raspberry", 1, "mp_boot", 0.14), mcu: A("m06", "microcontroller", 1, "mp_swell", 0.1),
  flash: A("m06", "flash", 1, "mp_chip"), plain: A("m06", "plain", 1, "mp_pop"), real: A("m06", "real", 1, "mp_pop"), quick: A("m06", "quickly", 1, "mp_tick", 0.16),
};

const m07 = {
  timing: A("m07", "timing", 1, "mp_pop"), exact: K("m07", "exact"), det: A("m07", "deterministic", 1, "mp_snap"), less: A("m07", "less", 1, "mp_pop"),
  low: A("m07", "low", 1, "mp_pop", 0.1), remote: A("m07", "remote", 1, "mp_pop"), meters: A("m07", "meters", 1, "mp_pop"), battery: A("m07", "battery", 1, "mp_pop"),
  mpus: A("m07", "Microprocessors", 1, "mp_swell", 0.1), heavy: A("m07", "heavy", 1, "mp_snap"), os: A("m07", "operating", 1, "mp_snap"),
  display: A("m07", "display", 1, "mp_snap"), gig: A("m07", "Gigabit", 1, "mp_snap"),
};

const m08 = {
  remember: K("m08", "remember"), mpu: A("m08", "microprocessor", 1, "mp_swell", 0.1), brain1: A("m08", "brain", 1, "mp_chip"), heavy: A("m08", "heavy", 1, "mp_pop"),
  mcu: A("m08", "microcontroller", 1, "mp_swell", 0.1), brain2: A("m08", "brain", 2, "mp_snap"), mem: A("m08", "memory", 1, "mp_snap"), pins: A("m08", "pins", 1, "mp_snap"),
  chip: A("m08", "chip", 1, "mp_chip"), control: A("m08", "control", 1, "mp_pop"),
};

const m09 = { which: A("m09", "Which", 1, "mp_swell", 0.12), tell: K("m09", "Tell"), sub: A("m09", "subscribe", 1, "mp_done", 0.2) };
export const SUB_AT = m09.sub;

/* ============ building blocks ============ */
const Head: React.FC<{ t: number; at: number; text: string; color?: string }> = ({ t, at, text, color = C.ink }) => (
  <Pop t={t} at={at} x={60} y={225} w={960} dy={-26}><T size={92} color={color} style={{ textAlign: "center" }}>{text}</T></Pop>
);
const Tag: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; color: string; size?: number; align?: "left" | "center" }> = ({ t, at, x, y, w, text, color, size = 26, align = "left" }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} dy={8}><T size={size} font="mono" color={color} style={{ fontWeight: 700, letterSpacing: 2, textAlign: align }}>{text}</T></Pop>
);
const Hand: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; color?: string; size?: number }> = ({ t, at, x, y, w, text, color = C.ink, size = 64 }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} dy={12}><T size={size} font="hand" color={color} style={{ textAlign: "center" }}>{text}</T></Pop>
);
const Box: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; label: string; sub?: string; color: string; fs?: number; dash?: boolean }> = ({ t, at, x, y, w, h, label, sub, color, fs = 60, dash }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h}>
    <Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.88)" dash={dash} />
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <T size={fs} color={color} style={{ textAlign: "center" }}>{label}</T>
      {sub && <T size={24} font="mono" color={C.grey} style={{ textAlign: "center" }}>{sub}</T>}
    </div>
  </Pop>
);
const Panel: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; color: string }> = ({ t, at, x, y, w, h, color }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h}><Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.6)" sw={4} /></Pop>
);
const Frame: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; color: string }> = ({ t, at, x, y, w, h, color }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h}><Sketch w={w} h={h} color={color} dash sw={5} r={26} fill={`${color}14`} /></Pop>
);
const Check: React.FC<{ w?: number }> = ({ w = 70 }) => (
  <svg width={w} height={w} viewBox="0 0 150 150" style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <circle cx={75} cy={75} r={62} fill="rgba(124,255,178,0.15)" stroke={C.mint} strokeWidth={9} /><path d="M42 78 L67 102 L110 52" stroke={C.mint} strokeWidth={14} />
  </svg>
);
const Float: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; src: string; ph?: number; glow?: string; round?: boolean }> = ({ t, at, x, y, w, h, src, ph = 0, glow = "227,176,75", round }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.7));
  const fy = 12 * Math.sin((2 * Math.PI * t) / 3.7 + ph);
  const rot = 1.4 * Math.sin((2 * Math.PI * t) / 4.9 + ph * 1.3);
  const g = 0.5 + 0.15 * Math.sin((2 * Math.PI * t) / 2.8 + ph);
  return (
    <div style={{ position: "absolute", left: x, top: y + fy + (1 - p) * 120, width: w, height: h, opacity: clamp(p * 2), transform: `rotate(${rot}deg)`, filter: `drop-shadow(0 0 ${14 + 12 * g}px rgba(${glow},${0.3 + 0.3 * g}))` }}>
      <Img src={img(src)} style={{ width: w, height: h, display: "block", borderRadius: round ? 26 : 0 }} />
    </div>
  );
};

/** a chip package: rounded square with pins on all four sides */
const ChipShape: React.FC<{ t: number; at: number; x: number; y: number; s: number; color: string; pinColor?: string }> = ({ t, at, x, y, s, color, pinColor }) => {
  const pad = 44, n = 6;
  const pins = Array.from({ length: n }, (_, i) => (i + 1) / (n + 1));
  const pc = pinColor ?? color;
  return (
    <Pop t={t} at={at} x={x - pad} y={y - pad} w={s + pad * 2} h={s + pad * 2}>
      <svg width={s + pad * 2} height={s + pad * 2} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }} fill="none" strokeLinecap="round">
        <g stroke={pc} strokeWidth={9}>
          {pins.map((p, i) => (
            <g key={i}>
              <path d={`M${pad + s * p} ${pad - 2} V6`} /><path d={`M${pad + s * p} ${pad + s + 2} V${s + pad * 2 - 6}`} />
              <path d={`M${pad - 2} ${pad + s * p} H6`} /><path d={`M${pad + s + 2} ${pad + s * p} H${s + pad * 2 - 6}`} />
            </g>
          ))}
        </g>
        <rect x={pad} y={pad} width={s} height={s} rx={30} stroke={color} strokeWidth={10} fill="rgba(7,38,28,0.92)" />
      </svg>
    </Pop>
  );
};

/* ============ scenes ============ */
const S01: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={0} to={NX("m01") - 0.1}>
    <Hand t={t} at={m01.mpu} x={40} y={540} w={1000} text="Microprocessor" color={BLUE} size={130} />
    <Hand t={t} at={m01.mpu + 0.9} x={40} y={700} w={1000} text="or" color={C.ink} size={86} />
    <Hand t={t} at={m01.mcu} x={40} y={810} w={1000} text="Microcontroller" color={GOLD} size={130} />
    <Hand t={t} at={m01.jobs} x={40} y={1070} w={1000} text="built for different jobs" color={C.mint} size={72} />
    <Tag t={t} at={m01.diff} x={60} y={1200} w={960} text="THE REAL DIFFERENCE" color={C.grey} size={34} align="center" />
  </Sc>
);

const S02: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m02")} to={NX("m02") - 0.1}>
    <Head t={t} at={m02.cpu} text="Microprocessor" color={BLUE} />
    <Tag t={t} at={m02.proc} x={60} y={345} w={960} text="THE PROCESSING PART" color={C.grey} size={28} align="center" />
    <Box t={t} at={m02.proc} x={80} y={660} w={360} h={280} label="CPU" color={BLUE} fs={110} />
    <Hand t={t} at={m02.brain} x={80} y={965} w={360} text="the brain" color={C.mint} size={58} />
    <Tag t={t} at={m02.instr} x={60} y={1040} w={400} text="runs instructions" color={C.grey} size={24} align="center" />
    <Hand t={t} at={m02.alone} x={60} y={1190} w={960} text="it cannot work alone" color={RED} size={72} />
    <Panel t={t} at={m02.ext} x={620} y={590} w={380} h={440} color={GOLD} />
    <Tag t={t} at={m02.ext} x={620} y={612} w={380} text="EXTERNAL MEMORY" color={GOLD} size={22} align="center" />
    <Box t={t} at={m02.prog} x={650} y={680} w={320} h={130} label="program" color={GOLD} fs={56} />
    <Box t={t} at={m02.data} x={650} y={840} w={320} h={130} label="data" color={GOLD} fs={56} />
    <Arrow t={t} at={m02.ext + 0.2} x1={448} y1={760} x2={612} y2={760} color={C.mint} />
    <Arrow t={t} at={m02.ext + 0.4} x1={612} y1={850} x2={448} y2={850} color={C.mint} />
  </Sc>
);

const S03: React.FC<{ t: number }> = ({ t }) => {
  const x = 190, y = 640, s = 700;
  const pinsOn = t >= m03.pins;
  const pulse = t >= m03.chip2 ? 1 + 0.03 * Math.sin(Math.PI * clamp((t - m03.chip2) / 0.6)) : 1;
  return (
    <Sc t={t} from={F("m03")} to={NX("m03") - 0.1}>
      <Head t={t} at={m03.mcu} text="Microcontroller" color={GOLD} />
      <div style={{ position: "absolute", inset: 0, transform: `scale(${pulse})`, transformOrigin: "540px 990px" }}>
        <ChipShape t={t} at={m03.chip} x={x} y={y} s={s} color={GOLD} pinColor={pinsOn ? C.orange : GOLD} />
        <Box t={t} at={m03.proc} x={x + 60} y={y + 70} w={280} h={200} label="CPU" sub="processor" color={BLUE} fs={84} />
        <Box t={t} at={m03.mem} x={x + 360} y={y + 70} w={280} h={200} label="MEMORY" color={C.mint} fs={60} />
        <Box t={t} at={m03.pins} x={x + 60} y={y + 310} w={580} h={170} label="CONTROL PINS" sub="I/O" color={C.orange} fs={64} />
      </div>
      <Tag t={t} at={m03.chip} x={x} y={y + s + 70} w={s} text="ONE CHIP" color={GOLD} size={30} align="center" />
      <Hand t={t} at={m03.small} x={60} y={1470} w={960} text="a small computer on a single chip" color={C.mint} size={58} />
    </Sc>
  );
};

const NCard: React.FC<{ t: number; at: number; y: number; big: string; sub: string; color: string }> = ({ t, at, y, big, sub, color }) => (
  <Pop t={t} at={at} x={475} y={y} w={510} h={130}>
    <Sketch w={510} h={130} color={color} fill="rgba(7,38,28,0.9)" r={24} />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 26, padding: "0 30px" }}>
      <T size={70} color={color}>{big}</T><T size={26} font="mono" color={C.grey}>{sub}</T>
    </div>
  </Pop>
);
const S04: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m04")} to={NX("m04") - 0.1}>
    <Head t={t} at={m04.nano} text="Arduino Nano" color={GOLD} />
    <Float t={t} at={m04.nano + 0.1} x={80} y={590} w={330} h={809} src="nano_v.png" />
    <Tag t={t} at={m04.atm} x={450} y={575} w={560} text="ATMEGA328  ·  MICROCONTROLLER" color={GOLD} size={24} />
    <Frame t={t} at={m04.chip} x={450} y={650} w={560} h={650} color={GOLD} />
    <Tag t={t} at={m04.chip + 0.1} x={450} y={1318} w={560} text="ALL ON ONE CHIP" color={GOLD} size={28} align="center" />
    <NCard t={t} at={m04.mhz} y={690} big="16 MHz" sub="processor" color={BLUE} />
    <NCard t={t} at={m04.kb32} y={840} big="32 KB" sub="flash · program" color={C.mint} />
    <NCard t={t} at={m04.kb2} y={990} big="2 KB" sub="RAM" color={C.mint} />
    <NCard t={t} at={m04.pins} y={1140} big="Pins" sub="sensors · LEDs" color={C.orange} />
  </Sc>
);

const PCardS: React.FC<{ t: number; at: number; x: number; y: number; big: string; sub: string; color: string }> = ({ t, at, x, y, big, sub, color }) => (
  <Pop t={t} at={at} x={x} y={y} w={460} h={130}>
    <Sketch w={460} h={130} color={color} fill="rgba(7,38,28,0.9)" r={24} />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 22, padding: "0 26px" }}>
      <T size={62} color={color}>{big}</T><T size={24} font="mono" color={C.grey}>{sub}</T>
    </div>
  </Pop>
);
const S05: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m05")} to={NX("m05") - 0.1}>
    <Head t={t} at={m05.pi} text="Raspberry Pi 5" color={BLUE} />
    <Float t={t} at={m05.pi + 0.1} x={100} y={570} w={880} h={580} src="pi_sbc.png" glow="154,208,255" ph={1.7} round />
    <Tag t={t} at={m05.pi + 0.6} x={600} y={1165} w={380} text="ILLUSTRATION" color={C.dim} size={20} />
    <PCardS t={t} at={m05.cores} x={60} y={1230} big="4 cores" sub="processor" color={BLUE} />
    <PCardS t={t} at={m05.ghz} x={560} y={1230} big="2.4 GHz" sub="speed" color={BLUE} />
    <PCardS t={t} at={m05.ram} x={60} y={1380} big="1–16 GB" sub="RAM" color={C.mint} />
    <PCardS t={t} at={m05.sd} x={560} y={1380} big="microSD" sub="storage" color={C.mint} />
  </Sc>
);

const S06: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m06")} to={NX("m06") - 0.1}>
    <Hand t={t} at={m06.pi} x={60} y={225} w={960} text="What runs on them?" color={C.ink} size={92} />
    <Panel t={t} at={m06.pi} x={60} y={380} w={960} h={420} color={BLUE} />
    <Tag t={t} at={m06.pi} x={100} y={405} w={880} text="MICROPROCESSOR  ·  RASPBERRY PI 5" color={BLUE} size={26} />
    <Hand t={t} at={m06.full} x={90} y={470} w={900} text="Full operating system" color={BLUE} size={88} />
    <Box t={t} at={m06.os} x={270} y={620} w={540} h={120} label="Raspberry Pi OS" color={BLUE} fs={64} />
    <Panel t={t} at={m06.mcu} x={60} y={840} w={960} h={700} color={GOLD} />
    <Tag t={t} at={m06.mcu} x={100} y={865} w={880} text="MICROCONTROLLER" color={GOLD} size={26} />
    <Box t={t} at={m06.flash} x={270} y={930} w={540} h={150} label="FLASH" sub="the program runs from here" color={GOLD} fs={72} />
    <Box t={t} at={m06.plain} x={90} y={1130} w={440} h={110} label="plain code" color={GOLD} fs={56} />
    <Box t={t} at={m06.real} x={550} y={1130} w={440} h={110} label="small real-time OS" color={GOLD} fs={44} />
    <Pop t={t} at={m06.quick} x={90} y={1300} w={900} dy={12}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}><Check w={90} /><T size={72} color={C.mint}>starts up very quickly</T></div>
    </Pop>
  </Sc>
);

const Chp: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; text: string; color: string; fs?: number }> = ({ t, at, x, y, w, h, text, color, fs = 44 }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h}>
    <Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.9)" r={22} />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={fs} font="hand" color={color}>{text}</T></div>
  </Pop>
);
const S07: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m07")} to={NX("m07") - 0.1}>
    <Hand t={t} at={m07.timing} x={60} y={225} w={960} text="Which one when?" color={C.ink} size={92} />
    <Panel t={t} at={m07.timing} x={60} y={370} w={960} h={600} color={GOLD} />
    <Tag t={t} at={m07.timing} x={100} y={392} w={880} text="MICROCONTROLLER" color={GOLD} size={26} />
    <Hand t={t} at={m07.exact} x={90} y={440} w={900} text="Exact timing" color={GOLD} size={84} />
    <Tag t={t} at={m07.det} x={90} y={545} w={900} text="highly deterministic" color={C.grey} size={28} align="center" />
    <Hand t={t} at={m07.less} x={90} y={610} w={900} text="Much less power" color={GOLD} size={84} />
    <Tag t={t} at={m07.low} x={90} y={715} w={900} text="in low-power modes" color={C.grey} size={28} align="center" />
    <Chp t={t} at={m07.remote} x={90} y={800} w={290} h={100} text="Remote controls" color={C.mint} fs={38} />
    <Chp t={t} at={m07.meters} x={395} y={800} w={290} h={100} text="Smart meters" color={C.mint} fs={38} />
    <Chp t={t} at={m07.battery} x={700} y={800} w={290} h={100} text="Battery projects" color={C.mint} fs={38} />
    <Panel t={t} at={m07.mpus} x={60} y={1010} w={960} h={520} color={BLUE} />
    <Tag t={t} at={m07.mpus} x={100} y={1032} w={880} text="MICROPROCESSOR" color={BLUE} size={26} />
    <Hand t={t} at={m07.heavy} x={90} y={1085} w={900} text="Compute-heavy products" color={BLUE} size={64} />
    <Chp t={t} at={m07.os} x={90} y={1200} w={430} h={110} text="runs an OS" color={BLUE} fs={50} />
    <Chp t={t} at={m07.display} x={560} y={1200} w={430} h={110} text="rich display" color={BLUE} fs={50} />
    <Chp t={t} at={m07.gig} x={90} y={1340} w={900} h={110} text="fast: Gigabit Ethernet" color={BLUE} fs={50} />
  </Sc>
);

const S08: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("m08")} to={NX("m08") - 0.1}>
    <Hand t={t} at={m08.remember} x={60} y={225} w={960} text="Remember" color={C.ink} size={92} />
    <Panel t={t} at={m08.mpu} x={60} y={380} w={960} h={470} color={BLUE} />
    <Tag t={t} at={m08.mpu} x={100} y={402} w={880} text="MICROPROCESSOR" color={BLUE} size={26} />
    <Box t={t} at={m08.brain1} x={290} y={460} w={500} h={190} label="BRAIN ONLY" color={BLUE} fs={80} />
    <Hand t={t} at={m08.heavy} x={90} y={690} w={900} text="built for heavy computing" color={BLUE} size={66} />
    <Panel t={t} at={m08.mcu} x={60} y={900} w={960} h={640} color={GOLD} />
    <Tag t={t} at={m08.mcu} x={100} y={922} w={880} text="MICROCONTROLLER" color={GOLD} size={26} />
    <Box t={t} at={m08.brain2} x={95} y={1000} w={270} h={200} label="BRAIN" color={BLUE} fs={66} />
    <Box t={t} at={m08.mem} x={405} y={1000} w={270} h={200} label="MEMORY" color={C.mint} fs={58} />
    <Box t={t} at={m08.pins} x={715} y={1000} w={270} h={200} label="PINS" color={C.orange} fs={66} />
    <Frame t={t} at={m08.chip} x={80} y={975} w={920} h={250} color={GOLD} />
    <Tag t={t} at={m08.chip + 0.1} x={90} y={1240} w={900} text="ALL ON ONE CHIP" color={GOLD} size={26} align="center" />
    <Hand t={t} at={m08.control} x={90} y={1330} w={900} text="built for control" color={GOLD} size={72} />
  </Sc>
);

const S09: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sc t={t} from={m09.which} to={SUB_AT - 0.1}>
      <Hand t={t} at={m09.which} x={40} y={600} w={1000} text="Which one is powering" color={C.ink} size={104} />
      <Hand t={t} at={m09.which + 0.4} x={40} y={740} w={1000} text="your next project?" color={C.mint} size={104} />
      <Tag t={t} at={m09.tell} x={60} y={960} w={960} text="TELL ME IN THE COMMENTS" color={C.grey} size={34} align="center" />
    </Sc>
    <Sc t={t} from={SUB_AT} to={SUB_AT + 60}>
      <Pop t={t} at={SUB_AT + 0.4} x={290} y={1010} w={500} h={150}>
        <Sketch w={500} h={150} color={GOLD} fill="rgba(227,176,75,0.2)" />
        <div style={{ position: "absolute", left: 0, top: 0, width: 500, height: 150, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={72} color={GOLD}>SUBSCRIBE</T></div>
      </Pop>
      <Pop t={t} at={SUB_AT + 0.7} x={60} y={1200} w={960}><T size={44} font="mono" color={C.mint} style={{ textAlign: "center", letterSpacing: 3 }}>for more</T></Pop>
    </Sc>
  </>
);

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <S01 t={t} /><S02 t={t} /><S03 t={t} /><S04 t={t} /><S05 t={t} /><S06 t={t} /><S07 t={t} /><S08 t={t} /><S09 t={t} />
  </>
);
