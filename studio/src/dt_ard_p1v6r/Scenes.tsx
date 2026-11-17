import React from "react";
import { C, H, K, LS, NX, Q, W, clamp, eo, prog } from "./common";
import { Arrow, Pic, Pop, Sc, Sketch, T } from "./Parts";

/* EP9 ESP32 vs Arduino UNO. Every picture lands on a spoken word: K(line, word, nth) from words.json, minus 0.15 s. */
const F = (id: string) => LS(id) - 0.25;
const RED = "#FF6B6B";
const BLUE = "#9AD0FF";
const UC = C.copper; // UNO colour
const EC = C.mint; // ESP32 colour
const A = (id: string, w: string, n = 1, snd: string | null = "pop_in", vol = 0.13) => {
  const v = K(id, w, n);
  if (snd) Q(v + 0.15, snd, vol);
  return v;
};

/* ---------- drawn icons ---------- */
const Svg: React.FC<{ size: number; vb?: string; children: React.ReactNode }> = ({ size, vb = "0 0 150 150", children }) => (
  <svg width={size} height={size} viewBox={vb} style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IWifi: React.FC<{ size?: number; color?: string }> = ({ size = 150, color = EC }) => (
  <Svg size={size}>
    <g stroke={color} strokeWidth={10}><path d="M18 62 Q75 14 132 62" /><path d="M38 86 Q75 56 112 86" /><path d="M58 110 Q75 98 92 110" /></g>
    <circle cx={75} cy={128} r={8} fill={color} />
  </Svg>
);
const IBt: React.FC<{ size?: number; color?: string }> = ({ size = 150, color = BLUE }) => (
  <Svg size={size}>
    <rect x={14} y={6} width={122} height={138} rx={34} fill="rgba(154,208,255,0.12)" stroke={color} strokeWidth={7} />
    <path d="M50 52 L100 98 L75 122 V28 L100 52 L50 98" stroke={color} strokeWidth={9} />
  </Svg>
);
const IServo: React.FC = () => (
  <Svg size={260} vb="0 0 200 200">
    <rect x={30} y={70} width={110} height={90} rx={10} fill="rgba(124,255,178,0.15)" stroke={C.ink} strokeWidth={7} />
    <rect x={18} y={100} width={14} height={30} stroke={C.ink} strokeWidth={6} />
    <rect x={138} y={100} width={14} height={30} stroke={C.ink} strokeWidth={6} />
    <circle cx={85} cy={60} r={22} fill="rgba(227,176,75,0.3)" stroke={UC} strokeWidth={7} />
    <path d="M85 60 L150 28" stroke={UC} strokeWidth={14} />
    <circle cx={150} cy={28} r={9} stroke={UC} strokeWidth={6} />
    <path d="M70 160 V185 M85 160 V185 M100 160 V185" stroke={C.copper} strokeWidth={6} />
  </Svg>
);
const IPhone: React.FC<{ size?: number }> = ({ size = 300 }) => (
  <Svg size={size} vb="0 0 150 200">
    <rect x={28} y={8} width={94} height={184} rx={18} fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={7} />
    <path d="M44 150 L62 118 L80 134 L106 78" stroke={EC} strokeWidth={8} />
    <circle cx={106} cy={78} r={6} fill={EC} />
    <path d="M60 28 H90" stroke={C.ink} strokeWidth={5} />
  </Svg>
);
const Check: React.FC<{ size?: number; color?: string }> = ({ size = 110, color = EC }) => (
  <Svg size={size}><circle cx={75} cy={75} r={62} fill="rgba(124,255,178,0.15)" stroke={color} strokeWidth={9} /><path d="M42 78 L67 102 L110 52" stroke={color} strokeWidth={14} /></Svg>
);
const Cross: React.FC<{ size?: number; color?: string }> = ({ size = 110, color = RED }) => (
  <Svg size={size}><circle cx={75} cy={75} r={62} fill="rgba(255,107,107,0.15)" stroke={color} strokeWidth={9} /><path d="M46 46 L104 104 M104 46 L46 104" stroke={color} strokeWidth={14} /></Svg>
);

/* ---------- vertical layout helpers (1080x1920; safe zone x 60..1020, y 210..1600) ---------- */
const CT: React.FC<{ t: number; at: number; cx: number; y: number; w?: number; out?: number; rot?: number; children: React.ReactNode }> = ({ t, at, cx, y, w = 900, out, rot = 0, children }) => (
  <Pop t={t} at={at} x={cx - w / 2} y={y} w={w} out={out} rot={rot} dy={14}><div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div></Pop>
);
const Chip: React.FC<{ text: string; color?: string; size?: number }> = ({ text, color = C.grey, size = 28 }) => (
  <T size={size} font="mono" color={color} style={{ letterSpacing: 2, border: `3px dashed ${color}`, padding: "7px 16px", borderRadius: 10, whiteSpace: "nowrap" }}>{text}</T>
);
const Head: React.FC<{ t: number; at: number; text: string; color?: string; size?: number; y?: number }> = ({ t, at, text, color = C.ink, size = 84, y = 215 }) => (
  <CT t={t} at={at} cx={W / 2} y={y} w={W} rot={-1}><T size={size} color={color}>{text}</T></CT>
);
const LX = 290, RX = 790; // column centres
const Heads: React.FC<{ t: number; at: number; out: number; y?: number }> = ({ t, at, out, y = 330 }) => (
  <>
    <CT t={t} at={at} cx={LX} y={y} w={460} out={out}><T size={58} color={UC}>UNO R3</T></CT>
    <CT t={t} at={at + 0.1} cx={RX} y={y} w={460} out={out}><T size={58} color={EC}>ESP32</T></CT>
  </>
);
const Row: React.FC<{ t: number; y: number; label: string; la: number; ra: number; l: React.ReactNode; r: React.ReactNode; out: number }> = ({ t, y, label, la, ra, l, r, out }) => (
  <>
    <CT t={t} at={Math.min(la, ra)} cx={W / 2} y={y} w={500} out={out}><T size={26} font="mono" color={C.dim} style={{ letterSpacing: 4 }}>{label}</T></CT>
    <CT t={t} at={la} cx={LX} y={y + 48} w={470} out={out}>{l}</CT>
    <CT t={t} at={ra} cx={RX} y={y + 48} w={470} out={out}>{r}</CT>
  </>
);
const V: React.FC<{ s: string; c: string; size?: number; sub?: string }> = ({ s, c, size = 66, sub }) => (
  <>
    <T size={size} color={c}>{s}</T>
    {sub && <T size={22} font="mono" color={C.grey} style={{ marginTop: 6, letterSpacing: 1 }}>{sub}</T>}
  </>
);

/* ================= e01 ================= */
const t1 = {
  uno: A("e01", "UNO"), entry: A("e01", "entry-level"), basic: A("e01", "basic"), esp: A("e01", "ESP32", 1, "shimmer", 0.08),
  hp: A("e01", "high-performance"), net: A("e01", "internet-ready"), iot: A("e01", "IoT"),
};
const V1: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e01") - 0.3;
  return (
    <Sc t={t} from={0.5} to={NX("e01")}>
      <Pic t={t} at={t1.uno} name="board_uno.png" x={250} y={190} w={580} out={out} rot={-2} />
      <CT t={t} at={t1.uno + 0.1} cx={540} y={690} w={900} out={out}><T size={84} color={UC}>ARDUINO UNO</T></CT>
      <CT t={t} at={t1.entry} cx={290} y={800} w={500} out={out}><Chip text="ENTRY-LEVEL" color={UC} /></CT>
      <CT t={t} at={t1.basic} cx={790} y={800} w={500} out={out}><Chip text="BASIC CONTROL" color={UC} /></CT>
      <CT t={t} at={t1.esp - 0.1} cx={540} y={850} w={300} out={out} rot={-6}><T size={100} color={C.orange}>VS</T></CT>
      <Pic t={t} at={t1.esp} name="board_esp32.png" x={250} y={900} w={580} out={out} rot={2} />
      <CT t={t} at={t1.esp + 0.1} cx={540} y={1405} w={900} out={out}><T size={84} color={EC}>ESP32</T></CT>
      <CT t={t} at={t1.hp} cx={540} y={1510} w={900} out={out}><Chip text="HIGH-PERFORMANCE" color={EC} /></CT>
      <CT t={t} at={t1.net} cx={290} y={1580} w={500} out={out}><Chip text="INTERNET-READY" color={EC} size={24} /></CT>
      <CT t={t} at={t1.iot} cx={790} y={1580} w={500} out={out}><Chip text="FOR IoT" color={C.orange} size={24} /></CT>
    </Sc>
  );
};

