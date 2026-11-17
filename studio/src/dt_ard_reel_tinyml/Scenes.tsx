import React from "react";
import { C, H, K, LS, NX, Q, W, clamp, eo, prog } from "./common";
import { Arrow, Pic, Pop, Sc, Sketch, T } from "./Parts";

/* TinyML reel (1080x1920). Every picture lands on a spoken word: K(line, word, nth) from words.json (real Whisper times), minus 0.15 s. */
const F = (id: string) => LS(id) - 0.25;
const RED = "#FF6B6B";
const BLUE = "#9AD0FF";
const UC = C.copper; // UNO colour
const EC = C.mint; // ESP32 colour
const A = (id: string, w: string, n = 1, snd: string | null = "tm_pop", vol = 0.13) => {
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

/* ================= t01 ================= */
const t1 = { q: LS("t01") + 0.1, chip: A("t01", "chip"), net: A("t01", "internet"), yes: A("t01", "Yes", 1, "tm_chime", 0.12), tiny: A("t01", "TinyML", 1, "tm_powerup", 0.1),
  small: A("t01", "small"), mem: A("t01", "memory"), proc: A("t01", "processing") };
const V1: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t01") - 0.3;
  return (
    <Sc t={t} from={0.5} to={NX("t01")}>
      <Head t={t} at={t1.q} text="CAN A TINY CHIP" size={88} y={215} out={t1.tiny - 0.2} />
      <Head t={t} at={t1.q + 0.2} text="RUN AI?" size={110} y={310} color={EC} out={t1.tiny - 0.2} />
      <Pic t={t} at={t1.chip} name="chip_ai.png" x={190} y={450} w={700} out={t1.tiny - 0.2} />
      <Pop t={t} at={t1.net} x={150} y={1130} out={t1.tiny - 0.2}><IWifi size={130} color={C.grey} /></Pop>
      <Pop t={t} at={t1.net + 0.25} x={175} y={1115} out={t1.tiny - 0.2}><Cross size={90} /></Pop>
      <CT t={t} at={t1.net + 0.1} cx={640} y={1160} w={640} out={t1.tiny - 0.2}><T size={52} color={C.ink}>NO INTERNET</T></CT>
      <CT t={t} at={t1.yes} cx={540} y={1330} w={600} out={t1.tiny - 0.2} rot={-3}><T size={130} color={EC}>YES</T></CT>
    </Sc>
  );
};
const V1b: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t01") - 0.3;
  return (
    <Sc t={t} from={t1.tiny - 0.1} to={NX("t01")}>
      <Pic t={t} at={t1.tiny} name="chip_ai.png" x={290} y={260} w={500} out={out} />
      <Pop t={t} at={t1.tiny} x={0} y={760} w={W} out={out}><div style={{ textAlign: "center" }}><T size={190} color={EC}>TinyML</T></div></Pop>
      <CT t={t} at={t1.small} cx={540} y={1010} w={960} out={out}><T size={54} color={C.ink}>SMALL MACHINE LEARNING MODELS</T></CT>
      <CT t={t} at={t1.mem} cx={290} y={1150} w={500} out={out}><Chip text="LIMITED MEMORY" color={UC} size={30} /></CT>
      <CT t={t} at={t1.proc} cx={790} y={1150} w={500} out={out}><Chip text="LIMITED POWER" color={UC} size={30} /></CT>
    </Sc>
  );
};

/* ================= t02 ================= */
const t2 = { head: LS("t02") + 0.1, comp: A("t02", "powerful"), send: A("t02", "sends", 1, "tm_blips", 0.1), back: A("t02", "back"), tiny: A("t02", "TinyML", 1, "tm_powerup", 0.1), model: A("t02", "model"), micro: A("t02", "microcontroller") };
const V2: React.FC<{ t: number }> = ({ t }) => {
  const outCloud = t2.tiny - 0.25;
  const out = NX("t02") - 0.3;
  return (
    <Sc t={t} from={F("t02")} to={NX("t02")}>
      <Head t={t} at={t2.head} text="NORMAL AI" y={215} out={outCloud} />
      <Pic t={t} at={t2.comp} name="cloud_server.png" x={240} y={330} w={600} out={outCloud} />
      <CT t={t} at={t2.comp + 0.1} cx={540} y={880} w={900} out={outCloud}><T size={44} font="mono" color={C.grey}>CLOUD SERVERS</T></CT>
      {t < outCloud && <Arrow t={t} at={t2.send} x1={400} y1={1260} x2={400} y2={960} color={BLUE} dur={0.5} />}
      <CT t={t} at={t2.send + 0.1} cx={230} y={1090} w={260} out={outCloud}><T size={32} font="mono" color={BLUE}>DATA</T></CT>
      {t < outCloud && <Arrow t={t} at={t2.back} x1={680} y1={960} x2={680} y2={1260} color={EC} dur={0.5} />}
      <CT t={t} at={t2.back + 0.1} cx={850} y={1090} w={260} out={outCloud}><T size={32} font="mono" color={EC}>RESULT</T></CT>
      <Pic t={t} at={t2.comp} name="board_esp32.png" x={320} y={1180} w={440} out={out} />
      <Head t={t} at={t2.tiny} text="TinyML" color={EC} y={215} size={110} />
      <Pic t={t} at={t2.model} name="chip_ai.png" x={240} y={350} w={600} out={out} />
      <Arrow t={t} at={t2.micro} x1={540} y1={880} x2={540} y2={1230} color={EC} dur={0.5} />
      <CT t={t} at={t2.micro} cx={540} y={1560} w={960} out={out}><T size={46} color={EC}>MODEL RUNS ON THE CHIP</T></CT>
    </Sc>
  );
};

