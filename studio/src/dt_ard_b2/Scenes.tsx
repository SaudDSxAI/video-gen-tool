import React from "react";
import { Img } from "remotion";
import { C, K, LS, NX, Q, clamp, eo, lerp, prog } from "./common";
import { Arrow, LogoBig, Photo, Pop, Sc, Sketch, T, Tag, img } from "./Parts";

/* Every picture lands on the exact spoken word: K(line, word, nth) comes from the app's transcribe job on the final voice
   (words.json), minus 0.15 s so the picture is fully visible when the word lands. */
const F = (id: string) => LS(id) - 0.25;
type KK = [string, string, number?];
const kk = (a: KK) => K(a[0], a[1], a[2] ?? 1);

const GC = ["#7CFFB2", "#E3B04B", "#FF8A3D", "#9AD0FF", "#F0EFED"];
const GN = ["START HERE", "BIGGER PROJECTS", "WIRELESS AND IOT", "SENSORS AND EDGE AI", "LINUX AND AI"];
type BN = { src: string; name: string; g: number; ar: number };
const BD: BN[] = [
  { src: "uno_r3.jpg", name: "UNO R3", g: 0, ar: 1000 / 750 },
  { src: "uno_r4_minima.jpg", name: "UNO R4 MINIMA", g: 0, ar: 1400 / 1053 },
  { src: "nano.jpg", name: "NANO", g: 0, ar: 1400 / 567 },
  { src: "nano_every.jpg", name: "NANO EVERY", g: 0, ar: 1400 / 575 },
  { src: "leonardo.jpg", name: "LEONARDO", g: 0, ar: 1400 / 1046 },
  { src: "mega_2560_rev3.jpg", name: "MEGA 2560", g: 1, ar: 1400 / 728 },
  { src: "due.jpg", name: "DUE", g: 1, ar: 1400 / 724 },
  { src: "giga_r1_wifi.jpg", name: "GIGA R1 WIFI", g: 1, ar: 1400 / 724 },
  { src: "uno_r4_wifi.jpg", name: "UNO R4 WIFI", g: 2, ar: 1400 / 1053 },
  { src: "nano_esp32.jpg", name: "NANO ESP32", g: 2, ar: 1400 / 569 },
  { src: "nano_rp2040_connect.jpg", name: "NANO RP2040 CONNECT", g: 2, ar: 1400 / 569 },
  { src: "mkr_wifi_1010.jpg", name: "MKR WIFI 1010", g: 2, ar: 1400 / 567 },
  { src: "nano_33_ble_sense_rev2.jpg", name: "NANO 33 BLE SENSE REV2", g: 3, ar: 1400 / 569 },
  { src: "nicla_vision.jpg", name: "NICLA VISION", g: 3, ar: 1209 / 1329 },
  { src: "portenta_h7.jpg", name: "PORTENTA H7", g: 3, ar: 1400 / 1057 },
  { src: "uno_q_4gb.jpg", name: "UNO Q", g: 4, ar: 1400 / 1083 },
  { src: "ventuno_q.jpg", name: "VENTUNO Q", g: 4, ar: 1400 / 1171 },
];

/* ---------- small drawn icons ---------- */
const IconSvg: React.FC<{ size?: number; children: React.ReactNode }> = ({ size = 150, children }) => (
  <svg width={size} height={size} viewBox="0 0 150 150" style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IBulb: React.FC<{ color?: string }> = ({ color = C.copper }) => (
  <IconSvg>
    <g stroke={color} strokeWidth={6}><path d="M75 6 V22 M22 40 L34 48 M128 40 L116 48 M10 84 H26 M140 84 H124" /></g>
    <circle cx={75} cy={72} r={36} fill="rgba(227,176,75,0.35)" stroke={color} strokeWidth={8} />
    <path d="M60 108 H90 M62 122 H88 M66 136 H84" stroke={color} strokeWidth={8} />
  </IconSvg>
);
const IButton: React.FC<{ color?: string }> = ({ color = C.mint }) => (
  <IconSvg>
    <rect x={24} y={60} width={102} height={60} rx={14} fill="rgba(240,239,237,0.06)" stroke={color} strokeWidth={8} />
    <ellipse cx={75} cy={56} rx={34} ry={18} fill="rgba(124,255,178,0.25)" stroke={color} strokeWidth={8} />
  </IconSvg>
);
const ISun: React.FC<{ color?: string }> = ({ color = C.mint }) => (
  <IconSvg>
    <circle cx={75} cy={75} r={26} fill="rgba(124,255,178,0.25)" stroke={color} strokeWidth={8} />
    <g stroke={color} strokeWidth={8}><path d="M75 14 V30 M75 120 V136 M14 75 H30 M120 75 H136 M32 32 L43 43 M107 107 L118 118 M118 32 L107 43 M43 107 L32 118" /></g>
  </IconSvg>
);
const IMotor: React.FC<{ color?: string }> = ({ color = C.orange }) => (
  <IconSvg>
    <rect x={20} y={46} width={80} height={58} rx={12} fill="rgba(255,138,61,0.2)" stroke={color} strokeWidth={8} />
    <path d="M100 75 H134" stroke={color} strokeWidth={10} />
    <g stroke={color} strokeWidth={7}><path d="M134 55 V95 M114 75 H154" /></g>
  </IconSvg>
);

/* ---------- a drawn box on a photo + its label ---------- */
type Rc = [number, number, number, number];
const BBox: React.FC<{ t: number; at: number; w: number; h: number; r: Rc | Rc[]; label: string; color: string; pos?: "t" | "b" | "l" | "r"; dy?: number }> = ({ t, at, w, h, r, label, color, pos = "t", dy = 0 }) => {
  const p = eo(prog(t, at, at + 0.35));
  if (p <= 0) return null;
  const rs: Rc[] = Array.isArray(r[0]) ? (r as Rc[]) : [r as Rc];
  const [x0, y0, x1, y1] = rs[0];
  const lw = label.length * 17 + 40;
  let lx = x0 * w, ly = y0 * h - 58;
  if (pos === "b") { lx = x0 * w; ly = y1 * h + 8; }
  if (pos === "r") { lx = x1 * w + 10; ly = y0 * h; }
  if (pos === "l") { lx = x0 * w - lw - 10; ly = y0 * h; }
  lx = clamp(lx, -40, w - lw + 60);
  ly += dy;
  return (
    <>
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "url(#wob)" }}>
        {rs.map((q, i) => (
          <rect key={i} x={q[0] * w} y={q[1] * h} width={(q[2] - q[0]) * w} height={(q[3] - q[1]) * h} rx={10} fill={color + "26"} stroke={color} strokeWidth={6} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
        ))}
      </svg>
      {label !== "" && <div style={{ position: "absolute", left: lx, top: ly, opacity: clamp((p - 0.4) * 2), whiteSpace: "nowrap" }}>
        <div style={{ background: C.bg, border: `4px solid ${color}`, borderRadius: 12, padding: "4px 16px", filter: "url(#wob)" }}>
          <T size={32} font="hand" color={color}>{label}</T>
        </div>
      </div>}
    </>
  );
};


/* ================= Basics Part 1: chip, speed, memory ================= */
const RED = "#FF6B6B", BLUE = "#9AD0FF";
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const S = (id: string) => F(id);

