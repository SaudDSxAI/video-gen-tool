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
      <div style={{ position: "absolute", left: lx, top: ly, opacity: clamp((p - 0.4) * 2), whiteSpace: "nowrap" }}>
        <div style={{ background: C.bg, border: `4px solid ${color}`, borderRadius: 12, padding: "4px 16px", filter: "url(#wob)" }}>
          <T size={32} font="hand" color={color}>{label}</T>
        </div>
      </div>
    </>
  );
};

/* ================= Video 3: Arduino UNO R3 ================= */
const RED = "#FF6B6B", BLUE = "#9AD0FF";
const UNO = BD[0];
const PW = 1000, PHT = PW / UNO.ar; // standard photo size (left)
const PXL = 60, PYT = 250;

/* positions measured on uno_r3.jpg (fractions of width/height, checked against the datasheet pinout and stills) */
const R = {
  chip: [0.475, 0.58, 0.9, 0.745] as Rc,
  u2: [0.335, 0.32, 0.415, 0.425] as Rc,
  usb: [0.05, 0.21, 0.255, 0.41] as Rc,
  jack: [0.107, 0.71, 0.287, 0.86] as Rc,
  dig: [0.465, 0.075, 0.915, 0.235] as Rc,
  pwm: [[0.523, 0.075, 0.617, 0.205], [0.693, 0.075, 0.757, 0.205], [0.787, 0.075, 0.82, 0.205]] as Rc[],
  ana: [0.72, 0.795, 0.923, 0.905] as Rc,
  hdrTop: [0.335, 0.08, 0.912, 0.14] as Rc,
  hdrBot: [[0.452, 0.865, 0.703, 0.905], [0.72, 0.865, 0.917, 0.905]] as Rc[],
  p33: [0.543, 0.78, 0.575, 0.905] as Rc,
  p5: [0.578, 0.78, 0.608, 0.905] as Rc,
  gnd: [0.612, 0.78, 0.668, 0.905] as Rc,
  vin: [0.672, 0.78, 0.7, 0.905] as Rc,
  power: [0.543, 0.78, 0.7, 0.905] as Rc,
  reg: [0.21, 0.595, 0.253, 0.695] as Rc,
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
const RX = 1120, RW = 740; // right panel

/* the UNO photo, left */
const UP: React.FC<{ t: number; id: string; at?: number; x?: number; y?: number; w?: number; children?: React.ReactNode }> = ({ t, id, at, x = PXL, y = PYT, w = PW, children }) => (
  <Photo t={t} at={at ?? LS(id) - 0.1} src="uno_r3.jpg" x={x} y={y} w={w} aspect={UNO.ar}>{children}</Photo>
);

/* ---- p01: title ---- */
Q(K("p01", "uno"), "bubble_pop_1", 0.12, 0.5);
Q(K("p01", "perfect"), "notification_ping_1", 0.08, 1.0);
const V1: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p01")} to={NX("p01")}>
    <UP t={t} id="p01" />
    <Heading t={t} at={K("p01", "uno")} x={RX - 40} w={RW + 80} y={250} text="ARDUINO UNO R3" color={C.mint} size={92} />
    <Pop t={t} at={K("p01", "perfect")} x={RX - 40} y={400} w={RW + 80} dy={10}><div style={{ textAlign: "center" }}><T size={56} font="hand" color={C.copper}>the perfect first board</T></div></Pop>
    <Chip t={t} at={K("p01", "electronics")} x={RX} y={560} w={RW} big="ELECTRONICS" color={C.orange} />
    <Chip t={t} at={K("p01", "coding")} x={RX} y={700} w={RW} big="CODING" color={C.mint} />
  </Sc>
);

/* ---- p02: what we will cover ---- */
const AG: [string, string, string][] = [["parts", "1", "MAIN PARTS"], ["pins", "2", "PINS"], ["voltage", "3", "VOLTAGE"], ["power", "4", "POWER"]];
AG.forEach(([w]) => Q(K("p02", w), "ui_click_soft_1", 0.12, 0.3));
const V2: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p02")} to={NX("p02")}>
    <UP t={t} id="p02" x={60} y={300} w={820} />
    <Heading t={t} at={LS("p02") + 0.1} x={RX - 120} w={RW + 120} y={150} text="In this video" color={C.ink} size={80} />
    {AG.map(([w, n, lab], i) => (
      <Chip key={w} t={t} at={K("p02", w)} x={RX - 60} y={300 + i * 150} w={RW + 60} big={`${n}  ${lab}`} color={[C.mint, C.copper, C.orange, BLUE][i]} />
    ))}
  </Sc>
);

