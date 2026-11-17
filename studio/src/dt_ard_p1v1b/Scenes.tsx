import React from "react";
import { C, K, LS, NX, Q, clamp, eo, prog } from "./common";
import { Arrow, Callout, Credit, Photo, Pop, Sc, Sketch, T, Tag, Title } from "./Parts";

/* Every picture is placed on the exact spoken word: K(line, word, nth) comes from the app's transcribe job on the final voice
   (words.json), minus 0.15 s so the picture is fully visible when the word lands. */
const F = (id: string) => LS(id) - 0.25; // scene fade-in starts just before its line

/* ---------- sound cues (on the same words as the pictures) ---------- */
Q(K("o01", "arduino"), "ui_slide_in_1", 0.2, 0.8);
Q(K("o01", "ai"), "stamp_1", 0.18, 1.1);
Q(K("o02", "beginner"), "switch_click_1", 0.2, 0.4);
Q(K("o02", "expert"), "lock_snap_1", 0.2, 0.5);
Q(K("o02", "covered"), "rating_ding_1", 0.1, 1.5);
Q(K("o03", "new"), "paper_slide_1", 0.12, 0.9);
Q(K("o03", "zero"), "lock_snap_1", 0.2, 0.5);
Q(K("o03", "already"), "ui_slide_in_1", 0.2, 0.8);
Q(K("o03", "newest"), "data_blips_1", 0.1, 1.5);
Q(K("o04", "small"), "ui_slide_in_1", 0.2, 0.8);
Q(K("o04", "code"), "data_blips_1", 0.1, 1.2);
Q(K("o04", "world"), "rating_ding_1", 0.1, 1.5);
Q(K("n05", "tell"), "paper_slide_1", 0.12, 0.9);
Q(K("n05", "explain"), "stamp_1", 0.18, 1.1);
Q(K("n05", "why"), "rating_ding_1", 0.1, 1.5);
Q(K("n05", "build"), "lock_snap_1", 0.2, 0.5);
Q(K("o07", "arduino"), "lock_snap_1", 0.2, 0.5);
Q(K("o07", "boards"), "lock_snap_1", 0.2, 0.5);
Q(K("o07", "software"), "lock_snap_1", 0.2, 0.5);
Q(K("o07", "pins"), "lock_snap_1", 0.2, 0.5);
Q(K("o07", "builds"), "riser_short_1", 0.1, 2.1);
Q(K("o07", "order"), "rating_ding_1", 0.12, 1.5);
Q(K("o08", "let"), "impact_soft_1", 0.25, 0.3);
Q(K("l01", "blue"), "ui_slide_in_1", 0.2, 0.8);
Q(K("l02", "arduino"), "stamp_1", 0.18, 1.1);
Q(K("k03", "what"), "lock_snap_1", 0.2, 0.5);
Q(K("k03", "how"), "lock_snap_1", 0.2, 0.5);
Q(K("l04", "three"), "page_turn_1", 0.2, 0.5);
Q(K("l05", "microcontroller"), "scan_beep_1", 0.14, 0.4);
Q(K("l06", "send"), "switch_click_1", 0.2, 0.4);
Q(K("l08", "open"), "rating_ding_1", 0.1, 1.5);
Q(K("l09", "arduino"), "page_turn_1", 0.2, 0.5);
Q(K("h01", "pattern"), "page_turn_1", 0.2, 0.5);
Q(K("h02", "input"), "lock_snap_1", 0.2, 0.5);
Q(K("h03", "brain"), "lock_snap_1", 0.2, 0.5);
Q(K("h03", "reads"), "data_blips_1", 0.1, 1.2);
Q(K("h04", "output"), "lock_snap_1", 0.2, 0.5);
Q(K("h04", "light"), "power_up_1", 0.08, 2.5);
Q(K("h05", "heart"), "rating_ding_1", 0.12, 1.5);
Q(K("l25", "next"), "ui_slide_in_1", 0.2, 0.8);
Q(K("l26", "subscribe"), "bell_ring_1", 0.08, 3.3);