/* ================= e02 ================= */
const t2 = {
  title: LS("e02") + 0.15,
  b8: A("e02", "8-bit"), s16: A("e02", "16"), r2: A("e02", "2"),
  b32: A("e02", "32-bit"), s240: A("e02", "240"), two: A("e02", "two"), r520: A("e02", "520"),
  x15: A("e02", "15", 1, "shimmer", 0.1), x260: A("e02", "260", 1, "shimmer", 0.1),
};
const Pill: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "relative", width: 440, height: 110 }}>
    <Sketch w={440} h={110} color={C.orange} fill="rgba(255,138,61,0.14)" r={24} />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={52} color={C.orange}>{text}</T></div>
  </div>
);
const V2: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e02") - 0.3;
  return (
    <Sc t={t} from={F("e02")} to={NX("e02")}>
      <Head t={t} at={t2.title} text="THE CHIP" />
      <Heads t={t} at={t2.title + 0.2} out={out} y={340} />
      <Row t={t} y={450} label="PROCESSOR" la={t2.b8} ra={t2.b32} out={out} l={<V s="8-bit" c={UC} />} r={<V s="32-bit" c={EC} />} />
      <Row t={t} y={650} label="CLOCK" la={t2.s16} ra={t2.s240} out={out} l={<V s="16 MHz" c={UC} />} r={<V s="up to 240 MHz" c={EC} size={52} />} />
      <Row t={t} y={850} label="CORES" la={t2.two} ra={t2.two} out={out} l={<V s="1" c={UC} />} r={<V s="2" c={EC} sub="MOST VERSIONS" />} />
      <Row t={t} y={1070} label="RAM" la={t2.r2} ra={t2.r520} out={out} l={<V s="2 KB" c={UC} />} r={<V s="520 KB" c={EC} />} />
      <CT t={t} at={t2.x15} cx={290} y={1330} w={480} out={out} rot={-2}><Pill text="15× CLOCK" /></CT>
      <CT t={t} at={t2.x260} cx={790} y={1330} w={480} out={out} rot={2}><Pill text="260× MEMORY" /></CT>
    </Sc>
  );
};

