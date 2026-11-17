import React from "react";
import { Img, OffthreadVideo, Sequence, staticFile } from "remotion";
import { C, H, K, LS, NX, Q, VOICE_END, W, sf, clamp, eb, eo, prog } from "./common";
import { Arrow, Pic, Pop, Sc, Sketch, T, img } from "./Parts";

/* Arduino Nano vs Pico 2 reel (1080x1920). Every picture lands on a spoken word: K(line, word, nth) from words.json (real Whisper times), minus 0.15 s. */
const F = (id: string) => LS(id) - 0.25;
const RED = "#FF6B6B";
const BLUE = "#9AD0FF";
const UC = C.copper; // UNO colour
const EC = C.mint; // ESP32 colour
const A = (id: string, w: string, n = 1, snd: string | null = "np_tick", vol = 0.13) => {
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


const NC = C.copper; // Nano colour
const PCOL = C.mint; // Pico 2 colour
const NANO_AR = 573 / 1373, PICO_AR = 568 / 1426;

/** a real board photo (cut out) with a slow 3D tilt */
const Board3D: React.FC<{ t: number; at: number; name: string; x: number; y: number; h: number; ar: number; out?: number; ry0?: number; ry1?: number }> = ({ t, at, name, x, y, h, ar, out, ry0 = -38, ry1 = -10 }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const ry = ry0 + (ry1 - ry0) * eo(prog(t, at, at + 1.1)) + 4 * Math.sin(t * 1.5 + x);
  const rx = 6 + 2 * Math.sin(t * 1.1 + y);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: h * ar, height: h, opacity: o, transform: `translateY(${(1 - p) * 30}px) scale(${0.9 + 0.1 * p})`, perspective: 1600 }}>
      <Img src={img(name)} style={{ width: h * ar, height: h, display: "block", transform: `rotateY(${ry}deg) rotateX(${rx}deg)`, filter: `drop-shadow(2px 0 0 ${C.mint}) drop-shadow(-2px 0 0 ${C.mint}) drop-shadow(0 2px 0 ${C.mint}) drop-shadow(0 -2px 0 ${C.mint}) drop-shadow(0 22px 26px rgba(0,0,0,0.55))` }} />
    </div>
  );
};
const Count: React.FC<{ t: number; at: number; to: number; dur?: number; suffix?: string; size: number; color: string }> = ({ t, at, to, dur = 1.0, suffix = "", size, color }) => (
  <T size={size} color={color}>{Math.round(to * eo(prog(t, at, at + dur)))}{suffix}</T>
);
const Fill: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; frac: number; color: string; out: number; dur?: number }> = ({ t, at, x, y, w, h, frac, color, out, dur = 1.2 }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h} out={out}>
    <Sketch w={w} h={h} color={color} fill="rgba(240,239,237,0.05)" r={20} />
    <div style={{ position: "absolute", left: 6, top: 6, height: h - 12, width: Math.max(8, (w - 12) * frac * eo(prog(t, at + 0.2, at + 0.2 + dur))), background: color, borderRadius: 14, opacity: 0.85 }} />
  </Pop>
);
const Sq: React.FC<{ s: number; color: string }> = ({ s, color }) => (
  <div style={{ position: "relative", width: s, height: s, margin: 8 }}><Sketch w={s} h={s} color={color} fill={color + "33"} r={12} /></div>
);
const Shift: React.FC<{ dy: number; children: React.ReactNode }> = ({ dy, children }) => (
  <div style={{ position: "absolute", left: 0, top: dy, width: W, height: H }}>{children}</div>
);
const OK: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; out: number; size?: number }> = ({ t, at, x, y, text, color = PCOL, out, size = 52 }) => (
  <Pop t={t} at={at} x={x} y={y} w={900} out={out} dy={10}>
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}><Check size={70} color={color} /><T size={size} color={color}>{text}</T></div>
  </Pop>
);

