import React from "react";
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CAPS2, FONT, FPS, H, HF, LEAD, MF, N, SPANS, TAIL, TOTAL, VOICE2, W, clamp, eb, eo, loadFonts, mix, prog, tw, tw2 } from "./common";

/* v06 · style "Workshop": Barlow Condensed headings, IBM Plex body, JetBrains Mono labels, safety-yellow accent */
const LD = 0.15; // pictures lead the voice
const WA_ICON = "shw/img/whatsapp_icon.png";

/* ---------- building blocks ---------- */
const Win: React.FC<{ t: number; a: number; b: number; fi?: number; fo?: number; children: React.ReactNode }> = ({ t, a, b, fi = 0.3, fo = 0.3, children }) => {
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
  return <div style={{ position: "absolute", inset: 0, opacity: o }}>{children}</div>;
};

const Head: React.FC<{ step: string; title: string }> = ({ step, title }) => (
  <div style={{ position: "absolute", left: 90, top: 40, fontFamily: HF }}>
    <div style={{ fontFamily: MF, fontSize: 22, color: C.warm, letterSpacing: 1, fontWeight: 500 }}>// {step}</div>
    <div style={{ fontSize: 78, color: C.ink, fontWeight: 700, lineHeight: 1.02, textTransform: "uppercase", letterSpacing: 1, marginTop: 6 }}>{title}</div>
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
    {tag && <div style={{ position: "absolute", left: 0, top: h + 22, fontFamily: MF, fontSize: 18, color: C.mute, whiteSpace: "nowrap" }}>{tag}</div>}
  </div>
);

const WaBadge: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 12, fontFamily: HF, fontWeight: 700, fontSize: 32, color: C.ink, letterSpacing: 1, textTransform: "uppercase" }}>
    <Img src={staticFile(WA_ICON)} style={{ width: 44, height: 44 }} />WhatsApp
  </div>
);

const Phone: React.FC<{ x: number; y: number; w: number; h: number; wa?: boolean; children: React.ReactNode }> = ({ x, y, w, h, wa, children }) => (
  <>
    {wa && <WaBadge x={x + 4} y={y - 62} />}
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: "12px solid #0e0f0d", borderRadius: 34, boxShadow: `0 0 0 2px ${C.line}`, overflow: "hidden", background: "#000" }}>{children}</div>
  </>
);

/** one clip frame chosen by time (works with cut / stretched timelines) */
const Clip: React.FC<{ src: string; ct: number; fit?: "cover" | "fill" }> = ({ src, ct, fit = "fill" }) => (
  <Freeze frame={Math.max(0, Math.round(ct * FPS))}>
    <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: fit }} />
  </Freeze>
);
const Vid: React.FC<{ t: number; src: string; a: number; b: number; c0: number; rate?: number; fit?: "cover" | "fill" }> = ({ t, src, a, b, c0, rate = 1, fit = "fill" }) =>
  t >= a && t < b ? <Clip src={src} ct={c0 + (t - a) * rate} fit={fit} /> : null;

const pop = (t: number, at: number, d = 0.4) => eb(prog(t, at, at + d));

/** label on top of a picture: hazard-stripe frame + yellow plate */
const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string; until?: number; calm?: boolean }> = ({ t, at, x, y, text, until = 1e9, calm }) => {
  const p = pop(t, at - LD) * (1 - eo(prog(t, until - 0.3, until)));
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${mix(0.85, 1, p)})`, opacity: clamp(p), transformOrigin: "left top", padding: calm ? 0 : 4, background: calm ? "transparent" : `repeating-linear-gradient(-45deg, ${C.warm} 0 12px, ${C.bg} 12px 24px)` }}>
      <div style={{ fontFamily: MF, fontWeight: 700, fontSize: 22, color: calm ? C.ink : C.bg, background: calm ? "rgba(28,29,26,0.88)" : C.warm, border: calm ? `2px solid ${C.mint}` : "none", padding: "8px 14px", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

/** list item: panel, mono index, condensed title. Flashes yellow when it arrives, or stays yellow when active. */
const Chip: React.FC<{ t: number; at: number; x: number; y: number; w: number; h?: number; title: string; sub?: string; n?: string; active?: boolean; fs?: number; danger?: boolean }> = ({ t, at, x, y, w, h = 110, title, sub, n, active = false, fs = 40, danger }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  const flash = active ? 1 : 1 - eo(prog(t, at + 0.5, at + 1.3));
  const hot = active || flash > 0.5;
  const acc = danger ? C.red : C.warm;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `translateX(${mix(50, 0, eo(p))}px)`, opacity: clamp(p * 1.5), background: active ? acc : C.card, border: `2px solid ${hot ? acc : C.line}`, padding: "0 26px", display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ fontFamily: MF, fontSize: 22, color: active ? C.bg : hot ? acc : C.mute, flex: "none", minWidth: n ? 52 : 16 }}>{n ? `[${n}]` : <div style={{ width: 14, height: 14, background: active ? C.bg : acc }} />}</div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
        <div style={{ fontFamily: HF, fontSize: fs, fontWeight: 600, color: active ? C.bg : C.ink, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: 0.5 }}>{title}</div>
        {sub && <div style={{ fontFamily: MF, fontSize: Math.round(fs * 0.5), color: active ? "#3b3410" : C.mute, marginTop: 5 }}>{sub}</div>}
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

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS2.find((c) => t >= c.a - 0.02 && t < c.b);
  if (!cap) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 330, bottom: 34, fontFamily: FONT, fontWeight: 500, fontSize: 40, color: C.ink, lineHeight: 1.25, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>{cap.text}</div>
  );
};

const Stat: React.FC<{ t: number; at: number; x: number; y: number; w: number; big: string; label: string; sub: string }> = ({ t, at, x, y, w, big, label, sub }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 170, background: C.card, border: `2px solid ${C.line}`, padding: "14px 22px", opacity: clamp(p * 1.5), transform: `translateY(${mix(30, 0, eo(p))}px)` }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 76, color: C.warm, lineHeight: 0.95 }}>{big}</div>
      <div style={{ fontFamily: HF, fontWeight: 600, fontSize: 32, color: C.ink, textTransform: "uppercase", marginTop: 4 }}>{label}</div>
      <div style={{ fontFamily: MF, fontSize: 17, color: C.mute, marginTop: 2 }}>{sub}</div>
    </div>
  );
};

/* ---------- spans ---------- */
const span = (vis: string, nth = 0) => SPANS.filter((x) => x.vis === vis)[nth];
const spanEnd = (vis: string) => { const l = SPANS.filter((x) => x.vis === vis); return l[l.length - 1].b; };

/* =================== OLD-TIME SCENES (driven by the old voice clock) =================== */
const IconAlert = () => (<svg width="170" height="170" viewBox="0 0 120 120"><path d="M60 12 L110 100 H10 Z" fill="none" stroke={C.warm} strokeWidth="6" strokeLinejoin="round" /><rect x="56" y="42" width="8" height="32" rx="4" fill={C.warm} /><circle cx="60" cy="86" r="5" fill={C.warm} /></svg>);
const IconBulb = () => (<svg width="170" height="170" viewBox="0 0 120 120"><path d="M60 10 a30 30 0 0 0 -18 54 c4 4 6 8 6 14 h24 c0 -6 2 -10 6 -14 a30 30 0 0 0 -18 -54z" fill="none" stroke={C.ink} strokeWidth="6" strokeLinejoin="round" /><rect x="46" y="84" width="28" height="8" rx="3" fill={C.ink} /><rect x="50" y="96" width="20" height="8" rx="3" fill={C.ink} /></svg>);

const SceneHook: React.FC<{ t: number }> = ({ t }) => {
  const items = [
    { at: tw("detect"), label: "DETECT A PROBLEM", icon: <IconAlert /> },
    { at: tw("alert"), label: "ALERT ON WHATSAPP", icon: <Img src={staticFile(WA_ICON)} style={{ width: 160, height: 160 }} /> },
    { at: tw("control"), label: "CONTROL ITSELF", icon: <IconBulb /> },
  ];
  return (
    <Win t={t} a={-0.2} b={5.45} fi={0.3}>
      <Head step="SMART HOME PROJECT" title="Arduino + WhatsApp" />
      {items.map((it, i) => {
        const p = pop(t, it.at - LD - 0.1, 0.5);
        return (
          <div key={i} style={{ position: "absolute", left: 150 + i * 560, top: 290, width: 500, height: 440, transform: `scale(${mix(0.9, 1, p)})`, opacity: clamp(p * 1.4), background: C.card, border: `2px solid ${C.line}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
            <div style={{ position: "absolute", left: 18, top: 14, fontFamily: MF, fontSize: 20, color: C.mute }}>[0{i + 1}]</div>
            {it.icon}
            <div style={{ fontFamily: HF, fontSize: 46, fontWeight: 700, color: C.ink, letterSpacing: 1 }}>{it.label}</div>
          </div>
        );
      })}
    </Win>
  );
};

