import React from "react";
import { C, H, K, LS, NX, Q, W, clamp, eo, prog } from "./common";
import { Arrow, Pic, Pop, Sc, Sketch, T } from "./Parts";

/* Arduino vs Raspberry Pi reel (1080x1920). Every picture lands on a spoken word: K(line, word, nth) from words.json (real Whisper times), minus 0.15 s. */
const F = (id: string) => LS(id) - 0.25;
const RED = "#FF6B6B";
const BLUE = "#9AD0FF";
const UC = C.copper; // UNO colour
const EC = C.mint; // ESP32 colour
const A = (id: string, w: string, n = 1, snd: string | null = "pi_pop", vol = 0.13) => {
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

const IMic: React.FC<{ size?: number }> = ({ size = 160 }) => (
  <Svg size={size}>
    <rect x={55} y={14} width={40} height={72} rx={20} fill="rgba(124,255,178,0.2)" stroke={EC} strokeWidth={8} />
    <path d="M36 72 Q36 112 75 112 Q114 112 114 72 M75 112 V136 M52 136 H98" stroke={EC} strokeWidth={8} />
  </Svg>
);
const IMotion: React.FC<{ size?: number }> = ({ size = 160 }) => (
  <Svg size={size}>
    <rect x={44} y={44} width={62} height={62} rx={10} fill="rgba(227,176,75,0.2)" stroke={UC} strokeWidth={8} />
    <path d="M75 36 V8 M64 20 L75 8 L86 20 M75 114 V142 M64 130 L75 142 L86 130 M36 75 H8 M20 64 L8 75 L20 86 M114 75 H142 M130 64 L142 75 L130 86" stroke={UC} strokeWidth={7} />
  </Svg>
);
const IPattern: React.FC<{ size?: number }> = ({ size = 160 }) => (
  <Svg size={size}>
    <g fill={BLUE}>{[[20, 110], [45, 80], [70, 95], [95, 50], [120, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} />)}</g>
    <path d="M20 110 L45 80 L70 95 L95 50 L120 30" stroke={BLUE} strokeWidth={6} />
  </Svg>
);
const IHand: React.FC<{ size?: number }> = ({ size = 160 }) => (
  <Svg size={size}>
    <path d="M52 124 V62 Q52 52 62 52 Q72 52 72 62 V30 Q72 20 82 20 Q92 20 92 30 V56 Q92 46 102 46 Q112 46 112 56 V124" fill="rgba(240,239,237,0.07)" stroke={C.ink} strokeWidth={7} />
    <path d="M20 40 Q10 75 20 110 M130 40 Q140 75 130 110" stroke={C.orange} strokeWidth={7} />
  </Svg>
);
const ILock: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <Svg size={size}>
    <rect x={32} y={64} width={86} height={66} rx={12} fill="rgba(124,255,178,0.2)" stroke={EC} strokeWidth={8} />
    <path d="M50 64 V46 Q50 22 75 22 Q100 22 100 46 V64" stroke={EC} strokeWidth={8} />
    <circle cx={75} cy={98} r={8} fill={EC} />
  </Svg>
);

