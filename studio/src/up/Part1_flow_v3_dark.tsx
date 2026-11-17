import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";
import env from "./env.json";

export const P1_TOTAL = 50 * 30;
const BLUE = "#3B9BFF", MINT = "#F5F7F5", GREY = "#8c9890";
const fontCss = `
@font-face{font-family:Fraunces;font-weight:700;src:url(${staticFile("upwork/fraunces-latin-700-normal.woff2")})}
@font-face{font-family:Fraunces;font-weight:900;src:url(${staticFile("upwork/fraunces-latin-900-normal.woff2")})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile("upwork/inter-latin-700-normal.woff2")})}
@font-face{font-family:Inter;font-weight:800;src:url(${staticFile("upwork/inter-latin-800-normal.woff2")})}`;
const SER = "Fraunces, serif", SAN = "Inter, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Turn = { who: "m" | "c"; t: number; d: number; text: string };
const TURNS: Turn[] = [
  { who: "m", t: 3.0, d: 4.8, text: "Hi, thanks for calling Ovenlark Pizza! I'm Mia. What can I get for you today?" },
  { who: "c", t: 8.15, d: 4.32, text: "Hi... umm, yeah. Can I get a large pepperoni pizza?" },
  { who: "m", t: 12.82, d: 3.84, text: "Sure! One large pepperoni. Would you like a drink with that?" },
  { who: "c", t: 17.0, d: 2.64, text: "Uh... yeah, a Coke, please." },
  { who: "m", t: 19.95, d: 3.2, text: "Got it. Is this for delivery or pickup?" },
  { who: "c", t: 23.5, d: 4.16, text: "Delivery. To... umm... 12 Park Road." },
  { who: "m", t: 28.0, d: 8.24, text: "Perfect. One large pepperoni pizza and a Coke, delivered to 12 Park Road. It'll be with you in about 30 minutes. Anything else?" },
  { who: "c", t: 36.6, d: 2.48, text: "No, no, that's it. Thanks!" },
  { who: "m", t: 39.4, d: 3.52, text: "Thank you! Your order is confirmed. Enjoy your meal!" },
];

type Kind = "call" | "speak" | "tool" | "end";
type Main = { title: string; sub: string; kind: Kind; s: number; e: number; chip?: string; chipT?: number };
const MAIN: Main[] = [
  { title: "Incoming call", sub: "Caller connected", kind: "call", s: 2.2, e: 3.0 },
  { title: "Greeting", sub: "Mia welcomes the caller", kind: "speak", s: 3.0, e: 8.0 },
  { title: "Take order", sub: "What would you like?", kind: "speak", s: 8.0, e: 12.7, chip: "Large pepperoni pizza", chipT: 11.0 },
  { title: "Ask for a drink", sub: "Offer a drink", kind: "speak", s: 12.7, e: 19.9, chip: "Coke", chipT: 18.6 },
  { title: "Delivery or pickup?", sub: "Ask how they get it", kind: "speak", s: 19.9, e: 25.2, chip: "Delivery", chipT: 24.0 },
  { title: "Get address", sub: "Where should we deliver?", kind: "speak", s: 25.2, e: 28.0, chip: "12 Park Road", chipT: 27.0 },
  { title: "Confirm order", sub: "Read back and give time", kind: "speak", s: 28.0, e: 39.4, chip: "About 30 minutes", chipT: 33.6 },
  { title: "Send to kitchen", sub: "Order #1042 goes to the team", kind: "tool", s: 39.5, e: 41.6, chip: "Order sent", chipT: 40.6 },
  { title: "Send SMS", sub: "Text confirmation to caller", kind: "tool", s: 41.6, e: 43.4, chip: "SMS sent", chipT: 42.6 },
  { title: "End call", sub: "Goodbye, call closed", kind: "end", s: 43.4, e: 99 },
];
const SP = 580, MY = 540, MW = 380, MH = 235, BW = 340, BH = 170;
const mx = (i: number) => i * SP;
// dim branch nodes (other scenarios) [from main index, above?, title, sub]
const BR: { from: number; up: boolean; title: string; sub: string; tag: string; cond: string }[] = [
  { from: 1, up: true, title: "Asks about the menu", sub: "Read menu and prices", tag: "ANSWER", cond: "asks menu" },
  { from: 2, up: true, title: "Out of stock", sub: "Suggest another item", tag: "BRANCH", cond: "item unavailable" },
  { from: 3, up: true, title: "Add dessert", sub: "Offer a small extra", tag: "ASK", cond: "accepts extra" },
  { from: 5, up: true, title: "Wrong address", sub: "Ask again, check area", tag: "BRANCH", cond: "address unclear" },
  { from: 6, up: true, title: "Change order", sub: "Edit items, read back", tag: "EDIT", cond: "changes mind" },
  { from: 1, up: false, title: "Did not hear", sub: "Politely ask to repeat", tag: "RETRY", cond: "unclear audio" },
  { from: 2, up: false, title: "Customer cancels", sub: "Cancel and say goodbye", tag: "END", cond: "cancels" },
  { from: 3, up: false, title: "Wants a human", sub: "Transfer to staff", tag: "TRANSFER", cond: "asks for staff" },
  { from: 4, up: false, title: "Outside delivery area", sub: "Offer pickup instead", tag: "BRANCH", cond: "out of area" },
  { from: 5, up: false, title: "Angry caller", sub: "Calm down, call manager", tag: "TRANSFER", cond: "upset" },
  { from: 6, up: false, title: "Pay by card", sub: "Send secure payment link", tag: "TOOL", cond: "wants to pay" },
];
const bx = (b: { from: number }) => (b.from + 0.5) * SP;
const by = (b: { up: boolean }) => (b.up ? 150 : 930);

