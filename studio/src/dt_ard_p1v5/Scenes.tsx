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


/* ================= Video 5: Arduino Mega 2560 ================= */
const RED = "#FF6B6B", BLUE = "#9AD0FF";
const MAR = 1400 / 728; // mega_2560_rev3.jpg aspect
const NX0 = 360, NY0 = 100, NW = 1200, NH = NW / MAR; // big photo (top, centred)
void NH;

/* boxes measured on mega_2560_rev3.jpg (1400 x 728 px), pin pitch about 32 px */
const W0 = 1400, H0 = 728;
const rc = (a: number, b: number, c: number, d: number): Rc => [a / W0, b / H0, c / W0, d / H0];
const R = {
  usb: rc(8, 118, 230, 285),
  jack: rc(62, 528, 262, 652),
  chip: rc(655, 235, 845, 445),
  dig: [rc(460, 10, 930, 105), rc(955, 10, 1222, 105), rc(1290, 56, 1364, 578)] as Rc[],
  pwm: [rc(460, 10, 865, 105), rc(1295, 412, 1362, 447), rc(1295, 446, 1330, 480)] as Rc[],
  pwmTop: rc(460, 10, 865, 105),
  pwmRight: [rc(1295, 412, 1362, 447), rc(1295, 446, 1330, 480)] as Rc[],
  ana: [rc(735, 603, 1005, 690), rc(1033, 603, 1298, 690)] as Rc[],
  ser0: rc(862, 10, 928, 105),
  ser3: rc(957, 10, 1024, 105),
  ser2: rc(1024, 10, 1088, 105),
  ser1: rc(1088, 10, 1152, 105),
  p33: rc(543, 603, 576, 690),
  p5: rc(576, 603, 608, 690),
  gnd: rc(609, 603, 673, 690),
  vin: rc(672, 603, 705, 690),
};

const MP: React.FC<{ t: number; id: string; at?: number; x?: number; y?: number; w?: number; children?: React.ReactNode }> = ({ t, id, at, x = NX0, y = NY0, w = NW, children }) => (
  <Photo t={t} at={at ?? LS(id) - 0.1} src="mega_2560_rev3.jpg" x={x} y={y} w={w} aspect={MAR}>{children}</Photo>
);
const BB: React.FC<{ t: number; at: number; r: Rc | Rc[]; label: string; color: string; pos?: "t" | "b" | "l" | "r"; w?: number; dy?: number }> = ({ t, at, r, label, color, pos = "t", w = NW, dy = 0 }) => (
  <BBox t={t} at={at} w={w} h={w / MAR} r={r} label={label} color={color} pos={pos} dy={dy} />
);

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
/* chip grid under the big photo: 2 x 2 (photo is 624 px high, from y 100) */
const SX = [330, 1000], SY = [770, 900], SW = 590;
const slot = (i: number) => ({ x: SX[i % 2], y: SY[Math.floor(i / 2)], w: SW });
const SC: React.FC<{ t: number; i: number; at: number; big: string; sub?: string; color?: string; size?: number }> = ({ t, i, at, big, sub, color = C.mint, size = 54 }) => {
  const s = slot(i);
  return <Chip t={t} at={at} x={s.x} y={s.y} w={s.w} big={big} sub={sub} color={color} size={size} />;
};

/* ---- p01 ---- */
Q(K("p01", "mega"), "ui_pop_1", 0.12, 0.5);
Q(K("p01", "brother"), "success_chime_1", 0.08, 1.0);
const V1: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p01")} to={NX("p01")}>
    <MP t={t} id="p01" />
    <SC t={t} i={0} at={K("p01", "mega")} big="ARDUINO MEGA 2560" color={C.mint} />
    <SC t={t} i={1} at={K("p01", "brother")} big="big brother of the UNO" color={C.copper} size={46} />
  </Sc>
);