/* ---------- vertical layout helpers (1080x1920; safe zone x 60..1020, y 210..1600) ---------- */
const CT: React.FC<{ t: number; at: number; cx: number; y: number; w?: number; out?: number; rot?: number; children: React.ReactNode }> = ({ t, at, cx, y, w = 900, out, rot = 0, children }) => (
  <Pop t={t} at={at} x={cx - w / 2} y={y} w={w} out={out} rot={rot} dy={14}><div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div></Pop>
);
const Chip: React.FC<{ text: string; color?: string; size?: number }> = ({ text, color = C.grey, size = 28 }) => (
  <T size={size} font="mono" color={color} style={{ letterSpacing: 2, border: `3px dashed ${color}`, padding: "7px 16px", borderRadius: 10, whiteSpace: "nowrap" }}>{text}</T>
);
const Head: React.FC<{ t: number; at: number; text: string; color?: string; size?: number; y?: number; out?: number }> = ({ t, at, text, color = C.ink, size = 84, y = 215, out }) => (
  <CT t={t} at={at} cx={W / 2} y={y} w={W} rot={-1} out={out}><T size={size} color={color}>{text}</T></CT>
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

const PC = C.mint; // Pi colour (green)
const AC = C.copper; // Arduino colour
const card = (w: number, h: number, color: string) => <Sketch w={w} h={h} color={color} fill="rgba(240,239,237,0.05)" r={26} />;
const Tx: React.FC<{ t: number; at: number; cx: number; y: number; w?: number; text: string; color?: string; size?: number; out: number; sub?: string }> = ({ t, at, cx, y, w = 900, text, color = C.ink, size = 56, out, sub }) => (
  <CT t={t} at={at} cx={cx} y={y} w={w} out={out}><T size={size} color={color}>{text}</T>{sub && <T size={26} font="mono" color={C.grey} style={{ marginTop: 6 }}>{sub}</T>}</CT>
);

/* ================= r01 ================= */
const r1 = { ard: LS("r01") + 0.05, pi: A("r01", "Raspberry", 1, "pi_whoosh", 0.1), uno: A("r01", "Arduino", 1), mcu: A("r01", "microcontroller", 1, "pi_chime", 0.1), sbc: A("r01", "Raspberry", 2), comp: A("r01", "computer", 1, "pi_chime", 0.1) };
const V1: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r01") - 0.3;
  return (
    <Sc t={t} from={0.5} to={NX("r01")}>
      <Head t={t} at={r1.ard} text="ARDUINO" size={100} color={AC} y={215} />
      <Head t={t} at={r1.pi} text="OR RASPBERRY PI?" size={90} color={PC} y={330} />
      <Pic t={t} at={r1.uno} name="board_uno.png" x={250} y={470} w={580} out={out} rot={-2} />
      <Tx t={t} at={r1.mcu} cx={540} y={1010} text="MICROCONTROLLER" color={AC} size={66} out={out} />
      <Pic t={t} at={r1.sbc} name="board_sbc.png" x={250} y={1030} w={580} out={out} rot={2} />
      <Tx t={t} at={r1.comp} cx={540} y={1590} text="SMALL COMPUTER" color={PC} size={66} out={out} />
    </Sc>
  );
};

/* ================= r02 ================= */
const r2 = { one: A("r02", "one"), no: A("r02", "no", 1, "pi_click", 0.12), full: A("r02", "full"), linux: A("r02", "Linux"), many: A("r02", "many", 1, "pi_click", 0.12), pi: A("r02", "Raspberry") };
const V2: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r02") - 0.3;
  return (
    <Sc t={t} from={F("r02")} to={NX("r02")}>
      <Pic t={t} at={LS("r02") + 0.3} name="board_uno.png" x={30} y={300} w={460} out={out} />
      <Tx t={t} at={r2.one} cx={760} y={430} w={520} text="ONE PROGRAM" color={AC} size={62} out={out} />
      <Tx t={t} at={r2.no} cx={760} y={540} w={520} text="NO OPERATING SYSTEM" color={C.grey} size={38} out={out} />
      <Pic t={t} at={r2.pi} name="board_sbc.png" x={30} y={880} w={460} out={out} />
      <Tx t={t} at={r2.full} cx={760} y={930} w={520} text="FULL OPERATING SYSTEM" color={PC} size={46} out={out} />
      <Tx t={t} at={r2.linux} cx={760} y={1060} w={520} text="LINUX" color={C.ink} size={90} out={out} />
      <Tx t={t} at={r2.many} cx={760} y={1190} w={520} text="MANY PROGRAMS AT ONCE" color={PC} size={42} out={out} />
    </Sc>
  );
};

/* ================= r03 ================= */
const r3 = { head: A("r03", "changes", 1, "pi_whoosh", 0.1), speed: A("r03", "speed"), mem: A("r03", "memory"), tim: A("r03", "timing"), best: A("r03", "best"), look: A("r03", "look", 1, "pi_chime", 0.1) };
const V3: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r03") - 0.3;
  const Row3: React.FC<{ at: number; y: number; text: string; color: string }> = ({ at, y, text, color }) => (
    <Pop t={t} at={at} x={120} y={y} w={840} h={140} out={out}>{card(840, 140, color)}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={68} color={color}>{text}</T></div></Pop>
  );
  return (
    <Sc t={t} from={F("r03")} to={NX("r03")}>
      <Head t={t} at={LS("r03") + 0.2} text="ONE DIFFERENCE" size={92} y={215} />
      <Head t={t} at={r3.head} text="CHANGES EVERYTHING" size={84} y={330} color={C.orange} />
      <Row3 at={r3.speed} y={540} text="SPEED" color={AC} />
      <Row3 at={r3.mem} y={720} text="MEMORY" color={PC} />
      <Row3 at={r3.tim} y={900} text="TIMING" color={C.orange} />
      <Row3 at={r3.best} y={1080} text="WHAT IT IS BEST AT" color={BLUE} />
      <Tx t={t} at={r3.look} cx={540} y={1330} w={960} text="LET'S LOOK AT BOTH" color={C.ink} size={70} out={out} />
    </Sc>
  );
};

