import React from "react";
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CAPS, FONT, FPS, HF, LEAD, MF, TOTAL, VOICE, clamp, eb, eo, loadFonts, mix, prog, tw } from "./common";

/* Reel v01 · style "Workshop" (same as the full video) · 1080x1920 · safe zone x 90..970, y 160..1320, captions at y 1340 */
const LD = 0.15;
const WA_ICON = "shw/img/whatsapp_icon.png";
const X0 = 90, CW = 880; // content left, content width (right edge 970)

const Win: React.FC<{ t: number; a: number; b: number; fi?: number; fo?: number; children: React.ReactNode }> = ({ t, a, b, fi = 0.2, fo = 0.2, children }) => {
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
  return <div style={{ position: "absolute", inset: 0, opacity: o }}>{children}</div>;
};

const Head: React.FC<{ step: string; title: string }> = ({ step, title }) => (
  <div style={{ position: "absolute", left: X0, top: 165, width: CW, fontFamily: HF }}>
    <div style={{ fontFamily: MF, fontSize: 24, color: C.warm, letterSpacing: 1, fontWeight: 500 }}>// {step}</div>
    <div style={{ fontSize: 76, color: C.ink, fontWeight: 700, lineHeight: 1.0, textTransform: "uppercase", letterSpacing: 1, marginTop: 6 }}>{title}</div>
  </div>
);

const Ticks: React.FC<{ pad?: number }> = ({ pad = 12 }) => (
  <>
    <div style={{ position: "absolute", left: -pad, top: -pad, width: 30, height: 30, borderLeft: `3px solid ${C.warm}`, borderTop: `3px solid ${C.warm}` }} />
    <div style={{ position: "absolute", right: -pad, bottom: -pad, width: 30, height: 30, borderRight: `3px solid ${C.warm}`, borderBottom: `3px solid ${C.warm}` }} />
  </>
);

const Card: React.FC<{ x: number; y: number; w: number; h: number; tag?: string; o?: number; children?: React.ReactNode }> = ({ x, y, w, h, tag, o = 1, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `2px solid ${C.line}`, opacity: o }}>
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{children}</div>
    <Ticks />
    {tag && <div style={{ position: "absolute", left: 0, top: h + 20, fontFamily: MF, fontSize: 20, color: C.mute, whiteSpace: "nowrap" }}>{tag}</div>}
  </div>
);

const WaBadge: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 12, fontFamily: HF, fontWeight: 700, fontSize: 34, color: C.ink, letterSpacing: 1, textTransform: "uppercase" }}>
    <Img src={staticFile(WA_ICON)} style={{ width: 46, height: 46 }} />WhatsApp
  </div>
);

const Phone: React.FC<{ x: number; y: number; w: number; h: number; wa?: boolean; children: React.ReactNode }> = ({ x, y, w, h, wa, children }) => (
  <>
    {wa && <WaBadge x={x + 4} y={y - 62} />}
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: "12px solid #0e0f0d", borderRadius: 34, boxShadow: `0 0 0 2px ${C.line}`, overflow: "hidden", background: "#000" }}>{children}</div>
  </>
);

const Clip: React.FC<{ src: string; ct: number; fit?: "cover" | "fill" }> = ({ src, ct, fit = "fill" }) => (
  <Freeze frame={Math.max(0, Math.round(ct * FPS))}>
    <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: fit }} />
  </Freeze>
);

const pop = (t: number, at: number, d = 0.4) => eb(prog(t, at, at + d));

