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


/* ================= Video 4: Arduino Nano ================= */
const RED = "#FF6B6B", BLUE = "#9AD0FF";
const NAR = 1829 / 741; // nano.jpg aspect
const NX0 = 210, NY0 = 100, NW = 1500, NH = NW / NAR; // big photo (top, centred)

/* pin boxes measured on nano.jpg (1829 x 741 px, pin pitch 101.64 px). top row: D12..D2, GND, RST, RX0, TX1; bottom row: D13, 3.3V, REF, A0..A7, 5V, RST, GND, VIN */
const W0 = 1829, H0 = 741;
const tr = (a: number, b: number, y0 = 15, y1 = 160): Rc => [(245 + a * 101.64 - 48) / W0, y0 / H0, (245 + b * 101.64 + 48) / W0, y1 / H0];
const br = (a: number, b: number, y0 = 585, y1 = 725): Rc => [(245 + a * 101.64 - 48) / W0, y0 / H0, (245 + b * 101.64 + 48) / W0, y1 / H0];
const R = {
  chip: [565 / W0, 230 / H0, 850 / W0, 530 / H0] as Rc,
  usb: [10 / W0, 215 / H0, 395 / W0, 535 / H0] as Rc,
  dig: [tr(0, 10), tr(13, 14, 15, 205), br(0, 0)] as Rc[],
  pwm: [tr(1, 3), tr(6, 7), tr(9, 9)] as Rc[],
  ana: br(3, 10),
  anaDig: br(3, 8),
  rowTop: [175 / W0, 10 / H0, 1740 / W0, 215 / H0] as Rc,
  rowBot: [175 / W0, 580 / H0, 1740 / W0, 730 / H0] as Rc,
  p33: br(1, 1),
  p5: br(11, 11),
  gnd: [br(13, 13), tr(11, 11)] as Rc[],
  vin: br(14, 14),
  power: [br(1, 1), br(11, 14), tr(11, 11)] as Rc[],
};

const Chip: React.FC<{ t: number; at: number; x: number; y: number; big: string; sub?: string; color?: string; w?: number; size?: number }> = ({ t, at, x, y, big, sub, color = C.mint, w = 700, size = 64 }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={118} dy={10}>
    <Sketch w={w} h={118} color={color} fill="rgba(7,38,28,0.9)" r={22} />
    <div style={{ position: "absolute", left: 30, top: 10 }}>
      <T size={size} color={color}>{big}</T>
      {sub && <T size={22} font="mono" color={C.grey} style={{ marginTop: 2, letterSpacing: 1 }}>{sub}</T>}
    </div>
  </Pop>
);
const Heading: React.FC<{ t: number; at: number; x?: number; y: number; w?: number; text: string; color?: string; size?: number; font?: "brush" | "hand" | "mono" }> = ({ t, at, x = 0, y, w = 1920, text, color = C.mint, size = 72, font = "brush" }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} dy={12}><div style={{ textAlign: "center" }}><T size={size} color={color} font={font}>{text}</T></div></Pop>
);
/* the 2 x 2 chip grid under the big photo */
const SX = [210, 980], SY = [770, 900], SW = 730;
const slot = (i: number) => ({ x: SX[i % 2], y: SY[Math.floor(i / 2)], w: SW });
const SC: React.FC<{ t: number; i: number; at: number; big: string; sub?: string; color?: string; size?: number }> = ({ t, i, at, big, sub, color = C.mint, size = 60 }) => {
  const s = slot(i);
  return <Chip t={t} at={at} x={s.x} y={s.y} w={s.w} big={big} sub={sub} color={color} size={size} />;
};

/* the Nano photo (big, top) */
const NP: React.FC<{ t: number; id: string; at?: number; x?: number; y?: number; w?: number; children?: React.ReactNode }> = ({ t, id, at, x = NX0, y = NY0, w = NW, children }) => (
  <Photo t={t} at={at ?? LS(id) - 0.1} src="nano.jpg" x={x} y={y} w={w} aspect={NAR}>{children}</Photo>
);
const BB: React.FC<{ t: number; at: number; r: Rc | Rc[]; label: string; color: string; pos?: "t" | "b" | "l" | "r"; w?: number; dy?: number }> = ({ t, at, r, label, color, pos = "t", w = NW, dy = 0 }) => (
  <BBox t={t} at={at} w={w} h={w / NAR} r={r} label={label} color={color} pos={pos} dy={dy} />
);

/* ---- p01: title ---- */
Q(K("p01", "nano"), "bubble_pop_1", 0.12, 0.5);
Q(K("p01", "smaller"), "notification_ping_1", 0.08, 1.0);
const V1: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p01")} to={NX("p01")}>
    <NP t={t} id="p01" />
    <SC t={t} i={0} at={K("p01", "nano")} big="ARDUINO NANO" color={C.mint} />
    <SC t={t} i={1} at={K("p01", "same")} big="same job as the UNO" color={C.copper} size={52} />
    <SC t={t} i={2} at={K("p01", "smaller")} big="much smaller" color={C.orange} />
  </Sc>
);