/* ================= n01 : title (after the hook) ================= */
const n1 = { nano: A("n01", "Nano", 1, "np_slide", 0.12), vs: A("n01", "versus", 1, "np_ding", 0.1), pico: A("n01", "Pico", 1, "np_slide", 0.12), side: A("n01", "side", 1, "np_tick", 0.12) };
const V1: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n01") - 0.3;
  return (
    <Sc t={t} from={LS("n01") - 0.3} to={NX("n01")}>
      <Head t={t} at={n1.side} text="SIDE BY SIDE" size={90} color={C.ink} y={215} out={out} />
      <Board3D t={t} at={LS("n01") + 0.05} name="nano_board.png" x={95} y={430} h={900} ar={NANO_AR} out={out} ry0={-40} ry1={-12} />
      <Board3D t={t} at={n1.pico} name="pico_board.png" x={625} y={430} h={900} ar={PICO_AR} out={out} ry0={40} ry1={12} />
      <CT t={t} at={n1.nano} cx={285} y={1390} w={460} out={out}><T size={58} color={NC}>ARDUINO NANO</T></CT>
      <CT t={t} at={n1.pico + 0.1} cx={805} y={1390} w={460} out={out}><T size={58} color={PCOL}>PICO 2</T><T size={26} font="mono" color={C.grey} style={{ marginTop: 6, letterSpacing: 2 }}>RASPBERRY PI</T></CT>
      <CT t={t} at={n1.vs} cx={547} y={800} w={150} out={out} rot={-6}><T size={78} color={C.orange}>VS</T></CT>
    </Sc>
  );
};

