import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { W, H, FPS, TOTAL, BG, FONT, HF, loadFonts, prog, eo, eb } from "./common";
import { LIB } from "./sfx_lib";

/* ===== Part 3: proofs (real clips) + control + end. Silent real clips; sounds added only at moments measured in the footage. ===== */
const CLIP = (n: string) => staticFile(`shw/clips/${n}.mp4`);

// voice-driven timeline: clips l08..l13 (atempo 1.08) with 0.3 s gaps, first one at 0.4 s
const VD3 = [8.5212, 5.7082, 6.4460, 4.8213, 6.0799, 11.3402];
const VS3: number[] = []; { let t = 0.4; VD3.forEach((d) => { VS3.push(t); t += d + 0.3; }); }
const S_SMOKE: [number, number] = [0, VS3[1] - 0.1], S_HEAT: [number, number] = [VS3[1] - 0.35, VS3[2] - 0.15], S_DARK: [number, number] = [VS3[2] - 0.35, VS3[3] - 0.2];
const S_LAP: [number, number] = [VS3[3] - 0.25, VS3[4] - 0.2], S_WA: [number, number] = [VS3[4] - 0.25, VS3[5] - 0.1], S_END: [number, number] = [VS3[5] - 0.15, 46.5];

// real moments measured in the footage (source seconds): smoke cam reaction 3.75, smoke WhatsApp alert 14.1, heat cam reaction 23.8, heat WhatsApp alert 36.4
// they are pinned to the spoken words: "the red light turns on" (l08 4.58 s in), "a WhatsApp warning arrives" (l08 ~7.0), "warning light turns on" (l09 2.67), "another alert arrives" (l09 ~4.45); pictures lead by 0.15 s
const SMOKE_REACT = VS3[0] + 4.7 - 0.15, SMOKE_CAM_AT = SMOKE_REACT - 3.75, SMOKE_ALERT = VS3[0] + 7.3 - 0.15, SMOKE_WA_FROM = 14.1 - SMOKE_ALERT;
const HEAT_A = S_HEAT[0], HEAT_REACT = VS3[1] + 2.67 - 0.15 - HEAT_A, HEAT_ALERT = VS3[1] + 4.45 - 0.15 - HEAT_A, HEAT_WA_FROM = 36.4 - HEAT_ALERT, HEAT_WA_IN = HEAT_ALERT - 1.4;
const HEAT_JUMP = HEAT_REACT - 1.9;                      // the real clip needs ~20 s of waiting: we cut it, reaction is 1.9 s after the cut

/* ---------- pieces ---------- */
type Seg = { at: number; dur: number; src: string; from: number; rate?: number };
const Segs: React.FC<{ segs: Seg[]; w: number; h: number; base: number }> = ({ segs, w, h, base }) => (
  <>
    {segs.map((s, i) => (
      <Sequence key={i} from={Math.round((base + s.at) * FPS)} durationInFrames={Math.max(1, Math.round(s.dur * FPS))}>
        <OffthreadVideo src={CLIP(s.src)} startFrom={Math.round(s.from * FPS)} playbackRate={s.rate ?? 1} muted style={{ width: w, height: h, objectFit: "cover" }} />
      </Sequence>
    ))}
  </>
);
const Card: React.FC<{ x: number; y: number; w: number; h: number; col: string; o?: number; children: React.ReactNode }> = ({ x, y, w, h, col, o = 1, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, overflow: "hidden", border: `5px solid ${col}`, boxShadow: "0 18px 50px rgba(0,0,0,0.55)", opacity: o, background: "#000" }}>{children}</div>
);
const Pill: React.FC<{ x: number; y: number; o: number; text: string; col: string; size?: number; align?: "center" | "left" }> = ({ x, y, o, text, col, size = 34, align = "center" }) => (
  o <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, transform: align === "center" ? "translate(-50%,0)" : undefined, opacity: o, whiteSpace: "nowrap", background: "rgba(14,16,20,0.92)", borderRadius: 14, padding: "4px 16px", borderBottom: `6px solid ${col}`, fontFamily: HF, fontWeight: 700, fontSize: size, color: "#fff", letterSpacing: 1.5 }}>{text}</div>
);
const Head: React.FC<{ t: number; a: number; b: number; title: string; sub: string; col: string }> = ({ t, a, b, title, sub, col }) => {
  const p = eb(prog(t, a, a + 0.4)), o = 1 - prog(t, b - 0.3, b);
  if (p <= 0 || o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 150, textAlign: "center", opacity: Math.min(1, p) * o, transform: `translateY(${(1 - Math.min(1, p)) * 30}px)` }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 80, color: col, letterSpacing: 2, lineHeight: 1 }}>{title}</div>
      <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 34, color: "#D5D8DE", marginTop: 12 }}>{sub}</div>
    </div>
  );
};
const win = (t: number, a: number, b: number, fi = 0.2, fo = 0.2) => Math.min(prog(t, a, a + fi), 1 - prog(t, b - fo, b));