/* ================= t03 ================= */
const t3 = { listen: A("t03", "listen"), move: A("t03", "movement"), pat: A("t03", "patterns"), quick: A("t03", "quickly", 1, "tm_chime", 0.1), off: A("t03", "offline", 1, "tm_chime", 0.1), pow: A("t03", "power", 1, "tm_chime", 0.1), data: A("t03", "data", 2, "tm_chime", 0.1) };
const BenefitRow: React.FC<{ t: number; at: number; y: number; text: string; icon?: React.ReactNode; out: number }> = ({ t, at, y, text, icon, out }) => (
  <Pop t={t} at={at} x={90} y={y} w={900} h={130} out={out}>
    <Sketch w={900} h={130} color={EC} fill="rgba(124,255,178,0.07)" r={26} />
    <div style={{ position: "absolute", left: 40, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 28 }}>
      {icon ?? <Check size={76} />}<T size={58} color={C.ink}>{text}</T>
    </div>
  </Pop>
);
const V3: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t03") - 0.3;
  return (
    <Sc t={t} from={F("t03")} to={NX("t03")}>
      <Head t={t} at={LS("t03") + 0.1} text="IT CAN..." y={215} />
      <Pop t={t} at={t3.listen} x={110} y={340} out={out}><IMic size={200} /></Pop>
      <CT t={t} at={t3.listen + 0.1} cx={210} y={560} w={300} out={out}><T size={44} color={EC}>LISTEN</T></CT>
      <Pop t={t} at={t3.move} x={440} y={340} out={out}><IMotion size={200} /></Pop>
      <CT t={t} at={t3.move + 0.1} cx={540} y={560} w={300} out={out}><T size={44} color={UC}>DETECT MOVEMENT</T></CT>
      <Pop t={t} at={t3.pat} x={770} y={340} out={out}><IPattern size={200} /></Pop>
      <CT t={t} at={t3.pat + 0.1} cx={870} y={560} w={300} out={out}><T size={44} color={BLUE}>SPOT PATTERNS</T></CT>
      <BenefitRow t={t} at={t3.quick} y={760} text="FAST RESPONSE" out={out} />
      <BenefitRow t={t} at={t3.off} y={920} text="WORKS OFFLINE" out={out} />
      <BenefitRow t={t} at={t3.pow} y={1080} text="LOW POWER" out={out} />
      <BenefitRow t={t} at={t3.data} y={1240} text="DATA STAYS ON DEVICE" icon={<ILock size={80} />} out={out} />
    </Sc>
  );
};

/* ================= t04 ================= */
const t4 = { limit: A("t04", "limit"), mem: A("t04", "memory"), ten: A("t04", "10"), ppl: A("t04", "people"), more: A("t04", "much") };
const V4: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t04") - 0.3;
  return (
    <Sc t={t} from={F("t04")} to={NX("t04")}>
      <Head t={t} at={t4.limit} text="THE LIMIT: MEMORY" size={80} />
      <CT t={t} at={t4.ten - 0.3} cx={540} y={480} w={900} out={out}><T size={50} color={EC}>SIMPLE MODEL</T></CT>
      <Pop t={t} at={t4.ten} x={90} y={570} w={120} h={90} out={out}><Sketch w={120} h={90} color={EC} fill="rgba(124,255,178,0.45)" r={14} /></Pop>
      <CT t={t} at={t4.ten} cx={560} y={585} w={600} out={out}><T size={60} color={EC}>~10 KB</T></CT>
      <Pic t={t} at={t4.ppl} name="camera_person.png" x={60} y={800} w={440} out={out} />
      <CT t={t} at={t4.ppl} cx={760} y={860} w={560} out={out}><T size={50} color={UC}>PERSON DETECTION</T></CT>
      <Pop t={t} at={t4.more} x={90} y={1130} w={900} h={110} out={out}><Sketch w={900} h={110} color={C.orange} fill="rgba(255,138,61,0.4)" r={16} /></Pop>
      <CT t={t} at={t4.more + 0.1} cx={540} y={1270} w={900} out={out}><T size={74} color={C.orange}>MUCH MORE</T></CT>
    </Sc>
  );
};

