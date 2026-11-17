import React from "react";
import { Img } from "remotion";
import { C, K, LS, NX, Q, clamp, eo, prog } from "./common";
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

/* ---------- board scenes (data driven) ---------- */
type Box = { k: KK; r: Rc | Rc[]; label: string; pos?: "t" | "b" | "l" | "r"; color?: string; dy?: number };
type Chip = { k: KK; big: string; sub?: string; warn?: boolean };
type Def = { id: string; b: number; nameK: KK; boxes: Box[]; chips: Chip[]; tags?: { k: KK; text: string; x: number; y: number }[] };

const RED = "#FF6B6B";
const DEFS: Def[] = [
  { id: "p07", b: 0, nameK: ["p07", "uno"], boxes: [
      { k: ["p07", "chip"], r: [0.47, 0.57, 0.91, 0.75], label: "ATmega328P CHIP", pos: "t" },
      { k: ["p07", "digital"], r: [0.465, 0.075, 0.915, 0.235], label: "14 DIGITAL PINS", pos: "b", color: C.mint },
      { k: ["p07", "analog", 1], r: [0.72, 0.795, 0.923, 0.905], label: "6 ANALOG PINS", pos: "t", color: C.orange } ],
    chips: [{ k: ["p07", "16"], big: "16 MHz", sub: "CLOCK" }, { k: ["p07", "flash"], big: "32 kB", sub: "FLASH MEMORY" }],
    tags: [{ k: ["p07", "classic"], text: "THE CLASSIC", x: 1290, y: 232 }] },
  { id: "p08", b: 1, nameK: ["p08", "minima"], boxes: [
      { k: ["p08", "renesas"], r: [0.55, 0.27, 0.74, 0.55], label: "RA4M1 CHIP", pos: "t" },
      { k: ["p08", "usb"], r: [0.0, 0.2, 0.15, 0.41], label: "USB-C", pos: "b", color: C.orange },
      { k: ["p08", "shape"], r: [0.0, 0.0, 0.99, 1.0], label: "UNO SHAPE", pos: "r", color: C.mint } ],
    chips: [{ k: ["p08", "48"], big: "48 MHz", sub: "CLOCK" }, { k: ["p08", "256"], big: "256 kB", sub: "FLASH" }, { k: ["p08", "5", 1], big: "5 V", sub: "PIN VOLTAGE" }] },
  { id: "p09", b: 2, nameK: ["p09", "nano"], boxes: [
      { k: ["p09", "chip"], r: [0.3, 0.3, 0.49, 0.69], label: "ATmega328 CHIP", pos: "t" },
      { k: ["p09", "tiny"], r: [0.0, 0.0, 1.0, 1.0], label: "TINY, FITS A BREADBOARD", pos: "b", color: C.mint } ],
    chips: [{ k: ["p09", "16"], big: "16 MHz", sub: "SAME FAMILY AS UNO CHIP" }] },
  { id: "p10", b: 3, nameK: ["p10", "every"], boxes: [
      { k: ["p10", "4809"], r: [0.59, 0.19, 0.8, 0.78], label: "ATmega4809 CHIP", pos: "t" } ],
    chips: [{ k: ["p10", "kilobytes", 1], big: "48 kB", sub: "FLASH" }, { k: ["p10", "ram"], big: "6 kB", sub: "RAM" }, { k: ["p10", "compatible"], big: "5 V", sub: "COMPATIBLE, REPLACES A NANO" }] },
  { id: "p11", b: 4, nameK: ["p11", "leonardo"], boxes: [
      { k: ["p11", "usb"], r: [0.02, 0.2, 0.13, 0.37], label: "BUILT-IN USB", pos: "b", color: C.orange },
      { k: ["p11", "usb"], r: [0.64, 0.62, 0.74, 0.76], label: "ATmega32u4 CHIP", pos: "t" } ],
    chips: [{ k: ["p11", "keyboard"], big: "KEYBOARD", sub: "ACTS LIKE ONE" }, { k: ["p11", "mouse"], big: "MOUSE", sub: "OR LIKE A MOUSE" }] },
  { id: "p13", b: 5, nameK: ["p13", "mega"], boxes: [
      { k: ["p13", "digital"], r: [[0.33, 0.015, 0.87, 0.205], [0.883, 0.083, 0.973, 0.82]], label: "54 DIGITAL PINS", pos: "b", color: C.mint },
      { k: ["p13", "analog", 1], r: [0.525, 0.8, 0.93, 0.935], label: "16 ANALOG INPUTS", pos: "t", color: C.orange },
      { k: ["p13", "pwm"], r: [[0.33, 0.015, 0.617, 0.16], [0.883, 0.56, 0.95, 0.675], [0.953, 0.56, 0.973, 0.615]], label: "15 PWM", pos: "t", color: C.copper },
      { k: ["p13", "serial"], r: [[0.62, 0.09, 0.65, 0.205], [0.688, 0.09, 0.82, 0.205]], label: "4 SERIAL PORTS", pos: "b", color: C.ink } ],
    chips: [{ k: ["p13", "kilobytes"], big: "256 kB", sub: "FLASH" }],
    tags: [{ k: ["p13", "pwm"], text: "PWM PINS ARE PART OF THE 54", x: 1290, y: 232 }] },
  { id: "p14", b: 6, nameK: ["p14", "due"], boxes: [
      { k: ["p14", "arm"], r: [0.39, 0.32, 0.59, 0.7], label: "32-BIT ARM CHIP", pos: "l" },
      { k: ["p14", "digital"], r: [[0.303, 0.013, 0.863, 0.22], [0.89, 0.084, 0.967, 0.826]], label: "54 DIGITAL PINS", pos: "b", color: C.mint },
      { k: ["p14", "analog", 1], r: [0.505, 0.85, 0.815, 0.975], label: "12 ANALOG INPUTS", pos: "t", color: C.orange },
      { k: ["p14", "true"], r: [0.817, 0.85, 0.863, 0.975], label: "2 TRUE ANALOG OUTPUTS", pos: "b", color: C.copper } ],
    chips: [{ k: ["p14", "84"], big: "84 MHz", sub: "CLOCK" }, { k: ["p14", "512"], big: "512 kB", sub: "FLASH" }, { k: ["p14", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }, { k: ["p14", "5"], big: "NOT 5 V", sub: "PINS ARE NOT 5 V COMPATIBLE", warn: true }] },
  { id: "p15", b: 7, nameK: ["p15", "giga"], boxes: [
      { k: ["p15", "processors"], r: [0.35, 0.34, 0.5, 0.62], label: "2 PROCESSORS", pos: "t" },
      { k: ["p15", "wi"], r: [0.12, 0.05, 0.21, 0.22], label: "Wi-Fi + BLUETOOTH LE", pos: "r", color: C.orange },
      { k: ["p15", "shape"], r: [0.0, 0.0, 1.0, 1.0], label: "MEGA SHAPE", pos: "b", color: C.mint } ],
    chips: [{ k: ["p15", "480"], big: "480 MHz", sub: "FIRST PROCESSOR" }, { k: ["p15", "240", 1], big: "240 MHz", sub: "SECOND PROCESSOR" }, { k: ["p15", "megabytes", 1], big: "2 MB", sub: "FLASH" }, { k: ["p15", "ram"], big: "1 MB", sub: "RAM" }, { k: ["p15", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }] },
  { id: "p17", b: 8, nameK: ["p17", "uno"], boxes: [
      { k: ["p17", "esp32s3"], r: [0.12, 0.44, 0.34, 0.75], label: "ESP32-S3 CHIP", pos: "t", color: C.orange },
      { k: ["p17", "ra4m1"], r: [0.69, 0.19, 0.86, 0.47], label: "RA4M1 CHIP", pos: "r" },
      { k: ["p17", "led"], r: [0.49, 0.47, 0.9, 0.8], label: "12 x 8 LED MATRIX", pos: "t", color: C.copper } ],
    chips: [{ k: ["p17", "wi", 1], big: "Wi-Fi", sub: "FROM THE ESP32-S3" }, { k: ["p17", "bluetooth"], big: "Bluetooth 5", sub: "WIRELESS" }] },
  { id: "p18", b: 9, nameK: ["p18", "nano"], boxes: [
      { k: ["p18", "esp32s3"], r: [0.66, 0.2, 0.99, 0.8], label: "ESP32-S3 DUAL-CORE", pos: "t", color: C.orange } ],
    chips: [{ k: ["p18", "240"], big: "240 MHz", sub: "UP TO" }, { k: ["p18", "wi", 1], big: "Wi-Fi", sub: "AND BLUETOOTH LE" }, { k: ["p18", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }, { k: ["p18", "micropython"], big: "MicroPython", sub: "PROGRAM IT IN PYTHON" }] },
  { id: "p19", b: 10, nameK: ["p19", "rp2040", 1], boxes: [
      { k: ["p19", "rp2040", 2], r: [0.46, 0.21, 0.63, 0.62], label: "RP2040 DUAL-CORE", pos: "t", color: C.orange },
      { k: ["p19", "wi"], r: [0.67, 0.21, 0.99, 0.77], label: "Wi-Fi + BLUETOOTH", pos: "b", color: C.mint },
      { k: ["p19", "motion"], r: [0.62, 0.6, 0.69, 0.8], label: "MOTION SENSOR", pos: "b", color: C.copper, dy: 56 },
      { k: ["p19", "microphone"], r: [0.21, 0.16, 0.32, 0.32], label: "MICROPHONE", pos: "t", color: C.ink } ],
    chips: [{ k: ["p19", "133"], big: "133 MHz", sub: "CLOCK" }, { k: ["p19", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }] },
  { id: "p20", b: 11, nameK: ["p20", "mkr"], boxes: [
      { k: ["p20", "samd21"], r: [0.37, 0.34, 0.5, 0.75], label: "SAMD21 CHIP", pos: "t" },
      { k: ["p20", "wi"], r: [0.73, 0.3, 0.91, 0.71], label: "Wi-Fi + BLUETOOTH", pos: "t", color: C.orange },
      { k: ["p20", "lipo"], r: [0.19, 0.66, 0.34, 0.96], label: "LIPO BATTERY SOCKET", pos: "r", color: C.copper } ],
    chips: [{ k: ["p20", "48"], big: "48 MHz", sub: "CLOCK" }, { k: ["p20", "security"], big: "SECURITY CHIP", sub: "ON THE BOARD" }, { k: ["p20", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }, { k: ["p20", "tolerant"], big: "NOT 5 V", sub: "PINS ARE NOT 5 V TOLERANT", warn: true }] },
  { id: "p22", b: 12, nameK: ["p22", "ble"], boxes: [
      { k: ["p22", "bluetooth"], r: [0.64, 0.21, 0.96, 0.78], label: "BLUETOOTH 5 MODULE", pos: "t", color: C.orange },
      { k: ["p22", "sensors"], r: [0.37, 0.22, 0.65, 0.7], label: "BUILT-IN SENSORS", pos: "b", color: C.mint } ],
    chips: [{ k: ["p22", "9"], big: "9-AXIS", sub: "MOTION SENSOR" }, { k: ["p22", "barometer"], big: "BAROMETER", sub: "AIR PRESSURE" }, { k: ["p22", "humidity"], big: "HUMIDITY", sub: "SENSOR" }, { k: ["p22", "3", 1], big: "3.3 V", sub: "PIN VOLTAGE" }, { k: ["p22", "tolerant"], big: "NOT 5 V", sub: "PINS ARE NOT 5 V TOLERANT", warn: true }] },
  { id: "p23", b: 13, nameK: ["p23", "vision"], boxes: [
      { k: ["p23", "camera"], r: [0.25, 0.05, 0.53, 0.34], label: "2 MP CAMERA", pos: "r", color: C.orange },
      { k: ["p23", "flight"], r: [0.25, 0.33, 0.47, 0.42], label: "TIME-OF-FLIGHT SENSOR", pos: "r", color: C.copper },
      { k: ["p23", "microphone"], r: [0.11, 0.26, 0.23, 0.44], label: "MICROPHONE", pos: "b", color: C.ink },
      { k: ["p23", "wi"], r: [0.64, 0.49, 0.89, 0.77], label: "Wi-Fi + BLUETOOTH", pos: "t", color: C.mint } ],
    chips: [{ k: ["p23", "motion"], big: "MOTION SENSOR", sub: "ALSO ON THE BOARD" }],
    tags: [{ k: ["p23", "tiny"], text: "TINY BOARD", x: 1290, y: 232 }] },
  { id: "p24", b: 14, nameK: ["p24", "portenta"], boxes: [
      { k: ["p24", "processors"], r: [0.42, 0.22, 0.76, 0.55], label: "2 PROCESSORS", pos: "t", color: C.orange },
      { k: ["p24", "sram"], r: [0.6, 0.1, 0.78, 0.31], label: "8 MB SDRAM", pos: "r", color: C.copper } ],
    chips: [{ k: ["p24", "480"], big: "480 MHz", sub: "FIRST PROCESSOR" }, { k: ["p24", "240"], big: "240 MHz", sub: "SECOND PROCESSOR" }, { k: ["p24", "megabytes", 1], big: "2 MB", sub: "FLASH" }, { k: ["p24", "ram"], big: "1 MB", sub: "RAM" }] },
  { id: "p26", b: 15, nameK: ["p26", "unoq"], boxes: [
      { k: ["p26", "qualcomm"], r: [0.42, 0.33, 0.59, 0.56], label: "QUALCOMM 4-CORE", pos: "t", color: C.orange },
      { k: ["p26", "wi"], r: [0.09, 0.58, 0.28, 0.89], label: "Wi-Fi 5 + BLUETOOTH 5.1", pos: "t", color: C.mint } ],
    chips: [{ k: ["p26", "gigahertz"], big: "2 GHz", sub: "LINUX CHIP, UP TO" }, { k: ["p26", "debian"], big: "DEBIAN", sub: "LINUX" }, { k: ["p26", "stm"], big: "STM32", sub: "MICROCONTROLLER, REAL-TIME JOBS" }] },
  { id: "p27", b: 16, nameK: ["p27", "ventuno"], boxes: [
      { k: ["p27", "core"], r: [0.27, 0.0, 0.93, 0.66], label: "8-CORE QUALCOMM CHIP (UNDER HEATSINK)", pos: "t", color: C.orange },
      { k: ["p27", "ethernet"], r: [0.36, 0.77, 0.53, 0.96], label: "ETHERNET", pos: "r", color: C.mint },
      { k: ["p27", "hdmi"], r: [0.6, 0.65, 0.67, 0.77], label: "HDMI", pos: "r", color: C.copper } ],
    chips: [{ k: ["p27", "40"], big: "40 TOPS", sub: "AI ENGINE" }, { k: ["p27", "16"], big: "16 GB", sub: "RAM" }, { k: ["p27", "ubuntu"], big: "UBUNTU", sub: "LINUX" }, { k: ["p27", "wi"], big: "Wi-Fi 6", sub: "WIRELESS" }, { k: ["p27", "stm"], big: "+ STM32", sub: "MICROCONTROLLER" }] },
];

/* sound cues on the same words */
DEFS.forEach((d) => {
  Q(kk(d.nameK), "swish_fast_1", 0.2, 0.7);
  d.boxes.forEach((b) => Q(kk(b.k), "marker_draw_1", 0.16, 0.6));
  d.chips.forEach((c) => Q(kk(c.k), c.warn ? "error_buzz_1" : "ui_pop_1", c.warn ? 0.1 : 0.1, c.warn ? 0.6 : 0.3));
});

const BoardScene: React.FC<{ t: number; d: Def }> = ({ t, d }) => {
  const bn = BD[d.b];
  const maxW = 1180, maxH = 700;
  const w = Math.min(maxW, maxH * bn.ar), h = w / bn.ar;
  const x = 60 + (1180 - w) / 2, y = 250 + (maxH - h) / 2;
  const col = GC[bn.g];
  const at = kk(d.nameK);
  return (
    <Sc t={t} from={F(d.id)} to={NX(d.id)}>
      <Photo t={t} at={LS(d.id) - 0.1} src={bn.src} x={x} y={y} w={w} aspect={bn.ar}>
        {d.boxes.map((b, i) => <BBox key={i} t={t} at={kk(b.k)} w={w} h={h} r={b.r} label={b.label} color={b.color ?? col} pos={b.pos} dy={b.dy} />)}
      </Photo>
      <Pop t={t} at={at} x={1290} y={90} w={600} dy={14}>
        <T size={bn.name.length <= 12 ? 72 : bn.name.length <= 19 ? 58 : 46} color={col}>{bn.name}</T>
        <T size={26} font="mono" color={C.grey} style={{ marginTop: 6, letterSpacing: 2 }}>GROUP {bn.g + 1}: {GN[bn.g]}</T>
      </Pop>
      {d.chips.map((c, i) => {
        const cc = c.warn ? RED : col;
        return (
          <Pop key={i} t={t} at={kk(c.k)} x={1290} y={300 + i * (d.chips.length >= 5 ? 126 : 135)} w={560} h={118} dy={10}>
            <Sketch w={560} h={118} color={cc} fill="rgba(7,38,28,0.9)" r={22} />
            <div style={{ position: "absolute", left: 30, top: 10 }}>
              <T size={64} color={cc}>{c.big}</T>
              {c.sub && <T size={22} font="mono" color={C.grey} style={{ marginTop: 2, letterSpacing: 1 }}>{c.sub}</T>}
            </div>
          </Pop>
        );
      })}
      {(d.tags ?? []).map((g, i) => <Tag key={i} t={t} at={kk(g.k)} x={g.x} y={g.y + 0} text={g.text} color={C.copper} />)}
    </Sc>
  );
};

/* ---------- group title scenes ---------- */
const GROUPS: { id: string; g: number; keys: [string, string, string]; boards: number[] }[] = [
  { id: "p06", g: 0, keys: ["group", "start", "learning"], boards: [0, 1, 2, 3, 4] },
  { id: "p12", g: 1, keys: ["group", "bigger", "power"], boards: [5, 6, 7] },
  { id: "p16", g: 2, keys: ["group", "wireless", "internet"], boards: [8, 9, 10, 11] },
  { id: "p21", g: 3, keys: ["group", "sensors", "smart"], boards: [12, 13, 14] },
  { id: "p25", g: 4, keys: ["group", "linux", "linux"], boards: [15, 16] },
];
GROUPS.forEach((g) => { Q(K(g.id, g.keys[0]), "ui_confirm_1", 0.16, 0.8); });

const Thumb: React.FC<{ t: number; at: number; b: BN; x: number; y: number; tw: number; color: string }> = ({ t, at, b, x, y, tw, color }) => {
  const th = tw * 0.66;
  return (
    <Pop t={t} at={at} x={x} y={y} w={tw} h={th + 56} dy={18}>
      <div style={{ position: "relative", width: tw, height: th, background: "#fff", borderRadius: 18, overflow: "hidden" }}>
        <Img src={img(b.src)} style={{ width: tw, height: th, objectFit: "contain" }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: tw, height: th, borderRadius: 18, boxSizing: "border-box", border: `5px solid ${color}`, filter: "url(#wob)" }} />
      <div style={{ textAlign: "center", marginTop: 12 }}><T size={26} font="mono" color={color} style={{ letterSpacing: 1 }}>{b.name}</T></div>
    </Pop>
  );
};

const GroupScene: React.FC<{ t: number; g: (typeof GROUPS)[number] }> = ({ t, g }) => {
  const col = GC[g.g];
  const n = g.boards.length;
  const tw = n <= 2 ? 560 : n === 3 ? 500 : n === 4 ? 410 : 330, gap = 36;
  const total = n * tw + (n - 1) * gap, x0 = (1920 - total) / 2;
  const thumbAt = K(g.id, g.keys[2]) - 0.3;
  return (
    <Sc t={t} from={F(g.id)} to={NX(g.id)}>
      <Pop t={t} at={K(g.id, g.keys[0])} x={0} y={110} w={1920} dy={14}><div style={{ textAlign: "center" }}><T size={72} font="mono" color={col} style={{ letterSpacing: 8 }}>GROUP {g.g + 1}</T></div></Pop>
      <Pop t={t} at={K(g.id, g.keys[1])} x={0} y={210} w={1920} dy={14}><div style={{ textAlign: "center" }}><T size={150} color={C.ink}>{GN[g.g]}</T></div></Pop>
      {g.boards.map((bi, i) => <Thumb key={bi} t={t} at={thumbAt + i * 0.14} b={BD[bi]} x={x0 + i * (tw + gap)} y={500} tw={tw} color={col} />)}
    </Sc>
  );
};

/* ---------- intro: 17 boards, five groups ---------- */
Q(K("p01", "boards"), "swish_fast_1", 0.2, 0.7);
Q(K("p01", "17"), "reveal_shimmer_1", 0.1, 1.5);
Q(K("p01", "five"), "ui_confirm_1", 0.14, 0.8);
const S1: React.FC<{ t: number }> = ({ t }) => {
  const gAt = K("p01", "five");
  return (
    <Sc t={t} from={F("p01")} to={NX("p01")}>
      <Pop t={t} at={K("p01", "boards")} x={0} y={50} w={1920} dy={12}><div style={{ textAlign: "center" }}><T size={130} color={C.mint}>ARDUINO BOARDS</T></div></Pop>
      <Pop t={t} at={K("p01", "pick")} x={1380} y={90} w={300} rot={6} dy={10}><T size={150} color={C.copper}>?</T></Pop>
      {BD.map((b, i) => {
        const col = t >= gAt + b.g * 0.12 ? GC[b.g] : C.ink;
        return (
          <Pop key={i} t={t} at={K("p01", "17") + i * 0.06} x={135 + (i % 6) * 275} y={250 + Math.floor(i / 6) * 190} w={250} h={170} dy={16}>
            <div style={{ width: 250, height: 150, background: "#fff", borderRadius: 16, overflow: "hidden" }}><Img src={img(b.src)} style={{ width: 250, height: 150, objectFit: "contain" }} /></div>
            <div style={{ position: "absolute", left: 0, top: 0, width: 250, height: 150, borderRadius: 16, boxSizing: "border-box", border: `5px solid ${col}`, filter: "url(#wob)" }} />
          </Pop>
        );
      })}
      {GN.map((n, i) => (
        <Pop key={n} t={t} at={gAt + i * 0.14} x={55 + i * 345} y={870} w={330} h={110} dy={10}>
          <Sketch w={330} h={110} color={GC[i]} r={18} fill="rgba(7,38,28,0.9)" />
          <div style={{ position: "absolute", left: 18, top: 12, display: "flex", gap: 12, width: 300 }}>
            <T size={34} font="mono" color={GC[i]}>{i + 1}</T>
            <T size={24} font="mono" color={C.ink} style={{ lineHeight: 1.25, paddingTop: 4 }}>{n}</T>
          </div>
        </Pop>
      ))}
    </Sc>
  );
};

/* ---------- what is an Arduino ---------- */
Q(K("p02", "small"), "swish_fast_1", 0.2, 0.7);
Q(K("p02", "sensors"), "ui_pop_1", 0.1, 0.3);
Q(K("p02", "lights"), "ui_pop_1", 0.1, 0.3);
Q(K("p02", "motors"), "ui_pop_1", 0.1, 0.3);
Q(K("p02", "buttons"), "ui_pop_1", 0.1, 0.3);
const S2: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p02")} to={NX("p02")}>
    <Photo t={t} at={LS("p02") - 0.1} src="uno_r3.jpg" x={70} y={250} w={880} aspect={BD[0].ar} />
    <Pop t={t} at={K("p02", "small")} x={70} y={110} w={880} dy={12}><T size={72} color={C.mint}>A small computer board</T></Pop>
    <Pop t={t} at={K("p02", "read")} x={1020} y={120} w={820} dy={12}><T size={64} font="mono" color={C.mint} style={{ letterSpacing: 4 }}>READS</T></Pop>
    <Pop t={t} at={K("p02", "sensors")} x={1020} y={200} w={300} h={220}><div style={{ textAlign: "center" }}><ISun /><T size={34} font="mono" color={C.grey}>SENSORS</T></div></Pop>
    <Pop t={t} at={K("p02", "control")} x={1020} y={470} w={820} dy={12}><T size={64} font="mono" color={C.orange} style={{ letterSpacing: 4 }}>CONTROLS</T></Pop>
    {([["lights", <IBulb key="a" />, "LIGHTS"], ["motors", <IMotor key="b" />, "MOTORS"], ["buttons", <IButton key="c" />, "BUTTONS"]] as const).map(([w, ic, lab], i) => (
      <Pop key={w} t={t} at={K("p02", w)} x={1020 + i * 280} y={560} w={260} h={230}><div style={{ textAlign: "center" }}>{ic}<T size={34} font="mono" color={C.grey}>{lab}</T></div></Pop>
    ))}
  </Sc>
);

/* ---------- brain, code, USB ---------- */
Q(K("p03", "microcontroller"), "marker_draw_1", 0.16, 0.6);
Q(K("p03", "write"), "ui_pop_1", 0.1, 0.3);
Q(K("p03", "usb"), "swish_fast_1", 0.2, 0.7);
Q(K("p03", "runs"), "ui_confirm_1", 0.14, 0.8);
const S3: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p03")} to={NX("p03")}>
    <Photo t={t} at={K("p03", "every")} src="uno_r3.jpg" x={900} y={260} w={900} aspect={BD[0].ar}>
      <BBox t={t} at={K("p03", "brain")} w={900} h={675} r={[0.47, 0.57, 0.91, 0.75]} label={t >= K("p03", "microcontroller") ? "MICROCONTROLLER = THE BRAIN" : "THE BRAIN"} color={C.mint} pos="t" />
    </Photo>
    <Pop t={t} at={K("p03", "write")} x={60} y={330} w={560} h={380} dy={14}>
      <Sketch w={560} h={380} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
      <div style={{ position: "absolute", left: 36, top: 28 }}>
        {["void setup() {", "  pinMode(13, OUTPUT);", "}", "void loop() {", "  digitalWrite(13, HIGH);", "}"].map((l, i) => <div key={i} style={{ fontFamily: "DtMono", fontWeight: 500, fontSize: 30, lineHeight: "52px", whiteSpace: "pre", color: i % 3 === 1 ? C.copper : C.mint }}>{l}</div>)}
      </div>
    </Pop>
    <Pop t={t} at={K("p03", "code")} x={60} y={250} w={560} dy={8}><T size={44} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>YOUR CODE</T></Pop>
    <Arrow t={t} at={K("p03", "send")} x1={640} y1={520} x2={870} y2={520} sw={10} />
    <Pop t={t} at={K("p03", "usb")} x={630} y={560} w={260} dy={8}><div style={{ textAlign: "center" }}><T size={44} color={C.copper}>USB CABLE</T></div></Pop>
    <Pop t={t} at={K("p03", "runs")} x={900} y={170} w={900} dy={8}><div style={{ textAlign: "center" }}><T size={64} color={C.mint}>the board runs it</T></div></Pop>
  </Sc>
);

/* ---------- pins: digital, PWM, analog ---------- */
Q(K("p04", "digital", 1), "marker_draw_1", 0.16, 0.6);
Q(K("p04", "pwm"), "marker_draw_1", 0.16, 0.6);
Q(K("p04", "analog", 1), "marker_draw_1", 0.16, 0.6);
Q(K("p04", "also", 2), "swish_fast_1", 0.2, 0.7);
Q(K("p04", "separately"), "ui_confirm_1", 0.14, 0.8);
const S4: React.FC<{ t: number }> = ({ t }) => {
  const W = 1080, H = 810;
  const dAt = K("p04", "digital", 1), pAt = K("p04", "pwm"), aAt = K("p04", "analog", 1);
  return (
    <Sc t={t} from={F("p04")} to={NX("p04")}>
      <Photo t={t} at={LS("p04") - 0.1} src="uno_r3.jpg" x={60} y={190} w={W} aspect={BD[0].ar}>
        <BBox t={t} at={dAt} w={W} h={H} r={[0.465, 0.075, 0.915, 0.235]} label="DIGITAL: ON OR OFF" color={C.mint} pos="t" />
        <BBox t={t} at={pAt} w={W} h={H} r={[[0.523, 0.075, 0.617, 0.205], [0.693, 0.075, 0.757, 0.205], [0.787, 0.075, 0.82, 0.205]]} label="PWM: DIMMING" color={C.copper} pos="b" />
        <BBox t={t} at={aAt} w={W} h={H} r={[0.72, 0.795, 0.923, 0.905]} label="ANALOG: CHANGING VALUES" color={C.orange} pos="t" />
      </Photo>
      <Pop t={t} at={K("p04", "sensor")} x={1250} y={190} w={260} h={220}><div style={{ textAlign: "center" }}><ISun color={C.orange} /><T size={34} font="mono" color={C.grey}>LIGHT SENSOR</T></div></Pop>
      <Pop t={t} at={K("p04", "also", 2)} x={1180} y={470} w={680} dy={10}>
        <T size={52} color={C.orange}>analog pins can also be digital pins</T>
      </Pop>
      <Pop t={t} at={K("p04", "separately")} x={1180} y={700} w={680} dy={10}>
        <T size={60} color={C.mint}>so we count them separately</T>
      </Pop>
      <Pop t={t} at={K("p04", "separately")} x={1180} y={830} w={680} dy={10}>
        <div style={{ display: "flex", gap: 14 }}>
          {([["DIGITAL", C.mint], ["PWM", C.copper], ["ANALOG", C.orange]] as const).map(([a, c]) => <T key={a} size={30} font="mono" color={c} style={{ border: `3px solid ${c}`, borderRadius: 10, padding: "6px 14px" }}>{a}</T>)}
        </div>
      </Pop>
    </Sc>
  );
};

/* ---------- voltage ---------- */
Q(K("p05", "5", 1), "swish_fast_1", 0.2, 0.7);
Q(K("p05", "3", 1), "swish_fast_1", 0.2, 0.7);
Q(K("p05", "damaged"), "error_buzz_1", 0.1, 0.7);
Q(K("p05", "check"), "ui_confirm_1", 0.14, 0.8);
const S5: React.FC<{ t: number }> = ({ t }) => {
  const dmg = K("p05", "damaged");
  return (
    <Sc t={t} from={F("p05")} to={NX("p05")}>
      <Photo t={t} at={K("p05", "5", 1)} src="uno_r3.jpg" x={120} y={330} w={700} aspect={BD[0].ar} />
      <Pop t={t} at={K("p05", "5", 1)} x={120} y={150} w={700} dy={12}><div style={{ textAlign: "center" }}><T size={150} color={C.mint}>5 V</T></div></Pop>
      <Photo t={t} at={K("p05", "3", 1)} src="nano_esp32.jpg" x={1100} y={420} w={700} aspect={BD[9].ar} />
      <Pop t={t} at={K("p05", "3", 1)} x={1100} y={150} w={700} dy={12}><div style={{ textAlign: "center" }}><T size={150} color={C.orange}>3.3 V</T></div></Pop>
      <Arrow t={t} at={K("p05", "3", 3)} x1={850} y1={560} x2={1070} y2={560} sw={12} color={RED} />
      <Pop t={t} at={dmg} x={1100} y={420} w={700} h={285} dy={0}>
        <svg width={700} height={285} style={{ filter: "url(#wob)" }}><path d="M40 20 L660 265 M660 20 L40 265" stroke={RED} strokeWidth={22} strokeLinecap="round" /></svg>
      </Pop>
      <Pop t={t} at={dmg} x={1000} y={730} w={900} dy={10}><div style={{ textAlign: "center" }}><T size={64} color={RED}>5 V CAN DAMAGE A 3.3 V BOARD</T></div></Pop>
      <Pop t={t} at={K("p05", "check")} x={0} y={880} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={80} color={C.copper}>always check the voltage</T></div></Pop>
    </Sc>
  );
};

/* ---------- outro ---------- */
const RC: { k: string; line: string; g: number; text: string }[] = [
  { k: "new", line: "p28", g: 0, text: "NEW?" },
  { k: "lots", line: "p28", g: 1, text: "LOTS OF PINS?" },
  { k: "wireless", line: "p28", g: 2, text: "WIRELESS?" },
  { k: "camera", line: "p28", g: 3, text: "SENSORS OR CAMERA?" },
  { k: "linux", line: "p28", g: 4, text: "LINUX AND AI?" },
];
RC.forEach((r) => Q(K(r.line, r.k), "ui_pop_1", 0.12, 0.3));
Q(K("p28", "choose"), "swish_fast_1", 0.2, 0.7);
Q(K("p30", "subscribe"), "success_chime_1", 0.1, 3.3);
const GFIRST = [0, 5, 8, 12, 15];
const S9: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sc t={t} from={F("p28")} to={NX("p28")}>
      <Pop t={t} at={K("p28", "choose")} x={0} y={70} w={1920} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.ink}>How to choose</T></div></Pop>
      {RC.map((r, i) => (
        <Pop key={i} t={t} at={K(r.line, r.k)} x={70 + i * 360} y={330} w={340} h={520} dy={18}>
          <Sketch w={340} h={520} color={GC[r.g]} fill="rgba(7,38,28,0.9)" />
          <div style={{ position: "absolute", left: 24, top: 24, width: 292 }}>
            <T size={30} font="mono" color={GC[r.g]} style={{ letterSpacing: 3 }}>GROUP {r.g + 1}</T>
            <T size={48} color={C.ink} style={{ marginTop: 10 }}>{GN[r.g]}</T>
            <T size={42} font="hand" color={GC[r.g]} style={{ marginTop: 20 }}>{r.text}</T>
            <div style={{ marginTop: 24, background: "#fff", borderRadius: 14, overflow: "hidden", width: 292, height: 190 }}><Img src={img(BD[GFIRST[i]].src)} style={{ width: 292, height: 190, objectFit: "contain" }} /></div>
          </div>
        </Pop>
      ))}
    </Sc>
    <Sc t={t} from={F("p29")} to={NX("p29")}>
      <Pop t={t} at={K("p29", "next")} x={0} y={110} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.mint} style={{ letterSpacing: 6 }}>NEXT VIDEOS</T></div></Pop>
      <Pop t={t} at={K("p29", "each")} x={0} y={190} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={120} color={C.ink}>Every board in detail</T></div></Pop>
      {BD.map((b, i) => (
        <Pop key={i} t={t} at={K("p29", "board") + i * 0.05} x={130 + (i % 6) * 275} y={440 + Math.floor(i / 6) * 190} w={250} h={170} dy={16}>
          <div style={{ width: 250, height: 150, background: "#fff", borderRadius: 16, overflow: "hidden" }}><Img src={img(b.src)} style={{ width: 250, height: 150, objectFit: "contain" }} /></div>
          <div style={{ position: "absolute", left: 0, top: 0, width: 250, height: 150, borderRadius: 16, boxSizing: "border-box", border: `5px solid ${GC[b.g]}`, filter: "url(#wob)" }} />
        </Pop>
      ))}
    </Sc>
    <Sc t={t} from={F("p30")} to={NX("p30")}>
      <Pop t={t} at={K("p30", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
    </Sc>
  </>
);
void LogoBig;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} />
    {GROUPS.map((g) => <GroupScene key={g.id} t={t} g={g} />)}
    {DEFS.map((d) => <BoardScene key={d.id} t={t} d={d} />)}
    <S9 t={t} />
  </>
);
