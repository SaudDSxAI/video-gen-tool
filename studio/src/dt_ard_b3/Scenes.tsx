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


const AR: Record<string, number> = {
  "uno_r3.jpg": 1000 / 750, "nano.jpg": 1400 / 567, "mkr_wifi_1010.jpg": 1400 / 567, "nicla_vision.jpg": 1209 / 1329, "portenta_h7.jpg": 1400 / 1057,
  "mega_2560_rev3.jpg": 1400 / 728, "nano_esp32.jpg": 1400 / 569, "uno_q_4gb.jpg": 1400 / 1083, "ventuno_q.jpg": 1400 / 1171, "nano_33_ble_sense_rev2.jpg": 1400 / 569,
  "giga_r1_wifi.jpg": 1400 / 724, "uno_r4_wifi.jpg": 1400 / 1053, "nano_rp2040_connect.jpg": 1400 / 569,
};
const Ph: React.FC<{ t: number; at: number; src: string; x: number; y: number; w?: number; h?: number; out?: number }> = ({ t, at, src, x, y, w, h, out }) => {
  const ar = AR[src]; const ww = w ?? (h as number) * ar;
  return <Photo t={t} at={at} out={out} src={src} x={x} y={y} w={ww} aspect={ar} />;
};
const Box: React.FC<{ w: number; h: number; color: string; label: string; size?: number }> = ({ w, h, color, label, size = 42 }) => (
  <div style={{ width: w, height: h, borderRadius: 22, border: `6px solid ${color}`, background: "rgba(7,38,28,0.9)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", filter: "url(#wob)" }}><T size={size} font="mono" color={color}>{label}</T></div>
);
const XMark: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} style={{ filter: "url(#wob)" }}><path d={`M${s * 0.1} ${s * 0.1} L${s * 0.9} ${s * 0.9} M${s * 0.9} ${s * 0.1} L${s * 0.1} ${s * 0.9}`} stroke={RED} strokeWidth={14} strokeLinecap="round" /></svg>
);
const Cloud: React.FC = () => (
  <svg width={300} height={180} style={{ filter: "url(#wob)" }}><path d="M70 160 A 50 50 0 0 1 60 60 A 70 70 0 0 1 190 40 A 55 55 0 0 1 250 160 Z" fill="rgba(240,239,237,0.08)" stroke={C.ink} strokeWidth={9} /></svg>
);
const Waves: React.FC<{ t: number; color: string }> = ({ t, color }) => (
  <svg width={260} height={200} style={{ filter: "url(#wob)" }}>{[0, 1, 2].map((i) => <path key={i} d={`M${90 - i * 34} ${130 - i * 26} Q130 ${80 - i * 40} ${170 + i * 34} ${130 - i * 26}`} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.4 + 0.6 * ((Math.sin(t * 5 - i) + 1) / 2)} />)}<circle cx={130} cy={160} r={14} fill={color} /></svg>
);

/* ============ n3s ============ */
Q(K("n3s", "three"), "whoosh_hit_1", 0.09, 0.8);
const V3S: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("n3s")} to={NX("n3s")}>
    <Heading t={t} at={K("n3s", "three")} y={160} text="PART 3 OF 3" color={C.orange} size={150} />
    <Heading t={t} at={K("n3s", "last")} y={380} text="the last part" color={C.grey} size={54} font="hand" />
    <Term t={t} at={K("n3s", "ai")} x={150} y={560} w={500} term="AI ON BOARDS" color={C.mint} size={66} />
    <Term t={t} at={K("n3s", "extras")} x={710} y={560} w={500} term="A FEW EXTRAS" color={C.copper} size={66} />
    <Term t={t} at={K("n3s", "choose")} x={1270} y={560} w={500} term="HOW TO CHOOSE" color={C.orange} size={66} />
  </Sc>
);