/* ================= r04 ================= */
const r4 = { head: A("r04", "Arduino", 1, "pi_whoosh", 0.1), b8: A("r04", "8"), m16: A("r04", "16"), r2: A("r04", "2"), wr: A("r04", "write"), up: A("r04", "upload"), run: A("r04", "runs"), mom: A("r04", "moment", 1, "pi_chime", 0.1) };
const V4: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r04") - 0.3;
  return (
    <Sc t={t} from={F("r04")} to={NX("r04")}>
      <Head t={t} at={LS("r04") + 0.2} text="ARDUINO UNO R3" size={86} color={AC} y={215} />
      <Pic t={t} at={r4.head} name="board_uno.png" x={190} y={290} w={700} out={out} />
      <CT t={t} at={r4.b8} cx={190} y={870} w={320} out={out}><Chip text="8-BIT CHIP" color={AC} size={30} /></CT>
      <CT t={t} at={r4.m16} cx={540} y={870} w={320} out={out}><Chip text="16 MHz" color={AC} size={30} /></CT>
      <CT t={t} at={r4.r2} cx={890} y={870} w={320} out={out}><Chip text="2 KB RAM" color={AC} size={30} /></CT>
      <Pop t={t} at={r4.wr} x={70} y={1050} w={280} h={130} out={out}>{card(280, 130, C.ink)}<div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={50} color={C.ink}>WRITE</T></div></Pop>
      <Pop t={t} at={r4.up} x={400} y={1050} w={280} h={130} out={out}>{card(280, 130, C.ink)}<div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={50} color={C.ink}>UPLOAD</T></div></Pop>
      <Pop t={t} at={r4.run} x={730} y={1050} w={280} h={130} out={out}>{card(280, 130, PC)}<div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={50} color={PC}>RUNS</T></div></Pop>
      <Arrow t={t} at={r4.up} x1={355} y1={1115} x2={395} y2={1115} color={C.grey} dur={0.25} />
      <Arrow t={t} at={r4.run} x1={685} y1={1115} x2={725} y2={1115} color={C.grey} dur={0.25} />
      <Tx t={t} at={r4.mom} cx={540} y={1320} w={960} text="STARTS ALMOST INSTANTLY" color={PC} size={60} out={out} />
    </Sc>
  );
};

/* ================= r05 ================= */
const r5 = { head: LS("r05") + 0.2, d14: A("r05", "14"), a6: A("r05", "6"), c10: A("r05", "10"), reads: A("r05", "reads"), sw: A("r05", "switches"), time: A("r05", "right", 1, "pi_chime", 0.1), v5: A("r05", "5"), low: A("r05", "little", 1, "pi_chime", 0.1) };
const V5: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r05") - 0.3;
  return (
    <Sc t={t} from={F("r05")} to={NX("r05")}>
      <Head t={t} at={r5.head} text="BUILT FOR HARDWARE" size={80} color={AC} y={215} />
      <Pic t={t} at={LS("r05") + 0.8} name="board_uno.png" x={20} y={330} w={420} out={out} />
      <CT t={t} at={r5.d14} cx={740} y={420} w={560} out={out}><T size={54} color={AC}>14 DIGITAL PINS</T></CT>
      <CT t={t} at={r5.a6} cx={740} y={520} w={560} out={out}><T size={54} color={AC}>6 ANALOG PINS</T></CT>
      <CT t={t} at={r5.c10} cx={740} y={620} w={560} out={out}><T size={54} color={AC}>10-BIT CONVERTER</T></CT>
      <Pic t={t} at={r5.reads} name="part_sensor.png" x={40} y={820} w={300} out={out} />
      <Tx t={t} at={r5.reads + 0.1} cx={190} y={1100} w={340} text="READS SENSORS" color={C.ink} size={38} out={out} sub="DIRECTLY" />
      <Pic t={t} at={r5.sw} name="part_driver.png" x={390} y={820} w={300} out={out} />
      <Tx t={t} at={r5.sw + 0.1} cx={540} y={1100} w={340} text="SWITCHES OUTPUTS" color={C.ink} size={38} out={out} />
      <Pop t={t} at={r5.time} x={810} y={880} out={out}><Check size={120} /></Pop>
      <Tx t={t} at={r5.time + 0.1} cx={880} y={1040} w={280} text="AT THE RIGHT TIME" color={PC} size={34} out={out} />
      <CT t={t} at={r5.v5} cx={290} y={1350} w={500} out={out}><Chip text="5 V LOGIC" color={AC} size={36} /></CT>
      <CT t={t} at={r5.low} cx={790} y={1350} w={500} out={out}><Chip text="LOW POWER" color={PC} size={36} /></CT>
    </Sc>
  );
};

