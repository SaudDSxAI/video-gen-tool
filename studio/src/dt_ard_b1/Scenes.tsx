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

/* ============ b001-b002: words you will hear ============ */
const W4: [string, string, number][] = [["clock", "CLOCK SPEED", 0], ["pwm", "PWM", 1], ["flash", "FLASH", 2], ["logic", "LOGIC LEVEL", 3]];
W4.forEach(([w]) => Q(K("b002", w), "ui_pop_3", 0.12, 0.4));
const V001: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b001")} to={NX("b002")}>
    <Heading t={t} at={LS("b001") + 0.1} y={130} text="BEFORE THE BOARDS" color={C.copper} size={110} />
    <Heading t={t} at={K("b001", "words")} y={290} text="a few words to learn" color={C.ink} size={64} font="hand" />
    {W4.map(([w, lab, i]) => (
      <Term key={w} t={t} at={K("b002", w)} x={i % 2 ? 990 : 410} y={450 + Math.floor(i / 2) * 200} w={520} term={lab} color={[C.mint, C.copper, C.orange, BLUE][i]} size={70} />
    ))}
    <Heading t={t} at={K("b002", "every")} y={900} text="you will hear them in every video" color={C.grey} size={44} font="hand" />
  </Sc>
);

/* ============ n1s: part 1 of 3 ============ */
Q(K("n1s", "part"), "whoosh_fast", 0.1, 0.6);
const V1S: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("n1s")} to={NX("n1s")}>
    <Heading t={t} at={K("n1s", "part")} y={200} text="PART 1 OF 3" color={C.mint} size={150} />
    <Term t={t} at={K("n1s", "chip")} x={170} y={520} w={480} term="THE CHIP" color={C.mint} size={70} />
    <Term t={t} at={K("n1s", "speed")} x={720} y={520} w={480} term="ITS SPEED" color={C.copper} size={70} />
    <Term t={t} at={K("n1s", "memory")} x={1270} y={520} w={480} term="ITS MEMORY" color={C.orange} size={70} />
  </Sc>
);