type Seg = { a: number; b: number; c0: number; rate: number };
const Pair: React.FC<{
  t: number; a: number; b: number; step: string; title: string; cam: string; camSegs: Seg[]; wa: string; waC0: number;
  react: number; alertAt: number; alertTitle: string; alertText: string; pulseY: number; reactText: string;
  camAt?: (t: number) => number; waAt?: (t: number) => number; children?: React.ReactNode;
}> = ({ t, a, b, step, title, cam, camSegs, wa, waC0, react, alertAt, alertTitle, alertText, pulseY, reactText, camAt, waAt, children }) => (
  <Win t={t} a={a} b={b}>
    <Head step={step} title={title} />
    <Card x={190} y={225} w={427} h={740}>
      {camAt ? (t >= a && t < b ? <Clip src={cam} ct={camAt(t)} /> : null) : camSegs.map((s, i) => <Vid t={t} key={i} src={cam} a={s.a} b={s.b} c0={s.c0} rate={s.rate} />)}
    </Card>
    <Tag t={t} at={react} x={206} y={242} text={reactText} until={b} />
    <div style={{ position: "absolute", left: 640, top: 590, width: 110, borderTop: `3px dashed ${C.warm}`, opacity: eo(prog(t, alertAt - 2, alertAt)) }} />
    <Phone x={770} y={225} w={340} h={740} wa>
      {waAt ? (t >= a && t < b ? <Clip src={wa} ct={waAt(t)} /> : null) : <Vid t={t} src={wa} a={a} b={b} c0={waC0} />}
      <Box t={t} at={alertAt} until={alertAt + 4} x={8} y={pulseY} w={306} h={52} />
    </Phone>
    {t >= alertAt - LD && (
      <div style={{ position: "absolute", left: 1220, top: 330, width: 610, opacity: eo(prog(t, alertAt - LD, alertAt + 0.2)), transform: `translateX(${mix(40, 0, eo(prog(t, alertAt - LD, alertAt + 0.3)))}px)`, background: C.card, border: `2px solid ${C.warm}`, padding: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: MF, fontSize: 20, color: C.warm, fontWeight: 700 }}><Img src={staticFile(WA_ICON)} style={{ width: 34, height: 34 }} />WHATSAPP ALERT</div>
        <div style={{ fontFamily: HF, fontSize: 54, fontWeight: 700, color: C.ink, marginTop: 16, textTransform: "uppercase", lineHeight: 1 }}>{alertTitle}</div>
        <div style={{ fontFamily: MF, fontSize: 24, color: C.mute, marginTop: 14, lineHeight: 1.35, whiteSpace: "pre-line" }}>{alertText}</div>
      </div>
    )}
    {children}
  </Win>
);

const SceneSmoke: React.FC<{ t: number }> = ({ t }) => {
  const react = tw("turns", 11), alertAt = tw("alert", 13);
  return (
    <Pair t={t} a={5.2} b={16.3} step="TEST 01 · SMOKE" title="Gas near the smoke sensor" cam="shw/clips/smoke_cam.mp4"
      camSegs={[]} wa="shw/clips/smoke_wa.mp4" waC0={0} react={react} alertAt={alertAt} reactText="LIMIT CROSSED · LIGHT ON"
      alertTitle="Smoke detected" alertText="41% · limit 16%\nplease check the house" pulseY={166}
      camAt={(x) => { const n = N(x), n0 = N(5.8), nr = N(react); return n < nr ? 3.75 * clamp((n - n0) / (nr - n0)) : 3.75 + (n - nr); }}
      waAt={(x) => Math.max(0, 14.12 + (N(x) - N(alertAt)))}>
      <Tag t={t} at={6.75} x={206} y={242} text="LIGHTER GAS · FLAME OFF" until={react} calm />
    </Pair>
  );
};
const SceneHeat: React.FC<{ t: number }> = ({ t }) => {
  const react = tw("turns", 20), alertAt = tw("notification", 22) - 0.1;
  return (
    <Pair t={t} a={16.3} b={24.0} step="TEST 02 · HEAT" title="Temperature above the limit" cam="shw/clips/temp_cam.mp4"
      camSegs={[{ a: 16.3, b: 24.0, c0: 16.3 + 0.5, rate: 1 }]}
      wa="shw/clips/temp_wa.mp4" waC0={16.3 + 13.6} react={react} alertAt={alertAt} reactText="TOO HOT · LIGHT ON"
      alertTitle="High temperature" alertText="25.2 °C · limit 25 °C" pulseY={196} />
  );
};
const SceneLight: React.FC<{ t: number }> = ({ t }) => {
  const dark = tw("dark", 26), on = tw("switches", 28);
  return (
    <Win t={t} a={24.0} b={30.6}>
      <Head step="TEST 03 · LIGHT" title="Dark room, the bulb comes on" />
      <Card x={420} y={225} w={1080} h={608}>
        <Vid t={t} src="shw/clips/light.mp4" a={24.0} b={dark} c0={0} rate={2.25 / (dark - 24.0)} />
        <Vid t={t} src="shw/clips/light.mp4" a={dark} b={30.6} c0={2.25} />
      </Card>
      <Tag t={t} at={dark} x={440} y={245} text="ROOM GETS DARK" until={on} calm />
      <Tag t={t} at={on} x={440} y={245} text="BULB SWITCHES ON" />
    </Win>
  );
};