/* ============ b084-b088: AI on boards ============ */
Q(K("b084", "ml"), "magic_sparkle_1", 0.08, 1.0);
Q(K("b085", "internet"), "error_buzz_1", 0.04, 0.4);
const V084: React.FC<{ t: number }> = ({ t }) => {
  const net = K("b085", "internet");
  return (
    <Sc t={t} from={S("b084")} to={NX("b085")}>
      {t >= LS("b084") && <DChip t={t} x={720} y={300} s={480} brains={t >= K("b084", "models") ? 1 : 0} fast />}
      <Heading t={t} at={LS("b084")} y={80} text="small boards can run small AI" color={C.ink} size={70} font="hand" />
      <Term t={t} at={K("b084", "ml")} x={110} y={420} w={500} term="TinyML" color={C.mint} size={90} />
      <Term t={t} at={K("b084", "edge")} x={1310} y={420} w={500} term="EDGE AI" color={C.copper} size={90} />
      <Pop t={t} at={net} x={1440} y={760} w={300} h={180}><Cloud /><div style={{ position: "absolute", left: 60, top: -10 }}><XMark s={180} /></div></Pop>
      <Heading t={t} at={K("b085", "itself")} x={100} w={1300} y={860} text="it works things out by itself, no internet" color={C.mint} size={56} font="hand" />
    </Sc>
  );
};
Q(K("b086", "npu"), "reveal_shimmer_1", 0.08, 1.0);
const V086: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b086")} to={NX("b086")}>
    <Pic t={t} at={K("b086", "processor")} src="b_ai_chip.png" x={160} y={200} w={600} />
    <Term t={t} at={K("b086", "npu")} x={1000} y={160} w={700} term="NPU" mean="A SPECIAL AI PROCESSOR" color={C.mint} size={130} />
    <Chip t={t} at={K("b086", "faster")} x={1000} y={460} w={700} big="runs AI much faster" color={C.copper} size={56} />
    <Ph t={t} at={K("b086", "faster") + 0.3} src="ventuno_q.jpg" x={1080} y={620} h={300} />
    <Pop t={t} at={K("b086", "faster") + 0.5} x={1000} y={935} w={700} dy={6}><div style={{ textAlign: "center" }}><T size={30} font="mono" color={C.grey}>EXAMPLE: VENTUNO Q HAS ONE</T></div></Pop>
  </Sc>
);
Q(K("b087", "cameras"), "camera_shutter_1", 0.08, 0.5);
Q(K("b087", "microphones"), "ui_pop_2", 0.1, 0.4);
const V087: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b087")} to={NX("b087")}>
    <Pic t={t} at={K("b087", "cameras")} src="b_camera_mod.png" x={170} y={160} w={420} />
    <Chip t={t} at={K("b087", "cameras")} x={170} y={600} w={420} big="cameras" color={C.mint} size={56} />
    <Pic t={t} at={K("b087", "microphones")} src="p3_mic.png" x={760} y={160} w={420} />
    <Chip t={t} at={K("b087", "microphones")} x={760} y={600} w={420} big="microphones" color={C.copper} size={56} />
    <Term t={t} at={K("b087", "speed")} x={1330} y={220} w={460} term="MORE SPEED" color={C.orange} size={64} />
    <Term t={t} at={K("b087", "memory")} x={1330} y={420} w={460} term="MORE MEMORY" color={C.orange} size={64} />
    <Ph t={t} at={K("b087", "memory") + 0.3} src="nicla_vision.jpg" x={1460} y={620} h={260} />
    <Pop t={t} at={K("b087", "memory") + 0.5} x={1330} y={895} w={460} dy={6}><div style={{ textAlign: "center" }}><T size={28} font="mono" color={C.grey}>NICLA VISION: CAMERA BOARD</T></div></Pop>
  </Sc>
);
const Terminal: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const lines = ["$ ls", "photos  robot.py  notes.txt", "$ python robot.py", "running..."];
  const n = Math.min(lines.length, Math.floor(Math.max(0, t - at) * 2.2) + 1);
  return (
    <div style={{ width: 700, height: 360, borderRadius: 20, border: `5px solid ${C.ink}`, background: "#0b0f0d", filter: "url(#wob)", overflow: "hidden" }}>
      <div style={{ height: 50, background: "rgba(240,239,237,0.12)", display: "flex", gap: 14, alignItems: "center", paddingLeft: 20 }}>{[RED, C.copper, C.mint].map((c) => <div key={c} style={{ width: 20, height: 20, borderRadius: 10, background: c }} />)}</div>
      <div style={{ padding: "20px 28px" }}>{lines.slice(0, n).map((l, i) => <div key={i} style={{ fontFamily: "DtMono", fontSize: 40, lineHeight: "62px", color: l.startsWith("$") ? C.mint : C.grey, whiteSpace: "pre" }}>{l}</div>)}</div>
    </div>
  );
};
Q(K("b088", "linux"), "keyboard_typing_1", 0.05, 1.2);
const V088: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b088")} to={NX("b088")}>
    <Heading t={t} at={LS("b088")} y={60} text="SOME BOARDS EVEN RUN LINUX" color={C.ink} size={80} />
    <Pop t={t} at={K("b088", "linux")} x={120} y={220} w={700} h={360}><Terminal t={t} at={K("b088", "linux")} /></Pop>
    <Ph t={t} at={K("b088", "microprocessor")} src="uno_q_4gb.jpg" x={980} y={210} h={300} />
    <Ph t={t} at={K("b088", "microprocessor") + 0.3} src="ventuno_q.jpg" x={1400} y={210} h={300} />
    <Pop t={t} at={K("b088", "microprocessor") + 0.3} x={950} y={520} w={850} dy={6}><div style={{ display: "flex", justifyContent: "space-around" }}><T size={30} font="mono" color={C.grey}>UNO Q</T><T size={30} font="mono" color={C.grey}>VENTUNO Q</T></div></Pop>
    <Chip t={t} at={K("b088", "microprocessor")} x={120} y={680} w={820} big="microprocessor: runs Linux" color={C.copper} size={50} />
    <Chip t={t} at={K("b088", "microcontroller")} x={980} y={680} w={820} big="+ microcontroller: the pins" color={C.mint} size={50} />
    <Heading t={t} at={K("b088", "computer")} y={880} text="like a tiny computer" color={C.orange} size={64} font="hand" />
  </Sc>
);
const V089: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b089" lines={["AI on a board needs", "speed, memory, and the right sensors"]} />;