const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string; until?: number; calm?: boolean }> = ({ t, at, x, y, text, until = 1e9, calm }) => {
  const p = pop(t, at - LD) * (1 - eo(prog(t, until - 0.3, until)));
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${mix(0.85, 1, p)})`, opacity: clamp(p), transformOrigin: "left top", padding: calm ? 0 : 4, background: calm ? "transparent" : `repeating-linear-gradient(-45deg, ${C.warm} 0 12px, ${C.bg} 12px 24px)` }}>
      <div style={{ fontFamily: MF, fontWeight: 700, fontSize: 24, color: calm ? C.ink : C.bg, background: calm ? "rgba(28,29,26,0.9)" : C.warm, border: calm ? `2px solid ${C.warm}` : "none", padding: "8px 14px", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

const Chip: React.FC<{ t: number; at: number; x: number; y: number; w: number; h?: number; title: string; sub?: string; n?: string; active?: boolean; fs?: number; icon?: boolean }> = ({ t, at, x, y, w, h = 120, title, sub, n, active = false, fs = 42, icon }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  const flash = active ? 1 : 1 - eo(prog(t, at + 0.5, at + 1.3));
  const hot = active || flash > 0.5;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `translateX(${mix(50, 0, eo(p))}px)`, opacity: clamp(p * 1.5), background: active ? C.warm : C.card, border: `2px solid ${hot ? C.warm : C.line}`, padding: "0 24px", display: "flex", alignItems: "center", gap: 20 }}>
      {icon && <Img src={staticFile(WA_ICON)} style={{ width: 52, height: 52, flex: "none" }} />}
      {n && <div style={{ fontFamily: MF, fontSize: 22, color: active ? C.bg : hot ? C.warm : C.mute, flex: "none" }}>[{n}]</div>}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
        <div style={{ fontFamily: HF, fontSize: fs, fontWeight: 600, color: active ? C.bg : C.ink, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: 0.5 }}>{title}</div>
        {sub && <div style={{ fontFamily: MF, fontSize: Math.round(fs * 0.45), color: active ? "#3b3410" : C.mute, marginTop: 5 }}>{sub}</div>}
      </div>
    </div>
  );
};

const Box: React.FC<{ t: number; at: number; until?: number; x: number; y: number; w: number; h: number; color?: string }> = ({ t, at, until = 1e9, x, y, w, h, color = C.warm }) => {
  const o = eo(prog(t, at - LD, at - LD + 0.25)) * (1 - eo(prog(t, until - 0.25, until)));
  if (o <= 0.01) return null;
  const pulse = 0.75 + 0.25 * Math.sin(t * 7);
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `4px solid ${color}`, opacity: o * pulse, boxShadow: `0 0 20px ${color}77` }} />;
};

const Stat: React.FC<{ t: number; at: number; x: number; y: number; w: number; big: string; label: string; sub: string }> = ({ t, at, x, y, w, big, label, sub }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 170, background: C.card, border: `2px solid ${C.line}`, padding: "14px 20px", opacity: clamp(p * 1.5), transform: `translateY(${mix(30, 0, eo(p))}px)` }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 60, color: C.warm, lineHeight: 0.95 }}>{big}</div>
      <div style={{ fontFamily: HF, fontWeight: 600, fontSize: 38, color: C.ink, textTransform: "uppercase", marginTop: 6 }}>{label}</div>
      <div style={{ fontFamily: MF, fontSize: 17, color: C.mute, marginTop: 2 }}>{sub}</div>
    </div>
  );
};

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS.find((c) => t >= c.a - 0.02 && t < c.b);
  if (!cap) return null;
  return (
    <div style={{ position: "absolute", left: X0, width: CW, top: 1340, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 54, color: C.ink, lineHeight: 1.2, textShadow: "0 3px 12px rgba(0,0,0,0.85)" }}>{cap.text}</div>
  );
};

/* ===================== scenes (t = voice time) ===================== */
const A = { hook: [-0.3, 4.65], parts: [4.6, 11.5], smoke: [11.45, 14.55], wa: [14.5, 18.75], ctl: [18.7, 23.95], arch: [23.9, 32.2], guide: [32.15, 36.9], end: [36.85, 99] } as const;

const Hook: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.hook;
  const tHouse = tw("house"), tTexts = tw("texts"), tWa = tw("WhatsApp"), tCtl = tw("control");
  const line = (at: number, text: string, y: number, color = C.ink, icon = false) => {
    const p = pop(t, at - LD, 0.5);
    return (
      <div style={{ position: "absolute", left: X0, top: y, opacity: clamp(p * 1.4), transform: `translateX(${mix(-60, 0, eo(p))}px)`, fontFamily: HF, fontSize: 168, fontWeight: 700, color, lineHeight: 0.95, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 24 }}>
        {text}{icon && <Img src={staticFile(WA_ICON)} style={{ width: 130, height: 130 }} />}
      </div>
    );
  };
  return (
    <Win t={t} a={a} b={b} fi={0.01} fo={0.2}>
      <Clip src="shw/clips/happy.mp4" ct={3.8 + Math.max(0, t)} fit="cover" />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(28,29,26,0.55) 0%, rgba(28,29,26,0) 28%, rgba(28,29,26,0.5) 52%, rgba(28,29,26,0.96) 78%)" }} />
      <div style={{ position: "absolute", left: X0, top: 175, fontFamily: MF, fontSize: 24, color: C.warm, fontWeight: 500, opacity: eo(prog(t, 0.2, 0.6)) }}>// ARDUINO · WHATSAPP · AI</div>
      {line(tHouse, "My house", 770)}
      {line(tTexts, "texts me", 925)}
      {line(tWa, "on", 1080, C.warm)}
      <div style={{ position: "absolute", left: X0 + 215, top: 1090, opacity: clamp(pop(t, tWa - LD, 0.5) * 1.4) }}>
        <div style={{ fontFamily: HF, fontSize: 168, fontWeight: 700, color: C.warm, lineHeight: 0.95, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 22 }}>
          <Img src={staticFile(WA_ICON)} style={{ width: 120, height: 120 }} />
        </div>
      </div>
      <Tag t={t} at={tCtl} x={X0} y={1255} text="AND I CONTROL IT BY VOICE" until={b} />
    </Win>
  );
};

const Parts: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.parts;
  const tAr = tw("Arduino"), tRel = tw("relay"), tSm = tw("smoke", 8), tHe = tw("heat"), tLi = tw("light", 10);
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE PROJECT" title="One Arduino, 3 sensors" />
      <Card x={X0} y={330} w={CW} h={420} tag="FIG.01 — THE FINISHED BOARD">
        <Clip src="shw/clips/happy.mp4" ct={0.4 + (t - a) * 0.12} fit="cover" />
      </Card>
      <Chip t={t} at={tAr} x={X0} y={830} w={CW} h={115} n="01" title="Arduino UNO R4 WiFi" sub="the brain" fs={44} />
      <Chip t={t} at={tRel} x={X0} y={960} w={CW} h={115} n="02" title="8-channel relay" sub="switches the bulbs and the fan" fs={44} />
      <Stat t={t} at={tSm} x={X0} y={1110} w={280} big="MQ-2" label="Smoke" sub="gas sensor" />
      <Stat t={t} at={tHe} x={X0 + 300} y={1110} w={280} big="DHT22" label="Heat" sub="temp + humidity" />
      <Stat t={t} at={tLi} x={X0 + 600} y={1110} w={280} big="BH1750" label="Light" sub="room brightness" />
    </Win>
  );
};

const Smoke: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.smoke;
  const react = 13.05, alertAt = 14.0;
  const camCt = t < react ? 0.5 + ((t - a) * (3.75 - 0.5)) / (react - a) : 3.75 + (t - react);
  const waCt = Math.max(0, 14.12 + (t - alertAt));
  return (
    <Win t={t} a={a} b={b}>
      <Head step="TEST · SMOKE" title="Gas near the sensor" />
      <Card x={X0} y={355} w={440} h={782}>
        {t >= a && t < b ? <Clip src="shw/clips/smoke_cam.mp4" ct={camCt} /> : null}
      </Card>
      <Tag t={t} at={tw("smoke", 11)} x={X0 + 14} y={372} text="LIGHTER GAS · FLAME OFF" until={react} calm />
      <Tag t={t} at={react} x={X0 + 14} y={372} text="LIMIT CROSSED · LIGHT ON" />
      <Phone x={612} y={355} w={335} h={782} wa>
        {t >= a && t < b ? <Clip src="shw/clips/smoke_wa.mp4" ct={waCt} /> : null}
        <Box t={t} at={alertAt} until={b} x={6} y={150} w={323} h={64} />
      </Phone>
      {t >= alertAt - LD && (
        <div style={{ position: "absolute", left: X0, top: 1200, width: CW, opacity: eo(prog(t, alertAt - LD, alertAt + 0.2)), transform: `translateY(${mix(30, 0, eo(prog(t, alertAt - LD, alertAt + 0.3)))}px)`, background: C.card, border: `2px solid ${C.warm}`, padding: "16px 26px", display: "flex", alignItems: "center", gap: 20 }}>
          <Img src={staticFile(WA_ICON)} style={{ width: 54, height: 54 }} />
          <div>
            <div style={{ fontFamily: HF, fontSize: 52, fontWeight: 700, color: C.ink, textTransform: "uppercase", lineHeight: 1 }}>Smoke detected</div>
            <div style={{ fontFamily: MF, fontSize: 22, color: C.mute, marginTop: 6 }}>41% · limit 16% · please check the house</div>
          </div>
        </div>
      )}
    </Win>
  );
};

const WaCtl: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.wa;
  const tSay = tw("say"), tOn = tw("turns"), tAgent = 16.55;
  // voice note: recording (77-79 s), sent, then jump to the agent's reply (117.5 s)
  const ct = t < 16.5 ? (t - 14.55) * 2.2 : t < 17.0 ? 4.3 + (t - 16.5) * 0.8 : 5.7 + (t - 17.0) * 0.6; // wa_reel.mp4 = 75.5-81 s + 117-121 s of the long clip
  return (
    <Win t={t} a={a} b={b}>
      <Head step="WHATSAPP CONTROL" title="Just say it" />
      <Phone x={X0} y={365} w={410} h={957 - 60} wa>
        {t >= a && t < b ? <Clip src="shw/clips/wa_reel.mp4" ct={ct} /> : null}
        <Box t={t} at={tOn} until={b} x={6} y={601} w={398} h={38} />
      </Phone>
      <Chip t={t} at={tSay} x={570} y={370} w={400} h={150} n="01" title="Voice note" sub="turn on the fan" fs={42} />
      <Chip t={t} at={tAgent} x={570} y={550} w={400} h={150} n="02" title="AI understands" sub="text → command" fs={42} />
      <Chip t={t} at={tOn} x={570} y={730} w={400} h={150} title="Fan ON ✓" active fs={52} />
    </Win>
  );
};

const Ctl: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.ctl;
  const tB = tw("Bulbs"), tLap = tw("laptop"), tPh = tw("phone", 20), tWa = tw("WhatsApp", 22);
  const ct = Math.min(42, 22 + Math.max(0, t - a) * 3.4);
  const dash = t < tPh + 0.5 ? "shw/img/dash_off.png" : "shw/img/dash_some.png";
  return (
    <Win t={t} a={a} b={b}>
      <Head step="ONE PROJECT" title="Lights, fan, everything" />
      <Card x={X0} y={320} w={CW} h={496}>
        {t >= a && t < b ? <Clip src="shw/clips/laptop.mp4" ct={ct} /> : null}
      </Card>
      <Tag t={t} at={tB} x={X0 + 14} y={336} text="FAN + BULBS · FROM THE LAPTOP" until={tPh} calm />
      {t >= tPh - LD && (
        <div style={{ opacity: clamp(pop(t, tPh - LD) * 1.4) }}>
          <Phone x={110} y={870} w={190} h={410}>
            <Img src={staticFile(dash)} style={{ width: "100%", height: "100%", objectFit: "fill" }} />
          </Phone>
        </div>
      )}
      {t >= tWa - LD && (
        <div style={{ opacity: clamp(pop(t, tWa - LD) * 1.4) }}>
          <Phone x={380} y={870} w={190} h={410}>
            {t >= a && t < b ? <Clip src="shw/clips/wa_reel.mp4" ct={6.9} /> : null}
          </Phone>
        </div>
      )}
      <Chip t={t} at={tLap} x={640} y={870} w={330} h={120} n="01" title="Laptop" fs={44} />
      <Chip t={t} at={tPh} x={640} y={1010} w={330} h={120} n="02" title="Phone" fs={44} />
      <Chip t={t} at={tWa} x={640} y={1150} w={330} h={130} title="WhatsApp" icon active fs={44} />
    </Win>
  );
};

/* ---- cloud diagram ---- */
const Lbl: React.FC<{ x: number; y: number; text: string; sub?: string; anchor?: "start" | "middle" | "end"; fs?: number }> = ({ x, y, text, sub, anchor = "middle", fs = 30 }) => (
  <>
    <text x={x} y={y} textAnchor={anchor} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={fs} letterSpacing={1}>{text.toUpperCase()}</text>
    {sub && <text x={x} y={y + 24} textAnchor={anchor} fill={C.mute} fontFamily={MF} fontSize={16}>{sub}</text>}
  </>
);
const G: React.FC<{ t: number; at: number; children: React.ReactNode }> = ({ t, at, children }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  return <g opacity={clamp(p * 1.5)}>{children}</g>;
};
const Arduino: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={0} width={250} height={185} rx={10} fill="#0e7c86" stroke="#0a5a61" strokeWidth={3} />
    <rect x={-14} y={22} width={44} height={36} rx={3} fill="#c9c9c9" />
    <rect x={-8} y={118} width={34} height={44} rx={3} fill="#2b2b2b" />
    {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={70 + i * 12} y={8} width={8} height={10} fill="#1b1b1b" />)}
    {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={84 + i * 12} y={167} width={8} height={10} fill="#1b1b1b" />)}
    <rect x={70} y={70} width={58} height={58} fill="#1d1d1d" />
    {Array.from({ length: 6 }).map((_, i) => Array.from({ length: 4 }).map((__, j) => <circle key={`${i}${j}`} cx={150 + i * 11} cy={124 + j * 9} r={2.6} fill="#e33" opacity={0.85} />))}
    <text x={125} y={160} textAnchor="middle" fontFamily={MF} fontSize={13} fill="#d8f2f2">UNO R4 WiFi</text>
  </g>
);
const MQ2: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect width={110} height={80} rx={6} fill="#1f4fa8" /><circle cx={55} cy={40} r={30} fill="#b8b8b8" stroke="#888" strokeWidth={3} />
    {Array.from({ length: 5 }).map((_, i) => <line key={i} x1={33} y1={26 + i * 7} x2={77} y2={26 + i * 7} stroke="#8a8a8a" strokeWidth={2} />)}
  </g>
);
const DHT: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect width={70} height={92} rx={6} fill="#f2f2ee" stroke="#cfcfc8" strokeWidth={2} />
    {Array.from({ length: 6 }).map((_, i) => Array.from({ length: 4 }).map((__, j) => <rect key={`${i}${j}`} x={12 + j * 13} y={12 + i * 12} width={8} height={6} fill="#cfcfc8" />))}
  </g>
);
const BH: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect width={96} height={70} rx={6} fill="#1f4fa8" /><rect x={36} y={22} width={24} height={20} fill="#111" /><circle cx={48} cy={32} r={4} fill="#e9e3c9" />
    {Array.from({ length: 5 }).map((_, i) => <circle key={i} cx={14 + i * 17} cy={60} r={4} fill="#d9b44a" />)}
  </g>
);
const Relays: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect width={340} height={92} rx={6} fill="#173f7a" />
    {Array.from({ length: 8 }).map((_, i) => (
      <g key={i}><rect x={10 + i * 41} y={10} width={34} height={46} rx={3} fill="#2a6fd6" /><rect x={12 + i * 41} y={62} width={30} height={20} fill="#2f9e5b" /></g>
    ))}
  </g>
);
const Bulb: React.FC<{ x: number; y: number; on: number; color?: string }> = ({ x, y, on, color = "#ffe39a" }) => (
  <g transform={`translate(${x},${y})`}>
    {on > 0 && <circle cx={0} cy={0} r={30} fill={color} opacity={0.35 * on} />}
    <circle cx={0} cy={0} r={17} fill={on > 0.5 ? color : "#d9d6cc"} stroke="#8a877c" strokeWidth={2} />
    <rect x={-8} y={15} width={16} height={12} fill="#9a9584" />
  </g>
);
const Fan: React.FC<{ x: number; y: number; spin: number }> = ({ x, y, spin }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-26} y={-26} width={52} height={52} rx={6} fill="#2b2b2b" />
    <g transform={`rotate(${spin})`}>{[0, 90, 180, 270].map((r) => <path key={r} transform={`rotate(${r})`} d="M0 0 C 6 -10 16 -16 20 -6 C 14 -2 6 0 0 0" fill="#cfcfc8" />)}</g>
  </g>
);
const Cloud: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M40 120 a45 45 0 0 1 8 -88 a70 70 0 0 1 130 -14 a52 52 0 0 1 22 102 Z" fill={C.card} stroke={C.warm} strokeWidth={4} strokeLinejoin="round" />
    <text x={115} y={84} textAnchor="middle" fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={34}>ADAFRUIT IO</text>
    <text x={115} y={108} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={17}>cloud · MQTT</text>
  </g>
);
const LaptopIcon: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={0} width={200} height={124} rx={8} fill="#0e0f0d" stroke="#555" strokeWidth={3} />
    {Array.from({ length: 4 }).map((_, i) => Array.from({ length: 2 }).map((__, j) => <circle key={`${i}${j}`} cx={36 + i * 43} cy={38 + j * 46} r={15} fill={i + j === 1 ? C.warm : "#2a2b27"} stroke="#444" />))}
    <path d="M-20 130 H220 L206 146 H-6 Z" fill="#6b6b66" />
  </g>
);
const PhoneIcon: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={0} width={84} height={160} rx={14} fill="#0e0f0d" stroke="#555" strokeWidth={3} />
    {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={12 + (i % 2) * 32} y={24 + Math.floor(i / 2) * 38} width={26} height={30} rx={4} fill={i === 1 ? C.warm : "#2a2b27"} />)}
  </g>
);

const Arch: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.arch;
  const tCloud = tw("cloud"), tAll = tw("all", 24), tAg = tw("agent"), tOAI = tw("understands"), tNot = tw("not"), tVoice = tw("voice", 28);
  const P = (pts: number[][], s: number, e: number) => {
    const p = prog(t, s, e);
    if (p <= 0 || p >= 1) return null;
    const n = pts.length - 1, k = Math.min(n - 1, Math.floor(p * n)), f = eo(p * n - k);
    return <circle cx={mix(pts[k][0], pts[k + 1][0], f)} cy={mix(pts[k][1], pts[k + 1][1], f)} r={12} fill={C.warm} style={{ filter: `drop-shadow(0 0 10px ${C.warm})` }} />;
  };
  const link = (at: number, d: string) => {
    const o = eo(prog(t, at - LD, at - LD + 0.4));
    return o > 0.01 ? <path d={d} fill="none" stroke={C.mute} strokeWidth={3} strokeDasharray="10 9" strokeDashoffset={-t * 40} opacity={o} /> : null;
  };
  const lit = prog(t, tVoice + 0.2, tVoice + 0.6);
  return (
    <Win t={t} a={a} b={b}>
      <Head step="HOW IT WORKS" title="One cloud links it all" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <G t={t} at={a + 0.1}>
          <rect x={X0} y={335} width={CW} height={400} fill="none" stroke={C.line} strokeWidth={2} strokeDasharray="8 8" />
          <rect x={X0 + 18} y={323} width={110} height={24} fill={C.bg} /><text x={X0 + 28} y={342} fill={C.mute} fontFamily={MF} fontSize={18}>AT HOME</text>
          {link(a + 0.1, "M430 400 L372 450")}{link(a + 0.1, "M570 440 L372 480")}
          <MQ2 x={430} y={365} /><DHT x={560} y={358} /><BH x={660} y={366} />
          <text x={485} y={470} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={18}>smoke</text>
          <text x={595} y={470} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={18}>heat</text>
          <text x={708} y={470} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={18}>light</text>
          <Arduino x={130} y={395} />
          <Relays x={430} y={500} />
          <Fan x={150} y={665} spin={lit * t * 900} />
          {[0, 1, 2, 3].map((i) => <Bulb key={i} x={230 + i * 56} y={662} on={i < 2 ? lit : 0} />)}
          <Bulb x={470} y={662} on={0} color="#ff8a7a" /><Bulb x={526} y={662} on={0} color="#ffd36a" /><Bulb x={582} y={662} on={0} color="#8fe39a" />
        </G>
        {link(tCloud, "M255 580 L255 770 L420 770")}
        <G t={t} at={tCloud}><Cloud x={420} y={730} /></G>
        {link(tAll, "M470 850 L470 925 L215 925 L215 990")}
        <G t={t} at={tAll}>
          <LaptopIcon x={115} y={995} /><PhoneIcon x={345} y={975} />
          <Lbl x={X0 + 130} y={1195} text="Dashboard" sub="laptop + phone" anchor="middle" fs={30} />
        </G>
        {link(tAg, "M640 850 L640 925 L790 925 L790 990")}
        <G t={t} at={tAg}>
          <rect x={540} y={995} width={430} height={150} rx={6} fill={C.card} stroke={C.warm} strokeWidth={3} />
          <image href={staticFile(WA_ICON)} x={560} y={1020} width={56} height={56} />
          <text x={632} y={1050} fill={C.warm} fontFamily={MF} fontSize={17}>$ python home_agent.py</text>
          <text x={632} y={1090} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={34}>WHATSAPP AGENT</text>
          <text x={560} y={1124} fill={C.mute} fontFamily={MF} fontSize={16}>text + voice notes</text>
        </G>
        {link(tOAI, "M755 1145 L755 1180")}
        <G t={t} at={tOAI}>
          <rect x={540} y={1180} width={430} height={80} rx={6} fill={C.card} stroke={C.line} strokeWidth={3} />
          <text x={755} y={1216} textAnchor="middle" fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={32}>OPENAI</text>
          <text x={755} y={1244} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={16}>Whisper + GPT understand you</text>
        </G>
        {P([[255, 580], [255, 770], [420, 770]], tCloud + 0.1, tCloud + 1.0)}
        {P([[470, 850], [470, 925], [215, 925], [215, 990]], tAll + 0.1, tAll + 1.1)}
        {P([[640, 850], [640, 925], [790, 925], [790, 990]], tAg + 0.1, tAg + 1.0)}
        {P([[755, 1145], [755, 1180]], tOAI + 0.3, tOAI + 0.9)}
      </svg>
      <Tag t={t} at={tNot} x={X0} y={1272} text="NOT HARD TO BUILD" />
    </Win>
  );
};

const Guide: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.guide;
  const tGuide = tw("guide"), tCode = tw("code"), tWir = tw("wiring"), tRepo = tw("repository");
  const files = [
    { at: tGuide, name: "SKILL.md", note: "the step by step guide", hot: true },
    { at: tCode, name: "arduino/", note: "the Arduino code" },
    { at: tCode + 0.2, name: "dashboard/", note: "the web page" },
    { at: tCode + 0.4, name: "whatsapp_agent/", note: "the Python agent" },
    { at: tWir, name: "wiring_diagram.png", note: "" },
  ];
  return (
    <Win t={t} a={a} b={b}>
      <Head step="BUILD IT YOURSELF" title="All in one repository" />
      <Card x={X0} y={330} w={CW} h={620} tag="github.com/SaudDSxAI/home-automation" o={eo(prog(t, a, a + 0.3))}>
        <div style={{ padding: "26px 34px" }}>
          <div style={{ fontFamily: MF, fontSize: 18, color: C.mute }}>REPOSITORY</div>
          <div style={{ fontFamily: HF, fontSize: 52, fontWeight: 700, color: C.warm }}>home-automation</div>
          <div style={{ height: 2, background: C.line, margin: "14px 0 10px" }} />
          {files.map((f, i) => {
            const p = clamp(pop(t, f.at - LD) * 1.5);
            const isHot = f.hot && t >= f.at - LD && t < tCode - LD;
            return (
              <div key={i} style={{ opacity: p, height: 84, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 18px", marginBottom: 6, background: isHot ? C.warm : "transparent" }}>
                <div style={{ fontFamily: MF, fontSize: 32, fontWeight: 700, color: isHot ? C.bg : f.hot ? C.warm : C.ink }}>{f.name}</div>
                {f.note && <div style={{ fontFamily: MF, fontSize: 19, color: isHot ? "#3b3410" : C.mute }}>{f.note}</div>}
              </div>
            );
          })}
        </div>
      </Card>
      <Chip t={t} at={tRepo} x={X0} y={1060} w={CW} h={130} title="Guide + code + diagram" sub="free on GitHub" active fs={50} />
    </Win>
  );
};

const End: React.FC<{ t: number }> = ({ t }) => {
  const a = A.end[0];
  const tFull = tw("full", 36.9, 0), tLink = tw("link"), tFol = tw("Follow");
  const p0 = eo(prog(t, a, a + 0.3));
  const pop1 = pop(t, tFull - LD, 0.5), pop2 = pop(t, tLink - LD, 0.5), pop3 = pop(t, tFol - LD, 0.5);
  return (
    <Win t={t} a={a} b={999} fi={0.25}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", opacity: p0 }}>
        <Img src={staticFile("shw/logo_t.png")} style={{ width: 300 }} />
      </div>
      <div style={{ position: "absolute", left: X0, width: CW, top: 640, textAlign: "center", fontFamily: HF, fontWeight: 700, textTransform: "uppercase" }}>
        <div style={{ fontFamily: MF, fontSize: 24, color: C.warm, fontWeight: 500, opacity: clamp(pop1 * 1.4) }}>// WANT THE WHOLE BUILD?</div>
        <div style={{ fontSize: 210, color: C.warm, lineHeight: 0.95, marginTop: 10, opacity: clamp(pop1 * 1.4), transform: `scale(${mix(0.9, 1, pop1)})` }}>Full video</div>
        <div style={{ fontSize: 84, color: C.ink, lineHeight: 1, marginTop: 20, opacity: clamp(pop2 * 1.4), transform: `translateY(${mix(30, 0, eo(pop2))}px)` }}>Link in the description</div>
        <div style={{ display: "inline-block", marginTop: 46, padding: "12px 34px", background: C.warm, color: C.bg, fontSize: 70, opacity: clamp(pop3 * 1.4), transform: `scale(${mix(0.85, 1, pop3)})` }}>Follow for more</div>
      </div>
    </Win>
  );
};

/* ---------- audio ---------- */
const cue = (w: string, after: number, name: string, vol = 0.1, d = 0.2, nth = 0): [number, string, number] => [tw(w, after, nth) - d, name, vol];
const CUES = (): [number, string, number][] => {
  const L: [number, string, number][] = [];
  for (const k of ["parts", "smoke", "wa", "ctl", "arch", "guide", "end"] as const) L.push([A[k][0] - 0.1, "swish_fast_1", 0.06]);
  L.push(cue("house", 0, "ui_pop_1"), cue("texts", 0, "ui_pop_2"), cue("WhatsApp", 0, "ui_pop_1"), cue("control", 0, "ui_pop_2", 0.09));
  L.push(cue("Arduino", 5, "ui_pop_1"), cue("relay", 5, "ui_pop_2"), cue("smoke", 8, "ui_pop_1", 0.08), cue("heat", 9, "ui_pop_2", 0.08), cue("light", 10, "ui_pop_1", 0.08));
  L.push([13.05 - 0.15, "ui_pop_1", 0.14], [14.0 - 0.15, "ui_confirm_2", 0.16]);
  L.push(cue("say", 14, "ui_pop_1"), [16.55 - 0.15, "ui_pop_2", 0.1], cue("turns", 17, "ui_confirm_2", 0.16, 0.15));
  L.push(cue("laptop", 20, "ui_pop_1"), cue("phone", 22, "ui_pop_2"), cue("WhatsApp", 22, "ui_confirm_2", 0.12));
  L.push(cue("cloud", 24, "ui_pop_1"), cue("all", 24, "ui_pop_2"), cue("agent", 25, "ui_pop_1"), cue("understands", 26, "data_blips_1", 0.1), cue("not", 29, "ui_pop_2"));
  L.push(cue("guide", 32, "ui_pop_1"), cue("code", 33, "ui_pop_2"), cue("wiring", 33, "ui_pop_1"), cue("repository", 35, "ui_confirm_2", 0.12));
  L.push(cue("full", 36.9, "ui_pop_1", 0.1), cue("link", 38, "ui_pop_2"), cue("Follow", 40, "ui_confirm_2", 0.12));
  L.push([VOICE + 0.35, "success_chime_1", 0.1]);
  return L;
};

export const ReelVideo: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS - LEAD;
  let dip = 0;
  for (const k of ["parts", "smoke", "wa", "ctl", "arch", "guide", "end"] as const) dip = Math.max(dip, 1 - Math.abs(t - A[k][0]) / 0.14);
  const musicLevel = (f: number) => {
    const x = f / FPS - LEAD;
    if (x < 4.6) return 0.07;
    if (x > VOICE + 0.1) return 0.08;
    return 0.04;
  };
  const cues = CUES();
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Hook t={t} /><Parts t={t} /><Smoke t={t} /><WaCtl t={t} /><Ctl t={t} /><Arch t={t} /><Guide t={t} /><End t={t} />
      {dip > 0 && <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: clamp(dip) * 0.8 }} />}
      <Captions t={t} />
      {t > 0.2 && t < A.end[0] - 0.1 && <Img src={staticFile("shw/logo_t.png")} style={{ position: "absolute", right: 110, top: 168, width: 78, opacity: 0.9 }} />}
      <Sequence from={Math.round(LEAD * FPS)}><Audio src={staticFile("shw/voice_reel.mp3")} volume={1} /></Sequence>
      <Audio src={staticFile("shw/music.mp3")} loop volume={(f) => musicLevel(f) * interpolate(f, [0, 20, TOTAL - 60, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {cues.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((LEAD + at) * FPS))} durationInFrames={Math.round(1.3 * FPS)}>
          <Audio src={staticFile(`shw/sfx/${name}.wav`)} volume={(f) => vol * interpolate(f, [0, 28, 39], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