/* ================= t05 ================= */
const t5 = { head: A("t05", "fit"), col: A("t05", "collect"), tr: A("t05", "train"), opt: A("t05", "optimize"), up: A("t05", "upload"), pred: A("t05", "predictions", 1, "tm_chime", 0.12) };
const Step: React.FC<{ t: number; at: number; y: number; n: string; text: string; sub: string; color: string; out: number; pic?: string }> = ({ t, at, y, n, text, sub, color, out, pic }) => (
  <Pop t={t} at={at} x={70} y={y} w={940} h={210} out={out}>
    <Sketch w={940} h={210} color={color} fill="rgba(240,239,237,0.05)" r={30} />
    <div style={{ position: "absolute", left: 36, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 30 }}>
      <T size={130} color={color}>{n}</T>
      <div><T size={54} color={C.ink}>{text}</T><T size={26} font="mono" color={C.grey} style={{ marginTop: 6 }}>{sub}</T></div>
    </div>
    {pic && <div style={{ position: "absolute", right: 20, top: 10, width: 190, height: 190 }}><Pic t={t} at={at} name={pic} x={0} y={0} w={190} /></div>}
  </Pop>
);
const V5: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t05") - 0.3;
  return (
    <Sc t={t} from={F("t05")} to={NX("t05")}>
      <Head t={t} at={t5.head} text="HOW IT FITS" y={215} />
      <Step t={t} at={t5.col} y={360} n="1" text="COLLECT DATA" sub="SOUND, MOTION, SENSORS" color={EC} out={out} />
      <Step t={t} at={t5.tr} y={610} n="2" text="TRAIN ON A COMPUTER" sub="LEARN FROM THE DATA" color={BLUE} out={out} />
      <Step t={t} at={t5.opt} y={860} n="3" text="OPTIMIZE" sub="USE LESS MEMORY" color={UC} out={out} />
      <Step t={t} at={t5.up} y={1110} n="4" text="UPLOAD TO THE CHIP" sub="" color={C.orange} out={out} pic="chip_ai.png" />
      <CT t={t} at={t5.pred} cx={540} y={1400} w={960} out={out}><T size={54} color={EC}>PREDICTS ON ITS OWN</T></CT>
    </Sc>
  );
};

/* ================= t06 ================= */
const t6 = { head: A("t06", "quantization"), b32: A("t06", "32"), b8: A("t06", "8"), b4: A("t06", "4"), small: A("t06", "smaller", 1, "tm_chime", 0.1), loss: A("t06", "loss", 1, "tm_deny", 0.08) };
const Bits: React.FC<{ t: number; at: number; y: number; n: number; color: string; label: string; out: number }> = ({ t, at, y, n, color, label, out }) => (
  <>
    <CT t={t} at={at} cx={540} y={y - 70} w={900} out={out}><T size={50} color={color}>{label}</T></CT>
    <Pop t={t} at={at + 0.05} x={90} y={y} w={900} h={60} out={out}>
      <div style={{ display: "flex", gap: 0 }}>
        {Array.from({ length: n }).map((_, i) => <div key={i} style={{ width: 28, height: 56, border: `3px solid ${color}`, background: `${color}33`, boxSizing: "border-box" }} />)}
      </div>
    </Pop>
  </>
);
const V6: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t06") - 0.3;
  return (
    <Sc t={t} from={F("t06")} to={NX("t06")}>
      <Head t={t} at={t6.head} text="QUANTIZATION" size={92} />
      <Bits t={t} at={t6.b32} y={500} n={32} color={C.grey} label="32 BITS EACH" out={out} />
      <Bits t={t} at={t6.b8} y={760} n={8} color={EC} label="8 BITS" out={out} />
      <Bits t={t} at={t6.b4} y={1020} n={4} color={C.orange} label="SOMETIMES 4 BITS" out={out} />
      <CT t={t} at={t6.small} cx={540} y={1230} w={960} out={out}><T size={66} color={EC}>SMALLER + FASTER</T></CT>
      <CT t={t} at={t6.loss} cx={540} y={1360} w={960} out={out}><Chip text="MAYBE A SMALL LOSS IN ACCURACY" color={UC} size={26} /></CT>
    </Sc>
  );
};