/* ---- p03: small computer board ---- */
Q(K("p03", "buttons"), "mouse_click_1", 0.1, 0.3);
Q(K("p03", "lights"), "light_bulb_1", 0.08, 0.8);
Q(K("p03", "motors"), "robot_servo_1", 0.08, 0.8);
const V3: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p03")} to={NX("p03")}>
    <UP t={t} id="p03" x={70} y={250} w={880} />
    <Pop t={t} at={K("p03", "small")} x={70} y={110} w={880} dy={12}><T size={72} color={C.mint}>A small computer board</T></Pop>
    <Pop t={t} at={K("p03", "reads")} x={1020} y={120} w={820} dy={12}><T size={64} font="mono" color={C.mint} style={{ letterSpacing: 4 }}>READS</T></Pop>
    <Pop t={t} at={K("p03", "buttons")} x={1020} y={200} w={300} h={230}><div style={{ textAlign: "center" }}><IButton /><T size={34} font="mono" color={C.grey}>BUTTONS</T></div></Pop>
    <Pop t={t} at={K("p03", "sensors")} x={1340} y={200} w={300} h={230}><div style={{ textAlign: "center" }}><ISun /><T size={34} font="mono" color={C.grey}>SENSORS</T></div></Pop>
    <Pop t={t} at={K("p03", "controls")} x={1020} y={500} w={820} dy={12}><T size={64} font="mono" color={C.orange} style={{ letterSpacing: 4 }}>CONTROLS</T></Pop>
    <Pop t={t} at={K("p03", "lights")} x={1020} y={580} w={300} h={230}><div style={{ textAlign: "center" }}><IBulb /><T size={34} font="mono" color={C.grey}>LIGHTS</T></div></Pop>
    <Pop t={t} at={K("p03", "motors")} x={1340} y={580} w={300} h={230}><div style={{ textAlign: "center" }}><IMotor /><T size={34} font="mono" color={C.grey}>MOTORS</T></div></Pop>
  </Sc>
);

/* ---- p04: the brain ---- */
Q(K("p04", "brain"), "gears_mechanism_1", 0.08, 1.0);
const V4: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p04")} to={NX("p04")}>
    <UP t={t} id="p04">
      <BBox t={t} at={K("p04", "brain")} w={PW} h={PHT} r={R.chip} label={t >= K("p04", "atmega328p") ? "ATmega328P CHIP" : "THE BRAIN"} color={C.mint} pos="t" />
    </UP>
    <Heading t={t} at={K("p04", "brain")} x={RX - 40} w={RW + 80} y={300} text="the brain" color={C.mint} size={110} />
    <Chip t={t} at={K("p04", "16")} x={RX} y={500} w={RW} big="16 MHz" sub="CLOCK SPEED" color={C.copper} />
  </Sc>
);

/* ---- p05: memory ---- */
Q(K("p05", "32"), "bubble_pop_1", 0.1, 0.4);
Q(K("p05", "2"), "bubble_pop_1", 0.1, 0.4);
Q(K("p05", "1"), "bubble_pop_1", 0.1, 0.4);
const MEM: { n: string; big: string; name: string; why: string; col: string; nk: string; wk: string }[] = [
  { n: "32", big: "32 kB", name: "FLASH", why: "keeps your program", col: C.mint, nk: "32", wk: "flash" },
  { n: "2", big: "2 kB", name: "RAM", why: "holds values while it runs", col: C.copper, nk: "2", wk: "ram" },
  { n: "1", big: "1 kB", name: "EEPROM", why: "keeps a few values with power off", col: C.orange, nk: "1", wk: "eeprom" },
];
const V5: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p05")} to={NX("p05")}>
    <UP t={t} id="p05" w={880} y={300}>
      <BBox t={t} at={LS("p05") + 0.2} w={880} h={880 / UNO.ar} r={R.chip} label="ATmega328P CHIP" color={C.mint} pos="t" />
    </UP>
    {MEM.map((m, i) => (
      <Pop key={m.n} t={t} at={K("p05", m.nk)} x={1000} y={170 + i * 270} w={860} h={240} dy={14}>
        <Sketch w={860} h={240} color={m.col} fill="rgba(7,38,28,0.9)" r={24} />
        <div style={{ position: "absolute", left: 34, top: 18 }}>
          <T size={92} color={m.col}>{m.big}</T>
          <T size={34} font="mono" color={C.ink} style={{ letterSpacing: 3, marginTop: 4 }}>{m.name}</T>
          {t >= K("p05", m.wk, 2) && <T size={38} font="hand" color={m.col} style={{ marginTop: 10 }}>{m.why}</T>}
        </div>
      </Pop>
    ))}
  </Sc>
);

/* ---- p06: the USB chip ---- */
Q(K("p06", "atmega16u2"), "ui_click_soft_1", 0.12, 0.3);
const V6: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p06")} to={NX("p06")}>
    <UP t={t} id="p06">
      <BBox t={t} at={LS("p06") + 0.1} w={PW} h={PHT} r={R.chip} label="ATmega328P" color={C.mint} pos="t" />
      <BBox t={t} at={K("p06", "atmega16u2")} w={PW} h={PHT} r={R.u2} label="ATmega16U2" color={C.copper} pos="t" />
    </UP>
    <Heading t={t} at={K("p06", "atmega16u2")} x={RX - 40} w={RW + 80} y={300} text="second chip" color={C.copper} size={92} />
    <Chip t={t} at={K("p06", "usb")} x={RX} y={470} w={RW} big="USB" sub="TALKS TO YOUR COMPUTER" color={C.orange} />
  </Sc>
);

