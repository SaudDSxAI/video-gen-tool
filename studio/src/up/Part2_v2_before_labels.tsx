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
type ZK = [number, number, number, number]; // [t(rel s), scale, fx, fy]
type Clip = { src: string; a: number; len: number; zoom: ZK[]; url: string };
const CLIPS: Clip[] = [
  { src: "doc", a: S[1], len: 5.9, url: "Documents", zoom: [[0, 1.0, .5, .5], [0.9, 1.9, .24, .45], [3.2, 1.9, .24, .55], [4.0, 1.45, .62, .5]] },
  { src: "req", a: S[2], len: 3.7, url: "Requirements", zoom: [[0, 1.35, .5, .3], [1.5, 1.35, .5, .3], [2.6, 1.2, .5, .45]] },
  { src: "post", a: S[3], len: 3.4, url: "Posters", zoom: [[0, 1.4, .5, .3], [1.6, 1.0, .5, .5], [2.6, 1.0, .5, .5]] },
  { src: "apply", a: S[4], len: 5.4, url: "Apply form (candidates)", zoom: [[0, 1.4, .5, .3], [2.6, 1.4, .5, .5], [4.2, 1.2, .5, .7]] },
  { src: "dup", a: S[5], len: 4.6, url: "Duplicates", zoom: [[0, 1.5, .5, .3], [2.5, 1.5, .5, .4]] },
  { src: "cand", a: S[6], len: 5.4, url: "Candidates", zoom: [[0, 1.5, .5, .2], [2.0, 1.3, .5, .3], [4.0, 1.0, .5, .6]] },
  { src: "camp", a: S[7], len: 3.6, url: "Candidates · Create campaign", zoom: [[0, 1.2, .5, .45], [2.0, 1.3, .55, .8]] },
  { src: "ai", a: S[7] + 3.6, len: 4.7, url: "Interviews", zoom: [[0, 1.0, .5, .5], [1.4, 1.2, .45, .45], [3.4, 1.15, .5, .5]] },
  { src: "pipe", a: S[8], len: 4.6, url: "Pipeline", zoom: [[0, 1.0, .5, .5], [1.2, 1.5, .45, .4], [3.2, 1.5, .8, .4]] },
  { src: "offer", a: S[9], len: 6.8, url: "Documents · Offer letter", zoom: [[0, 1.9, .24, .45], [3.2, 1.9, .24, .55], [4.4, 1.45, .62, .5]] },
];
const WIN = { x: 240, y: 118, w: 1440, h: 810 };
const BAR = 38;