const Icon: React.FC<{ kind: Kind | "branch"; c: string }> = ({ kind, c }) => {
  const p = { width: 34, height: 34, viewBox: "0 0 24 24", fill: "none", stroke: c, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (kind === "call") return <svg {...p}><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" /></svg>;
  if (kind === "speak") return <svg {...p}><path d="M4 5h16v11H10l-4 4v-4H4z" /></svg>;
  if (kind === "tool") return <svg {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>;
  if (kind === "end") return <svg {...p}><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></svg>;
};

const Wave: React.FC<{ who: "m" | "c"; frame: number; on: boolean; w: number }> = ({ who, frame, on, w }) => {
  const e = (env as any)[who][Math.min(frame, 1329)] || 0;
  const n = Math.floor(w / 11);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, height: 46 }}>
      {Array.from({ length: n }).map((_, i) => {
        const wob = 0.4 + 0.6 * Math.abs(Math.sin(i * 1.37 + frame * 0.55));
        const h = 5 + (on ? e * 40 * wob : 0) * (0.5 + 0.5 * Math.sin((i / n) * Math.PI));
        return <div key={i} style={{ width: 6, height: h, borderRadius: 3, background: who === "m" ? BLUE : "#dfe6e1", opacity: on ? 1 : 0.3 }} />;
      })}
    </div>
  );
};

