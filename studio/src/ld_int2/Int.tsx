import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { C, CAPS, FONT, FPS, HF, LEAD, MF, TOTAL, VOICE, clamp, eb, eo, loadFonts, mix, prog, tw } from "./common";
import { Scene3D, S } from "./Scene3D";

const LD = 0.15, X0 = 90, CW = 880;
/* key times (voice time, seconds), from the checked word times */
const T = { poll: 3.2, intro: 7.76, main: 9.88, pressA: 12.45, pulseA: 12.9, pulseB: 13.75, susp: 13.6, save: 14.5, isr: 16.2, resume: 19.92, rules: 22.7 };

const pop = (t: number, at: number, d = 0.4) => eb(prog(t, at, at + d));
const Win: React.FC<{ t: number; a: number; b: number; fi?: number; fo?: number; children: React.ReactNode }> = ({ t, a, b, fi = 0.2, fo = 0.2, children }) => {
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
  return <div style={{ position: "absolute", inset: 0, opacity: o }}>{children}</div>;
};
const Head: React.FC<{ t: number; at: number; step: string; title: string; col?: string }> = ({ t, at, step, title, col = C.hi }) => {
  const p = pop(t, at - LD, 0.45);
  return (
    <div style={{ position: "absolute", left: X0, top: 165, width: 800, opacity: clamp(p * 1.5), transform: `translateX(${mix(-40, 0, eo(p))}px)` }}>
      <div style={{ fontFamily: MF, fontSize: 26, fontWeight: 700, color: col, letterSpacing: 3 }}>{step}</div>
      <div style={{ fontFamily: HF, fontSize: 84, fontWeight: 700, color: C.ink, lineHeight: 1, textTransform: "uppercase", letterSpacing: 1, marginTop: 4 }}>{title}</div>
    </div>
  );
};
const Block: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; label: string; col: string; fill?: boolean; hatch?: boolean; fs?: number; ink?: string }> = ({ t, at, x, y, w, h, label, col, fill = true, hatch = false, fs = 30, ink }) => {
  const p = prog(t, at - LD, at - LD + 0.35);
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w * eo(p), height: h, overflow: "hidden", border: `3px solid ${col}`, borderRadius: 8, background: hatch ? `repeating-linear-gradient(135deg, ${C.card} 0 8px, #2a3550 8px 16px)` : fill ? col : C.card, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: fs, letterSpacing: 1, textTransform: "uppercase", color: ink ?? (fill && !hatch ? C.dark : C.ink) }}>{label}</div>
    </div>
  );
};
const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; col: string; fs?: number; dark?: boolean }> = ({ t, at, x, y, text, col, fs = 24, dark = true }) => {
  const p = pop(t, at - LD);
  if (p <= 0.01) return null;
  return <div style={{ position: "absolute", left: x, top: y, opacity: clamp(p * 1.5), transform: `scale(${mix(0.85, 1, p)})`, transformOrigin: "left top", fontFamily: MF, fontWeight: 700, fontSize: fs, color: dark ? C.dark : "#FFFFFF", background: col, padding: "8px 16px", borderRadius: 4, whiteSpace: "nowrap" }}>{text}</div>;
};
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS.find((c) => t >= c.a - 0.02 && t < c.b);
  if (!cap) return null;
  return <div style={{ position: "absolute", left: X0, width: CW, top: 1340, textAlign: "center" }}><span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 56, color: C.ink, lineHeight: 1.45, background: "rgba(255,255,255,0.88)", padding: "4px 20px", borderRadius: 14, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{cap.text}</span></div>;
};

/* ---------- hook ---------- */
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const line = (txt: string, y: number, at: number, col = C.ink) => {
    const p = pop(t, at - LD, 0.4);
    return <div style={{ position: "absolute", left: X0, top: y, fontFamily: HF, fontWeight: 700, fontSize: 104, lineHeight: 1, color: col, textTransform: "uppercase", opacity: clamp(p * 1.4), transform: `translateX(${mix(-60, 0, eo(p))}px)`, whiteSpace: "nowrap" }}>{txt}</div>;
  };
  return (
    <Win t={t} a={-0.3} b={T.poll} fi={0.05} fo={0.15}>
      <div style={{ position: "absolute", left: X0, top: 165, fontFamily: MF, fontSize: 26, fontWeight: 700, color: C.warm, letterSpacing: 3 }}>// MICROCONTROLLER · ESP32</div>
      {line("How does a chip", 215, 0.0)}
      {line("know a button", 325, 0.9)}
      {line("was pressed?", 435, 1.9, C.warm)}
    </Win>
  );
};