/* ---------- shared pieces ---------- */
const Chip: React.FC<{ t: number; at: number; x: number; y: number; big: string; sub?: string; color?: string; w?: number; size?: number; out?: number }> = ({ t, at, x, y, big, sub, color = C.mint, w = 700, size = 64, out }) => (
  <Pop t={t} at={at} out={out} x={x} y={y} w={w} h={118} dy={10}>
    <Sketch w={w} h={118} color={color} fill="rgba(7,38,28,0.9)" r={22} />
    <div style={{ position: "absolute", left: 30, top: 10, right: 20 }}>
      <T size={size} color={color}>{big}</T>
      {sub && <T size={22} font="mono" color={C.grey} style={{ marginTop: 2, letterSpacing: 1 }}>{sub}</T>}
    </div>
  </Pop>
);
const Heading: React.FC<{ t: number; at: number; x?: number; y: number; w?: number; text: string; color?: string; size?: number; font?: "brush" | "hand" | "mono"; out?: number }> = ({ t, at, x = 0, y, w = 1920, text, color = C.mint, size = 72, font = "brush", out }) => (
  <Pop t={t} at={at} out={out} x={x} y={y} w={w} dy={12}><div style={{ textAlign: "center" }}><T size={size} color={color} font={font}>{text}</T></div></Pop>
);
/* AI-made picture, contained in a box */
const Pic: React.FC<{ t: number; at: number; src: string; x: number; y: number; w: number; h?: number; out?: number; rot?: number; style?: React.CSSProperties }> = ({ t, at, src, x, y, w, h, out, rot, style }) => (
  <Pop t={t} at={at} out={out} x={x} y={y} w={w} h={h ?? w} dy={16} rot={rot}>
    <Img src={img(src)} style={{ width: w, height: h ?? w, objectFit: "contain", ...style }} />
  </Pop>
);
/* a term card: big acronym + meaning */
const Term: React.FC<{ t: number; at: number; x: number; y: number; w?: number; term: string; mean?: string; color?: string; size?: number }> = ({ t, at, x, y, w = 520, term, mean, color = C.mint, size = 84 }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={mean ? 200 : 150} dy={12}>
    <Sketch w={w} h={mean ? 200 : 150} color={color} fill="rgba(7,38,28,0.92)" r={26} />
    <div style={{ position: "absolute", left: 0, top: 18, width: w, textAlign: "center" }}>
      <T size={size} color={color}>{term}</T>
      {mean && <T size={30} font="mono" color={C.grey} style={{ marginTop: 6, letterSpacing: 2 }}>{mean}</T>}
    </div>
  </Pop>
);
/* "Remember this" card */
const Remember: React.FC<{ t: number; id: string; lines: string[] }> = ({ t, id, lines }) => (
  <Sc t={t} from={S(id)} to={NX(id)}>
    <Pop t={t} at={LS(id)} x={760} y={150} w={400} dy={10}><div style={{ display: "flex", justifyContent: "center" }}><IBulb /></div></Pop>
    <Heading t={t} at={LS(id) + 0.1} y={330} text="REMEMBER THIS" color={C.copper} size={54} font="mono" />
    <Pop t={t} at={LS(id) + 0.5} x={260} y={440} w={1400} h={120 + lines.length * 110} dy={14}>
      <Sketch w={1400} h={120 + lines.length * 110} color={C.mint} fill="rgba(7,38,28,0.92)" r={32} />
      <div style={{ position: "absolute", left: 0, top: 60, width: 1400, textAlign: "center" }}>
        {lines.map((l, i) => <T key={i} size={76} color={i % 2 ? C.copper : C.ink} style={{ marginBottom: 26 }}>{l}</T>)}
      </div>
    </Pop>
  </Sc>
);

/* a drawn microchip; `open` 0..1 reveals the parts inside */
const DChip: React.FC<{ t: number; x: number; y: number; s: number; open?: number; glowLegs?: number; brains?: number; fast?: boolean }> = ({ t, x, y, s, open = 0, glowLegs = 0, brains = 0, fast = false }) => {
  const n = 6, leg = s * 0.11, gap = s / (n + 1);
  const legCol = glowLegs > 0 ? `rgba(124,255,178,${0.4 + 0.6 * glowLegs})` : C.copper;
  const legs: React.ReactNode[] = [];
  for (let i = 1; i <= n; i++) {
    const p = i * gap;
    legs.push(<rect key={"t" + i} x={p - leg * 0.25} y={-leg} width={leg * 0.5} height={leg} fill={legCol} />);
    legs.push(<rect key={"b" + i} x={p - leg * 0.25} y={s} width={leg * 0.5} height={leg} fill={legCol} />);
    legs.push(<rect key={"l" + i} x={-leg} y={p - leg * 0.25} width={leg} height={leg * 0.5} fill={legCol} />);
    legs.push(<rect key={"r" + i} x={s} y={p - leg * 0.25} width={leg} height={leg * 0.5} fill={legCol} />);
  }
  const spin = (t * (fast ? 220 : 120)) % 360;
  return (
    <svg width={s + leg * 2 + 20} height={s + leg * 2 + 20} style={{ position: "absolute", left: x - leg - 10, top: y - leg - 10, overflow: "visible", filter: "url(#wob)" }}>
      <g transform={`translate(${leg + 10},${leg + 10})`}>
        {legs}
        <rect x={0} y={0} width={s} height={s} rx={s * 0.06} fill="#151a18" stroke={C.ink} strokeWidth={6} />
        <circle cx={s * 0.12} cy={s * 0.12} r={s * 0.03} fill={C.grey} opacity={0.6 * (1 - open)} />
        {open > 0 && (
          <g opacity={open}>
            <rect x={s * 0.08} y={s * 0.08} width={s * 0.5} height={s * 0.5} rx={14} fill="rgba(124,255,178,0.18)" stroke={C.mint} strokeWidth={5} />
            <rect x={s * 0.64} y={s * 0.08} width={s * 0.28} height={s * 0.5} rx={14} fill="rgba(227,176,75,0.18)" stroke={C.copper} strokeWidth={5} />
            <rect x={s * 0.08} y={s * 0.66} width={s * 0.84} height={s * 0.26} rx={14} fill="rgba(255,138,61,0.18)" stroke={C.orange} strokeWidth={5} />
          </g>
        )}
        {brains >= 1 && <g transform={`translate(${brains === 1 ? s * 0.5 : s * 0.28},${s * 0.42})`}><Brain r={s * (brains === 1 ? 0.22 : 0.16)} color={C.mint} spin={spin} /></g>}
        {brains >= 2 && <g transform={`translate(${s * 0.72},${s * 0.42})`}><Brain r={s * 0.16} color={C.copper} spin={-spin} /></g>}
      </g>
    </svg>
  );
};
/* simple drawn brain with a small turning gear (it is "working") */
const Brain: React.FC<{ r: number; color: string; spin?: number }> = ({ r, color, spin = 0 }) => (
  <g>
    <path d={`M0 ${-r} C ${-r * 1.2} ${-r} ${-r * 1.3} ${r * 0.1} ${-r * 0.7} ${r * 0.5} C ${-r * 0.8} ${r} 0 ${r} 0 ${r * 0.6} C 0 ${r} ${r * 0.8} ${r} ${r * 0.7} ${r * 0.5} C ${r * 1.3} ${r * 0.1} ${r * 1.2} ${-r} 0 ${-r} Z`} fill={color + "33"} stroke={color} strokeWidth={5} />
    <path d={`M0 ${-r} V ${r * 0.6} M ${-r * 0.6} ${-r * 0.2} q ${r * 0.3} ${r * 0.2} 0 ${r * 0.4} M ${r * 0.6} ${-r * 0.2} q ${-r * 0.3} ${r * 0.2} 0 ${r * 0.4}`} stroke={color} strokeWidth={4} fill="none" />
    <g transform={`translate(${r * 0.9},${r * 0.9}) rotate(${spin})`}>
      {[0, 45, 90, 135].map((a) => <rect key={a} x={-r * 0.06} y={-r * 0.32} width={r * 0.12} height={r * 0.64} fill={color} transform={`rotate(${a})`} />)}
      <circle r={r * 0.2} fill={C.bg} stroke={color} strokeWidth={4} />
    </g>
  </g>
);


/* ============ UNO R3 photo + boxes (measured in Video 3, checked against the pinout) ============ */
const UAR = 1000 / 750;
const UR = {
  dig: [0.465, 0.075, 0.915, 0.235] as Rc,
  pwm: [[0.523, 0.075, 0.617, 0.205], [0.693, 0.075, 0.757, 0.205], [0.787, 0.075, 0.82, 0.205]] as Rc[],
  ana: [0.72, 0.795, 0.923, 0.905] as Rc,
  reg: [0.21, 0.595, 0.253, 0.695] as Rc,
};
const Uno: React.FC<{ t: number; at: number; x: number; y: number; w: number; children?: React.ReactNode }> = ({ t, at, x, y, w, children }) => (
  <Photo t={t} at={at} src="uno_r3.jpg" x={x} y={y} w={w} aspect={UAR}>{children}</Photo>
);

/* ============ n2s: part 2 of 3 ============ */
Q(K("n2s", "2"), "whoosh_rise", 0.1, 0.8);
const V2S: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("n2s")} to={NX("n2s")}>
    <Heading t={t} at={K("n2s", "2")} y={150} text="PART 2 OF 3" color={C.copper} size={150} />
    <Heading t={t} at={K("n2s", "chip")} y={380} text="last time: the chip, its speed, its memory" color={C.grey} size={50} font="hand" />
    <Term t={t} at={K("n2s", "pins")} x={170} y={560} w={480} term="PINS" color={C.mint} size={80} />
    <Term t={t} at={K("n2s", "power")} x={720} y={560} w={480} term="POWER" color={C.copper} size={80} />
    <Term t={t} at={K("n2s", "wireless")} x={1270} y={560} w={480} term="WIRELESS" color={C.orange} size={80} />
  </Sc>
);

