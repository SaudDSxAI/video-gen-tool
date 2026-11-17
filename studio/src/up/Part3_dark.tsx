import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing, OffthreadVideo, Sequence } from "remotion";

export const P3_TOTAL = Math.round(50.6 * 30);

// ---------- theme (same as Part 1: poster palette, dark glass) ----------
const MINT = "#F5F7F5", MIST = "#E5E7EB", SUBT = "#9FB0A5", BLUE = "#3B9BFF", BLUE2 = "#2F7FE8", LBLUE = "#8FC4FF", GREEN = "#7FBF8E", GOLD = "#E6B65C";
const fontCss = `
@font-face{font-family:Fraunces;font-weight:700;src:url(${staticFile("upwork/fraunces-latin-700-normal.woff2")})}
@font-face{font-family:Fraunces;font-weight:900;src:url(${staticFile("upwork/fraunces-latin-900-normal.woff2")})}
@font-face{font-family:Inter;font-weight:500;src:url(${staticFile("upwork/inter-latin-500-normal.woff2")})}
@font-face{font-family:Inter;font-weight:600;src:url(${staticFile("upwork/inter-latin-600-normal.woff2")})}
@font-face{font-family:Inter;font-weight:700;src:url(${staticFile("upwork/inter-latin-700-normal.woff2")})}
@font-face{font-family:Inter;font-weight:800;src:url(${staticFile("upwork/inter-latin-800-normal.woff2")})}`;
const HEAD = "Fraunces, serif", BODY = "Inter, sans-serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const glassBase: React.CSSProperties = {
  background: "linear-gradient(150deg, rgba(255,255,255,.11), rgba(255,255,255,.035))",
  backdropFilter: "blur(16px) saturate(140%)", WebkitBackdropFilter: "blur(16px) saturate(140%)",
  border: "1.5px solid rgba(255,255,255,.15)",
  boxShadow: "0 18px 50px rgba(0,0,0,.45), inset 0 1.5px 0 rgba(255,255,255,.22), inset 0 -1px 0 rgba(255,255,255,.04)",
};