/* ---- p02 ---- */
const AG: [string, string][] = [["same", "SAME IDEA"], ["pins", "MORE PINS"], ["memory", "MORE MEMORY"]];
AG.forEach(([w]) => Q(K("p02", w), "ui_confirm_1", 0.1, 0.4));
const V2: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p02")} to={NX("p02")}>
    <MP t={t} id="p02" />
    {AG.map(([w, lab], i) => <SC key={w} t={t} i={i} at={K("p02", w)} big={lab} color={[C.mint, C.copper, C.orange][i]} />)}
  </Sc>
);

/* ---- p03: the brain ---- */
Q(K("p03", "atmega2560"), "reveal_shimmer_1", 0.08, 1.0);
const V3: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p03")} to={NX("p03")}>
    <MP t={t} id="p03">
      <BB t={t} at={K("p03", "atmega2560")} r={R.chip} label="ATmega2560 CHIP" color={C.mint} pos="t" />
    </MP>
    <SC t={t} i={0} at={K("p03", "brain")} big="the brain" color={C.mint} />
    <SC t={t} i={1} at={K("p03", "16")} big="16 MHz" sub="CLOCK SPEED" color={C.copper} />
    <SC t={t} i={2} at={K("p03", "same")} big="SAME SPEED AS UNO" color={C.orange} size={46} />
  </Sc>
);

/* ---- p04: flash ---- */
Q(K("p04", "256"), "ui_pop_1", 0.1, 0.4);
Q(K("p04", "8"), "success_chime_1", 0.08, 1.0);
const V4: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p04")} to={NX("p04")}>
    <MP t={t} id="p04">
      <BB t={t} at={LS("p04") + 0.1} r={R.chip} label="ATmega2560 CHIP" color={C.mint} pos="t" />
    </MP>
    <SC t={t} i={0} at={K("p04", "256")} big="256 kB  FLASH" sub="KEEPS YOUR PROGRAM" color={C.mint} />
    <SC t={t} i={1} at={K("p04", "8")} big="8 x THE UNO" sub="UNO HAS 32 kB" color={C.copper} />
  </Sc>
);

/* ---- p05: SRAM + EEPROM ---- */
Q(K("p05", "8"), "ui_pop_1", 0.1, 0.4);
Q(K("p05", "4"), "ui_pop_1", 0.1, 0.4);
const V5: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p05")} to={NX("p05")}>
    <MP t={t} id="p05">
      <BB t={t} at={LS("p05") + 0.1} r={R.chip} label="ATmega2560 CHIP" color={C.mint} pos="t" />
    </MP>
    <SC t={t} i={0} at={K("p05", "8")} big="8 kB  SRAM" sub="HOLDS VALUES WHILE IT RUNS" color={C.mint} size={50} />
    <SC t={t} i={1} at={K("p05", "4")} big="4 kB  EEPROM" sub="KEEPS DATA, POWER OFF" color={C.copper} size={50} />
  </Sc>
);

/* ---- p06: USB ---- */
Q(K("p06", "usb"), "paper_flip_1", 0.1, 0.4);
const V6: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p06")} to={NX("p06")}>
    <MP t={t} id="p06">
      <BB t={t} at={K("p06", "usb")} r={R.usb} label="USB PORT" color={C.mint} pos="b" />
    </MP>
    <SC t={t} i={0} at={K("p06", "left")} big="ON THE LEFT" color={C.ink} />
    <SC t={t} i={1} at={K("p06", "power")} big="GIVES POWER" color={C.orange} />
    <SC t={t} i={2} at={K("p06", "upload")} big="UPLOADS CODE" color={C.copper} />
  </Sc>
);

/* ---- p07: digital pins ---- */
Q(K("p07", "54"), "ui_pop_1", 0.1, 0.4);
const V7: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p07")} to={NX("p07")}>
    <MP t={t} id="p07">
      <BB t={t} at={K("p07", "54")} r={R.dig} label="54 DIGITAL PINS" color={C.mint} pos="b" />
    </MP>
    <SC t={t} i={0} at={K("p07", "54")} big="54 DIGITAL PINS" color={C.mint} />
    <SC t={t} i={1} at={K("p07", "53")} big="PIN 0 TO PIN 53" sub="NUMBERED ON THE BOARD" color={C.copper} size={50} />
  </Sc>
);