/* ---------- small drawn icons ---------- */
const Tick: React.FC<{ t: number; at: number; x: number; y: number; s?: number; color?: string }> = ({ t, at, x, y, s = 90, color = C.mint }) => {
  const p = eo(prog(t, at, at + 0.35));
  if (p <= 0) return null;
  return (
    <svg width={s} height={s} viewBox="0 0 90 90" style={{ position: "absolute", left: x, top: y, filter: "url(#wob)" }}>
      <circle cx={45} cy={45} r={38} fill="rgba(7,38,28,0.9)" stroke={color} strokeWidth={6} />
      <path d="M24 46 L40 62 L68 28" stroke={color} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
    </svg>
  );
};
const IconSvg: React.FC<{ size?: number; children: React.ReactNode }> = ({ size = 150, children }) => (
  <svg width={size} height={size} viewBox="0 0 150 150" style={{ filter: "url(#wob)" }} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IBulb: React.FC<{ on?: boolean; color?: string }> = ({ on, color = C.copper }) => (
  <IconSvg>
    {on && <g stroke={color} strokeWidth={6}><path d="M75 6 V22 M22 40 L34 48 M128 40 L116 48 M10 84 H26 M140 84 H124" /></g>}
    <circle cx={75} cy={72} r={36} fill={on ? "rgba(227,176,75,0.35)" : "rgba(240,239,237,0.06)"} stroke={color} strokeWidth={8} />
    <path d="M60 108 H90 M62 122 H88 M66 136 H84" stroke={color} strokeWidth={8} />
  </IconSvg>
);
const ISpeaker: React.FC<{ on?: boolean; color?: string }> = ({ on, color = C.copper }) => (
  <IconSvg>
    <path d="M24 58 H48 L82 30 V120 L48 92 H24 Z" fill="rgba(240,239,237,0.06)" stroke={color} strokeWidth={8} />
    {on && <g stroke={color} strokeWidth={8}><path d="M100 56 Q114 75 100 94" /><path d="M116 40 Q142 75 116 110" /></g>}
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
const IChip: React.FC<{ color?: string }> = ({ color = C.copper }) => (
  <IconSvg>
    <rect x={38} y={38} width={74} height={74} rx={10} fill="rgba(227,176,75,0.2)" stroke={color} strokeWidth={8} />
    <g stroke={color} strokeWidth={8}>{[52, 75, 98].map((v) => <path key={v} d={`M${v} 38 V16 M${v} 112 V134 M38 ${v} H16 M112 ${v} H134`} />)}</g>
  </IconSvg>
);
const ICursor: React.FC<{ color?: string }> = ({ color = C.ink }) => (
  <IconSvg>
    <path d="M40 18 L40 112 L62 92 L78 130 L96 122 L80 86 L112 84 Z" fill="rgba(240,239,237,0.12)" stroke={color} strokeWidth={8} />
  </IconSvg>
);

/* ---------- code helpers ---------- */
const CODE = [
  "void setup() {", "  pinMode(LED_BUILTIN, OUTPUT);", "}", "", "void loop() {",
  "  digitalWrite(LED_BUILTIN, HIGH);", "  delay(1000);", "  digitalWrite(LED_BUILTIN, LOW);", "  delay(1000);", "}",
];
const colorize = (s: string) =>
  s.split(/(void|HIGH|LOW|OUTPUT|LED_BUILTIN|pinMode|digitalWrite|delay|setup|loop)/).map((p, i) => {
    const kw = ["void", "HIGH", "LOW", "OUTPUT", "LED_BUILTIN"].includes(p), fn = ["pinMode", "digitalWrite", "delay", "setup", "loop"].includes(p);
    return <span key={i} style={{ color: kw ? C.mint : fn ? C.copper : C.ink }}>{p}</span>;
  });
const CodeBox: React.FC<{ t: number; at: number; hi?: number[]; w?: number }> = ({ t, at, hi = [], w = 1000 }) => (
  <Pop t={t} at={at} x={100} y={230} w={w} h={640}>
    <Sketch w={w} h={640} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
    <div style={{ position: "absolute", left: 50, top: 36 }}>
      {CODE.map((l, i) => (
        <div key={i} style={{ fontFamily: "DtMono", fontWeight: 500, fontSize: 40, lineHeight: "56px", whiteSpace: "pre", height: 56, padding: "0 12px", borderRadius: 8, background: hi.includes(i) ? "rgba(124,255,178,0.18)" : "transparent" }}>{colorize(l)}</div>
      ))}
    </div>
  </Pop>
);

/* =====================================================================
   OPENING (course intro)
   ===================================================================== */
export const SOpen: React.FC<{ t: number }> = ({ t }) => {
  const ai = K("o01", "ai");
  return (
    <>
      {/* o01: title card */}
      <Sc t={t} from={0.35} to={NX("o01")}>
        <Pop t={t} at={K("o01", "arduino")} x={0} y={110} w={1920} dy={14}><div style={{ textAlign: "center" }}><T size={270} color={C.mint}>ARDUINO</T></div></Pop>
        <Pop t={t} at={K("o01", "in")} x={0} y={400} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={110}>in the era of</T></div></Pop>
        <Pop t={t} at={ai} x={0} y={500} w={1920} rot={-2}><div style={{ textAlign: "center" }}><T size={330} color={C.copper}>AI</T></div></Pop>
        <Pop t={t} at={ai + 0.45} x={0} y={900} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={50} font="mono" color={C.grey} style={{ letterSpacing: 4 }}>A BEGINNER'S GUIDE</T></div></Pop>
      </Sc>

      {/* o02: beginner or expert */}
      <Sc t={t} from={F("o02")} to={NX("o02")}>
        <Pop t={t} at={K("o02", "this")} x={0} y={70} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={100}>this course</T></div></Pop>
        <Pop t={t} at={K("o02", "beginner")} x={170} y={270} w={700} h={400} rot={-0.8}>
          <Sketch w={700} h={400} color={C.mint} />
          <div style={{ position: "absolute", left: 50, top: 50 }}><T size={44} font="mono" color={C.grey}>A COMPLETE</T><T size={150} color={C.mint} style={{ marginTop: 20 }}>BEGINNER</T></div>
        </Pop>
        <Pop t={t} at={K("o02", "expert")} x={1050} y={270} w={700} h={400} rot={0.8}>
          <Sketch w={700} h={400} color={C.copper} />
          <div style={{ position: "absolute", left: 50, top: 50 }}><T size={44} font="mono" color={C.grey}>ALREADY AN</T><T size={150} color={C.copper} style={{ marginTop: 20 }}>EXPERT</T></div>
        </Pop>
        <Pop t={t} at={K("o02", "has")} x={0} y={760} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={120} color={C.mint}>has you covered</T></div></Pop>
        <Tick t={t} at={K("o02", "covered")} x={760} y={230} />
        <Tick t={t} at={K("o02", "covered")} x={1640} y={230} color={C.copper} />
      </Sc>

      {/* o03: new vs know Arduino */}
      <Sc t={t} from={F("o03")} to={NX("o03")}>
        <Pop t={t} at={K("o03", "new")} x={100} y={170} w={800} h={220}>
          <Sketch w={800} h={220} color={C.mint} />
          <div style={{ position: "absolute", left: 40, top: 30 }}><T size={40} font="mono" color={C.grey}>IF YOU ARE</T><T size={120} color={C.mint}>NEW</T></div>
        </Pop>
        <Pop t={t} at={K("o03", "zero")} x={100} y={430} w={800} h={250}>
          <Sketch w={800} h={250} color={C.copper} />
          <div style={{ position: "absolute", left: 40, top: 24, display: "flex", alignItems: "center", gap: 36 }}>
            <T size={190} color={C.copper}>0</T>
            <div><T size={40} font="mono" color={C.grey}>WE START FROM</T><T size={100} color={C.copper}>ZERO</T></div>
          </div>
        </Pop>
        <Pop t={t} at={K("o03", "simple")} x={100} y={720} w={800} h={220}>
          <Sketch w={800} h={220} color={C.ink} />
          <div style={{ position: "absolute", left: 40, top: 30 }}><T size={40} font="mono" color={C.grey}>EVERYTHING IN</T><T size={110}>SIMPLE WORDS</T></div>
        </Pop>
        <Pop t={t} at={K("o03", "already")} x={1000} y={170} w={820} h={220} rot={0.5}>
          <Sketch w={820} h={220} color={C.orange} />
          <div style={{ position: "absolute", left: 40, top: 30 }}><T size={40} font="mono" color={C.grey}>IF YOU ALREADY KNOW ARDUINO</T><T size={100} color={C.orange}>MEET THE NEWEST</T></div>
        </Pop>
        <Photo t={t} at={K("o03", "meet")} src="uno_r4_wifi.jpg" x={1000} y={450} w={390} aspect={1200 / 902} />
        <Photo t={t} at={K("o03", "newest")} src="uno_q_4gb.jpg" x={1430} y={450} w={390} aspect={1200 / 928} />
        <Pop t={t} at={K("o03", "meet")} x={1000} y={760} dy={4}><T size={30} font="mono" color={C.grey}>UNO R4 WIFI</T></Pop>
        <Pop t={t} at={K("o03", "newest")} x={1430} y={760} dy={4}><T size={30} font="mono" color={C.grey}>UNO Q</T></Pop>
        <Credit t={t} at={K("o03", "meet")} text="PHOTOS: ARDUINO" />
      </Sc>

      {/* o04: what is Arduino */}
      <Sc t={t} from={F("o04")} to={NX("o04")}>
        <Pop t={t} at={K("o04", "what")} x={0} y={70} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={110}>What is Arduino?</T></div></Pop>
        <Photo t={t} at={K("o04", "small")} src="uno_r3.jpg" x={640} y={300} w={600} />
        <Pop t={t} at={K("o04", "code")} x={70} y={340} w={440} h={400}>
          <Sketch w={440} h={400} color={C.ink} dash fill="rgba(0,0,0,0.28)" />
          <div style={{ position: "absolute", left: 30, top: 26 }}>
            {["void setup() {", "  ...", "}", "void loop() {", "  ...", "}"].map((l, i) => (
              <div key={i} style={{ fontFamily: "DtMono", fontWeight: 500, fontSize: 36, lineHeight: "56px", whiteSpace: "pre" }}>{colorize(l)}</div>
            ))}
          </div>
        </Pop>
        <Pop t={t} at={K("o04", "code")} x={70} y={270} dy={6}><T size={44} font="hand" color={C.copper}>CODE</T></Pop>
        <Arrow t={t} at={K("o04", "connects")} x1={520} y1={540} x2={625} y2={540} sw={8} />
        <Arrow t={t} at={K("o04", "to")} x1={1250} y1={540} x2={1345} y2={540} sw={8} color={C.copper} />
        <Pop t={t} at={K("o04", "real")} x={1360} y={250} dy={6}><T size={44} font="hand" color={C.copper}>THE REAL WORLD</T></Pop>
        {[[<IBulb key="b" on />, 1350, 340], [<ISun key="s" />, 1560, 340], [<ISpeaker key="p" on />, 1455, 560]].map(([el, x, y], i) => (
          <Pop key={i} t={t} at={K("o04", "world") - 0.35 + i * 0.12} x={x as number} y={y as number} w={190} h={190}>
            <div style={{ transform: "scale(1.1)" }}>{el}</div>
          </Pop>
        ))}
        <Tag t={t} at={K("o04", "world")} x={70} y={885} text="EXAMPLES (ILLUSTRATION)" />
        <Credit t={t} at={K("o04", "small")} text="PHOTO: ARDUINO" />
      </Sc>

      {/* n05: why, not just what to click */}
      <Sc t={t} from={F("n05")} to={NX("n05")}>
        <Pop t={t} at={LS("n05")} x={0} y={60} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.grey} style={{ letterSpacing: 4 }}>IN THIS COURSE</T></div></Pop>
        <Pop t={t} at={K("n05", "tell")} x={120} y={190} w={760} h={250} rot={-0.6}>
          <Sketch w={760} h={250} color={C.dim} dash />
          <div style={{ position: "absolute", left: 40, top: 28, display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ transform: "scale(0.9)" }}><ICursor /></div>
            <div><T size={40} font="mono" color={C.grey}>NOT JUST</T><T size={78} color={C.ink}>what to click</T></div>
          </div>
        </Pop>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}>
          <path d="M130 200 L870 430" stroke={C.orange} strokeWidth={10} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eo(prog(t, K("n05", "explain"), K("n05", "explain") + 0.35))} />
        </svg>
        <Pop t={t} at={K("n05", "why")} x={1040} y={190} w={760} h={250} rot={0.6}>
          <Sketch w={760} h={250} color={C.mint} />
          <div style={{ position: "absolute", left: 40, top: 28 }}><T size={40} font="mono" color={C.grey}>WE EXPLAIN</T><T size={110} color={C.mint}>WHY it works</T></div>
        </Pop>
        <Pop t={t} at={K("n05", "build")} x={380} y={560} w={1160} h={250}>
          <Sketch w={1160} h={250} color={C.copper} />
          <div style={{ position: "absolute", left: 50, top: 36 }}><T size={40} font="mono" color={C.grey}>SO YOU CAN</T><T size={110} color={C.copper}>BUILD WITH CONFIDENCE</T></div>
        </Pop>
        <Pop t={t} at={K("n05", "with", 2)} x={0} y={850} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={72} font="hand" color={C.grey}>with or without help</T></div></Pop>
      </Sc>

      {/* o07: the plan */}
      <Sc t={t} from={F("o07")} to={NX("o07")}>
        <Pop t={t} at={K("o07", "basics")} x={0} y={90} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={120} color={C.copper}>THE BASICS</T></div></Pop>
        {([["ARDUINO", "arduino", C.mint], ["BOARDS", "boards", C.copper], ["SOFTWARE", "software", C.orange], ["PINS", "pins", C.ink]] as const).map(([label, w, col], i) => (
          <React.Fragment key={label}>
            <Pop t={t} at={K("o07", w)} x={110 + i * 450} y={340} w={400} h={260} rot={i % 2 ? 0.8 : -0.8}>
              <Sketch w={400} h={260} color={col} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 84, textAlign: "center" }}><T size={label === "SOFTWARE" ? 66 : 80} color={col}>{label}</T></div>
            </Pop>
            {i > 0 && <Arrow t={t} at={K("o07", w) + 0.1} x1={110 + (i - 1) * 450 + 410} y1={470} x2={110 + i * 450 - 10} y2={470} sw={7} color={C.grey} />}
            <Pop t={t} at={K("o07", "watch") + i * 0.14} x={110 + i * 450 - 18} y={310} w={70} h={70} dy={6}>
              <div style={{ width: 70, height: 70, borderRadius: 35, background: C.bg, border: `5px solid ${col}`, display: "flex", alignItems: "center", justifyContent: "center" }}><T size={52} color={col}>{i + 1}</T></div>
            </Pop>
          </React.Fragment>
        ))}
        <Pop t={t} at={K("o07", "each")} x={0} y={680} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={64} font="hand" color={C.grey}>each video builds on the one before</T></div></Pop>
        <Arrow t={t} at={K("o07", "builds")} x1={300} y1={790} x2={1620} y2={790} sw={8} color={C.copper} dur={0.8} />
        <Pop t={t} at={K("o07", "order")} x={0} y={850} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={96} color={C.mint}>watch in order</T></div></Pop>
      </Sc>

      {/* o08: let's begin */}
      <Sc t={t} from={F("o08")} to={NX("o08")}>
        <Pop t={t} at={K("o08", "let")} x={0} y={340} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={240} color={C.mint}>LET'S BEGIN</T></div></Pop>
      </Sc>
    </>
  );
};