const zoomAt = (zk: ZK[], t: number) => {
  const ts = zk.map((z) => z[0]);
  const f = (i: number) => interpolate(t, ts, zk.map((z) => z[i]), { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return { s: f(1), fx: f(2), fy: f(3) };
};


// ---------- AI interview screen (our own UI, COTER Global theme) ----------
const CG = { page: "#F5F7F5", card: "#FFFFFF", text: "#1A241C", sec: "#526655", acc: "#4A6B50", accH: "#38523D", border: "rgba(26,36,28,.10)", gold: "#E0A800", red: "#D64545" };
const IV_Q = "Tell me about a serious incident you handled on site. What did you do first?";
const InterviewUI: React.FC<{ rt: number }> = ({ rt }) => {
  const f = Math.round(rt * 30);
  const start = rt > 1.5;
  const press = interpolate(rt, [1.4, 1.5, 1.7], [1, 0.95, 1], clamp);
  const qType = IV_Q.slice(0, Math.max(0, Math.floor((rt - 2.1) * 34)));
  const bars = Array.from({ length: 34 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(f * 0.23 + i * 0.7) * Math.cos(f * 0.11 + i * 0.31)));
  const pill = (txt: string, on = true) => <span style={{ padding: "6px 14px", borderRadius: 20, fontSize: 17, fontWeight: 700, background: on ? "rgba(74,107,80,.12)" : "#eef1ee", color: on ? CG.acc : CG.sec, border: `1px solid ${on ? "rgba(74,107,80,.25)" : CG.border}` }}>{txt}</span>;
  const card: React.CSSProperties = { background: CG.card, border: `1px solid ${CG.border}`, borderRadius: 14, boxShadow: "0 2px 4px rgba(26,36,28,.08)" };
  return (
    <div style={{ position: "absolute", inset: 0, background: CG.page, color: CG.text, fontFamily: HEAD, display: "flex" }}>
      {/* sidebar */}
      <div style={{ width: 230, borderRight: `1px solid ${CG.border}`, padding: "22px 16px", boxSizing: "border-box", background: "#F5F7F5" }}>
        <Img src={staticFile("upwork/coter_logo_dark.png")} style={{ height: 34, marginBottom: 26 }} />
        {["Dashboard", "Candidates", "Assistant", "Requirements", "Pipeline", "Interviews", "WhatsApp", "Documents", "Gmail"].map((n) => (
          <div key={n} style={{ padding: "10px 12px", borderRadius: 8, marginBottom: 4, fontSize: 18, fontWeight: n === "Interviews" ? 700 : 500, background: n === "Interviews" ? "rgba(74,107,80,.15)" : "transparent", color: n === "Interviews" ? CG.acc : CG.sec }}>{n}</div>
        ))}
      </div>
      <div style={{ flex: 1, padding: "26px 34px", boxSizing: "border-box" }}>
        <div style={{ ...card, padding: "16px 22px", marginBottom: 20 }}>
          <div style={{ fontSize: 28, fontWeight: 700 }}>AI Interview</div>
          <div style={{ fontSize: 16, color: CG.sec, marginTop: 2 }}>Screen candidates by voice and video. Answers are recorded and scored.</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {/* left: candidate + settings / live question */}
          <div style={{ ...card, flex: 1.25, padding: 24, minHeight: 500 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 54, height: 54, borderRadius: 27, background: CG.acc, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 21 }}>AR</div>
              <div><div style={{ fontSize: 24, fontWeight: 700 }}>Ahmed Raza</div><div style={{ fontSize: 16, color: CG.sec }}>HSE Officer · Al Noor Construction · REQ-118</div></div>
              <div style={{ marginLeft: "auto" }}>{start ? <span style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 14px", borderRadius: 20, background: "rgba(214,69,69,.12)", color: CG.red, fontWeight: 700, fontSize: 16 }}><span style={{ width: 10, height: 10, borderRadius: 5, background: CG.red, opacity: Math.sin(f * 0.3) > 0 ? 1 : 0.35 }} />Recording</span> : pill("Invited")}</div>
            </div>
            {!start ? (
              <div style={{ marginTop: 26 }}>
                <div style={{ fontSize: 15, letterSpacing: 2, fontWeight: 700, color: CG.sec, marginBottom: 12 }}>INTERVIEW SETTINGS</div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{pill("Voice + video")}{pill("6 questions")}{pill("Adaptive difficulty")}{pill("English")}</div>
                <div style={{ fontSize: 15, letterSpacing: 2, fontWeight: 700, color: CG.sec, margin: "24px 0 12px" }}>FOCUS</div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{pill("NEBOSH knowledge")}{pill("Incident handling")}{pill("Site supervision")}{pill("Gulf regulations", false)}</div>
                <div style={{ marginTop: 40, transform: `scale(${press})`, transformOrigin: "left center", display: "inline-flex", alignItems: "center", gap: 10, padding: "15px 30px", borderRadius: 10, background: CG.acc, color: "#fff", fontSize: 20, fontWeight: 700, boxShadow: "0 4px 12px rgba(26,36,28,.2)" }}>Start interview</div>
              </div>
            ) : (
              <div style={{ marginTop: 26 }}>
                <div style={{ fontSize: 15, letterSpacing: 2, fontWeight: 700, color: CG.sec }}>QUESTION 2 OF 6</div>
                <div style={{ height: 8, borderRadius: 4, background: "#e6ebe6", marginTop: 10 }}><div style={{ width: "33%", height: "100%", borderRadius: 4, background: CG.acc }} /></div>
                <div style={{ fontSize: 29, lineHeight: 1.3, fontWeight: 600, marginTop: 24, minHeight: 112 }}>{qType}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, height: 70, marginTop: 20 }}>
                  {bars.map((b, i) => <div key={i} style={{ width: 10, height: 12 + b * 58, borderRadius: 5, background: i % 5 === 0 ? CG.gold : CG.acc, opacity: 0.9 }} />)}
                </div>
                <div style={{ fontSize: 16, color: CG.sec, marginTop: 10 }}>Candidate is answering…</div>
              </div>
            )}
          </div>
          {/* right: video tile + score */}
          <div style={{ flex: 0.75, display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ ...card, height: 250, background: "linear-gradient(160deg,#2b3a2e,#1A241C)", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.4"><circle cx="12" cy="8" r="3.6" /><path d="M5 21c.8-4.4 3.5-6.6 7-6.6s6.2 2.2 7 6.6" /></svg>
              <div style={{ position: "absolute", left: 12, bottom: 10, color: "#fff", fontSize: 15, fontWeight: 600, opacity: .85 }}>Video recording</div>
            </div>
            <div style={{ ...card, padding: 20, flex: 1 }}>
              <div style={{ fontSize: 15, letterSpacing: 2, fontWeight: 700, color: CG.sec, marginBottom: 12 }}>LIVE SCORE</div>
              {[["Knowledge", 82], ["Clarity", 76], ["Confidence", 88]].map(([n, v], i) => {
                const w = start ? Math.min(Number(v), interpolate(rt, [2.4 + i * 0.3, 3.6 + i * 0.3], [0, Number(v)], clamp)) : 0;
                return <div key={String(n)} style={{ marginBottom: 14 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 600 }}><span>{n}</span><span style={{ color: CG.acc }}>{Math.round(w)}</span></div><div style={{ height: 8, borderRadius: 4, background: "#e6ebe6", marginTop: 5 }}><div style={{ width: `${w}%`, height: "100%", borderRadius: 4, background: CG.acc }} /></div></div>;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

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

  // ---------- window with real recording ----------
  const renderClip = (c: Clip) => {
    const rt = t - c.a;
    if (rt < -0.2 || rt > c.len + 0.3) return null;
    const { s, fx, fy } = zoomAt(c.zoom, Math.max(0, Math.min(c.len, rt)));
    const W = WIN.w, H = WIN.h - BAR;
    const tx = Math.max(W * (1 - s), Math.min(0, -(fx * s - 0.5) * W));
    const ty = Math.max(H * (1 - s), Math.min(0, -(fy * s - 0.5) * H));
    const op = interpolate(rt, [-0.2, 0.25, c.len - 0.2, c.len + 0.25], [0, 1, 1, 0], clamp);
    const sc = 0.965 + 0.035 * interpolate(rt, [-0.2, 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    return (
      <div key={c.src} style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, opacity: op, transform: `scale(${sc})`, borderRadius: 22, overflow: "hidden", background: "#0d120e", border: "1.5px solid rgba(255,255,255,.18)", boxShadow: "0 40px 90px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4)" }}>
        <div style={{ height: BAR, background: "linear-gradient(180deg,#232b25,#1a211c)", display: "flex", alignItems: "center", padding: "0 16px", gap: 8, borderBottom: "1px solid rgba(255,255,255,.1)" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((col) => <div key={col} style={{ width: 12, height: 12, borderRadius: 6, background: col }} />)}
          <div style={{ marginLeft: 18, padding: "4px 18px", borderRadius: 14, background: "rgba(255,255,255,.07)", fontFamily: BODY, fontWeight: 600, fontSize: 14, color: "#c8d4cc" }}>COTER Global · {c.url}</div>
          <div style={{ marginLeft: "auto", fontFamily: BODY, fontWeight: 700, fontSize: 12, letterSpacing: 2, color: SUBT }}>REAL TOOL · DEMO DATA</div>
        </div>
        <div style={{ position: "relative", width: W, height: H, overflow: "hidden", background: "#f4f6f4" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
            {<OffthreadVideo src={staticFile(`upwork/p2/${c.src}.mp4`)} muted style={{ width: W, height: H, objectFit: "cover" }} startFrom={0} />}
          </div>
        </div>
      </div>
    );
  };

  // ---------- platform-native post previews (scene after posters) ----------
  const PA = S[3] + 3.4, PB = S[4];
  const poster = staticFile("upwork/poster.png");
  const caps = {
    li: "We're hiring: HSE Officers for Al Noor Construction, Doha\n\n12 positions open · 5+ years experience · NEBOSH IGC / IOSH · 6-month contract with accommodation and transport provided.",
    ig: "Now hiring: HSE Officer 🇶🇦\n12 positions in Doha · 5+ yrs · NEBOSH / IOSH · Accommodation + transport included.\nTap the link in bio to apply.",
    fb: "NOW HIRING: HSE Officers, Doha, Qatar\n✅ 12 positions\n✅ 5+ years, NEBOSH IGC / IOSH\n✅ Accommodation + transport provided\n\nApply now using the link in this post.",
  };
  const avatar = (sz: number) => <div style={{ width: sz, height: sz, borderRadius: sz / 2, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flex: "none", border: "1px solid #ddd" }}><Img src={staticFile("upwork/coter_icon.png")} style={{ width: sz * 0.7, height: sz * 0.7 }} /></div>;
  const phoneCard = (i: number, label: string, col: string, children: React.ReactNode, ratio: string) => {
    const a = PA + 0.1 + i * 0.35;
    return (
      <div key={label} style={{ width: 430, opacity: fi(a, 0.4), transform: `translateY(${(1 - fi(a, 0.5)) * 50}px) scale(${0.94 + 0.06 * Math.min(1, pop(a))})` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "6px 16px", borderRadius: 22, background: col, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 20 }}>{label}<span style={{ opacity: 0.85, fontWeight: 600, fontSize: 16 }}>· image {ratio}</span></div>
        {children}
      </div>
    );
  };
  const postImg = (ratio: number, w: number) => <div style={{ width: w, height: w / ratio, overflow: "hidden", background: "#0a1a33" }}><Img src={poster} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 50%" }} /></div>;
  const textBlock = (txt: string, color = "#1b1f23", size = 17) => <div style={{ padding: "12px 16px", fontFamily: "Inter, sans-serif", fontSize: size, lineHeight: 1.4, color, whiteSpace: "pre-line" }}>{txt}</div>;
  const previews = t >= PA - 0.2 && t <= PB + 0.3 ? (
    <AbsoluteFill style={{ opacity: interpolate(t, [PA - 0.2, PA + 0.3, PB - 0.3, PB + 0.2], [0, 1, 1, 0], clamp) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 112, display: "flex", justifyContent: "center", gap: 36 }}>
        {phoneCard(0, "LinkedIn", "#0A66C2", (
          <div style={{ background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <div style={{ display: "flex", gap: 10, padding: "12px 16px 0", alignItems: "center" }}>{avatar(48)}<div><div style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#000" }}>COTER Global</div><div style={{ fontFamily: "Inter", fontSize: 13, color: "#666" }}>Recruitment · Just now · 🌐</div></div></div>
            {textBlock(caps.li, "#1b1f23", 15)}
            {postImg(4 / 5, 430)}
            <div style={{ display: "flex", justifyContent: "space-around", padding: "10px 0", fontFamily: "Inter", fontWeight: 600, fontSize: 14, color: "#666", borderTop: "1px solid #eee" }}><span>👍 Like</span><span>💬 Comment</span><span>🔁 Repost</span><span>✈ Send</span></div>
          </div>), "4:5")}
        {phoneCard(1, "Instagram", "#C13584", (
          <div style={{ background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <div style={{ display: "flex", gap: 10, padding: "10px 14px", alignItems: "center" }}>{avatar(38)}<div style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 15, color: "#000" }}>cotergloballtd</div></div>
            {postImg(4 / 5, 430)}
            <div style={{ padding: "10px 14px 0", fontSize: 24, display: "flex", gap: 14 }}><span>♡</span><span>💬</span><span>➤</span></div>
            {textBlock("cotergloballtd  " + caps.ig, "#000", 15)}
          </div>), "4:5")}
        {phoneCard(2, "Facebook", "#1877F2", (
          <div style={{ background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <div style={{ display: "flex", gap: 10, padding: "12px 16px 0", alignItems: "center" }}>{avatar(44)}<div><div style={{ fontFamily: "Inter", fontWeight: 700, fontSize: 16, color: "#050505" }}>COTER Global</div><div style={{ fontFamily: "Inter", fontSize: 13, color: "#65676b" }}>Just now · 🌐</div></div></div>
            {textBlock(caps.fb, "#050505", 15)}
            {postImg(4 / 5, 430)}
            <div style={{ display: "flex", justifyContent: "space-around", padding: "10px 0", fontFamily: "Inter", fontWeight: 600, fontSize: 14, color: "#65676b", borderTop: "1px solid #eee" }}><span>👍 Like</span><span>💬 Comment</span><span>↗ Share</span></div>
          </div>), "4:5")}
      </div>

    </AbsoluteFill>
  ) : null;

  // ---------- WhatsApp finale ----------
  const WA0 = S[10];
  const msgs: { a: number; me: boolean; text: string; time: string }[] = [
    { a: WA0 + 0.5, me: true, text: "Find HSE officers in Dubai with 5+ years", time: "10:42" },
    { a: WA0 + 2.0, me: false, text: "Found 12 candidates. Top 3: Ahmed Raza, Imran Siddiqui, Faisal Mehmood.", time: "10:42" },
    { a: WA0 + 4.4, me: false, text: "I can send them the interview link on WhatsApp. Reply YES to confirm.", time: "10:42" },
    { a: WA0 + 6.5, me: true, text: "YES", time: "10:43" },
    { a: WA0 + 7.5, me: false, text: "Done. 3 messages sent.", time: "10:43" },
  ];
  const waOp = interpolate(t, [WA0 - 0.3, WA0 + 0.3, END, END + 0.5], [0, 1, 1, 0], clamp);
  const tick = (c: string) => <svg width={18} height={12} viewBox="0 0 18 12" style={{ marginLeft: 4 }}><path d="M1 6.5l3.2 3.2L10 2.5M7 8.5l1.2 1.2L14.5 2.5" stroke={c} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const whatsapp = t >= WA0 - 0.4 ? (
    <AbsoluteFill style={{ opacity: waOp }}>
      <div style={{ position: "absolute", left: 700, top: 100, width: 520, height: 800, borderRadius: 64, background: "#0b0e0c", padding: 14, boxShadow: "0 40px 100px rgba(0,0,0,.65), inset 0 0 0 2px #2a2f2b", transform: `translateY(${(1 - fi(WA0 - 0.3, 0.6)) * 60}px)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 52, overflow: "hidden", background: "#0B141A", display: "flex", flexDirection: "column", position: "relative" }}>
          <div style={{ height: 44, background: "#202C33", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", fontFamily: BODY, fontWeight: 700, fontSize: 16, color: "#E9EDEF" }}><span>10:43</span><span>5G ▮▮▮</span></div>
          <div style={{ height: 76, background: "#202C33", display: "flex", alignItems: "center", gap: 14, padding: "0 16px" }}>
            <span style={{ color: "#AEBAC1", fontSize: 28 }}>←</span>
            <div style={{ width: 46, height: 46, borderRadius: 23, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Img src={staticFile("upwork/coter_icon.png")} style={{ width: 34, height: 34 }} /></div>
            <div><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 20, color: "#E9EDEF" }}>COTER Agent</div><div style={{ fontFamily: BODY, fontSize: 13, color: "#8696A0" }}>online</div></div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 22, color: "#AEBAC1", fontSize: 22 }}><span>📹</span><span>📞</span><span>⋮</span></div>
          </div>
          <div style={{ flex: 1, position: "relative", background: "#0B141A", backgroundImage: "radial-gradient(rgba(255,255,255,.035) 2px, transparent 2.5px)", backgroundSize: "34px 34px", padding: "18px 14px", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 8 }}>
            <div style={{ alignSelf: "center", padding: "4px 12px", borderRadius: 8, background: "#182229", color: "#8696A0", fontFamily: BODY, fontSize: 13, fontWeight: 600, marginBottom: 6 }}>TODAY</div>
            {msgs.map((m, i) => {
              const k = fi(m.a, 0.25); if (t < m.a) return null;
              const isYes = m.text === "YES";
              return (
                <div key={i} style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "80%", opacity: k, transform: `translateY(${(1 - k) * 14}px) scale(${isYes ? 0.9 + 0.1 * Math.min(1.12, pop(m.a, 8)) : 1})`, background: m.me ? "#005C4B" : "#202C33", color: "#E9EDEF", borderRadius: m.me ? "14px 14px 3px 14px" : "14px 14px 14px 3px", padding: "9px 12px 6px 13px", fontFamily: BODY, fontSize: 19, lineHeight: 1.32, boxShadow: isYes ? "0 0 0 3px rgba(37,211,102,.55), 0 0 40px rgba(37,211,102,.45)" : "0 1px 1px rgba(0,0,0,.35)" }}>
                  <span style={{ fontWeight: isYes ? 800 : 400, letterSpacing: isYes ? 2 : 0 }}>{m.text}</span>
                  <span style={{ float: "right", marginLeft: 14, marginTop: 8, fontSize: 12, color: "#8696A0", display: "inline-flex", alignItems: "center" }}>{m.time}{m.me && tick("#53BDEB")}</span>
                </div>
              );
            })}
            {t > WA0 + 1.2 && t < WA0 + 2.1 && !msgs[1] ? null : null}
          </div>
          <div style={{ height: 78, background: "#0B141A", display: "flex", alignItems: "center", gap: 10, padding: "0 10px" }}>
            <div style={{ flex: 1, height: 52, borderRadius: 26, background: "#202C33", display: "flex", alignItems: "center", padding: "0 18px", color: "#8696A0", fontFamily: BODY, fontSize: 19, gap: 12 }}><span>😊</span><span style={{ flex: 1 }}>Message</span><span>📎</span><span>📷</span></div>
            <div style={{ width: 52, height: 52, borderRadius: 26, background: "#00A884", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>🎤</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1260, top: 300, width: 460, opacity: fi(WA0 + 5.9, 0.4), transform: `translateX(${(1 - fi(WA0 + 5.9, 0.5)) * 40}px)` }}>
        <div style={{ ...glassBase, borderRadius: 24, padding: "22px 26px", fontFamily: BODY, fontWeight: 700, fontSize: 26, lineHeight: 1.35, color: MINT }}>Nothing changes<br />until the recruiter says <span style={{ color: GREEN }}>YES</span></div>
      </div>
    </AbsoluteFill>
  ) : null;

  // ---------- offer checklist overlay ----------
  const CL0 = 56.0;
  const checklist = t >= CL0 - 0.2 && t < S[10] + 0.2 ? (
    <div style={{ position: "absolute", left: WIN.x + WIN.w - 470, top: WIN.y + 100, width: 420, opacity: interpolate(t, [CL0 - 0.1, CL0 + 0.3, S[10] - 0.2, S[10] + 0.1], [0, 1, 1, 0], clamp), transform: `translateX(${(1 - fi(CL0, 0.5)) * 50}px)` }}>
      <div style={{ ...glassBase, borderRadius: 24, padding: "22px 26px", background: "linear-gradient(150deg, rgba(18,24,20,.92), rgba(18,24,20,.8))" }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 3, color: SUBT }}>DEPLOYMENT CHECKLIST</div>
        {["Visa", "Medical", "Flight ticket"].map((n, i) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 16, opacity: fi(CL0 + 0.4 + i * 0.5), fontFamily: BODY, fontWeight: 700, fontSize: 26 }}>
            <div style={{ width: 34, height: 34, borderRadius: 17, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.min(1.1, pop(CL0 + 0.6 + i * 0.5, 9))})` }}><Ic k="check" c="#0b1620" s={20} /></div>{n}
          </div>
        ))}
      </div>
    </div>
  ) : null;

  // ---------- AI interviewer (placeholder until real UI is inspected) ----------
  const IV = S[7] + 3.6;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(1500px 900px at 35% 45%, #1A241C 0%, #121612 70%)", fontFamily: BODY, color: MINT, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/p2_narr.mp3")} />
      <div style={{ position: "absolute", left: 160 + Math.sin(frame / 90) * 70, top: 120, width: 640, height: 520, borderRadius: 320, background: "rgba(59,155,255,.15)", filter: "blur(120px)" }} />
      <div style={{ position: "absolute", left: 1080 - Math.sin(frame / 110) * 90, top: 520, width: 700, height: 500, borderRadius: 350, background: "rgba(74,107,80,.40)", filter: "blur(130px)" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.10) 2px, transparent 2.5px)", backgroundSize: "56px 56px" }} />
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