/* ---- p02: what we will cover ---- */
const AG: [string, string, string][] = [["parts", "1", "MAIN PARTS"], ["pins", "2", "PINS"], ["voltage", "3", "VOLTAGE"], ["power", "4", "POWER"]];
AG.forEach(([w]) => Q(K("p02", w), "ui_click_soft_1", 0.12, 0.3));
const V2: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p02")} to={NX("p02")}>
    <NP t={t} id="p02" />
    {AG.map(([w, n, lab], i) => <SC key={w} t={t} i={i} at={K("p02", w)} big={`${n}  ${lab}`} color={[C.mint, C.copper, C.orange, BLUE][i]} />)}
  </Sc>
);

/* ---- p03: tiny computer board ---- */
Q(K("p03", "buttons"), "mouse_click_1", 0.1, 0.3);
Q(K("p03", "lights"), "light_bulb_1", 0.08, 0.8);
Q(K("p03", "motors"), "robot_servo_1", 0.08, 0.8);
const V3: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p03")} to={NX("p03")}>
    <NP t={t} id="p03" />
    <SC t={t} i={0} at={K("p03", "18")} big="18 x 45 mm" sub="TINY" color={C.mint} />
    <SC t={t} i={1} at={K("p03", "reads")} big="READS" sub="BUTTONS + SENSORS" color={C.copper} />
    <SC t={t} i={3} at={K("p03", "controls")} big="CONTROLS" sub="LIGHTS + MOTORS" color={C.orange} />
  </Sc>
);

/* ---- p04: the brain ---- */
Q(K("p04", "brain"), "gears_mechanism_1", 0.08, 1.0);
const V4: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p04")} to={NX("p04")}>
    <NP t={t} id="p04">
      <BB t={t} at={K("p04", "brain")} r={R.chip} label={t >= K("p04", "atmega328") ? "ATmega328 CHIP" : "THE BRAIN"} color={C.mint} pos="t" />
    </NP>
    <SC t={t} i={0} at={K("p04", "brain")} big="the brain" color={C.mint} />
    <SC t={t} i={1} at={K("p04", "16")} big="16 MHz" sub="CLOCK SPEED" color={C.copper} />
  </Sc>
);

/* ---- p05: memory ---- */
Q(K("p05", "32"), "bubble_pop_1", 0.1, 0.4);
Q(K("p05", "2"), "bubble_pop_1", 0.1, 0.4);
Q(K("p05", "1"), "bubble_pop_1", 0.1, 0.4);
const V5: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p05")} to={NX("p05")}>
    <NP t={t} id="p05">
      <BB t={t} at={LS("p05") + 0.2} r={R.chip} label="ATmega328 CHIP" color={C.mint} pos="t" />
    </NP>
    <SC t={t} i={0} at={K("p05", "32")} big="32 kB  FLASH" sub="KEEPS YOUR PROGRAM" color={C.mint} />
    <SC t={t} i={1} at={K("p05", "2")} big="2 kB  RAM" sub="HOLDS VALUES WHILE IT RUNS" color={C.copper} />
    <SC t={t} i={2} at={K("p05", "1")} big="1 kB  EEPROM" sub="KEEPS A FEW VALUES, POWER OFF" color={C.orange} />
    <SC t={t} i={3} at={K("p05", "bootloader")} big="2 kB: BOOTLOADER" sub="PART OF THE FLASH" color={BLUE} />
  </Sc>
);

/* ---- p06: mini-B USB ---- */
Q(K("p06", "usb"), "ui_click_soft_1", 0.12, 0.3);
const V6: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p06")} to={NX("p06")}>
    <NP t={t} id="p06">
      <BB t={t} at={K("p06", "usb")} r={R.usb} label="MINI-B USB PORT" color={C.mint} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p06", "programs")} big="PROGRAMS THE BOARD" color={C.mint} size={52} />
    <SC t={t} i={1} at={K("p06", "power")} big="ALSO GIVES POWER" color={C.orange} size={52} />
  </Sc>
);

/* ---- p07: no barrel jack ---- */
Q(K("p07", "barrel"), "error_buzz_1", 0.07, 0.6);
const V7: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p07")} to={NX("p07")}>
    <NP t={t} id="p07">
      <BB t={t} at={K("p07", "usb")} r={R.usb} label="USB" color={C.mint} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p07", "barrel")} big="NO BARREL JACK" color={RED} />
    <SC t={t} i={1} at={K("p07", "only")} big="ONLY USB + PINS" color={C.mint} />
  </Sc>
);