/* =====================================================================
   HOOK
   ===================================================================== */
export const S1: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sc t={t} from={F("l01")} to={NX("l02")}>
      <Photo t={t} at={K("l01", "blue")} src="uno_r3.jpg" x={560} y={250} w={800} />
      <Pop t={t} at={K("l02", "arduino")} x={0} y={60} w={1920} dy={10}>
        <div style={{ textAlign: "center" }}><T size={150} color={C.mint}>ARDUINO</T></div>
      </Pop>
      <Pop t={t} at={K("l02", "changed")} x={0} y={880} w={1920} dy={10}>
        <div style={{ textAlign: "center" }}><T size={68} color={C.copper}>changed how people learn electronics</T></div>
      </Pop>
      <Credit t={t} at={K("l01", "blue")} text="PHOTO: ARDUINO" />
    </Sc>
    <Sc t={t} from={F("k03")} to={NX("k03")}>
      {([["1", "WHAT", "it is", "what", C.mint], ["2", "HOW", "it works", "how", C.copper]] as const).map(([n, a, b, w, col], i) => (
        <Pop key={a} t={t} at={K("k03", w)} x={300 + i * 720} y={300} w={600} h={400} rot={i === 1 ? 1 : -1}>
          <Sketch w={600} h={400} color={col} />
          <div style={{ position: "absolute", left: 44, top: 30 }}>
            <T size={170} color={col}>{n}</T>
            <T size={96} style={{ marginTop: 6 }}>{a}</T>
            <T size={54} font="hand" color={C.grey} style={{ marginTop: 8 }}>{b}</T>
          </div>
        </Pop>
      ))}
    </Sc>
  </>
);