/* ============ b004-b005: a tiny computer on one chip ============ */
Q(K("b004", "chip"), "power_up_2", 0.08, 1.0);
Q(K("b005", "inside"), "magic_sparkle_2", 0.08, 1.0);
Q(K("b005", "pins") + 0.3, "data_blips_1", 0.07, 0.8);
const CX = 660, CY = 300, CS = 480;
const V004: React.FC<{ t: number }> = ({ t }) => {
  const grow = eo(prog(t, K("b004", "tiny"), K("b004", "tiny") + 0.6));
  const open = eo(prog(t, K("b005", "inside"), K("b005", "inside") + 0.6));
  const legs = eo(prog(t, K("b005", "pins"), K("b005", "pins") + 0.4));
  const lab = (at: number, x: number, y: number, txt: string, col: string) => (
    <Pop t={t} at={at} x={x} y={y} w={300} dy={8}><div style={{ textAlign: "center" }}><T size={42} color={col}>{txt}</T></div></Pop>
  );
  return (
    <Sc t={t} from={S("b004")} to={NX("b005")}>
      <Heading t={t} at={LS("b004")} y={70} text="MICROCONTROLLER" color={C.mint} size={96} />
      <Heading t={t} at={K("b004", "computer")} y={180} text="a tiny computer on one chip" color={C.ink} size={52} font="hand" out={K("b005", "inside") - 0.2} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${0.6 + 0.4 * grow})`, transformOrigin: `${CX + CS / 2}px ${CY + CS / 2}px`, opacity: clamp(grow * 3) }}>
        <DChip t={t} x={CX} y={CY} s={CS} open={open} glowLegs={legs} />
        {lab(K("b005", "brain"), CX + CS * 0.33 - 150, CY + CS * 0.3, "BRAIN", C.mint)}
        {lab(K("b005", "memory"), CX + CS * 0.78 - 150, CY + CS * 0.3, "MEMORY", C.copper)}
        {lab(K("b005", "helper"), CX + CS / 2 - 150, CY + CS * 0.75, "HELPERS", C.orange)}
      </div>
      <Arrow t={t} at={K("b005", "pins") + 0.3} x1={CX + CS + 60} y1={CY + CS / 2} x2={1500} y2={CY + CS / 2 - 40} color={C.mint} />
      <Arrow t={t} at={K("b005", "pins") + 0.4} x1={CX - 60} y1={CY + CS / 2} x2={420} y2={CY + CS / 2 - 40} color={C.mint} />
      <Pic t={t} at={K("b005", "pins") + 0.5} src="part_led.png" x={1520} y={CY + 60} w={260} />
      <Pic t={t} at={K("b005", "pins") + 0.6} src="part_button.png" x={140} y={CY + 60} w={260} />
      <Heading t={t} at={K("b005", "pins")} y={900} text="the PINS connect it to the world" color={C.mint} size={56} font="hand" />
    </Sc>
  );
};

/* ============ b006: many jobs vs one job ============ */
Q(K("b006", "one"), "ui_confirm_2", 0.1, 0.5);
const V006: React.FC<{ t: number }> = ({ t }) => {
  const loopAt = K("b006", "one");
  const a = ((t - loopAt) * 200) % 360;
  return (
    <Sc t={t} from={S("b006")} to={NX("b006")}>
      <Heading t={t} at={LS("b006")} x={60} w={860} y={110} text="NORMAL COMPUTER" color={C.ink} size={64} />
      <Pic t={t} at={LS("b006") + 0.1} src="b_laptop_apps.png" x={150} y={230} w={680} />
      <Heading t={t} at={K("b006", "many")} x={60} w={860} y={920} text="many jobs" color={C.copper} size={70} font="hand" />
      <Heading t={t} at={K("b006", "microcontroller")} x={1000} w={860} y={110} text="MICROCONTROLLER" color={C.mint} size={64} />
      {t >= K("b006", "microcontroller") && <DChip t={t} x={1300} y={420} s={260} />}
      {t >= loopAt && (
        <svg width={600} height={600} style={{ position: "absolute", left: 1130, top: 250, filter: "url(#wob)" }}>
          <g transform={`translate(300,300) rotate(${a})`}>
            <path d="M 0 -240 A 240 240 0 1 1 -170 -170" stroke={C.mint} strokeWidth={10} fill="none" strokeLinecap="round" />
            <path d="M -170 -170 l 10 -50 M -170 -170 l 48 -14" stroke={C.mint} strokeWidth={10} strokeLinecap="round" />
          </g>
        </svg>
      )}
      <Heading t={t} at={K("b006", "again", 1)} x={1000} w={860} y={920} text="one job, again and again" color={C.mint} size={60} font="hand" />
    </Sc>
  );
};

/* ============ b007-b008: no screen, upload, sketch ============ */
Q(K("b007", "screen"), "lock_snap_2", 0.08, 0.4);
Q(K("b007", "keyboard"), "lock_snap_2", 0.08, 0.4);
Q(K("b007", "upload"), "message_send_1", 0.09, 0.8);
Q(LS("b008") + 0.4, "keyboard_typing_1", 0.05, 1.2);
const XMark: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}><path d={`M${s * 0.1} ${s * 0.1} L${s * 0.9} ${s * 0.9} M${s * 0.9} ${s * 0.1} L${s * 0.1} ${s * 0.9}`} stroke={RED} strokeWidth={14} strokeLinecap="round" /></svg>
);
const Monitor: React.FC = () => (
  <svg width={260} height={220} style={{ filter: "url(#wob)" }}><rect x={20} y={10} width={220} height={150} rx={14} fill="rgba(240,239,237,0.06)" stroke={C.ink} strokeWidth={8} /><path d="M130 160 V195 M80 200 H180" stroke={C.ink} strokeWidth={8} strokeLinecap="round" /></svg>
);
const Keyboard: React.FC = () => (
  <svg width={300} height={160} style={{ filter: "url(#wob)" }}><rect x={10} y={30} width={280} height={110} rx={14} fill="rgba(240,239,237,0.06)" stroke={C.ink} strokeWidth={8} />{[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5].map((c) => <rect key={r + "-" + c} x={30 + c * 42} y={48 + r * 28} width={30} height={18} rx={4} fill={C.grey} opacity={0.7} />))}</svg>
);
const V007: React.FC<{ t: number }> = ({ t }) => {
  const up = K("b007", "upload");
  const dotP = ((t - up) % 1.2) / 1.2;
  return (
    <Sc t={t} from={S("b007")} to={NX("b007")}>
      <Pop t={t} at={K("b007", "screen")} x={180} y={140} w={260} h={220}><Monitor /><XMark s={220} /></Pop>
      <Pop t={t} at={K("b007", "keyboard")} x={160} y={420} w={300} h={160}><Keyboard /><div style={{ position: "absolute", left: 70, top: 0 }}><XMark s={160} /></div></Pop>
      <Heading t={t} at={K("b007", "keyboard")} x={60} w={520} y={640} text="not needed" color={RED} size={60} font="hand" />
      <Pic t={t} at={K("b007", "program")} src="b_upload.png" x={760} y={150} w={760} />
      {t >= up + 0.3 && t < NX("b007") && <div style={{ position: "absolute", left: lerp(1000, 1330, dotP), top: lerp(560, 640, dotP), width: 34, height: 34, borderRadius: 17, background: C.mint, boxShadow: `0 0 24px ${C.mint}` }} />}
      <Chip t={t} at={up} x={800} y={880} w={300} big="UPLOAD" color={C.copper} size={56} />
      <Chip t={t} at={K("b007", "itself")} x={1130} y={880} w={520} big="runs by itself" color={C.mint} size={56} />
    </Sc>
  );
};
const CODE = ["void setup() {", "  pinMode(13, OUTPUT);", "}", "void loop() {", "  digitalWrite(13, HIGH);", "}"];
const V008: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b008")} to={NX("b008")}>
    <Heading t={t} at={LS("b008")} y={110} text="PROGRAM  =  SKETCH" color={C.mint} size={110} />
    <Pop t={t} at={LS("b008") + 0.4} x={460} y={330} w={1000} h={520} dy={14}>
      <Sketch w={1000} h={520} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
      <div style={{ position: "absolute", left: 50, top: 40 }}>
        {CODE.map((l, i) => t >= LS("b008") + 0.5 + i * 0.18 && <div key={i} style={{ fontFamily: "DtMono", fontWeight: 500, fontSize: 50, lineHeight: "74px", whiteSpace: "pre", color: C.mint }}>{l}</div>)}
      </div>
    </Pop>
  </Sc>
);

/* ============ b009: chip is not the board (real UNO R3 photo) ============ */
const UAR = 1000 / 750, UW = 1000, UX = 460, UY = 120;
const UR = {
  chip: [0.475, 0.58, 0.9, 0.745] as Rc,
  usb: [0.05, 0.21, 0.255, 0.41] as Rc,
  power: [[0.107, 0.71, 0.287, 0.86], [0.21, 0.595, 0.253, 0.695]] as Rc[],
  hdr: [[0.335, 0.08, 0.912, 0.14], [0.452, 0.865, 0.703, 0.905], [0.72, 0.865, 0.917, 0.905]] as Rc[],
};
Q(K("b009", "chip"), "scan_beep_1", 0.07, 0.4);
Q(K("b009", "usb"), "ui_pop_3", 0.1, 0.4);
Q(K("b009", "power"), "ui_pop_3", 0.1, 0.4);
Q(K("b009", "headers"), "ui_pop_3", 0.1, 0.4);
const V009: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b009")} to={NX("b009")}>
    <Photo t={t} at={LS("b009") - 0.1} src="uno_r3.jpg" x={UX} y={UY} w={UW} aspect={UAR}>
      <BBox t={t} at={K("b009", "chip")} w={UW} h={UW / UAR} r={UR.chip} label="THE CHIP" color={C.mint} pos="t" />
      <BBox t={t} at={K("b009", "usb")} w={UW} h={UW / UAR} r={UR.usb} label="USB PORT" color={C.copper} pos="b" />
      <BBox t={t} at={K("b009", "power")} w={UW} h={UW / UAR} r={UR.power} label="POWER PART" color={C.orange} pos="t" dy={-6} />
      <BBox t={t} at={K("b009", "headers")} w={UW} h={UW / UAR} r={UR.hdr} label="PIN HEADERS" color={BLUE} pos="t" />
    </Photo>
    <Heading t={t} at={K("b009", "board")} y={900} text="chip + parts around it = the BOARD" color={C.ink} size={58} font="hand" />
  </Sc>
);
const R010 = <></>; void R010;

/* ============ b011-b013: chip families ============ */
type Fam = { name: string; col: string; boards: { src: string; ar: number; name: string; at: () => number }[] };
const FAMS: Fam[] = [
  { name: "AVR", col: C.mint, boards: [
    { src: "uno_r3.jpg", ar: 1000 / 750, name: "UNO R3", at: () => K("b011", "uno") },
    { src: "nano.jpg", ar: 1400 / 567, name: "NANO", at: () => K("b011", "nano") },
    { src: "mega_2560_rev3.jpg", ar: 1400 / 728, name: "MEGA", at: () => K("b011", "mega") }] },
  { name: "ARM", col: C.copper, boards: [
    { src: "uno_r4_minima.jpg", ar: 1400 / 1053, name: "UNO R4", at: () => K("b012", "arm") + 0.2 },
    { src: "giga_r1_wifi.jpg", ar: 1400 / 724, name: "GIGA", at: () => K("b012", "arm") + 0.45 },
    { src: "portenta_h7.jpg", ar: 1400 / 1057, name: "PORTENTA", at: () => K("b012", "arm") + 0.7 }] },
  { name: "ESP32", col: C.orange, boards: [{ src: "nano_esp32.jpg", ar: 1400 / 569, name: "NANO ESP32", at: () => K("b012", "esp32") + 0.1 }] },
  { name: "RP2040", col: BLUE, boards: [{ src: "nano_rp2040_connect.jpg", ar: 1400 / 569, name: "NANO RP2040", at: () => K("b012", "rp2040") + 0.1 }] },
];
const FAT = [() => K("b011", "families"), () => K("b012", "arm"), () => K("b012", "esp32"), () => K("b012", "rp2040")];
FAT.forEach((f) => Q(f(), "ui_confirm_2", 0.1, 0.5));
const V011: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b011")} to={NX("b013")}>
    <Heading t={t} at={LS("b011")} y={50} text="CHIP FAMILIES" color={C.ink} size={90} />
    {FAMS.map((f, i) => {
      const x = 70 + i * 455, at0 = i === 0 ? K("b011", "avr") - 0.6 : FAT[i]();
      return (
        <React.Fragment key={f.name}>
          <Term t={t} at={Math.min(at0, f.boards[0].at() - 0.2)} x={x} y={160} w={420} term={f.name} color={f.col} size={72} />
          {f.boards.map((b, j) => {
            const w = 240, h = w / b.ar;
            const y0 = 320 + f.boards.slice(0, j).reduce((a, q) => a + w / q.ar + 58, 0);
            return (
              <React.Fragment key={b.name}>
                <Photo t={t} at={b.at()} src={b.src} x={x + 90} y={y0} w={w} aspect={b.ar} />
                <Pop t={t} at={b.at() + 0.2} x={x} y={y0 + h + 8} w={420} dy={6}><div style={{ textAlign: "center" }}><T size={26} font="mono" color={f.col}>{b.name}</T></div></Pop>
              </React.Fragment>
            );
          })}
        </React.Fragment>
      );
    })}
    <Heading t={t} at={K("b013", "strengths")} x={960} w={900} y={700} text="each family has its own strengths" color={C.grey} size={46} font="hand" />
  </Sc>
);

/* ============ b014-b017: bits ============ */
const BitRow: React.FC<{ t: number; at: number; n: number; x: number; y: number; cell: number; color: string; fill?: number }> = ({ t, at, n, x, y, cell, color, fill = 1 }) => {
  const p = prog(t, at, at + 0.9);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", gap: cell * 0.18 }}>
      {Array.from({ length: n }).map((_, i) => {
        const on = i < Math.floor(p * n * fill + 0.001);
        return <div key={i} style={{ width: cell, height: cell, borderRadius: cell * 0.22, background: on ? color : "rgba(240,239,237,0.06)", border: `3px solid ${on ? color : C.dim}`, boxShadow: on ? `0 0 ${cell * 0.4}px ${color}88` : "none", opacity: t >= at ? 1 : 0 }} />;
      })}
    </div>
  );
};
Q(K("b014", "8"), "ui_pop_3", 0.1, 0.4);
Q(K("b014", "32"), "ui_pop_3", 0.1, 0.4);
const V014: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b014")} to={NX("b014")}>
    <Term t={t} at={K("b014", "8")} x={330} y={360} w={560} term="8-BIT" color={C.copper} size={110} />
    <Term t={t} at={K("b014", "32")} x={1030} y={360} w={560} term="32-BIT" color={C.mint} size={110} />
    <Heading t={t} at={K("b014", "matter")} y={640} text="why do they matter?" color={C.ink} size={70} font="hand" />
  </Sc>
);
/* b015: the chip counts all the time */
Q(K("b015", "ticks"), "clock_tick_1", 0.08, 0.6);
Q(K("b015", "sensor"), "scan_beep_2", 0.07, 0.5);
Q(K("b015", "math"), "rating_ding_4", 0.08, 0.8);
const V015: React.FC<{ t: number }> = ({ t }) => {
  const c0 = LS("b015");
  const n = Math.floor(Math.max(0, t - c0) * 37);
  return (
    <Sc t={t} from={S("b015")} to={NX("b015")}>
      <Heading t={t} at={LS("b015")} y={90} text="A CHIP COUNTS ALL THE TIME" color={C.ink} size={80} />
      <Pop t={t} at={LS("b015") + 0.2} x={460} y={240} w={1000} h={220}>
        <Sketch w={1000} h={220} color={C.copper} fill="rgba(0,0,0,0.3)" r={30} />
        <div style={{ position: "absolute", left: 0, top: 40, width: 1000, textAlign: "center", fontFamily: "DtMono", fontSize: 120, color: C.copper }}>{fmt(n)}</div>
      </Pop>
      <Chip t={t} at={K("b015", "ticks")} x={170} y={560} w={500} big="clock ticks" color={C.mint} size={56} />
      <Chip t={t} at={K("b015", "time", 2)} x={710} y={560} w={500} big="time" color={C.copper} size={56} />
      <Chip t={t} at={K("b015", "sensor")} x={1250} y={560} w={500} big="sensor readings" color={C.orange} size={56} />
      <Heading t={t} at={K("b015", "math")} y={790} text="counting  =  math" color={C.mint} size={110} />
    </Sc>
  );
};
/* b016-b017: bits decide the biggest number */
Q(K("b017", "8"), "data_blips_1", 0.07, 0.9);
Q(K("b017", "16"), "data_blips_1", 0.07, 0.9);
Q(K("b017", "32"), "data_blips_2", 0.07, 0.9);
const V016: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b016")} to={NX("b017")}>
    <Heading t={t} at={LS("b016")} y={70} text="bits = the biggest number in one step" color={C.ink} size={66} font="hand" />
    {[["8", 8, 66, C.copper, "255"], ["16", 16, 52, C.orange, "65,535"], ["32", 32, 30, C.mint, "4,294,967,295"]].map(([w, n, cell, col, max], i) => {
      const at = K("b017", w as string);
      return (
        <React.Fragment key={w as string}>
          <Pop t={t} at={at} x={70} y={250 + i * 250} w={240} dy={8}><T size={64} color={col as string}>{w}-BIT</T></Pop>
          <BitRow t={t} at={at} n={n as number} x={320} y={250 + i * 250 + (66 - (cell as number)) / 2} cell={cell as number} color={col as string} />
          <Pop t={t} at={at + 0.9} x={320} y={250 + i * 250 + 90} w={1500} dy={8}><T size={56} font="mono" color={col as string}>up to {max}</T></Pop>
        </React.Fragment>
      );
    })}
  </Sc>
);

/* ============ b018-b020: counting milliseconds, cart vs truck ============ */
Q(K("b018", "minute"), "coins_1", 0.06, 0.8);
Q(K("b018", "day"), "coins_1", 0.07, 0.8);
const V018: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b018", "milliseconds"), m = K("b018", "minute") + 0.8, d = K("b018", "day") + 0.9;
  let v = 0;
  if (t < m) v = 60000 * eo(prog(t, a, m)); else v = lerp(60000, 86400000, eo(prog(t, m, d)));
  return (
    <Sc t={t} from={S("b018")} to={NX("b018")}>
      <Heading t={t} at={LS("b018")} y={90} text="ARDUINO COUNTS MILLISECONDS" color={C.ink} size={76} />
      <Pop t={t} at={a} x={310} y={280} w={1300} h={260}>
        <Sketch w={1300} h={260} color={C.mint} fill="rgba(0,0,0,0.3)" r={30} />
        <div style={{ position: "absolute", left: 0, top: 50, width: 1300, textAlign: "center", fontFamily: "DtMono", fontSize: 140, color: C.mint }}>{fmt(v)}</div>
      </Pop>
      <Chip t={t} at={K("b018", "minute")} x={310} y={640} w={620} big="1 minute = 60,000" color={C.copper} size={56} />
      <Chip t={t} at={K("b018", "day")} x={990} y={640} w={620} big="1 day = 86,400,000" color={C.orange} size={56} />
    </Sc>
  );
};
Q(K("b019", "pieces"), "whoosh_hit_3", 0.08, 0.8);
Q(K("b020", "whole"), "impact_soft_1", 0.1, 0.8);
const V019: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b019")} to={NX("b020")}>
    <Term t={t} at={LS("b019")} x={150} y={80} w={640} term="8-BIT CHIP" color={C.copper} size={80} />
    <Pic t={t} at={LS("b019") + 0.2} src="b_cart.png" x={200} y={250} w={540} />
    <Heading t={t} at={K("b019", "255")} x={60} w={820} y={800} text="holds up to 255 per step" color={C.copper} size={50} font="hand" />
    <Chip t={t} at={K("b019", "pieces")} x={130} y={880} w={680} big="big number = many small steps" color={C.copper} size={42} />
    <Term t={t} at={LS("b020")} x={1130} y={80} w={640} term="32-BIT CHIP" color={C.mint} size={80} />
    <Pic t={t} at={LS("b020") + 0.2} src="b_truck.png" x={1180} y={250} w={540} />
    <Heading t={t} at={K("b020", "whole")} x={1040} w={820} y={800} text="the whole number at once" color={C.mint} size={50} font="hand" />
    <Chip t={t} at={K("b020", "fewer")} x={1110} y={880} w={630} big="fewer steps = more speed" color={C.mint} size={44} />
  </Sc>
);
const V021: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b021" lines={["more bits", "bigger numbers in one step"]} />;

/* ============ b022-b023: the clock is a metronome ============ */
const Metro: React.FC<{ t: number; at: number; x: number; y: number; s?: number; hz?: number }> = ({ t, at, x, y, s = 1, hz = 1.2 }) => {
  if (t < at) return null;
  const ph = (t - at) * hz * Math.PI;
  const ang = Math.sin(ph) * 26;
  return (
    <svg width={420 * s} height={520 * s} style={{ position: "absolute", left: x, top: y, filter: "url(#wob)", overflow: "visible" }}>
      <g transform={`scale(${s})`}>
        <path d="M120 480 L300 480 L250 40 L170 40 Z" fill="rgba(227,176,75,0.18)" stroke={C.copper} strokeWidth={10} strokeLinejoin="round" />
        <rect x={100} y={480} width={220} height={26} rx={8} fill={C.copper} />
        <g transform={`rotate(${ang} 210 430)`}>
          <path d="M210 430 L210 70" stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
          <rect x={188} y={150} width={44} height={44} rx={8} fill={C.mint} />
        </g>
        <circle cx={210} cy={430} r={14} fill={C.ink} />
      </g>
    </svg>
  );
};
const TICKT = (a: number, n: number, hz: number) => Array.from({ length: n }).map((_, i) => a + (i + 0.5) / hz);
TICKT(K("b022", "metronome"), 6, 1.2).forEach((x) => Q(x, "clock_tick_1", 0.05, 0.3));
const V022: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b022", "metronome"), st = K("b023", "tick");
  const steps = t < st ? 0 : Math.min(8, 1 + Math.floor((t - st) * 1.2));
  return (
    <Sc t={t} from={S("b022")} to={NX("b023")}>
      <Heading t={t} at={K("b022", "clock")} y={80} text="EVERY CHIP HAS A CLOCK" color={C.ink} size={84} />
      <Metro t={t} at={a} x={260} y={280} hz={1.2} />
      <Heading t={t} at={a} x={150} w={640} y={830} text="tick... tick... tick" color={C.copper} size={60} font="hand" />
      {t >= st && Array.from({ length: steps }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 860 + (i % 4) * 250, top: 330 + Math.floor(i / 4) * 230, width: 210, height: 190, borderRadius: 24, border: `5px solid ${C.mint}`, background: "rgba(124,255,178,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "DtMono", fontSize: 46, color: C.mint, filter: "url(#wob)" }}>STEP {i + 1}</div>
      ))}
      <Heading t={t} at={K("b023", "step")} x={800} w={1100} y={830} text="one tick = one small step of work" color={C.mint} size={56} font="hand" />
    </Sc>
  );
};

/* ============ b024-b025: hertz ============ */
Q(K("b024", "hertz"), "ui_pop_3", 0.1, 0.4);
Q(K("b025", "gigahertz"), "riser_short_3", 0.08, 1.0);
const Phone: React.FC = () => (
  <svg width={200} height={340} style={{ filter: "url(#wob)" }}><rect x={20} y={10} width={160} height={310} rx={28} fill="rgba(240,239,237,0.06)" stroke={C.ink} strokeWidth={9} /><rect x={42} y={50} width={116} height={210} rx={10} fill="rgba(124,255,178,0.15)" /><circle cx={100} cy={290} r={12} fill={C.ink} /></svg>
);
const V024: React.FC<{ t: number }> = ({ t }) => {
  const m = K("b024", "million");
  const c = t < m ? 0 : Math.min(1000000, (t - m) * 900000);
  return (
    <Sc t={t} from={S("b024")} to={NX("b025")}>
      <Term t={t} at={K("b024", "hertz")} x={110} y={90} w={700} term="HERTZ (Hz)" mean="TICKS PER SECOND" color={C.mint} size={84} />
      <Term t={t} at={K("b024", "1")} x={110} y={340} w={700} term="1 MHz" mean="ONE MILLION TICKS / SECOND" color={C.copper} size={84} />
      <Pop t={t} at={m} x={110} y={580} w={700} h={140}><Sketch w={700} h={140} color={C.copper} fill="rgba(0,0,0,0.3)" r={24} /><div style={{ position: "absolute", left: 0, top: 30, width: 700, textAlign: "center", fontFamily: "DtMono", fontSize: 72, color: C.copper }}>{fmt(c)}</div></Pop>
      <Term t={t} at={K("b025", "gigahertz")} x={1000} y={90} w={820} term="1 GHz = 1000 MHz" mean="ONE BILLION TICKS / SECOND" color={C.orange} size={74} />
      <Pop t={t} at={K("b025", "phone")} x={1310} y={360} w={200} h={340}><Phone /></Pop>
      <Heading t={t} at={K("b025", "phone")} x={1000} w={820} y={730} text="your phone: gigahertz" color={C.orange} size={56} font="hand" />
    </Sc>
  );
};

/* ============ b026: speed bars ============ */
const BARS: { src: string; ar: number; lab: string; mhz: number; col: string; w: string; nth?: number }[] = [
  { src: "uno_r3.jpg", ar: 1000 / 750, lab: "UNO R3   16 MHz", mhz: 16, col: C.mint, w: "16" },
  { src: "portenta_h7.jpg", ar: 1400 / 1057, lab: "UP TO 480 MHz", mhz: 480, col: C.copper, w: "480" },
  { src: "uno_q_4gb.jpg", ar: 1400 / 1083, lab: "UNO Q   2 GHz", mhz: 2000, col: C.orange, w: "q" },
];
BARS.forEach((b) => Q(K("b026", b.w), "ui_slide_in_3", 0.09, 0.6));
const V026: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b026")} to={NX("b026")}>
    {BARS.map((b, i) => {
      const at = K("b026", b.w), y = 110 + i * 300, p = eo(prog(t, at + 0.2, at + 1.2));
      const bw = Math.max(16, (b.mhz / 2000) * 1180) * p;
      return (
        <React.Fragment key={b.w}>
          <Photo t={t} at={at} src={b.src} x={80} y={y} w={300} aspect={b.ar} />
          {t >= at && <div style={{ position: "absolute", left: 470, top: y + 60, width: bw, height: 90, borderRadius: 18, background: b.col, boxShadow: `0 0 30px ${b.col}66` }} />}
          <Pop t={t} at={at + 0.4} x={470} y={y + 165} w={1300} dy={6}><T size={50} font="mono" color={b.col}>{b.lab}</T></Pop>
        </React.Fragment>
      );
    })}
  </Sc>
);

/* ============ b027-b028: same ticks, more work ============ */
Q(K("b027", "stronger"), "ui_confirm_3", 0.1, 0.5);
const V027: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b027")} to={NX("b028")}>
    <Heading t={t} at={LS("b027")} y={60} text="ticks are not the whole story" color={C.ink} size={70} font="hand" />
    <Pic t={t} at={LS("b027") + 0.3} src="b_worker1.png" x={230} y={190} w={560} />
    <Chip t={t} at={LS("b027") + 0.5} x={240} y={760} w={540} big="1 tick: 1 brick" color={C.copper} size={54} />
    <Pic t={t} at={K("b027", "stronger")} src="b_worker4.png" x={1130} y={190} w={560} />
    <Chip t={t} at={K("b027", "stronger") + 0.2} x={1140} y={760} w={540} big="1 tick: 4 bricks" color={C.mint} size={54} />
    <Heading t={t} at={K("b028", "16")} y={920} text="16 MHz  ≠  16 MHz" color={C.orange} size={90} />
  </Sc>
);

/* ============ b029-b030: why speed matters, faster is not always better ============ */
Q(K("b029", "sensors"), "ui_pop_4", 0.1, 0.4);
Q(K("b029", "math"), "ui_pop_4", 0.1, 0.4);
Q(K("b029", "music"), "ui_pop_4", 0.1, 0.4);
Q(K("b029", "camera"), "ui_pop_4", 0.1, 0.4);
const USE: { w: string; src?: string; txt: string; col: string; glyph?: string }[] = [
  { w: "sensors", src: "part_distance.png", txt: "many sensors", col: C.mint },
  { w: "math", txt: "more math", col: C.copper, glyph: "+ − × ÷" },
  { w: "music", txt: "music", col: C.orange, glyph: "♪ ♫" },
  { w: "camera", src: "b_camera_mod.png", txt: "a camera", col: BLUE },
];
const V029: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b029")} to={NX("b029")}>
    <Heading t={t} at={LS("b029")} y={90} text="A FAST CHIP CAN HANDLE..." color={C.ink} size={80} />
    {USE.map((u, i) => (
      <Pop key={u.w} t={t} at={K("b029", u.w)} x={90 + i * 445} y={300} w={410} h={520} dy={14}>
        <Sketch w={410} h={520} color={u.col} fill="rgba(7,38,28,0.9)" r={28} />
        {u.src ? <Img src={img(u.src)} style={{ position: "absolute", left: 55, top: 50, width: 300, height: 300, objectFit: "contain" }} /> : <div style={{ position: "absolute", left: 0, top: 120, width: 410, textAlign: "center", fontFamily: "DtMono", fontSize: 76, color: u.col }}>{u.glyph}</div>}
        <div style={{ position: "absolute", left: 0, top: 400, width: 410, textAlign: "center" }}><T size={52} color={u.col}>{u.txt}</T></div>
      </Pop>
    ))}
  </Sc>
);
Q(K("b030", "power"), "downlifter_2", 0.08, 1.0);
const Battery: React.FC<{ level: number; color: string }> = ({ level, color }) => (
  <svg width={360} height={170} style={{ filter: "url(#wob)" }}>
    <rect x={10} y={20} width={300} height={130} rx={18} fill="none" stroke={C.ink} strokeWidth={8} />
    <rect x={312} y={60} width={30} height={50} rx={6} fill={C.ink} />
    <rect x={26} y={36} width={268 * clamp(level)} height={98} rx={10} fill={level < 0.25 ? RED : color} />
  </svg>
);
const V030: React.FC<{ t: number }> = ({ t }) => {
  const a = K("b030", "power");
  return (
    <Sc t={t} from={S("b030")} to={NX("b030")}>
      <Heading t={t} at={LS("b030")} y={80} text="faster is not always better" color={C.ink} size={70} font="hand" />
      <Pop t={t} at={a} x={170} y={260} w={700} h={480}>
        <div style={{ textAlign: "center" }}><T size={56} color={C.orange}>FAST CHIP</T></div>
        <div style={{ position: "absolute", left: 170, top: 110 }}><Battery level={1 - 0.85 * prog(t, a, a + 2.5)} color={C.orange} /></div>
        <div style={{ position: "absolute", left: 0, top: 320, width: 700, textAlign: "center" }}><T size={44} font="hand" color={C.grey}>uses more power</T></div>
      </Pop>
      <Pop t={t} at={K("b030", "blinking")} x={1050} y={260} w={700} h={480}>
        <div style={{ textAlign: "center" }}><T size={56} color={C.mint}>BLINKING LIGHT</T></div>
        <Img src={img("part_led.png")} style={{ position: "absolute", left: 230, top: 100, width: 240, height: 240, objectFit: "contain", opacity: 0.55 + 0.45 * (Math.sin(t * 6) > 0 ? 1 : 0) }} />
      </Pop>
      <Chip t={t} at={K("b030", "perfect")} x={1050} y={780} w={700} big="a slow chip is perfect" color={C.mint} size={52} />
    </Sc>
  );
};
const V031: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b031" lines={["speed = work per second", "only as much as you need"]} />;

/* ============ b032-b034: cores ============ */
Q(K("b032", "core"), "ui_pop_3", 0.1, 0.4);
Q(K("b033", "two", 1), "ui_confirm_4", 0.1, 0.5);
Q(K("b034", "big"), "ui_pop_3", 0.1, 0.4);
const V032: React.FC<{ t: number }> = ({ t }) => {
  const two = t >= K("b033", "two", 1), big = t >= K("b034", "big");
  return (
    <Sc t={t} from={S("b032")} to={NX("b034")}>
      <Heading t={t} at={LS("b032")} y={70} text="CORE = ONE BRAIN" color={C.mint} size={96} />
      {!big && <DChip t={t} x={720} y={290} s={480} brains={two ? 2 : 1} />}
      {two && !big && <Heading t={t} at={K("b033", "two", 1)} y={900} text="two brains, working at the same time" color={C.copper} size={56} font="hand" />}
      {big && (
        <>
          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}>
            <g transform="translate(700,560)"><Brain r={210} color={C.mint} spin={t * 220} /></g>
            <g transform="translate(1320,600)"><Brain r={110} color={C.copper} spin={t * 90} /></g>
          </svg>
          <Chip t={t} at={K("b034", "big")} x={450} y={860} w={520} big="big, fast core" color={C.mint} size={54} />
          <Chip t={t} at={K("b034", "second")} x={1080} y={860} w={520} big="second, slower core" color={C.copper} size={50} />
        </>
      )}
    </Sc>
  );
};
const V035: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b035" lines={["more cores", "more than one job at the same time"]} />;

/* ============ b036-b040: memory as a bookshelf, a desk and a sticky note ============ */
Q(K("b036", "bookshelf"), "ui_pop_4", 0.1, 0.4);
Q(K("b036", "desk"), "ui_pop_4", 0.1, 0.4);
Q(K("b037", "off"), "downlifter_2", 0.08, 1.0);
Q(K("b038", "cleared"), "whoosh_fast", 0.1, 0.6);
Q(K("b039", "sticky"), "ui_pop_3", 0.1, 0.4);
Q(K("b040", "flash"), "whoosh_hit_3", 0.08, 0.8);
const PowerOff: React.FC<{ t: number; at: number; x: number; y: number }> = ({ t, at, x, y }) => (
  <Pop t={t} at={at} x={x} y={y} w={380} h={100} dy={8}>
    <div style={{ display: "flex", alignItems: "center", gap: 14, whiteSpace: "nowrap" }}>
      <svg width={90} height={90} style={{ filter: "url(#wob)" }}><path d="M45 12 V45" stroke={RED} strokeWidth={10} strokeLinecap="round" /><path d="M25 26 A 28 28 0 1 0 65 26" stroke={RED} strokeWidth={10} fill="none" strokeLinecap="round" /></svg>
      <T size={50} color={RED}>POWER OFF</T>
    </div>
  </Pop>
);
const VALS = ["temp = 23", "count = 41", "x = 5"];
const V036: React.FC<{ t: number }> = ({ t }) => {
  const off1 = K("b037", "off"), clr = K("b038", "cleared");
  const deskFade = 1 - prog(t, clr, clr + 0.6);
  return (
    <Sc t={t} from={S("b036")} to={NX("b038")}>
      <Pic t={t} at={K("b036", "bookshelf")} src="b_bookshelf.png" x={170} y={160} w={560} />
      <Pic t={t} at={K("b036", "desk")} src="b_desk.png" x={1130} y={160} w={600} />
      <Term t={t} at={K("b037", "flash")} x={200} y={740} w={500} term="FLASH" mean="KEEPS YOUR PROGRAM" color={C.mint} size={76} />
      <PowerOff t={t} at={off1} x={180} y={70} />
      <Pop t={t} at={off1 + 0.5} x={560} y={70} w={240} dy={6}><T size={52} color={C.mint}>STAYS ✓</T></Pop>
      <Term t={t} at={K("b038", "sram")} x={1130} y={740} w={600} term="SRAM" mean="HOLDS VALUES WHILE RUNNING" color={C.copper} size={76} />
      {VALS.map((v, i) => {
        const at = K("b038", "values") + i * 0.2;
        const fall = eo(prog(t, clr, clr + 0.6));
        return (
          <Pop key={v} t={t} at={at} x={1190 + i * 170} y={215 + (i % 2) * 60 + fall * 160} w={260} dy={8} style={{ opacity: deskFade }}>
            <div style={{ background: C.bg, border: `4px solid ${C.copper}`, borderRadius: 12, padding: "6px 14px", display: "inline-block" }}><T size={34} font="mono" color={C.copper}>{v}</T></div>
          </Pop>
        );
      })}
      <PowerOff t={t} at={K("b038", "off")} x={1140} y={70} />
      <Pop t={t} at={clr + 0.3} x={1480} y={60} w={300} dy={6}><T size={52} color={RED}>CLEARED</T></Pop>
    </Sc>
  );
};
const BRD3: { src: string; ar: number; w: string }[] = [
  { src: "uno_r3.jpg", ar: 1000 / 750, w: "uno" },
  { src: "nano.jpg", ar: 1400 / 567, w: "nano" },
  { src: "mega_2560_rev3.jpg", ar: 1400 / 728, w: "mega" },
];
const V039: React.FC<{ t: number }> = ({ t }) => {
  const mv = eo(prog(t, K("b040", "flash") - 0.2, K("b040", "flash") + 0.6));
  return (
    <Sc t={t} from={S("b039")} to={NX("b040")}>
      {BRD3.map((b, i) => <Photo key={b.w} t={t} at={K("b039", b.w)} src={b.src} x={80 + i * 330} y={110} w={300} aspect={b.ar} />)}
      <Pic t={t} at={LS("b040") + 0.1} src="b_bookshelf.png" x={300} y={360} w={460} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${-mv * 760}px, ${mv * 140}px) scale(${1 - 0.45 * mv})`, transformOrigin: "1300px 450px" }}>
        <Pic t={t} at={K("b039", "eeprom")} src="b_sticky.png" x={1070} y={200} w={480} rot={-4} />
      </div>
      <Term t={t} at={K("b039", "eeprom")} x={1050} y={710} w={520} term="EEPROM" mean="A FEW SMALL VALUES" color={C.orange} size={76} />
      <Heading t={t} at={K("b039", "power")} x={80} w={1000} y={430} text="kept even without power" color={C.orange} size={54} font="hand" out={K("b040", "flash") - 0.3} />
      <Chip t={t} at={K("b040", "flash")} x={160} y={860} w={760} big="other boards: saved in flash" color={C.mint} size={46} />
    </Sc>
  );
};