/* ================= r06 ================= */
const r6 = { head: A("r06", "Raspberry", 1, "pi_whoosh", 0.1), quad: A("r06", "quad"), g24: A("r06", "2"), ram: A("r06", "16"), linux: A("r06", "Linux", 1, "pi_chime", 0.1), hdmi: A("r06", "HDMI"), usb: A("r06", "USB"), wifi: A("r06", "Fi"), bt: A("r06", "Bluetooth") };
const V6: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r06") - 0.3;
  return (
    <Sc t={t} from={F("r06")} to={NX("r06")}>
      <Head t={t} at={LS("r06") + 0.2} text="RASPBERRY PI 5" size={86} color={PC} y={215} />
      <Pic t={t} at={r6.head} name="board_sbc.png" x={190} y={290} w={700} out={out} />
      <CT t={t} at={r6.quad} cx={290} y={860} w={540} out={out}><Chip text="64-BIT QUAD-CORE" color={PC} size={28} /></CT>
      <CT t={t} at={r6.g24} cx={790} y={860} w={460} out={out}><Chip text="2.4 GHz" color={PC} size={28} /></CT>
      <CT t={t} at={r6.ram} cx={540} y={950} w={960} out={out}><Chip text="UP TO 16 GB RAM" color={PC} size={34} /></CT>
      <CT t={t} at={r6.linux} cx={540} y={1060} w={960} out={out}><T size={80} color={C.ink}>RUNS LINUX</T></CT>
      <CT t={t} at={r6.hdmi} cx={290} y={1230} w={440} out={out}><Chip text="HDMI" color={C.grey} size={34} /></CT>
      <CT t={t} at={r6.usb} cx={790} y={1230} w={440} out={out}><Chip text="USB" color={C.grey} size={34} /></CT>
      <CT t={t} at={r6.wifi} cx={290} y={1330} w={440} out={out}><Chip text="WI-FI" color={PC} size={34} /></CT>
      <CT t={t} at={r6.bt} cx={790} y={1330} w={440} out={out}><Chip text="BLUETOOTH" color={BLUE} size={34} /></CT>
    </Sc>
  );
};

/* ================= r07 ================= */
const r7 = { head: A("r07", "limits", 1, "pi_whoosh", 0.1), an: A("r07", "analog", 1, "pi_buzz", 0.1), chip: A("r07", "chip"), v33: A("r07", "3", 1, "pi_buzz", 0.1), tol: A("r07", "tolerant"), tim: A("r07", "timing", 1, "pi_buzz", 0.1), delay: A("r07", "delay"), pow: A("r07", "power", 1, "pi_buzz", 0.1), shut: A("r07", "shut", 1, "pi_buzz", 0.1) };
const V7: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r07") - 0.3;
  const R: React.FC<{ at: number; at2?: number; y: number; text: string; sub?: string }> = ({ at, at2, y, text, sub }) => (
    <>
      <Pop t={t} at={at} x={70} y={y} w={940} h={200} out={out}>{card(940, 200, RED)}
        <div style={{ position: "absolute", left: 30, top: 30, display: "flex", alignItems: "flex-start", gap: 26 }}>
          <Cross size={90} /><div style={{ paddingTop: 14 }}><T size={50} color={C.ink}>{text}</T></div>
        </div></Pop>
      {sub && <Pop t={t} at={at2 ?? at} x={146} y={y + 130} w={800} out={out}><T size={30} font="mono" color={RED}>{sub}</T></Pop>}
    </>
  );
  return (
    <Sc t={t} from={F("r07")} to={NX("r07")}>
      <Head t={t} at={r7.head} text="BUT IT HAS LIMITS" size={84} color={RED} y={215} />
      <R at={r7.an} at2={r7.chip} y={340} text="NO ANALOG INPUTS" sub="NEEDS AN EXTRA CHIP" />
      <R at={r7.v33} at2={r7.tol} y={580} text="3.3 V PINS" sub="NOT 5 V TOLERANT" />
      <R at={r7.tim} at2={r7.delay - 0.3} y={820} text="TIMING NOT GUARANTEED" sub="LINUX CAN DELAY TASKS" />
      <R at={r7.pow} y={1060} text="NEEDS A PROPER POWER SUPPLY" />
      <R at={r7.shut} y={1300} text="SHUT DOWN PROPERLY" />
    </Sc>
  );
};