/* ============ b046-b049: electricity as water ============ */
const Bolt: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <svg width={220 * s} height={300 * s} style={{ filter: "url(#wob)" }}><g transform={`scale(${s})`}><path d="M130 10 L40 170 H105 L80 290 L185 110 H120 L150 10 Z" fill="rgba(227,176,75,0.3)" stroke={C.copper} strokeWidth={10} strokeLinejoin="round" /></g></svg>
);
Q(K("b046", "electricity"), "zap", 0.08, 0.8);
const V046: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b046")} to={NX("b046")}>
    <Pop t={t} at={LS("b046") + 0.1} x={850} y={150} w={220} h={300}><Bolt /></Pop>
    <Heading t={t} at={K("b046", "electricity")} y={520} text="ELECTRICITY" color={C.copper} size={140} />
    <Heading t={t} at={K("b046", "short")} y={720} text="in one minute" color={C.ink} size={70} font="hand" />
  </Sc>
);
/* water pipe: tank (height = voltage) on the left, pipe with moving dots (flow = current), optional narrow part (resistor) */
const Pipe: React.FC<{ t: number; x: number; y: number; level: number; flow: number; narrow?: number; dotCol?: string }> = ({ t, x, y, level, flow, narrow = 0, dotCol = BLUE }) => {
  const L = 1000, ph = 90, nx = 560, nw = 160;
  const dots = Array.from({ length: 18 }).map((_, i) => {
    let p = ((i / 18) + t * 0.18 * flow) % 1;
    let dx = p * L;
    const inN = dx > nx && dx < nx + nw;
    return { dx, inN };
  });
  return (
    <svg width={1500} height={560} style={{ position: "absolute", left: x, top: y, filter: "url(#wob)", overflow: "visible" }}>
      <rect x={20} y={40} width={220} height={420} rx={20} fill="rgba(240,239,237,0.05)" stroke={C.ink} strokeWidth={8} />
      <rect x={34} y={40 + 406 * (1 - level)} width={192} height={406 * level} rx={12} fill="rgba(154,208,255,0.45)" />
      <path d={`M240 ${380 - ph / 2} H${240 + nx} ${narrow ? `L${240 + nx + 30} ${380 - ph / 2 + 28 * narrow} H${240 + nx + nw - 30} L${240 + nx + nw} ${380 - ph / 2}` : ""} H${240 + L} M240 ${380 + ph / 2} H${240 + nx} ${narrow ? `L${240 + nx + 30} ${380 + ph / 2 - 28 * narrow} H${240 + nx + nw - 30} L${240 + nx + nw} ${380 + ph / 2}` : ""} H${240 + L}`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinejoin="round" />
      {flow > 0 && dots.map((d, i) => <circle key={i} cx={240 + d.dx} cy={380} r={d.inN && narrow ? 9 : 14} fill={dotCol} opacity={0.9} />)}
    </svg>
  );
};
Q(K("b047", "pressure"), "splash", 0.07, 0.8);
Q(K("b048", "flow"), "bubbles", 0.06, 1.2);
Q(K("b049", "resistor"), "thump", 0.08, 0.5);
Q(K("b049", "burn"), "crackle", 0.08, 0.9);
const V047: React.FC<{ t: number }> = ({ t }) => {
  const fl = t >= K("b048", "flow") ? 1 : 0;
  const nar = t >= K("b049", "resistor") ? eo(prog(t, K("b049", "resistor"), K("b049", "resistor") + 0.5)) : 0;
  const slow = fl * (1 - 0.6 * nar);
  return (
    <Sc t={t} from={S("b047")} to={NX("b048")}>
      <Pipe t={t} x={170} y={280} level={0.4 + 0.5 * eo(prog(t, K("b047", "push"), K("b047", "push") + 1))} flow={slow} />
      <Term t={t} at={K("b047", "voltage")} x={170} y={70} w={620} term="VOLTAGE = PUSH" mean="LIKE WATER PRESSURE" color={BLUE} size={72} />
      <Term t={t} at={K("b048", "current")} x={980} y={70} w={720} term="CURRENT = FLOW" mean="HOW MUCH WATER MOVES" color={C.mint} size={72} />
      <Chip t={t} at={K("b048", "milliamps")} x={980} y={860} w={720} big="1 amp = 1000 milliamps (mA)" color={C.mint} size={48} />
    </Sc>
  );
};
const Spark: React.FC<{ t: number; at: number; x: number; y: number }> = ({ t, at, x, y }) => {
  if (t < at) return null;
  const k = Math.sin((t - at) * 30) > 0 ? 1 : 0.6;
  return (
    <svg width={220} height={220} style={{ position: "absolute", left: x, top: y, filter: "url(#wob)", opacity: k }}>
      <g stroke={C.orange} strokeWidth={9} strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M110 110 l0 -90" transform={`rotate(${a} 110 110)`} />)}</g>
      <circle cx={110} cy={110} r={30} fill={C.copper} />
    </svg>
  );
};
const ResistorSym: React.FC = () => (
  <svg width={300} height={90} style={{ filter: "url(#wob)" }}><path d="M0 45 H60 l15 -30 l30 60 l30 -60 l30 60 l30 -60 l30 60 l15 -30 H300" stroke={C.copper} strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" /></svg>
);
const V049: React.FC<{ t: number }> = ({ t }) => {
  const r = K("b049", "resistor"), b = K("b049", "burn");
  return (
    <Sc t={t} from={S("b049")} to={NX("b049")}>
      <div style={{ position: "absolute", left: 0, top: 0, transform: "scale(0.72)", transformOrigin: "0 0" }}><Pipe t={t} x={420} y={150} level={0.85} flow={0.45} narrow={1} /></div>
      <Pop t={t} at={r} x={1260} y={110} w={300} h={90}><ResistorSym /></Pop>
      <Heading t={t} at={r} x={1100} w={640} y={210} text="a RESISTOR limits the flow" color={C.copper} size={56} font="hand" />
      <Pop t={t} at={K("b049", "led")} x={330} y={560} w={480} h={420}>
        <Img src={img("part_led.png")} style={{ position: "absolute", left: 120, top: 0, width: 240, height: 240, objectFit: "contain", filter: "drop-shadow(0 0 30px #ff5050)" }} />
        <div style={{ position: "absolute", left: 0, top: 260, width: 480, textAlign: "center" }}><T size={52} color={C.mint}>with a resistor ✓</T></div>
      </Pop>
      <Pop t={t} at={K("b049", "led") + 0.3} x={1110} y={560} w={480} h={420}>
        <Img src={img("part_led.png")} style={{ position: "absolute", left: 120, top: 0, width: 240, height: 240, objectFit: "contain", opacity: t > b ? 0.35 : 1 }} />
        <div style={{ position: "absolute", left: 0, top: 260, width: 480, textAlign: "center" }}><T size={52} color={RED}>without one ✗</T></div>
      </Pop>
      <Spark t={t} at={b} x={1240} y={540} />
      <Heading t={t} at={b} x={1060} w={580} y={900} text="LED and pin can burn out" color={RED} size={44} font="hand" />
    </Sc>
  );
};
const V050: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b050" lines={["volts are the push", "milliamps are the flow"]} />;

/* ============ b051-b055: GPIO, digital pins, input/output, pull-up ============ */
Q(K("b051", "gpio"), "pop_in", 0.1, 0.4);
const V051: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b051")} to={NX("b051")}>
    <Uno t={t} at={LS("b051") - 0.1} x={160} y={170} w={900}>
      <BBox t={t} at={K("b051", "pins")} w={900} h={900 / UAR} r={[UR.dig, UR.ana]} label="PINS" color={C.mint} pos="t" />
    </Uno>
    <Term t={t} at={K("b051", "gpio")} x={1150} y={330} w={640} term="GPIO" mean="GENERAL PURPOSE INPUT/OUTPUT" color={C.mint} size={110} />
    <Heading t={t} at={K("b051", "world")} x={1100} w={740} y={600} text="how the chip talks to the world" color={C.grey} size={46} font="hand" />
  </Sc>
);
const Toggle: React.FC<{ on: boolean }> = ({ on }) => (
  <svg width={300} height={160} style={{ filter: "url(#wob)" }}><rect x={10} y={20} width={280} height={120} rx={60} fill={on ? "rgba(124,255,178,0.3)" : "rgba(240,239,237,0.06)"} stroke={on ? C.mint : C.grey} strokeWidth={8} /><circle cx={on ? 220 : 80} cy={80} r={46} fill={on ? C.mint : C.grey} /></svg>
);
Q(K("b052", "digital"), "pop_in", 0.1, 0.4);
const V052: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b052", "two"), on = t > a && Math.floor((t - a) * 1.2) % 2 === 0;
  return (
    <Sc t={t} from={S("b052")} to={NX("b052")}>
      <Heading t={t} at={K("b052", "digital")} y={110} text="DIGITAL PINS" color={C.mint} size={110} />
      <Pop t={t} at={a} x={430} y={400} w={300} h={160}><Toggle on={on} /></Pop>
      <Pop t={t} at={a} x={1150} y={330} w={300} h={300}><Img src={img("part_led.png")} style={{ width: 300, height: 300, objectFit: "contain", opacity: on ? 1 : 0.3, filter: on ? "drop-shadow(0 0 40px #ff4040)" : "none" }} /></Pop>
      <Heading t={t} at={K("b052", "on")} x={250} w={660} y={640} text={on ? "ON" : "OFF"} color={on ? C.mint : C.grey} size={120} />
      <Heading t={t} at={K("b052", "off")} y={860} text="only two states: on or off" color={C.ink} size={56} font="hand" />
    </Sc>
  );
};
Q(K("b053", "output"), "ding", 0.07, 0.6);
Q(K("b053", "input"), "thump", 0.08, 0.4);
const V053: React.FC<{ t: number }> = ({ t }) => {
  const inp = K("b053", "input"), pressed = t > K("b053", "pressed");
  return (
    <Sc t={t} from={S("b053")} to={NX("b053")}>
      <Term t={t} at={K("b053", "output")} x={170} y={90} w={640} term="OUTPUT" mean="THE PIN DRIVES SOMETHING" color={C.mint} size={90} />
      {t >= K("b053", "output") && <DChip t={t} x={180} y={430} s={220} />}
      <Arrow t={t} at={K("b053", "output") + 0.2} x1={440} y1={540} x2={600} y2={540} color={C.mint} />
      <Pic t={t} at={K("b053", "led")} src="part_led.png" x={610} y={400} w={260} style={{ filter: "drop-shadow(0 0 34px #ff4040)" }} />
      <Term t={t} at={inp} x={1070} y={90} w={640} term="INPUT" mean="THE PIN READS SOMETHING" color={C.copper} size={90} />
      {t >= inp && <DChip t={t} x={1520} y={430} s={220} />}
      <Pic t={t} at={inp + 0.1} src="part_button.png" x={1060} y={400} w={260} style={{ transform: `translateY(${pressed ? 14 : 0}px)` }} />
      <Arrow t={t} at={inp + 0.3} x1={1330} y1={540} x2={1490} y2={540} color={C.copper} />
      <Chip t={t} at={K("b053", "pressed")} x={1110} y={760} w={600} big="pressed? YES" color={C.copper} size={56} />
    </Sc>
  );
};
const Noise: React.FC<{ t: number; w: number; h: number; steady: boolean; color: string }> = ({ t, w, h, steady, color }) => {
  const pts = Array.from({ length: 60 }).map((_, i) => {
    const x = (i / 59) * w;
    const k = i + Math.floor(t * 14);
    const r = Math.sin(k * 12.9898) * 43758.5453;
    const y = steady ? h * 0.3 : h * (0.2 + 0.6 * (r - Math.floor(r)));
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return <svg width={w} height={h} style={{ filter: "url(#wob)" }}><polyline points={pts} stroke={color} strokeWidth={6} fill="none" strokeLinejoin="round" /></svg>;
};
Q(K("b054", "floats"), "blips", 0.06, 1.0);
const V054: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b054")} to={NX("b055")}>
    <Heading t={t} at={LS("b054")} y={60} text="a button input needs a PULL-UP or PULL-DOWN" color={C.ink} size={56} font="hand" />
    <Pop t={t} at={K("b054", "without")} x={130} y={210} w={780} h={520}>
      <Sketch w={780} h={520} color={RED} fill="rgba(0,0,0,0.3)" r={28} />
      <div style={{ position: "absolute", left: 30, top: 24 }}><T size={54} color={RED}>without it: FLOATING</T></div>
      <div style={{ position: "absolute", left: 40, top: 140 }}><Noise t={t} w={700} h={300} steady={false} color={RED} /></div>
      <div style={{ position: "absolute", left: 30, top: 450 }}><T size={34} font="mono" color={C.grey}>random readings</T></div>
    </Pop>
    <Pop t={t} at={K("b054", "pull", 1)} x={1010} y={210} w={780} h={520}>
      <Sketch w={780} h={520} color={C.mint} fill="rgba(0,0,0,0.3)" r={28} />
      <div style={{ position: "absolute", left: 30, top: 24 }}><T size={54} color={C.mint}>with a pull-up: STEADY</T></div>
      <div style={{ position: "absolute", left: 40, top: 140 }}><Noise t={t} w={700} h={300} steady color={C.mint} /></div>
      <div style={{ position: "absolute", left: 30, top: 450 }}><T size={34} font="mono" color={C.grey}>clear readings</T></div>
    </Pop>
    <Pop t={t} at={K("b055", "built")} x={360} y={800} w={1200} h={150}>
      <Sketch w={1200} h={150} color={C.copper} dash fill="rgba(0,0,0,0.3)" r={24} />
      <div style={{ position: "absolute", left: 40, top: 22 }}><T size={36} font="hand" color={C.copper}>built in, just turn it on in code:</T></div>
      <div style={{ position: "absolute", left: 40, top: 76, fontFamily: "DtMono", fontSize: 44, color: C.mint }}>pinMode(2, INPUT_PULLUP);</div>
    </Pop>
  </Sc>
);

/* ============ b056-b057: PWM ============ */
const Square: React.FC<{ duty: number; w: number; h: number; color: string; shift: number }> = ({ duty, w, h, color, shift }) => {
  const per = w / 5; let d = "";
  for (let i = -1; i < 6; i++) { const x0 = i * per + (shift % per); const x1 = x0 + per * duty; d += `M${x0} ${h - 10} V10 H${x1} V${h - 10} H${x0 + per} `; }
  return <svg width={w} height={h} style={{ filter: "url(#wob)", overflow: "hidden" }}><path d={d} stroke={color} strokeWidth={7} fill="none" strokeLinejoin="round" /></svg>;
};
Q(K("b056", "pwm"), "pop_in", 0.1, 0.4);
Q(K("b056", "driver"), "whoosh_soft", 0.08, 0.6);
const V056: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b056", "longer");
  const duty = t < a ? 0.5 : 0.1 + 0.8 * (0.5 + 0.5 * Math.sin((t - a) * 1.6 - Math.PI / 2));
  const drv = K("b056", "driver");
  return (
    <Sc t={t} from={S("b056")} to={NX("b056")}>
      <Heading t={t} at={K("b056", "pwm")} y={60} text="PWM PINS" color={C.copper} size={100} />
      <Pop t={t} at={K("b056", "fast")} x={160} y={250} w={1000} h={280}>
        <Sketch w={1000} h={280} color={C.copper} fill="rgba(0,0,0,0.3)" r={26} />
        <div style={{ position: "absolute", left: 30, top: 30 }}><Square duty={duty} w={940} h={220} color={C.copper} shift={t * 260} /></div>
      </Pop>
      <Pop t={t} at={a} x={160} y={550} w={1000} dy={6}><T size={44} font="mono" color={C.copper}>on-time: {Math.round(duty * 100)}%</T></Pop>
      <Pop t={t} at={a} x={1320} y={220} w={360} h={360}>
        <Img src={img("part_led.png")} style={{ width: 360, height: 360, objectFit: "contain", opacity: 0.25 + 0.75 * duty, filter: `drop-shadow(0 0 ${10 + 50 * duty}px #ff4040)` }} />
      </Pop>
      <Pic t={t} at={drv} src="part_driver.png" x={360} y={680} w={300} />
      <Arrow t={t} at={drv + 0.2} x1={680} y1={830} x2={820} y2={830} color={C.mint} />
      <Pop t={t} at={drv + 0.3} x={840} y={680} w={300} h={300}><Img src={img("part_motors.png")} style={{ width: 300, height: 300, objectFit: "contain", transform: `translateX(${Math.sin(t * 40) * 3 * duty}px)` }} /></Pop>
      <Chip t={t} at={drv + 0.3} x={1200} y={760} w={600} big="motor through a driver" color={C.mint} size={48} />
    </Sc>
  );
};
Q(K("b057", "dimmer"), "ding", 0.07, 0.6);
Q(K("b057", "some"), "pop_in", 0.1, 0.4);
const V057: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b057")} to={NX("b057")}>
    <Pic t={t} at={K("b057", "dimmer")} src="p2_dimmer.png" x={140} y={180} w={600} />
    <Heading t={t} at={K("b057", "dimmer")} x={60} w={760} y={820} text="PWM = a dimmer switch" color={C.copper} size={60} font="hand" />
    <Uno t={t} at={K("b057", "boards")} x={900} y={190} w={900}>
      <BBox t={t} at={K("b057", "some")} w={900} h={900 / UAR} r={UR.pwm} label="PWM PINS (~)" color={C.copper} pos="b" />
    </Uno>
    <Heading t={t} at={K("b057", "some")} x={860} w={980} y={900} text="on many boards, only some pins" color={C.grey} size={48} font="hand" />
  </Sc>
);