/* ============ b041: extra memory ============ */
Q(K("b041", "flash"), "ui_pop_4", 0.1, 0.4);
Q(K("b041", "sd"), "ui_pop_4", 0.1, 0.4);
const SDCard: React.FC = () => (
  <svg width={260} height={320} style={{ filter: "url(#wob)" }}><path d="M30 20 H180 L230 70 V300 H30 Z" fill="rgba(154,208,255,0.15)" stroke={BLUE} strokeWidth={9} strokeLinejoin="round" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={60 + i * 30} y={40} width={16} height={46} rx={3} fill={C.copper} />)}</svg>
);
const V041: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b041")} to={NX("b041")}>
    <Heading t={t} at={LS("b041")} y={90} text="EXTRA MEMORY" color={C.ink} size={96} />
    <Pop t={t} at={K("b041", "flash")} x={430} y={330} w={420} h={420}><DChipStatic s={300} /></Pop>
    <Chip t={t} at={K("b041", "flash")} x={330} y={800} w={560} big="external flash" color={C.mint} size={56} />
    <Pop t={t} at={K("b041", "sd")} x={1150} y={320} w={260} h={320}><SDCard /></Pop>
    <Chip t={t} at={K("b041", "sd")} x={1010} y={800} w={560} big="SD card" color={BLUE} size={56} />
  </Sc>
);
const DChipStatic: React.FC<{ s: number }> = ({ s }) => <DChip t={0} x={40} y={40} s={s} />;