/* ---------- 01 polling ---------- */
const Polling: React.FC<{ t: number }> = ({ t }) => {
  const a = T.poll, b = T.intro;
  const sp = 160 + 300 * prog(t, a, b);
  const off = ((t - a) * sp) % 190;
  return (
    <Win t={t} a={a} b={b} fi={0.1} fo={0.1}>
      <Head t={t} at={a} step="01 · ONE WAY" title="Polling" col={C.mute} />
      <div style={{ position: "absolute", left: X0, top: 330, width: CW, height: 96, background: C.card, border: `3px solid ${C.line}`, borderRadius: 10, overflow: "hidden" }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: 10 + i * 190 - off, top: 14, width: 170, height: 62, border: `3px solid ${C.ink}`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MF, fontWeight: 700, fontSize: 28, color: C.ink }}>pin HIGH?</div>
        ))}
      </div>
      <Chip t={t} at={tw("polling", 3)} x={X0} y={445} text="THE CHIP ASKS · AGAIN · AND AGAIN" col={C.ink} fs={26} dark={false} />
      <Chip t={t} at={tw("checks")} x={X0} y={500} text="EXAMPLE (ILLUSTRATION)" col={C.warm} fs={20} />
    </Win>
  );
};

/* ---------- 02 interrupt: CPU lane ---------- */
const Interrupt: React.FC<{ t: number }> = ({ t }) => {
  const a = T.intro, b = T.rules;
  const L = 410, H = 96;
  const status = t < T.main ? ["WAITING FOR A JOB", C.mute] : t < T.susp ? ["RUNNING THE MAIN JOB", C.go] : t < T.save ? ["SUSPENDED", C.mute] : t < T.isr ? ["SAVING ITS STATE", C.hi] : t < T.resume ? ["RUNNING THE ISR", C.warm] : ["BACK TO THE MAIN JOB", C.go];
  const flag = pop(t, T.pulseA - LD, 0.4);
  return (
    <Win t={t} a={a} b={b} fi={0.1} fo={0.25}>
      <Head t={t} at={a} step="02 · A BETTER WAY" title="Interrupt" col={C.warm} />
      <div style={{ position: "absolute", left: X0 - 6, top: L - 10, width: CW + 12, height: H + 20, background: C.card, border: `2px solid ${C.line}`, borderRadius: 12 }} />
      <div style={{ position: "absolute", left: X0, top: L - 50, fontFamily: MF, fontWeight: 700, fontSize: 22, color: C.mute, letterSpacing: 2 }}>CPU TIMELINE →</div>
      <Block t={t} at={T.main} x={X0} y={L} w={290} h={H} label="Main job" col={C.go} ink="#FFFFFF" />
      <Block t={t} at={T.susp} x={X0 + 300} y={L} w={100} h={H} label="Suspend" col={C.mute} hatch fs={22} ink={C.ink} />
      <Block t={t} at={T.save} x={X0 + 410} y={L} w={170} h={H} label="Save state" col={C.ink} fill={false} fs={28} />
      <Block t={t} at={T.isr} x={X0 + 590} y={L} w={160} h={H} label="ISR" col={C.warm} fs={44} />
      <Block t={t} at={T.resume} x={X0 + 760} y={L} w={120} h={H} label="Main" col={C.go} fs={30} ink="#FFFFFF" />
      {flag > 0.01 && (
        <div style={{ position: "absolute", left: X0 + 300, top: L - 96, opacity: clamp(flag * 1.5), transform: `translateY(${mix(-14, 0, eo(flag))}px)` }}>
          <div style={{ fontFamily: MF, fontWeight: 700, fontSize: 22, color: C.dark, background: C.warm, padding: "7px 14px", borderRadius: 4, whiteSpace: "nowrap" }}>BUTTON PRESSED</div>
          <div style={{ width: 0, height: 36, borderLeft: `3px solid ${C.warm}`, marginLeft: 14 }} />
        </div>
      )}
      <div style={{ position: "absolute", left: X0, top: L + H + 28, fontFamily: HF, fontWeight: 700, fontSize: 46, color: status[1] as string, textTransform: "uppercase", letterSpacing: 1 }}>{status[0]}</div>
      <Chip t={t} at={tw("interrupt", 17, 0) - 0.1} x={X0 + 480} y={L + H + 40} text="INTERRUPT SERVICE ROUTINE" col={C.warm} fs={21} />
      <Chip t={t} at={T.main + 0.3} x={X0 + 650} y={L - 56} text="EXAMPLE (ILLUSTRATION)" col={C.mute} fs={18} dark />
    </Win>
  );
};