/* ================= HOOK : two hands, boxes + scan + specs ================= */
const HOOK_AT = 0.4; // clip_hook.mp4 (6.0 s): hands hold 0-1.6, left lifts 1.6-2.0 (hold to 2.9, down 3.3), right lifts 3.6-4.1 (hold to 4.7, down 5.4)
const HOOK_LEN = 6.0;
const bump = (c: number, a: number, b: number, c2: number, d: number) => eo(prog(c, a, b)) * (1 - eo(prog(c, c2, d)));
const lerpv = (a: number, b: number, p: number) => a + (b - a) * p;
Q(LS("h01") + 0.05, "np_slide", 0.12); Q(HOOK_AT + 1.7, "np_ding", 0.14); Q(HOOK_AT + 3.7, "np_ding", 0.14);
type Spec = { name: string; color: string; cx: number; at: number; chips: string[] };
const SPECS: Spec[] = [
  { name: "ARDUINO NANO", color: NC, cx: 330, at: 2.3, chips: ["ATMEGA328P", "16 MHZ", "2 KB RAM", "5 V LOGIC"] },
  { name: "PICO 2", color: PCOL, cx: 790, at: 4.3, chips: ["RP2350", "150 MHZ", "520 KB RAM", "3.3 V LOGIC"] },
];
const BoxScan: React.FC<{ t: number; rest: number[]; lift: number[]; seg: [number, number, number, number]; color: string; scanAt: number }> = ({ t, rest, lift, seg, color, scanAt }) => {
  const c = t - HOOK_AT;
  const p = bump(c, seg[0], seg[1], seg[2], seg[3]);
  const [x0, y0, w0, h0] = rest, [x1, y1, w1, h1] = lift;
  const pad = 18;
  const x = lerpv(x0, x1, p) - pad, y = lerpv(y0, y1, p) - pad, w = lerpv(w0, w1, p) + 2 * pad, h = lerpv(h0, h1, p) + 2 * pad;
  const o = prog(c, scanAt - 0.5, scanAt - 0.2);
  const sp = prog(c, scanAt, scanAt + 0.85);
  const L = 54, sw = 8;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: o, pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}>
        <rect x={x} y={y} width={w} height={h} rx={16} fill={color + "10"} stroke={color} strokeWidth={4} />
        <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
          <path d={`M${x} ${y + L} V${y} H${x + L}`} /><path d={`M${x + w - L} ${y} H${x + w} V${y + L}`} />
          <path d={`M${x} ${y + h - L} V${y + h} H${x + L}`} /><path d={`M${x + w - L} ${y + h} H${x + w} V${y + h - L}`} />
        </g>
      </svg>
      {sp > 0 && sp < 1 && (
        <>
          <div style={{ position: "absolute", left: x + 6, top: y + 6, width: w - 12, height: Math.max(0, (h - 12) * sp), background: `linear-gradient(180deg, ${color}00, ${color}33)`, borderRadius: 12 }} />
          <div style={{ position: "absolute", left: x + 6, top: y + 6 + (h - 12) * sp - 3, width: w - 12, height: 6, background: color, boxShadow: `0 0 26px 8px ${color}99`, borderRadius: 3 }} />
        </>
      )}
    </div>
  );
};
const V0: React.FC<{ t: number }> = ({ t }) => {
  if (t < HOOK_AT - 0.05) return null;
  const end = HOOK_AT + HOOK_LEN;
  const o = Math.min(prog(t, HOOK_AT, HOOK_AT + 0.25), 1 - prog(t, end - 1.15, end - 0.7));
  if (o <= 0) return null;
  const out = end - 1.3;
  const shadow = "0 4px 18px rgba(0,0,0,0.85)";
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: o }}>
        <Sequence from={sf(HOOK_AT)} layout="none"><OffthreadVideo src={staticFile("dt_ard_reel_np/clip_hook.mp4")} muted style={{ width: W, height: H, objectFit: "cover" }} /></Sequence>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "linear-gradient(180deg, rgba(7,38,28,0.8) 0%, rgba(7,38,28,0) 22%, rgba(7,38,28,0) 66%, rgba(7,38,28,0.85) 100%)" }} />
      </div>
      <div style={{ opacity: o }}>
        <Head t={t} at={LS("h01") + 0.05} text="WHICH WOULD YOU CHOOSE?" size={78} out={out} />
        <BoxScan t={t} rest={[178, 648, 297, 745]} lift={[160, 470, 380, 800]} seg={[1.55, 2.0, 2.9, 3.35]} color={PCOL} scanAt={1.75} />
        <BoxScan t={t} rest={[637, 658, 281, 735]} lift={[630, 480, 350, 745]} seg={[3.55, 4.1, 4.7, 5.4]} color={PCOL} scanAt={3.7} />
        {SPECS.map((sp, i) => (
          <React.Fragment key={i}>
            <CT t={t} at={HOOK_AT + sp.at} cx={sp.cx} y={1428} w={470} out={out}><T size={52} color={sp.color} style={{ textShadow: shadow }}>{sp.name}</T></CT>
            {sp.chips.map((c, k) => (
              <CT key={k} t={t} at={HOOK_AT + sp.at + 0.12 * (k + 1)} cx={sp.cx - 118 + (k % 2) * 236} y={1500 + Math.floor(k / 2) * 62} w={230} out={out}><Chip text={c} color={sp.color} size={22} /></CT>
            ))}
          </React.Fragment>
        ))}
      </div>
    </>
  );
};