/* ============ b042-b043: memory size scale ============ */
Q(K("b042", "kilobytes"), "ui_slide_in_3", 0.09, 0.6);
Q(K("b043", "megabytes"), "ui_slide_in_3", 0.09, 0.6);
Q(K("b043", "gigabytes"), "riser_short_3", 0.08, 1.0);
const V042: React.FC<{ t: number }> = ({ t }) => {
  const st = [
    { at: K("b042", "kilobytes"), x: 260, lab: "KB", what: "a blinking light", col: C.mint, src: "part_led.png", s: 230 },
    { at: K("b043", "camera"), x: 860, lab: "MB", what: "a camera, tiny AI", col: C.copper, src: "b_camera_mod.png", s: 280 },
    { at: K("b043", "gigabytes"), x: 1460, lab: "GB", what: "big AI", col: C.orange, src: "b_ai_chip.png", s: 330 },
  ];
  const lineP = eo(prog(t, LS("b042"), LS("b042") + 0.8));
  return (
    <Sc t={t} from={S("b042")} to={NX("b043")}>
      <Heading t={t} at={LS("b042")} y={70} text="memory size decides what you can build" color={C.ink} size={62} font="hand" />
      <div style={{ position: "absolute", left: 200, top: 740, width: 1520 * lineP, height: 12, borderRadius: 6, background: C.grey }} />
      {st.map((s) => (
        <React.Fragment key={s.lab}>
          <Pic t={t} at={s.at} src={s.src} x={s.x - s.s / 2 + 100} y={700 - s.s} w={s.s} />
          <Pop t={t} at={s.at} x={s.x} y={770} w={200} dy={8}><div style={{ textAlign: "center" }}><T size={90} color={s.col}>{s.lab}</T></div></Pop>
          <Pop t={t} at={s.at + 0.2} x={s.x - 100} y={890} w={400} dy={8}><div style={{ textAlign: "center" }}><T size={42} font="hand" color={C.grey}>{s.what}</T></div></Pop>
        </React.Fragment>
      ))}
    </Sc>
  );
};