/* ================= e03 ================= */
const t3 = {
  title: LS("e03") + 0.15, no: A("e03", "no", 1, "tick"), mod: A("e03", "modules"), esp: A("e03", "ESP32"),
  wifi: A("e03", "Wi-Fi", 1, "shimmer", 0.09), bt: A("e03", "Bluetooth", 1), ble: A("e03", "Low"), built: A("e03", "built"),
};
const V3: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e03") - 0.3;
  return (
    <Sc t={t} from={F("e03")} to={NX("e03")}>
      <Head t={t} at={t3.title} text="WIRELESS" />
      <CT t={t} at={t3.title + 0.2} cx={250} y={340} w={400} out={out}><T size={58} color={UC}>UNO R3</T></CT>
      <Pic t={t} at={LS("e03") + 2.2} name="board_uno.png" x={420} y={250} w={520} out={out} />
      <Pop t={t} at={t3.no} x={110} y={470} out={out}><Cross size={110} /></Pop>
      <CT t={t} at={t3.no + 0.1} cx={540} y={690} w={900} out={out}><T size={64} color={RED}>NO RADIO</T></CT>
      <CT t={t} at={t3.mod} cx={540} y={780} w={960} out={out}><Chip text="+ EXTRA MODULES TO GO ONLINE" color={UC} size={26} /></CT>
      <CT t={t} at={t3.esp} cx={250} y={900} w={400} out={out}><T size={58} color={EC}>ESP32</T></CT>
      <Pic t={t} at={t3.esp} name="board_esp32.png" x={420} y={810} w={520} out={out} />
      <Pop t={t} at={t3.wifi} x={170} y={1290} out={out}><IWifi size={150} /></Pop>
      <CT t={t} at={t3.wifi + 0.1} cx={245} y={1450} w={300} out={out}><T size={44} color={EC}>WI-FI</T></CT>
      <Pop t={t} at={t3.bt} x={465} y={1290} out={out}><IBt size={150} /></Pop>
      <CT t={t} at={t3.bt + 0.1} cx={540} y={1450} w={330} out={out}><T size={40} color={BLUE}>BLUETOOTH</T><T size={20} font="mono" color={C.grey}>CLASSIC</T></CT>
      <Pop t={t} at={t3.ble} x={760} y={1290} out={out}><IBt size={150} color={C.copper} /></Pop>
      <CT t={t} at={t3.ble + 0.1} cx={835} y={1450} w={300} out={out}><T size={44} color={C.copper}>BLE</T><T size={20} font="mono" color={C.grey}>LOW ENERGY</T></CT>
      <CT t={t} at={t3.built} cx={540} y={1560} w={960} out={out}><Chip text="ALL BUILT INTO THE CHIP" color={EC} /></CT>
    </Sc>
  );
};