/* ---- p08: PWM pins ---- */
Q(K("p08", "15"), "ui_pop_1", 0.1, 0.4);
const V8: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p08")} to={NX("p08")}>
    <MP t={t} id="p08">
      <BB t={t} at={K("p08", "2")} r={R.pwmTop} label="PWM PINS 2 TO 13" color={C.copper} pos="b" />
      <BB t={t} at={K("p08", "44")} r={R.pwmRight} label="44 TO 46" color={C.copper} pos="l" />
    </MP>
    <SC t={t} i={0} at={K("p08", "15")} big="15 PWM PINS" color={C.copper} />
    <SC t={t} i={1} at={K("p08", "2")} big="PINS 2 TO 13" color={C.copper} />
    <SC t={t} i={2} at={K("p08", "44")} big="PINS 44 TO 46" color={C.copper} />
  </Sc>
);

/* ---- p09: analog pins ---- */
Q(K("p09", "analog"), "ui_pop_1", 0.1, 0.4);
Q(K("p09", "digital"), "ui_confirm_1", 0.1, 0.4);
const V9: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p09")} to={NX("p09")}>
    <MP t={t} id="p09">
      <BB t={t} at={K("p09", "analog")} r={R.ana} label="16 ANALOG PINS: A0 TO A15" color={C.orange} pos="t" dy={-4} />
    </MP>
    <SC t={t} i={0} at={K("p09", "analog")} big="16 ANALOG PINS" color={C.orange} />
    <SC t={t} i={1} at={K("p09", "between")} big="READ IN-BETWEEN VALUES" color={C.copper} size={44} />
    <SC t={t} i={2} at={K("p09", "digital")} big="CAN ALSO BE DIGITAL" color={C.mint} size={48} />
  </Sc>
);

/* ---- p10: serial ports ---- */
Q(K("p10", "4"), "ui_pop_1", 0.1, 0.4);
Q(K("p10", "4", 2), "ui_confirm_1", 0.1, 0.4);
const V10: React.FC<{ t: number }> = ({ t }) => {
  const s0 = K("p10", "serial");
  return (
    <Sc t={t} from={F("p10")} to={NX("p10")}>
      <MP t={t} id="p10">
        <BB t={t} at={s0} r={R.ser0} label="" color={C.mint} />
        <BB t={t} at={s0 + 0.2} r={R.ser1} label="" color={C.copper} />
        <BB t={t} at={s0 + 0.4} r={R.ser2} label="" color={C.orange} />
        <BB t={t} at={s0 + 0.6} r={R.ser3} label="" color={BLUE} />
      </MP>
      <SC t={t} i={0} at={K("p10", "4")} big="4 SERIAL PORTS" sub="HARDWARE SERIAL" color={C.mint} />
      <SC t={t} i={1} at={K("p10", "devices")} big="TALKS TO 4 DEVICES" sub="AT THE SAME TIME" color={C.copper} size={48} />
    </Sc>
  );
};

/* ---- p11: 5 V, 40 mA ---- */
Q(K("p11", "5"), "swish_fast_1", 0.08, 0.5);
Q(K("p11", "40"), "ui_pop_1", 0.1, 0.4);
const V11: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p11")} to={NX("p11")}>
    <MP t={t} id="p11">
      <BB t={t} at={K("p11", "pin")} r={R.dig} label="EVERY PIN" color={C.mint} pos="b" />
    </MP>
    <SC t={t} i={0} at={K("p11", "5")} big="5 V" sub="OPERATING VOLTAGE" color={C.mint} />
    <SC t={t} i={1} at={K("p11", "40")} big="40 mA PER PIN" sub="MAXIMUM" color={C.copper} />
  </Sc>
);