/* ---------- scenes ---------- */
const SensorScene: React.FC<{ t: number; a: number; b: number; title: string; sub: string; col: string; camSegs: Seg[]; waSegs: Seg[]; react: number; alert: number; reactText: string; waIn: number; skipAt?: number }> = ({ t, a, b, title, sub, col, camSegs, waSegs, react, alert, reactText, waIn, skipAt }) => {
  const lt = t - a; const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const CW = 500, CH = Math.round(500 * 850 / 478), WW = 470, WH = Math.round(470 * 1260 / 540);
  const cx = 38, wx = W - 38 - WW, y0 = 500;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Head t={t} a={a + 0.05} b={b} title={title} sub={sub} col={col} />
      <Card x={cx} y={y0} w={CW} h={CH} col={col}><Segs segs={camSegs} w={CW} h={CH} base={a} /></Card>
      <Pill x={cx + 14} y={y0 + 14} o={1} text="REAL SENSOR TEST" col="#9AA0AA" size={26} align="left" />
      <Pill x={cx + CW / 2} y={y0 + CH + 18} o={eb(prog(lt, react - 0.05, react + 0.2))} text={reactText} col={col} size={38} />
      {skipAt !== undefined ? <Pill x={cx + CW / 2} y={y0 + CH - 80} o={win(lt, skipAt - 0.05, skipAt + 1.0, 0.1, 0.2)} text="SKIPPED 20 SECONDS" col="#9AA0AA" size={30} /> : null}
      <Card x={wx} y={y0} w={WW} h={WH} col="#25D366" o={eo(prog(lt, waIn, waIn + 0.3))}><Segs segs={waSegs} w={WW} h={WH} base={a} /></Card>
      <Pill x={wx + WW / 2} y={y0 + WH + 18} o={eb(prog(lt, alert, alert + 0.2))} text="WHATSAPP ALERT" col="#25D366" size={38} />
    </AbsoluteFill>
  );
};