/* =====================================================================
   WHAT ARDUINO IS (board, software, language, open source)
   ===================================================================== */
const Strip: React.FC<{ t: number; from: number; to: number }> = ({ t, from, to }) => {
  const active = t < LS("l05") ? 0 : t < LS("l06") ? 1 : t < LS("m07") ? 2 : 3;
  const labelAt = [K("l05", "board"), K("l06", "software"), K("m07", "language")];
  const labels = ["BOARD", "SOFTWARE", "LANGUAGE"];
  return (
    <Sc t={t} from={from} to={to}>
      {labels.map((l, i) => {
        const shown = t >= labelAt[i];
        return (
          <Pop key={l} t={t} at={from + 0.2 + i * 0.2} x={150 + i * 560} y={50} w={500} h={100} dy={10}>
            <Sketch w={500} h={100} color={active === i + 1 ? C.mint : C.dim} fill={active === i + 1 ? "rgba(124,255,178,0.18)" : "transparent"} r={22} />
            <div style={{ position: "absolute", left: 28, top: 14, display: "flex", alignItems: "center", gap: 20 }}>
              <T size={64} color={active === i + 1 ? C.mint : C.dim}>{i + 1}</T>
              <T size={58} color={active === i + 1 ? C.ink : C.dim} style={{ opacity: shown ? 1 : 0 }}>{l}</T>
            </div>
          </Pop>
        );
      })}
    </Sc>
  );
};

