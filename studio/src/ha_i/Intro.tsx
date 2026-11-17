import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { W, FPS, TOTAL, BG, FONT, HF, loadFonts, prog, eo, eb } from "./common";
import { LIB } from "./sfx_lib";

/* ===== Intro: hook with REAL clips (voice l01) + the real board (voice l02). Then Part 2 (silent 3D build). ===== */
const CLIP = (n: string) => staticFile(`shw/clips/${n}.mp4`);
const VD = [6.7495, 6.2245]; const VS = [0.3, 0.3 + 6.7495 + 0.3];                  // l01, l02 (atempo 1.08), 0.3 s gap
// words in l01 (s into the clip): "detect smoke" ~1.75, "rising temperatures" ~3.2, "WhatsApp alert" ~5.0; pictures lead by 0.15
const SMK = VS[0] + 1.75 - 0.15, HEA = VS[0] + 3.2 - 0.15, ALR = VS[0] + 5.0 - 0.15;
// words in l02: "one Arduino" ~1.98, "one relay board" ~3.9, "three sensors" ~5.1
const ARD = VS[1] + 1.98 - 0.15, REL = VS[1] + 3.9 - 0.15, SEN = VS[1] + 5.1 - 0.15;
export const INTRO_S = 14.4;

const win = (t: number, a: number, b: number, fi = 0.2, fo = 0.2) => Math.min(prog(t, a, a + fi), 1 - prog(t, b - fo, b));
const Card: React.FC<{ x: number; y: number; w: number; h: number; col: string; o: number; dy?: number; children: React.ReactNode }> = ({ x, y, w, h, col, o, dy = 0, children }) => (
  <div style={{ position: "absolute", left: x, top: y + dy, width: w, height: h, borderRadius: 26, overflow: "hidden", border: `5px solid ${col}`, boxShadow: "0 18px 50px rgba(0,0,0,0.55)", opacity: o, background: "#000" }}>{children}</div>
);
const Pill: React.FC<{ x: number; y: number; o: number; text: string; col: string; size?: number }> = ({ x, y, o, text, col, size = 38 }) => (
  o <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,0)", opacity: o, whiteSpace: "nowrap", background: "rgba(14,16,20,0.92)", borderRadius: 14, padding: "4px 16px", borderBottom: `6px solid ${col}`, fontFamily: HF, fontWeight: 700, fontSize: size, color: "#fff", letterSpacing: 1.5 }}>{text}</div>
);
const Head: React.FC<{ o: number; title: string; sub?: string; col: string }> = ({ o, title, sub, col }) => (
  o <= 0 ? null : <div style={{ position: "absolute", left: 50, right: 50, top: 150, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 24}px)` }}>
    <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 84, color: col, letterSpacing: 2, lineHeight: 1 }}>{title}</div>
    {sub ? <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 34, color: "#D5D8DE", marginTop: 12 }}>{sub}</div> : null}
  </div>
);
const Clip: React.FC<{ src: string; from: number; at: number; dur: number; w: number; h: number }> = ({ src, from, at, dur, w, h }) => (
  <Sequence from={Math.round(at * FPS)} durationInFrames={Math.max(1, Math.round(dur * FPS))}>
    <OffthreadVideo src={CLIP(src)} startFrom={Math.round(from * FPS)} muted style={{ width: w, height: h, objectFit: "cover" }} />
  </Sequence>
);

/* real board photo (1280x548) with call-outs; boxes in photo pixels */
const BOXES = [
  { t: ARD, name: "ARDUINO UNO R4 WiFi", col: "#3EA6FF", r: [676, 303, 750, 392] },
  { t: REL, name: "8-CHANNEL RELAY", col: "#4FE3B5", r: [484, 323, 666, 388] },
  { t: SEN, name: "DHT22", col: "#FFB02E", r: [773, 336, 807, 397] },
  { t: SEN + 0.15, name: "BH1750", col: "#9FD0FF", r: [806, 370, 834, 400] },
  { t: SEN + 0.3, name: "MQ-2", col: "#FFD21F", r: [841, 348, 882, 395] },
];
const Board: React.FC<{ t: number }> = ({ t }) => {
  const a = 7.2; if (t < a) return null;
  const VW = 1040, VH = 640;
  const z = eo(prog(t, a + 1.4, a + 2.4));
  const s = 0.8125 + (1.85 - 0.8125) * z;
  const fx = 440, fy = 190;                                           // zoom window top-left in photo px
  const tx = -fx * s * z, ty = -fy * s * z + (VH - 548 * s) / 2 * (1 - z);
  const o = win(t, a, INTRO_S, 0.3, 0.3);
  const lab = (x: number, y: number, p: number, text: string, col: string, sz = 30) => <Pill x={x} y={y} o={p} text={text} col={col} size={sz} />;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Head o={eb(prog(t, a, a + 0.4))} title="ONE BOARD" sub="the real parts of the project" col="#FF8A1F" />
      <div style={{ position: "absolute", left: (W - VW) / 2, top: 580, width: VW, height: VH, borderRadius: 26, overflow: "hidden", border: "5px solid #FF8A1F", boxShadow: "0 18px 50px rgba(0,0,0,0.55)", background: "#111" }}>
        <div style={{ position: "absolute", left: tx, top: ty, width: 1280 * s, height: 548 * s }}>
          <Img src={staticFile("ha3d/photo_board.jpg")} style={{ width: 1280 * s, height: 548 * s, display: "block" }} />
          {BOXES.map((b, i) => { const p = eb(prog(t, b.t, b.t + 0.3)); if (p <= 0) return null; const [x0, y0, x1, y1] = b.r;
            return <div key={i} style={{ position: "absolute", left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: (y1 - y0) * s, border: `4px solid ${b.col}`, borderRadius: 6, opacity: Math.min(1, p), boxShadow: `0 0 18px ${b.col}` }} />; })}
        </div>
      </div>
      {/* labels under the picture, one at a time */}
      {lab(W / 2, 1300, eb(prog(t, ARD, ARD + 0.25)) * (1 - prog(t, REL - 0.15, REL)), "ONE ARDUINO", "#3EA6FF", 50)}
      {lab(W / 2, 1300, eb(prog(t, REL, REL + 0.25)) * (1 - prog(t, SEN - 0.15, SEN)), "ONE RELAY BOARD", "#4FE3B5", 50)}
      {lab(W / 2, 1300, eb(prog(t, SEN, SEN + 0.25)), "THREE SENSORS", "#FFB02E", 50)}
      {BOXES.slice(2).map((b, i) => lab(W / 2 - 280 + i * 280, 1400, eb(prog(t, b.t + 0.1, b.t + 0.35)), b.name, b.col, 30))}
    </AbsoluteFill>
  );
};

/* sound: only at measured moments (relay click at the light, WhatsApp ping at the alert); same sound for the same kind */
type S = { at: number; n: string; k: number };
const SFX: S[] = [];
const ON: Record<string, number> = { switch_click_1: 0.06, ui_pop_2: 0.0 };
const sn = (at: number, n: string, k = 1) => SFX.push({ at: Math.max(0, at - (ON[n] ?? 0)), n: `lib_${n}`, k });
sn(1.0, "ui_slide_in_1", 0.9); sn(2.8, "ui_slide_in_1", 0.9); sn(4.3, "ui_slide_in_1", 0.9); sn(7.2, "ui_slide_in_1", 0.9);
sn(SMK, "switch_click_1", 1.2); sn(HEA, "switch_click_1", 1.2); sn(ALR, "ui_pop_2", 0.9);
[ARD, REL, SEN].forEach((x) => sn(x, "ui_pop_1", 0.7));

export const Intro: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(); const t = frame / FPS;
  const WW = 560, WH = Math.round(560 * 1260 / 540), CW = 720, CH = Math.round(720 * 850 / 478);
  const b1 = win(t, 1.0, 2.95, 0.15, 0.15), b2 = win(t, 2.8, 4.45, 0.15, 0.15), b3 = win(t, 4.3, 7.3, 0.15, 0.2);
  const q = win(t, 0, 1.1, 0.2, 0.2);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, #1C2027 0%, ${BG} 70%)` }}>
      {q > 0 ? <AbsoluteFill style={{ opacity: q, alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", fontFamily: HF, fontWeight: 700, letterSpacing: 3, lineHeight: 1.02 }}>
          <div style={{ fontSize: 120, color: "#FFFFFF" }}>WHAT IF YOUR</div>
          <div style={{ fontSize: 120, color: "#FF8A1F" }}>HOME COULD...</div>
        </div></AbsoluteFill> : null}
      {/* beat 1: smoke -> yellow light (real clip, reaction at SMK) */}
      {b1 > 0 ? <AbsoluteFill style={{ opacity: b1 }}>
        <Head o={1} title="DETECT SMOKE" sub="gas near the MQ-2 → yellow light" col="#FFD21F" />
        <Card x={(W - CW) / 2} y={480} w={CW} h={CH} col="#FFD21F" o={1} dy={(1 - eo(prog(t, 1.0, 1.25))) * 60}><Clip src="smoke_cam" from={3.75 - (SMK - 1.0)} at={1.0} dur={2.0} w={CW} h={CH} /></Card>
        <Pill x={W / 2} y={480 + CH + 24} o={eb(prog(t, SMK, SMK + 0.2))} text="YELLOW LIGHT ON" col="#FFD21F" />
      </AbsoluteFill> : null}
      {/* beat 2: heat -> light (real clip, reaction at HEA) */}
      {b2 > 0 ? <AbsoluteFill style={{ opacity: b2 }}>
        <Head o={1} title="SENSE HEAT" sub="rising temperature near the DHT22" col="#FFB02E" />
        <Card x={(W - CW) / 2} y={480} w={CW} h={CH} col="#FFB02E" o={1} dy={(1 - eo(prog(t, 2.8, 3.05))) * 60}><Clip src="temp_cam" from={23.8 - (HEA - 2.8)} at={2.8} dur={1.8} w={CW} h={CH} /></Card>
        <Pill x={W / 2} y={480 + CH + 24} o={eb(prog(t, HEA, HEA + 0.2))} text="WARNING LIGHT ON" col="#FFB02E" />
      </AbsoluteFill> : null}
      {/* beat 3: WhatsApp alert (real clip, alert at ALR) */}
      {b3 > 0 ? <AbsoluteFill style={{ opacity: b3 }}>
        <Head o={1} title="WHATSAPP ALERT" sub="before you even notice" col="#25D366" />
        <Card x={(W - WW) / 2} y={470} w={WW} h={WH} col="#25D366" o={1} dy={(1 - eo(prog(t, 4.3, 4.55))) * 60}><Clip src="smoke_wa" from={14.1 - (ALR - 4.3)} at={4.3} dur={3.0} w={WW} h={WH} /></Card>
      </AbsoluteFill> : null}
      <Board t={t} />
      <Audio src={staticFile("ha3d/music.mp3")} volume={(f) => 0.045 * interpolate(f, [0, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {VS.map((v, i) => (
        <Sequence key={"vo" + i} from={Math.round(v * FPS)} durationInFrames={Math.round(VD[i] * FPS) + 4}>
          <Audio src={staticFile(`ha3d/voice/l${String(i + 1).padStart(2, "0")}.wav`)} volume={1} />
        </Sequence>
      ))}
      {SFX.map((s, i) => { const L = LIB[s.n]; if (!L) return null; const len = Math.round(Math.min(L.s, 1.2) * FPS) + 3; return (
        <Sequence key={i} from={Math.round(s.at * FPS)} durationInFrames={len}>
          <Audio src={staticFile(`ha3d/sfx/${s.n}.wav`)} volume={(f) => 0.55 * Math.min(1, L.v * 1.6 * s.k) * interpolate(f, [0, Math.max(1, len - 8), len], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>); })}
    </AbsoluteFill>
  );
};