/* ============ b090-b095: extras ============ */
Q(K("b090", "bootloader"), "power_up_2", 0.07, 1.0);
Q(K("b090", "upload"), "message_send_2", 0.08, 0.8);
const V090: React.FC<{ t: number }> = ({ t }) => {
  const up = K("b090", "upload"), dp = ((t - up) % 1.1) / 1.1;
  return (
    <Sc t={t} from={S("b090")} to={NX("b090")}>
      <Term t={t} at={K("b090", "bootloader")} x={110} y={80} w={700} term="BOOTLOADER" mean="A SMALL STARTUP PROGRAM" color={C.mint} size={84} />
      {t >= K("b090", "chip") && <DChip t={t} x={1200} y={300} s={460} open={1} />}
      <Pop t={t} at={K("b090", "chip")} x={1230} y={340} w={240} dy={6}><div style={{ textAlign: "center" }}><T size={32} color={C.mint}>bootloader</T></div></Pop>
      <Pic t={t} at={up - 0.2} src="b_upload.png" x={170} y={380} w={560} />
      {t >= up && <div style={{ position: "absolute", left: lerp(760, 1180, dp), top: 560, width: 40, height: 40, borderRadius: 20, background: C.copper, boxShadow: `0 0 24px ${C.copper}` }} />}
      <Chip t={t} at={up} x={760} y={880} w={600} big="lets you upload over USB" color={C.copper} size={48} />
    </Sc>
  );
};
Q(K("b091", "serial"), "data_blips_2", 0.07, 0.8);
Q(K("b091", "native"), "ui_confirm_1", 0.1, 0.5);
const V091: React.FC<{ t: number }> = ({ t }) => {
  const nat = K("b091", "native");
  return (
    <Sc t={t} from={S("b091")} to={NX("b091")}>
      <Pop t={t} at={LS("b091") + 0.2} x={100} y={240} w={380} h={170}><Box w={380} h={170} color={C.ink} label="COMPUTER" /></Pop>
      <Arrow t={t} at={K("b091", "serial") - 0.2} x1={490} y1={325} x2={690} y2={325} color={C.mint} />
      <Pop t={t} at={K("b091", "serial")} x={700} y={220} w={480} h={210}><Box w={480} h={210} color={C.copper} label="USB-TO-SERIAL" size={40} /></Pop>
      <Arrow t={t} at={K("b091", "talk")} x1={1190} y1={325} x2={1390} y2={325} color={C.mint} />
      {t >= K("b091", "talk") && <DChip t={t} x={1420} y={210} s={230} />}
      <Pop t={t} at={K("b091", "talk")} x={1340} y={470} w={400} dy={6}><div style={{ textAlign: "center" }}><T size={30} font="mono" color={C.grey}>MAIN CHIP</T></div></Pop>
      <Pop t={t} at={nat} x={100} y={640} w={380} h={170}><Box w={380} h={170} color={C.ink} label="COMPUTER" /></Pop>
      <Arrow t={t} at={nat + 0.2} x1={490} y1={725} x2={1390} y2={725} color={C.mint} />
      {t >= nat && <DChip t={t} x={1420} y={610} s={230} />}
      <Chip t={t} at={nat} x={640} y={760} w={600} big="NATIVE USB: built in" color={C.mint} size={52} />
    </Sc>
  );
};
Q(K("b092", "reset"), "switch_click_1", 0.1, 0.4);
const V092: React.FC<{ t: number }> = ({ t }) => {
  const r = K("b092", "restarts"), a = t > r ? (t - r) * 300 : 0;
  return (
    <Sc t={t} from={S("b092")} to={NX("b092")}>
      <Pic t={t} at={K("b092", "reset")} src="part_button.png" x={360} y={260} w={460} style={{ transform: `translateY(${t > r && t < r + 0.3 ? 16 : 0}px)` }} />
      <Term t={t} at={K("b092", "reset")} x={1000} y={260} w={640} term="RESET BUTTON" color={C.orange} size={76} />
      {t >= r && <svg width={300} height={300} style={{ position: "absolute", left: 1170, top: 480, filter: "url(#wob)" }}><g transform={`rotate(${a} 150 150)`}><path d="M150 40 A 110 110 0 1 1 52 100" stroke={C.mint} strokeWidth={14} fill="none" strokeLinecap="round" /><path d="M52 100 l-6 -52 M52 100 l50 -14" stroke={C.mint} strokeWidth={14} strokeLinecap="round" /></g></svg>}
      <Heading t={t} at={r} x={1000} w={640} y={810} text="restarts your program" color={C.mint} size={56} font="hand" />
    </Sc>
  );
};
const FF: { src: string; w: string; name: string }[] = [
  { src: "uno_r3.jpg", w: "uno", name: "UNO" }, { src: "nano.jpg", w: "nano", name: "NANO" }, { src: "mkr_wifi_1010.jpg", w: "mkr", name: "MKR" },
  { src: "nicla_vision.jpg", w: "nikla", name: "NICLA" }, { src: "portenta_h7.jpg", w: "portenta", name: "PORTENTA" },
];
FF.forEach((f) => Q(K("b093", f.w), "ui_pop_3", 0.09, 0.4));
const V093: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b093")} to={NX("b093")}>
    <Term t={t} at={K("b093", "form")} x={560} y={60} w={800} term="FORM FACTORS" mean="STANDARD BOARD SHAPES" color={C.copper} size={84} />
    {FF.map((f, i) => {
      const ar = AR[f.src], h = 230, w = Math.min(330, h * ar), hh = w / ar, x = 80 + i * 360 + (330 - w) / 2;
      return (
        <React.Fragment key={f.w}>
          <Photo t={t} at={K("b093", f.w)} src={f.src} x={x} y={380 + (230 - hh) / 2} w={w} aspect={ar} />
          <Pop t={t} at={K("b093", f.w) + 0.2} x={80 + i * 360} y={640} w={330} dy={6}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.copper}>{f.name}</T></div></Pop>
        </React.Fragment>
      );
    })}
    <Heading t={t} at={K("b093", "decides")} y={800} text="the shape decides the size and the pin layout" color={C.ink} size={56} font="hand" />
  </Sc>
);
Q(K("b094", "shields"), "lock_snap_1", 0.1, 0.4);
Q(K("b094", "breadboard"), "lock_snap_2", 0.1, 0.4);
const V094: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b094")} to={NX("b094")}>
    <Pic t={t} at={K("b094", "shields")} src="p3_shield.png" x={150} y={150} w={620} />
    <Term t={t} at={K("b094", "shields")} x={180} y={800} w={560} term="SHIELDS" mean="ADD-ON BOARDS THAT STACK" color={C.mint} size={76} />
    <Pic t={t} at={K("b094", "breadboard")} src="p3_breadboard.png" x={1110} y={150} w={620} />
    <Term t={t} at={K("b094", "breadboard")} x={1140} y={800} w={560} term="BREADBOARD" mean="SMALL BOARDS PLUG RIGHT IN" color={C.copper} size={76} />
  </Sc>
);
Q(K("b095", "library"), "magic_sparkle_2", 0.07, 0.8);
const V095: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b095")} to={NX("b095")}>
    <Pic t={t} at={K("b095", "library")} src="b_bookshelf.png" x={180} y={150} w={560} />
    <Term t={t} at={K("b095", "library")} x={900} y={150} w={860} term="A HUGE LIBRARY" mean="OF READY-MADE CODE" color={C.mint} size={84} />
    <Pop t={t} at={K("b095", "made")} x={900} y={420} w={860} h={240}>
      <Sketch w={860} h={240} color={C.ink} dash fill="rgba(0,0,0,0.3)" r={24} />
      <div style={{ position: "absolute", left: 40, top: 40, fontFamily: "DtMono", fontSize: 46, lineHeight: "76px", color: C.mint }}>#include &lt;Servo.h&gt;<br />Servo arm;</div>
    </Pop>
    <Chip t={t} at={K("b095", "easy")} x={900} y={740} w={860} big="that is why it is so easy to start" color={C.copper} size={50} />
  </Sc>
);
const V096: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b096" lines={["board shape, shields, and code libraries", "make Arduino easy to build with"]} />;