/* ---- p08: two rows of pins ---- */
Q(K("p08", "rows"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p08", "edges"), "ui_click_soft_1", 0.12, 0.3);
const V8: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p08")} to={NX("p08")}>
    <NP t={t} id="p08">
      <BB t={t} at={K("p08", "rows")} r={R.rowTop} label="TOP ROW" color={C.mint} pos="b" />
      <BB t={t} at={K("p08", "edges")} r={R.rowBot} label="BOTTOM ROW" color={C.orange} pos="t" />
    </NP>
    <SC t={t} i={0} at={K("p08", "rows")} big="2 ROWS OF PINS" color={C.ink} />
    <SC t={t} i={1} at={K("p08", "breadboard")} big="PLUGS INTO A BREADBOARD" color={C.copper} size={46} />
  </Sc>
);

/* ---- p09: digital pins ---- */
Q(K("p09", "digital"), "bubble_pop_1", 0.1, 0.4);
Q(K("p09", "output"), "light_bulb_1", 0.08, 0.8);
Q(K("p09", "input"), "mouse_click_1", 0.1, 0.3);
const V9: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p09")} to={NX("p09")}>
    <NP t={t} id="p09">
      <BB t={t} at={K("p09", "digital")} r={R.dig} label="14 DIGITAL PINS: D0 TO D13" color={C.mint} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p09", "on")} big="ON" color={C.mint} />
    <SC t={t} i={1} at={K("p09", "off")} big="OFF" color={C.copper} />
    <SC t={t} i={2} at={K("p09", "output")} big="OUTPUT" sub="TURN AN LED ON OR OFF" color={C.orange} />
    <SC t={t} i={3} at={K("p09", "input")} big="INPUT" sub="IS THE BUTTON PRESSED?" color={C.mint} />
  </Sc>
);

/* ---- p10: on = 5 V, off = 0 V ---- */
Q(K("p10", "5"), "electric_zap_1", 0.06, 0.6);
const V10: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p10")} to={NX("p10")}>
    <NP t={t} id="p10">
      <BB t={t} at={LS("p10") + 0.05} r={R.dig} label="14 DIGITAL PINS" color={C.mint} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p10", "5")} big="ON = 5 V" color={C.mint} />
    <SC t={t} i={1} at={K("p10", "0")} big="OFF = 0 V" color={C.copper} />
  </Sc>
);

/* ---- p11: PWM pins ---- */
Q(K("p11", "six"), "bubble_pop_1", 0.1, 0.4);
const PWMP = ["3", "5", "6", "9", "10", "11"];
const V11: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p11")} to={NX("p11")}>
    <NP t={t} id="p11">
      <BB t={t} at={K("p11", "six")} r={R.pwm} label="6 PWM PINS" color={C.copper} pos="b" />
    </NP>
    <Heading t={t} at={K("p11", "pwm")} x={NX0} w={NW} y={770} text="PWM" color={C.copper} size={90} />
    {PWMP.map((p, i) => (
      <Pop key={p} t={t} at={K("p11", p)} x={NX0 + i * 250} y={890} w={230} h={130} dy={10}>
        <Sketch w={230} h={130} color={C.copper} fill="rgba(7,38,28,0.9)" r={22} />
        <div style={{ position: "absolute", left: 0, top: 14, width: 230, textAlign: "center" }}><T size={30} font="mono" color={C.grey}>PIN</T><T size={64} color={C.copper}>{p}</T></div>
      </Pop>
    ))}
  </Sc>
);

/* ---- p12: how PWM works ---- */
const Wave: React.FC<{ duty: number; color: string; w: number; h: number; draw: number }> = ({ duty, color, w, h, draw }) => {
  const per = w / 4, hi = 14, lo = h - 14;
  let d = `M0 ${lo}`;
  for (let i = 0; i < 4; i++) {
    const x0 = i * per, xo = x0 + per * duty, x1 = x0 + per;
    d += ` L${x0} ${hi} L${xo} ${hi} L${xo} ${lo} L${x1} ${lo}`;
  }
  return <svg width={w} height={h} style={{ filter: "url(#wob)" }}><path d={d} fill="none" stroke={color} strokeWidth={8} strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} /></svg>;
};
Q(K("p12", "bright"), "light_bulb_1", 0.09, 0.8);
Q(K("p12", "dim"), "light_bulb_1", 0.07, 0.8);
const V12: React.FC<{ t: number }> = ({ t }) => {
  const aB = K("p12", "bright"), aD = K("p12", "dim");
  return (
    <Sc t={t} from={F("p12")} to={NX("p12")}>
      <Heading t={t} at={K("p12", "fast")} y={90} text="on and off, very fast" color={C.copper} size={80} />
      <Pop t={t} at={K("p12", "number")} x={1340} y={200} w={540} h={120} dy={10}>
        <Sketch w={540} h={110} color={C.mint} fill="rgba(7,38,28,0.9)" r={22} />
        <div style={{ position: "absolute", left: 28, top: 22, display: "flex", gap: 20, alignItems: "center" }}><T size={58} color={C.copper}>0</T><T size={34} font="mono" color={C.grey}>TO</T><T size={58} color={C.mint}>255</T></div>
      </Pop>
      <Pop t={t} at={aB - 0.3} x={110} y={330} w={800} h={300} dy={12}>
        <Sketch w={800} h={300} color={C.orange} fill="rgba(7,38,28,0.9)" r={26} />
        <div style={{ position: "absolute", left: 40, top: 40 }}><Wave duty={0.8} color={C.orange} w={720} h={150} draw={prog(t, aB - 0.3, aB + 0.7)} /></div>
        <div style={{ position: "absolute", left: 40, top: 220 }}><T size={40} font="mono" color={C.orange}>ON FOR LONGER = BRIGHT</T></div>
      </Pop>
      <Pop t={t} at={aD - 0.3} x={1010} y={330} w={800} h={300} dy={12}>
        <Sketch w={800} h={300} color={C.copper} fill="rgba(7,38,28,0.9)" r={26} />
        <div style={{ position: "absolute", left: 40, top: 40 }}><Wave duty={0.2} color={C.copper} w={720} h={150} draw={prog(t, aD - 0.3, aD + 0.7)} /></div>
        <div style={{ position: "absolute", left: 40, top: 220 }}><T size={40} font="mono" color={C.copper}>ON FOR LESS = DIM</T></div>
      </Pop>
      <Chip t={t} at={K("p12", "anything")} x={560} y={720} w={800} big="anything in between" color={C.mint} size={58} />
    </Sc>
  );
};