/* ---- p07: two connectors ---- */
Q(K("p07", "usb"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p07", "barrel"), "ui_click_soft_1", 0.12, 0.3);
const V7: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p07")} to={NX("p07")}>
    <UP t={t} id="p07">
      <BBox t={t} at={K("p07", "usb")} w={PW} h={PHT} r={R.usb} label="USB B PORT" color={C.mint} pos="b" />
      <BBox t={t} at={K("p07", "barrel")} w={PW} h={PHT} r={R.jack} label="BARREL JACK" color={C.orange} pos="r" />
    </UP>
    <Chip t={t} at={K("p07", "programs")} x={RX} y={300} w={RW} big="USB B" sub="PROGRAMS THE BOARD, CAN ALSO POWER IT" color={C.mint} size={60} />
    <Chip t={t} at={K("p07", "external")} x={RX} y={470} w={RW} big="BARREL JACK" sub="EXTERNAL POWER SUPPLY" color={C.orange} size={60} />
  </Sc>
);

/* ---- p08: pin headers ---- */
Q(K("p08", "top"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p08", "bottom"), "ui_click_soft_1", 0.12, 0.3);
const V8: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p08")} to={NX("p08")}>
    <UP t={t} id="p08">
      <BBox t={t} at={K("p08", "top")} w={PW} h={PHT} r={R.hdrTop} label="TOP HEADER" color={C.mint} pos="b" />
      <BBox t={t} at={K("p08", "bottom")} w={PW} h={PHT} r={R.hdrBot} label="BOTTOM HEADERS" color={C.orange} pos="t" />
    </UP>
    <Heading t={t} at={K("p08", "headers")} x={RX - 40} w={RW + 80} y={300} text="pin headers" color={C.ink} size={96} />
    <Pop t={t} at={K("p08", "connect")} x={RX - 40} y={470} w={RW + 80} dy={10}><div style={{ textAlign: "center" }}><T size={52} font="hand" color={C.copper}>where you connect your parts</T></div></Pop>
  </Sc>
);

/* ---- p09: digital pins ---- */
Q(K("p09", "digital"), "bubble_pop_1", 0.1, 0.4);
Q(K("p09", "output"), "light_bulb_1", 0.08, 0.8);
Q(K("p09", "input"), "mouse_click_1", 0.1, 0.3);
const V9: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p09")} to={NX("p09")}>
    <UP t={t} id="p09">
      <BBox t={t} at={K("p09", "digital")} w={PW} h={PHT} r={R.dig} label="14 DIGITAL PINS: 0 TO 13" color={C.mint} pos="b" />
    </UP>
    <Chip t={t} at={K("p09", "on")} x={RX} y={170} w={340} big="ON" color={C.mint} />
    <Chip t={t} at={K("p09", "off")} x={RX + 400} y={170} w={340} big="OFF" color={C.copper} />
    <Pop t={t} at={K("p09", "output")} x={RX} y={340} w={RW} h={250} dy={12}>
      <Sketch w={RW} h={250} color={C.orange} fill="rgba(7,38,28,0.9)" r={24} />
      <div style={{ position: "absolute", left: 30, top: 20, display: "flex", gap: 24, alignItems: "center" }}><IBulb /><div><T size={52} color={C.orange}>OUTPUT</T><T size={30} font="mono" color={C.grey}>TURN AN LED ON OR OFF</T></div></div>
    </Pop>
    <Pop t={t} at={K("p09", "input")} x={RX} y={630} w={RW} h={250} dy={12}>
      <Sketch w={RW} h={250} color={C.mint} fill="rgba(7,38,28,0.9)" r={24} />
      <div style={{ position: "absolute", left: 30, top: 20, display: "flex", gap: 24, alignItems: "center" }}><IButton /><div><T size={52} color={C.mint}>INPUT</T><T size={30} font="mono" color={C.grey}>IS THE BUTTON PRESSED?</T></div></div>
    </Pop>
  </Sc>
);

/* ---- p10: on = 5 V, off = 0 V ---- */
Q(K("p10", "5"), "electric_zap_1", 0.06, 0.6);
const V10: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p10")} to={NX("p10")}>
    <UP t={t} id="p10">
      <BBox t={t} at={LS("p10") + 0.05} w={PW} h={PHT} r={R.dig} label="14 DIGITAL PINS" color={C.mint} pos="b" />
    </UP>
    <Chip t={t} at={K("p10", "5")} x={RX} y={300} w={RW} big="ON = 5 V" color={C.mint} />
    <Chip t={t} at={K("p10", "0")} x={RX} y={450} w={RW} big="OFF = 0 V" color={C.copper} />
  </Sc>
);