/* ============ b097-b109: how to choose ============ */
Q(K("b097", "project"), "rating_ding_4", 0.08, 0.8);
const V097: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b097")} to={NX("b097")}>
    <Heading t={t} at={LS("b097")} y={110} text="HOW DO YOU CHOOSE A BOARD?" color={C.ink} size={90} />
    <Pop t={t} at={K("b097", "not")} x={300} y={380} w={560} h={280}><Box w={560} h={280} color={C.grey} label="THE BOARD" size={60} /><div style={{ position: "absolute", left: 180, top: 40 }}><XMark s={200} /></div></Pop>
    <Pop t={t} at={K("b097", "project")} x={1060} y={380} w={560} h={280}><Box w={560} h={280} color={C.mint} label="YOUR PROJECT" size={60} /></Pop>
    <Heading t={t} at={K("b097", "project")} y={760} text="start with your project" color={C.mint} size={70} font="hand" />
  </Sc>
);
/* the three buckets: a list card on the left, checks appear on each spoken line */
type BItem = { at: () => number; text: string };
const Bucket: React.FC<{ t: number; at: number; n: string; title: string; color: string; items: BItem[] }> = ({ t, at, n, title, color, items }) => (
  <Pop t={t} at={at} x={70} y={120} w={720} h={820} dy={14}>
    <Sketch w={720} h={820} color={color} fill="rgba(7,38,28,0.92)" r={34} />
    <div style={{ position: "absolute", left: 40, top: 30 }}>
      <T size={40} font="mono" color={color} style={{ letterSpacing: 4 }}>{n}</T>
      <T size={82} color={C.ink}>{title}</T>
    </div>
    {items.map((it, i) => t >= it.at() && (
      <div key={i} style={{ position: "absolute", left: 40, top: 250 + i * 170, display: "flex", alignItems: "center", gap: 22, opacity: clamp((t - it.at()) * 3) }}>
        <svg width={70} height={70} style={{ filter: "url(#wob)" }}><rect x={6} y={6} width={58} height={58} rx={12} fill="none" stroke={color} strokeWidth={6} /><path d="M18 36 L30 50 L54 20" stroke={C.mint} strokeWidth={8} fill="none" strokeLinecap="round" /></svg>
        <T size={52} color={C.ink}>{it.text}</T>
      </div>
    ))}
  </Pop>
);
Q(K("b098", "connections"), "whoosh_hit_3", 0.08, 0.6);
const V098: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b098")} to={NX("b101")}>
    <Bucket t={t} at={LS("b098")} n="FIRST" title="CONNECTIONS" color={C.mint} items={[
      { at: () => K("b099", "pins", 1), text: "how many pins?" }, { at: () => K("b100", "kinds"), text: "what kinds of pins?" }, { at: () => K("b101", "voltage"), text: "what voltage?" }]} />
    {/* b099 */}
    <Sc t={t} from={LS("b099") - 0.1} to={NX("b099")}>
      {([["part_led.png", "led"], ["part_button.png", "button"], ["part_distance.png", "sensor"]] as [string, string][]).map(([s, w], i) => <Pic key={w} t={t} at={K("b099", w)} src={s} x={900 + i * 330} y={140} w={260} />)}
      <Ph t={t} at={K("b099", "few")} src="uno_r3.jpg" x={880} y={480} h={200} />
      <Ph t={t} at={K("b099", "few") + 0.2} src="nano.jpg" x={1170} y={530} w={300} />
      <Chip t={t} at={K("b099", "few")} x={880} y={720} w={600} big="a few pins: UNO or Nano" color={C.mint} size={46} />
      <Ph t={t} at={K("b099", "lot")} src="mega_2560_rev3.jpg" x={1520} y={480} w={330} />
      <Chip t={t} at={K("b099", "lot")} x={1500} y={720} w={370} big="a lot: Mega" color={C.copper} size={46} />
    </Sc>
    {/* b100 */}
    <Sc t={t} from={LS("b100") - 0.1} to={NX("b100")}>
      <Term t={t} at={K("b100", "analog")} x={900} y={200} w={900} term="read sensors → ANALOG pins" color={C.orange} size={60} />
      <Term t={t} at={K("b100", "pwm")} x={900} y={500} w={900} term="dim LEDs, motors → PWM pins" color={C.copper} size={60} />
    </Sc>
    {/* b101 */}
    <Sc t={t} from={LS("b101") - 0.1} to={NX("b101")}>
      <Term t={t} at={K("b101", "5")} x={900} y={250} w={420} term="5 V" color={RED} size={110} />
      <Term t={t} at={K("b101", "3", 1)} x={1380} y={250} w={420} term="3.3 V" color={BLUE} size={110} />
      <Chip t={t} at={K("b101", "damage")} x={900} y={560} w={900} big="mixing them can damage parts: match them" color={RED} size={44} />
    </Sc>
  </Sc>
);
Q(K("b102", "performance"), "whoosh_hit_3", 0.08, 0.6);
const V102: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b102")} to={NX("b105")}>
    <Bucket t={t} at={LS("b102")} n="SECOND" title="PERFORMANCE" color={C.copper} items={[
      { at: () => K("b103", "speed"), text: "speed and memory?" }, { at: () => K("b104", "wi"), text: "Wi-Fi or Bluetooth?" }, { at: () => K("b105", "ai"), text: "AI: hear or see?" }]} />
    <Sc t={t} from={LS("b103") - 0.1} to={NX("b103")}>
      <Pic t={t} at={K("b103", "blinking")} src="part_led.png" x={960} y={150} w={260} />
      <Chip t={t} at={K("b103", "little")} x={900} y={440} w={420} big="very little" color={C.mint} size={56} />
      <Pic t={t} at={K("b103", "camera")} src="b_camera_mod.png" x={1440} y={150} w={300} />
      <Chip t={t} at={K("b103", "fast")} x={1360} y={440} w={460} big="fast chip, lots of memory" color={C.copper} size={40} />
    </Sc>
    <Sc t={t} from={LS("b104") - 0.1} to={NX("b104")}>
      <Pop t={t} at={K("b104", "wi")} x={1000} y={170} w={260} h={200}><Waves t={t} color={C.mint} /></Pop>
      <Pic t={t} at={K("b104", "bluetooth")} src="p2_phone.png" x={1400} y={120} w={320} />
      <Chip t={t} at={K("b104", "built")} x={900} y={520} w={900} big="pick a board with it built in" color={C.mint} size={52} />
    </Sc>
    <Sc t={t} from={LS("b105") - 0.1} to={NX("b105")}>
      <Pic t={t} at={K("b105", "hear")} src="p3_mic.png" x={940} y={140} w={300} />
      <Pic t={t} at={K("b105", "see")} src="b_camera_mod.png" x={1420} y={140} w={300} />
      <Chip t={t} at={K("b105", "built")} x={900} y={520} w={900} big="pick a board built for AI" color={C.copper} size={52} />
    </Sc>
  </Sc>
);
Q(K("b106", "size"), "whoosh_hit_3", 0.08, 0.6);
const Coins: React.FC = () => (
  <svg width={260} height={260} style={{ filter: "url(#wob)" }}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={130} cy={200 - i * 36} rx={90} ry={30} fill="rgba(227,176,75,0.4)" stroke={C.copper} strokeWidth={8} />)}</svg>
);
const V106: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b106")} to={NX("b109")}>
    <Bucket t={t} at={LS("b106")} n="THIRD" title="SIZE AND POWER" color={C.orange} items={[
      { at: () => K("b107", "wearable"), text: "how big?" }, { at: () => K("b108", "wall"), text: "wall or battery?" }, { at: () => K("b109", "budget"), text: "your budget?" }]} />
    <Sc t={t} from={LS("b107") - 0.1} to={NX("b107")}>
      <Pic t={t} at={K("b107", "wearable")} src="proj_badge2.png" x={920} y={130} w={360} />
      <Chip t={t} at={K("b107", "small")} x={900} y={540} w={420} big="small board" color={C.mint} size={56} />
      <Ph t={t} at={K("b107", "desk")} src="uno_r3.jpg" x={1400} y={200} h={280} />
      <Chip t={t} at={K("b107", "fine")} x={1380} y={540} w={420} big="UNO is fine" color={C.copper} size={56} />
    </Sc>
    <Sc t={t} from={LS("b108") - 0.1} to={NX("b108")}>
      <Pop t={t} at={K("b108", "wall")} x={920} y={180} w={380} h={170}><Box w={380} h={170} color={C.mint} label="WALL / USB" /></Pop>
      <Chip t={t} at={K("b108", "easy")} x={900} y={420} w={420} big="easy" color={C.mint} size={56} />
      <Pic t={t} at={K("b108", "battery")} src="p2_battery.png" x={1430} y={120} w={320} />
      <Chip t={t} at={K("b108", "sleep")} x={1360} y={460} w={460} big="low power + sleep modes" color={C.orange} size={40} />
    </Sc>
    <Sc t={t} from={LS("b109") - 0.1} to={NX("b109")}>
      <Pop t={t} at={K("b109", "budget")} x={1200} y={120} w={260} h={260}><Coins /></Pop>
      <Chip t={t} at={K("b109", "simple")} x={900} y={460} w={900} big="a simple board is perfect to learn" color={C.mint} size={50} />
      <Chip t={t} at={K("b109", "powerful")} x={900} y={620} w={900} big="no need for the most powerful one first" color={C.copper} size={46} />
    </Sc>
  </Sc>
);