export const S2: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Strip t={t} from={F("l05")} to={NX("m07")} />

    {/* l04: three things (numbers only, names come when spoken) */}
    <Sc t={t} from={F("l04")} to={NX("l04")}>
      {["1", "2", "3"].map((n, i) => (
        <Pop key={n} t={t} at={K("l04", "three") + i * 0.3} x={150 + i * 560} y={300} w={500} h={380}>
          <Sketch w={500} h={380} color={[C.mint, C.copper, C.ink][i]} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center" }}><T size={230} color={[C.mint, C.copper, C.ink][i]}>{n}</T></div>
        </Pop>
      ))}
      <Pop t={t} at={K("l04", "together")} x={0} y={760} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={90} font="hand" color={C.grey}>working together</T></div></Pop>
    </Sc>

    {/* l05 board */}
    <Sc t={t} from={F("l05")} to={NX("l05")}>
      <Photo t={t} at={K("l05", "board")} src="uno_r3.jpg" x={510} y={300} w={900}>
        <Callout t={t} at={K("l05", "microcontroller")} w={900} h={675} px={0.6875} py={0.657} rw={400} rh={125} lx={450} ly={-125} text="MICROCONTROLLER" sub="a tiny chip that runs your program" />
      </Photo>
      <Credit t={t} at={K("l05", "board")} text="PHOTO: ARDUINO" />
    </Sc>

    {/* l06 software */}
    <Sc t={t} from={F("l06")} to={NX("l06")}>
      <Photo t={t} at={K("l06", "software")} src="ide.png" x={100} y={250} w={880} aspect={1.6} />
      <Photo t={t} at={K("l06", "send")} src="uno_r3.jpg" x={1220} y={290} w={600} />
      <Arrow t={t} at={K("l06", "send") + 0.1} x1={1000} y1={520} x2={1200} y2={520} sw={8} />
      <Pop t={t} at={K("l06", "to")} x={1005} y={430} dy={6}><T size={44} font="mono" color={C.mint}>USB</T></Pop>
      <Pop t={t} at={K("l06", "write")} x={100} y={820} dy={6}><T size={44} font="hand" color={C.grey}>write code, send it to the board</T></Pop>
      <Credit t={t} at={K("l06", "software")} text="SCREENSHOT: ARDUINO IDE · PHOTO: ARDUINO" />
    </Sc>

    {/* m07 language */}
    <Sc t={t} from={F("m07")} to={NX("m07")}>
      <CodeBox t={t} at={K("m07", "programming")} />
      <Pop t={t} at={K("m07", "c")} x={1180} y={300} w={640} h={200} rot={1}>
        <Sketch w={640} h={200} color={C.mint} fill="rgba(7,38,28,0.9)" />
        <div style={{ position: "absolute", left: 36, top: 22 }}>
          <T size={110} color={C.mint}>C++</T>
        </div>
      </Pop>
      <Pop t={t} at={K("m07", "easy")} x={1180} y={540} w={640} h={200} rot={-1}>
        <Sketch w={640} h={200} color={C.copper} fill="rgba(7,38,28,0.9)" />
        <div style={{ position: "absolute", left: 36, top: 26 }}>
          <T size={54} color={C.copper}>+ easy Arduino</T>
          <T size={54} color={C.copper}>functions</T>
        </div>
      </Pop>
      <Tag t={t} at={K("m07", "programming")} x={110} y={885} text="EXAMPLE (ILLUSTRATION)" />
    </Sc>

    {/* l08 open source */}
    <Sc t={t} from={F("l08")} to={NX("l08")}>
      <Title t={t} at={K("l08", "much")} text="Much of Arduino is open source" w={1320} />
      <Pop t={t} at={K("l08", "open")} x={190} y={300} w={380} h={460}>
        <svg width={380} height={460} viewBox="0 0 380 460" style={{ filter: "url(#wob)" }}>
          <path d="M110 220 V130 a80 80 0 0 1 160 0 V150" stroke={C.copper} strokeWidth={22} fill="none" strokeLinecap="round" />
          <rect x={50} y={220} width={280} height={200} rx={28} fill="rgba(227,176,75,0.18)" stroke={C.copper} strokeWidth={10} />
          <circle cx={190} cy={304} r={26} fill={C.copper} /><rect x={180} y={310} width={20} height={56} rx={8} fill={C.copper} />
        </svg>
      </Pop>
      <Pop t={t} at={K("l08", "hardware")} x={700} y={290} w={520} h={190}>
        <Sketch w={520} h={190} color={C.ink} /><div style={{ position: "absolute", left: 40, top: 30 }}><T size={34} font="mono" color={C.grey}>OPEN LICENSES</T><T size={84} style={{ marginTop: 12 }}>HARDWARE</T></div>
      </Pop>
      <Pop t={t} at={K("l08", "software")} x={1280} y={290} w={520} h={190}>
        <Sketch w={520} h={190} color={C.ink} /><div style={{ position: "absolute", left: 40, top: 30 }}><T size={34} font="mono" color={C.grey}>OPEN LICENSES</T><T size={84} style={{ marginTop: 12 }}>SOFTWARE</T></div>
      </Pop>
      <Pop t={t} at={K("l08", "study")} x={700} y={560} w={1100} h={200} rot={-0.6}>
        <Sketch w={1100} h={200} color={C.mint} dash />
        <div style={{ position: "absolute", left: 50, top: 40 }}><T size={92} color={C.mint}>study it · build on it</T></div>
      </Pop>
      <Tag t={t} at={K("l08", "licenses")} x={700} y={800} text="OPEN LICENSES, PER ARDUINO" />
    </Sc>
  </>
);