/* ---------- 03 ESP32 rules ---------- */
const Rules: React.FC<{ t: number }> = ({ t }) => {
  const a = T.rules, b = VOICE + 0.2;
  const tUse = tw("attach");
  const row = (y: number, at: number, ok: boolean, text: string) => {
    const p = pop(t, at - LD, 0.45);
    if (p <= 0.01) return null;
    const col = ok ? C.go : C.red;
    return (
      <div key={text} style={{ position: "absolute", left: X0, top: y, width: CW, height: 64, opacity: clamp(p * 1.5), transform: `translateX(${mix(40, 0, eo(p))}px)`, background: C.card, border: `3px solid ${col}`, borderRadius: 10, display: "flex", alignItems: "center", gap: 22, padding: "0 26px" }}>
        <div style={{ width: 42, height: 42, borderRadius: 21, background: col, color: "#FFFFFF", fontFamily: HF, fontWeight: 700, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>{ok ? "✓" : "✕"}</div>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 44, color: C.ink, textTransform: "uppercase", letterSpacing: 0.5 }}>{text}</div>
      </div>
    );
  };
  const cp = pop(t, tUse - LD, 0.45);
  const q = pop(t, T.rules + 10.6, 0.5);
  const showQ = t > 33.3;
  return (
    <Win t={t} a={a} b={b} fi={0.2} fo={0.1}>
      <Head t={t} at={a} step="03 · ON AN ESP32" title="The rules" col={C.go} />
      {cp > 0.01 && !showQ && (
        <div style={{ position: "absolute", left: X0, top: 310, width: CW, height: 112, opacity: clamp(cp * 1.5), transform: `scale(${mix(0.94, 1, eo(cp))})`, background: C.card, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "0 26px", display: "flex", alignItems: "center", fontFamily: MF, fontWeight: 700, fontSize: 34, color: C.ink, whiteSpace: "nowrap" }}>
          <span style={{ color: C.ink }}>attachInterrupt</span>
          <span style={{ color: C.mute }}>(pin, isr, </span>
          <span style={{ color: C.warm }}>RISING</span>
          <span style={{ color: C.ink }}>);</span>
        </div>
      )}
      {!showQ && (<>
        {row(1100, tw("Keep"), true, "Short and fast")}
        {row(1170, tw("delay"), false, "No delay() inside")}
        {row(1240, tw("Shared"), true, "Shared variable: volatile")}
      </>)}
      {showQ && q > -1 && (
        <>
          <div style={{ position: "absolute", left: X0, top: 318, width: CW, fontFamily: HF, fontWeight: 700, fontSize: 84, lineHeight: 1.02, color: C.ink, textTransform: "uppercase", opacity: clamp(pop(t, 33.25, 0.4) * 1.5), transform: `translateY(${mix(30, 0, eo(pop(t, 33.25, 0.4)))}px)` }}>What are you using interrupts for?</div>
          <Chip t={t} at={tw("Tell")} x={X0} y={1110} text="TELL ME IN THE COMMENTS" col={C.warm} fs={34} />
        </>
      )}
    </Win>
  );
};

/* ---------- audio cues ---------- */
const cue = (w: string, after: number, name: string, vol = 0.1, d = 0.2, nth = 0): [number, string, number] => [tw(w, after, nth) - d, name, vol];
const CUES = (): [number, string, number][] => {
  const L: [number, string, number][] = [];
  L.push([T.poll - 0.05, "swish_fast_1", 0.05], [T.rules - 0.1, "swish_fast_1", 0.05]);
  L.push(cue("polling", 3, "ui_pop_1", 0.1), cue("It", 4, "ui_pop_2", 0.08));
  L.push(cue("chip", 9, "ui_pop_1", 0.08), [T.main - 0.1, "ui_confirm_2", 0.1]);
  L.push([T.pressA, "impact_soft_1", 0.2], [T.pulseA, "data_blips_1", 0.14], [T.susp - 0.05, "ui_pop_2", 0.12]);
  L.push([T.save - 0.1, "ui_pop_1", 0.1], [T.isr - 0.1, "ui_confirm_2", 0.14], [T.resume - 0.1, "ui_pop_2", 0.12]);
  L.push(cue("attach", 24, "ui_pop_1", 0.1), cue("Keep", 26, "ui_pop_2", 0.1), cue("delay", 29, "impact_soft_1", 0.14, 0.15), cue("volatile", 32, "ui_pop_1", 0.1), cue("What", 33, "ui_confirm_2", 0.14), cue("comments", 35, "ui_pop_2", 0.1));
  L.push([VOICE + 0.2, "success_chime_1", 0.1]);
  return L;
};