/* ================= n02 : speed ================= */
const n2 = { both: A("n02", "Both", 1, "np_slide", 0.1), bread: A("n02", "breadboard", 1, "np_ding", 0.1), n16: A("n02", "16", 1, "np_count", 0.12), one: A("n02", "one", 1), p150: A("n02", "150", 1, "np_count", 0.12), two: A("n02", "two", 1) };
const V2: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n02") - 0.3;
  return (
    <Sc t={t} from={F("n02")} to={NX("n02")}>
      <Head t={t} at={n2.both} text="SPEED" size={90} out={out} />
      <Board3D t={t} at={n2.both} name="nano_board.png" x={300} y={330} h={300} ar={NANO_AR} out={out} ry0={-30} ry1={-8} />
      <Board3D t={t} at={n2.both + 0.12} name="pico_board.png" x={660} y={330} h={300} ar={PICO_AR} out={out} ry0={30} ry1={8} />
      <CT t={t} at={n2.bread} cx={540} y={665} w={900} out={out}><Chip text="BOTH FIT ON A BREADBOARD" color={C.grey} size={30} /></CT>
      <CT t={t} at={n2.n16 - 0.3} cx={150} y={835} w={240} out={out}><T size={50} color={NC}>NANO</T></CT>
      <Fill t={t} at={n2.n16} x={300} y={820} w={700} h={70} frac={16 / 150} color={NC} out={out} />
      <CT t={t} at={n2.n16} cx={640} y={760} w={500} out={out}><Count t={t} at={n2.n16} to={16} size={62} color={NC} suffix=" MHz" dur={0.6} /></CT>
      <CT t={t} at={n2.p150 - 0.3} cx={150} y={1035} w={240} out={out}><T size={50} color={PCOL}>PICO 2</T></CT>
      <Fill t={t} at={n2.p150} x={300} y={1020} w={700} h={70} frac={1} color={PCOL} out={out} dur={1.0} />
      <CT t={t} at={n2.p150} cx={650} y={1100} w={500} out={out}><Count t={t} at={n2.p150} to={150} size={62} color={PCOL} suffix=" MHz" dur={0.9} /><T size={24} font="mono" color={C.grey} style={{ marginTop: 4 }}>UP TO</T></CT>
      <CT t={t} at={n2.one} cx={290} y={1320} w={470} out={out}><div style={{ display: "flex" }}><Sq s={90} color={NC} /></div><T size={40} color={NC}>1 CORE</T></CT>
      <CT t={t} at={n2.two} cx={790} y={1320} w={470} out={out}><div style={{ display: "flex" }}><Sq s={90} color={PCOL} /><Sq s={90} color={PCOL} /></div><T size={40} color={PCOL}>2 CORES</T></CT>
    </Sc>
  );
};

/* ================= n03 : memory ================= */
const n3 = { ram: A("n03", "RAM", 1, "np_tick"), two: A("n03", "2", 1, "np_tick"), p520: A("n03", "520", 1, "np_count", 0.12), x260: A("n03", "260", 1, "np_ding", 0.12) };
const V3: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n03") - 0.3;
  const big = 440, small = Math.round(big / Math.sqrt(260));
  return (
    <Sc t={t} from={F("n03")} to={NX("n03")}>
      <Head t={t} at={LS("n03") + 0.1} text="MEMORY (RAM)" size={84} out={out} />
      <CT t={t} at={n3.two - 0.2} cx={290} y={500} w={460} out={out}><T size={54} color={NC}>NANO</T></CT>
      <CT t={t} at={n3.p520 - 0.4} cx={770} y={500} w={460} out={out}><T size={54} color={PCOL}>PICO 2</T></CT>
      <Pop t={t} at={n3.two} x={290 - small / 2} y={1080 - small} w={small} h={small} out={out}><Sketch w={small} h={small} color={NC} fill={NC + "55"} r={4} sw={4} /></Pop>
      <Pop t={t} at={n3.p520} x={770 - big / 2} y={1080 - big} w={big} h={big} out={out}><Sketch w={big} h={big} color={PCOL} fill={PCOL + "33"} r={22} /></Pop>
      <CT t={t} at={n3.two} cx={290} y={1130} w={460} out={out}><T size={70} color={NC}>2 KB</T></CT>
      <CT t={t} at={n3.p520} cx={770} y={1130} w={460} out={out}><Count t={t} at={n3.p520} to={520} size={70} color={PCOL} suffix=" KB" dur={0.9} /></CT>
      <CT t={t} at={n3.x260} cx={540} y={1290} w={960} out={out} rot={-3}><T size={190} color={C.orange}>260×</T></CT>
      <CT t={t} at={n3.x260 + 0.2} cx={540} y={1520} w={960} out={out}><T size={64} color={C.ink}>MORE RAM</T></CT>
    </Sc>
  );
};