/* ---------- sketch: setup and loop ---------- */
const IDE_W = 1100, IDE_H = 1100 / 1.6;
const Rect: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; color: string }> = ({ t, at, x, y, w, h, color }) => {
  const p = eo(prog(t, at, at + 0.5));
  if (p <= 0) return null;
  return (
    <svg width={IDE_W} height={IDE_H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "url(#wob)" }}>
      <rect x={x * IDE_W} y={y * IDE_H} width={w * IDE_W} height={h * IDE_H} rx={14} fill="rgba(124,255,178,0.08)" stroke={color} strokeWidth={7} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
    </svg>
  );
};
export const S3: React.FC<{ t: number }> = ({ t }) => (
  <Sc t={t} from={F("l09")} to={NX("l10")}>
    <Photo t={t} at={K("l09", "arduino")} src="ide.png" x={100} y={230} w={IDE_W} aspect={1.6}>
      <Rect t={t} at={K("l10", "setup")} x={0.125} y={0.13} w={0.4} h={0.15} color={C.mint} />
      <Rect t={t} at={K("l10", "loop")} x={0.125} y={0.305} w={0.5} h={0.16} color={C.copper} />
    </Photo>
    <Credit t={t} at={K("l09", "arduino")} text="SCREENSHOT: ARDUINO IDE" />
    <Pop t={t} at={K("l09", "sketch")} x={1290} y={160} w={540} h={170} rot={-1}>
      <Sketch w={540} h={170} color={C.ink} />
      <div style={{ position: "absolute", left: 36, top: 22 }}><T size={86}>a SKETCH</T><T size={36} font="hand" color={C.grey} style={{ marginTop: 4 }}>= an Arduino program</T></div>
    </Pop>
    <Pop t={t} at={K("l09", "two")} x={1290} y={380} w={540} h={290}>
      <Sketch w={540} h={290} color={C.mint} />
      <div style={{ position: "absolute", left: 36, top: 24 }}><T size={80} color={C.mint}>setup()</T>
        <Pop t={t} at={K("l10", "once")} x={0} y={96} w={470} dy={4}><T size={52} font="hand" color={C.ink}>runs ONCE, when the board powers on or resets</T></Pop></div>
    </Pop>
    <Pop t={t} at={K("l09", "parts")} x={1290} y={720} w={540} h={210}>
      <Sketch w={540} h={210} color={C.copper} />
      <div style={{ position: "absolute", left: 36, top: 24 }}><T size={80} color={C.copper}>loop()</T>
        <Pop t={t} at={K("l10", "again")} x={0} y={96} w={400} dy={4}><T size={52} font="hand" color={C.ink}>again and again</T></Pop></div>
    </Pop>
    <Pop t={t} at={K("l10", "again")} x={1720} y={740} dy={4}>
      <svg width={90} height={90} viewBox="0 0 90 90" style={{ filter: "url(#wob)" }}><path d="M70 30 A28 28 0 1 0 72 56" stroke={C.copper} strokeWidth={8} fill="none" strokeLinecap="round" /><path d="M72 18 L72 34 L56 32" stroke={C.copper} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </Pop>
  </Sc>
);

