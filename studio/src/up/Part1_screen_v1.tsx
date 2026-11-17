import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";
import env from "./env.json";

export const P1_TOTAL = 50 * 30;
const BLUE = "#3B9BFF", BLUE2 = "#2F7FE8", MINT = "#F5F7F5", FOREST = "#4A6B50";
const fontCss = `
@font-face{font-family:Fraunces;font-weight:700;src:url(${staticFile("upwork/fraunces-latin-700-normal.woff2")})}
@font-face{font-family:Fraunces;font-weight:900;src:url(${staticFile("upwork/fraunces-latin-900-normal.woff2")})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile("upwork/inter-latin-700-normal.woff2")})}
@font-face{font-family:Inter;font-weight:800;src:url(${staticFile("upwork/inter-latin-800-normal.woff2")})}`;
const SER = "Fraunces, serif", SAN = "Inter, sans-serif";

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
const ROWS = [
  { k: "Item", v: "Large pepperoni pizza", t: 11.2 },
  { k: "Drink", v: "Coke", t: 18.6 },
  { k: "Type", v: "Delivery", t: 26.0 },
  { k: "Address", v: "12 Park Road", t: 27.4 },
  { k: "Ready in", v: "about 30 min", t: 33.6 },
  { k: "Status", v: "Confirmed", t: 41.2 },
];

const Wave: React.FC<{ who: "m" | "c"; frame: number; active: boolean }> = ({ who, frame, active }) => {
  const e = (env as any)[who][Math.min(frame, 1329)] || 0;
  const bars = 34;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, height: 170 }}>
      {Array.from({ length: bars }).map((_, i) => {
        const wob = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.37 + frame * 0.55));
        const h = 6 + (active ? e * 160 * wob : 0) * (0.55 + 0.45 * Math.sin(i / bars * Math.PI));
        return <div key={i} style={{ width: 9, height: h, borderRadius: 4, background: who === "m" ? BLUE : "#cfd8d2", opacity: active ? 1 : 0.35 }} />;
      })}
    </div>
  );
};

