import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing } from "remotion";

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

export const Part2: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const t = frame / fps;

  // ---------- helpers ----------
  const fi = (a: number, d = 0.4) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = (a: number, damp = 11) => spring({ frame: frame - a * fps, fps, config: { damping: damp, stiffness: 150 } });
  const typed = (txt: string, a: number, cps: number) => txt.slice(0, Math.max(0, Math.floor((t - a) * cps)));
  const sceneOp = (a: number, b: number) => interpolate(t, [a - 0.05, a + 0.4, b - 0.35, b], [0, 1, 1, 0], clamp);
  const sceneY = (a: number) => (1 - interpolate(t, [a, a + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })) * 30;
  const Scene: React.FC<{ a: number; b: number; children: React.ReactNode }> = ({ a, b, children }) =>
    t >= a - 0.1 && t <= b + 0.1 ? <AbsoluteFill style={{ opacity: sceneOp(a, b), transform: `translateY(${sceneY(a)}px)` }}>{children}</AbsoluteFill> : null;
  const Tick: React.FC<{ a: number; size?: number; c?: string }> = ({ a, size = 34, c = GREEN }) => (
    <div style={{ width: size, height: size, borderRadius: size / 2, background: c, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${Math.min(1.1, pop(a, 9))})`, flex: "none" }}>
      <Ic k="check" c="#0b1620" s={size * 0.58} />
    </div>
  );
  const Chip: React.FC<{ children: React.ReactNode; col?: string; dark?: boolean; a?: number }> = ({ children, col = GREEN, dark = true, a = 0 }) => (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 15px", borderRadius: 20, background: col, color: dark ? "#0E1A12" : "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 18, transform: `scale(${Math.min(1, pop(a, 10))})`, transformOrigin: "left center" }}>{children}</div>
  );
  const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 3, color: SUBT }}>{children}</div>;
  const Paper: React.FC<{ x: number; y: number; w: number; h: number; scale?: number; children: React.ReactNode; a: number }> = ({ x, y, w, h, scale = 1, children, a }) => (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 18, background: "linear-gradient(180deg,#F8FAF8,#E9EDE9)", color: "#17201a", boxShadow: "0 30px 70px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.4)", transform: `scale(${scale * (0.94 + 0.06 * Math.min(1, pop(a)))})`, opacity: fi(a, 0.3), padding: 34, boxSizing: "border-box", transformOrigin: "center" }}>{children}</div>
  );
  const Btn: React.FC<{ label: string; a: number; w?: number; icon?: string }> = ({ label, a, w = 220, icon }) => {
    const press = interpolate(t, [a, a + 0.1, a + 0.3], [1, 0.93, 1], clamp);
    const ring = interpolate(t, [a, a + 0.7], [0, 1], clamp);
    return (
      <div style={{ position: "relative", width: w }}>
        {ring > 0 && ring < 1 && <div style={{ position: "absolute", inset: 0, borderRadius: 40, border: `3px solid ${BLUE}`, transform: `scale(${1 + ring * 0.5})`, opacity: 1 - ring }} />}
        <div style={{ height: 62, borderRadius: 31, background: `linear-gradient(90deg,${BLUE},${BLUE2})`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontFamily: BODY, fontWeight: 800, fontSize: 22, transform: `scale(${press})`, boxShadow: "0 12px 30px rgba(59,155,255,.4)" }}>
          {icon && <Ic k={icon} c="#fff" s={22} />}{label}
        </div>
      </div>
    );
  };
  const Card: React.FC<{ x: number; y: number; w: number; h: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, children, style }) => (
    <div style={{ ...glassBase, position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 28, padding: 26, boxSizing: "border-box", ...style }}>{children}</div>
  );

  // ---------- progress strip ----------
  const stripIdx = t < S[1] ? -1 : t < S[2] ? 0 : t < S[3] ? 1 : t < S[4] ? 2 : t < S[5] ? 3 : t < S[7] ? 4 : t < S[8] ? 5 : t < S[9] ? 6 : t < 56.0 ? 7 : t < S[10] ? 8 : 9;
  const stripMove = interpolate(t, [6.8, 7.7], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const stripY = interpolate(stripMove, [0, 1], [640, 62]);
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

  // =====================================================================
  // SCENES
  // =====================================================================
  const T1 = S[1], T2 = S[2], T3 = S[3], T4 = S[4], T5 = S[5], T6 = S[6], T7 = S[7], T8 = S[8], T9 = S[9], TD = 56.0, T10 = S[10];

  // --- Scene 1: quotation
  const q1prompt = "Quotation for 12 HSE Officers, Doha, 6 months. Use our rate card and terms.";
  const sc1 = (
    <Scene a={T1} b={T2}>
      <Card x={90} y={170} w={780} h={500}>
        <Label>PROMPT</Label>
        <div style={{ marginTop: 14, padding: "18px 20px", borderRadius: 18, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.14)", fontFamily: BODY, fontWeight: 600, fontSize: 28, lineHeight: 1.35, minHeight: 130, color: MINT }}>
          {typed(q1prompt, T1 + 0.4, 42)}<span style={{ opacity: Math.sin(frame * 0.4) > 0 ? 1 : 0, color: BLUE }}>|</span>
        </div>
        <div style={{ marginTop: 22 }}><Label>DOCUMENTS</Label></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
          {["Rate card.pdf", "Terms and conditions.pdf", "Past quotation.pdf"].map((d, i) => {
            const a = fi(T1 + 0.2 + i * 0.3, 0.4);
            return (
              <div key={d} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderRadius: 14, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.12)", opacity: a, transform: `translateX(${(1 - a) * -40}px)`, fontFamily: BODY, fontWeight: 600, fontSize: 21 }}>
                <Ic k="pdf" c={LBLUE} s={22} /> {d}
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 26, bottom: 26 }}><Btn label="Generate" a={T1 + 2.2} icon="bolt" w={210} /></div>
      </Card>
      <Paper x={980} y={150} w={780} h={700} a={T1 + 2.3}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 44 }}>Quotation</div>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 18, color: BLUE2 }}>Q-2041</div>
        </div>
        <div style={{ height: 4, background: BLUE, borderRadius: 2, marginTop: 14, width: `${interpolate(t, [T1 + 2.5, T1 + 3.1], [0, 100], clamp)}%` }} />
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 22, marginTop: 20, color: "#44524a", opacity: fi(T1 + 2.7) }}>Prepared for: Al Noor Construction (demo)</div>
        <div style={{ marginTop: 26 }}>
          {[["Role", "Qty", "Duration"], ["HSE Officer", "12", "6 months"], ["HSE Supervisor", "2", "6 months"], ["HSE Trainer", "1", "3 months"]].map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2.4fr 0.8fr 1.4fr", padding: "13px 0", borderBottom: "1.5px solid #cfd6d1", fontFamily: BODY, fontWeight: i === 0 ? 800 : 600, fontSize: i === 0 ? 17 : 24, letterSpacing: i === 0 ? 2 : 0, color: i === 0 ? "#6a786f" : "#17201a", opacity: fi(T1 + 2.9 + i * 0.28), transform: `translateY(${(1 - fi(T1 + 2.9 + i * 0.28)) * 10}px)` }}>
              {r.map((c, j) => <div key={j}>{c}</div>)}
            </div>
          ))}
        </div>
        {["Accommodation and transport included", "Valid for 30 days"].map((n, i) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: "#33423a", opacity: fi(T1 + 4.0 + i * 0.25) }}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k="check" c="#0b1620" s={13} /></div>{n}
          </div>
        ))}
        <div style={{ position: "absolute", right: 34, bottom: 30, opacity: fi(T1 + 4.8) }}><Chip a={T1 + 4.8}><Ic k="send" c="#0E1A12" s={18} /> Sent to client</Chip></div>
      </Paper>
    </Scene>
  );

  // --- Scene 2: requirement
  const reqRows = [["Role", "HSE Officer"], ["Openings", "12"], ["Location", "Doha"], ["Experience", "5+ years"], ["Certificates", "NEBOSH, IOSH"]];
  const sc2 = (
    <Scene a={T2} b={T3}>
      <Paper x={170} y={220} w={500} h={520} a={T2 - 0.2} scale={0.82}>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 40 }}>Quotation</div>
        <div style={{ height: 4, background: BLUE, borderRadius: 2, marginTop: 12 }} />
        {[1, 2, 3].map((i) => <div key={i} style={{ height: 16, borderRadius: 8, background: "#d5dbd7", marginTop: 20, width: `${100 - i * 14}%` }} />)}
        <div style={{ position: "absolute", left: 60, top: 300, transform: `rotate(-12deg) scale(${interpolate(pop(T2 + 0.2, 8), [0, 1], [2.2, 1])})`, opacity: fi(T2 + 0.2, 0.15), padding: "8px 26px", border: `5px solid ${GREEN}`, borderRadius: 12, fontFamily: BODY, fontWeight: 800, fontSize: 48, letterSpacing: 4, color: "#3f8f55", background: "rgba(255,255,255,.7)" }}>ACCEPTED</div>
      </Paper>
      <svg style={{ position: "absolute", left: 690, top: 440 }} width={200} height={60}>
        <path d="M10,30 L160,30" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeDasharray="1" pathLength={1} strokeDashoffset={1 - interpolate(t, [T2 + 0.7, T2 + 1.2], [0, 1], clamp)} fill="none" />
        <path d="M148,16 L172,30 L148,44" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={fi(T2 + 1.1, 0.2)} />
      </svg>
      <Card x={920} y={190} w={820} h={600} style={{ opacity: fi(T2 + 0.9), transform: `scale(${0.95 + 0.05 * Math.min(1, pop(T2 + 0.9))})` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>NEW REQUIREMENT</Label><div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 20, color: BLUE }}>REQ-118</div>
        </div>
        <div style={{ height: 1.5, background: "rgba(255,255,255,.12)", margin: "18px 0 8px" }} />
        {reqRows.map((r, i) => (
          <div key={r[0]} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 4px", borderBottom: "1.5px solid rgba(255,255,255,.07)", opacity: fi(T2 + 1.2 + i * 0.28), transform: `translateX(${(1 - fi(T2 + 1.2 + i * 0.28)) * 30}px)` }}>
            <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 24, color: SUBT }}>{r[0]}</div>
            <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 34, color: MINT }}>{r[1]}</div>
          </div>
        ))}
        <div style={{ position: "absolute", right: 26, bottom: 24 }}><Chip a={T2 + 2.8}><span style={{ width: 10, height: 10, borderRadius: 5, background: "#0E1A12" }} /> Open</Chip></div>
      </Card>
    </Scene>
  );

  // --- Scene 3: posters
  const POST = [{ n: "LinkedIn", x: 120 }, { n: "Instagram", x: 690 }, { n: "Facebook", x: 1260 }];
  const qr = Array.from({ length: 49 }).map((_, i) => ((i * 7 + (i >> 2) * 3) % 5 < 2 ? 1 : 0));
  const sc3 = (
    <Scene a={T3} b={T4}>
      {POST.map((p, i) => {
        const a = T3 + 0.3 + i * 0.4;
        const pst = T3 + 3.6 + i * 0.35;
        return (
          <div key={p.n} style={{ position: "absolute", left: p.x, top: 160, width: 540, opacity: fi(a, 0.3), transform: `translateY(${(1 - fi(a, 0.5)) * 50}px) scale(${0.92 + 0.08 * Math.min(1, pop(a))})` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ padding: "7px 18px", borderRadius: 24, background: "rgba(255,255,255,.1)", border: "1.5px solid rgba(255,255,255,.18)", fontFamily: BODY, fontWeight: 800, fontSize: 19 }}>{p.n}</div>
              {t >= pst && <Chip a={pst}><Ic k="check" c="#0E1A12" s={16} /> Posted</Chip>}
            </div>
            <div style={{ height: 600, borderRadius: 26, background: "linear-gradient(160deg,#27402f 0%,#16211a 60%,#101612 100%)", border: "1.5px solid rgba(255,255,255,.18)", boxShadow: "0 24px 60px rgba(0,0,0,.5)", padding: 36, boxSizing: "border-box", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", right: -80, top: -80, width: 300, height: 300, borderRadius: 150, background: "rgba(59,155,255,.30)", filter: "blur(70px)" }} />
              <div style={{ position: "relative", display: "inline-block", padding: "6px 18px", borderRadius: 20, background: BLUE, color: "#0b1620", fontFamily: BODY, fontWeight: 800, fontSize: 18, letterSpacing: 3 }}>WE ARE HIRING</div>
              <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 900, fontSize: 84, lineHeight: 1, marginTop: 28 }}>HSE<br />Officer</div>
              <div style={{ position: "relative", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: "#c8d4cc", marginTop: 20 }}>Doha · 12 openings<br />5+ years · NEBOSH</div>
              <div style={{ position: "absolute", left: 36, bottom: 34, right: 36, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
                <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 22, color: BLUE }}>Scan or click<br />to apply</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,16px)", gap: 3, padding: 10, background: "#F5F7F5", borderRadius: 10 }}>{qr.map((v, k) => <div key={k} style={{ width: 16, height: 16, background: v ? "#121612" : "transparent" }} />)}</div>
              </div>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, right: 0, top: 850, display: "flex", justifyContent: "center", alignItems: "center", gap: 36 }}>
        {t < T3 + 3.5 ? <Btn label="Post to all" a={T3 + 3.2} w={260} icon="send" /> : <Chip col="rgba(255,255,255,.1)" dark={false} a={T3 + 4.9}><Ic k="link" c={LBLUE} s={20} /> <span style={{ color: MINT }}>Form link attached to every post</span></Chip>}
      </div>
    </Scene>
  );

  // --- Scene 4: CVs arrive
  const names = ["Ahmed R.", "Priya N.", "Omar K.", "Daniel S.", "Fatima A.", "Yusuf M.", "Sana I.", "Ravi P.", "John M.", "Hassan B."];
  const count = Math.floor(interpolate(t, [T4 + 1.3, T4 + 5.1], [0, 48], { ...clamp, easing: Easing.out(Easing.quad) }));
  const sc4 = (
    <Scene a={T4} b={T5}>
      <Card x={90} y={170} w={540} h={600}>
        <Label>APPLICATION FORM</Label>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 34, margin: "10px 0 20px" }}>Apply: HSE Officer</div>
        {[["Full name", typed("Ahmed R.", T4 + 0.2, 14)], ["Email", typed("ahmed@mail.com", T4 + 0.5, 22)]].map((f) => (
          <div key={f[0]} style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 16, color: SUBT, marginBottom: 6 }}>{f[0]}</div>
            <div style={{ height: 50, borderRadius: 12, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.14)", padding: "0 16px", display: "flex", alignItems: "center", fontFamily: BODY, fontWeight: 600, fontSize: 22 }}>{f[1]}</div>
          </div>
        ))}
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 16, color: SUBT, marginBottom: 6 }}>CV</div>
        <div style={{ height: 56, borderRadius: 12, border: "2px dashed rgba(143,196,255,.5)", display: "flex", alignItems: "center", gap: 12, padding: "0 16px", fontFamily: BODY, fontWeight: 600, fontSize: 21, opacity: fi(T4 + 0.8) }}><Ic k="pdf" c={LBLUE} s={22} /> CV_Ahmed.pdf</div>
        <div style={{ position: "absolute", left: 26, bottom: 26 }}><Btn label="Submit" a={T4 + 1.2} w={200} /></div>
      </Card>
      <Card x={700} y={170} w={1130} h={680}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>CANDIDATE DATABASE</Label>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}><span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 20, color: SUBT }}>CVs received</span><span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 64, color: BLUE, minWidth: 90, textAlign: "right" }}>{count}</span></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1.4fr 1.2fr", padding: "12px 6px", borderBottom: "1.5px solid rgba(255,255,255,.14)", fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 2, color: SUBT, marginTop: 8 }}>
          <div>NAME</div><div>ROLE APPLIED</div><div>SOURCE</div><div>RECEIVED</div>
        </div>
        {names.map((n, i) => {
          const a = T4 + 1.4 + i * 0.36;
          const fl = interpolate(t, [a, a + 0.5], [1, 0], clamp);
          return (
            <div key={n} style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1.4fr 1.2fr", alignItems: "center", padding: "11px 6px", borderBottom: "1.5px solid rgba(255,255,255,.06)", fontFamily: BODY, fontWeight: 600, fontSize: 22, opacity: fi(a, 0.25), transform: `translateX(${(1 - fi(a, 0.35)) * -80}px)`, background: `rgba(59,155,255,${0.22 * fl})` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 30, height: 30, borderRadius: 15, background: "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k="user" c={MIST} s={17} /></div>{n}</div>
              <div style={{ color: "#c8d4cc" }}>HSE Officer</div><div style={{ color: SUBT }}>{["LinkedIn", "Instagram", "Facebook"][i % 3]}</div><div style={{ color: SUBT }}>just now</div>
            </div>
          );
        })}
      </Card>
    </Scene>
  );

  // --- Scene 5: checks
  const rows5 = [
    { n: "Ahmed R.", neb: "ok", ios: "ok", dup: false },
    { n: "Ahmed R.", neb: "ok", ios: "ok", dup: true },
    { n: "Priya N.", neb: "ok", ios: "soon", dup: false },
    { n: "Omar K.", neb: "ok", ios: "ok", dup: false },
    { n: "Omar K.", neb: "ok", ios: "ok", dup: true },
    { n: "Daniel S.", neb: "soon", ios: "ok", dup: false },
    { n: "Fatima A.", neb: "ok", ios: "miss", dup: false },
  ];
  const scan = interpolate(t, [T5 + 0.5, T5 + 2.2], [0, 1], clamp);
  const cert = (v: string, a: number) => t < a ? <span style={{ color: SUBT }}>…</span> : v === "ok" ? <Chip a={a}><Ic k="check" c="#0E1A12" s={15} /> Valid</Chip> : v === "soon" ? <Chip col={GOLD} a={a}>Expires in 18 days</Chip> : <Chip col="rgba(230,182,92,.25)" dark={false} a={a}><span style={{ color: GOLD }}>Missing</span></Chip>;
  const sc5 = (
    <Scene a={T5} b={T6}>
      <Card x={160} y={170} w={1600} h={640} style={{ overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>AUTOMATIC CHECKS</Label>
          <div style={{ display: "flex", gap: 14 }}>
            <div style={{ padding: "7px 16px", borderRadius: 20, background: "rgba(59,155,255,.18)", border: `1.5px solid ${BLUE}`, fontFamily: BODY, fontWeight: 700, fontSize: 18 }}>Duplicate check</div>
            <div style={{ padding: "7px 16px", borderRadius: 20, background: "rgba(59,155,255,.18)", border: `1.5px solid ${BLUE}`, fontFamily: BODY, fontWeight: 700, fontSize: 18 }}>Certificate expiry</div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1.8fr 1.6fr 1.6fr 1.4fr", padding: "14px 8px", borderBottom: "1.5px solid rgba(255,255,255,.14)", fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 2, color: SUBT, marginTop: 14 }}>
          <div>NAME</div><div>NEBOSH</div><div>IOSH</div><div>STATUS</div>
        </div>
        <div style={{ position: "relative" }}>
          {rows5.map((r, i) => {
            const gone = r.dup ? interpolate(t, [T5 + 2.3, T5 + 2.9], [0, 1], clamp) : 0;
            const flagged = r.dup && t >= T5 + 1.5;
            const ca = T5 + 0.9 + i * 0.28;
            return (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1.8fr 1.6fr 1.6fr 1.4fr", alignItems: "center", padding: `${12 * (1 - gone)}px 8px`, height: 64 * (1 - gone), overflow: "hidden", opacity: 1 - gone, borderBottom: "1.5px solid rgba(255,255,255,.06)", fontFamily: BODY, fontWeight: 600, fontSize: 22, background: flagged ? "rgba(230,182,92,.12)" : "transparent" }}>
                <div style={{ textDecoration: flagged ? "line-through" : "none", color: flagged ? SUBT : MINT }}>{r.n}</div>
                <div>{cert(r.neb, ca)}</div><div>{cert(r.ios, ca + 0.1)}</div>
                <div>{flagged ? <Chip col={GOLD} a={T5 + 1.5}>Duplicate</Chip> : t > T5 + 2.9 ? <span style={{ color: GREEN, fontWeight: 700 }}>Kept</span> : null}</div>
              </div>
            );
          })}
          {scan > 0 && scan < 1 && <div style={{ position: "absolute", left: -10, right: -10, top: scan * 440, height: 4, background: BLUE, boxShadow: `0 0 26px 8px ${BLUE}88`, borderRadius: 2 }} />}
        </div>
      </Card>
    </Scene>
  );

  // --- Scene 6: filter + rank
  const grid6 = Array.from({ length: 10 }).map((_, i) => ({ n: names[i], keep: [0, 1, 3, 4, 7, 8].includes(i) }));
  const ranked = [{ n: "Ahmed R.", s: 92 }, { n: "Fatima A.", s: 88 }, { n: "Daniel S.", s: 81 }, { n: "Priya N.", s: 76 }];
  const stages = ["Screening", "Skills match", "Ranking"];
  const sc6 = (
    <Scene a={T6} b={T7}>
      <Card x={90} y={170} w={780} h={700}>
        <Label>QUICK PROMPT</Label>
        <div style={{ marginTop: 12, padding: "14px 18px", borderRadius: 16, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.14)", fontFamily: BODY, fontWeight: 600, fontSize: 24 }}>{typed("5+ years, NEBOSH, Gulf experience", T6 + 0.2, 30)}<span style={{ color: BLUE, opacity: Math.sin(frame * 0.4) > 0 ? 1 : 0 }}>|</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 24 }}>
          {grid6.map((g, i) => {
            const out = !g.keep ? interpolate(t, [T6 + 1.4 + i * 0.07, T6 + 2.0 + i * 0.07], [0, 1], clamp) : 0;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", borderRadius: 14, background: g.keep && t > T6 + 2.2 ? "rgba(127,191,142,.16)" : "rgba(255,255,255,.07)", border: g.keep && t > T6 + 2.2 ? `1.5px solid ${GREEN}` : "1.5px solid rgba(255,255,255,.12)", fontFamily: BODY, fontWeight: 600, fontSize: 21, opacity: (1 - out * 0.85) * fi(T6 + i * 0.05, 0.3), transform: `translateY(${out * 24}px) scale(${1 - out * 0.1})`, filter: `grayscale(${out})` }}>
                <Ic k="pdf" c={g.keep && t > T6 + 2.2 ? GREEN : LBLUE} s={20} />{g.n}
              </div>
            );
          })}
        </div>
      </Card>
      <Card x={930} y={170} w={900} h={700}>
        <Label>AI ANALYSIS</Label>
        <div style={{ display: "flex", alignItems: "center", marginTop: 16 }}>
          {stages.map((s, i) => {
            const on = t >= T6 + 2.2 + i * 0.6;
            return (
              <React.Fragment key={s}>
                <div style={{ padding: "10px 20px", borderRadius: 18, background: on ? "rgba(59,155,255,.2)" : "rgba(255,255,255,.07)", border: on ? `1.5px solid ${BLUE}` : "1.5px solid rgba(255,255,255,.12)", fontFamily: BODY, fontWeight: 700, fontSize: 20, boxShadow: on ? "0 0 20px rgba(59,155,255,.25)" : "none" }}>{s}</div>
                {i < 2 && <div style={{ flex: 1, height: 3, background: t >= T6 + 2.5 + i * 0.6 ? BLUE : "rgba(255,255,255,.14)" }} />}
              </React.Fragment>
            );
          })}
        </div>
        <div style={{ marginTop: 34 }}><Label>BEST MATCHES</Label></div>
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
          {ranked.map((r, i) => {
            const a = T6 + 3.6 + i * 0.3;
            return (
              <div key={r.n} style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 18px", borderRadius: 18, background: i === 0 ? "rgba(59,155,255,.16)" : "rgba(255,255,255,.06)", border: i === 0 ? `1.5px solid ${BLUE}` : "1.5px solid rgba(255,255,255,.1)", opacity: fi(a, 0.3), transform: `translateX(${(1 - fi(a, 0.4)) * 40}px)` }}>
                <div style={{ width: 40, height: 40, borderRadius: 20, background: i === 0 ? BLUE : "rgba(255,255,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: BODY, fontWeight: 800, fontSize: 20, color: i === 0 ? "#0b1620" : MINT }}>{i + 1}</div>
                <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 26, width: 190 }}>{r.n}</div>
                <div style={{ flex: 1, height: 14, borderRadius: 7, background: "rgba(255,255,255,.1)", overflow: "hidden" }}><div style={{ height: "100%", width: `${r.s * interpolate(t, [a, a + 0.7], [0, 1], clamp)}%`, background: `linear-gradient(90deg,${BLUE},${LBLUE})`, borderRadius: 7 }} /></div>
                <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 32, width: 70, textAlign: "right" }}>{Math.round(r.s * interpolate(t, [a, a + 0.7], [0, 1], clamp))}</div>
              </div>
            );
          })}
        </div>
      </Card>
    </Scene>
  );

  // --- Scene 7: campaign + interviewer
  const iq = "How do you handle an unsafe condition on site?";
  const sc7 = (
    <Scene a={T7} b={T8}>
      <Card x={90} y={170} w={800} h={700}>
        <Label>PERSONAL MESSAGE</Label>
        <div style={{ marginTop: 16, alignSelf: "flex-start", maxWidth: 600, padding: "16px 20px", borderRadius: 20, background: "rgba(127,191,142,.18)", border: `1.5px solid ${GREEN}`, fontFamily: BODY, fontWeight: 600, fontSize: 24, lineHeight: 1.35, opacity: fi(T7 + 0.3), transform: `translateY(${(1 - fi(T7 + 0.3)) * 20}px)` }}>
          <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: 2, color: GREEN, marginBottom: 6 }}>WHATSAPP</div>
          Hi Ahmed, we have an HSE Officer role in Doha. Are you ready for a short interview?
        </div>
        <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 16, padding: "14px 20px", borderRadius: 18, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.14)", fontFamily: BODY, fontWeight: 600, fontSize: 22, opacity: fi(T7 + 1.2), transform: `translateY(${(1 - fi(T7 + 1.2)) * 20}px)` }}>
          <Ic k="mail" c={LBLUE} s={26} />
          <div><div style={{ fontWeight: 800, fontSize: 14, letterSpacing: 2, color: LBLUE }}>EMAIL</div>Subject: HSE Officer interview, Doha</div>
        </div>
        <div style={{ marginTop: 24, marginLeft: "auto", maxWidth: 360, padding: "14px 20px", borderRadius: 20, background: "rgba(255,255,255,.12)", border: "1.5px solid rgba(255,255,255,.2)", fontFamily: BODY, fontWeight: 600, fontSize: 24, display: "flex", alignItems: "center", gap: 14, opacity: fi(T7 + 2.3), transform: `translateY(${(1 - fi(T7 + 2.3)) * 20}px)` }}>
          Yes, I'm ready. <Tick a={T7 + 2.6} size={30} />
        </div>
      </Card>
      <Card x={960} y={170} w={870} h={700} style={{ padding: 22 }}>
        <div style={{ position: "relative", height: 420, borderRadius: 22, background: "linear-gradient(160deg,#1f3226,#0f1511)", border: "1.5px solid rgba(255,255,255,.14)", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: "50%", top: 150, width: 150, height: 150, marginLeft: -75, borderRadius: 75, background: "rgba(255,255,255,.14)" }} />
          <div style={{ position: "absolute", left: "50%", top: 290, width: 300, height: 260, marginLeft: -150, borderRadius: 150, background: "rgba(255,255,255,.1)" }} />
          <div style={{ position: "absolute", left: 20, top: 18, display: "flex", alignItems: "center", gap: 10, padding: "6px 14px", borderRadius: 20, background: "rgba(0,0,0,.45)", fontFamily: BODY, fontWeight: 800, fontSize: 16, letterSpacing: 2 }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: "#FF5A5F", opacity: Math.sin(frame * 0.25) > -0.2 ? 1 : 0.3 }} /> REC
          </div>
          <div style={{ position: "absolute", right: 20, top: 18, padding: "6px 14px", borderRadius: 20, background: "rgba(59,155,255,.25)", border: `1.5px solid ${BLUE}`, fontFamily: BODY, fontWeight: 800, fontSize: 16, letterSpacing: 2, color: LBLUE }}>AI INTERVIEWER</div>
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 20, padding: "14px 18px", borderRadius: 16, background: "rgba(0,0,0,.55)", fontFamily: BODY, fontWeight: 600, fontSize: 26, lineHeight: 1.3 }}>{typed(iq, T7 + 3.2, 32)}</div>
          <div style={{ position: "absolute", left: 24, top: 60, display: "flex", alignItems: "center", gap: 4, height: 40 }}>
            {Array.from({ length: 22 }).map((_, i) => <div key={i} style={{ width: 5, borderRadius: 3, background: BLUE, height: 6 + (t > T7 + 3.0 && t < T7 + 5.0 ? 26 * Math.abs(Math.sin(i * 1.3 + frame * 0.5)) : 0), opacity: 0.9 }} />)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 30, marginTop: 24 }}>
          {[["Knowledge", 82, T7 + 5.0], ["Confidence", 74, T7 + 5.4]].map((m) => (
            <div key={m[0] as string} style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 700, fontSize: 20, marginBottom: 8 }}><span>{m[0]}</span><span style={{ color: BLUE }}>{Math.round((m[1] as number) * interpolate(t, [m[2] as number, (m[2] as number) + 1.2], [0, 1], clamp))}%</span></div>
              <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,.1)", overflow: "hidden" }}><div style={{ height: "100%", width: `${(m[1] as number) * interpolate(t, [m[2] as number, (m[2] as number) + 1.2], [0, 1], clamp)}%`, background: `linear-gradient(90deg,${BLUE},${LBLUE})`, borderRadius: 7 }} /></div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 22, opacity: fi(T7 + 6.9) }}><Chip a={T7 + 6.9}><Ic k="check" c="#0E1A12" s={16} /> Video saved for team review</Chip></div>
      </Card>
    </Scene>
  );

  // --- Scene 8: client + status
  const cols8 = ["Sent to client", "Interview", "Selected", "Rejected"];
  const cardCol = (i: number) => (i === 0 ? (t < T8 + 2.3 ? 0 : t < T8 + 3.4 ? 1 : 2) : i === 1 ? (t < T8 + 2.6 ? 0 : t < T8 + 3.6 ? 1 : 3) : (t < T8 + 2.9 ? 0 : 1));
  const cands8 = [{ n: "Ahmed R.", s: 92 }, { n: "Fatima A.", s: 88 }, { n: "Daniel S.", s: 81 }];
  const sc8 = (
    <Scene a={T8} b={T9}>
      <Card x={90} y={170} w={540} h={330}>
        <Label>SHORTLIST</Label>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
          {cands8.map((c, i) => (
            <div key={c.n} style={{ display: "flex", justifyContent: "space-between", padding: "10px 16px", borderRadius: 14, background: "rgba(255,255,255,.07)", border: "1.5px solid rgba(255,255,255,.12)", fontFamily: BODY, fontWeight: 700, fontSize: 22, opacity: fi(T8 + 0.2 + i * 0.2) }}><span>{c.n}</span><span style={{ color: BLUE }}>{c.s}</span></div>
          ))}
        </div>
      </Card>
      <svg style={{ position: "absolute", left: 630, top: 300 }} width={200} height={80}>
        <path d="M10,40 L170,40" stroke={BLUE} strokeWidth={5} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - interpolate(t, [T8 + 0.9, T8 + 1.5], [0, 1], clamp)} />
        <path d="M158,26 L182,40 L158,54" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={fi(T8 + 1.4, 0.2)} />
      </svg>
      <Card x={840} y={170} w={990} h={330} style={{ opacity: fi(T8 + 0.8) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "rgba(255,255,255,.1)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k="send" c={LBLUE} s={30} /></div>
          <div><Label>CLIENT</Label><div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 36, marginTop: 4 }}>Al Noor Construction (demo)</div></div>
          <div style={{ marginLeft: "auto" }}>{t > T8 + 1.7 && <Chip a={T8 + 1.7}><Ic k="check" c="#0E1A12" s={16} /> Profiles sent</Chip>}</div>
        </div>
      </Card>
      <div style={{ position: "absolute", left: 90, top: 540, right: 90, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, opacity: fi(T8 + 1.6) }}>
        {cols8.map((c, ci) => (
          <div key={c} style={{ ...glassBase, borderRadius: 24, height: 340, padding: 18, boxSizing: "border-box" }}>
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 2.5, color: ci === 2 ? GREEN : ci === 3 ? GOLD : SUBT, marginBottom: 14 }}>{c.toUpperCase()}</div>
          </div>
        ))}
        {cands8.map((c, i) => {
          const col = cardCol(i);
          const rowIdx = cands8.slice(0, i).filter((_, k) => cardCol(k) === col).length;
          return (
            <div key={c.n} style={{ position: "absolute", left: `calc(${col} * (25% + 5px) + 18px)`, top: 56 + rowIdx * 78, width: "calc(25% - 36px)", padding: "12px 16px", borderRadius: 14, background: col === 2 ? "rgba(127,191,142,.22)" : col === 3 ? "rgba(230,182,92,.18)" : "rgba(59,155,255,.18)", border: `1.5px solid ${col === 2 ? GREEN : col === 3 ? GOLD : BLUE}`, fontFamily: BODY, fontWeight: 700, fontSize: 21, transition: "none" }}>{c.n}</div>
          );
        })}
      </div>
    </Scene>
  );

  // --- Scene 9: offer + deployment
  const checklist = ["Visa approved", "Medical completed", "Flight ticket booked", "Joining date confirmed"];
  const offerX = interpolate(t, [TD - 0.2, TD + 0.6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const sc9 = (
    <Scene a={T9} b={T10}>
      <Paper x={interpolate(offerX, [0, 1], [560, 150])} y={interpolate(offerX, [0, 1], [170, 220])} w={700} h={640} a={T9 + 0.1} scale={interpolate(offerX, [0, 1], [1, 0.86])}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 42 }}>Offer Letter</div>
          <div style={{ padding: "5px 14px", borderRadius: 10, background: BLUE2, color: "#fff", fontFamily: BODY, fontWeight: 800, fontSize: 16, letterSpacing: 2, opacity: fi(T9 + 2.2) }}>PDF</div>
        </div>
        <div style={{ height: 4, background: BLUE, borderRadius: 2, marginTop: 12 }} />
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 22, marginTop: 22, lineHeight: 1.5, color: "#33423a" }}>
          {["Dear Ahmed R.,", "We are pleased to offer you the position of HSE Officer, Doha.", "Start date: to be confirmed", "Contract: 6 months"].map((l, i) => <div key={l} style={{ opacity: fi(T9 + 0.4 + i * 0.35), transform: `translateY(${(1 - fi(T9 + 0.4 + i * 0.35)) * 8}px)`, marginBottom: 8 }}>{l}</div>)}
        </div>
        <svg style={{ position: "absolute", left: 34, bottom: 40 }} width={260} height={90}>
          <path d="M10,60 C30,10 50,10 60,50 C70,80 90,20 110,40 C130,60 150,30 190,44" stroke="#2F7FE8" strokeWidth={4} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - interpolate(t, [T9 + 1.6, T9 + 2.4], [0, 1], clamp)} />
        </svg>
      </Paper>
      <Card x={920} y={200} w={820} h={620} style={{ opacity: offerX, transform: `translateX(${(1 - offerX) * 60}px)` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>DEPLOYMENT CHECKLIST</Label><div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 20, color: SUBT }}>Ahmed R.</div>
        </div>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 16 }}>
          {checklist.map((c, i) => {
            const a = TD + 0.6 + i * 0.6;
            return (
              <div key={c} style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 20px", borderRadius: 18, background: t >= a ? "rgba(127,191,142,.14)" : "rgba(255,255,255,.06)", border: t >= a ? `1.5px solid ${GREEN}` : "1.5px solid rgba(255,255,255,.1)", fontFamily: BODY, fontWeight: 700, fontSize: 27 }}>
                {t >= a ? <Tick a={a} size={38} /> : <div style={{ width: 38, height: 38, borderRadius: 19, border: "2.5px solid rgba(255,255,255,.3)", flex: "none" }} />}
                {c}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 26, height: 14, borderRadius: 7, background: "rgba(255,255,255,.1)", overflow: "hidden" }}><div style={{ height: "100%", width: `${interpolate(t, [TD + 0.6, TD + 3.0], [0, 100], clamp)}%`, background: `linear-gradient(90deg,${GREEN},#b6e0be)` }} /></div>
      </Card>
    </Scene>
  );

  // --- Scene 10: WhatsApp finale (70 / 30)
  const nodes10 = [
    { n: "Find candidates", a: T10 + 1.4 }, { n: "Match to job", a: T10 + 1.9 }, { n: "Shortlist PDF", a: T10 + 2.4 },
    { n: "Quotation PDF", a: 0 }, { n: "Offer letter PDF", a: T10 + 4.6 }, { n: "Poster and post", a: 0 }, { n: "New requirement", a: 0 },
  ];
  const confirmOn = t >= T10 + 5.6, yesAt = T10 + 7.0;
  const msgs = [
    { me: true, a: T10 + 0.5, x: "Find 5 HSE officers for the Doha job" },
    { me: false, a: T10 + 2.8, x: "Found 5 matches. Shortlist PDF is ready." },
    { me: true, a: T10 + 4.0, x: "Make an offer letter for Ahmed" },
    { me: false, a: T10 + 5.6, x: "Offer letter drafted. Send to Ahmed? Reply YES to confirm." },
    { me: true, a: yesAt, x: "YES" },
    { me: false, a: yesAt + 0.8, x: "Done. Offer sent." },
  ];
  const sc10 = (
    <Scene a={T10} b={END + 1.2}>
      <div style={{ position: "absolute", left: 0, top: 130, width: 1344, height: 800 }}>
        <svg width={1344} height={800} style={{ position: "absolute", left: 0, top: 0 }}>
          {nodes10.map((n, i) => {
            const y = 70 + i * 90;
            const lit = n.a > 0 && t >= n.a;
            return <path key={n.n} d={`M330,380 C470,380 440,${y + 38} 560,${y + 38}`} stroke={lit ? BLUE : "rgba(255,255,255,.2)"} strokeWidth={lit ? 4.5 : 3} strokeDasharray={lit ? undefined : "8 8"} fill="none" strokeLinecap="round" />;
          })}
          <path d={`M900,${70 + 4 * 90 + 38} C990,${70 + 4 * 90 + 38} 980,380 1070,380`} stroke={confirmOn ? GOLD : "rgba(255,255,255,.2)"} strokeWidth={3.5} strokeDasharray="8 8" fill="none" />
        </svg>
        <div style={{ position: "absolute", left: 90, top: 300, width: 240, height: 160, ...glassBase, borderRadius: 30, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, border: `2px solid ${BLUE}`, boxShadow: "0 0 36px rgba(59,155,255,.25)" }}>
          <div style={{ width: 62, height: 62, borderRadius: 31, background: `linear-gradient(135deg,${BLUE},${BLUE2})`, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k="chat" c="#fff" s={32} /></div>
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 28 }}>Agent</div>
        </div>
        {nodes10.map((n, i) => {
          const lit = n.a > 0 && t >= n.a;
          return (
            <div key={n.n} style={{ position: "absolute", left: 560, top: 70 + i * 90, width: 340, height: 76, ...glassBase, borderRadius: 22, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", border: lit ? `1.5px solid ${BLUE}` : "1.5px solid rgba(255,255,255,.12)", opacity: lit ? 1 : 0.7, boxShadow: lit ? "0 0 24px rgba(59,155,255,.25)" : "none" }}>
              <div style={{ width: 40, height: 40, borderRadius: 20, background: lit ? BLUE : "rgba(255,255,255,.1)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k={n.n.includes("PDF") ? "pdf" : "bolt"} c={lit ? "#0b1620" : SUBT} s={22} /></div>
              <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 23, color: lit ? MINT : "#b4c2b9" }}>{n.n}</div>
              {lit && <div style={{ marginLeft: "auto" }}><Tick a={n.a + 0.4} size={28} /></div>}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 1070, top: 300, width: 230, height: 160, ...glassBase, borderRadius: 30, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, border: confirmOn ? `2px solid ${GOLD}` : "1.5px solid rgba(255,255,255,.14)", boxShadow: confirmOn && t < yesAt ? `0 0 ${20 + 14 * Math.sin(frame * 0.3)}px rgba(230,182,92,.45)` : "none", opacity: 0.55 + 0.45 * (confirmOn ? 1 : 0) }}>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 2.5, color: confirmOn ? GOLD : SUBT }}>{t >= yesAt + 0.3 ? "CONFIRMED" : "WAITING"}</div>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 40 }}>YES?</div>
          {t >= yesAt + 0.3 && <Tick a={yesAt + 0.3} size={30} />}
        </div>
      </div>
      <div style={{ position: "absolute", left: 1368, top: 130, width: 1920 - 1368 - 28, height: 800, ...glassBase, borderRadius: 34, padding: 22, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 12, borderBottom: "1.5px solid rgba(255,255,255,.1)" }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k="chat" c="#0E1A12" s={24} /></div>
          <div><div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 20 }}>Recruiter Assistant</div><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 14, color: GREEN }}>WhatsApp · online</div></div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 12, overflow: "hidden" }}>
          {msgs.filter((m) => t >= m.a).map((m) => {
            const al = fi(m.a, 0.3);
            return (
              <div key={m.a} style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: 400, padding: "11px 16px", borderRadius: 18, background: m.me ? "rgba(127,191,142,.28)" : "rgba(255,255,255,.1)", border: m.me ? `1.5px solid ${GREEN}` : "1.5px solid rgba(255,255,255,.16)", fontFamily: BODY, fontWeight: m.x === "YES" ? 800 : 600, fontSize: m.x === "YES" ? 30 : 21, lineHeight: 1.3, opacity: al, transform: `translateY(${(1 - al) * 14}px)` }}>{m.x}</div>
            );
          })}
        </div>
      </div>
    </Scene>
  );

  // ---------- intro ----------
  const introOp = interpolate(t, [0, 0.4, 6.9, 7.7], [0, 1, 1, 0], clamp);
  const introScreen = (
    <AbsoluteFill style={{ opacity: introOp, alignItems: "center", justifyContent: "flex-start", paddingTop: 230 }}>
      <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, opacity: fi(0.3), transform: `translateY(${(1 - fi(0.3)) * 20}px)` }}>PART 2 · RECRUITMENT AGENCY</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 150, letterSpacing: -4, marginTop: 20, opacity: fi(0.5), transform: `translateY(${(1 - fi(0.5, 0.6)) * 50}px)` }}>Workflow <span style={{ color: BLUE }}>Automation</span></div>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: "#c8d4cc", marginTop: 16, opacity: fi(1.3) }}>From first quotation to the offer letter</div>
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill style={{ background: "radial-gradient(1500px 900px at 35% 45%, #1A241C 0%, #121612 70%)", fontFamily: BODY, color: MINT, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Audio src={staticFile("upwork/p2_narr.mp3")} />
      <div style={{ position: "absolute", left: 160 + Math.sin(frame / 90) * 70, top: 120, width: 640, height: 520, borderRadius: 320, background: "rgba(59,155,255,.15)", filter: "blur(120px)" }} />
      <div style={{ position: "absolute", left: 1080 - Math.sin(frame / 110) * 90, top: 520, width: 700, height: 500, borderRadius: 350, background: "rgba(74,107,80,.40)", filter: "blur(130px)" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.10) 2px, transparent 2.5px)", backgroundSize: "56px 56px" }} />
      {introScreen}
      {strip}
      {sc1}{sc2}{sc3}{sc4}{sc5}{sc6}{sc7}{sc8}{sc9}{sc10}
      {showCap && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 38, display: "flex", justifyContent: "center", opacity: interpolate(t, [7.7, 8.2, END, END + 0.5], [0, 1, 1, 0], clamp) }}>
          <div style={{ ...glassBase, maxWidth: 1500, padding: "14px 34px", borderRadius: 40, fontFamily: BODY, fontWeight: 600, fontSize: 30, lineHeight: 1.3, textAlign: "center", minHeight: 40 }}>{capText}</div>
        </div>
      )}
      <div style={{ position: "absolute", right: 30, top: 24, fontFamily: BODY, fontWeight: 700, fontSize: 14, letterSpacing: 2, color: SUBT, opacity: t > 7.7 ? 0.8 : 0 }}>DEMO DATA</div>
    </AbsoluteFill>
  );
};