/* ============ b058-b061: analog pins, ADC, DAC ============ */
const Dial: React.FC<{ v: number; s?: number; color?: string }> = ({ v, s = 1, color = C.orange }) => {
  const a = -135 + 270 * clamp(v);
  return (
    <svg width={340 * s} height={300 * s} style={{ filter: "url(#wob)" }}><g transform={`scale(${s})`}>
      <path d="M50 230 A 130 130 0 1 1 290 230" stroke={color} strokeWidth={14} fill="none" strokeLinecap="round" />
      <g transform={`rotate(${a} 170 170)`}><path d="M170 170 L170 70" stroke={C.ink} strokeWidth={12} strokeLinecap="round" /></g>
      <circle cx={170} cy={170} r={18} fill={C.ink} />
    </g></svg>
  );
};
Q(K("b058", "analog"), "pop_in", 0.1, 0.4);
Q(K("b058", "light"), "sparkle", 0.06, 0.6);
Q(K("b058", "temperature"), "sparkle", 0.06, 0.6);
const V058: React.FC<{ t: number }> = ({ t }) => {
  const v = 0.5 + 0.45 * Math.sin((t - LS("b058")) * 1.3);
  return (
    <Sc t={t} from={S("b058")} to={NX("b058")}>
      <Heading t={t} at={K("b058", "analog")} y={60} text="ANALOG PINS" color={C.orange} size={100} />
      <Heading t={t} at={K("b058", "between")} y={190} text="read in-between values" color={C.ink} size={56} font="hand" />
      <Pop t={t} at={K("b058", "between")} x={790} y={320} w={340} h={300}><Dial v={v} /></Pop>
      <Pic t={t} at={K("b058", "light")} src="part_lightsensor.png" x={180} y={330} w={400} />
      <Chip t={t} at={K("b058", "light")} x={160} y={780} w={440} big="light level" color={C.orange} size={52} />
      <Pic t={t} at={K("b058", "temperature")} src="part_temp.png" x={1340} y={330} w={400} />
      <Chip t={t} at={K("b058", "temperature")} x={1320} y={780} w={440} big="temperature" color={C.orange} size={52} />
    </Sc>
  );
};
const Stairs: React.FC<{ n: number; w: number; h: number; color: string; draw: number }> = ({ n, w, h, color, draw }) => {
  let d = `M0 ${h}`; const sw = w / n, sh = h / n;
  for (let i = 0; i < n; i++) d += ` H${(i + 1) * sw} V${h - (i + 1) * sh}`;
  return <svg width={w} height={h + 10} style={{ filter: "url(#wob)" }}><path d={d} stroke={color} strokeWidth={6} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} /></svg>;
};
Q(K("b059", "adc"), "pop_in", 0.1, 0.4);
Q(K("b059", "12"), "shimmer", 0.06, 0.8);
const V059: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b059", "adc", 1), v = 0.5 + 0.5 * Math.sin((t - a) * 1.2 - Math.PI / 2);
  const f = K("b059", "12");
  return (
    <Sc t={t} from={S("b059")} to={NX("b059")}>
      <Term t={t} at={a} x={110} y={70} w={760} term="ADC" mean="TURNS A VOLTAGE INTO A NUMBER" color={C.orange} size={110} />
      <Pop t={t} at={a + 0.2} x={250} y={380} w={340} h={300}><Dial v={v} /></Pop>
      <Pop t={t} at={K("b059", "numbers")} x={110} y={720} w={760} h={180}>
        <Sketch w={760} h={180} color={C.orange} fill="rgba(0,0,0,0.3)" r={26} />
        <div style={{ position: "absolute", left: 0, top: 36, width: 760, textAlign: "center", fontFamily: "DtMono", fontSize: 96, color: C.orange }}>{Math.round(v * 1023)}</div>
      </Pop>
      <Pop t={t} at={K("b059", "1023")} x={110} y={920} w={760} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.grey}>10-BIT: 0 TO 1023</T></div></Pop>
      <Pop t={t} at={K("b059", "10")} x={1010} y={90} w={800} h={400}>
        <div><T size={46} color={C.copper}>10-bit: bigger steps</T></div>
        <div style={{ position: "absolute", top: 70 }}><Stairs n={8} w={780} h={300} color={C.copper} draw={eo(prog(t, K("b059", "10"), K("b059", "10") + 1))} /></div>
      </Pop>
      <Pop t={t} at={f} x={1010} y={540} w={800} h={420}>
        <div><T size={46} color={C.mint}>12-bit or more: finer steps (0 to 4095)</T></div>
        <div style={{ position: "absolute", top: 70 }}><Stairs n={32} w={780} h={300} color={C.mint} draw={eo(prog(t, f, f + 1))} /></div>
      </Pop>
    </Sc>
  );
};
Q(K("b060", "digital"), "pop_in", 0.1, 0.4);
const V060: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b060")} to={NX("b060")}>
    <Uno t={t} at={LS("b060") - 0.1} x={460} y={110} w={1000}>
      <BBox t={t} at={K("b060", "analog")} w={1000} h={1000 / UAR} r={UR.ana} label="A0 TO A5" color={C.orange} pos="t" dy={-6} />
    </Uno>
    <Chip t={t} at={K("b060", "digital")} x={560} y={900} w={800} big="can also work as digital pins" color={C.mint} size={52} />
  </Sc>
);
const Smooth: React.FC<{ w: number; h: number; color: string; shift: number }> = ({ w, h, color, shift }) => {
  const pts = Array.from({ length: 80 }).map((_, i) => { const x = (i / 79) * w; const y = h / 2 - Math.sin(i / 79 * Math.PI * 4 + shift) * h * 0.38; return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(" ");
  return <svg width={w} height={h} style={{ filter: "url(#wob)" }}><polyline points={pts} stroke={color} strokeWidth={7} fill="none" /></svg>;
};
Q(K("b061", "opposite"), "whoosh_soft", 0.08, 0.6);
const V061: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b061")} to={NX("b061")}>
    <Term t={t} at={LS("b061") + 0.1} x={660} y={60} w={600} term="DAC" mean="NUMBER → TRUE VOLTAGE" color={BLUE} size={110} />
    <Pop t={t} at={K("b061", "opposite")} x={130} y={360} w={780} h={420}>
      <Sketch w={780} h={420} color={C.copper} fill="rgba(0,0,0,0.3)" r={26} />
      <div style={{ position: "absolute", left: 30, top: 20 }}><T size={46} color={C.copper}>PWM: fast on/off</T></div>
      <div style={{ position: "absolute", left: 30, top: 110 }}><Square duty={0.5} w={720} h={260} color={C.copper} shift={t * 200} /></div>
    </Pop>
    <Pop t={t} at={K("b061", "true")} x={1010} y={360} w={780} h={420}>
      <Sketch w={780} h={420} color={BLUE} fill="rgba(0,0,0,0.3)" r={26} />
      <div style={{ position: "absolute", left: 30, top: 20 }}><T size={46} color={BLUE}>DAC: true in-between</T></div>
      <div style={{ position: "absolute", left: 30, top: 110 }}><Smooth w={720} h={260} color={BLUE} shift={t * 2} /></div>
    </Pop>
    <Heading t={t} at={K("b061", "few")} y={850} text="only a few boards have one" color={C.grey} size={54} font="hand" />
  </Sc>
);
const V062: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b062" lines={["digital: on or off", "PWM fakes in-between output, analog reads in-between values"]} />;

/* ============ b063-b067: UART, I2C, SPI, CAN ============ */
const P3: [string, string, string, number][] = [["uart", "UART", C.mint, 0], ["i2c", "I2C", C.copper, 1], ["spi", "SPI", C.orange, 2]];
P3.forEach(([w]) => Q(K("b063", w), "pop_in", 0.1, 0.4));
const V063: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b063")} to={NX("b063")}>
    <Heading t={t} at={LS("b063")} y={120} text="pins that talk to other chips" color={C.ink} size={70} font="hand" />
    {P3.map(([w, lab, col, i]) => <Term key={w} t={t} at={K("b063", w)} x={170 + i * 550} y={430} w={480} term={lab} color={col} size={120} />)}
  </Sc>
);
const Box: React.FC<{ w: number; h: number; color: string; label: string }> = ({ w, h, color, label }) => (
  <div style={{ width: w, height: h, borderRadius: 22, border: `6px solid ${color}`, background: "rgba(7,38,28,0.9)", display: "flex", alignItems: "center", justifyContent: "center", filter: "url(#wob)" }}><T size={46} font="mono" color={color}>{label}</T></div>
);
const FlowLine: React.FC<{ t: number; x1: number; y1: number; x2: number; y2: number; color: string; speed?: number; label?: string }> = ({ t, x1, y1, x2, y2, color, speed = 1, label }) => {
  const n = 6;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={color} strokeWidth={7} strokeLinecap="round" />
      {Array.from({ length: n }).map((_, i) => { const p = ((i / n) + t * 0.5 * speed) % 1; return <circle key={i} cx={x1 + (x2 - x1) * p} cy={y1 + (y2 - y1) * p} r={10} fill={C.ink} />; })}
      {label && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 18} fill={color} fontFamily="DtMono" fontSize={30} textAnchor="middle">{label}</text>}
    </svg>
  );
};
Q(K("b064", "gps"), "sonar", 0.07, 1.0);
const V064: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b064", "two");
  return (
    <Sc t={t} from={S("b064")} to={NX("b064")}>
      <Term t={t} at={LS("b064")} x={710} y={60} w={500} term="UART" mean="TWO DEVICES" color={C.mint} size={100} />
      {t >= a && <DChip t={t} x={300} y={420} s={260} />}
      {t >= a && <FlowLine t={t} x1={620} y1={500} x2={1220} y2={500} color={C.mint} label="TX → RX" />}
      {t >= a && <FlowLine t={t} x1={1220} y1={620} x2={620} y2={620} color={C.copper} label="RX ← TX" />}
      <Pop t={t} at={a} x={260} y={735} w={340} dy={6}><div style={{ textAlign: "center" }}><T size={36} font="mono" color={C.grey}>THE BOARD</T></div></Pop>
      <Pic t={t} at={K("b064", "computer")} src="b_laptop_apps.png" x={1260} y={170} w={330} />
      <Chip t={t} at={K("b064", "computer")} x={1600} y={260} w={300} big="computer" color={C.mint} size={44} />
      <Pic t={t} at={K("b064", "gps")} src="p2_gps.png" x={1270} y={560} w={300} />
      <Chip t={t} at={K("b064", "gps")} x={1600} y={650} w={300} big="GPS module" color={C.copper} size={44} />
      <Heading t={t} at={K("b064", "gps")} x={1230} w={360} y={490} text="or" color={C.grey} size={40} font="hand" />
    </Sc>
  );
};
Q(K("b065", "many"), "blips", 0.06, 1.0);
const I2CDEV: { src: string; lab: string; at: () => number }[] = [
  { src: "part_temp.png", lab: "SENSOR", at: () => K("b065", "sensors") },
  { src: "part_lightsensor.png", lab: "SENSOR", at: () => K("b065", "sensors") + 0.25 },
  { src: "p2_screen.png", lab: "SCREEN", at: () => K("b065", "screens") },
];
const V065: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b065", "many");
  const lp = eo(prog(t, a, a + 0.8));
  return (
    <Sc t={t} from={S("b065")} to={NX("b065")}>
      <Term t={t} at={LS("b065")} x={710} y={50} w={500} term="I2C" mean="MANY DEVICES, TWO WIRES" color={C.copper} size={100} />
      {t >= a && <DChip t={t} x={120} y={400} s={220} />}
      {t >= a && <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}>
        <path d={`M380 470 H${380 + 1420 * lp}`} stroke={C.copper} strokeWidth={8} /><path d={`M380 560 H${380 + 1420 * lp}`} stroke={C.mint} strokeWidth={8} />
        <text x={400} y={455} fill={C.copper} fontFamily="DtMono" fontSize={30}>SDA</text><text x={400} y={600} fill={C.mint} fontFamily="DtMono" fontSize={30}>SCL</text>
        {I2CDEV.map((d, i) => t >= d.at() && <g key={i}><path d={`M${760 + i * 400} 470 V700`} stroke={C.copper} strokeWidth={6} /><path d={`M${800 + i * 400} 560 V700`} stroke={C.mint} strokeWidth={6} /></g>)}
      </svg>}
      {I2CDEV.map((d, i) => (
        <React.Fragment key={i}>
          <Pic t={t} at={d.at()} src={d.src} x={650 + i * 400} y={690} w={260} />
          <Pop t={t} at={d.at() + 0.2} x={630 + i * 400} y={960} w={300} dy={6}><div style={{ textAlign: "center" }}><T size={30} font="mono" color={C.grey}>{d.lab}</T></div></Pop>
        </React.Fragment>
      ))}
    </Sc>
  );
};
Q(K("b066", "fast"), "whoosh_fast", 0.1, 0.6);
const V066: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b066", "fast");
  return (
    <Sc t={t} from={S("b066")} to={NX("b066")}>
      <Term t={t} at={LS("b066")} x={710} y={50} w={500} term="SPI" mean="THE FAST ONE" color={C.orange} size={100} />
      {t >= a && <DChip t={t} x={180} y={420} s={240} />}
      {t >= a && <FlowLine t={t} x1={480} y1={500} x2={1150} y2={360} color={C.orange} speed={3} />}
      {t >= a && <FlowLine t={t} x1={480} y1={600} x2={1150} y2={740} color={C.orange} speed={3} />}
      <Pic t={t} at={K("b066", "sd")} src="p2_sdmod.png" x={1170} y={170} w={340} />
      <Chip t={t} at={K("b066", "sd")} x={1520} y={290} w={330} big="SD card" color={C.orange} size={48} />
      <Pic t={t} at={K("b066", "displays")} src="p2_screen.png" x={1170} y={580} w={340} />
      <Chip t={t} at={K("b066", "displays")} x={1520} y={700} w={330} big="fast display" color={C.orange} size={44} />
    </Sc>
  );
};
Q(K("b067", "can"), "pop_in", 0.1, 0.4);
Q(K("b067", "transceiver"), "thump", 0.08, 0.4);
const V067: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b067")} to={NX("b067")}>
    <Term t={t} at={K("b067", "can")} x={710} y={50} w={500} term="CAN" mean="CARS AND MACHINES" color={BLUE} size={100} />
    <Pic t={t} at={K("b067", "cars")} src="p2_car.png" x={1220} y={300} w={520} />
    {t >= K("b067", "transceiver") && <DChip t={t} x={200} y={440} s={220} />}
    <Pic t={t} at={K("b067", "transceiver")} src="p2_canmod.png" x={640} y={380} w={340} />
    <Arrow t={t} at={K("b067", "transceiver") + 0.2} x1={440} y1={550} x2={620} y2={550} color={BLUE} />
    <Arrow t={t} at={K("b067", "transceiver") + 0.4} x1={1000} y1={550} x2={1200} y2={550} color={BLUE} />
    <Chip t={t} at={K("b067", "transceiver")} x={500} y={800} w={620} big="extra part: a transceiver" color={BLUE} size={48} />
  </Sc>
);
const V068: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b068" lines={["UART: two devices   I2C: many sensors", "SPI: speed"]} />;