const SceneWA: React.FC<{ t: number }> = ({ t }) => {
  const a = 180.0, b = 199.5;
  const tUnd = tw("understands", 181), tDev = tw("switches", 187), tNeed = tw("need", 190), tTalk = tw("talk", 194);
  const wa = "shw/clips/wa_control.mp4";
  return (
    <Win t={t} a={a} b={b}>
      <Head step="WHATSAPP CONTROL" title="Talk to your house" />
      <Phone x={190} y={225} w={340} h={740} wa>
        <Vid t={t} src={wa} a={a} b={181.2} c0={75 + (a - 178.4) * 2.1} rate={2.1} />
        <Vid t={t} src={wa} a={181.2} b={190.0} c0={102} rate={1.7} />
        <Vid t={t} src={wa} a={190.0} b={b} c0={117} rate={0.4} />
      </Phone>
      <Chip t={t} at={tUnd} x={680} y={225} w={1140} h={120} n="01" title="The AI understands you" sub="your words → one clear command" />
      <Chip t={t} at={tDev} x={680} y={375} w={1140} h={120} n="02" title="The Arduino does it" sub="lights and fan switch" />
      <Chip t={t} at={tNeed} x={680} y={525} w={1140} h={120} n="03" title="No app, no menus" sub="no complicated commands" />
      <Chip t={t} at={tTalk} x={680} y={675} w={1140} h={120} n="04" title="Just talk to your house" active />
    </Win>
  );
};

const OldScenes: React.FC<{ t: number }> = ({ t }) => (
  <>
    <SceneHook t={t} /><SceneSmoke t={t} /><SceneHeat t={t} /><SceneLight t={t} /><SceneWA t={t} />
  </>
);

/* =================== NEW-TIME SCENES =================== */
const HOOK_C0 = 3.8;
const NewHook: React.FC<{ t: number }> = ({ t }) => {
  const b = span("hook").b;
  return (
    <Win t={t} a={-0.3} b={b} fi={0.01} fo={0.25}>
      <Clip src="shw/clips/happy.mp4" ct={HOOK_C0 + Math.max(0, t)} fit="cover" />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(28,29,26,0.92) 100%)" }} />
      <div style={{ position: "absolute", left: 90, bottom: 80, opacity: eo(prog(t, 1.2, 1.8)), transform: `translateY(${mix(30, 0, eo(prog(t, 1.2, 1.9)))}px)` }}>
        <div style={{ fontFamily: MF, fontSize: 24, color: C.warm, fontWeight: 500 }}>// ARDUINO · WHATSAPP · AI</div>
        <div style={{ fontFamily: HF, fontSize: 104, fontWeight: 700, color: C.ink, lineHeight: 0.98, textTransform: "uppercase" }}>My house can sing.</div>
        <div style={{ fontFamily: HF, fontSize: 104, fontWeight: 700, color: C.warm, lineHeight: 0.98, textTransform: "uppercase", opacity: eo(prog(t, 3.2, 3.8)) }}>And it talks to me.</div>
      </div>
    </Win>
  );
};

const Context: React.FC<{ t: number }> = ({ t }) => {
  const sp = span("context"), a = sp.a, b = sp.b;
  const tJobs = tw2("two", a), tAuto = tw2("automates", a), tSafe = tw2("safe", a), tSens = tw2("three", a), tCtl = tw2("controls", a);
  const tDash = tw2("dashboard", a), tLap = tw2("laptop", a), tPh = tw2("phone", a), tWa = tw2("WhatsApp", a);
  const chips = [
    { at: tLap, label: "LAPTOP" }, { at: tPh, label: "PHONE" }, { at: tWa, label: "WHATSAPP", wa: true },
  ];
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE PROJECT" title="Smart home · two jobs" />
      <Card x={90} y={235} w={800} h={450} tag="FIG.01 — THE FINISHED BOARD">
        <Clip src="shw/clips/happy.mp4" ct={0.4 + (t - a) * 0.12} fit="cover" />
      </Card>
      <Chip t={t} at={tAuto} x={980} y={235} w={850} h={128} n="01" title="Home automation" sub="lights and fan on command" fs={46} />
      <Chip t={t} at={tSafe} x={980} y={385} w={850} h={128} n="02" title="Home safety" sub="smoke and heat alerts on WhatsApp" fs={46} />
      <Stat t={t} at={tSens} x={980} y={540} w={270} big="3" label="Sensors" sub="smoke · heat · light" />
      <Stat t={t} at={tCtl} x={1270} y={540} w={270} big="4+1" label="Bulbs + fan" sub="on any command" />
      <Stat t={t} at={tCtl + 0.9} x={1560} y={540} w={270} big="3" label="Sensor lights" sub="warning lights" />
      {t >= tDash - LD && (
        <div style={{ position: "absolute", left: 90, top: 770, display: "flex", alignItems: "center", gap: 18, opacity: eo(prog(t, tDash - LD, tDash + 0.2)) }}>
          <div style={{ fontFamily: MF, fontSize: 22, color: C.mute, marginRight: 8 }}>CONTROL FROM →</div>
          {chips.map((c, i) => {
            const p = pop(t, c.at - LD);
            return (
              <div key={i} style={{ opacity: clamp(p * 1.5), transform: `scale(${mix(0.85, 1, p)})`, display: "flex", alignItems: "center", gap: 12, background: C.card, border: `2px solid ${C.warm}`, padding: "10px 22px", fontFamily: HF, fontWeight: 700, fontSize: 38, color: C.ink }}>
                {c.wa && <Img src={staticFile(WA_ICON)} style={{ width: 38, height: 38 }} />}{c.label}
              </div>
            );
          })}
        </div>
      )}
    </Win>
  );
};