/* ---- p11: PWM pins ---- */
Q(K("p11", "six"), "bubble_pop_1", 0.1, 0.4);
const PWMP = ["3", "5", "6", "9", "10", "11"];
const V11: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p11")} to={NX("p11")}>
    <UP t={t} id="p11">
      <BBox t={t} at={K("p11", "six")} w={PW} h={PHT} r={R.pwm} label="6 PWM PINS" color={C.copper} pos="b" />
    </UP>
    <Heading t={t} at={K("p11", "pwm")} x={RX - 40} w={RW + 80} y={150} text="PWM" color={C.copper} size={120} />
    {PWMP.map((p, i) => (
      <Pop key={p} t={t} at={K("p11", p)} x={RX + (i % 3) * 250} y={330 + Math.floor(i / 3) * 150} w={230} h={130} dy={10}>
        <Sketch w={230} h={130} color={C.copper} fill="rgba(7,38,28,0.9)" r={22} />
        <div style={{ position: "absolute", left: 0, top: 14, width: 230, textAlign: "center" }}><T size={30} font="mono" color={C.grey}>PIN</T><T size={64} color={C.copper}>{p}</T></div>
      </Pop>
    ))}
    <Pop t={t} at={K("p11", "wave")} x={RX} y={650} w={RW} h={200} dy={12}>
      <Sketch w={RW} h={200} color={C.ink} dash fill="rgba(7,38,28,0.9)" r={24} />
      <div style={{ position: "absolute", left: 34, top: 20, display: "flex", alignItems: "center", gap: 30 }}>
        <T size={150} color={C.copper}>~</T>
        <div><T size={46} color={C.ink}>the wave sign</T><T size={28} font="mono" color={C.grey}>PRINTED ON THE BOARD</T></div>
      </div>
    </Pop>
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
Q(K("p12", "dim", 1), "light_bulb_1", 0.07, 0.8);
Q(K("p12", "brighter"), "light_bulb_1", 0.09, 0.8);
Q(K("p12", "motor"), "robot_servo_1", 0.07, 0.8);
const V12: React.FC<{ t: number }> = ({ t }) => {
  const aS = K("p12", "short"), aB = K("p12", "longer");
  return (
    <Sc t={t} from={F("p12")} to={NX("p12")}>
      <Heading t={t} at={K("p12", "fast")} y={90} text="on and off, very fast" color={C.copper} size={80} />
      <Pop t={t} at={aS - 0.3} x={110} y={260} w={800} h={300} dy={12}>
        <Sketch w={800} h={300} color={C.copper} fill="rgba(7,38,28,0.9)" r={26} />
        <div style={{ position: "absolute", left: 40, top: 40 }}><Wave duty={0.2} color={C.copper} w={720} h={150} draw={prog(t, aS - 0.3, aS + 0.7)} /></div>
        <div style={{ position: "absolute", left: 40, top: 220 }}><T size={40} font="mono" color={C.grey}>ON FOR A SHORT TIME</T></div>
      </Pop>
      <Pop t={t} at={K("p12", "dim", 1)} x={1100} y={250} w={700} h={300} dy={10}>
        <div style={{ opacity: 0.4, textAlign: "center" }}><IBulb /><T size={44} font="mono" color={C.grey}>DIM</T></div>
      </Pop>
      <Pop t={t} at={aB - 0.3} x={110} y={600} w={800} h={300} dy={12}>
        <Sketch w={800} h={300} color={C.orange} fill="rgba(7,38,28,0.9)" r={26} />
        <div style={{ position: "absolute", left: 40, top: 40 }}><Wave duty={0.8} color={C.orange} w={720} h={150} draw={prog(t, aB - 0.3, aB + 0.7)} /></div>
        <div style={{ position: "absolute", left: 40, top: 220 }}><T size={40} font="mono" color={C.grey}>ON FOR LONGER</T></div>
      </Pop>
      <Pop t={t} at={K("p12", "brighter")} x={1100} y={600} w={700} h={300} dy={10}>
        <div style={{ textAlign: "center" }}><IBulb color={C.orange} /><T size={44} font="mono" color={C.orange}>BRIGHTER</T></div>
      </Pop>
      <Pop t={t} at={K("p12", "level")} x={1340} y={170} w={540} h={120} dy={10}>
        <Sketch w={540} h={110} color={C.mint} fill="rgba(7,38,28,0.9)" r={22} />
        <div style={{ position: "absolute", left: 28, top: 22, display: "flex", gap: 20, alignItems: "center" }}><T size={58} color={C.copper}>0</T><T size={34} font="mono" color={C.grey}>TO</T><T size={58} color={C.mint}>255</T></div>
      </Pop>
    </Sc>
  );
};