/* ---- p12: power in ---- */
Q(K("p12", "usb"), "paper_flip_1", 0.1, 0.4);
Q(K("p12", "barrel"), "ui_confirm_1", 0.1, 0.4);
const V12: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p12")} to={NX("p12")}>
    <MP t={t} id="p12">
      <BB t={t} at={K("p12", "usb")} r={R.usb} label="USB" color={C.mint} pos="b" />
      <BB t={t} at={K("p12", "barrel")} r={R.jack} label="BARREL JACK" color={BLUE} pos="b" />
    </MP>
    <SC t={t} i={0} at={K("p12", "usb")} big="1  USB" sub="FROM YOUR COMPUTER" color={C.mint} />
    <SC t={t} i={1} at={K("p12", "barrel")} big="2  BARREL JACK" sub="7 TO 12 V" color={BLUE} />
  </Sc>
);

/* ---- p13: power pins ---- */
Q(K("p13", "5"), "swish_fast_1", 0.08, 0.5);
Q(K("p13", "3"), "swish_fast_1", 0.08, 0.5);
const V13: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p13")} to={NX("p13")}>
    <MP t={t} id="p13">
      <BB t={t} at={K("p13", "5")} r={R.p5} label="" color={RED} />
      <BB t={t} at={K("p13", "3")} r={R.p33} label="" color={C.orange} />
      <BB t={t} at={K("p13", "gnd")} r={R.gnd} label="" color={C.grey} />
    </MP>
    <SC t={t} i={0} at={K("p13", "5")} big="5 V" sub="POWER OUT" color={RED} />
    <SC t={t} i={1} at={K("p13", "3")} big="3.3 V" sub="POWER OUT" color={C.orange} />
    <SC t={t} i={2} at={K("p13", "gnd")} big="GND" sub="SEVERAL GROUND PINS" color={C.grey} />
  </Sc>
);

/* ---- p14: first program ---- */
Q(K("p14", "ide"), "paper_flip_1", 0.1, 0.4);
Q(K("p14", "upload"), "success_chime_1", 0.08, 1.0);
const V14: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p14")} to={NX("p14")}>
    <Pop t={t} at={K("p14", "ide")} x={90} y={140} w={700} dy={12}><T size={72} color={C.copper}>Arduino IDE</T></Pop>
    <Photo t={t} at={K("p14", "ide") + 0.15} src="ide.png" x={90} y={260} w={1000} aspect={1.6} />
    <Chip t={t} at={K("p14", "mega")} x={1130} y={300} w={720} big="pick: Arduino Mega" color={C.mint} size={52} />
    <Chip t={t} at={K("p14", "sketch")} x={1130} y={450} w={720} big="open a sketch" color={C.copper} size={52} />
    <Chip t={t} at={K("p14", "upload")} x={1130} y={600} w={720} big="UPLOAD" color={C.orange} size={60} />
  </Sc>
);