/* ---------- blink ---------- */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const t1 = K("l11", "turn", 1), tw1 = K("l11", "wait", 1), t2 = K("l11", "turn", 2), tw2 = K("l11", "wait", 2), t3 = K("l11", "loop");
  const hiIdx = t < t1 ? [] : t < tw1 ? [5] : t < t2 ? [6] : t < tw2 ? [7] : t < t3 ? [8] : [4, 5, 6, 7, 8, 9];
  const on = (t >= t1 && t < t2) || (t >= t3 && Math.floor((t - t3) / 1.0) % 2 === 0);
  const started = t >= t1;
  return (
    <Sc t={t} from={F("l11")} to={NX("l11")}>
      <CodeBox t={t} at={K("l11", "so")} hi={hiIdx} />
      <Pop t={t} at={t1} x={1250} y={250} w={500} h={560}>
        <Sketch w={500} h={560} color={C.ink} />
        <svg width={500} height={560} style={{ position: "absolute", left: 0, top: 0 }}>
          <circle cx={250} cy={230} r={on ? 140 : 100} fill={on ? "rgba(124,255,178,0.16)" : "transparent"} />
          <circle cx={250} cy={230} r={86} fill={on ? C.mint : "#143A2D"} stroke={C.ink} strokeWidth={6} style={{ filter: "url(#wob)" }} />
          <rect x={196} y={330} width={108} height={40} rx={8} fill={C.grey} /><rect x={218} y={370} width={14} height={80} fill={C.grey} /><rect x={270} y={370} width={14} height={80} fill={C.grey} />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center" }}><T size={64} color={on ? C.mint : C.dim}>{!started ? "LED" : on ? "ON" : "OFF"}</T></div>
      </Pop>
      <Tag t={t} at={K("l11", "so")} x={110} y={885} text="EXAMPLE (ILLUSTRATION)" />
      <Pop t={t} at={K("l11", "first")} x={1180} y={860} dy={6}><T size={52} font="hand" color={C.copper}>the first project almost everyone builds</T></Pop>
    </Sc>
  );
};

/* =====================================================================
   HOW IT WORKS: input, brain, output
   ===================================================================== */