/* ---- p13: PWM pins are digital pins ---- */
const V13: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p13")} to={NX("p13")}>
    <NP t={t} id="p13">
      <BB t={t} at={K("p13", "part")} r={R.dig} label="14 DIGITAL PINS" color={C.mint} pos="b" />
      <BB t={t} at={LS("p13") + 0.1} r={R.pwm} label="6 PWM" color={C.copper} pos="t" />
    </NP>
    <SC t={t} i={0} at={K("p13", "part")} big="6 PWM  INSIDE  14 DIGITAL" color={C.mint} size={46} />
    <SC t={t} i={1} at={K("p13", "normal")} big="ALSO NORMAL DIGITAL PINS" color={C.copper} size={46} />
  </Sc>
);

/* ---- p14: analog pins ---- */
const Dial: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const p = eo(prog(t, a, b));
  const ang = -120 + 240 * p;
  const r = 150;
  const pt = (deg: number, rr: number) => [200 + rr * Math.sin((deg * Math.PI) / 180), 210 - rr * Math.cos((deg * Math.PI) / 180)];
  const [x0, y0] = pt(-120, r), [x1, y1] = pt(120, r), [nx, ny] = pt(ang, r - 24);
  return (
    <svg width={400} height={320} style={{ filter: "url(#wob)" }}>
      <path d={`M${x0} ${y0} A${r} ${r} 0 1 1 ${x1} ${y1}`} fill="none" stroke={C.orange} strokeWidth={12} strokeLinecap="round" />
      <path d={`M200 210 L${nx} ${ny}`} stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
      <circle cx={200} cy={210} r={14} fill={C.ink} />
    </svg>
  );
};
Q(K("p14", "analog"), "bubble_pop_1", 0.1, 0.4);
Q(K("p14", "1023"), "notification_ping_1", 0.08, 1.0);
const SW2 = 1100, SX2 = 60, SY2 = 330, RX2 = 1230, RW2 = 640;
const V14: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p14")} to={NX("p14")}>
    <NP t={t} id="p14" x={SX2} y={SY2} w={SW2}>
      <BB t={t} at={K("p14", "analog")} w={SW2} r={R.ana} label="8 ANALOG PINS: A0 TO A7" color={C.orange} pos="t" />
    </NP>
    <Pop t={t} at={K("p14", "reads")} x={RX2} y={120} w={RW2} h={330} dy={12}>
      <div style={{ textAlign: "center" }}><Dial t={t} a={K("p14", "0")} b={K("p14", "1023")} /></div>
    </Pop>
    <Chip t={t} at={K("p14", "0")} x={RX2} y={470} w={RW2} big="0 to 5 V" sub="WHAT IT READS" color={C.orange} />
    <Chip t={t} at={K("p14", "1023")} x={RX2} y={610} w={RW2} big="0 to 1023" sub="THE NUMBER YOU GET" color={C.mint} />
    <Pop t={t} at={K("p14", "light")} x={RX2} y={760} w={300} h={200}><div style={{ textAlign: "center" }}><ISun /></div></Pop>
    <Pop t={t} at={K("p14", "knob")} x={RX2 + 330} y={800} w={300} h={160}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.grey}>KNOB</T></div></Pop>
  </Sc>
);

/* ---- p15: A0 to A5 can also be digital ---- */
Q(K("p15", "also"), "ui_swipe_1", 0.1, 0.7);
const V15: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p15")} to={NX("p15")}>
    <NP t={t} id="p15">
      <BB t={t} at={LS("p15") + 0.1} r={R.anaDig} label="A0 TO A5" color={C.orange} pos="t" />
    </NP>
    <SC t={t} i={0} at={K("p15", "also")} big="CAN ALSO BE DIGITAL" sub="ON OR OFF" color={C.mint} size={50} />
    <SC t={t} i={1} at={K("p15", "separately")} big="COUNTED SEPARATELY" sub="NOT PART OF THE 14" color={C.copper} size={50} />
  </Sc>
);