/* ---- p13: PWM pins are digital pins ---- */
const V13: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p13")} to={NX("p13")}>
    <UP t={t} id="p13">
      <BBox t={t} at={K("p13", "part")} w={PW} h={PHT} r={R.dig} label="14 DIGITAL PINS" color={C.mint} pos="b" />
      <BBox t={t} at={LS("p13") + 0.1} w={PW} h={PHT} r={R.pwm} label="6 PWM" color={C.copper} pos="t" />
    </UP>
    <Chip t={t} at={K("p13", "extra")} x={RX} y={330} w={RW} big="NOT EXTRA PINS" color={C.copper} size={58} />
    <Chip t={t} at={K("p13", "part")} x={RX} y={480} w={RW} big="6 PWM  INSIDE  14 DIGITAL" color={C.mint} size={50} />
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
const V14: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p14")} to={NX("p14")}>
    <UP t={t} id="p14">
      <BBox t={t} at={K("p14", "analog")} w={PW} h={PHT} r={R.ana} label="6 ANALOG PINS: A0 TO A5" color={C.orange} pos="t" />
    </UP>
    <Pop t={t} at={K("p14", "changing")} x={RX} y={150} w={RW} h={330} dy={12}>
      <div style={{ textAlign: "center" }}><Dial t={t} a={K("p14", "0")} b={K("p14", "1023")} /></div>
    </Pop>
    <Chip t={t} at={K("p14", "0")} x={RX} y={500} w={RW} big="0 to 5 V" sub="WHAT IT READS" color={C.orange} />
    <Chip t={t} at={K("p14", "1023")} x={RX} y={640} w={RW} big="0 to 1023" sub="THE NUMBER YOU GET" color={C.mint} />
    <Pop t={t} at={K("p14", "light")} x={RX} y={790} w={340} h={200}><div style={{ textAlign: "center" }}><ISun /></div></Pop>
    <Pop t={t} at={K("p14", "knob")} x={RX + 400} y={790} w={340} h={200}><div style={{ textAlign: "center" }}><T size={40} font="mono" color={C.grey}>KNOB</T></div></Pop>
  </Sc>
);

/* ---- p15: analog can also be digital ---- */
Q(K("p15", "also"), "ui_swipe_1", 0.1, 0.7);
const V15: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p15")} to={NX("p15")}>
    <UP t={t} id="p15">
      <BBox t={t} at={LS("p15") + 0.1} w={PW} h={PHT} r={R.ana} label="ANALOG PINS A0 TO A5" color={C.orange} pos="t" />
    </UP>
    <Chip t={t} at={K("p15", "also")} x={RX} y={300} w={RW} big="CAN ALSO BE DIGITAL" sub="ON OR OFF, LIKE PINS 0 TO 13" color={C.mint} size={48} />
    <Chip t={t} at={K("p15", "separately")} x={RX} y={460} w={RW} big="COUNTED SEPARATELY" sub="THEY HAVE THEIR OWN SPECIAL JOB" color={C.copper} size={48} />
  </Sc>
);

/* ---- p16: recap by what each group can do ---- */
const RC3: { col: string; head: string; rows: { k: [string, number]; text: string }[]; box: Rc | Rc[]; blabel: string; hk: [string, number] }[] = [
  { col: C.mint, head: "DIGITAL PINS", hk: ["digital", 1], rows: [{ k: ["digital", 2], text: "digital IN" }, { k: ["digital", 3], text: "digital OUT" }], box: R.dig, blabel: "DIGITAL" },
  { col: C.copper, head: "PWM PINS", hk: ["pwm", 1], rows: [{ k: ["digital", 4], text: "digital OUT" }, { k: ["output", 1], text: "+ in-between OUTPUT" }], box: R.pwm, blabel: "PWM" },
  { col: C.orange, head: "ANALOG PINS", hk: ["analog", 1], rows: [{ k: ["analog", 2], text: "analog IN" }, { k: ["reading", 1], text: "= in-between reading" }, { k: ["digital", 5], text: "+ digital IN" }, { k: ["digital", 6], text: "+ digital OUT" }], box: R.ana, blabel: "ANALOG" },
];
const V16: React.FC<{ t: number }> = ({ t }) => {
  const ys = [150, 410, 670];
  const hs = [240, 240, 340];
  return (
    <Sc t={t} from={F("p16")} to={NX("p16")}>
      <UP t={t} id="p16" w={800} y={310}>
        {RC3.map((g, i) => <BBox key={i} t={t} at={K("p16", g.hk[0], g.hk[1])} w={800} h={800 / UNO.ar} r={g.box} label={g.blabel} color={g.col} pos={i === 2 ? "t" : "b"} />)}
      </UP>
      {RC3.map((g, i) => (
        <Pop key={i} t={t} at={K("p16", g.hk[0], g.hk[1])} x={940} y={ys[i] + (i === 2 ? 40 : 0) - (i === 2 ? 30 : 0)} w={920} h={hs[i]} dy={14}>
          <Sketch w={920} h={hs[i]} color={g.col} fill="rgba(7,38,28,0.9)" r={24} />
          <div style={{ position: "absolute", left: 32, top: 16 }}>
            <T size={30} font="mono" color={g.col} style={{ letterSpacing: 3 }}>{g.head}</T>
            {g.rows.map((r, j) => t >= K("p16", r.k[0], r.k[1]) && <T key={j} size={54} color={C.ink} style={{ marginTop: 4 }}>{r.text}</T>)}
          </div>
        </Pop>
      ))}
    </Sc>
  );
};