const Promise_: React.FC<{ t: number }> = ({ t }) => {
  const sp = span("promise"), a = sp.a, b = sp.b;
  const tRepo = tw2("repository", a), tEnd = tw2("end", a);
  return (
    <Win t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 90, top: 210, fontFamily: HF, textTransform: "uppercase" }}>
        <div style={{ fontFamily: MF, fontSize: 24, color: C.warm }}>// NO STRESS</div>
        <div style={{ fontSize: 120, fontWeight: 700, color: C.ink, lineHeight: 0.95, marginTop: 10 }}>Don't worry<br />about the setup.</div>
      </div>
      <div style={{ position: "absolute", left: 1080, top: 250, width: 750, opacity: eo(prog(t, tRepo - LD, tRepo + 0.3)), transform: `translateY(${mix(30, 0, eo(prog(t, tRepo - LD, tRepo + 0.4)))}px)`, background: C.card, border: `2px solid ${C.line}`, padding: 34 }}>
        <div style={{ fontFamily: MF, fontSize: 22, color: C.mute }}>REPOSITORY</div>
        <div style={{ fontFamily: HF, fontSize: 48, fontWeight: 700, color: C.warm, marginTop: 6 }}>home-automation</div>
        <div style={{ fontFamily: MF, fontSize: 24, color: C.ink, marginTop: 22, lineHeight: 1.7 }}>✓ complete guide<br />✓ all the code<br />✓ wiring diagram</div>
      </div>
      <Tag t={t} at={tEnd} x={1080} y={640} text="LINK AT THE END →" />
    </Win>
  );
};

const Laptop: React.FC<{ t: number }> = ({ t }) => {
  const sp = span("laptop"), a = sp.a, b = sp.b, vs = sp.vs, ao = sp.ao as number;
  const vEnd = b - 7.0; // voice ends, 7 s of silent demo follow
  const c0 = ao - 28.8 - (vs - a);
  const camEnd = c0 + (vEnd - a);
  const ct = t < vEnd ? c0 + (t - a) : t < vEnd + 5 ? camEnd + (t - vEnd) * ((24 - camEnd) / 5) : 33.5 + (t - vEnd - 5) * 1.25;
  return (
    <Win t={t} a={a} b={b}>
      <Head step="FEATURE · WEB DASHBOARD" title="Control it from the laptop" />
      <Card x={90} y={225} w={1240} h={698}>
        <Clip src="shw/clips/laptop.mp4" ct={ct} />
      </Card>
      <Chip t={t} at={tw2("dashboard", a)} x={1400} y={225} w={430} h={120} n="01" title="Web dashboard" sub="works in any browser" fs={36} />
      <Chip t={t} at={tw2("press", a)} x={1400} y={365} w={430} h={120} n="02" title="Press a button" sub="the real light reacts" fs={36} />
      <Chip t={t} at={vEnd} x={1400} y={505} w={430} h={120} n="03" title="Fan + bulbs" sub="on / off" fs={36} />
      <Chip t={t} at={vEnd + 5} x={1400} y={645} w={430} h={120} n="04" title="All on" sub="one button" fs={36} />
      {t >= vEnd - LD && <Tag t={t} at={vEnd} x={110} y={245} text={t < vEnd + 5 ? "FAN + BULBS" : "ALL ON"} calm />}
    </Win>
  );
};

const PhoneDash: React.FC<{ t: number }> = ({ t }) => {
  const sp = span("phone"), a = sp.a, b = sp.b;
  const tPh = tw2("phone", a), tFit = tw2("fits", a), tLive = tw2("readings", a), tBtn = tw2("button", a);
  const img = t < tBtn + 0.5 ? "shw/img/dash_off.png" : "shw/img/dash_some.png";
  return (
    <Win t={t} a={a} b={b}>
      <Head step="FEATURE · PHONE" title="Same dashboard, on the phone" />
      <Phone x={190} y={200} w={385} h={810}>
        <Img src={staticFile(img)} style={{ width: "100%", height: "100%", objectFit: "fill" }} />
      </Phone>
      <Box t={t} at={tLive} until={tBtn} x={190 + 12 + 10 * 0.974 - 4} y={200 + 12 + 55 * 0.974 - 4} w={370 * 0.974 + 8} h={54 * 0.974 + 8} />
      <Box t={t} at={tBtn} until={b} x={190 + 12 + 10 * 0.974 - 4} y={200 + 12 + 118 * 0.974 - 4} w={370 * 0.974 + 8} h={650 * 0.974 + 8} />
      <Chip t={t} at={tPh} x={700} y={225} w={1130} h={120} n="01" title="Made for the phone" sub="same page as the laptop" />
      <Chip t={t} at={tFit} x={700} y={375} w={1130} h={120} n="02" title="Fits one screen" sub="no scrolling" />
      <Chip t={t} at={tLive} x={700} y={525} w={1130} h={120} n="03" title="Live readings" sub="smoke · temperature · humidity · light" />
      <Chip t={t} at={tBtn} x={700} y={675} w={1130} h={120} n="04" title="A button for everything" sub="every light and the fan" />
    </Win>
  );
};

const WaEarly: React.FC<{ t: number }> = ({ t }) => {
  const a = span("waEarly").a, b = span("waEarly").b;
  const tWA = tw2("WhatsApp", a), tType = tw2("type", a), tVoice = tw2("voice", a), tFollow = tw2("follow", a);
  const wa = "shw/clips/wa_control.mp4";
  return (
    <Win t={t} a={a} b={b}>
      <Head step="FEATURE · WHATSAPP" title="Text it, or just say it" />
      <Phone x={190} y={225} w={340} h={740} wa>
        <Vid t={t} src={wa} a={a} b={tVoice - 0.1} c0={8} rate={10 / (tVoice - 0.1 - a)} />
        <Vid t={t} src={wa} a={tVoice - 0.1} b={tFollow} c0={75} rate={2.1} />
        <Vid t={t} src={wa} a={tFollow} b={b + 0.1} c0={75 + (tFollow - tVoice + 0.1) * 2.1} rate={2.1} />
      </Phone>
      <Chip t={t} at={tWA} x={680} y={225} w={1140} h={120} n="01" title="Control it from WhatsApp" sub="from anywhere" />
      <Chip t={t} at={tType} x={680} y={375} w={1140} h={120} n="02" title="Type a message" sub="turn off the bulb 1" />
      <Chip t={t} at={tVoice} x={680} y={525} w={1140} h={120} n="03" title="Or send a voice note" sub="say it in your own words" />
      <Chip t={t} at={tFollow} x={680} y={675} w={1140} h={120} n="04" title="The lights follow" sub="in a few seconds" />
    </Win>
  );
};