/* ---- p16: recap ---- */
const V16: React.FC<{ t: number }> = ({ t }) => {
  const cards: { col: string; head: string; text: string; hk: [string, number]; rk: [string, number]; box: Rc | Rc[]; label: string; pos: "t" | "b" }[] = [
    { col: C.mint, head: "DIGITAL PINS", text: "on and off", hk: ["digital", 1], rk: ["off", 1], box: R.dig, label: "DIGITAL", pos: "b" },
    { col: C.copper, head: "PWM PINS", text: "in-between OUTPUT", hk: ["pwm", 1], rk: ["output", 1], box: R.pwm, label: "PWM", pos: "t" },
    { col: C.orange, head: "ANALOG PINS", text: "in-between READING", hk: ["analog", 1], rk: ["values", 1], box: R.ana, label: "ANALOG", pos: "t" },
  ];
  return (
    <Sc t={t} from={F("p16")} to={NX("p16")}>
      <NP t={t} id="p16">
        {cards.map((g, i) => <BB key={i} t={t} at={K("p16", g.hk[0], g.hk[1])} r={g.box} label={g.label} color={g.col} pos={g.pos} />)}
      </NP>
      {cards.map((g, i) => (
        <Pop key={i} t={t} at={K("p16", g.hk[0], g.hk[1])} x={NX0 + i * 510} y={770} w={480} h={230} dy={14}>
          <Sketch w={480} h={230} color={g.col} fill="rgba(7,38,28,0.9)" r={24} />
          <div style={{ position: "absolute", left: 28, top: 20 }}>
            <T size={30} font="mono" color={g.col} style={{ letterSpacing: 3 }}>{g.head}</T>
            {t >= K("p16", g.rk[0], g.rk[1]) && <T size={50} color={C.ink} style={{ marginTop: 10 }}>{g.text}</T>}
          </div>
        </Pop>
      ))}
    </Sc>
  );
};

/* ---- p17: power pins ---- */
Q(K("p17", "5"), "electric_zap_1", 0.05, 0.6);
const V17: React.FC<{ t: number }> = ({ t }) => {
  const pins: { w: string; r: Rc | Rc[]; col: string; label: string; sub: string }[] = [
    { w: "5", r: R.p5, col: RED, label: "5 V", sub: "POWER OUT, 5 VOLTS" },
    { w: "3", r: R.p33, col: C.orange, label: "3.3 V", sub: "POWER OUT, 3.3 VOLTS" },
    { w: "ground", r: R.gnd, col: C.grey, label: "GND x 2", sub: "GROUND, TWO PINS" },
    { w: "vin", r: R.vin, col: BLUE, label: "VIN", sub: "EXTERNAL POWER IN" },
  ];
  return (
    <Sc t={t} from={F("p17")} to={NX("p17")}>
      <NP t={t} id="p17">
        <BB t={t} at={K("p17", "power")} r={R.power} label="" color={BLUE} pos="b" />
        {pins.map((p, i) => <BB key={i} t={t} at={K("p17", p.w)} r={p.r} label="" color={p.col} pos="b" />)}
      </NP>
      {pins.map((p, i) => <SC key={i} t={t} i={i} at={K("p17", p.w)} big={p.label} sub={p.sub} color={p.col} />)}
    </Sc>
  );
};

/* ---- p18: pin voltage ---- */
Q(K("p18", "damaged"), "error_buzz_1", 0.08, 0.8);
const V18: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p18")} to={NX("p18")}>
    <Pop t={t} at={K("p18", "pins")} x={0} y={60} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={64} font="mono" color={C.copper} style={{ letterSpacing: 6 }}>PIN VOLTAGE</T></div></Pop>
    <NP t={t} id="p18" x={120} y={380} w={800} />
    <Pop t={t} at={K("p18", "5")} x={120} y={190} w={800} dy={12}><div style={{ textAlign: "center" }}><T size={150} color={C.mint}>5 V</T></div></Pop>
    <Chip t={t} at={K("p18", "5")} x={120} y={730} w={800} big="5 V" sub="THE NANO PINS" color={C.mint} />
    <Photo t={t} at={K("p18", "3", 1)} src="nano_esp32.jpg" x={1100} y={460} w={700} aspect={1400 / 569} />
    <Pop t={t} at={K("p18", "3", 1)} x={1100} y={250} w={700} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.orange}>a 3.3 V part</T></div></Pop>
    <Arrow t={t} at={K("p18", "connect")} x1={950} y1={560} x2={1070} y2={560} sw={12} color={RED} />
    <Pop t={t} at={K("p18", "damaged")} x={1100} y={460} w={700} h={285} dy={0}>
      <svg width={700} height={285} style={{ filter: "url(#wob)" }}><path d="M40 20 L660 265 M660 20 L40 265" stroke={RED} strokeWidth={22} strokeLinecap="round" /></svg>
    </Pop>
    <Pop t={t} at={K("p18", "damaged")} x={1000} y={800} w={900} dy={10}><div style={{ textAlign: "center" }}><T size={60} color={RED}>5 V CAN DAMAGE IT</T></div></Pop>
  </Sc>
);