/* ---- p17: power header ---- */
Q(K("p17", "5"), "electric_zap_1", 0.05, 0.6);
const V17: React.FC<{ t: number }> = ({ t }) => {
  const pins: { w: string; n?: number; r: Rc; col: string; label: string }[] = [
    { w: "5", r: R.p5, col: RED, label: "5 V" },
    { w: "3", r: R.p33, col: C.orange, label: "3.3 V" },
    { w: "ground", r: R.gnd, col: C.grey, label: "GND x 2" },
    { w: "vin", r: R.vin, col: BLUE, label: "VIN" },
  ];
  return (
    <Sc t={t} from={F("p17")} to={NX("p17")}>
      <UP t={t} id="p17">
        <BBox t={t} at={K("p17", "header")} w={PW} h={PHT} r={R.power} label="POWER PINS" color={BLUE} pos="t" dy={-34} />
        {pins.map((p, i) => <BBox key={i} t={t} at={K("p17", p.w)} w={PW} h={PHT} r={p.r} label="" color={p.col} pos="b" />)}
      </UP>
      {pins.map((p, i) => <Chip key={i} t={t} at={K("p17", p.w)} x={RX} y={200 + i * 150} w={RW} big={p.label} sub={["POWER OUT, 5 VOLTS", "POWER OUT, 3.3 VOLTS", "GROUND, TWO PINS", "EXTERNAL POWER IN"][i]} color={p.col} />)}
    </Sc>
  );
};

/* ---- p18: pin voltage ---- */
Q(K("p18", "damaged"), "error_buzz_1", 0.08, 0.8);
const V18: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p18")} to={NX("p18")}>
    <Pop t={t} at={K("p18", "important")} x={0} y={60} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={64} font="mono" color={C.copper} style={{ letterSpacing: 6 }}>THE MOST IMPORTANT NUMBER</T></div></Pop>
    <UP t={t} id="p18" x={120} y={330} w={700} />
    <Pop t={t} at={K("p18", "5", 1)} x={120} y={170} w={700} dy={12}><div style={{ textAlign: "center" }}><T size={150} color={C.mint}>5 V</T></div></Pop>
    <Chip t={t} at={K("p18", "5", 2)} x={120} y={830} w={700} big="5 V" sub="PIN VOLTAGE" color={C.mint} />
    <Photo t={t} at={K("p18", "3", 1)} src="nano_esp32.jpg" x={1100} y={460} w={700} aspect={BD[9].ar} />
    <Pop t={t} at={K("p18", "3", 1)} x={1100} y={250} w={700} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.orange}>a 3.3 V part</T></div></Pop>
    <Arrow t={t} at={K("p18", "connect")} x1={850} y1={560} x2={1070} y2={560} sw={12} color={RED} />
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
    <UP t={t} id="p20">
      <BBox t={t} at={K("p20", "usb")} w={PW} h={PHT} r={R.usb} label="USB" color={C.mint} pos="b" />
      <BBox t={t} at={K("p20", "barrel")} w={PW} h={PHT} r={R.jack} label="BARREL JACK" color={C.orange} pos="r" />
      <BBox t={t} at={K("p20", "vin", 1)} w={PW} h={PHT} r={R.vin} label="" color={BLUE} pos="b" />
    </UP>
    <Pop t={t} at={K("p20", "ways")} x={RX - 40} y={110} w={RW + 80} dy={10}><div style={{ textAlign: "center" }}><T size={56} font="mono" color={C.ink} style={{ letterSpacing: 4 }}>3 WAYS TO POWER IT</T></div></Pop>
    <Chip t={t} at={K("p20", "first")} x={RX} y={230} w={RW} big="1  USB: 5 V" sub="FROM YOUR COMPUTER OR A CHARGER" color={C.mint} size={54} />
    <Chip t={t} at={K("p20", "second")} x={RX} y={400} w={RW} big="2  BARREL JACK" sub="2.1 x 5.5 MM PLUG" color={C.orange} size={54} />
    <Chip t={t} at={K("p20", "third")} x={RX} y={570} w={RW} big="3  VIN PIN" sub="DATASHEET LIMIT: 6 TO 20 V" color={BLUE} size={54} />
  </Sc>
);

