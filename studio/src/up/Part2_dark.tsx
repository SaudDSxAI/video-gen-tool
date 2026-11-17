import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing, OffthreadVideo, Sequence, Img } from "remotion";

export const P2_TOTAL = 69 * 30;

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

// ---------- narration timing (seconds) ----------
const S = [0.3, 7.79, 13.68, 17.41, 24.1, 29.51, 34.12, 39.53, 47.82, 52.43, 59.2];
const END = 67.9;
const LINES = [
  "Next, workflow automation. A full system I built for a Gulf H.S.E. recruitment agency.",
  "It starts with a quotation. A simple prompt creates it, and it goes to the client.",
  "Once it's accepted, the requirement is created.",
  "Then posters for LinkedIn, Instagram, and Facebook are made, and posted with one click.",
  "Candidates apply through a form, and every CV lands in the database.",
  "Duplicates are removed, and certificates are checked for expiry.",
  "A quick prompt filters out the wrong CVs, and AI ranks the rest.",
  "Candidates get a personal message on WhatsApp or email. Then an AI interviewer screens them and records the video.",
  "The best ones go to the client, and every status is tracked.",
  "Then the offer letter is generated, and a checklist keeps the visa, medical, and ticket on track.",
  "And the whole system can be managed from WhatsApp. Just message the agent. Nothing changes until the recruiter says: yes.",
];
const STEPS = ["Quotation", "Requirement", "Post", "CVs", "Screen", "Interview", "Client", "Offer", "Deploy"];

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

// ---------- real-app clips (screen recordings of the real tool, fake data) ----------
import LABELS from "./p2_labels.json";
type Lab = { t0: number; t1: number; box: number[]; text: string; pos: string };
type Clip = { src: string; a: number; url: string };
const CLIPS: Clip[] = [
  { src: "doc", a: S[1], url: "Documents" },
  { src: "req", a: S[2], url: "Requirements" },
  { src: "post", a: S[3], url: "Posters" },
  { src: "apply", a: S[4], url: "Apply form (candidates)" },
  { src: "dup", a: S[5], url: "Duplicates" },
  { src: "cand", a: S[6], url: "Candidates" },
  { src: "camp", a: S[7], url: "Candidates · Create campaign" },
  { src: "ai", a: S[7] + 3.6, url: "Interviews" },
  { src: "pipe", a: S[8], url: "Pipeline" },
  { src: "offer", a: S[9], url: "Documents · Offer letter" },
];
const WIN = { x: 210, y: 110, w: 1500, h: 840 };
const BAR = 38;
const clen = (src: string) => (LABELS as any)[src].len as number;
const clabs = (src: string) => (LABELS as any)[src].labels as Lab[];

const NAVY = "#0E2038";
const Avatar: React.FC<{ sz: number; ring?: boolean }> = ({ sz, ring }) => (
  <div style={{ width: sz, height: sz, borderRadius: sz / 2, background: NAVY, display: "flex", alignItems: "center", justifyContent: "center", flex: "none", boxShadow: ring ? "none" : "0 0 0 1px rgba(0,0,0,.08)" }}>
    <Img src={staticFile("upwork/coter_icon.png")} style={{ width: sz * 0.68, height: sz * 0.68 }} />
  </div>
);