const Part3Body: React.FC<{ t: number }> = ({ t }) => {
  const sm = S_SMOKE[0], ht = S_HEAT[0];
  return (
    <>
      <SensorScene t={t} a={S_SMOKE[0]} b={S_SMOKE[1]} title="SMOKE" sub="gas near the MQ-2 sensor → yellow light + WhatsApp alert" col="#FFD21F"
        camSegs={[{ at: SMOKE_CAM_AT, dur: S_SMOKE[1] - SMOKE_CAM_AT, src: "smoke_cam", from: 0 }]} waSegs={[{ at: 0, dur: S_SMOKE[1], src: "smoke_wa", from: SMOKE_WA_FROM }]}
        react={SMOKE_REACT} alert={SMOKE_ALERT} reactText="SMOKE DETECTED" waIn={0.0} />
      <SensorScene t={t} a={S_HEAT[0]} b={S_HEAT[1]} title="HEAT" sub="heat near the DHT22 → orange light + WhatsApp alert" col="#FFB02E"
        camSegs={[{ at: 0, dur: HEAT_JUMP, src: "temp_cam", from: 1.2 }, { at: HEAT_JUMP, dur: 6.2 - HEAT_JUMP, src: "temp_cam", from: 21.9 }]}
        waSegs={[{ at: 0, dur: 6.2, src: "temp_wa", from: HEAT_WA_FROM }]}
        react={HEAT_REACT} alert={HEAT_ALERT} reactText="HEAT DETECTED" waIn={HEAT_WA_IN} skipAt={HEAT_JUMP} />
      {/* dark */}
      {(() => { const [a, b] = S_DARK; const o = win(t, a, b, 0.25, 0.25); if (o <= 0) return null; const lt = t - a;
        return (<AbsoluteFill style={{ opacity: o }}>
          <Head t={t} a={a + 0.05} b={b} title="LIGHT" sub="BH1750 sensor reads the light level in the room" col="#9FD0FF" />
          <Card x={40} y={620} w={1000} h={564} col="#9FD0FF"><Segs segs={[{ at: 0, dur: 6.9, src: "light", from: 0, rate: 1.6 }]} w={1000} h={564} base={a} /></Card>
          <Pill x={540} y={1210} o={eb(prog(lt, 0.4, 0.7))} text="REAL SENSOR TEST" col="#9FD0FF" size={34} />
        </AbsoluteFill>); })()}
      {/* laptop */}
      {(() => { const [a, b] = S_LAP; const o = win(t, a, b, 0.25, 0.25); if (o <= 0) return null; const lt = t - a;
        return (<AbsoluteFill style={{ opacity: o }}>
          <Head t={t} a={a + 0.05} b={b} title="CONTROL FROM A LAPTOP" sub="web dashboard: press a button, the light follows" col="#4FE3B5" />
          <Card x={40} y={560} w={1000} h={564} col="#4FE3B5"><Segs segs={[{ at: 0, dur: 5.15, src: "laptop", from: 7 }]} w={1000} h={564} base={a} /></Card>
          <Pill x={540} y={1150} o={eb(prog(lt, 0.4, 0.7))} text="WEB DASHBOARD + REAL BOARD" col="#4FE3B5" size={34} />
        </AbsoluteFill>); })()}
      {/* whatsapp control */}
      {(() => { const [a, b] = S_WA; const o = win(t, a, b, 0.25, 0.25); if (o <= 0) return null; const lt = t - a;
        const WW = 560, WH = Math.round(560 * 1260 / 540);
        const mode = lt < 4.0 ? "TYPE A COMMAND" : "OR SEND A VOICE NOTE";
        return (<AbsoluteFill style={{ opacity: o }}>
          <Head t={t} a={a + 0.05} b={b} title="CONTROL FROM WHATSAPP" sub="type it or say it, the lights follow" col="#25D366" />
          <Card x={(W - WW) / 2} y={470} w={WW} h={WH} col="#25D366"><Segs segs={[{ at: 0, dur: 4.0, src: "wa_control", from: 2, rate: 2.1 }, { at: 4.0, dur: 1.6, src: "wa_control", from: 77.5, rate: 1.9 }, { at: 5.6, dur: 0.95, src: "wa_control", from: 116.5 }]} w={WW} h={WH} base={a} /></Card>
          <Pill x={W / 2} y={470 + WH + 14} o={eb(prog(lt < 4.0 ? lt : lt - 4.0, 0.1, 0.4))} text={mode} col="#25D366" size={36} />
        </AbsoluteFill>); })()}
      {/* end: three cards pinned to the last voice clip */}
      {(() => { const [a] = S_END; const lt = t - a; if (lt < 0) return null;
        const c1 = win(lt, 0, 4.1, 0.4, 0.3), c2 = win(lt, 4.0, 9.55, 0.3, 0.3), c3 = prog(lt, 9.55, 9.95);
        const T: React.CSSProperties = { fontFamily: HF, fontWeight: 700, letterSpacing: 3, lineHeight: 1, textAlign: "center" };
        return (<AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", opacity: c1 }}>
            <div style={{ ...T, fontSize: 100, color: "#FFFFFF" }}>THAT'S A SMART HOME</div>
            <div style={{ ...T, fontSize: 100, color: "#FF8A1F", marginTop: 8 }}>BUILT WITH ARDUINO</div>
          </div>
          <div style={{ position: "absolute", opacity: c2, transform: `scale(${0.95 + 0.05 * eo(prog(lt, 4.0, 4.5))})` }}>
            <div style={{ ...T, fontSize: 84, color: "#FFFFFF" }}>FULL PROJECT LINK</div>
            <div style={{ ...T, fontSize: 84, color: "#FF8A1F", marginTop: 8 }}>IN THE DESCRIPTION</div>
            {["Circuit diagram", "The code", "Everything to build it yourself"].map((x, i) => <div key={i} style={{ fontFamily: FONT, fontWeight: 600, fontSize: 44, color: "#D5D8DE", textAlign: "center", marginTop: i === 0 ? 56 : 18, opacity: eo(prog(lt, 5.0 + i * 0.9, 5.4 + i * 0.9)) }}>{x}</div>)}
          </div>
          <div style={{ position: "absolute", opacity: c3 }}>
            <div style={{ ...T, fontSize: 112, color: "#FFFFFF" }}>WHAT WOULD YOU</div>
            <div style={{ ...T, fontSize: 112, color: "#FF8A1F", marginTop: 6 }}>AUTOMATE?</div>
            <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 40, color: "#D5D8DE", textAlign: "center", marginTop: 54 }}>Tell me in the comments</div>
          </div>
        </AbsoluteFill>); })()}
    </>
  );
};