const Check: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ width: 56, height: 56, borderRadius: 28, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s})` }}>
    <svg width="30" height="30" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#0b1620" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>
);

export const Part1: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const fps = 30;
  const layoutOp = interpolate(t, [2.2, 3.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleOp = interpolate(t, [0, 0.5, 2.3, 3.0], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ringing = t < 3.0;
  const active = TURNS.find((x) => t >= x.t && t < x.t + x.d + 0.1);
  const callEnded = t >= 43.2;
  const sec = Math.max(0, Math.floor(t - 3.0));
  const mm = String(Math.floor(sec / 60)).padStart(2, "0"), ss = String(Math.min(sec, 41) % 60).padStart(2, "0");
  const shown = TURNS.filter((x) => t >= x.t);
  const kitchen = spring({ frame: frame - 43.3 * fps, fps, config: { damping: 14 } });
  const sms = spring({ frame: frame - 45.2 * fps, fps, config: { damping: 14 } });
  const tag = interpolate(t, [47.3, 48.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shake = ringing ? Math.sin(frame * 1.6) * 6 : 0;

  const card: React.CSSProperties = { background: "rgba(255,255,255,0.045)", border: "1.5px solid rgba(59,155,255,0.35)", borderRadius: 28, boxShadow: "0 20px 60px rgba(0,0,0,.35)" };

  return (
    <AbsoluteFill style={{ background: "radial-gradient(1200px 700px at 30% 20%, #1A241C 0%, #121212 70%)", fontFamily: SAN, color: MINT }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/call.mp3")} />
      {/* intro title */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: titleOp, flexDirection: "column", gap: 30 }}>
        <div style={{ transform: `rotate(${shake}deg)` }}>
          <svg width="130" height="130" viewBox="0 0 24 24" fill={BLUE}><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.300 0 .7-.2 1l-2.300 2.200z" /></svg>
        </div>
        <div style={{ fontFamily: SER, fontWeight: 900, fontSize: 120, letterSpacing: -2 }}>AI Voice Agent <span style={{ color: BLUE }}>Demo</span></div>
      </AbsoluteFill>

      <AbsoluteFill style={{ opacity: layoutOp, padding: "56px 70px" }}>
        {/* top bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ width: 54, height: 54, borderRadius: 16, background: BLUE, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SER, fontWeight: 900, fontSize: 32, color: "#0b1620" }}>O</div>
            <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 38 }}>Ovenlark Pizza <span style={{ opacity: 0.5, fontFamily: SAN, fontWeight: 700, fontSize: 24 }}>· AI Voice Agent</span></div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 24px", borderRadius: 40, background: callEnded ? "rgba(255,255,255,.08)" : "rgba(59,155,255,.16)", border: "1.5px solid rgba(59,155,255,.5)", fontWeight: 800, fontSize: 24 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: callEnded ? "#8a948d" : BLUE, opacity: callEnded ? 1 : 0.6 + 0.4 * Math.sin(frame * 0.3) }} />
            {callEnded ? "Call ended" : ringing ? "Incoming call…" : `Live call  ${mm}:${ss}`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 36, marginTop: 36, height: 800 }}>
          {/* voices */}
          <div style={{ ...card, width: 560, padding: 36, display: "flex", flexDirection: "column", gap: 50 }}>
            <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: 3, opacity: 0.6 }}>VOICE</div>
            {(["m", "c"] as const).map((w) => (
              <div key={w} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <div style={{ width: 76, height: 76, borderRadius: 38, background: w === "m" ? BLUE : "#2d3a31", border: active?.who === w ? `4px solid ${BLUE}` : "4px solid transparent", boxShadow: active?.who === w && w === "m" ? `0 0 40px ${BLUE}` : "none", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SER, fontWeight: 900, fontSize: 38, color: w === "m" ? "#0b1620" : MINT }}>{w === "m" ? "M" : "C"}</div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 32 }}>{w === "m" ? "Mia" : "Customer"}</div>
                    <div style={{ fontWeight: 700, fontSize: 21, color: w === "m" ? BLUE : "#9aa79f" }}>{w === "m" ? "AI voice agent" : "Caller"}</div>
                  </div>
                </div>
                <Wave who={w} frame={frame} active={active?.who === w} />
              </div>
            ))}
            <div style={{ marginTop: "auto", fontSize: 21, fontWeight: 700, opacity: 0.55, lineHeight: 1.4 }}>Demo with made-up business and caller</div>
          </div>

          {/* transcript */}
          <div style={{ ...card, width: 700, padding: 36, display: "flex", flexDirection: "column", gap: 18, overflow: "hidden", justifyContent: "flex-end" }}>
            <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: 3, opacity: 0.6, position: "absolute", transform: "translateY(-" + 0 + "px)" }}></div>
            {shown.slice(-4).map((x) => {
              const p = Math.min(1, (t - x.t) / (x.d * 0.85));
              const txt = x.text.slice(0, Math.ceil(x.text.length * p));
              const isM = x.who === "m";
              const a = interpolate(t - x.t, [0, 0.25], [0, 1], { extrapolateRight: "clamp" });
              return (
                <div key={x.t} style={{ alignSelf: isM ? "flex-start" : "flex-end", maxWidth: 560, opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}>
                  <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: 2, marginBottom: 6, color: isM ? BLUE : "#9aa79f", textAlign: isM ? "left" : "right" }}>{isM ? "MIA" : "CUSTOMER"}</div>
                  <div style={{ padding: "18px 24px", borderRadius: 22, fontSize: 29, lineHeight: 1.35, fontWeight: 700, background: isM ? "rgba(59,155,255,.18)" : "rgba(255,255,255,.1)", border: isM ? "1.5px solid rgba(59,155,255,.55)" : "1.5px solid rgba(255,255,255,.15)" }}>{txt}</div>
                </div>
              );
            })}
          </div>

          {/* order ticket */}
          <div style={{ ...card, flex: 1, padding: 36, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: 3, opacity: 0.6 }}>NEW ORDER</div>
              <div style={{ fontWeight: 800, fontSize: 22, color: BLUE }}>#1042</div>
            </div>
            <div style={{ height: 2, background: "rgba(255,255,255,.12)", margin: "22px 0" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {ROWS.map((r) => {
                const s = spring({ frame: frame - r.t * fps, fps, config: { damping: 16 } });
                const done = t >= r.t;
                const last = r.k === "Status";
                return (
                  <div key={r.k} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", opacity: done ? Math.min(1, s * 1.5) : 0.25, transform: `translateX(${done ? (1 - s) * 30 : 0}px)` }}>
                    <div style={{ fontWeight: 700, fontSize: 22, opacity: 0.55 }}>{r.k}</div>
                    <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 31, color: last && done ? BLUE : MINT, textAlign: "right" }}>{done ? r.v : "…"}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: kitchen > 0.02 ? 1 : 0.2 }}>
                <Check s={Math.max(0, kitchen)} />
                <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 30 }}>Order sent to kitchen</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: sms > 0.02 ? 1 : 0.2 }}>
                <Check s={Math.max(0, sms)} />
                <div style={{ fontFamily: SER, fontWeight: 700, fontSize: 30 }}>SMS confirmation sent</div>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {/* closing tagline */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: tag, background: `rgba(18,18,18,${0.9 * tag})` }}>
        <div style={{ fontFamily: SER, fontWeight: 900, fontSize: 112, textAlign: "center", lineHeight: 1.1, transform: `translateY(${(1 - tag) * 24}px)` }}>
          Answers every call.<br /><span style={{ color: BLUE }}>Day or night.</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