/* ================= n04 : voltage ================= */
const n4 = { five: A("n04", "5V", 1, "np_ding", 0.12), three: A("n04", "3", 1, "np_ding", 0.12), check: A("n04", "check", 1, "np_warn", 0.16), sens: A("n04", "5V", 2, "np_tick") };
const V4: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n04") - 0.3;
  return (
    <Sc t={t} from={F("n04")} to={NX("n04")}>
      <Head t={t} at={LS("n04") + 0.1} text="VOLTAGE" size={90} out={out} />
      <CT t={t} at={n4.five} cx={290} y={520} w={480} out={out} rot={-3}><T size={200} color={NC}>5 V</T><T size={28} font="mono" color={C.grey} style={{ marginTop: 6 }}>NANO LOGIC</T></CT>
      <CT t={t} at={n4.three} cx={790} y={520} w={480} out={out} rot={3}><T size={200} color={PCOL}>3.3 V</T><T size={28} font="mono" color={C.grey} style={{ marginTop: 6 }}>PICO 2 LOGIC</T></CT>
      <CT t={t} at={n4.check} cx={540} y={1010} w={960} out={out} rot={-2}><T size={110} color={RED}>CHECK FIRST!</T></CT>
      <CT t={t} at={n4.sens} cx={290} y={1260} w={480} out={out}><Chip text="5 V SENSOR" color={NC} size={36} /></CT>
      <Arrow t={t} at={n4.sens + 0.2} x1={430} y1={1290} x2={640} y2={1290} color={RED} />
      <CT t={t} at={n4.sens + 0.3} cx={790} y={1260} w={480} out={out}><Chip text="PICO 2 PIN" color={PCOL} size={36} /></CT>
      <Pop t={t} at={n4.sens + 0.5} x={470} y={1340} out={out}><Cross size={120} /></Pop>
    </Sc>
  );
};

/* ================= n05 : pins ================= */
const n5 = { an: A("n05", "analog", 1, "np_tick"), n8: A("n05", "8", 1, "np_ding", 0.12), n3: A("n05", "3", 1, "np_ding", 0.12), pwm: A("n05", "16", 1, "np_count", 0.12), pio: A("n05", "12", 1, "np_count", 0.12), sig: A("n05", "custom", 1, "np_ding", 0.1) };
const V5: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n05") - 0.3;
  return (
    <Sc t={t} from={F("n05")} to={NX("n05")}>
      <Head t={t} at={LS("n05") + 0.1} text="PINS" size={90} out={out} />
      <Shift dy={210}>
      <CT t={t} at={n5.an} cx={540} y={340} w={900} out={out}><Chip text="ANALOG INPUTS" color={C.grey} size={34} /></CT>
      <CT t={t} at={n5.n8} cx={290} y={420} w={480} out={out} rot={-3}><T size={230} color={NC}>8</T><T size={34} color={NC} style={{ marginTop: 4 }}>NANO</T></CT>
      <CT t={t} at={n5.n3} cx={790} y={420} w={480} out={out} rot={3}><T size={230} color={PCOL}>3</T><T size={34} color={PCOL} style={{ marginTop: 4 }}>PICO 2</T></CT>
      <CT t={t} at={n5.pwm - 0.2} cx={540} y={860} w={960} out={out}><T size={44} color={PCOL}>PICO 2 ALSO HAS</T></CT>
      <CT t={t} at={n5.pwm} cx={540} y={950} w={960} out={out}><T size={92} color={PCOL}>16 PWM CHANNELS</T></CT>
      <CT t={t} at={n5.pio} cx={540} y={1120} w={960} out={out}><T size={92} color={PCOL}>12 PIO MACHINES</T></CT>
      <CT t={t} at={n5.sig} cx={540} y={1280} w={960} out={out}><Chip text="MAKE CUSTOM SIGNALS" color={C.grey} size={36} /></CT>
      </Shift>
    </Sc>
  );
};