/* ---- p19: current ---- */
Q(K("p19", "led"), "light_bulb_1", 0.07, 0.8);
Q(K("p19", "driver"), "notification_ping_1", 0.07, 1.0);
const V19: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p19")} to={NX("p19")}>
    <Heading t={t} at={K("p19", "20")} y={110} text="20 mA per pin" color={C.mint} size={120} />
    <Pop t={t} at={K("p19", "led")} x={160} y={340} w={700} h={400} dy={14}>
      <Sketch w={700} h={400} color={C.mint} fill="rgba(7,38,28,0.9)" r={28} />
      <div style={{ position: "absolute", left: 0, top: 30, width: 700, textAlign: "center" }}><IBulb /><T size={54} color={C.mint}>LED + RESISTOR</T><T size={36} font="mono" color={C.grey}>ENOUGH</T></div>
    </Pop>
    <Pop t={t} at={K("p19", "motor", 1)} x={1060} y={340} w={700} h={400} dy={14}>
      <Sketch w={700} h={400} color={RED} fill="rgba(7,38,28,0.9)" r={28} />
      <div style={{ position: "absolute", left: 0, top: 30, width: 700, textAlign: "center" }}><Img src={img("part_motors.png")} style={{ width: 230, height: 230, objectFit: "contain", display: "block", margin: "0 auto -20px" }} /><T size={54} color={RED}>MOTOR</T><T size={36} font="mono" color={C.grey}>NOT ENOUGH</T></div>
    </Pop>
    <Chip t={t} at={K("p19", "driver")} x={460} y={800} w={800} big="A MOTOR NEEDS A DRIVER" color={C.copper} size={52} />
    <Pop t={t} at={K("p19", "driver")} x={1300} y={770} w={180} h={180} dy={12}><Img src={img("part_driver.png")} style={{ width: 180, height: 180, objectFit: "contain" }} /></Pop>
  </Sc>
);

/* ---- p20: three ways to power ---- */
Q(K("p20", "first"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p20", "second"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p20", "third"), "ui_click_soft_1", 0.12, 0.3);
const V20: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p20")} to={NX("p20")}>
    <NP t={t} id="p20">
      <BB t={t} at={K("p20", "usb")} r={R.usb} label="USB" color={C.mint} pos="b" />
      <BB t={t} at={K("p20", "vin", 1)} r={R.vin} label="VIN" color={BLUE} pos="b" />
      <BB t={t} at={K("p20", "5", 2)} r={R.p5} label="5 V" color={RED} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p20", "first")} big="1  USB: 5 V" sub="FROM YOUR COMPUTER OR A CHARGER" color={C.mint} size={54} />
    <SC t={t} i={1} at={K("p20", "second")} big="2  VIN PIN: 7 TO 12 V" sub="FROM A BATTERY OR AN ADAPTER" color={BLUE} size={54} />
    <SC t={t} i={2} at={K("p20", "third")} big="3  5 V PIN: EXACTLY 5 V" sub="ALREADY REGULATED" color={RED} size={54} />
    <Pop t={t} at={K("p20", "ways")} x={980} y={1022} w={730} dy={10}><div style={{ textAlign: "center" }}><T size={44} font="mono" color={C.ink} style={{ letterSpacing: 4 }}>3 WAYS TO POWER IT</T></div></Pop>
  </Sc>
);

/* ---- p21: regulator ---- */
Q(K("p21", "regulator"), "gears_mechanism_1", 0.08, 1.0);
const V21: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p21")} to={NX("p21")}>
    <NP t={t} id="p21">
      <BB t={t} at={K("p21", "vin")} r={R.vin} label="VIN" color={BLUE} pos="b" />
    </NP>
    <SC t={t} i={0} at={K("p21", "regulator")} big="REGULATOR" sub="LOWERS THE VOLTAGE TO 5 V" color={C.copper} size={56} />
    <SC t={t} i={1} at={K("p21", "input")} big="VIN = POWER INPUT" color={BLUE} size={52} />
    <SC t={t} i={2} at={K("p21", "still")} big="PINS STILL 5 V" sub="PIN VOLTAGE" color={C.mint} size={56} />
  </Sc>
);