/* ---- p21: regulator ---- */
Q(K("p21", "regulator"), "gears_mechanism_1", 0.08, 1.0);
const V21: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p21")} to={NX("p21")}>
    <UP t={t} id="p21">
      <BBox t={t} at={K("p21", "regulator")} w={PW} h={PHT} r={R.reg} label="REGULATOR" color={C.copper} pos="r" />
    </UP>
    <Chip t={t} at={K("p21", "input", 2)} x={RX} y={250} w={RW} big="POWER INPUT" sub="USB, JACK OR VIN" color={BLUE} size={56} />
    <Arrow t={t} at={K("p21", "regulator") + 0.2} x1={RX + 370} y1={380} x2={RX + 370} y2={450} color={C.copper} sw={10} />
    <Chip t={t} at={K("p21", "5")} x={RX} y={470} w={RW} big="PIN VOLTAGE 5 V" sub="WHAT THE CHIPS AND PINS USE" color={C.mint} size={56} />
    <Pop t={t} at={K("p21", "different")} x={RX - 40} y={680} w={RW + 80} dy={10}><div style={{ textAlign: "center" }}><T size={64} color={C.copper}>two different things</T></div></Pop>
  </Sc>
);

/* ---- p22: first program ---- */
Q(K("p22", "usb"), "ui_click_soft_1", 0.12, 0.3);
Q(K("p22", "blink"), "notification_ping_1", 0.07, 1.0);
const CODE: { text: string; w?: [string, number]; col?: string }[] = [
  { text: "void setup() {" },
  { text: "  pinMode(LED_BUILTIN, OUTPUT);", w: ["pin", 1] },
  { text: "}" },
  { text: "void loop() {" },
  { text: "  digitalWrite(LED_BUILTIN, HIGH);", w: ["digital", 1] },
  { text: "  delay(1000);", w: ["delay", 1] },
  { text: "  digitalWrite(LED_BUILTIN, LOW);", w: ["digital", 1] },
  { text: "  delay(1000);", w: ["delay", 1] },
  { text: "}" },
];
const V22: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22")} to={NX("p22")}>
    <Pop t={t} at={K("p22", "usb")} x={90} y={100} w={560} dy={12}><T size={64} color={C.mint}>USB cable</T></Pop>
    <Pop t={t} at={K("p22", "ide")} x={90} y={200} w={560} dy={12}><T size={64} color={C.copper}>Arduino IDE</T></Pop>
    <Photo t={t} at={K("p22", "ide") + 0.15} out={K("p22", "commands") - 0.1} src="ide.png" x={90} y={300} w={820} aspect={1.6} />
    <Pop t={t} at={K("p22", "blink")} out={K("p22", "commands") - 0.1} x={960} y={420} w={800} dy={12}><div><T size={120} color={C.orange}>Blink</T><T size={34} font="mono" color={C.grey}>TURNS AN LED ON AND OFF</T></div></Pop>
    <Pop t={t} at={K("p22", "commands")} x={700} y={130} w={1120} h={800} dy={14}>
      <Sketch w={1120} h={800} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
      <div style={{ position: "absolute", left: 50, top: 40 }}>
        {CODE.map((l, i) => {
          const on = !!l.w && t >= (l.w[0] === "digital" ? (i === 4 ? K("p22", "digital", 1) : K("p22", "digital", 1)) : K("p22", l.w[0], l.w[1]));
          return <div key={i} style={{ fontFamily: "DtMono", fontWeight: on ? 700 : 500, fontSize: 52, lineHeight: "78px", whiteSpace: "pre", color: on ? C.copper : C.mint }}>{l.text}</div>;
        })}
      </div>
    </Pop>
  </Sc>
);