/* ---- architecture drawings ---- */
const G: React.FC<{ t: number; at: number; children: React.ReactNode }> = ({ t, at, children }) => {
  const p = pop(t, at - LD, 0.45);
  if (p <= 0.01) return null;
  return <g opacity={clamp(p * 1.5)}>{children}</g>;
};
const Lbl: React.FC<{ x: number; y: number; text: string; sub?: string; anchor?: "start" | "middle" | "end" }> = ({ x, y, text, sub, anchor = "middle" }) => (
  <>
    <text x={x} y={y} textAnchor={anchor} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={30} letterSpacing={1}>{text.toUpperCase()}</text>
    {sub && <text x={x} y={y + 26} textAnchor={anchor} fill={C.mute} fontFamily={MF} fontSize={17}>{sub}</text>}
  </>
);
const Arduino: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={0} width={250} height={185} rx={10} fill="#0e7c86" stroke="#0a5a61" strokeWidth={3} />
    <rect x={-14} y={22} width={44} height={36} rx={3} fill="#c9c9c9" />
    <rect x={-8} y={118} width={34} height={44} rx={3} fill="#2b2b2b" />
    {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={70 + i * 12} y={8} width={8} height={10} fill="#1b1b1b" />)}
    {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={84 + i * 12} y={167} width={8} height={10} fill="#1b1b1b" />)}
    <rect x={150} y={60} width={70} height={46} rx={3} fill="#d9d9d9" /><text x={185} y={88} textAnchor="middle" fontFamily={MF} fontSize={11} fill="#333">ESP32-S3</text>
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
const PhoneIcon: React.FC<{ x: number; y: number; children?: React.ReactNode }> = ({ x, y, children }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={0} width={84} height={160} rx={14} fill="#0e0f0d" stroke="#555" strokeWidth={3} />
    {children}
  </g>
);

const Arch: React.FC<{ t: number }> = ({ t }) => {
  const a = span("arch").a, b = span("arch").b;
  const tA = tw2("Arduino", a), tSend = tw2("sends", a), tDash = tw2("dashboard", a), tAg = tw2("agent", a), tVoice = tw2("voice", a), tOAI = tw2("OpenAI", a), tCmd = tw2("command", a, 1), tGo = tw2("goes", a);
  // pulse dots
  const P = (pts: number[][], s: number, e: number) => {
    const p = prog(t, s, e);
    if (p <= 0 || p >= 1) return null;
    const n = pts.length - 1, k = Math.min(n - 1, Math.floor(p * n)), f = eo(p * n - k);
    const x = mix(pts[k][0], pts[k + 1][0], f), y = mix(pts[k][1], pts[k + 1][1], f);
    return <circle cx={x} cy={y} r={13} fill={C.warm} style={{ filter: `drop-shadow(0 0 10px ${C.warm})` }} />;
  };
  const lit = prog(t, tGo + 2.2, tGo + 2.6);
  const link = (at: number, d: string, dir = 1) => {
    const o = eo(prog(t, at - LD, at - LD + 0.4));
    return o > 0.01 ? <path d={d} fill="none" stroke={C.mute} strokeWidth={3} strokeDasharray="10 9" strokeDashoffset={-dir * t * 40} opacity={o} /> : null;
  };
  return (
    <Win t={t} a={a} b={b}>
      <Head step="HOW IT WORKS" title="Everything talks to one cloud" />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* home zone */}
        <G t={t} at={tA}><rect x={70} y={215} width={720} height={720} fill="none" stroke={C.line} strokeWidth={2} strokeDasharray="8 8" /><rect x={90} y={203} width={120} height={24} fill={C.bg} /><text x={100} y={222} fill={C.mute} fontFamily={MF} fontSize={18}>AT HOME</text></G>
        {link(tA, "M215 300 L330 380")}{link(tA, "M215 460 L330 440")}{link(tA, "M215 610 L330 500")}
        {link(tA, "M455 570 L455 640")}{link(tA, "M455 735 L455 790")}
        {link(tSend, "M580 465 L860 465")}
        {link(tDash, "M1090 420 L1090 330 L1240 330")}
        {link(tAg, "M1090 520 L1090 640 L1240 640")}
        {link(tAg, "M1540 640 L1640 640")}
        {link(tOAI, "M1370 705 L1370 790")}
        <G t={t} at={tA}>
          <MQ2 x={100} y={260} /><DHT x={120} y={410} /><BH x={107} y={575} />
          <text x={160} y={355} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={16}>MQ-2 · smoke</text>
          <text x={160} y={520} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={16}>DHT22 · heat</text>
          <text x={160} y={663} textAnchor="middle" fill={C.mute} fontFamily={MF} fontSize={16}>BH1750 · light</text>
          <Arduino x={330} y={370} />
          <Relays x={285} y={640} />
          <Fan x={330} y={840} spin={lit * t * 900} />
          {[0, 1, 2, 3].map((i) => <Bulb key={i} x={410 + i * 60} y={835} on={i < 2 ? lit : 0} />)}
          <Bulb x={660} y={835} on={0} color="#ff8a7a" /><Bulb x={720} y={835} on={0} color="#ffd36a" />
        </G>
        <G t={t} at={tSend}><Cloud x={860} y={380} /></G>
        <G t={t} at={tDash}>
          <LaptopIcon x={1250} y={250} />
          <PhoneIcon x={1500} y={225}>{Array.from({ length: 6 }).map((_, i) => <rect key={i} x={12 + (i % 2) * 32} y={24 + Math.floor(i / 2) * 38} width={26} height={30} rx={4} fill={i === 1 ? C.warm : "#2a2b27"} />)}</PhoneIcon>
          <Lbl x={1640} y={300} text="Dashboard" sub="on Cloudflare" anchor="start" />
        </G>
        <G t={t} at={tAg}>
          <rect x={1240} y={575} width={300} height={130} rx={6} fill={C.card} stroke={C.warm} strokeWidth={3} />
          <text x={1262} y={618} fill={C.warm} fontFamily={MF} fontSize={18}>$ python home_agent.py</text>
          <text x={1262} y={660} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={32}>WHATSAPP AGENT</text>
          <text x={1262} y={688} fill={C.mute} fontFamily={MF} fontSize={16}>on my computer</text>
          <PhoneIcon x={1650} y={560}>
            <rect x={8} y={20} width={68} height={120} rx={6} fill="#efeae2" />
            <rect x={24} y={86} width={50} height={22} rx={8} fill="#d9fdd3" />
            {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={30 + i * 5} y={92 + (i % 3)} width={3} height={10 - (i % 3) * 2} fill="#555" />)}
          </PhoneIcon>
          <image href={staticFile(WA_ICON)} x={1666} y={735} width={52} height={52} />
          <text x={1735} y={770} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={26}>YOU</text>
        </G>
        <G t={t} at={tOAI}>
          <rect x={1240} y={790} width={410} height={130} rx={6} fill={C.card} stroke={C.line} strokeWidth={2} />
          <text x={1262} y={832} fill={C.ink} fontFamily={HF} fontWeight={700} fontSize={32}>OPENAI</text>
          <text x={1262} y={864} fill={C.mute} fontFamily={MF} fontSize={18}>Whisper: voice → text</text>
          <text x={1262} y={892} fill={C.mute} fontFamily={MF} fontSize={18}>GPT: text → command</text>
        </G>
        {P([[1690, 640], [1540, 640]], tVoice - 0.1, tVoice + 0.9)}
        {P([[1370, 705], [1370, 800], [1370, 705]], tOAI + 0.1, tCmd + 0.3)}
        {P([[1240, 640], [1090, 640], [1090, 520], [990, 470], [580, 465], [455, 560], [455, 650]], tGo - 0.1, tGo + 2.3)}
      </svg>
      {t >= tVoice - LD && t < tCmd + 0.4 && <Tag t={t} at={tVoice} x={1600} y={480} text="VOICE NOTE" until={tCmd + 0.4} calm />}
    </Win>
  );
};