/* ================= t07 ================= */
const t7 = { head: A("t07", "chatbots"), chip: A("t07", "chip"), yes: A("t07", "yes", 1, "tm_chime", 0.12), dev: A("t07", "Developers"), esp: A("t07", "ESP32"), kids: A("t07", "children's"), q: A("t07", "questions", 1, "tm_deny", 0.1), facts: A("t07", "facts", 1, "tm_deny", 0.1) };
const V7: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t07") - 0.3;
  return (
    <Sc t={t} from={F("t07")} to={NX("t07")}>
      <Head t={t} at={t7.head} text="A CHATBOT ON A CHIP?" size={80} />
      <Pic t={t} at={t7.chip} name="board_esp32.png" x={220} y={300} w={640} out={out} />
      <CT t={t} at={t7.yes} cx={540} y={870} w={1000} out={t7.dev - 0.3} rot={-3}><T size={104} color={EC}>YES... A TINY ONE</T></CT>
      <CT t={t} at={t7.esp} cx={540} y={850} w={960} out={out}><Chip text="ESP32-S3 + EXTRA MEMORY" color={EC} size={30} /></CT>
      <Pic t={t} at={t7.kids} name="storybook.png" x={240} y={880} w={600} out={out} />
      <CT t={t} at={t7.kids + 0.1} cx={540} y={1400} w={960} out={out}><T size={46} color={UC}>TRAINED ON CHILDREN'S STORIES</T></CT>
      <Pop t={t} at={t7.q} x={70} y={1470} out={out}><Cross size={80} /></Pop>
      <CT t={t} at={t7.q + 0.1} cx={640} y={1485} w={780} out={out}><T size={44} color={RED}>CAN'T ANSWER QUESTIONS</T></CT>
      <CT t={t} at={t7.facts} cx={640} y={1550} w={780} out={out}><T size={44} color={RED}>NO RELIABLE FACTS</T></CT>
    </Sc>
  );
};

/* ================= t08 ================= */
const t8 = { head: A("t08", "Why"), bil: A("t08", "billion"), mb: A("t08", "500"), esp: A("t08", "ESP32"), kb: A("t08", "520"), no: A("t08", "can't", 1, "tm_deny", 0.12) };
const V8: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t08") - 0.3;
  return (
    <Sc t={t} from={F("t08")} to={NX("t08")}>
      <Head t={t} at={t8.head} text="A REAL CHATBOT?" size={86} />
      <CT t={t} at={t8.bil} cx={540} y={380} w={960} out={out}><T size={72} color={C.orange}>1 BILLION PARAMETERS</T><T size={28} font="mono" color={C.grey} style={{ marginTop: 6 }}>AT 4 BITS EACH</T></CT>
      <Pop t={t} at={t8.mb} x={90} y={620} w={900} h={130} out={out}><Sketch w={900} h={130} color={C.orange} fill="rgba(255,138,61,0.45)" r={16} /></Pop>
      <CT t={t} at={t8.mb + 0.1} cx={540} y={640} w={900} out={out}><T size={80} color={C.ink}>≈ 500 MB</T></CT>
      <CT t={t} at={t8.esp} cx={540} y={900} w={960} out={out}><T size={72} color={EC}>ESP32 RAM</T></CT>
      <Pop t={t} at={t8.kb} x={90} y={1030} w={14} h={130} out={out}><div style={{ width: 14, height: 130, background: EC, borderRadius: 4 }} /></Pop>
      <CT t={t} at={t8.kb + 0.1} cx={600} y={1050} w={800} out={out}><T size={80} color={EC}>520 KB</T></CT>
      <Pop t={t} at={t8.no} x={400} y={1290} out={out}><Cross size={130} /></Pop>
      <CT t={t} at={t8.no + 0.1} cx={540} y={1450} w={960} out={out}><T size={70} color={RED}>CAN'T HOLD IT</T></CT>
    </Sc>
  );
};