/* ================= e04 ================= */
const t4 = {
  title: LS("e04") + 0.15, p14: A("e04", "14"), p6: A("e04", "6"), a10: A("e04", "10-bit"),
  p34: A("e04", "34"), a12: A("e04", "12-bit"), touch: A("e04", "touch"), dac: A("e04", "DAC"),
};
const V4: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e04") - 0.3;
  const none = <T size={64} color={C.dim}>—</T>;
  return (
    <Sc t={t} from={F("e04")} to={NX("e04")}>
      <Head t={t} at={t4.title} text="INPUT AND OUTPUT" size={78} />
      <Heads t={t} at={t4.title + 0.2} out={out} y={340} />
      <CT t={t} at={t4.p14} cx={W / 2} y={450} w={500} out={out}><T size={26} font="mono" color={C.dim} style={{ letterSpacing: 4 }}>PINS</T></CT>
      <CT t={t} at={t4.p14} cx={LX} y={500} w={470} out={out}><T size={58} color={UC}>14 DIGITAL</T></CT>
      <CT t={t} at={t4.p6} cx={LX} y={575} w={470} out={out}><T size={58} color={UC}>6 ANALOG</T></CT>
      <CT t={t} at={t4.p34} cx={RX} y={500} w={470} out={out}><V s="up to 34" c={EC} size={62} sub="PROGRAMMABLE" /></CT>
      <Row t={t} y={760} label="ANALOG IN" la={t4.a10} ra={t4.a12} out={out} l={<V s="10-bit" c={UC} />} r={<V s="12-bit" c={EC} />} />
      <Row t={t} y={960} label="TOUCH" la={t4.touch} ra={t4.touch} out={out} l={none} r={<V s="built-in" c={EC} />} />
      <Row t={t} y={1160} label="DAC OUT" la={t4.dac} ra={t4.dac} out={out} l={none} r={<V s="2 outputs" c={EC} />} />
    </Sc>
  );
};