/* ================= r08 ================= */
const r8 = { head: LS("r08") + 0.1, ard: A("r08", "Arduino"), s1: A("r08", "simple"), s2: A("r08", "instant"), s3: A("r08", "precise"), pi: A("r08", "Pi", 1, "pi_whoosh", 0.1), p1: A("r08", "powerful"), p2: A("r08", "flexible"), p3: A("r08", "connected") };
const V8: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r08") - 0.3;
  const W3: React.FC<{ at: number; cx: number; y: number; text: string; color: string }> = ({ at, cx, y, text, color }) => (
    <Pop t={t} at={at} x={cx - 230} y={y} w={460} h={120} out={out}>{card(460, 120, color)}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={52} color={color}>{text}</T></div></Pop>
  );
  return (
    <Sc t={t} from={F("r08")} to={NX("r08")}>
      <Head t={t} at={r8.head} text="IN SHORT" size={90} y={215} />
      <Pic t={t} at={r8.ard} name="board_uno.png" x={90} y={330} w={400} out={out} />
      <Pic t={t} at={r8.pi} name="board_sbc.png" x={590} y={330} w={400} out={out} />
      <Tx t={t} at={r8.ard} cx={290} y={790} w={460} text="ARDUINO" color={AC} size={62} out={out} />
      <Tx t={t} at={r8.pi} cx={790} y={790} w={460} text="RASPBERRY PI" color={PC} size={54} out={out} />
      <W3 at={r8.s1} cx={290} y={930} text="SIMPLE" color={AC} />
      <W3 at={r8.s2} cx={290} y={1080} text="INSTANT" color={AC} />
      <W3 at={r8.s3} cx={290} y={1230} text="PRECISE" color={AC} />
      <W3 at={r8.p1} cx={790} y={930} text="POWERFUL" color={PC} />
      <W3 at={r8.p2} cx={790} y={1080} text="FLEXIBLE" color={PC} />
      <W3 at={r8.p3} cx={790} y={1230} text="CONNECTED" color={PC} />
    </Sc>
  );
};

/* ================= r09 ================= */
const r9 = { ard: A("r09", "Arduino", 1, "pi_whoosh", 0.1), rd: A("r09", "reading"), dr: A("r09", "driving"), one: A("r09", "running"), pi: A("r09", "Raspberry", 1, "pi_whoosh", 0.1), sc: A("r09", "screens"), cam: A("r09", "cameras"), net: A("r09", "networking"), ai: A("r09", "AI") };
const V9: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r09") - 0.3;
  return (
    <Sc t={t} from={F("r09")} to={NX("r09")}>
      <Head t={t} at={LS("r09") + 0.1} text="WHEN TO USE WHAT" size={80} y={215} />
      <CT t={t} at={r9.ard} cx={540} y={360} w={960} out={out}><T size={70} color={AC}>ARDUINO = CONTROL</T></CT>
      <CT t={t} at={r9.rd} cx={540} y={470} w={960} out={out}><Chip text="READING SENSORS" color={AC} size={36} /></CT>
      <CT t={t} at={r9.dr} cx={540} y={570} w={960} out={out}><Chip text="DRIVING MOTORS" color={AC} size={36} /></CT>
      <CT t={t} at={r9.one} cx={540} y={670} w={960} out={out}><Chip text="ONE TASK, RELIABLY" color={AC} size={36} /></CT>
      <CT t={t} at={r9.pi} cx={540} y={880} w={960} out={out}><T size={70} color={PC}>RASPBERRY PI = COMPUTING</T></CT>
      <CT t={t} at={r9.sc} cx={290} y={1000} w={480} out={out}><Chip text="SCREENS" color={PC} size={36} /></CT>
      <CT t={t} at={r9.cam} cx={790} y={1000} w={480} out={out}><Chip text="CAMERAS" color={PC} size={36} /></CT>
      <CT t={t} at={r9.net} cx={290} y={1110} w={480} out={out}><Chip text="NETWORKING" color={PC} size={36} /></CT>
      <CT t={t} at={r9.ai} cx={790} y={1110} w={480} out={out}><Chip text="AI" color={PC} size={36} /></CT>
    </Sc>
  );
};