/* ============ b110-b114: four examples ============ */
const EX: { pic: string; board: string; txt: string; who: string; at: () => number; col: string }[] = [
  { pic: "part_led.png", board: "uno_r3.jpg", txt: "first blinking light", who: "UNO", at: () => K("b110", "uno"), col: C.mint },
  { pic: "proj_badge2.png", board: "nano.jpg", txt: "tiny wearable badge", who: "NANO", at: () => K("b111", "nano"), col: C.copper },
  { pic: "proj_ledwall.png", board: "mega_2560_rev3.jpg", txt: "big LED display, robot", who: "MEGA", at: () => K("b112", "mega"), col: C.orange },
  { pic: "p3_weather.png", board: "nano_esp32.jpg", txt: "weather station + phone", who: "NANO ESP32", at: () => K("b113", "esp32"), col: BLUE },
];
EX.forEach((e) => Q(e.at(), "success_chime_1", 0.07, 0.8));
const V110: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b110")} to={NX("b113")}>
    <Heading t={t} at={LS("b110")} y={30} text="FOUR QUICK EXAMPLES" color={C.ink} size={70} />
    {EX.map((e, i) => {
      const x = 90 + (i % 2) * 870, y = 125 + Math.floor(i / 2) * 420, a0 = e.at() - 1.4;
      return (
        <Pop key={e.who} t={t} at={a0} x={x} y={y} w={830} h={390} dy={12}>
          <Sketch w={830} h={390} color={e.col} fill="rgba(7,38,28,0.92)" r={28} />
          <Img src={img(e.pic)} style={{ position: "absolute", left: 30, top: 30, width: 300, height: 300, objectFit: "contain" }} />
          <div style={{ position: "absolute", left: 30, top: 330, width: 300, textAlign: "center" }}><T size={32} font="hand" color={C.grey}>{e.txt}</T></div>
          {t >= e.at() && <Img src={img(e.board)} style={{ position: "absolute", left: 380, top: 60, width: 400, height: 230, objectFit: "contain", opacity: clamp((t - e.at()) * 3) }} />}
          {t >= e.at() && <div style={{ position: "absolute", left: 380, top: 305, width: 400, textAlign: "center", opacity: clamp((t - e.at()) * 3) }}><T size={60} color={e.col}>{e.who}</T></div>}
        </Pop>
      );
    })}
  </Sc>
);
Q(K("b114", "up"), "riser_short_3", 0.08, 1.0);
const V114: React.FC<{ t: number }> = ({ t }) => {
  const st = ["UNO", "NANO ESP32", "PORTENTA"];
  return (
    <Sc t={t} from={S("b114")} to={NX("b114")}>
      <Heading t={t} at={LS("b114")} y={80} text="not sure? start simple" color={C.mint} size={90} />
      {st.map((s, i) => (
        <Pop key={s} t={t} at={K("b114", "simplest") + i * 0.5} x={300 + i * 450} y={760 - i * 170} w={420} h={130}><Box w={420} h={130} color={[C.mint, C.copper, C.orange][i]} label={s} /></Pop>
      ))}
      <Arrow t={t} at={K("b114", "up")} x1={340} y1={720} x2={1170} y2={370} color={C.ink} />
      <Heading t={t} at={K("b114", "up")} x={1150} w={700} y={240} text="you can always move up" color={C.ink} size={52} font="hand" />
    </Sc>
  );
};
const V115: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b115" lines={["start with the project", "then match the board"]} />;