/* ---------- sound ---------- */
type S = { at: number; n: string; k: number; dur?: number };
const SFX: S[] = [];
const ON: Record<string, number> = { switch_click_1: 0.06, ui_pop_2: 0.0 };
const sn = (at: number, n: string, k = 1, dur?: number) => SFX.push({ at: Math.max(0, at - (ON[n] ?? 0)), n: `lib_${n}`, k, dur });
[S_SMOKE, S_HEAT, S_DARK, S_LAP, S_WA].forEach((q) => sn(q[0] + 0.05, "ui_slide_in_1", 0.9));
sn(SMOKE_REACT, "switch_click_1", 1.2);                          // red light turns on in the real clip
sn(SMOKE_ALERT, "ui_pop_2", 0.9);                                // WhatsApp alert appears
sn(HEAT_A + HEAT_REACT, "switch_click_1", 1.2);                  // orange light turns on in the real clip
sn(HEAT_A + HEAT_ALERT, "ui_pop_2", 0.9);
sn(S_END[0] + 0.1, "success_chime_2", 0.6);

export const Part3: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(); const t = frame / FPS;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, #1C2027 0%, ${BG} 70%)` }}>
      <Part3Body t={t} />
      <Audio src={staticFile("ha3d/music.mp3")} startFrom={Math.round(52.9 * FPS)} volume={(f) => 0.045 * interpolate(f, [0, TOTAL - 45, TOTAL], [1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {VS3.map((v, i) => (
        <Sequence key={"vo" + i} from={Math.round(v * FPS)} durationInFrames={Math.round(VD3[i] * FPS) + 4}>
          <Audio src={staticFile(`ha3d/voice/l${String(i + 8).padStart(2, "0")}.wav`)} volume={1} />
        </Sequence>
      ))}
      {SFX.map((s, i) => {
        const L = LIB[s.n]; if (!L) return null; const len = Math.round(Math.min(s.dur ?? L.s, L.s) * FPS) + 3;
        return (
          <Sequence key={i} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={Math.max(4, len)}>
            <Audio src={staticFile(`ha3d/sfx/${s.n}.wav`)} volume={(f) => 0.55 * Math.min(1, L.v * 1.6 * s.k) * interpolate(f, [0, Math.max(1, len - 8), len], [1, 1, 0], { extrapolateRight: "clamp" })} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