const Ic: React.FC<{ k: string; c: string; s?: number }> = ({ k, c, s = 24 }) => {
  const p = { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: c, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (k === "check") return <svg {...p} strokeWidth={3.2}><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
  if (k === "pdf") return <svg {...p}><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5" /></svg>;
  if (k === "mail") return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 7l9 6 9-6" /></svg>;
  if (k === "link") return <svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>;
  if (k === "user") return <svg {...p}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6" /></svg>;
  if (k === "bolt") return <svg {...p}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>;
  if (k === "send") return <svg {...p}><path d="M3 11l18-8-8 18-2-8z" /></svg>;
  if (k === "chat") return <svg {...p}><path d="M4 5h16v11H10l-4 4v-4H4z" /></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="8" /></svg>;
};
import P3 from "./p3_labels.json";
const MARK_D = "M203.50,252.02 C186.08,250.02 175.70,241.84 164.61,221.37 C161.37,215.39 155.48,204.65 151.52,197.50 C147.56,190.35 140.09,176.74 134.91,167.26 C129.74,157.78 125.08,150.16 124.56,150.32 C123.73,150.59 114.33,165.36 96.43,194.50 C93.40,199.45 86.45,210.47 80.99,219.00 C75.54,227.53 69.42,237.10 67.40,240.29 C65.38,243.47 62.79,246.73 61.64,247.54 C59.93,248.74 54.42,249.00 30.81,249.00 C-4.49,249.00 -3.43,249.57 6.00,235.50 C8.58,231.65 12.94,224.90 15.69,220.50 C18.44,216.10 24.43,206.65 29.00,199.50 C37.67,185.96 71.38,132.30 78.32,121.00 C80.52,117.42 84.68,110.84 87.56,106.37 C96.01,93.26 95.84,95.36 89.37,83.74 C86.24,78.11 80.42,67.59 76.45,60.38 C66.48,42.27 63.17,37.31 57.02,31.29 C51.11,25.52 41.14,19.91 33.50,18.06 C25.77,16.19 23.36,12.93 26.02,7.96 C28.30,3.70 47.24,0.61 71.00,0.61 C90.59,0.61 96.39,1.83 105.99,7.99 C114.74,13.61 116.34,16.01 139.00,57.50 C144.10,66.85 151.89,81.03 156.31,89.00 C165.16,104.99 169.56,113.01 183.75,139.00 C189.00,148.62 195.21,159.88 197.54,164.00 C199.87,168.12 208.22,183.20 216.09,197.49 C224.15,212.12 232.16,225.39 234.43,227.85 C239.42,233.26 245.89,237.78 251.91,240.04 C258.41,242.48 260.74,248.50 256.13,250.91 C253.84,252.11 211.95,252.99 203.50,252.02 Z M231.45,195.55 C227.56,191.65 227.50,191.80 239.89,175.33 C248.00,164.54 253.47,158.40 256.41,156.80 C257.46,156.23 264.27,155.41 271.54,155.00 C284.44,154.26 284.99,154.13 294.13,149.78 C309.12,142.66 319.41,130.39 323.60,114.66 C326.56,103.54 324.85,88.56 319.30,77.00 C315.39,68.86 304.29,58.20 295.00,53.66 C284.14,48.34 279.39,47.79 248.58,48.21 C223.71,48.55 221.07,48.75 216.17,50.72 C202.84,56.09 191.43,66.23 183.52,79.74 C179.22,87.08 179.14,87.15 177.71,84.84 C174.23,79.22 163.05,58.72 162.47,56.90 C162.04,55.56 162.75,53.69 164.63,51.20 C178.57,32.74 199.55,20.12 221.32,17.09 C231.40,15.69 274.54,15.68 284.58,17.07 C310.64,20.70 334.67,38.35 346.98,62.92 C357.25,83.39 358.01,111.70 348.89,133.61 C341.83,150.56 327.07,166.31 310.50,174.55 C299.35,180.10 289.05,182.66 273.44,183.78 L261.39,184.64 L249.40,191.32 C242.81,194.99 236.62,198.00 235.66,198.00 C234.70,198.00 232.80,196.90 231.45,195.55 Z M208.31,112.59 C205.86,110.49 205.50,109.46 205.50,104.67 C205.50,100.23 205.97,98.67 207.91,96.60 C215.23,88.80 228.58,95.75 226.60,106.33 C225.11,114.27 214.49,117.91 208.31,112.59 Z M244.77,112.08 C241.88,109.50 241.50,108.57 241.50,104.00 C241.50,99.58 241.91,98.48 244.30,96.42 C249.70,91.77 255.37,92.04 260.15,97.16 C269.54,107.21 255.04,121.27 244.77,112.08 Z M282.78,113.44 C279.26,111.53 278.00,109.08 278.00,104.14 C278.00,96.31 286.05,90.90 292.63,94.31 C297.32,96.73 299.27,99.57 299.27,103.95 C299.27,112.88 290.76,117.78 282.78,113.44 Z";
const T = P3.audio as Record<string, number>;
const DUR: Record<string, number> = { p3_00: 7.41, p3_01: 4.62, p3_02: 3.91, p3_03: 5.89, q1: 2.9, a1: 7.87, q2: 1.37, p3_04: 3.15, p3_05: 6.41 };
const CAPS: { k: string; who: string; text: string }[] = [
  { k: "p3_00", who: "", text: "Next, AI chatbots. The first is Lambda Prac, an AI interviewer I built for interview practice." },
  { k: "p3_01", who: "", text: "You upload your CV, and it builds questions from your own experience." },
  { k: "p3_02", who: "", text: "Then you pick the role, the level, and how hard it should be." },
  { k: "p3_03", who: "", text: "The interview starts, and the AI speaks, listens, and asks follow-up questions." },
  { k: "q1", who: "Interviewer (demo voice)", text: "Tell me about a time you handled an unsafe situation on site." },
  { k: "a1", who: "Candidate (my cloned voice)", text: "On my last project, I found workers without harnesses at height. I stopped the job, fixed the setup, and briefed the team." },
  { k: "q2", who: "Interviewer (demo voice)", text: "Why did you stop the whole job?" },
  { k: "p3_04", who: "", text: "Afterwards, you get feedback on every answer." },
  { k: "p3_05", who: "", text: "I also build custom chatbots, trained on a business's own documents, for websites and WhatsApp." },
];
type Lab = { t0: number; t1: number; box: number[]; text: string; pos: string };
const WIN = { x: 240, y: 104, w: 1440, h: 848 };
const BAR = 38;
const C0 = 7.9;
const WEND = P3.total + 0.1;
const B = P3.bounds as Record<string, number>;

export const Part3: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;
  const fi = (a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = (a: number, damp = 11) => spring({ frame: frame - a * fps, fps, config: { damping: damp, stiffness: 150 } });

  const introOp = interpolate(t, [0, 0.4, 7.2, 7.9], [0, 1, 1, 0], clamp);
  const intro = (
    <AbsoluteFill style={{ opacity: introOp, alignItems: "center", justifyContent: "flex-start", paddingTop: 190 }}>
      <div style={{ opacity: fi(0.2), transform: `scale(${0.9 + 0.1 * Math.min(1, pop(0.2))})`, color: "#EDEFF2" }}>
        <svg width={150} height={(150 * 270) / 372} viewBox="0 0 372 270" fill="none"><g transform="translate(8,8)"><path fill="currentColor" fillRule="evenodd" d={MARK_D} /></g></svg>
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, marginTop: 34, opacity: fi(0.3), transform: `translateY(${(1 - fi(0.3)) * 20}px)` }}>PART 3 · AI CHATBOTS</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 150, letterSpacing: -4, marginTop: 14, opacity: fi(0.5), transform: `translateY(${(1 - fi(0.5, 0.6)) * 50}px)` }}>Lambda <span style={{ color: BLUE }}>Prac</span></div>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: "#c8d4cc", marginTop: 14, opacity: fi(1.3) }}>An AI interviewer for interview practice</div>
    </AbsoluteFill>
  );

  const winOp = interpolate(t, [C0 - 0.2, C0 + 0.3, WEND - 0.2, WEND + 0.3], [0, 1, 1, 0], clamp);
  const W = WIN.w, H = WIN.h - BAR;
  const title = t < B.cfg ? "Profile" : t < B.start ? "New interview" : t < B.int ? "Before you begin" : t < B.rep ? "Live interview" : "Results";
  const labs = (P3.labels as Lab[]).map((lb, i) => {
    if (t < lb.t0 - 0.05 || t > lb.t1 + 0.1) return null;
    const rt = t - lb.t0;
    const k = Math.min(1, Math.max(0, spring({ frame: Math.round(rt * fps), fps, config: { damping: 13, stiffness: 170 } })));
    const fade = interpolate(t, [lb.t0, lb.t0 + 0.15, lb.t1 - 0.12, lb.t1 + 0.05], [0, 1, 1, 0], clamp);
    const [bx, by, bw, bh] = lb.box;
    const L = bx * W, Tp = by * H, Wd = bw * W, Ht = bh * H;
    const pillH = 44;
    const pl = L + 4;
    let pt = Tp - pillH - 8;
    if (lb.pos === "b") pt = Tp + Ht + 8;
    if (pt < 6) pt = Tp + 10;
    return (
      <div key={i} style={{ position: "absolute", inset: 0, opacity: fade, pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: L, top: Tp, width: Wd, height: Ht, border: `4px solid ${BLUE}`, borderRadius: 14, background: "rgba(59,155,255,.09)", boxShadow: "0 0 0 2px rgba(10,20,34,.35), 0 0 26px rgba(59,155,255,.45)", transform: `scale(${0.96 + 0.04 * k})` }} />
        <div style={{ position: "absolute", left: pl, top: pt, transform: `scale(${0.7 + 0.3 * k})`, transformOrigin: "0 50%", padding: "0 18px", height: pillH, display: "flex", alignItems: "center", borderRadius: 24, background: BLUE, color: "#06121f", fontFamily: BODY, fontWeight: 800, fontSize: 23, whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,.35)" }}>{lb.text}</div>
      </div>
    );
  });
  const sc = 0.965 + 0.035 * interpolate(t, [C0 - 0.2, C0 + 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const win = t >= C0 - 0.3 && t <= WEND + 0.4 ? (
    <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, opacity: winOp, transform: `scale(${sc})`, borderRadius: 22, overflow: "hidden", background: "#0d120e", border: "1.5px solid rgba(255,255,255,.18)", boxShadow: "0 40px 90px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4)" }}>
      <div style={{ height: BAR, background: "linear-gradient(180deg,#232b25,#1a211c)", display: "flex", alignItems: "center", padding: "0 16px", gap: 8, borderBottom: "1px solid rgba(255,255,255,.1)" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((col) => <div key={col} style={{ width: 12, height: 12, borderRadius: 6, background: col }} />)}
        <div style={{ marginLeft: 18, padding: "4px 18px", borderRadius: 14, background: "rgba(255,255,255,.07)", fontFamily: BODY, fontWeight: 600, fontSize: 14, color: "#c8d4cc" }}>Lambda Prac · {title}</div>
        <div style={{ marginLeft: "auto", fontFamily: BODY, fontWeight: 700, fontSize: 12, letterSpacing: 2, color: SUBT }}>REAL TOOL · DEMO DATA</div>
      </div>
      <div style={{ position: "relative", width: W, height: H, overflow: "hidden", background: "#f1f1ef" }}>
        <Sequence from={Math.round(C0 * fps)} durationInFrames={Math.round((WEND - C0 + 1) * fps)} layout="none">
          <OffthreadVideo src={staticFile("upwork/p3/lp.mp4")} muted style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />
        </Sequence>
        {labs}
      </div>
    </div>
  ) : null;
  const mock = t >= T.q1 - 0.5 && t <= T.q2 + DUR.q2 + 0.5 ? (
    <div style={{ position: "absolute", left: 0, right: 0, top: 46, display: "flex", justifyContent: "center", opacity: interpolate(t, [T.q1 - 0.5, T.q1 - 0.1, T.q2 + DUR.q2 + 0.2, T.q2 + DUR.q2 + 0.5], [0, 1, 1, 0], clamp) }}>
      <div style={{ ...glassBase, padding: "6px 22px", borderRadius: 30, fontFamily: BODY, fontWeight: 800, fontSize: 17, letterSpacing: 3, color: GOLD }}>MOCK INTERVIEW · DEMO VOICES</div>
    </div>
  ) : null;

  const CB0 = T.p3_05 - 0.2;
  const node = (a: number, icon: string, label: string, sub: string, col: string) => (
    <div style={{ opacity: fi(a, 0.4), transform: `translateY(${(1 - fi(a, 0.5)) * 40}px) scale(${0.92 + 0.08 * Math.min(1, pop(a))})`, ...glassBase, borderRadius: 28, width: 330, padding: "30px 26px", textAlign: "center" }}>
      <div style={{ width: 84, height: 84, borderRadius: 42, background: col, margin: "0 auto 18px", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k={icon} c="#0b1620" s={44} /></div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 38, color: MINT }}>{label}</div>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 21, color: SUBT, marginTop: 8 }}>{sub}</div>
    </div>
  );
  const arrow = (a: number) => <div style={{ opacity: fi(a, 0.3), width: 70, height: 4, borderRadius: 2, background: BLUE, position: "relative", margin: "0 12px" }}><div style={{ position: "absolute", right: -2, top: -9, width: 0, height: 0, borderLeft: `18px solid ${BLUE}`, borderTop: "11px solid transparent", borderBottom: "11px solid transparent" }} /></div>;
  const cbOp = interpolate(t, [CB0, CB0 + 0.4, 49.5, 50.2], [0, 1, 1, 0], clamp);
  const chatbots = t >= CB0 ? (
    <AbsoluteFill style={{ opacity: cbOp, alignItems: "center", justifyContent: "flex-start", paddingTop: 170 }}>
      <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, opacity: fi(CB0 + 0.1) }}>ALSO · CUSTOM CHATBOTS</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 100, letterSpacing: -3, marginTop: 12, opacity: fi(CB0 + 0.2), transform: `translateY(${(1 - fi(CB0 + 0.2, 0.6)) * 40}px)` }}>Built on <span style={{ color: BLUE }}>your documents</span></div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 70 }}>
        {node(CB0 + 1.9, "pdf", "Your documents", "Manuals, FAQs, policies", GREEN)}
        {arrow(CB0 + 2.7)}
        {node(CB0 + 3.2, "chat", "Custom chatbot", "One job, kept on topic", BLUE)}
        {arrow(CB0 + 4.0)}
        {node(CB0 + 4.4, "link", "Website · WhatsApp", "Where your customers are", GOLD)}
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 22, color: SUBT, marginTop: 40, opacity: fi(CB0 + 5.0) }}>Illustration of how I build them</div>
    </AbsoluteFill>
  ) : null;

  const cur = CAPS.map((c) => ({ ...c, a: T[c.k], d: DUR[c.k] })).filter((c) => t >= c.a - 0.05 && t <= c.a + c.d + 0.6).slice(-1)[0];
  const cap = cur ? (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center", opacity: interpolate(t, [cur.a - 0.05, cur.a + 0.25, cur.a + cur.d + 0.3, cur.a + cur.d + 0.6], [0, 1, 1, 0], clamp) }}>
      <div style={{ ...glassBase, maxWidth: 1500, padding: "14px 34px", borderRadius: 40, fontFamily: BODY, fontWeight: 600, fontSize: 30, lineHeight: 1.3, textAlign: "center", background: "linear-gradient(150deg, rgba(20,28,22,.88), rgba(20,28,22,.75))" }}>
        {cur.who && <span style={{ display: "inline-block", marginRight: 14, padding: "2px 14px", borderRadius: 18, fontSize: 20, fontWeight: 800, background: cur.k === "a1" ? GREEN : BLUE, color: "#06121f", verticalAlign: "middle" }}>{cur.who}</span>}
        {cur.text.slice(0, Math.ceil(cur.text.length * Math.min(1, (t - cur.a) / (cur.d * 0.62))))}
      </div>
    </div>
  ) : null;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(1700px 1000px at 50% 42%, #1c2a20 0%, #131814 80%)", fontFamily: BODY, color: MINT, overflow: "hidden", opacity: interpolate(t, [49.9, 50.5], [1, 0], clamp) }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/p3_audio.mp3")} />
      {intro}
      {win}
      {mock}
      {chatbots}
      {cap}
    </AbsoluteFill>
  );
};