/* ============ b116-b118: recap, next, subscribe ============ */
const RC: [string, string][] = [["clock", "CLOCK"], ["bits", "BITS"], ["memory", "MEMORY"], ["pins", "PINS"], ["voltage", "VOLTAGE"], ["wireless", "WIRELESS"]];
RC.forEach(([w]) => Q(K("b116", w), "ui_pop_2", 0.1, 0.4));
const V116: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b116")} to={NX("b116")}>
    <Heading t={t} at={LS("b116")} y={110} text="now you know the words" color={C.ink} size={80} font="hand" />
    {RC.map(([w, lab], i) => <Term key={w} t={t} at={K("b116", w)} x={190 + (i % 3) * 530} y={330 + Math.floor(i / 3) * 230} w={480} term={lab} color={[C.mint, C.copper, C.orange, BLUE, RED, C.mint][i]} size={70} />)}
  </Sc>
);
const NEXTB = ["uno_r3.jpg", "nano.jpg", "mega_2560_rev3.jpg", "uno_r4_wifi.jpg", "nano_esp32.jpg", "nano_rp2040_connect.jpg", "giga_r1_wifi.jpg", "nicla_vision.jpg", "portenta_h7.jpg", "uno_q_4gb.jpg"];
Q(K("b117", "boards"), "whoosh_fast", 0.1, 0.6);
const V117: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b117")} to={NX("b117")}>
    <Heading t={t} at={LS("b117")} y={70} text="NEXT: ALL THE ARDUINO BOARDS" color={C.copper} size={84} />
    {NEXTB.map((s, i) => {
      const ar = AR[s], h = 170, w = Math.min(320, h * ar), hh = w / ar;
      return <Photo key={s} t={t} at={K("b117", "boards") + i * 0.12} src={s} x={110 + (i % 5) * 350 + (320 - w) / 2} y={330 + Math.floor(i / 5) * 280 + (170 - hh) / 2} w={w} aspect={ar} />;
    })}
    <Heading t={t} at={K("b117", "one", 1)} y={900} text="then one by one" color={C.mint} size={60} font="hand" />
  </Sc>
);
Q(K("b118", "subscribe"), "success_chime_2", 0.08, 2.0);
const V118: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b118")} to={NX("b118")}>
    <Pop t={t} at={K("b118", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);

void LogoBig; void Tag; void eo; void BD; void IMotor; void IButton; void ISun; void kk; void GC; void GN; void Brain; void fmt;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V3S t={t} /><V084 t={t} /><V086 t={t} /><V087 t={t} /><V088 t={t} /><V089 t={t} />
    <V090 t={t} /><V091 t={t} /><V092 t={t} /><V093 t={t} /><V094 t={t} /><V095 t={t} /><V096 t={t} />
    <V097 t={t} /><V098 t={t} /><V102 t={t} /><V106 t={t} /><V110 t={t} /><V114 t={t} /><V115 t={t} />
    <V116 t={t} /><V117 t={t} /><V118 t={t} />
  </>
);