/* ============ b069-b073: logic level and power ============ */
const Tank: React.FC<{ level: number; color: string; label: string }> = ({ level, color, label }) => (
  <svg width={300} height={460} style={{ filter: "url(#wob)" }}>
    <rect x={20} y={20} width={260} height={400} rx={22} fill="rgba(240,239,237,0.05)" stroke={C.ink} strokeWidth={8} />
    <rect x={34} y={20 + 386 * (1 - level)} width={232} height={386 * level} rx={14} fill={color + "77"} />
    <text x={150} y={250} fill={C.ink} fontFamily="DtMono" fontSize={64} textAnchor="middle">{label}</text>
  </svg>
);
Q(K("b069", "logic"), "pop_in", 0.1, 0.4);
Q(K("b070", "5v"), "drip", 0.08, 0.5);
Q(K("b070", "3v"), "drip", 0.08, 0.5);
Q(K("b071", "damage"), "zap", 0.09, 0.8);
const V069: React.FC<{ t: number }> = ({ t }) => {
  const dmg = K("b071", "damage");
  return (
    <Sc t={t} from={S("b069")} to={NX("b071")}>
      <Term t={t} at={K("b069", "logic")} x={610} y={50} w={700} term="LOGIC LEVEL" mean="THE VOLTAGE PINS WORK AT" color={C.mint} size={90} />
      <Pop t={t} at={K("b070", "5v")} x={420} y={330} w={300} h={460}><Tank level={1} color={RED} label="5 V" /></Pop>
      <Pop t={t} at={K("b070", "5v")} x={330} y={800} w={480} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="hand" color={C.grey}>most older boards</T></div></Pop>
      <Pop t={t} at={K("b070", "3v")} x={1200} y={330} w={300} h={460}><Tank level={0.66} color={BLUE} label="3.3 V" /></Pop>
      <Pop t={t} at={K("b070", "3v")} x={1110} y={800} w={480} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="hand" color={C.grey}>many newer boards</T></div></Pop>
      <Arrow t={t} at={K("b071", "connecting")} x1={740} y1={450} x2={1180} y2={450} color={RED} />
      <Spark t={t} at={dmg} x={1060} y={340} />
      <Chip t={t} at={dmg} x={610} y={900} w={700} big="5 V into a 3.3 V pin can damage it" color={RED} size={44} />
    </Sc>
  );
};
Q(K("b072", "regulator"), "thump", 0.08, 0.5);
const V072: React.FC<{ t: number }> = ({ t }) => {
  const r = K("b072", "regulator");
  return (
    <Sc t={t} from={S("b072")} to={NX("b073")}>
      <Pop t={t} at={K("b072", "usb")} x={100} y={150} w={360} h={140}><Box w={360} h={140} color={C.mint} label="USB" /></Pop>
      <Pop t={t} at={K("b072", "jack")} x={100} y={390} w={360} h={140}><Box w={360} h={140} color={BLUE} label="JACK / VIN" /></Pop>
      <Pop t={t} at={K("b072", "higher")} x={100} y={540} w={360} dy={6}><div style={{ textAlign: "center" }}><T size={34} font="hand" color={BLUE}>higher voltage</T></div></Pop>
      {t >= K("b072", "usb") + 0.3 && <FlowLine t={t} x1={470} y1={220} x2={1470} y2={380} color={C.mint} label="5 V" />}
      {t >= r && <FlowLine t={t} x1={470} y1={460} x2={770} y2={460} color={BLUE} />}
      <Pop t={t} at={r} x={780} y={370} w={420} h={180}><Box w={420} h={180} color={C.copper} label="REGULATOR" /></Pop>
      <Pop t={t} at={r + 0.2} x={780} y={560} w={420} dy={6}><div style={{ textAlign: "center" }}><T size={34} font="hand" color={C.copper}>lowers it to a safe level</T></div></Pop>
      {t >= K("b072", "safe") && <FlowLine t={t} x1={1210} y1={460} x2={1460} y2={460} color={C.mint} />}
      {t >= K("b072", "safe") && <DChip t={t} x={1480} y={350} s={220} />}
      <Term t={t} at={K("b073", "different")} x={160} y={740} w={760} term="PINS: 5 V or 3.3 V" color={C.mint} size={70} />
      <Term t={t} at={K("b073", "input")} x={1000} y={740} w={760} term="POWER INPUT: higher" color={BLUE} size={70} />
    </Sc>
  );
};