export const Part2: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;

  const fi = (a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = (a: number, damp = 11) => spring({ frame: frame - a * fps, fps, config: { damping: damp, stiffness: 150 } });

  // ---------- progress strip ----------
  const stripIdx = t < S[1] ? -1 : t < S[2] ? 0 : t < S[3] ? 1 : t < S[4] ? 2 : t < S[5] ? 3 : t < S[7] ? 4 : t < S[8] ? 5 : t < S[9] ? 6 : t < 56.0 ? 7 : t < S[10] ? 8 : 9;
  const stripMove = interpolate(t, [6.8, 7.7], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const stripY = interpolate(stripMove, [0, 1], [640, 52]);
  const stripScale = interpolate(stripMove, [0, 1], [1.28, 1]);
  const strip = (
    <div style={{ position: "absolute", left: 0, right: 0, top: stripY - 28, display: "flex", justifyContent: "center", transform: `scale(${stripScale})`, transformOrigin: "50% 50%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {STEPS.map((s, i) => {
          const appear = t < 7.7 ? fi(2.4 + i * 0.4, 0.35) : 1;
          const done = i < stripIdx, act = i === stripIdx;
          return (
            <React.Fragment key={s}>
              <div style={{ opacity: appear, transform: `translateY(${(1 - appear) * 14}px)`, display: "flex", alignItems: "center", gap: 9, padding: "9px 18px 9px 10px", borderRadius: 40, background: act ? "rgba(59,155,255,.20)" : "rgba(255,255,255,.06)", border: act ? `1.5px solid ${BLUE}` : "1.5px solid rgba(255,255,255,.12)", boxShadow: act ? "0 0 22px rgba(59,155,255,.25)" : "none" }}>
                <div style={{ width: 28, height: 28, borderRadius: 14, background: done ? GREEN : act ? BLUE : "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: BODY, fontWeight: 800, fontSize: 14, color: done || act ? "#0b1620" : SUBT }}>{done ? <Ic k="check" c="#0b1620" s={16} /> : i + 1}</div>
                <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 17, color: act || done ? MINT : SUBT }}>{s}</div>
              </div>
              {i < STEPS.length - 1 && <div style={{ width: 22, height: 3, background: i < stripIdx ? GREEN : "rgba(255,255,255,.14)", opacity: appear }} />}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );

  // ---------- caption ----------
  const beat = S.reduce((n, a, i) => (t >= a ? i : n), 0);
  const capText = LINES[beat].slice(0, Math.ceil(LINES[beat].length * Math.min(1, (t - S[beat]) / (((beat === 10 ? END : S[beat + 1] || END) - S[beat]) * 0.62))));
  const showCap = t >= 7.7 && t < END + 0.5;

  // ---------- intro ----------
  const introOp = interpolate(t, [0, 0.4, 6.9, 7.7], [0, 1, 1, 0], clamp);
  const introScreen = (
    <AbsoluteFill style={{ opacity: introOp, alignItems: "center", justifyContent: "flex-start", paddingTop: 200 }}>
      <Img src={staticFile("upwork/coter_logo.png")} style={{ height: 78, opacity: fi(0.2) }} />
      <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, marginTop: 34, opacity: fi(0.3), transform: `translateY(${(1 - fi(0.3)) * 20}px)` }}>PART 2 · RECRUITMENT AGENCY</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 140, letterSpacing: -4, marginTop: 14, opacity: fi(0.5), transform: `translateY(${(1 - fi(0.5, 0.6)) * 50}px)` }}>Workflow <span style={{ color: BLUE }}>Automation</span></div>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: "#c8d4cc", marginTop: 14, opacity: fi(1.3) }}>From first quotation to the offer letter</div>
    </AbsoluteFill>
  );

  // ---------- window with real recording + labels ----------
  const renderClip = (c: Clip) => {
    const len = clen(c.src);
    const rt = t - c.a;
    if (rt < -0.2 || rt > len + 0.3) return null;
    const W = WIN.w, H = WIN.h - BAR;
    const vidH = W * 9 / 16, off = (vidH - H) / 2;
    const op = interpolate(rt, [-0.2, 0.25, len - 0.2, len + 0.25], [0, 1, 1, 0], clamp);
    const sc = 0.965 + 0.035 * interpolate(rt, [-0.2, 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const labs = clabs(c.src).map((lb, i) => {
      if (rt < lb.t0 - 0.05 || rt > lb.t1 + 0.1) return null;
      const k = Math.min(1, Math.max(0, spring({ frame: Math.round((rt - lb.t0) * fps), fps, config: { damping: 13, stiffness: 170 } })));
      const fade = interpolate(rt, [lb.t0, lb.t0 + 0.15, lb.t1 - 0.12, lb.t1 + 0.05], [0, 1, 1, 0], clamp);
      const [bx, by, bw, bh] = lb.box;
      const L = bx * W, T = by * vidH - off, Wd = bw * W, Ht = bh * vidH;
      const pillH = 44;
      let pl = L + 4, pt = T - pillH - 8;
      if (lb.pos === "b") pt = T + Ht + 8;
      if (lb.pos === "r") { pl = L + Wd + 14; pt = T + 20; }
      if (pt < 6) pt = T + 10;
      return (
        <div key={i} style={{ position: "absolute", inset: 0, opacity: fade, pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, border: `4px solid ${BLUE}`, borderRadius: 14, background: "rgba(59,155,255,.09)", boxShadow: "0 0 0 2px rgba(10,20,34,.35), 0 0 26px rgba(59,155,255,.45)", transform: `scale(${0.96 + 0.04 * k})`, transformOrigin: "center" }} />
          <div style={{ position: "absolute", left: pl, top: pt, transform: `scale(${0.7 + 0.3 * k})`, transformOrigin: "0 50%", padding: "0 18px", height: pillH, display: "flex", alignItems: "center", borderRadius: 24, background: BLUE, color: "#06121f", fontFamily: BODY, fontWeight: 800, fontSize: 23, whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,.35)" }}>{lb.text}</div>
        </div>
      );
    });
    return (
      <div key={c.src} style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, opacity: op, transform: `scale(${sc})`, borderRadius: 22, overflow: "hidden", background: "#0d120e", border: "1.5px solid rgba(255,255,255,.18)", boxShadow: "0 40px 90px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4)" }}>
        <div style={{ height: BAR, background: "linear-gradient(180deg,#232b25,#1a211c)", display: "flex", alignItems: "center", padding: "0 16px", gap: 8, borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((col) => <div key={col} style={{ width: 12, height: 12, borderRadius: 6, background: col }} />)}
          <div style={{ marginLeft: 18, padding: "4px 18px", borderRadius: 14, background: "rgba(255,255,255,.07)", fontFamily: BODY, fontWeight: 600, fontSize: 14, color: "#c8d4cc" }}>COTER Global · {c.url}</div>
          <div style={{ marginLeft: "auto", fontFamily: BODY, fontWeight: 700, fontSize: 12, letterSpacing: 2, color: SUBT }}>REAL TOOL · DEMO DATA</div>
        </div>
        <div style={{ position: "relative", width: W, height: H, overflow: "hidden", background: "#f4f6f4" }}>
          <Sequence from={Math.round(c.a * fps)} durationInFrames={Math.round((len + 1) * fps)} layout="none"><OffthreadVideo src={staticFile(`upwork/p2/${c.src}.mp4`)} muted style={{ position: "absolute", left: 0, top: -off, width: W, height: vidH }} /></Sequence>
          {labs}
        </div>
      </div>
    );
  };

  // ---------- platform-native post previews ----------
  const PA = S[3] + clen("post"), PB = S[4];
  const poster = staticFile("upwork/poster.png");
  const caps = {
    li: "We're hiring: HSE Officers for Al Noor Construction, Doha\n12 positions open · 5+ years · NEBOSH IGC / IOSH · 6-month contract, accommodation and transport provided.",
    ig: "Now hiring: HSE Officer, Doha\n12 positions · 5+ yrs · NEBOSH / IOSH · Accommodation and transport included. Tap the link in bio to apply.",
    fb: "NOW HIRING: HSE Officers, Doha, Qatar\n• 12 positions\n• 5+ years, NEBOSH IGC / IOSH\n• Accommodation and transport provided\nApply now using the link in this post.",
  };
  const CW = 410;
  const sv = (d: React.ReactNode, c = "#555", s = 22, w = 1.8) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
  const icoLike = (c: string) => sv(<path d="M7 11v9H4v-9zM7 11l4-8c1.5 0 2.5 1 2.2 2.6L12.6 9H19a2 2 0 0 1 2 2.4l-1.2 6.4A2.5 2.5 0 0 1 17.3 20H7" />, c);
  const icoCom = (c: string) => sv(<path d="M4 5h16v11H11l-5 4v-4H4z" />, c);
  const icoRep = (c: string) => sv(<><path d="M4 11V9a3 3 0 0 1 3-3h11l-3-3M20 13v2a3 3 0 0 1-3 3H6l3 3" /></>, c);
  const icoSend = (c: string) => sv(<path d="M21 3L3 10.5l7 3 3 7z M10 13.5L21 3" />, c);
  const icoHeart = (c: string, f = "none") => <svg width={26} height={26} viewBox="0 0 24 24" fill={f} stroke={c} strokeWidth={1.9} strokeLinejoin="round"><path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6C20.5 15 12 20.5 12 20.5z" /></svg>;
  const icoBook = (c: string) => sv(<path d="M6 3h12v18l-6-4.5L6 21z" />, c, 26, 1.9);
  const dots = (c: string) => <svg width={22} height={22} viewBox="0 0 24 24" fill={c}><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;
  const globe = (c: string) => sv(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>, c, 13, 1.6);
  const img = <div style={{ width: CW, height: CW * 1.25, overflow: "hidden", background: "#0a1a33" }}><Img src={poster} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 50%" }} /></div>;
  const F = "Inter, sans-serif";
  const card = (i: number, label: string, col: string, children: React.ReactNode) => {
    const a = PA + 0.08 + i * 0.28;
    return (
      <div key={label} style={{ width: CW, opacity: fi(a, 0.35), transform: `translateY(${(1 - fi(a, 0.45)) * 50}px) scale(${0.94 + 0.06 * Math.min(1, pop(a))})` }}>
        <div style={{ display: "inline-flex", marginBottom: 10, padding: "5px 16px", borderRadius: 22, background: col, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 20 }}>{label}</div>
        <div style={{ background: "#fff", borderRadius: 10, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>{children}</div>
      </div>
    );
  };
  const reactDot = (bg: string, ch: React.ReactNode, ml = 0) => <span style={{ width: 18, height: 18, borderRadius: 9, background: bg, display: "inline-flex", alignItems: "center", justifyContent: "center", marginLeft: ml, border: "1.5px solid #fff" }}>{ch}</span>;
  const previews = t >= PA - 0.2 && t <= PB + 0.3 ? (
    <AbsoluteFill style={{ opacity: interpolate(t, [PA - 0.2, PA + 0.3, PB - 0.3, PB + 0.2], [0, 1, 1, 0], clamp) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 92, display: "flex", justifyContent: "center", gap: 40, alignItems: "flex-start" }}>
        {card(0, "LinkedIn", "#0A66C2", (
          <div style={{ fontFamily: F }}>
            <div style={{ display: "flex", gap: 10, padding: "12px 14px 8px", alignItems: "flex-start" }}>
              <Avatar sz={48} />
              <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: 15, color: "#000000e6", lineHeight: 1.2 }}>COTER Global</div><div style={{ fontSize: 12, color: "#00000099" }}>1,284 followers</div><div style={{ fontSize: 12, color: "#00000099", display: "flex", alignItems: "center", gap: 4 }}>Just now · {globe("#00000099")}</div></div>
              <span style={{ color: "#0A66C2", fontWeight: 700, fontSize: 15, marginTop: 2 }}>+ Follow</span>
            </div>
            <div style={{ padding: "0 14px 10px", fontSize: 14.5, lineHeight: 1.38, color: "#000000e6", whiteSpace: "pre-line" }}>{caps.li}<span style={{ color: "#00000099" }}> …more</span></div>
            {img}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 14px", fontSize: 12.5, color: "#00000099" }}>
              <span style={{ display: "flex", alignItems: "center" }}>{reactDot("#378FE9", <span style={{ fontSize: 9, color: "#fff" }}>▲</span>)}{reactDot("#DF704D", <span style={{ fontSize: 8, color: "#fff" }}>♥</span>, -5)}<span style={{ marginLeft: 6 }}>126</span></span><span>8 comments · 3 reposts</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-around", padding: "6px 8px 10px", borderTop: "1px solid #e0e0e0", fontWeight: 600, fontSize: 13, color: "#00000099" }}>
              {[[icoLike, "Like"], [icoCom, "Comment"], [icoRep, "Repost"], [icoSend, "Send"]].map(([ic, n]: any) => <span key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>{ic("#00000099")}{n}</span>)}
            </div>
          </div>))}
        {card(1, "Instagram", "#C13584", (
          <div style={{ fontFamily: F }}>
            <div style={{ display: "flex", gap: 10, padding: "10px 12px", alignItems: "center" }}>
              <div style={{ padding: 2.5, borderRadius: 30, background: "linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)" }}><div style={{ padding: 2, borderRadius: 30, background: "#fff" }}><Avatar sz={36} ring /></div></div>
              <div style={{ flex: 1, fontSize: 14, color: "#000" }}><b>cotergloballtd</b> <span style={{ color: "#737373" }}>· Just now</span></div>
              {dots("#000")}
            </div>
            {img}
            <div style={{ display: "flex", padding: "10px 12px 4px", gap: 14, alignItems: "center" }}>{icoHeart("#000")}{sv(<path d="M20.5 12a8.5 8.5 0 1 1-3.6-6.9L20.5 4l-1 3.7A8.4 8.4 0 0 1 20.5 12z" />, "#000", 26, 1.9)}{icoSend("#000")}<span style={{ flex: 1 }} />{icoBook("#000")}</div>
            <div style={{ padding: "0 12px", fontSize: 14, fontWeight: 700, color: "#000" }}>48 likes</div>
            <div style={{ padding: "3px 12px 0", fontSize: 14, lineHeight: 1.35, color: "#000", whiteSpace: "pre-line" }}><b>cotergloballtd</b> {caps.ig}<span style={{ color: "#737373" }}> … more</span></div>
            <div style={{ padding: "4px 12px 0", fontSize: 14, color: "#737373" }}>View all 6 comments</div>
            <div style={{ padding: "3px 12px 12px", fontSize: 11.5, color: "#737373" }}>1 MINUTE AGO</div>
          </div>))}
        {card(2, "Facebook", "#1877F2", (
          <div style={{ fontFamily: F }}>
            <div style={{ display: "flex", gap: 10, padding: "10px 12px 6px", alignItems: "center" }}>
              <Avatar sz={40} />
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 15, color: "#050505", lineHeight: 1.2 }}>COTER Global</div><div style={{ fontSize: 12.5, color: "#65676b", display: "flex", alignItems: "center", gap: 4 }}>Just now · {globe("#65676b")}</div></div>
              {dots("#65676b")}<span style={{ color: "#65676b", fontSize: 22, marginLeft: 8 }}>✕</span>
            </div>
            <div style={{ padding: "0 12px 10px", fontSize: 15, lineHeight: 1.33, color: "#050505", whiteSpace: "pre-line" }}>{caps.fb}</div>
            {img}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", fontSize: 14, color: "#65676b" }}>
              <span style={{ display: "flex", alignItems: "center" }}>{reactDot("#1877F2", <span style={{ fontSize: 9, color: "#fff" }}>▲</span>)}{reactDot("#F33E58", <span style={{ fontSize: 8, color: "#fff" }}>♥</span>, -5)}<span style={{ marginLeft: 6 }}>84</span></span><span>12 comments · 5 shares</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-around", padding: "6px 8px 8px", margin: "0 12px", borderTop: "1px solid #ced0d4", fontWeight: 600, fontSize: 14, color: "#65676b" }}>
              {[[icoLike, "Like"], [icoCom, "Comment"], [icoSend, "Share"]].map(([ic, n]: any) => <span key={n} style={{ display: "flex", alignItems: "center", gap: 7 }}>{ic("#65676b")}{n}</span>)}
            </div>
          </div>))}
      </div>
    </AbsoluteFill>
  ) : null;

  // ---------- WhatsApp finale (current WhatsApp look, dark) ----------
  const WA0 = S[10];
  type Msg = { a: number; me: boolean; text: string; time: string; btns?: string[] };
  const msgs: Msg[] = [
    { a: WA0 + 0.5, me: true, text: "Find HSE officers in Dubai with 5+ years", time: "10:42" },
    { a: WA0 + 2.0, me: false, text: "Found 12 candidates. Top 3: Ahmed Raza, Imran Siddiqui, Faisal Mehmood.", time: "10:42" },
    { a: WA0 + 4.4, me: false, text: "I can send them the interview link on WhatsApp. Confirm?", time: "10:42", btns: ["Yes, send", "Cancel"] },
    { a: WA0 + 6.5, me: true, text: "Yes, send", time: "10:43" },
    { a: WA0 + 7.5, me: false, text: "Done. 3 messages sent.", time: "10:43" },
  ];
  const waOp = interpolate(t, [WA0 - 0.3, WA0 + 0.3, END, END + 0.5], [0, 1, 1, 0], clamp);
  const wsv = (d: React.ReactNode, c: string, s = 26, w = 1.9) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
  const tick = (c: string) => <svg width={19} height={12} viewBox="0 0 19 12" style={{ marginLeft: 4 }}><path d="M1 6.5l3.2 3.2L10 2.5M7 8.5l1.2 1.2L14.5 2.5" stroke={c} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const WGREEN = "#00A884", WIN_BG = "#0B141A", WBAR = "#1F2C34", WIN_OUT = "#005C4B", WTXT = "#E9EDEF", WSUB = "#8696A0";
  const tail = (me: boolean) => <svg width={10} height={14} viewBox="0 0 10 14" style={{ position: "absolute", top: 0, [me ? "right" : "left"]: -8 } as React.CSSProperties}>{me ? <path d="M0 0h10L0 12z" fill={WIN_OUT} /> : <path d="M10 0H0l10 12z" fill={WBAR} />}</svg>;
  const whatsapp = t >= WA0 - 0.4 ? (
    <AbsoluteFill style={{ opacity: waOp }}>
      <div style={{ position: "absolute", left: 700, top: 100, width: 520, height: 800, borderRadius: 64, background: "#0b0e0c", padding: 14, boxShadow: "0 40px 100px rgba(0,0,0,.65), inset 0 0 0 2px #2a2f2b", transform: `translateY(${(1 - fi(WA0 - 0.3, 0.6)) * 60}px)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 52, overflow: "hidden", background: WIN_BG, display: "flex", flexDirection: "column", position: "relative" }}>
          <div style={{ height: 44, background: WBAR, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", fontFamily: BODY, fontWeight: 700, fontSize: 16, color: WTXT }}><span>10:43</span><span style={{ display: "flex", gap: 6, alignItems: "center" }}><span style={{ fontSize: 13 }}>5G</span><svg width={20} height={14} viewBox="0 0 20 14" fill={WTXT}><rect x="0" y="9" width="3" height="5" /><rect x="5" y="6" width="3" height="8" /><rect x="10" y="3" width="3" height="11" /><rect x="15" y="0" width="3" height="14" /></svg><svg width={26} height={14} viewBox="0 0 26 14"><rect x="0.7" y="0.7" width="22" height="12.6" rx="3.5" fill="none" stroke={WTXT} strokeWidth="1.4" /><rect x="2.5" y="2.5" width="15" height="9" rx="2" fill={WTXT} /></svg></span></div>
          <div style={{ height: 74, background: WBAR, display: "flex", alignItems: "center", gap: 10, padding: "0 14px 0 8px" }}>
            {wsv(<path d="M15 5l-7 7 7 7" />, WTXT, 30, 2.3)}
            <Avatar sz={46} />
            <div style={{ marginLeft: 2 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: BODY, fontWeight: 600, fontSize: 20, color: WTXT }}>COTER Agent<svg width={18} height={18} viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={WGREEN} /><path d="M7 12.5l3.2 3.2L17 8.5" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
              <div style={{ fontFamily: BODY, fontSize: 13, color: WSUB }}>Business account</div>
            </div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 20, alignItems: "center" }}>
              {wsv(<><rect x="2" y="6" width="13" height="12" rx="2.5" /><path d="M15 10l6-3.5v11L15 14z" /></>, WTXT, 27)}
              {wsv(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />, WTXT, 25)}
              <svg width={22} height={22} viewBox="0 0 24 24" fill={WTXT}><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
            </div>
          </div>
          <div style={{ flex: 1, position: "relative", background: WIN_BG, backgroundImage: "radial-gradient(rgba(255,255,255,.028) 2px, transparent 2.5px)", backgroundSize: "30px 30px", padding: "14px 14px", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 7 }}>
            <div style={{ alignSelf: "center", padding: "5px 14px", borderRadius: 9, background: WBAR, color: WSUB, fontFamily: BODY, fontSize: 13.5, fontWeight: 600 }}>Today</div>
            <div style={{ alignSelf: "center", maxWidth: "88%", textAlign: "center", padding: "7px 14px", borderRadius: 10, background: WBAR, color: "#FFD279", fontFamily: BODY, fontSize: 12.5, lineHeight: 1.3, marginBottom: 6 }}>Messages and calls are end-to-end encrypted. Only people in this chat can read them.</div>
            {msgs.map((m, i) => {
              const k = fi(m.a, 0.25); if (t < m.a) return null;
              const isYes = m.me && m.text === "Yes, send";
              const prevSame = i > 0 && msgs[i - 1].me === m.me;
              const pressed = m.btns && t > WA0 + 6.2;
              return (
                <div key={i} style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "80%", opacity: k, transform: `translateY(${(1 - k) * 14}px) scale(${isYes ? 0.92 + 0.08 * Math.min(1.1, pop(m.a, 8)) : 1})`, marginTop: prevSame ? 0 : 5 }}>
                  <div style={{ position: "relative", background: m.me ? WIN_OUT : WBAR, color: WTXT, borderRadius: prevSame ? 12 : (m.me ? "12px 0 12px 12px" : "0 12px 12px 12px"), padding: "8px 11px 6px 12px", fontFamily: BODY, fontSize: 18.5, lineHeight: 1.3, boxShadow: isYes ? "0 0 0 3px rgba(37,211,102,.55), 0 0 36px rgba(37,211,102,.4)" : "0 1px 1px rgba(0,0,0,.35)" }}>
                    {!prevSame && tail(m.me)}
                    <span style={{ fontWeight: isYes ? 700 : 400 }}>{m.text}</span>
                    <span style={{ float: "right", marginLeft: 12, marginTop: 9, fontSize: 11.5, color: m.me ? "#9fc9bf" : WSUB, display: "inline-flex", alignItems: "center" }}>{m.time}{m.me && tick("#53BDEB")}</span>
                  </div>
                  {m.btns && m.btns.map((b, j) => (
                    <div key={b} style={{ marginTop: 3, background: pressed && j === 0 ? "#2a3942" : WBAR, borderRadius: 12, padding: "10px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: BODY, fontWeight: 600, fontSize: 17.5, color: "#53BDEB", boxShadow: pressed && j === 0 ? "0 0 0 2px rgba(83,189,235,.5)" : "0 1px 1px rgba(0,0,0,.35)" }}>
                      {wsv(<path d="M10 8V4l-7 8 7 8v-4c6 0 9 1.5 11 5-1-7-4-12-11-13z" />, "#53BDEB", 18, 2)}{b}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <div style={{ height: 76, background: WIN_BG, display: "flex", alignItems: "center", gap: 8, padding: "0 10px" }}>
            <div style={{ flex: 1, height: 50, borderRadius: 26, background: WBAR, display: "flex", alignItems: "center", padding: "0 16px", color: WSUB, fontFamily: BODY, fontSize: 19, gap: 12 }}>
              {wsv(<><circle cx="12" cy="12" r="9" /><path d="M8 14s1.5 2.5 4 2.5S16 14 16 14M9 9.5h.01M15 9.5h.01" /></>, WSUB, 26)}
              <span style={{ flex: 1 }}>Message</span>
              {wsv(<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.5a1.7 1.7 0 0 1-2.4-2.4L14 7" />, WSUB, 25)}
              {wsv(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, WSUB, 25)}
            </div>
            <div style={{ width: 50, height: 50, borderRadius: 25, background: WGREEN, display: "flex", alignItems: "center", justifyContent: "center" }}>{wsv(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>, "#0b141a", 26, 2.2)}</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1260, top: 300, width: 460, opacity: fi(WA0 + 5.9, 0.4), transform: `translateX(${(1 - fi(WA0 + 5.9, 0.5)) * 40}px)` }}>
        <div style={{ ...glassBase, borderRadius: 24, padding: "22px 26px", fontFamily: BODY, fontWeight: 700, fontSize: 26, lineHeight: 1.35, color: MINT }}>Nothing changes<br />until the recruiter says <span style={{ color: GREEN }}>yes</span></div>
      </div>
    </AbsoluteFill>
  ) : null;

  // ---------- offer checklist overlay ----------
  const CL0 = 56.0;
  const checklist = t >= CL0 - 0.2 && t < S[10] + 0.2 ? (
    <div style={{ position: "absolute", left: WIN.x + 24, top: WIN.y + BAR + 70, width: 400, opacity: interpolate(t, [CL0 - 0.1, CL0 + 0.3, S[10] - 0.2, S[10] + 0.1], [0, 1, 1, 0], clamp), transform: `translateX(${-(1 - fi(CL0, 0.5)) * 50}px)` }}>
      <div style={{ ...glassBase, borderRadius: 24, padding: "22px 26px", background: "linear-gradient(150deg, rgba(18,24,20,.94), rgba(18,24,20,.86))" }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 3, color: SUBT }}>DEPLOYMENT CHECKLIST</div>
        {["Visa", "Medical", "Flight ticket"].map((n, i) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, opacity: fi(CL0 + 0.4 + i * 0.5), fontFamily: BODY, fontWeight: 700, fontSize: 26 }}>
            <div style={{ width: 34, height: 34, borderRadius: 17, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.min(1.1, pop(CL0 + 0.6 + i * 0.5, 9))})` }}><Ic k="check" c="#0b1620" s={20} /></div>{n}
          </div>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(1700px 1000px at 50% 42%, #1c2a20 0%, #131814 80%)", fontFamily: BODY, color: MINT, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/p2_narr.mp3")} />
      {introScreen}
      {strip}
      {CLIPS.map(renderClip)}
      {previews}
      {checklist}
      {whatsapp}
      {showCap && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center", opacity: interpolate(t, [7.7, 8.2, END, END + 0.5], [0, 1, 1, 0], clamp) }}>
          <div style={{ ...glassBase, maxWidth: 1500, padding: "14px 34px", borderRadius: 40, fontFamily: BODY, fontWeight: 600, fontSize: 30, lineHeight: 1.3, textAlign: "center", minHeight: 40, background: "linear-gradient(150deg, rgba(20,28,22,.88), rgba(20,28,22,.75))" }}>{capText}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