/* ================= n06 : programming ================= */
const n6 = { ard: A("n06", "Arduino", 1, "np_tick"), pico: A("n06", "Pico", 1, "np_slide", 0.1), c: A("n06", "C", 1, "np_tick"), mp: A("n06", "MicroPython", 1, "np_tick"), wifi: A("n06", "Wi", 1, "np_warn", 0.14) };
const V6: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n06") - 0.3;
  return (
    <Sc t={t} from={F("n06")} to={NX("n06")}>
      <Head t={t} at={LS("n06") + 0.1} text="PROGRAMMING" size={84} out={out} />
      <Shift dy={190}>
      <CT t={t} at={n6.ard - 0.2} cx={290} y={350} w={480} out={out}><T size={58} color={NC}>NANO</T></CT>
      <CT t={t} at={n6.pico - 0.1} cx={790} y={350} w={480} out={out}><T size={58} color={PCOL}>PICO 2</T></CT>
      <CT t={t} at={n6.ard} cx={290} y={470} w={480} out={out}><Chip text="ARDUINO IDE" color={NC} size={34} /></CT>
      <CT t={t} at={n6.c} cx={790} y={470} w={480} out={out}><Chip text="C / C++" color={PCOL} size={34} /></CT>
      <CT t={t} at={n6.mp} cx={790} y={570} w={480} out={out}><Chip text="MICROPYTHON" color={PCOL} size={34} /></CT>
      <Pop t={t} at={n6.wifi} x={540 - 150} y={930} w={300} out={out}><div style={{ position: "relative", width: 300, height: 300 }}><div style={{ position: "absolute", left: 0, top: 0, opacity: 0.7 }}><IWifi size={300} color={C.grey} /></div><div style={{ position: "absolute", left: 95, top: 95 }}><Cross size={150} /></div></div></Pop>
      <CT t={t} at={n6.wifi + 0.15} cx={540} y={1290} w={960} out={out}><T size={62} color={RED}>NO BUILT-IN WI-FI</T></CT>
      </Shift>
    </Sc>
  );
};

/* ================= n07 : verdict ================= */
const n7 = { pico: A("n07", "Pico", 1, "np_slide", 0.1), speed: A("n07", "speed"), mem: A("n07", "memory"), flex: A("n07", "flexibility", 1, "np_ding", 0.1), nano: A("n07", "Nano", 1, "np_slide", 0.1), simp: A("n07", "simplicity"), comp: A("n07", "compatibility", 1, "np_ding", 0.1) };
const V7: React.FC<{ t: number }> = ({ t }) => {
  const out = NX("n07") - 0.3;
  return (
    <Sc t={t} from={F("n07")} to={NX("n07")}>
      <Shift dy={130}>
      <CT t={t} at={n7.pico - 0.1} cx={540} y={250} w={960} out={out}><T size={96} color={PCOL}>PICO 2 WINS</T></CT>
      <OK t={t} at={n7.speed} x={200} y={420} text="SPEED" out={out} />
      <OK t={t} at={n7.mem} x={200} y={540} text="MEMORY" out={out} />
      <OK t={t} at={n7.flex} x={200} y={660} text="FLEXIBILITY" out={out} />
      <CT t={t} at={n7.nano - 0.1} cx={540} y={900} w={960} out={out}><T size={96} color={NC}>NANO WINS</T></CT>
      <OK t={t} at={n7.simp} x={200} y={1070} text="SIMPLICITY" color={NC} out={out} />
      <OK t={t} at={n7.comp} x={200} y={1190} text="5 V COMPATIBILITY" color={NC} out={out} />
      </Shift>
    </Sc>
  );
};