/* ============ b074-b078: pin current, motors, sleep ============ */
Q(K("b074", "current"), "pop_in", 0.1, 0.4);
const V074: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b074", "milliamps");
  return (
    <Sc t={t} from={S("b074")} to={NX("b074")}>
      <Heading t={t} at={LS("b074")} y={70} text="each pin gives only a SMALL current" color={C.ink} size={66} font="hand" />
      <Pop t={t} at={a} x={560} y={220} w={800} h={420}>
        <svg width={800} height={420} style={{ filter: "url(#wob)" }}>
          <path d="M80 380 A 320 320 0 0 1 720 380" stroke={C.grey} strokeWidth={14} fill="none" />
          <path d="M80 380 A 320 320 0 0 1 200 130" stroke={C.mint} strokeWidth={16} fill="none" />
          <g transform={`rotate(${-80 + 30 * eo(prog(t, a, a + 1.2))} 400 380)`}><path d="M400 380 L400 110" stroke={C.ink} strokeWidth={12} strokeLinecap="round" /></g>
          <circle cx={400} cy={380} r={20} fill={C.ink} />
        </svg>
      </Pop>
      <Chip t={t} at={a} x={360} y={700} w={560} big="a few mA" color={C.mint} size={60} />
      <Chip t={t} at={K("b074", "40")} x={1000} y={700} w={560} big="up to about 40 mA" color={C.copper} size={56} />
      <Heading t={t} at={K("b074", "check")} y={880} text="check your board's page" color={C.grey} size={50} font="hand" />
    </Sc>
  );
};
const XMark2: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} style={{ filter: "url(#wob)" }}><path d={`M${s * 0.1} ${s * 0.1} L${s * 0.9} ${s * 0.9} M${s * 0.9} ${s * 0.1} L${s * 0.1} ${s * 0.9}`} stroke={RED} strokeWidth={14} strokeLinecap="round" /></svg>
);
Q(K("b075", "never"), "alarm", 0.05, 0.6);
Q(K("b075", "driver"), "pop_in", 0.1, 0.4);
Q(K("b075", "grounds"), "ding", 0.07, 0.6);
const V075: React.FC<{ t: number }> = ({ t }) => {
  const dr = K("b075", "driver"), gd = K("b075", "grounds");
  return (
    <Sc t={t} from={S("b075")} to={NX("b075")}>
      <Pop t={t} at={K("b075", "never")} x={100} y={80} w={760} h={300}>
        <div style={{ position: "absolute", left: 0, top: 40 }}><Box w={220} h={120} color={C.mint} label="PIN" /></div>
        <svg width={760} height={300} style={{ position: "absolute", left: 0, top: 0 }}><path d="M230 100 H460" stroke={C.grey} strokeWidth={8} /></svg>
        <Img src={img("part_motors.png")} style={{ position: "absolute", left: 470, top: 0, width: 220, height: 220, objectFit: "contain" }} />
        <div style={{ position: "absolute", left: 250, top: 0 }}><XMark2 s={200} /></div>
      </Pop>
      <Heading t={t} at={K("b075", "never")} x={60} w={840} y={330} text="never straight from a pin" color={RED} size={50} font="hand" />
      <Pop t={t} at={dr} x={160} y={560} w={220} h={120}><Box w={220} h={120} color={C.mint} label="PIN" /></Pop>
      <Arrow t={t} at={dr + 0.1} x1={390} y1={620} x2={560} y2={620} color={C.mint} />
      <Pic t={t} at={dr} src="part_driver.png" x={570} y={480} w={280} />
      <Arrow t={t} at={dr + 0.3} x1={860} y1={620} x2={1030} y2={620} color={C.mint} />
      <Pic t={t} at={dr + 0.3} src="part_motors.png" x={1040} y={480} w={280} />
      <Pic t={t} at={K("b075", "battery")} src="p2_battery.png" x={1400} y={300} w={360} />
      {t >= K("b075", "battery") + 0.2 && <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}><path d="M1580 650 V790 H710 V740" stroke={C.copper} strokeWidth={8} fill="none" /><path d="M690 760 L710 735 L730 760" stroke={C.copper} strokeWidth={8} fill="none" /><text x={1150} y={830} fill={C.copper} fontFamily="DtMono" fontSize={30} textAnchor="middle">motor power</text></svg>}
      {t >= gd && <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}><path d="M270 690 V900 H1580 V660" stroke={C.ink} strokeWidth={8} fill="none" strokeDasharray="22 14" /></svg>}
      <Chip t={t} at={gd} x={660} y={930} w={600} big="grounds connected together" color={C.ink} size={44} />
    </Sc>
  );
};
Q(K("b076", "overheat"), "crackle", 0.07, 0.9);
const V076: React.FC<{ t: number }> = ({ t }) => {
  const oh = K("b076", "overheat"), wob = t > oh ? Math.sin(t * 25) * 4 : 0;
  return (
    <Sc t={t} from={S("b076")} to={NX("b076")}>
      <Heading t={t} at={LS("b076")} y={80} text="and not from the board's 5 V pin" color={C.ink} size={66} font="hand" />
      <Pop t={t} at={K("b076", "5v")} x={260} y={350} w={300} h={160}><Box w={300} h={160} color={RED} label="5 V PIN" /></Pop>
      <Arrow t={t} at={K("b076", "5v") + 0.2} x1={580} y1={430} x2={820} y2={430} color={RED} />
      <Pic t={t} at={K("b076", "motors")} src="part_motors.png" x={840} y={260} w={360} />
      <Pop t={t} at={K("b076", "motors") + 0.2} x={600} y={290} w={200} h={200}><XMark2 s={200} /></Pop>
      <Pop t={t} at={oh} x={1300 + wob} y={260} w={420} h={420}>
        <svg width={420} height={420} style={{ filter: "url(#wob)" }}>
          <rect x={170} y={40} width={80} height={260} rx={40} fill="none" stroke={C.ink} strokeWidth={10} />
          <rect x={186} y={120} width={48} height={180} rx={24} fill={RED} />
          <circle cx={210} cy={330} r={60} fill={RED} stroke={C.ink} strokeWidth={10} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${300 + i * 30} ${200 - ((t * 60 + i * 20) % 80)} q 12 -15 0 -30 q -12 -15 0 -30`} stroke={C.orange} strokeWidth={6} fill="none" />)}
        </svg>
      </Pop>
      <Chip t={t} at={oh} x={1180} y={760} w={600} big="power part overheats" color={RED} size={50} />
    </Sc>
  );
};
const Moon: React.FC = () => (
  <svg width={260} height={260} style={{ filter: "url(#wob)" }}><path d="M170 30 A 110 110 0 1 0 230 190 A 90 90 0 1 1 170 30 Z" fill="rgba(154,208,255,0.3)" stroke={BLUE} strokeWidth={10} /></svg>
);
Q(K("b077", "sleep"), "whoosh_down", 0.08, 0.8);
Q(K("b077", "wakes"), "ding", 0.07, 0.6);
const V077: React.FC<{ t: number }> = ({ t }) => {
  const s = K("b077", "sleep"), w = K("b077", "wakes");
  const awake = t > w && ((t - w) % 1.6) < 0.35;
  const lvl = 1 - 0.12 * prog(t, s, NX("b078"));
  const u = K("b078", "power");
  return (
    <Sc t={t} from={S("b077")} to={NX("b078")}>
      <Heading t={t} at={LS("b077")} y={60} text="battery projects: SLEEP MODES" color={BLUE} size={76} />
      <Pop t={t} at={s} x={250} y={230} w={260} h={260}><Moon /></Pop>
      <Pop t={t} at={s + 0.2} x={520} y={220} w={200} dy={6}><T size={70} font="hand" color={BLUE}>z z z</T></Pop>
      {t >= s && <DChip t={t} x={320} y={560} s={200} brains={awake ? 1 : 0} />}
      <Pop t={t} at={w} x={130} y={850} w={600} dy={6}><div style={{ textAlign: "center" }}><T size={46} font="hand" color={awake ? C.mint : C.grey}>{awake ? "awake!" : "sleeping..."}</T></div></Pop>
      <Pop t={t} at={K("b077", "battery")} x={830} y={240} w={360} h={170}><Battery level={lvl} color={C.mint} /></Pop>
      <Pop t={t} at={K("b077", "battery")} x={790} y={420} w={440} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="hand" color={C.mint}>lasts much longer</T></div></Pop>
      <Uno t={t} at={u - 0.2} x={1280} y={470} w={520}>
        <BBox t={t} at={u} w={520} h={520 / UAR} r={UR.reg} label="POWER PART" color={C.orange} pos="t" />
      </Uno>
      <Chip t={t} at={K("b078", "light")} x={1220} y={880} w={520} big="a UNO still uses some power" color={C.orange} size={42} />
    </Sc>
  );
};
const Battery: React.FC<{ level: number; color: string }> = ({ level, color }) => (
  <svg width={360} height={170} style={{ filter: "url(#wob)" }}>
    <rect x={10} y={20} width={300} height={130} rx={18} fill="none" stroke={C.ink} strokeWidth={8} />
    <rect x={312} y={60} width={30} height={50} rx={6} fill={C.ink} />
    <rect x={26} y={36} width={268 * clamp(level)} height={98} rx={10} fill={level < 0.25 ? RED : color} />
  </svg>
);
const V079: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b079" lines={["match the voltage", "keep pin current small"]} />;

/* ============ b080-b082: wireless ============ */
const Waves: React.FC<{ t: number; color: string; n?: number; s?: number }> = ({ t, color, n = 3, s = 1 }) => (
  <svg width={260 * s} height={200 * s} style={{ filter: "url(#wob)" }}><g transform={`scale(${s})`}>{Array.from({ length: n }).map((_, i) => <path key={i} d={`M${130 - 40 - i * 34} ${150 - 20 - i * 26} Q130 ${80 - i * 40} ${130 + 40 + i * 34} ${150 - 20 - i * 26}`} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.4 + 0.6 * ((Math.sin(t * 5 - i) + 1) / 2)} />)}<circle cx={130} cy={160} r={14} fill={color} /></g></svg>
);
Q(K("b080", "wireless"), "sonar", 0.07, 1.0);
const V080: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b080")} to={NX("b080")}>
    <Pop t={t} at={LS("b080")} x={830} y={200} w={260} h={200}><Waves t={t} color={C.orange} /></Pop>
    <Heading t={t} at={K("b080", "wireless")} y={480} text="WIRELESS BUILT IN" color={C.orange} size={120} />
  </Sc>
);
Q(K("b081", "wi"), "pop_in", 0.1, 0.4);
Q(K("b081", "bluetooth"), "pop_in", 0.1, 0.4);
const Cloud: React.FC = () => (
  <svg width={300} height={180} style={{ filter: "url(#wob)" }}><path d="M70 160 A 50 50 0 0 1 60 60 A 70 70 0 0 1 190 40 A 55 55 0 0 1 250 160 Z" fill="rgba(240,239,237,0.08)" stroke={C.ink} strokeWidth={9} /></svg>
);
const V081: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b081")} to={NX("b082")}>
    <Term t={t} at={K("b081", "wi")} x={150} y={60} w={680} term="Wi-Fi" mean="THE INTERNET, FAST DATA" color={C.mint} size={100} />
    <Pic t={t} at={K("b081", "internet")} src="p2_router.png" x={170} y={330} w={420} />
    <Pop t={t} at={K("b081", "internet") + 0.3} x={600} y={330} w={300} h={180}><Cloud /></Pop>
    <Pop t={t} at={K("b081", "internet") + 0.3} x={600} y={520} w={300} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="hand" color={C.grey}>internet</T></div></Pop>
    <Term t={t} at={K("b081", "bluetooth")} x={1090} y={60} w={680} term="BLUETOOTH" mean="YOUR PHONE, SHORT RANGE" color={BLUE} size={90} />
    <Pic t={t} at={K("b081", "phone")} src="p2_phone.png" x={1250} y={330} w={400} />
    <Term t={t} at={K("b082", "ble")} x={460} y={800} w={1000} term="BLE = Bluetooth Low Energy" mean="LOW POWER: GOOD FOR BATTERY SENSORS" color={BLUE} size={64} />
  </Sc>
);
const V083: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b083" lines={["Wi-Fi for the internet", "Bluetooth for your phone"]} />;

/* ============ n2e + b118 ============ */
Q(K("n2e", "3"), "whoosh_rise", 0.1, 0.8);
const V2E: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("n2e")} to={NX("n2e")}>
    <Heading t={t} at={K("n2e", "3")} y={200} text="NEXT: PART 3" color={C.copper} size={140} />
    <Term t={t} at={K("n2e", "ai")} x={330} y={520} w={560} term="AI ON BOARDS" color={C.mint} size={70} />
    <Term t={t} at={K("n2e", "choose")} x={1030} y={520} w={560} term="HOW TO CHOOSE" color={C.orange} size={70} />
  </Sc>
);
Q(K("b118", "subscribe"), "sparkle", 0.08, 2.0);
const V118: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b118")} to={NX("b118")}>
    <Pop t={t} at={K("b118", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);

void LogoBig; void Tag; void lerp; void eo; void BD; void IMotor; void IButton; void ISun; void kk; void GC; void GN; void Brain; void fmt;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V2S t={t} /><V046 t={t} /><V047 t={t} /><V049 t={t} /><V050 t={t} /><V051 t={t} /><V052 t={t} /><V053 t={t} /><V054 t={t} />
    <V056 t={t} /><V057 t={t} /><V058 t={t} /><V059 t={t} /><V060 t={t} /><V061 t={t} /><V062 t={t} />
    <V063 t={t} /><V064 t={t} /><V065 t={t} /><V066 t={t} /><V067 t={t} /><V068 t={t} />
    <V069 t={t} /><V072 t={t} /><V074 t={t} /><V075 t={t} /><V076 t={t} /><V077 t={t} /><V079 t={t} />
    <V080 t={t} /><V081 t={t} /><V083 t={t} /><V2E t={t} /><V118 t={t} />
  </>
);