/* ================= e05 ================= */
const t5 = {
  title: LS("e05") + 0.15, v5: A("e05", "5-volt", 1), sig: A("e05", "signals"), v33: A("e05", "3.3-volt"), max: A("e05", "3.6"),
  direct: A("e05", "5-volt", 3, "whoosh_soft", 0.12), dmg: A("e05", "damage", 1, "tick", 0.16),
};
const VoltTile: React.FC<{ t: number; at: number; y: number; big: string; color: string; sub: string; out: number }> = ({ t, at, y, big, color, sub, out }) => (
  <Pop t={t} at={at} x={90} y={y} w={900} h={300} out={out}>
    <Sketch w={900} h={300} color={color} fill="rgba(240,239,237,0.05)" />
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <T size={180} color={color}>{big}</T>
      <T size={28} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>{sub}</T>
    </div>
  </Pop>
);
const V5: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e05") - 0.3;
  const shake = t > t5.dmg ? Math.sin((t - t5.dmg) * 60) * 6 * (1 - prog(t, t5.dmg, t5.dmg + 0.6)) : 0;
  return (
    <Sc t={t} from={F("e05")} to={NX("e05")}>
      <Head t={t} at={t5.title} text="VOLTAGE" />
      <VoltTile t={t} at={t5.v5} y={330} big="5 V" color={UC} sub="UNO LOGIC" out={out} />
      <Pop t={t} at={t5.sig} x={70} y={655} out={out}><Check size={90} /></Pop>
      <CT t={t} at={t5.sig + 0.1} cx={610} y={680} w={820} out={out}><Chip text="PINS TAKE 5 V SIGNALS" color={UC} size={30} /></CT>
      <Arrow t={t} at={t5.direct} x1={540} y1={790} x2={540} y2={940} color={RED} sw={10} dur={0.6} />
      <CT t={t} at={t5.direct + 0.2} cx={800} y={840} w={400} out={out}><T size={34} font="mono" color={RED}>5 V SIGNAL</T></CT>
      <div style={{ position: "absolute", left: shake, top: 0, width: W, height: H }}>
        <VoltTile t={t} at={t5.v33} y={970} big="3.3 V" color={EC} sub="ESP32 LOGIC" out={out} />
      </div>
      <CT t={t} at={t5.max} cx={540} y={1290} w={900} out={out}><Chip text="PINS: MAX 3.6 V" color={EC} size={30} /></CT>
      <Pop t={t} at={t5.dmg} x={70} y={1370} out={out}><Cross size={100} /></Pop>
      <CT t={t} at={t5.dmg + 0.1} cx={600} y={1395} w={780} out={out}><T size={62} color={RED}>CAN DAMAGE PINS</T></CT>
    </Sc>
  );
};

/* ================= e06 ================= */
const t6 = { both: A("e06", "Both"), ide: A("e06", "IDE", 1, "shimmer", 0.08), same: A("e06", "same") };
const CODE = ["void setup() {", "  pinMode(LED_BUILTIN, OUTPUT);", "}", "", "void loop() {", "  digitalWrite(LED_BUILTIN, HIGH);", "  delay(500);", "}"];
const V6: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e06") - 0.3;
  return (
    <Sc t={t} from={F("e06")} to={NX("e06")}>
      <Pop t={t} at={t6.ide} x={60} y={260} w={960} h={600} out={out}>
        <Sketch w={960} h={600} color={C.ink} fill="rgba(4,20,15,0.95)" />
        <div style={{ position: "absolute", left: 36, top: 22 }}><T size={30} font="mono" color={EC} style={{ letterSpacing: 3 }}>ARDUINO IDE</T></div>
        <div style={{ position: "absolute", left: 36, top: 100 }}>
          {CODE.map((l, i) => <T key={i} size={33} font="mono" color={i % 4 === 0 ? C.copper : C.ink} style={{ whiteSpace: "pre", lineHeight: 1.4, minHeight: 52 }}>{l}</T>)}
        </div>
      </Pop>
      <Pic t={t} at={t6.both} name="board_uno.png" x={40} y={880} w={480} out={out} rot={-2} />
      <Pic t={t} at={t6.both + 0.1} name="board_esp32.png" x={560} y={880} w={480} out={out} rot={2} />
      <CT t={t} at={t6.same} cx={540} y={1350} w={960} out={out} rot={-1}><Chip text="SAME STYLE OF CODE" color={C.orange} size={38} /></CT>
    </Sc>
  );
};