/* parts: photo + highlight boxes */
const Parts: React.FC<{ t: number }> = ({ t }) => {
  const a = span("parts").a, b = span("parts").b;
  const k = 1240 / 1280, ox = 90, oy = 225;
  const r = (x: number, y: number, w: number, h: number) => ({ x: ox + x * k - 6, y: oy + y * k - 6, w: w * k + 12, h: h * k + 12 });
  const ard = r(676, 302, 76, 96), rel = r(484, 320, 186, 70), dht = r(772, 334, 36, 66), bh = r(806, 368, 28, 36), mq = r(838, 344, 46, 54);
  const tArd = tw2("Arduino", a), tRel = tw2("relay", a), tMq = tw2("MQ-2", a), tDht = tw2("DHT22", a), tBh = tw2("BH1750", a);
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE PARTS" title="Simple parts" />
      <Card x={ox} y={oy} w={1240} h={531} tag="FIG.02 — BEFORE WIRING"><Img src={staticFile("shw/img/comp1.jpg")} style={{ width: "100%", height: "100%" }} /></Card>
      <Box t={t} at={tArd} until={tRel - 0.1} {...ard} />
      <Box t={t} at={tRel} until={tMq - 0.1} {...rel} />
      <Box t={t} at={tMq} until={tDht - 0.1} {...mq} />
      <Box t={t} at={tDht} until={tBh - 0.1} {...dht} />
      <Box t={t} at={tBh} until={b} {...bh} />
      <Chip t={t} at={tArd} x={1390} y={225} w={440} h={112} n="01" fs={34} title="Arduino UNO R4" sub="WiFi on board" />
      <Chip t={t} at={tRel} x={1390} y={355} w={440} h={112} n="02" fs={34} title="8-ch relay module" sub="switches the mains" />
      <Chip t={t} at={tMq} x={1390} y={485} w={440} h={112} n="03" fs={34} title="MQ-2" sub="smoke / gas" />
      <Chip t={t} at={tDht} x={1390} y={615} w={440} h={112} n="04" fs={34} title="DHT22" sub="temperature + humidity" />
      <Chip t={t} at={tBh} x={1390} y={745} w={440} h={112} n="05" fs={34} title="BH1750" sub="light" />
    </Win>
  );
};

/* circuit diagram + safety (one continuous scene) */
const Circuit: React.FC<{ t: number }> = ({ t }) => {
  const a = span("circuit").a, b = span("safety").b, sa = span("safety").vs;
  const dim = eo(prog(t, sa - 0.4, sa));
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE CIRCUIT" title="Wired to this diagram" />
      <div style={{ opacity: 1 - 0.55 * dim }}>
        <Card x={340} y={215} w={1240} h={697} tag="FIG.03 — WIRING DIAGRAM"><Img src={staticFile("shw/img/wiring.png")} style={{ width: "100%", height: "100%" }} /></Card>
      </div>
      {dim > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, opacity: dim, transform: `translateY(${mix(40, 0, dim)}px)` }}>
          <div style={{ height: 18, background: `repeating-linear-gradient(-45deg, ${C.warm} 0 22px, ${C.bg} 22px 44px)` }} />
          <div style={{ background: C.bg, padding: "30px 90px", display: "flex", alignItems: "center", gap: 50 }}>
            <svg width="120" height="150" viewBox="0 0 100 130"><path d="M60 4 L14 74 H46 L36 126 L86 50 H54 Z" fill={C.warm} /></svg>
            <div>
              <div style={{ fontFamily: HF, fontSize: 92, fontWeight: 700, color: C.ink, textTransform: "uppercase", lineHeight: 0.95 }}>Mains power is dangerous</div>
              <div style={{ fontFamily: MF, fontSize: 28, color: C.warm, marginTop: 14 }}>keep it enclosed · switch off first · never touch live wires</div>
            </div>
          </div>
          <div style={{ height: 18, background: `repeating-linear-gradient(-45deg, ${C.warm} 0 22px, ${C.bg} 22px 44px)` }} />
        </div>
      )}
    </Win>
  );
};

const Making: React.FC<{ t: number }> = ({ t }) => {
  const a = span("making").a, b = span("making").b;
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE BUILD" title="Wiring it all up" />
      <Card x={250} y={225} w={1420} h={799}>
        <Vid t={t} src="shw/clips/making_ff.mp4" a={a} b={b + 0.1} c0={0} rate={8.8 / (b - a)} />
      </Card>
    </Win>
  );
};

const HB2_C0 = 3.6;
const FirstTest: React.FC<{ t: number }> = ({ t }) => {
  const a = span("firsttest").a, b = span("firsttest").b;
  return (
    <Win t={t} a={a} b={b} fo={0.01}>
      <Head step="FIRST TEST" title="Wiring done · every light works" />
      <Card x={90} y={225} w={1300} h={731}>
        <Clip src="shw/clips/happy.mp4" ct={(t - a) * (HB2_C0 / (b - a))} fit="cover" />
      </Card>
      <Chip t={t} at={tw2("Every", a)} x={1460} y={225} w={370} h={120} n="OK" title="All lights respond" fs={36} />
    </Win>
  );
};
const Hb2: React.FC<{ t: number }> = ({ t }) => {
  const a = span("hb2").a, b = span("hb2").b;
  const z = eo(prog(t, a, a + 0.6));
  // grows from the card (x90 y225 w1300) to full screen
  const L = mix(90, 0, z), T = mix(225, 0, z), Wd = mix(1300, 1920, z), Ht = mix(731, 1080, z);
  return (
    <Win t={t} a={a} b={b} fi={0.01} fo={0.35}>
      <div style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, overflow: "hidden" }}>
        <Clip src="shw/clips/happy.mp4" ct={HB2_C0 + (t - a)} fit="cover" />
      </div>
      <div style={{ position: "absolute", left: 60, top: 44, opacity: eo(prog(t, a + 0.6, a + 1.1)) * (1 - eo(prog(t, a + 5, a + 6))) }}>
        <Tag t={t} at={a + 0.7} x={0} y={0} text="FIRST TEST · HAPPY BIRTHDAY ON THE LIGHTS" />
      </div>
    </Win>
  );
};