const Flash = (t: number, at: number) => clamp(1 - Math.abs(t - (at + 0.35)) / 0.45);
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const CX = [120, 700, 1280];
  const cols = [C.mint, C.copper, C.orange];
  const frame = (i: number, label: string, at: number, flashAt: number, children: React.ReactNode) => (
    <Pop key={label} t={t} at={at} x={CX[i]} y={300} w={520} h={470} rot={i === 1 ? 0.6 : -0.6}>
      <Sketch w={520} h={470} color={cols[i]} sw={5 + 5 * Flash(t, flashAt)} fill={`rgba(7,38,28,${0.88})`} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 22, textAlign: "center" }}><T size={96} color={cols[i]}>{label}</T></div>
      {children}
    </Pop>
  );
  return (
    <Sc t={t} from={F("h01")} to={NX("h05")}>
      <Pop t={t} at={K("h01", "how")} x={0} y={70} w={1920} dy={10}><div style={{ textAlign: "center" }}><T size={110}>How an Arduino works</T></div></Pop>
      {/* h01: three empty slots */}
      {[0, 1, 2].map((i) => t < K("h02", "input") && (
        <Pop key={i} t={t} at={K("h01", "pattern") - 0.4 + i * 0.25} x={CX[i]} y={300} w={520} h={470}>
          <Sketch w={520} h={470} color={C.dim} dash />
          <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center" }}><T size={230} color={C.dim}>{i + 1}</T></div>
        </Pop>
      ))}
      {/* h02: input */}
      {t >= K("h02", "input") && frame(0, "INPUT", K("h02", "input"), K("h05", "input"), (
        <>
          <Pop t={t} at={K("h02", "button")} x={60} y={160} w={170} h={170} dy={6}><IButton /></Pop>
          <Pop t={t} at={K("h02", "sensor")} x={290} y={160} w={170} h={170} dy={6}><ISun /></Pop>
          <Pop t={t} at={K("h02", "button")} x={60} y={330} w={170} dy={4}><T size={40} font="mono" color={C.grey}>BUTTON</T></Pop>
          <Pop t={t} at={K("h02", "sensor")} x={290} y={330} w={170} dy={4}><T size={40} font="mono" color={C.grey}>SENSOR</T></Pop>
          <Pop t={t} at={K("h02", "something")} x={30} y={385} w={470} dy={4}><T size={36} font="hand" color={C.ink}>tells the board about the world</T></Pop>
        </>
      ))}
      {/* h03: brain */}
      {t >= K("h03", "brain") && frame(1, "BRAIN", K("h03", "brain"), K("h05", "brain"), (
        <>
          <Pop t={t} at={K("h03", "brain")} x={185} y={150} w={150} h={150} dy={6}><IChip /></Pop>
          <Pop t={t} at={K("h03", "microcontroller")} x={30} y={310} w={460} dy={4}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.grey}>MICROCONTROLLER</T></div></Pop>
          <Pop t={t} at={K("h03", "runs")} x={30} y={380} w={460} dy={4}><div style={{ textAlign: "center" }}><T size={52} font="hand" color={C.ink}>runs your program</T></div></Pop>
        </>
      ))}
      {t >= K("h03", "reads") && <Arrow t={t} at={K("h03", "reads")} x1={650} y1={540} x2={690} y2={540} sw={9} color={C.grey} />}
      {/* h04: output */}
      {t >= K("h04", "output") && frame(2, "OUTPUT", K("h04", "output"), K("h05", "output"), (
        <>
          <Pop t={t} at={K("h04", "light")} x={60} y={160} w={170} h={170} dy={6}><IBulb on /></Pop>
          <Pop t={t} at={K("h04", "sound")} x={290} y={160} w={170} h={170} dy={6}><ISpeaker on /></Pop>
          <Pop t={t} at={K("h04", "light")} x={60} y={330} w={170} dy={4}><T size={40} font="mono" color={C.grey}>LIGHT</T></Pop>
          <Pop t={t} at={K("h04", "sound")} x={290} y={330} w={170} dy={4}><T size={40} font="mono" color={C.grey}>SOUND</T></Pop>
        </>
      ))}
      {t >= K("h04", "turn") && <Arrow t={t} at={K("h04", "turn")} x1={1230} y1={540} x2={1270} y2={540} sw={9} color={C.grey} />}
      {/* h05: the pattern */}
      <Pop t={t} at={K("h05", "heart")} x={0} y={850} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={92} color={C.mint}>the heart of Arduino</T></div></Pop>
    </Sc>
  );
};

/* =====================================================================
   CLOSE
   ===================================================================== */
export const S9: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sc t={t} from={F("l25")} to={NX("l25")}>
      <Pop t={t} at={K("l25", "next")} x={0} y={70} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={46} font="mono" color={C.mint}>NEXT VIDEO</T></div></Pop>
      <Pop t={t} at={K("l25", "compare")} x={0} y={140} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={110}>All the boards compared</T></div></Pop>
      {Array.from({ length: 17 }).map((_, i) => (
        <Pop key={i} t={t} at={K("l25", "all") + i * 0.055} x={160 + (i % 6) * 270} y={380 + Math.floor(i / 6) * 175} w={250} h={150} rot={i % 2 ? 0.8 : -0.8}>
          <Sketch w={250} h={150} color={[C.mint, C.copper, C.ink][i % 3]} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 20, textAlign: "center" }}><T size={96} color={C.dim}>?</T></div>
        </Pop>
      ))}
      <Pop t={t} at={K("l25", "which")} x={0} y={930} w={1920} dy={8}><div style={{ textAlign: "center" }}><T size={70} font="hand" color={C.copper}>so you know which one is which</T></div></Pop>
    </Sc>
    <Sc t={t} from={F("l26")} to={NX("l26")}>
      <Pop t={t} at={K("l26", "subscribe")} x={0} y={700} w={1920} rot={-1}><div style={{ textAlign: "center" }}><T size={150} color={C.copper}>SUBSCRIBE</T></div></Pop>
    </Sc>
  </>
);