/* ---- p22a-f: what you can build (AI-made pictures, simple on purpose) ---- */
Q(K("p22a", "build"), "bubble_pop_1", 0.12, 0.5);
Q(K("p22b", "nightlight"), "light_bulb_1", 0.12, 0.8);
Q(K("p22c", "reaction"), "mouse_click_1", 0.12, 0.4);
Q(K("p22d", "plant"), "notification_ping_1", 0.08, 1.0);
Q(K("p22e", "robot"), "robot_servo_1", 0.1, 1.0);
const V22A: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22a")} to={NX("p22a")}>
    <Heading t={t} at={K("p22a", "build")} y={330} text="WHAT YOU CAN BUILD" color={C.copper} size={140} />
    <Heading t={t} at={K("p22a", "great")} y={560} text="a great board to learn with" color={C.mint} size={70} font="hand" />
  </Sc>
);
const PJ = 760; // project picture size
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
      <T size={64} color={C.ink}>{title}</T>
    </div>
  </Pop>
);
/* a part row: AI picture + name */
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
  <Sc t={t} from={F("p22b")} to={NX("p22b")}>
    <ProjPic t={t} at={K("p22b", "nightlight")} src="proj_nightlight.png" />
    <PCard t={t} at={K("p22b", "nightlight")} n="BUILD 1" title="NIGHT LIGHT" color={C.copper} />
    <PartRow t={t} at={K("p22b", "light", 1)} y={350} src="part_lightsensor.png" big="light sensor" sub="ANALOG PIN" color={C.orange} />
    <PartRow t={t} at={K("p22b", "led", 1)} y={540} src="part_led.png" big="LED" sub="PWM PIN" color={C.mint} />
    <Chip t={t} at={K("p22b", "darker")} x={RX - 100} y={750} w={RW + 100} big="darker room = brighter LED" color={C.copper} size={46} />
  </Sc>
);
const V22C: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22c")} to={NX("p22c")}>
    <ProjPic t={t} at={K("p22c", "reaction")} src="proj_reaction.png" />
    <PCard t={t} at={K("p22c", "reaction")} n="BUILD 2" title="REACTION GAME" color={C.copper} />
    <PartRow t={t} at={K("p22c", "buttons")} y={350} src="part_button.png" big="2 buttons" sub="DIGITAL IN" color={C.mint} />
    <PartRow t={t} at={K("p22c", "leds")} y={540} src="part_led.png" big="2 LEDs" sub="DIGITAL OUT" color={C.orange} />
    <Chip t={t} at={K("p22c", "first")} x={RX - 100} y={750} w={RW + 100} big="who presses first?" color={C.copper} size={52} />
  </Sc>
);
const V22D: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22d")} to={NX("p22d")}>
    <ProjPic t={t} at={K("p22d", "plant")} src="proj_plant.png" />
    <PCard t={t} at={K("p22d", "plant")} n="BUILD 3" title="PLANT HELPER" color={C.copper} />
    <PartRow t={t} at={K("p22d", "soil")} y={350} src="part_soil.png" big="soil sensor" sub="ANALOG PIN" color={C.orange} />
    <PartRow t={t} at={K("p22d", "buzzer")} y={540} src="part_buzzer.png" big="buzzer" sub="REMINDS YOU" color={C.mint} />
  </Sc>
);
const V22E: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22e")} to={NX("p22e")}>
    <ProjPic t={t} at={K("p22e", "robot")} src="proj_robotcar.png" />
    <PCard t={t} at={K("p22e", "robot")} n="BUILD 4" title="ROBOT CAR" color={C.copper} />
    <PartRow t={t} at={K("p22e", "motors")} y={350} src="part_motors.png" big="2 motors" color={C.orange} />
    <PartRow t={t} at={K("p22e", "driver")} y={540} src="part_driver.png" big="motor driver" color={C.mint} />
    <PartRow t={t} at={K("p22e", "distance")} y={730} src="part_distance.png" big="distance sensor" color={C.copper} />
  </Sc>
);
const V22F: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22f")} to={NX("p22f")}>
    <Heading t={t} at={K("p22f", "ideas")} y={300} text="just ideas" color={C.copper} size={140} />
    <Heading t={t} at={K("p22f", "start")} y={520} text="start small" color={C.mint} size={100} />
    <Heading t={t} at={K("p22f", "change")} y={680} text="change them your way" color={C.ink} size={64} font="hand" />
  </Sc>
);

/* ---- p23: no wireless ---- */
Q(K("p23", "bluetooth"), "ui_click_soft_1", 0.12, 0.3);
const V23: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p23")} to={NX("p23")}>
    <UP t={t} id="p23" w={800} y={300} />
    <Chip t={t} at={K("p23", "wi")} x={1000} y={230} w={820} big="Wi-Fi: NO" color={RED} />
    <Chip t={t} at={K("p23", "bluetooth")} x={1000} y={380} w={820} big="Bluetooth: NO" color={RED} />
    <Chip t={t} at={K("p23", "simple")} x={1000} y={560} w={820} big="simple on purpose" color={C.mint} />
    <Chip t={t} at={K("p23", "easy")} x={1000} y={710} w={820} big="easy to learn" color={C.copper} />
  </Sc>
);

/* ---- p24: next video ---- */
const V24: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p24")} to={NX("p24")}>
    <Pop t={t} at={LS("p24")} x={0} y={110} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.mint} style={{ letterSpacing: 6 }}>NEXT VIDEO</T></div></Pop>
    <Photo t={t} at={K("p24", "nano") - 0.1} src="nano.jpg" x={360} y={330} w={1200} aspect={1400 / 567} />
    <Pop t={t} at={K("p24", "nano")} x={0} y={210} w={1920} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.mint}>ARDUINO NANO</T></div></Pop>
    <Pop t={t} at={K("p24", "smaller")} x={0} y={760} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={80} color={C.copper}>much smaller</T></div></Pop>
  </Sc>
);

/* ---- p25: subscribe ---- */
Q(K("p25", "subscribe"), "notification_ping_1", 0.08, 2.0);
const V25: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p25")} to={NX("p25")}>
    <Pop t={t} at={K("p25", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);
void LogoBig; void Img; void Tag; void clamp; void lerp; void eo;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} />
    <V10 t={t} /><V11 t={t} /><V12 t={t} /><V13 t={t} /><V14 t={t} /><V15 t={t} /><V16 t={t} /><V17 t={t} /><V18 t={t} />
    <V19 t={t} /><V20 t={t} /><V21 t={t} /><V22 t={t} /><V22A t={t} /><V22B t={t} /><V22C t={t} /><V22D t={t} /><V22E t={t} /><V22F t={t} /><V23 t={t} /><V24 t={t} /><V25 t={t} />
  </>
);