/* ================= n08 : projects, final question, outro ================= */
const n8 = { nano: A("n08", "Nano", 1, "np_slide", 0.1), sens: A("n08", "sensor"), rob: A("n08", "robots"), pico: A("n08", "Pico", 1, "np_slide", 0.1), usb: A("n08", "USB"), ml: A("n08", "ML", 1, "np_ding", 0.1) };
const CH = { which: LS("f01") + 0.05, sub: K("f01", "subscribe") };
Q(CH.which, "np_slide", 0.12); Q(CH.sub, "np_ding", 0.12, 1.6);
const V8a: React.FC<{ t: number }> = ({ t }) => {
  const out = LS("f01") - 0.3;
  const P: React.FC<{ at: number; x: number; y: number; name: string; label: string; color: string }> = ({ at, x, y, name, label, color }) => (
    <>
      <Pic t={t} at={at} name={name} x={x} y={y} w={400} out={out} />
      <CT t={t} at={at + 0.1} cx={x + 200} y={y + 400} w={430} out={out}><T size={44} color={color}>{label}</T></CT>
    </>
  );
  return (
    <Sc t={t} from={F("n08")} to={LS("f01") - 0.1}>
      <CT t={t} at={n8.nano - 0.1} cx={290} y={240} w={480} out={out}><T size={84} color={NC}>NANO</T></CT>
      <CT t={t} at={n8.pico - 0.1} cx={790} y={240} w={480} out={out}><T size={84} color={PCOL}>PICO 2</T></CT>
      <P at={n8.sens} x={90} y={360} name="np_sensor_display.png" label="SENSOR PROJECTS" color={NC} />
      <P at={n8.rob} x={90} y={880} name="np_robot.png" label="SMALL ROBOTS" color={NC} />
      <P at={n8.usb} x={590} y={360} name="np_usb_gadget.png" label="USB GADGETS" color={PCOL} />
      <P at={n8.ml} x={590} y={880} name="chip_ai.png" label="TINYML" color={PCOL} />
    </Sc>
  );
};
const V8b: React.FC<{ t: number }> = ({ t }) => {
  const out = CH.sub - 0.3;
  return (
    <Sc t={t} from={LS("f01") - 0.2} to={CH.sub - 0.1}>
      <Head t={t} at={CH.which} text="WHICH WILL YOU PICK?" size={84} out={out} />
      <Board3D t={t} at={CH.which + 0.1} name="nano_board.png" x={95} y={430} h={850} ar={NANO_AR} out={out} ry0={-40} ry1={-12} />
      <Board3D t={t} at={CH.which + 0.2} name="pico_board.png" x={625} y={430} h={850} ar={PICO_AR} out={out} ry0={40} ry1={12} />
      <CT t={t} at={CH.which + 0.3} cx={285} y={1340} w={460} out={out}><T size={56} color={NC}>NANO</T></CT>
      <CT t={t} at={CH.which + 0.4} cx={805} y={1340} w={460} out={out}><T size={56} color={PCOL}>PICO 2</T></CT>
    </Sc>
  );
};
const V12: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={CH.sub - 0.1} to={VOICE_END + 3}>
    <Pop t={t} at={CH.sub} x={0} y={1000} w={W} rot={-1}><div style={{ textAlign: "center" }}><T size={140} color={C.copper}>SUBSCRIBE</T></div></Pop>
    <Pop t={t} at={CH.sub + 0.4} x={0} y={1190} w={W} dy={10}><div style={{ textAlign: "center" }}><T size={32} font="mono" color={C.grey} style={{ letterSpacing: 3 }}>TECHNOLOGY EXPLAINED SIMPLY</T></div></Pop>
  </Sc>
);

void clamp; void H; void eo; void prog; void IBt; void IWifi; void IServo; void IPhone; void IMic; void IMotion; void IPattern; void IHand; void ILock; void Heads; void Row; void V; void Arrow; void eb; void Img; void img; void Cross; void Check; void card; void Tx; void PC; void AC; void BLUE; void UC; void EC;

export const SceneList: React.FC<{ t: number }> = ({ t }) => (
  <>
    <V0 t={t} /><V1 t={t} /><V2 t={t} /><V3 t={t} /><V4 t={t} /><V5 t={t} /><V6 t={t} /><V7 t={t} /><V8a t={t} /><V8b t={t} /><V12 t={t} />
  </>
);
export const SUB_AT = CH.sub;