/* ================= e07 ================= */
const t7 = {
  title: LS("e07") + 0.15, led: A("e07", "LEDs"), sens: A("e07", "sensors"), servo: A("e07", "servos"), mot: A("e07", "motors"),
  drv: A("e07", "driver"), robot: A("e07", "line-following"), same: A("e07", "Same"),
};
const V7: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e07") - 0.3;
  const X = [190, 540, 890];
  return (
    <Sc t={t} from={F("e07")} to={NX("e07")}>
      <Head t={t} at={t7.title} text="ESP32 CAN DO IT TOO" size={76} />
      <Pic t={t} at={t7.led} name="part_led.png" x={X[0] - 130} y={330} w={260} out={out} />
      <CT t={t} at={t7.led + 0.05} cx={X[0]} y={690} w={320} out={out}><T size={44} color={C.ink}>LEDS</T></CT>
      <Pic t={t} at={t7.sens} name="part_sensor.png" x={X[1] - 150} y={330} w={300} out={out} />
      <CT t={t} at={t7.sens + 0.05} cx={X[1]} y={690} w={320} out={out}><T size={44} color={C.ink}>SENSORS</T></CT>
      <Pop t={t} at={t7.servo} x={X[2] - 130} y={400} out={out}><IServo /></Pop>
      <CT t={t} at={t7.servo + 0.05} cx={X[2]} y={690} w={320} out={out}><T size={44} color={C.ink}>SERVOS</T></CT>
      <Pic t={t} at={t7.drv} name="part_driver.png" x={290 - 160} y={800} w={320} out={out} />
      <CT t={t} at={t7.mot} cx={290} y={1130} w={420} out={out}><T size={44} color={C.ink}>MOTORS</T><T size={22} font="mono" color={C.grey}>VIA MOTOR DRIVER</T></CT>
      <Pic t={t} at={t7.robot} name="proj_robot.png" x={790 - 200} y={760} w={400} out={out} />
      <CT t={t} at={t7.robot + 0.05} cx={790} y={1130} w={420} out={out}><T size={44} color={C.ink}>LINE ROBOT</T></CT>
      <CT t={t} at={t7.same} cx={540} y={1330} w={960} out={out} rot={-1}><T size={74} color={C.mint}>SAME PROJECTS</T><T size={74} color={C.mint}>SAME CODE</T></CT>
    </Sc>
  );
};

/* ================= e08 ================= */
const t8 = {
  title: LS("e08") + 0.15, uno: A("e08", "UNO"), beg: A("e08", "beginner"), fit: A("e08", "directly"),
  esp: A("e08", "ESP32"), v5b: A("e08", "5-volt", 1), shift: A("e08", "divider", 1, "shimmer", 0.09), v33: A("e08", "3.3-volt"),
};
const V8: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e08") - 0.3;
  return (
    <Sc t={t} from={F("e08")} to={NX("e08")}>
      <Head t={t} at={t8.title} text="WHICH MODULES?" />
      <Pic t={t} at={t8.uno} name="board_uno.png" x={40} y={250} w={400} out={out} />
      <Arrow t={t} at={t8.beg} x1={450} y1={440} x2={560} y2={440} color={UC} dur={0.4} />
      <Pic t={t} at={t8.beg} name="part_sensor.png" x={600} y={300} w={300} out={out} />
      <CT t={t} at={t8.beg + 0.1} cx={505} y={385} w={200} out={out}><T size={28} font="mono" color={UC}>5 V</T></CT>
      <Pop t={t} at={t8.fit} x={80} y={660} out={out}><Check size={90} /></Pop>
      <CT t={t} at={t8.fit + 0.1} cx={620} y={685} w={820} out={out}><T size={52} color={EC}>CONNECTS DIRECTLY</T></CT>
      <Pic t={t} at={t8.esp} name="board_esp32.png" x={40} y={800} w={400} out={out} />
      <CT t={t} at={t8.v5b} cx={750} y={820} w={500} out={out}><T size={30} font="mono" color={RED}>5 V OUTPUT</T></CT>
      <Pic t={t} at={t8.v5b} name="part_sensor.png" x={620} y={830} w={260} out={out} />
      <Arrow t={t} at={t8.v5b} x1={620} y1={1010} x2={480} y2={1010} color={RED} dur={0.3} />
      <Pop t={t} at={t8.shift} x={110} y={1130} w={860} h={150} out={out}>
        <Sketch w={860} h={150} color={C.orange} fill="rgba(255,138,61,0.12)" r={22} />
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <T size={50} color={C.orange}>VOLTAGE DIVIDER</T><T size={28} font="mono" color={C.grey}>OR LEVEL SHIFTER</T>
        </div>
      </Pop>
      <CT t={t} at={t8.v33 - 0.5} cx={150} y={1330} w={160} out={out}><T size={44} color={C.grey}>or</T></CT>
      <Pic t={t} at={t8.v33} name="part_sensor.png" x={230} y={1290} w={280} out={out} />
      <CT t={t} at={t8.v33} cx={760} y={1380} w={480} out={out}><T size={34} font="mono" color={EC}>3.3 V VERSION</T></CT>
    </Sc>
  );
};