/* ---- p15-p20: what you can build (AI-made pictures, simple on purpose) ---- */
Q(K("p15", "build"), "ui_pop_1", 0.12, 0.5);
Q(K("p16", "display"), "reveal_shimmer_1", 0.08, 1.0);
Q(K("p17", "robot"), "ui_confirm_1", 0.1, 0.5);
Q(K("p18", "panel"), "paper_flip_1", 0.1, 0.4);
Q(K("p19", "3d"), "camera_shutter_1", 0.1, 0.5);
const V15: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p15")} to={NX("p15")}>
    <Heading t={t} at={K("p15", "build")} y={330} text="WHAT YOU CAN BUILD" color={C.copper} size={140} />
    <Heading t={t} at={K("p15", "projects")} y={560} text="so many pins, big projects" color={C.mint} size={70} font="hand" />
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
const V16: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p16")} to={NX("p16")}>
    <ProjPic t={t} at={K("p16", "display")} src="proj_ledwall.png" />
    <PCard t={t} at={K("p16", "display")} n="BUILD 1" title="BIG LED DISPLAY" color={C.copper} />
    <PartRow t={t} at={K("p16", "leds")} y={350} src="part_led.png" big="dozens of LEDs" color={C.orange} />
    <Chip t={t} at={K("p16", "pin")} x={RX - 100} y={560} w={RW + 100} big="each on its own pin" color={C.mint} size={54} />
  </Sc>
);
const V17: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p17")} to={NX("p17")}>
    <ProjPic t={t} at={K("p17", "robot")} src="proj_robot.png" />
    <PCard t={t} at={K("p17", "robot")} n="BUILD 2" title="SENSOR ROBOT" color={C.copper} />
    <PartRow t={t} at={K("p17", "sensors")} y={350} src="part_sensor.png" big="many sensors" color={C.mint} />
    <PartRow t={t} at={K("p17", "motors")} y={540} src="part_motors.png" big="several motors" color={C.orange} />
    <Chip t={t} at={K("p17", "board")} x={RX - 100} y={750} w={RW + 100} big="all on one board" color={C.copper} size={52} />
  </Sc>
);
const V18: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p18")} to={NX("p18")}>
    <ProjPic t={t} at={K("p18", "panel")} src="proj_panel.png" />
    <PCard t={t} at={K("p18", "panel")} n="BUILD 3" title="HOME CONTROL PANEL" color={C.copper} />
    <PartRow t={t} at={K("p18", "buttons")} y={350} src="part_button.png" big="lots of buttons" color={C.mint} />
    <PartRow t={t} at={K("p18", "relays")} y={540} src="part_relay.png" big="relays" sub="SWITCH BIG LOADS" color={C.orange} />
    <Chip t={t} at={K("p18", "lights")} x={RX - 100} y={750} w={RW + 100} big="switch lights and fans" color={C.copper} size={50} />
  </Sc>
);
const V19: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p19")} to={NX("p19")}>
    <ProjPic t={t} at={K("p19", "3d")} src="proj_printer.png" />
    <PCard t={t} at={K("p19", "3d")} n="BUILD 4" title="3D PRINTER CONTROLLER" color={C.copper} />
    <Chip t={t} at={K("p19", "many")} x={RX - 100} y={350} w={RW + 100} big="many printers use a Mega" color={C.mint} size={48} />
    <Chip t={t} at={K("p19", "inside")} x={RX - 100} y={500} w={RW + 100} big="a Mega inside" color={C.orange} size={56} />
  </Sc>
);

/* ---- p20: just ideas ---- */
const V20: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p20")} to={NX("p20")}>
    <Heading t={t} at={K("p20", "ideas")} y={300} text="just ideas" color={C.copper} size={140} />
    <Heading t={t} at={K("p20", "start")} y={520} text="start small" color={C.mint} size={100} />
    <Heading t={t} at={K("p20", "change")} y={680} text="change them your way" color={C.ink} size={64} font="hand" />
  </Sc>
);

/* ---- p21: when to pick it ---- */
const V21: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p21")} to={NX("p21")}>
    <MP t={t} id="p21" />
    <SC t={t} i={0} at={K("p21", "mega")} big="PICK THE MEGA" color={C.mint} />
    <SC t={t} i={1} at={K("p21", "runs")} big="WHEN THE UNO RUNS OUT OF PINS" color={C.copper} size={36} />
  </Sc>
);

/* ---- p22: next + subscribe ---- */
Q(K("p22", "subscribe"), "success_chime_1", 0.08, 2.0);
const V22: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("p22")} to={NX("p22")}>
    <Pop t={t} at={K("p22", "another")} x={0} y={120} w={1920} dy={12}><div style={{ textAlign: "center" }}><T size={110} color={C.mint}>NEXT: ANOTHER BOARD</T></div></Pop>
    <Pop t={t} at={K("p22", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
  </Sc>
);
void LogoBig; void Tag; void clamp; void lerp; void eo; void BD; void IMotor; void IBulb; void IButton; void ISun; void Arrow; void kk; void GC; void GN; void RED;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} /><V10 t={t} />
    <V11 t={t} /><V12 t={t} /><V13 t={t} /><V14 t={t} /><V15 t={t} /><V16 t={t} /><V17 t={t} /><V18 t={t} /><V19 t={t} /><V20 t={t} /><V21 t={t} /><V22 t={t} />
  </>
);