/* ---- p22: first program ---- */
Q(K("p22", "usb"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p22", "blink"), "notification_ping_1", 0.07, 1.0);
const CODE: string[] = [
  "void setup() {",
  "  pinMode(LED_BUILTIN, OUTPUT);",
  "}",
  "void loop() {",
  "  digitalWrite(LED_BUILTIN, HIGH);",
  "  delay(1000);",
  "  digitalWrite(LED_BUILTIN, LOW);",
  "  delay(1000);",
  "}",
];
const V22: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22")} to={NX("p22")}>
    <Pop t={t} at={K("p22", "usb")} x={90} y={100} w={560} dy={12}><T size={64} color={C.mint}>USB cable</T></Pop>
    <Pop t={t} at={K("p22", "ide")} x={90} y={200} w={560} dy={12}><T size={64} color={C.copper}>Arduino IDE</T></Pop>
    <Photo t={t} at={K("p22", "ide") + 0.15} out={K("p22", "led") - 0.1} src="ide.png" x={90} y={300} w={820} aspect={1.6} />
    <Pop t={t} at={K("p22", "blink")} out={K("p22", "led") - 0.1} x={960} y={420} w={800} dy={12}><div><T size={120} color={C.orange}>Blink</T><T size={34} font="mono" color={C.grey}>TURNS AN LED ON AND OFF</T></div></Pop>
    <Pop t={t} at={K("p22", "led")} x={700} y={130} w={1120} h={800} dy={14}>
      <Sketch w={1120} h={800} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
      <div style={{ position: "absolute", left: 50, top: 40 }}>
        {CODE.map((l, i) => <div key={i} style={{ fontFamily: "DtMono", fontWeight: 500, fontSize: 52, lineHeight: "78px", whiteSpace: "pre", color: C.mint }}>{l}</div>)}
      </div>
    </Pop>
  </Sc>
);

/* ---- q01-q06: what you can build (AI-made pictures, simple on purpose) ---- */
Q(K("q01", "build"), "bubble_pop_1", 0.12, 0.5);
Q(K("q02", "thermometer"), "light_bulb_1", 0.12, 0.8);
Q(K("q03", "door"), "mouse_click_1", 0.12, 0.4);
Q(K("q04", "badge"), "notification_ping_1", 0.08, 1.0);
Q(K("q05", "robot"), "robot_servo_1", 0.1, 1.0);
const V22A: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q01")} to={NX("q01")}>
    <Heading t={t} at={K("q01", "build")} y={330} text="WHAT YOU CAN BUILD" color={C.copper} size={140} />
    <Heading t={t} at={K("q01", "small")} y={560} text="so small, it fits anywhere" color={C.mint} size={70} font="hand" />
  </Sc>
);
const RX = 1120, RW = 740;
const PJ = 760;
const ProjPic: React.FC<{ t: number; at: number; src: string }> = ({ t, at, src }) => (
  <Pop t={t} at={at} x={90} y={170} w={PJ} h={PJ} dy={16}>
    <Img src={img(src)} style={{ width: PJ, height: PJ, borderRadius: 26, objectFit: "cover", boxShadow: "0 10px 40px rgba(0,0,0,0.45)" }} />
    <div style={{ position: "absolute", left: 0, top: 0, width: PJ, height: PJ, borderRadius: 26, boxSizing: "border-box", border: `4px solid ${C.ink}`, filter: "url(#wob)" }} />
  </Pop>
);
const PCard: React.FC<{ t: number; at: number; n: string; title: string; color: string }> = ({ t, at, n, title, color }) => (
  <Pop t={t} at={at} x={RX - 100} y={170} w={RW + 100} h={150} dy={12}>
    <Sketch w={RW + 100} h={150} color={color} fill="rgba(7,38,28,0.9)" r={24} />
    <div style={{ position: "absolute", left: 32, top: 14 }}>
      <T size={28} font="mono" color={color} style={{ letterSpacing: 3 }}>{n}</T>
      <T size={60} color={C.ink}>{title}</T>
    </div>
  </Pop>
);
const PartRow: React.FC<{ t: number; at: number; y: number; src: string; big: string; sub?: string; color: string }> = ({ t, at, y, src, big, sub, color }) => (
  <Pop t={t} at={at} x={RX - 100} y={y} w={RW + 100} h={170} dy={12}>
    <Sketch w={RW + 100} h={170} color={color} fill="rgba(7,38,28,0.9)" r={24} />
    <Img src={img(src)} style={{ position: "absolute", left: 30, top: 20, width: 130, height: 130, objectFit: "contain" }} />
    <div style={{ position: "absolute", left: 200, top: 30 }}>
      <T size={60} color={color}>{big}</T>
      {sub && <T size={24} font="mono" color={C.grey} style={{ letterSpacing: 2 }}>{sub}</T>}
    </div>
  </Pop>
);
const V22B: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q02")} to={NX("q02")}>
    <ProjPic t={t} at={K("q02", "thermometer")} src="proj_thermo.png" />
    <PCard t={t} at={K("q02", "thermometer")} n="BUILD 1" title="POCKET THERMOMETER" color={C.copper} />
    <PartRow t={t} at={K("q02", "temperature")} y={350} src="part_temp.png" big="temperature sensor" color={C.orange} />
    <PartRow t={t} at={K("q02", "screen")} y={540} src="part_screen.png" big="small screen" color={C.mint} />
    <Chip t={t} at={K("q02", "battery")} x={RX - 100} y={750} w={RW + 100} big="battery on the VIN pin" color={BLUE} size={50} />
  </Sc>
);
const V22C: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q03")} to={NX("q03")}>
    <ProjPic t={t} at={K("q03", "door")} src="proj_dooralarm.png" />
    <PCard t={t} at={K("q03", "door")} n="BUILD 2" title="DOOR ALARM" color={C.copper} />
    <PartRow t={t} at={K("q03", "switch")} y={350} src="part_switch.png" big="door switch" sub="DIGITAL PIN" color={C.mint} />
    <PartRow t={t} at={K("q03", "buzzer")} y={540} src="part_buzzer.png" big="buzzer" sub="ANOTHER PIN" color={C.orange} />
  </Sc>
);
const V22D: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q04")} to={NX("q04")}>
    <ProjPic t={t} at={K("q04", "badge")} src="proj_badge2.png" />
    <PCard t={t} at={K("q04", "badge")} n="BUILD 3" title="GLOWING BADGE" color={C.copper} />
    <PartRow t={t} at={K("q04", "leds")} y={350} src="part_led.png" big="a few LEDs" sub="PWM PINS" color={C.orange} />
    <Chip t={t} at={K("q04", "fade")} x={RX - 100} y={560} w={RW + 100} big="fade in and out" color={C.mint} size={56} />
  </Sc>
);
const V22E: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q05")} to={NX("q05")}>
    <ProjPic t={t} at={K("q05", "robot")} src="proj_tinyrobot.png" />
    <PCard t={t} at={K("q05", "robot")} n="BUILD 4" title="TINY ROBOT" color={C.copper} />
    <PartRow t={t} at={K("q05", "motors")} y={350} src="part_motors.png" big="2 small motors" color={C.orange} />
    <PartRow t={t} at={K("q05", "driver")} y={540} src="part_driver.png" big="motor driver" color={C.mint} />
    <Chip t={t} at={K("q05", "light")} x={RX - 100} y={750} w={RW + 100} big="so light, it rides on top" color={C.copper} size={50} />
  </Sc>
);
const V22F: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("q06")} to={NX("q06")}>
    <Heading t={t} at={K("q06", "ideas")} y={300} text="just ideas" color={C.copper} size={140} />
    <Heading t={t} at={K("q06", "start")} y={520} text="start small" color={C.mint} size={100} />
    <Heading t={t} at={K("q06", "change")} y={680} text="change them your way" color={C.ink} size={64} font="hand" />
  </Sc>
);