/* ---------- 3D state ---------- */
const camAt = (t: number): { p: [number, number, number]; l: [number, number, number] } => {
  const drift = Math.sin(t * 0.3) * 0.5;
  const base = { p: [5.5 + drift, 74, 26] as [number, number, number], l: [5.5, 0, 1.5] as [number, number, number] };
  const rules = { p: [5.5 + drift, 70, 36] as [number, number, number], l: [5.5, 0, 7.0] as [number, number, number] };
  const k = eo(prog(t, T.rules - 0.3, T.rules + 0.9));
  return { p: base.p.map((v, i) => mix(v, rules.p[i], k)) as [number, number, number], l: base.l.map((v, i) => mix(v, rules.l[i], k)) as [number, number, number] };
};
const stateAt = (t: number): S => {
  // board: spins in over the breadboard, flips to show the back, lands at ~2.9 s
  const fl = eo(prog(t, -0.3, 1.7));
  const bFlip = (1 - fl) * Math.PI * 2 * 1;            // one full turn about the long axis
  const bYaw = (1 - eo(prog(t, 0.3, 2.6))) * 0.9;       // swings round to straight
  const land = prog(t, 1.9, 3.0);
  const bY = (1 - eo(land)) * 14 + Math.max(0, Math.sin(Math.min(1, prog(t, 3.0, 3.25)) * Math.PI)) * 0.5;
  const btnY = (1 - eo(prog(t, 3.0, 3.35))) * 18;
  const wires = eo(prog(t, 3.4, 3.9));
  let outline = C.ink, outlineA = 0, ring = -1, burst = 0;
  if (t >= T.poll && t < T.intro) { const x = t - T.poll; ring = (x + 0.35 * x * x) % 1; }
  if (t >= T.main && t < T.susp) { outline = C.ink; outlineA = 0.9; }
  else if (t >= T.susp && t < T.save) { outline = C.hi; outlineA = 0.9; burst = prog(t, T.susp, T.save); }
  else if (t >= T.save && t < T.isr) { outline = C.ink; outlineA = Math.sin(t * 22) > 0 ? 0.9 : 0.25; }
  else if (t >= T.isr && t < T.resume) { outline = C.warm; outlineA = 1; }
  else if (t >= T.resume && t < T.rules + 0.5) { outline = C.ink; outlineA = 0.9; }
  const press = eo(prog(t, T.pressA, T.pressA + 0.18)) * (1 - eo(prog(t, T.pulseB + 0.1, T.pulseB + 0.4)));
  const pulse = t < T.pulseA ? 0 : t < T.save ? prog(t, T.pulseA, T.pulseB) : 0;
  const bZ = (1 - eo(land)) * 8.5;
  return { t, cam: camAt(t), bZ, bY, bFlip, bYaw, bTilt: 0, btnY, press, wires, pulse, ring, outline, outlineA, burst, shadow: 1 };
};

export const IntVideo: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS - LEAD;
  const flash = t >= T.intro && t < T.intro + 0.35 ? 1 - prog(t, T.intro, T.intro + 0.35) : 0;
  const musicLevel = (f: number) => { const x = f / FPS - LEAD; if (x < T.poll) return 0; if (x > VOICE + 0.1) return 0.07; return 0.032; };
  const cues = CUES();
  const showLogo = t > 3.3 && t < VOICE + 0.2;
  const endA = VOICE + 0.2;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #F4F3F0 0%, ${C.bg} 75%, #D4D3CE 100%)` }}>
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} camera={{ fov: 45, position: [4.5, 64, 26], near: 1, far: 300 }}>
          <Scene3D s={stateAt(t)} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Hook t={t} /><Polling t={t} /><Interrupt t={t} /><Rules t={t} />
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: C.warm, opacity: flash * 0.28 }} />}
      <Captions t={t} />
      {t > endA - 0.05 && (<div style={{ position: "absolute", inset: 0, background: C.navy, opacity: eo(prog(t, endA, endA + 0.6)), display: "flex", alignItems: "center", justifyContent: "center" }}><Img src={staticFile("shw/logo_t.png")} style={{ width: 380 }} /></div>)}
      {showLogo && <div style={{ position: "absolute", right: 100, top: 160, width: 96, height: 96, borderRadius: 22, background: C.navy, display: "flex", alignItems: "center", justifyContent: "center" }}><Img src={staticFile("shw/logo_t.png")} style={{ width: 66 }} /></div>}
      <Sequence from={Math.round(LEAD * FPS)}><Audio src={staticFile("shw/int_voice.mp3")} volume={1} /></Sequence>
      <Sequence from={0}><Audio src={staticFile("int/hook_sfx.wav")} volume={0.55} /></Sequence>
      <Audio src={staticFile("shw/music.mp3")} loop volume={(f) => musicLevel(f) * interpolate(f, [0, 20, TOTAL - 60, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {cues.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((LEAD + at) * FPS))} durationInFrames={Math.round(1.3 * FPS)}>
          <Audio src={staticFile(`shw/sfx/${name}.wav`)} volume={(f) => vol * interpolate(f, [0, 28, 39], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