const Agent: React.FC<{ t: number }> = ({ t }) => {
  const a = span("agent").a, b = span("agent", 1).b;
  const tSet = tw2("Settings", a), tAg = tw2("Agents.", a), tAdd = tw2("Add", a), tKey = tw2("copied", a), tUse = tw2("used", a);
  const step = t < tAg - LD ? 0 : t < tAdd - LD ? 1 : t < tKey - LD ? 2 : 3;
  const rows = ["Account", "Privacy", "Chats", "Notifications", "Storage and data", "Help", "Agents"];
  const sel = step === 0 ? -1 : 6;
  const scroll = eo(prog(t, tSet + 0.4, tAg - 0.2));
  return (
    <Win t={t} a={a} b={b}>
      <Head step="THE WHATSAPP AGENT" title="I made my own agent" />
      <WaBadge x={194} y={163} />
      <div style={{ position: "absolute", left: 190, top: 225, width: 400, height: 740, border: "12px solid #0e0f0d", borderRadius: 34, boxShadow: `0 0 0 2px ${C.line}`, background: "#f6f6f4", overflow: "hidden", fontFamily: FONT }}>
        <div style={{ position: "relative", zIndex: 2, height: 90, background: "#ffffff", borderBottom: "1px solid #ddd", display: "flex", alignItems: "flex-end", padding: "0 24px 14px", fontSize: 30, fontWeight: 700, color: "#111" }}>{step < 2 ? "Settings" : "Agents"}</div>
        {step < 2 && <div style={{ transform: `translateY(${-scroll * 120}px)` }}>
          {rows.map((r, i) => (
            <div key={i} style={{ height: 86, display: "flex", alignItems: "center", padding: "0 24px", fontSize: 26, color: "#222", borderBottom: "1px solid #e4e4e0", background: i === sel ? "#fff2c2" : "transparent", fontWeight: i === sel ? 700 : 400 }}>{r}</div>
          ))}
        </div>}
        {step >= 2 && <div style={{ padding: 24 }}>
          <div style={{ height: 86, display: "flex", alignItems: "center", fontSize: 26, fontWeight: 700, color: "#1d6b55", borderBottom: "1px solid #e4e4e0" }}>+  Add agent</div>
          {step >= 3 && <div style={{ marginTop: 30, padding: 20, background: "#fff", border: "1px solid #ddd", borderRadius: 10, opacity: eo(prog(t, tKey - LD, tKey + 0.2)) }}>
            <div style={{ fontSize: 20, color: "#666" }}>API key</div>
            <div style={{ fontSize: 26, color: "#111", marginTop: 8, letterSpacing: 2 }}>••••••••••••••</div>
            <div style={{ marginTop: 16, display: "inline-block", padding: "8px 20px", borderRadius: 20, background: "#1d6b55", color: "#fff", fontSize: 22, fontWeight: 700 }}>Copy</div>
          </div>}
        </div>}
      </div>
      <Chip t={t} at={tSet} x={680} y={225} w={1140} h={120} n="01" title="Open Settings" sub="in WhatsApp" active={step === 0} />
      <Chip t={t} at={tAg} x={680} y={375} w={1140} h={120} n="02" title="Scroll down to Agents" active={step === 1} />
      <Chip t={t} at={tAdd} x={680} y={525} w={1140} h={120} n="03" title="Add agent" sub="create your own" active={step === 2} />
      <Chip t={t} at={tKey} x={680} y={675} w={1140} h={120} n="04" title="Copy its API key" sub="put it in the program" active={step === 3} />
      {t >= tUse - LD && <Tag t={t} at={tUse} x={680} y={830} text="KEEP YOUR KEY PRIVATE" />}
    </Win>
  );
};