/* ================= r10 ================= */
const r10 = { ard: A("r10", "Arduino", 1, "pi_whoosh", 0.1), line: A("r10", "line"), plant: A("r10", "plant"), temp: A("r10", "temperature"), pi: A("r10", "Raspberry", 1, "pi_whoosh", 0.1), cam: A("r10", "security"), srv: A("r10", "home"), ai: A("r10", "recognizes") };
const V10: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r10") - 0.3;
  const P: React.FC<{ at: number; x: number; y: number; name: string; label: string }> = ({ at, x, y, name, label }) => (
    <>
      <Pic t={t} at={at} name={name} x={x} y={y} w={320} out={out} />
      <CT t={t} at={at + 0.1} cx={x + 160} y={y + 300} w={330} out={out}><T size={32} font="mono" color={C.ink} style={{ textAlign: "center" }}>{label}</T></CT>
    </>
  );
  return (
    <Sc t={t} from={F("r10")} to={NX("r10")}>
      <CT t={t} at={r10.ard} cx={540} y={225} w={960} out={out}><T size={70} color={AC}>ARDUINO PROJECTS</T></CT>
      <P at={r10.line} x={30} y={330} name="proj_robot.png" label="LINE-FOLLOWING ROBOT" />
      <P at={r10.plant} x={380} y={330} name="plant_water.png" label="PLANT WATERING" />
      <P at={r10.temp} x={730} y={330} name="temp_display.png" label="TEMPERATURE DISPLAY" />
      <CT t={t} at={r10.pi} cx={540} y={850} w={960} out={out}><T size={70} color={PC}>RASPBERRY PI PROJECTS</T></CT>
      <P at={r10.cam} x={30} y={950} name="sec_cam.png" label="SECURITY CAMERA" />
      <P at={r10.srv} x={380} y={950} name="web_server.png" label="HOME WEB SERVER" />
      <P at={r10.ai} x={730} y={950} name="camera_person.png" label="AI OBJECT RECOGNITION" />
    </Sc>
  );
};

/* ================= r11 ================= */
const r11 = { both: A("r11", "both", 1, "pi_chime", 0.1), robot: A("r11", "robot"), brain: A("r11", "brain"), mot: A("r11", "motors"), usb: A("r11", "USB", 1, "pi_click", 0.12) };
const V11: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("r11") - 0.3;
  return (
    <Sc t={t} from={F("r11")} to={NX("r11")}>
      <Head t={t} at={r11.both - 0.1} text="USE BOTH" size={100} y={215} color={C.orange} />
      <Pic t={t} at={r11.robot} name="combo_robot.png" x={90} y={330} w={900} out={out} />
      <CT t={t} at={r11.brain} cx={540} y={1130} w={960} out={out}><T size={64} color={PC}>RASPBERRY PI = THE BRAIN</T></CT>
      <CT t={t} at={r11.mot} cx={540} y={1250} w={960} out={out}><T size={52} color={AC}>ARDUINO = MOTORS + SENSORS</T></CT>
      <CT t={t} at={r11.usb} cx={540} y={1400} w={960} out={out}><Chip text="CONNECTED BY A USB CABLE" color={C.grey} size={34} /></CT>
    </Sc>
  );
};

/* ================= r12 ================= */
Q(K("r12", "Subscribe"), "pi_chime", 0.1, 1.6);
const V12: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("r12")} to={NX("r12") + 3}>
    <Pop t={t} at={K("r12", "Subscribe")} x={0} y={1000} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={140} color={C.copper}>SUBSCRIBE</T></div></Pop>
    <Pop t={t} at={K("r12", "technology")} x={0} y={1190} w={W} dy={10}><div style={{ textAlign: "center" }}><T size={32} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>TECHNOLOGY EXPLAINED SIMPLY</T></div></Pop>
  </Sc>
);

void clamp; void H; void eo; void prog; void IBt; void IWifi; void IServo; void IPhone; void IMic; void IMotion; void IPattern; void IHand; void ILock; void Heads; void Row; void V;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} /><V10 t={t} /><V11 t={t} /><V12 t={t} />
  </>
);