/* ---- p23: no wireless ---- */
Q(K("p23", "bluetooth"), "ui_click_soft_1", 0.12, 0.3);
const V23: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p23")} to={NX("p23")}>
    <NP t={t} id="p23" />
    <SC t={t} i={0} at={K("p23", "wi")} big="Wi-Fi: NO" color={RED} />
    <SC t={t} i={1} at={K("p23", "bluetooth")} big="Bluetooth: NO" color={RED} />
    <SC t={t} i={2} at={K("p23", "simple")} big="simple and small" color={C.mint} />
    <SC t={t} i={3} at={K("p23", "anywhere")} big="fits almost anywhere" color={C.copper} />
  </Sc>
);

/* ---- p24: next video ---- */
const V24: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p24")} to={NX("p24")}>
    <Pop t={t} at={LS("p24")} x={0} y={110} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.mint} style={{ letterSpacing: 6 }}>NEXT VIDEO</T></div></Pop>
    <Photo t={t} at={K("p24", "mega") - 0.1} src="mega_2560_rev3.jpg" x={360} y={330} w={1200} aspect={1400 / 728} />
    <Pop t={t} at={K("p24", "mega")} x={0} y={210} w={1920} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.mint}>ARDUINO MEGA 2560</T></div></Pop>
    <Pop t={t} at={K("p24", "lot")} x={0} y={860} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={80} color={C.copper}>a lot more pins</T></div></Pop>
  </Sc>
);

/* ---- p25: subscribe ---- */
Q(K("p25", "subscribe"), "notification_ping_1", 0.08, 2.0);
const V25: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p25")} to={NX("p25")}>
    <Pop t={t} at={K("p25", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);
void LogoBig; void Tag; void clamp; void lerp; void eo; void BD; void IMotor;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} />
    <V10 t={t} /><V11 t={t} /><V12 t={t} /><V13 t={t} /><V14 t={t} /><V15 t={t} /><V16 t={t} /><V17 t={t} /><V18 t={t} />
    <V19 t={t} /><V20 t={t} /><V21 t={t} /><V22 t={t} /><V22A t={t} /><V22B t={t} /><V22C t={t} /><V22D t={t} /><V22E t={t} /><V22F t={t} /><V23 t={t} /><V24 t={t} /><V25 t={t} />
  </>
);