export const Part1: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;

  // ---- camera
  const ends = MAIN.map((m) => m.e);
  const times: number[] = [0], xs: number[] = [290];
  for (let i = 1; i < MAIN.length; i++) {
    const m = ends[i - 1] - 0.3;
    times.push(m, m + 0.8);
    xs.push(xs[xs.length - 1], mx(i));
  }
  times.push(44.6, 47.2); xs.push(mx(9), 2610);
  const camX = interpolate(t, times, xs, { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const zoomBase = 0.85;
  const zoom = interpolate(t, [0, 44.6, 47.2], [zoomBase, zoomBase, 0.335], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const tx = 960 - camX * zoom, ty = 540 - MY * zoom;

  const activeIdx = MAIN.findIndex((m) => t >= m.s && t < m.e);
  const turn = TURNS.find((x) => t >= x.t && t < x.t + x.d + 0.1);
  const lastTurn = [...TURNS].reverse().find((x) => t >= x.t);
  const zoomOut = interpolate(t, [44.6, 47.2], [0, 1], clamp);
  const titleOp = interpolate(t, [0, 0.5, 2.0, 2.8], [0, 1, 1, 0], clamp);
  const uiOp = interpolate(t, [2.2, 3.0], [0, 1], clamp);
  const tag = interpolate(t, [47.8, 48.6], [0, 1], clamp);
  const ringShake = t < 3 ? Math.sin(frame * 1.6) * 6 : 0;

  const card = (done: boolean, active: boolean): React.CSSProperties => ({
    position: "absolute", width: MW, height: MH, borderRadius: 30, padding: "22px 26px", boxSizing: "border-box",
    background: active ? "linear-gradient(150deg, rgba(120,185,255,.20) 0%, rgba(59,155,255,.09) 45%, rgba(14,22,32,.62) 100%)" : done ? "linear-gradient(150deg, rgba(255,255,255,.13) 0%, rgba(255,255,255,.05) 45%, rgba(14,22,32,.62) 100%)" : "linear-gradient(150deg, rgba(255,255,255,.08) 0%, rgba(255,255,255,.03) 45%, rgba(14,20,24,.6) 100%)",
    backdropFilter: "blur(16px) saturate(150%)", WebkitBackdropFilter: "blur(16px) saturate(150%)",
    border: active ? "1.5px solid rgba(59,155,255,.45)" : done ? "1.5px solid rgba(59,155,255,.35)" : "1.5px solid rgba(255,255,255,.16)",
    boxShadow: (active ? "0 0 26px rgba(59,155,255,.17), " : "") + "0 18px 44px rgba(0,0,0,.45), inset 0 1.5px 0 rgba(255,255,255,.30), inset 0 -1px 0 rgba(255,255,255,.06)",
    opacity: active || done ? 1 : 0.62, display: "flex", flexDirection: "column", gap: 10,
  });

  // edges
  const LAB = ["answered", "greeted", "order taken", "drink chosen", "type chosen", "address given", "confirmed", "kitchen ok", "sms sent"];
  const edge = (i: number) => {
    const x1 = mx(i) + MW / 2, x2 = mx(i + 1) - MW / 2;
    const dep = ends[i] - 0.35, arr = ends[i] + 0.2;
    const prog = interpolate(t, [dep, arr], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
    const lit = t >= ends[i] - 0.1;
    const cx = (x1 + x2) / 2;
    return (
      <g key={"e" + i}>
        <path d={`M${x1},${MY} C${x1 + 70},${MY} ${x2 - 70},${MY} ${x2},${MY}`} stroke={lit ? BLUE : "rgba(255,255,255,.36)"} strokeWidth={lit ? 5.5 : 3.5} fill="none" strokeLinecap="round" />
        <circle cx={x1} cy={MY} r={9} fill={lit ? BLUE : "#1b2420"} stroke={lit ? "#cfe6ff" : "rgba(255,255,255,.5)"} strokeWidth={2.5} />
        <circle cx={x2} cy={MY} r={9} fill={t >= ends[i] + 0.1 ? BLUE : "#1b2420"} stroke={t >= ends[i] + 0.1 ? "#cfe6ff" : "rgba(255,255,255,.5)"} strokeWidth={2.5} />
        <rect x={cx - 66} y={MY - 62} width={132} height={32} rx={16} fill="rgba(16,22,26,.92)" stroke={lit ? BLUE : "rgba(255,255,255,.28)"} strokeWidth={1.5} />
        <text x={cx} y={MY - 40} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize={16} fill={lit ? "#cfe6ff" : "rgba(255,255,255,.7)"}>{LAB[i]}</text>
        {prog > 0 && prog < 1 && (
          <g>
            <circle cx={x1 + (x2 - x1) * prog} cy={MY} r={26} fill={BLUE} opacity={0.22} />
            <circle cx={x1 + (x2 - x1) * prog} cy={MY} r={11} fill="#fff" />
            <circle cx={x1 + (x2 - x1) * prog} cy={MY} r={6.5} fill={BLUE} />
          </g>
        )}
      </g>
    );
  };

  // zoom-out pulse for branch nodes
  const pulseT = (k: number) => 46.0 + k * 0.16;

  return (
    <AbsoluteFill style={{ background: "#101311", fontFamily: SAN, color: MINT, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/call.mp3")} />
      {/* dot grid */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.13) 2px, transparent 2.5px)", backgroundSize: `${60 * zoom}px ${60 * zoom}px`, backgroundPosition: `${tx}px ${ty}px`, opacity: uiOp }} />
      <AbsoluteFill style={{ background: "radial-gradient(1100px 650px at 50% 45%, rgba(59,155,255,.10), transparent 70%)" }} />
      <div style={{ position: "absolute", left: 200 + Math.sin(frame / 90) * 80, top: 160, width: 620, height: 620, borderRadius: 310, background: "rgba(59,155,255,.20)", filter: "blur(120px)", opacity: uiOp }} />
      <div style={{ position: "absolute", left: 1150 - Math.sin(frame / 110) * 90, top: 380, width: 640, height: 560, borderRadius: 320, background: "rgba(74,107,80,.35)", filter: "blur(120px)", opacity: uiOp }} />

      {/* world */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transform: `translate(${tx}px, ${ty}px) scale(${zoom})`, transformOrigin: "0 0", opacity: uiOp }}>
        <svg style={{ position: "absolute", left: -400, top: -200, overflow: "visible" }} width={6000} height={1400}>
          <g transform="translate(400,200)">
            {/* branch edges: from main node port to branch port, with condition pill */}
            {BR.map((b, k) => {
              const x1 = mx(b.from), y1 = b.up ? MY - MH / 2 : MY + MH / 2;
              const x2 = bx(b), y2 = b.up ? by(b) + BH / 2 : by(b) - BH / 2;
              const on = t >= pulseT(k);
              const my = (y1 + y2) / 2, mxm = (x1 + x2) / 2;
              return (
                <g key={k}>
                  <path d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`} stroke={on ? BLUE : "rgba(255,255,255,.34)"} strokeWidth={on ? 4.5 : 3.5} fill="none" strokeLinecap="round" />
                  <circle cx={x1} cy={y1} r={8} fill={on ? BLUE : "#1b2420"} stroke={on ? "#cfe6ff" : "rgba(255,255,255,.5)"} strokeWidth={2.5} />
                  <rect x={mxm - 78} y={my - 17} width={156} height={34} rx={17} fill="rgba(16,22,26,.92)" stroke={on ? BLUE : "rgba(255,255,255,.28)"} strokeWidth={1.5} />
                  <text x={mxm} y={my + 6} textAnchor="middle" fontFamily="Inter" fontWeight={700} fontSize={17} fill={on ? "#cfe6ff" : "rgba(255,255,255,.7)"}>{b.cond}</text>
                </g>
              );
            })}
            {MAIN.slice(0, -1).map((_, i) => edge(i))}
          </g>
        </svg>

        {/* branch nodes */}
        {BR.map((b, k) => {
          const on = interpolate(t, [pulseT(k), pulseT(k) + 0.4], [0, 1], clamp);
          const fl = Math.sin(frame * 0.05 + k) * 4;
          return (
            <div key={k} style={{ position: "absolute", left: bx(b) - BW / 2, top: by(b) - BH / 2 + fl, width: BW, height: BH, borderRadius: 26, padding: "18px 22px", boxSizing: "border-box", background: "linear-gradient(150deg, rgba(255,255,255,.09) 0%, rgba(255,255,255,.03) 45%, rgba(14,20,24,.62) 100%)", backdropFilter: "blur(14px) saturate(150%)", WebkitBackdropFilter: "blur(14px) saturate(150%)", border: on > 0.5 ? "1.5px solid rgba(59,155,255,.5)" : "1.5px solid rgba(255,255,255,.15)", boxShadow: (on > 0.5 ? "0 0 22px rgba(59,155,255,.2), " : "") + "0 14px 36px rgba(0,0,0,.4), inset 0 1.5px 0 rgba(255,255,255,.26)", opacity: 0.68 + 0.32 * on }}>
              <div style={{ position: "absolute", left: BW / 2 - 8, top: b.up ? BH - 8 : -8, width: 16, height: 16, borderRadius: 8, background: on > 0.5 ? BLUE : "#1b2420", border: `2.5px solid ${on > 0.5 ? "#cfe6ff" : "rgba(255,255,255,.45)"}` }} />
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon kind="branch" c={on > 0.5 ? BLUE : GREY} /></div>
                <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: 2.5, color: on > 0.5 ? BLUE : GREY }}>{b.tag}</div>
              </div>
              <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 30, marginTop: 10, lineHeight: 1.1, textShadow: "0 2px 8px rgba(0,0,0,.55)" }}>{b.title}</div>
              <div style={{ fontWeight: 700, fontSize: 20, opacity: 0.75, marginTop: 6, textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>{b.sub}</div>
            </div>
          );
        })}

        {/* main nodes */}
        {MAIN.map((m, i) => {
          const active = i === activeIdx;
          const done = t >= m.e || (active && false);
          const pop = spring({ frame: frame - m.s * fps, fps, config: { damping: 12, stiffness: 140 } });
          const sc = active ? 1 + 0.05 * Math.min(1, pop) : 1;
          const chipOn = m.chip && t >= (m.chipT as number);
          const chipS = m.chip ? spring({ frame: frame - (m.chipT as number) * fps, fps, config: { damping: 12 } }) : 0;
          const speaking = active && turn;
          return (
            <div key={i} style={{ ...card(done, active), left: mx(i) - MW / 2, top: MY - MH / 2, transform: `scale(${sc})` }}>
              {active && <div style={{ position: "absolute", inset: -3, borderRadius: 33, padding: 4, boxSizing: "border-box", background: `conic-gradient(from ${frame * 9}deg, rgba(59,155,255,0) 0deg, rgba(59,155,255,0) 215deg, rgba(59,155,255,.9) 330deg, #bfe0ff 360deg)`, WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude", pointerEvents: "none" }} />}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 26, background: active ? BLUE : done ? "rgba(59,155,255,.25)" : "rgba(255,255,255,.08)", display: "flex", alignItems: "center", justifyContent: "center", transform: i === 0 ? `rotate(${ringShake}deg)` : "none" }}>
                    <Icon kind={m.kind} c={active ? "#08121c" : done ? BLUE : GREY} />
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 17, letterSpacing: 2.5, color: active || done ? BLUE : GREY }}>{m.kind === "call" ? "START" : m.kind === "speak" ? "MIA SPEAKS" : m.kind === "tool" ? "ACTION" : "END"}</div>
                </div>
                {done && <div style={{ width: 36, height: 36, borderRadius: 18, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#08121c" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
              </div>
              <div style={{ fontFamily: SER, fontWeight: 900, fontSize: 38, lineHeight: 1.05, textShadow: "0 2px 10px rgba(0,0,0,.55)" }}>{m.title}</div>
              <div style={{ fontWeight: 700, fontSize: 21, opacity: 0.82, textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>{m.sub}</div>
              <div style={{ marginTop: "auto", minHeight: 46, display: "flex", alignItems: "center" }}>
                {active && m.kind === "speak" ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%" }}>
                    <Wave who={turn?.who ?? "m"} frame={frame} on={!!speaking} w={m.chip && chipOn ? 130 : 330} />
                    {m.chip && chipOn && <div style={{ marginLeft: "auto", padding: "8px 16px", borderRadius: 20, background: BLUE, color: "#08121c", fontWeight: 800, fontSize: 20, transform: `scale(${Math.min(1, chipS)})` }}>{m.chip}</div>}
                  </div>
                ) : m.chip && chipOn ? (
                  <div style={{ padding: "8px 18px", borderRadius: 20, background: done && !active ? "rgba(59,155,255,.22)" : BLUE, color: done && !active ? BLUE : "#08121c", fontWeight: 800, fontSize: 21, border: done && !active ? "1.5px solid rgba(59,155,255,.6)" : "none", transform: `scale(${Math.min(1, chipS)})` }}>{m.chip}</div>
                ) : active && m.kind === "tool" ? (
                  <div style={{ fontWeight: 800, fontSize: 20, color: BLUE }}>Running…</div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* top bar */}
      <AbsoluteFill style={{ opacity: uiOp, padding: "34px 60px", pointerEvents: "none" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SER, fontWeight: 900, fontSize: 31, color: "#08121c" }}>O</div>
            <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 34 }}>Ovenlark Pizza <span style={{ opacity: 0.5, fontFamily: SAN, fontSize: 22 }}>· AI Voice Agent flow</span></div>
          </div>
          <div style={{ padding: "9px 22px", borderRadius: 40, background: "rgba(59,155,255,.16)", border: "1.5px solid rgba(59,155,255,.5)", fontWeight: 800, fontSize: 22, display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ width: 13, height: 13, borderRadius: 7, background: BLUE, opacity: 0.6 + 0.4 * Math.sin(frame * 0.3) }} />
            {t < 3 ? "Incoming call…" : t >= 43.4 ? "Call ended" : "Live call"}
          </div>
        </div>
      </AbsoluteFill>

      {/* live caption */}
      {lastTurn && t < 44.4 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, background: "linear-gradient(transparent, rgba(8,10,9,.92) 45%)", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 38, opacity: uiOp }}>
          {(() => {
            const x = lastTurn; const p = Math.min(1, (t - x.t) / (x.d * 0.85)); const isM = x.who === "m";
            return (
              <div style={{ display: "flex", alignItems: "center", gap: 22, maxWidth: 1500 }}>
                <div style={{ padding: "6px 18px", borderRadius: 18, fontWeight: 800, fontSize: 18, letterSpacing: 2.5, background: isM ? BLUE : "rgba(255,255,255,.14)", color: isM ? "#08121c" : MINT, whiteSpace: "nowrap" }}>{isM ? "MIA" : "CUSTOMER"}</div>
                <div style={{ fontSize: 33, fontWeight: 700, lineHeight: 1.25 }}>{x.text.slice(0, Math.ceil(x.text.length * p))}</div>
              </div>
            );
          })()}
        </div>
      )}
      {t >= 44.6 && t < 47.6 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", fontFamily: SER, fontWeight: 700, fontSize: 52, opacity: interpolate(t, [45.0, 45.6, 47.0, 47.6], [0, 1, 1, 0], clamp) }}>
          Plus a path for <span style={{ color: BLUE }}>every other scenario</span>
        </div>
      )}

      {/* intro title */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: titleOp, flexDirection: "column", gap: 30, background: `rgba(16,19,17,${0.85 * titleOp})` }}>
        <div style={{ transform: `rotate(${ringShake}deg)` }}><Icon kind="call" c={BLUE} /></div>
        <div style={{ fontFamily: SER, fontWeight: 900, fontSize: 120, letterSpacing: -2 }}>AI Voice Agent <span style={{ color: BLUE }}>Demo</span></div>
      </AbsoluteFill>

      {/* closing tagline */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: tag, background: `rgba(16,19,17,${0.92 * tag})` }}>
        <div style={{ fontFamily: SER, fontWeight: 900, fontSize: 112, textAlign: "center", lineHeight: 1.1, transform: `translateY(${(1 - tag) * 24}px)` }}>
          Answers every call.<br /><span style={{ color: BLUE }}>Day or night.</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