/* ================= e09 ================= */
const t9 = {
  more: LS("e09") + 0.1, wifi: A("e09", "Wi-Fi", 1, "shimmer", 0.09), weather: A("e09", "weather"), smart: A("e09", "smart"), live: A("e09", "live"),
};
const V9: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e09") - 0.3;
  const o1 = t9.wifi - 0.15;
  return (
    <Sc t={t} from={F("e09")} to={NX("e09")}>
      <Pic t={t} at={t9.more} name="board_esp32.png" x={190} y={430} w={700} out={o1} />
      <CT t={t} at={t9.more + 0.3} cx={540} y={1100} w={1000} out={o1}><T size={110} color={EC}>GOES FURTHER</T></CT>
      <Head t={t} at={t9.wifi} text="WI-FI PROJECTS" size={80} />
      <Pop t={t} at={t9.wifi + 0.1} x={470} y={290} out={out}><IWifi size={90} /></Pop>
      <Pic t={t} at={t9.weather} name="proj_weather.png" x={40} y={380} w={430} out={out} />
      <CT t={t} at={t9.weather + 0.1} cx={760} y={500} w={520} out={out}><T size={50} color={C.ink}>WEATHER STATION</T><T size={22} font="mono" color={C.grey}>READINGS GO ONLINE</T></CT>
      <Pic t={t} at={t9.smart} name="proj_switch.png" x={40} y={810} w={430} out={out} />
      <CT t={t} at={t9.smart + 0.1} cx={760} y={930} w={520} out={out}><T size={50} color={C.ink}>SMART SWITCH</T><T size={22} font="mono" color={C.grey}>CONTROL FROM YOUR PHONE</T></CT>
      <Pic t={t} at={t9.live} name="proj_dash.png" x={40} y={1240} w={430} out={out} />
      <CT t={t} at={t9.live + 0.1} cx={760} y={1360} w={520} out={out}><T size={50} color={C.ink}>WEB DASHBOARD</T><T size={22} font="mono" color={C.grey}>LIVE DATA</T></CT>
    </Sc>
  );
};