/* ============ b044: memory runs out ============ */
Q(K("b044", "fit"), "lock_snap_3", 0.1, 0.5);
Q(K("b044", "strangely"), "glitch_3", 0.08, 0.8);
const V044: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("b044"), fit = K("b044", "fit"), str = K("b044", "strangely");
  const fill = eo(prog(t, a, fit));
  const bounce = t > fit ? Math.abs(Math.sin((t - fit) * 9)) * 40 * Math.max(0, 1 - (t - fit) * 0.8) : 0;
  const gl = t > str ? (Math.sin(t * 60) > 0 ? 6 : -6) : 0;
  return (
    <Sc t={t} from={S("b044")} to={NX("b044")}>
      <Heading t={t} at={a} y={50} text="when memory runs out..." color={C.ink} size={70} font="hand" />
      <Pop t={t} at={a} x={560} y={330} w={800} h={420}>
        <Sketch w={800} h={420} color={fill > 0.95 ? RED : C.copper} fill="rgba(0,0,0,0.3)" r={30} />
        <div style={{ position: "absolute", left: 24, bottom: 24, width: 752, height: 372 * fill, borderRadius: 18, background: fill > 0.95 ? "rgba(255,107,107,0.45)" : "rgba(227,176,75,0.35)" }} />
        <div style={{ position: "absolute", left: 0, top: 160, width: 800, textAlign: "center" }}><T size={70} font="mono" color={C.ink}>MEMORY {Math.round(fill * 100)}%</T></div>
      </Pop>
      <Pop t={t} at={fit - 0.4} x={760} y={175 - bounce} w={400} h={120}>
        <div style={{ width: 400, height: 120, borderRadius: 18, border: `5px solid ${C.mint}`, background: "rgba(124,255,178,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}><T size={46} font="mono" color={C.mint}>PROGRAM</T></div>
      </Pop>
      <Chip t={t} at={fit} x={330} y={800} w={600} big="will not fit" color={RED} size={60} />
      <Pop t={t} at={str} x={1000 + gl} y={800} w={600} h={118}><Sketch w={600} h={118} color={RED} fill="rgba(7,38,28,0.9)" r={22} /><div style={{ position: "absolute", left: 30, top: 10 }}><T size={60} color={RED}>acts strangely ?!#</T></div></Pop>
    </Sc>
  );
};
const V010: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b010" lines={["the chip is the brain", "the board is the brain with everything it needs"]} />;
const V045: React.FC<{ t: number }> = ({ t }) => <Remember t={t} id="b045" lines={["flash keeps the program", "SRAM holds the live values"]} />;

/* ============ n1e + b118: next part, subscribe ============ */
Q(K("n1e", "2"), "whoosh_fast", 0.1, 0.6);
const V1E: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("n1e")} to={NX("n1e")}>
    <Heading t={t} at={K("n1e", "2")} y={200} text="NEXT: PART 2" color={C.copper} size={140} />
    <Term t={t} at={K("n1e", "pins")} x={170} y={520} w={480} term="PINS" color={C.mint} size={80} />
    <Term t={t} at={K("n1e", "power")} x={720} y={520} w={480} term="POWER" color={C.copper} size={80} />
    <Term t={t} at={K("n1e", "wireless")} x={1270} y={520} w={480} term="WIRELESS" color={C.orange} size={80} />
  </Sc>
);
Q(K("b118", "subscribe"), "success_chime_2", 0.08, 2.0);
const V118: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={S("b118")} to={NX("b118")}>
    <Pop t={t} at={K("b118", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);

void LogoBig; void Tag; void lerp; void eo; void BD; void IMotor; void IButton; void ISun; void kk; void GC; void GN; void Arrow;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V001 t={t} /><V1S t={t} /><V004 t={t} /><V006 t={t} /><V007 t={t} /><V008 t={t} /><V009 t={t} /><V010 t={t} />
    <V011 t={t} /><V014 t={t} /><V015 t={t} /><V016 t={t} /><V018 t={t} /><V019 t={t} /><V021 t={t} />
    <V022 t={t} /><V024 t={t} /><V026 t={t} /><V027 t={t} /><V029 t={t} /><V030 t={t} /><V031 t={t} />
    <V032 t={t} /><V035 t={t} /><V036 t={t} /><V039 t={t} /><V041 t={t} /><V042 t={t} /><V044 t={t} /><V045 t={t} />
    <V1E t={t} /><V118 t={t} />
  </>
);