const Guide: React.FC<{ t: number }> = ({ t }) => {
  const a = span("guide").a, b = VOICE2 + 0.3;
  const tRepo = tw2("repository", a), tCode = tw2("code", a), tWir = tw2("wiring", a), tGuide = tw2("guide", a), tClone = tw2("Clone", a), tOpen = tw2("open", a), tGive = tw2("Give", a), tLink = tw2("link", a), tCur = tw2("curious", a);
  const files = [
    { at: tCode, name: "arduino/", note: "the Arduino code" },
    { at: tCode + 0.2, name: "dashboard/", note: "the web page" },
    { at: tCode + 0.4, name: "whatsapp_agent/", note: "the Python agent" },
    { at: tWir, name: "wiring_diagram.png", note: "" },
    { at: tGuide, name: "SKILL.md", note: "the step by step guide", hot: true },
  ];
  const hot = t >= tOpen - LD && t < tLink;
  return (
    <Win t={t} a={a} b={b}>
      <Head step="BUILD IT YOURSELF" title="Everything in one repository" />
      <Card x={90} y={225} w={700} h={660} tag="github.com/SaudDSxAI/home-automation" o={eo(prog(t, tRepo - LD, tRepo + 0.3))}>
        <div style={{ padding: "30px 36px" }}>
          <div style={{ fontFamily: MF, fontSize: 18, color: C.mute }}>REPOSITORY</div>
          <div style={{ fontFamily: HF, fontSize: 44, fontWeight: 700, color: C.warm }}>home-automation</div>
          <div style={{ height: 2, background: C.line, margin: "16px 0 12px" }} />
          {files.map((f, i) => {
            const p = clamp(pop(t, f.at - LD) * 1.5);
            const isHot = f.hot && hot;
            return (
              <div key={i} style={{ opacity: p, height: 86, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 18px", marginBottom: 6, background: isHot ? C.warm : "transparent" }}>
                <div style={{ fontFamily: MF, fontSize: 30, fontWeight: 700, color: isHot ? C.bg : f.hot ? C.warm : C.ink }}>{f.name}</div>
                {f.note && <div style={{ fontFamily: MF, fontSize: 18, color: isHot ? "#3b3410" : C.mute }}>{f.note}</div>}
              </div>
            );
          })}
        </div>
      </Card>
      <Chip t={t} at={tClone} x={880} y={225} w={950} h={120} n="01" title="Clone the repository" />
      <Chip t={t} at={tOpen} x={880} y={375} w={950} h={120} n="02" title="Open SKILL.md" />
      <Chip t={t} at={tGive} x={880} y={525} w={950} h={120} n="03" title="Give it to your AI" sub="it guides you step by step" />
      <Chip t={t} at={tLink} x={880} y={675} w={950} h={120} n="→" title="Link in the description" active />
      {t >= tCur - LD && (
        <div style={{ position: "absolute", left: 880, top: 830, width: 950, opacity: eo(prog(t, tCur - LD, tCur + 0.3)), fontFamily: HF, fontSize: 52, fontWeight: 700, color: C.warm, textTransform: "uppercase" }}>What would you automate?</div>
      )}
    </Win>
  );
};

/* ---------- audio cues ---------- */
const cue = (w: string, after: number, name: string, vol = 0.1, d = 0.2): [number, string, number] => [tw2(w, after) - d, name, vol];
const CUES2 = (): [number, string, number][] => {
  const L: [number, string, number][] = [];
  for (let i = 1; i < SPANS.length; i++) {
    const A = SPANS[i - 1], B = SPANS[i];
    if (A.vis !== B.vis || (A.vis === "old" && Math.abs((A.ob ?? 0) - (B.oa ?? 0)) > 0.05)) L.push([B.a - 0.1, "swish_fast_1", 0.06]);
  }
  const s = (v: string) => span(v).a;
  L.push(cue("detect", 6, "ui_pop_2"), cue("alert", 8, "ui_pop_1"), cue("control", 10, "ui_pop_2"));
  L.push(cue("automates", s("context"), "ui_pop_1"), cue("safe", s("context"), "ui_pop_2"), cue("three", s("context"), "ui_pop_1"), cue("controls", s("context"), "ui_pop_2"), cue("laptop", s("context"), "ui_pop_1", 0.08), cue("phone", s("context"), "ui_pop_1", 0.08), cue("WhatsApp", s("context"), "ui_pop_1", 0.08));
  L.push(cue("repository", s("promise"), "ui_pop_2"));
  L.push(cue("turns", 46, "ui_pop_1", 0.14, 0.15), cue("alert", 50, "ui_confirm_2", 0.16), cue("turns", 57, "ui_pop_1", 0.14, 0.15), cue("notification", 58, "ui_confirm_2", 0.16), cue("switches", 64, "ui_pop_1", 0.12, 0.15));
  L.push(cue("press", s("laptop"), "ui_pop_1"), cue("fits", s("phone"), "ui_pop_2"), cue("readings", s("phone"), "ui_pop_1"), cue("button", s("phone"), "ui_pop_2"));
  L.push(cue("type", s("waEarly"), "ui_pop_2"), cue("voice", s("waEarly"), "ui_pop_1"), cue("follow", s("waEarly"), "ui_confirm_2", 0.11));
  L.push(cue("Arduino", s("arch"), "ui_pop_1"), cue("sends", s("arch"), "ui_pop_2"), cue("dashboard", s("arch"), "ui_pop_1"), cue("agent", s("arch"), "ui_pop_2"), cue("OpenAI", s("arch"), "ui_pop_1"), cue("goes", s("arch"), "data_blips_1", 0.1));
  L.push(cue("Arduino", s("parts"), "ui_pop_1"), cue("relay", s("parts"), "ui_pop_2"), cue("MQ-2", s("parts"), "ui_pop_1"), cue("DHT22", s("parts"), "ui_pop_2"), cue("BH1750", s("parts"), "ui_pop_1"));
  L.push([span("safety").vs - 0.35, "impact_soft_1", 0.14]);
  L.push(cue("Every", s("firsttest"), "success_chime_1", 0.08));
  L.push(cue("Settings", s("agent"), "ui_pop_1"), cue("Agents.", s("agent"), "ui_pop_2"), cue("Add", s("agent"), "ui_pop_1"), cue("copied", s("agent"), "ui_confirm_2", 0.11));
  L.push(cue("Clone", s("guide"), "ui_pop_1"), cue("open", s("guide"), "ui_pop_2"), cue("Give", s("guide"), "ui_pop_1"), cue("link", s("guide"), "ui_confirm_2", 0.11), cue("curious", s("guide"), "ui_pop_2"));
  L.push([VOICE2 + 0.2, "success_chime_1", 0.1]);
  return L;
};

export const ShwVideo: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS - LEAD;
  const sp = SPANS.find((s) => t >= s.a && t < s.b) || SPANS[SPANS.length - 1];
  const tOld = sp.vis === "old" ? sp.oa! + ((t - sp.a) * (sp.ob! - sp.oa!)) / (sp.b - sp.a) : -100;
  let dip = 0;
  for (let i = 0; i + 1 < SPANS.length; i++) {
    const A = SPANS[i], B = SPANS[i + 1];
    const merged = (A.vis === "circuit" && B.vis === "safety") || (A.vis === "firsttest" && B.vis === "hb2");
    const cut = !merged && (A.vis !== B.vis || (A.vis === "old" && Math.abs(A.ob! - B.oa!) > 0.05));
    if (cut) dip = Math.max(dip, 1 - Math.abs(t - B.a) / 0.16);
  }
  const endCard = t > VOICE2 + 0.2;
  const noCaps = sp.vis === "hook" || sp.vis === "hb2" || sp.vis === "making" || endCard;
  const hb2 = span("hb2"), mk = span("making"), hookEnd = span("hook").b;
  const musicLevel = (f: number) => {
    const x = f / FPS - LEAD;
    if (x < hookEnd || (x >= hb2.a && x < hb2.b)) return 0.07;
    if (x >= mk.a && x < mk.b) return 0.12;
    return 0.035;
  };
  const cues = CUES2();
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {sp.vis === "old" && <OldScenes t={tOld} />}
      <NewHook t={t} /><Context t={t} /><Promise_ t={t} /><Laptop t={t} /><PhoneDash t={t} /><WaEarly t={t} />
      <Arch t={t} /><Parts t={t} /><Circuit t={t} /><Making t={t} /><FirstTest t={t} /><Hb2 t={t} /><Agent t={t} /><Guide t={t} />
      {dip > 0 && <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: clamp(dip) }} />}
      {!noCaps && <Captions t={t} />}
      {endCard ? (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: eo(prog(t, VOICE2 + 0.2, VOICE2 + 0.9)) }}>
          <Img src={staticFile("shw/logo_t.png")} style={{ width: 380 }} />
        </div>
      ) : (
        <Img src={staticFile("shw/logo_t.png")} style={{ position: "absolute", right: 60, top: 36, width: 84 }} />
      )}
      <Sequence from={Math.round(LEAD * FPS)}><Audio src={staticFile("shw/voice_v06.mp3")} volume={1} /></Sequence>
      <Sequence from={0} durationInFrames={Math.round((LEAD + hookEnd) * FPS)}>
        <Audio src={staticFile("shw/hb_audio.mp3")} startFrom={Math.round((HOOK_C0 - LEAD) * FPS)} volume={(f) => 0.9 * interpolate(f / FPS, [0, LEAD + hookEnd - 0.6, LEAD + hookEnd], [1, 1, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={Math.round((LEAD + hb2.a) * FPS)} durationInFrames={Math.round((hb2.b - hb2.a) * FPS)}>
        <Audio src={staticFile("shw/hb_audio.mp3")} startFrom={Math.round(HB2_C0 * FPS)} volume={(f) => 0.9 * interpolate(f / FPS, [0, 0.3, hb2.b - hb2.a - 0.5, hb2.b - hb2.a], [0, 1, 1, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Audio src={staticFile("shw/music.mp3")} loop volume={(f) => musicLevel(f) * interpolate(f, [0, 20, TOTAL - 60, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {cues.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((LEAD + at) * FPS))} durationInFrames={Math.round(1.3 * FPS)}>
          <Audio src={staticFile(`shw/sfx/${name}.wav`)} volume={(f) => vol * interpolate(f, [0, 28, 39], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
export { TOTAL, W, H, TAIL };