/* ================= e10 ================= */
const t10 = {
  bt: A("e10", "Bluetooth", 1, "shimmer", 0.09), car: A("e10", "phone-controlled"), sens: A("e10", "sensor"), data: A("e10", "data"), phone: A("e10", "phone", 1),
  no: A("e10", "No", 1, "tick", 0.14),
};
const V10: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e10") - 0.3;
  return (
    <Sc t={t} from={F("e10")} to={NX("e10")}>
      <Head t={t} at={t10.bt} text="BLUETOOTH PROJECTS" size={70} />
      <Pop t={t} at={t10.bt + 0.1} x={470} y={290} out={out}><IBt size={90} /></Pop>
      <Pic t={t} at={t10.car} name="proj_btcar.png" x={140} y={310} w={800} out={out} />
      <CT t={t} at={t10.car + 0.1} cx={540} y={980} w={1000} out={out}><T size={52} color={C.ink}>PHONE-CONTROLLED CAR</T></CT>
      <Pic t={t} at={t10.sens} name="part_sensor.png" x={40} y={1050} w={300} out={out} />
      <Arrow t={t} at={t10.data} x1={350} y1={1200} x2={600} y2={1200} color={BLUE} dur={0.5} />
      <CT t={t} at={t10.data} cx={475} y={1130} w={240} out={out}><T size={30} font="mono" color={BLUE}>DATA</T></CT>
      <Pop t={t} at={t10.phone} x={650} y={1030} out={out}><IPhone size={360} /></Pop>
      <CT t={t} at={t10.sens + 0.1} cx={190} y={1320} w={400} out={out}><T size={36} color={C.ink}>SENSOR → PHONE</T></CT>
      <CT t={t} at={t10.no} cx={540} y={1480} w={1000} out={out} rot={-1}><T size={68} color={C.mint}>NO EXTRA MODULE</T></CT>
    </Sc>
  );
};

/* ================= e11 ================= */
const t11 = {
  basic: A("e11", "basic"), either: A("e11", "either"), works: A("e11", "works", 1, "shimmer", 0.08),
  wl: A("e11", "wireless"), one: A("e11", "one", 1, "shimmer", 0.1),
};
const V11: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("e11") - 0.2;
  const dim = eo(prog(t, t11.wl, t11.wl + 0.5)) * 0.65;
  return (
    <Sc t={t} from={F("e11")} to={NX("e11")}>
      <Head t={t} at={t11.basic - 0.4} text="WHICH ONE?" />
      <CT t={t} at={t11.basic} cx={540} y={340} w={900} out={out}><T size={62} color={UC}>BASIC PROJECTS</T></CT>
      <Pic t={t} at={LS("e11") + 0.2} name="board_uno.png" x={190} y={370} w={500} out={out} />
      <Pop t={t} at={t11.either} x={720} y={560} out={out}><Check size={100} /></Pop>
      <div style={{ position: "absolute", left: 190, top: 370, width: 500, height: 500, background: C.bg, opacity: dim }} />
      <CT t={t} at={t11.wl} cx={540} y={900} w={900} out={out}><T size={62} color={EC}>WIRELESS</T></CT>
      <Pic t={t} at={LS("e11") + 0.3} name="board_esp32.png" x={190} y={930} w={500} out={out} />
      <Pop t={t} at={t11.works} x={720} y={1130} out={out}><Check size={100} /></Pop>
      <Pop t={t} at={t11.wl + 0.2} x={810} y={940} out={out}><IWifi size={100} /></Pop>
      <Pop t={t} at={t11.wl + 0.35} x={810} y={1060} out={out}><IBt size={90} /></Pop>
      <CT t={t} at={t11.one} cx={540} y={1450} w={1000} out={out} rot={-1}><T size={72} color={C.orange}>ALL ON ONE BOARD</T></CT>
    </Sc>
  );
};

/* ================= e12 ================= */
Q(K("e12", "Subscribe"), "shimmer", 0.1, 1.6);
const V12: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("e12")} to={NX("e12") + 3}>
    <Pop t={t} at={K("e12", "Subscribe")} x={0} y={1000} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={140} color={C.copper}>SUBSCRIBE</T></div></Pop>
    <Pop t={t} at={K("e12", "technology")} x={0} y={1190} w={W} dy={10}><div style={{ textAlign: "center" }}><T size={32} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>TECHNOLOGY EXPLAINED SIMPLY</T></div></Pop>
  </Sc>
);

void clamp;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} /><V10 t={t} /><V11 t={t} /><V12 t={t} />
  </>
);