/* ================= t09 ================= */
const t9 = { head: A("t09", "useful"), spoken: A("t09", "spoken"), gest: A("t09", "gesture"), vib: A("t09", "vibrations"), cloud: A("t09", "cloud", 1, "tm_chime", 0.1) };
const V9: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t09") - 0.3;
  return (
    <Sc t={t} from={F("t09")} to={NX("t09")}>
      <Head t={t} at={t9.head} text="STILL USEFUL" size={92} />
      <Pop t={t} at={t9.spoken} x={80} y={360} out={out}><IMic size={260} /></Pop>
      <CT t={t} at={t9.spoken + 0.1} cx={680} y={440} w={600} out={out}><T size={56} color={C.ink}>SPOKEN COMMAND</T></CT>
      <Pop t={t} at={t9.gest} x={80} y={700} out={out}><IHand size={260} /></Pop>
      <CT t={t} at={t9.gest + 0.1} cx={680} y={780} w={600} out={out}><T size={56} color={C.ink}>GESTURE</T></CT>
      <Pic t={t} at={t9.vib} name="machine_vibe.png" x={60} y={1030} w={320} out={out} />
      <CT t={t} at={t9.vib + 0.1} cx={700} y={1100} w={640} out={out}><T size={56} color={C.ink}>UNUSUAL MACHINE VIBRATION</T></CT>
      <Pop t={t} at={t9.cloud} x={80} y={1430} out={out}><Check size={90} /></Pop>
      <CT t={t} at={t9.cloud + 0.1} cx={620} y={1450} w={780} out={out}><T size={58} color={EC}>NO CLOUD NEEDED</T></CT>
    </Sc>
  );
};

/* ================= t10 ================= */
const t10 = { head: LS("t10") + 0.1, linux: A("t10", "Linux"), mem: A("t10", "memory"), choose: A("t10", "Choose", 1, "tm_chime", 0.1) };
const V10: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t10") - 0.3;
  return (
    <Sc t={t} from={F("t10")} to={NX("t10")}>
      <Head t={t} at={t10.head} text="NEED MORE POWER?" size={84} />
      <Pic t={t} at={t10.linux} name="board_sbc.png" x={190} y={340} w={700} out={out} />
      <CT t={t} at={t10.linux + 0.1} cx={540} y={950} w={960} out={out}><T size={80} color={EC}>RUNS LINUX</T></CT>
      <CT t={t} at={t10.mem} cx={540} y={1060} w={960} out={out}><Chip text="FAR MORE MEMORY" color={UC} size={36} /></CT>
      <CT t={t} at={t10.choose} cx={540} y={1240} w={960} out={out} rot={-1}><T size={80} color={C.orange}>CHOOSE THE CHIP</T><T size={80} color={C.orange}>FOR THE JOB</T></CT>
    </Sc>
  );
};

/* ================= t11 ================= */
const t11 = { yes: A("t11", "yes", 1, "tm_chime", 0.12), chip: A("t11", "chip"), real: A("t11", "real"), how: A("t11", "how"), fit: A("t11", "fit") };
const V11: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("t11") - 0.2;
  return (
    <Sc t={t} from={F("t11")} to={NX("t11")}>
      <Pop t={t} at={t11.yes} x={0} y={260} w={W} out={out} rot={-2}><div style={{ textAlign: "center" }}><T size={150} color={EC}>YES.</T></div></Pop>
      <CT t={t} at={t11.chip} cx={540} y={430} w={960} out={out}><T size={60} color={C.ink}>A TINY CHIP CAN RUN AI</T></CT>
      <Pic t={t} at={t11.chip} name="chip_ai.png" x={240} y={560} w={600} out={out} />
      <CT t={t} at={t11.real} cx={540} y={1160} w={960} out={out}><T size={52} font="hand" color={C.grey}>THE REAL QUESTION:</T></CT>
      <CT t={t} at={t11.how} cx={540} y={1260} w={960} out={out} rot={-1}><T size={84} color={C.orange}>HOW MUCH AI</T><T size={84} color={C.orange}>CAN YOU FIT</T><T size={84} color={C.orange}>INTO IT?</T></CT>
    </Sc>
  );
};

/* ================= t12 ================= */
Q(K("t12", "Subscribe"), "tm_chime", 0.1, 1.6);
const V12: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("t12")} to={NX("t12") + 3}>
    <Pop t={t} at={K("t12", "Subscribe")} x={0} y={1000} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={140} color={C.copper}>SUBSCRIBE</T></div></Pop>
    <Pop t={t} at={K("t12", "technology")} x={0} y={1190} w={W} dy={10}><div style={{ textAlign: "center" }}><T size={32} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>TECHNOLOGY EXPLAINED SIMPLY</T></div></Pop>
  </Sc>
);

void clamp; void H; void eo; void prog; void IBt;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V1 t={t} /><V1b t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8 t={t} /><V9 t={t} /><V10 t={t} /><V11 t={t} /><V12 t={t} />
  </>
);
