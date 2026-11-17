import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring, Easing, OffthreadVideo, Sequence } from "remotion";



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

export const ST_TOTAL = Math.round(11.3 * 30);
export const MN_TOTAL = Math.round(5.1 * 30);
export const EN_TOTAL = Math.round(7.4 * 30);

const Bg: React.FC<{ children: React.ReactNode; t: number; tot: number }> = ({ children, t, tot }) => {
  const op = interpolate(t, [0, 0.35, tot - 0.35, tot], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #1c2a20 0%, #131814 70%)", color: MINT, fontFamily: BODY }}>
      <style>{fontCss}</style>
      <div style={{ position: "absolute", left: 560, top: 60, width: 800, height: 560, background: "radial-gradient(closest-side, rgba(59,155,255,.20), rgba(59,155,255,0))", filter: "blur(10px)" }} />
      <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
const useAnim = () => {
  const frame = useCurrentFrame(); const fps = 30; const t = frame / fps;
  const fi = (a: number, d = 0.45) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = (a: number, damp = 11) => Math.min(1.08, spring({ frame: frame - a * fps, fps, config: { damping: damp, stiffness: 150 } }));
  return { t, fi, pop };
};
const Chip: React.FC<{ icon: string; text: string; col: string; a: number; fi: (a: number, d?: number) => number; pop: (a: number) => number }> = ({ icon, text, col, a, fi, pop }) => (
  <div style={{ ...glassBase, borderRadius: 22, padding: "22px 34px", display: "flex", alignItems: "center", gap: 18, opacity: fi(a, 0.25), transform: `translateY(${(1 - fi(a, 0.4)) * 30}px) scale(${0.9 + 0.1 * pop(a)})` }}>
    <div style={{ width: 54, height: 54, borderRadius: 16, background: col + "26", border: `1.5px solid ${col}66`, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic k={icon} c={col} s={30} /></div>
    <div style={{ fontWeight: 700, fontSize: 36 }}>{text}</div>
  </div>
);

export const Start: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = ST_TOTAL / 30;
  return (
    <Bg t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 250 }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, opacity: fi(0.3), transform: `translateY(${(1 - fi(0.3)) * 18}px)` }}>AI ENGINEER</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 190, letterSpacing: -5, marginTop: 14, opacity: fi(0.35, 0.6), transform: `translateY(${(1 - fi(0.35, 0.7)) * 50}px) scale(${0.96 + 0.04 * Math.min(1, pop(0.35))})` }}>Saud <span style={{ color: BLUE }}>Ahmad</span></div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 34, color: "#c8d4cc", marginTop: 16, opacity: fi(2.0) * (1 - fi(9.4, 0.4) * 0.5) }}>I build AI systems that do real work for your business</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 190 }}>
        <div style={{ display: "flex", gap: 36 }}>
          <Chip icon="bolt" text="Voice Agents" col={BLUE} a={5.78} fi={fi} pop={pop as any} />
          <Chip icon="send" text="Workflow Automation" col={GREEN} a={6.95} fi={fi} pop={pop as any} />
          <Chip icon="chat" text="AI Chatbots" col={GOLD} a={8.25} fi={fi} pop={pop as any} />
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: SUBT, marginTop: 40, opacity: fi(9.6) , letterSpacing: 1 }}>Here is what that looks like</div>
      </AbsoluteFill>
    </Bg>
  );
};

export const Mention: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = MN_TOTAL / 30;
  const apps = [{ k: "mail", c: BLUE, x: -420, y: -110 }, { k: "chat", c: GREEN, x: -420, y: 110 }, { k: "pdf", c: GOLD, x: 420, y: -110 }, { k: "link", c: LBLUE, x: 420, y: 110 }];
  return (
    <Bg t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, opacity: fi(0.3), marginBottom: 18 }}>ALSO</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 104, letterSpacing: -3, textAlign: "center", lineHeight: 1.05, opacity: fi(0.4, 0.5), transform: `translateY(${(1 - fi(0.4, 0.6)) * 40}px)` }}>AI integration into<br /><span style={{ color: BLUE }}>your existing apps</span></div>
        <div style={{ position: "relative", width: 1100, height: 280, marginTop: 40 }}>
          {apps.map((a, i) => {
            const s = 1.2 + i * 0.25;
            return (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: 550 + (a.x > 0 ? 70 : -70 - (Math.abs(a.x) - 70)), top: 140 + a.y * 0.0, width: Math.abs(a.x) - 70, height: 0, borderTop: `2px dashed ${a.c}77`, transform: `translateY(${a.y * 0.55}px) rotate(${a.x > 0 ? (a.y > 0 ? 8 : -8) : (a.y > 0 ? -8 : 8)}deg)`, opacity: fi(s + 0.2) }} />
                <div style={{ ...glassBase, position: "absolute", left: 550 + a.x - 48, top: 140 + a.y - 48, width: 96, height: 96, borderRadius: 26, display: "flex", alignItems: "center", justifyContent: "center", opacity: fi(s, 0.25), transform: `scale(${0.8 + 0.2 * pop(s)})` }}><Ic k={a.k} c={a.c} s={44} /></div>
              </React.Fragment>
            );
          })}
          <div style={{ ...glassBase, position: "absolute", left: 550 - 70, top: 140 - 70, width: 140, height: 140, borderRadius: 38, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(150deg, rgba(59,155,255,.45), rgba(59,155,255,.15))", opacity: fi(1.0, 0.3), transform: `scale(${0.8 + 0.2 * pop(1.0)})` }}><Ic k="bolt" c={MINT} s={64} /></div>
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 24, color: SUBT, marginTop: 10, opacity: fi(2.4) }}>Illustration, not a demo</div>
      </AbsoluteFill>
    </Bg>
  );
};

export const End: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = EN_TOTAL / 30;
  const glow = 0.6 + 0.4 * Math.sin(t * 2.2);
  return (
    <Bg t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 40 }}>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 64, color: "#c8d4cc", textAlign: "center", lineHeight: 1.15, opacity: fi(0.5) * (1 - fi(2.55, 0.35)), position: "absolute", top: 330 }}>A process that<br />wastes your time?</div>
        <div style={{ opacity: fi(2.95, 0.6), display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 8, color: BLUE, marginBottom: 12 }}>AI ENGINEER</div>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 170, letterSpacing: -5, transform: `translateY(${(1 - fi(2.95, 0.7)) * 40}px)` }}>Saud <span style={{ color: BLUE }}>Ahmad</span></div>
          <div style={{ marginTop: 40, borderRadius: 60, padding: "24px 56px", fontWeight: 800, fontSize: 38, background: BLUE, color: "#07101c", boxShadow: `0 0 ${50 * glow}px rgba(59,155,255,${0.45 * glow})`, opacity: fi(3.3, 0.3), transform: `scale(${0.85 + 0.15 * pop(3.3)})` }}>Message me on Upwork</div>
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 40, color: MIST, marginTop: 34, opacity: fi(4.15) }}>Let's build it together.</div>
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

// ---------- LIGHT THEME (warm white, black, blue, lime; one-colour glass cards) ----------
const LBG = "#FAF7F0", LK = "#111111", LB = "#2F6BFF", LL = "#C6F432";
const glassC = (c: string, sh: string): React.CSSProperties => ({
  background: `linear-gradient(180deg, rgba(255,255,255,.28) 0%, rgba(255,255,255,0) 46%), ${c}`,
  border: "1.5px solid rgba(255,255,255,.55)",
  boxShadow: `0 16px 34px ${sh}, inset 0 2px 1px rgba(255,255,255,.65), inset 0 -3px 8px rgba(0,0,0,.14)`,
});
const GL = { black: glassC("#16171B", "rgba(0,0,0,.30)"), blue: glassC(LB, "rgba(47,107,255,.35)"), lime: glassC(LL, "rgba(140,170,0,.35)"), white: glassC("#FFFFFF", "rgba(30,40,80,.16)") };
const LBgC: React.FC<{ children: React.ReactNode; t: number; tot: number }> = ({ children, t, tot }) => (
  <AbsoluteFill style={{ background: LBG, color: LK, fontFamily: BODY }}>
    <style>{fontCss}</style>
    <AbsoluteFill style={{ opacity: interpolate(t, [0, 0.35, tot - 0.35, tot], [0, 1, 1, 0], clamp) }}>{children}</AbsoluteFill>
  </AbsoluteFill>
);
export const StartL: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = ST_TOTAL / 30;
  const chip = (txt: string, bg: string, border: string, col: string, a: number) => (
    <div style={{ background: bg, border: `3px solid ${border}`, color: col, borderRadius: 24, padding: "26px 42px", fontWeight: 700, fontSize: 38, opacity: fi(a, 0.25), transform: `translateY(${(1 - fi(a, 0.4)) * 30}px) scale(${0.92 + 0.08 * pop(a)})` }}>{txt}</div>
  );
  return (
    <LBgC t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 230 }}>
        <div style={{ fontWeight: 800, fontSize: 26, letterSpacing: 10, color: LB, opacity: fi(0.3), transform: `translateY(${(1 - fi(0.3)) * 18}px)` }}>AI ENGINEER</div>
        <div style={{ position: "relative", marginTop: 12, opacity: fi(0.35, 0.6), transform: `translateY(${(1 - fi(0.35, 0.7)) * 50}px)` }}>
          <div style={{ position: "absolute", left: 0, bottom: 14, height: 26, width: `${100 * fi(0.9, 0.7)}%`, background: LL, borderRadius: 6 }} />
          <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 900, fontSize: 200, letterSpacing: -5, lineHeight: 1.05 }}>Saud Ahmad</div>
        </div>
        <div style={{ fontWeight: 600, fontSize: 38, color: "#55524a", marginTop: 24, opacity: fi(2.0) * (1 - fi(9.4, 0.4) * 0.5) }}>I build AI systems that do real work for your business</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 170 }}>
        <div style={{ display: "flex", gap: 28 }}>
          {chip("Voice Agents", "#F1EDE3", LK, LK, 5.78)}
          {chip("Workflow Automation", "#F1EDE3", LB, LK, 6.95)}
          {chip("AI Chatbots", LL, LK, LK, 8.25)}
        </div>
        <div style={{ fontWeight: 600, fontSize: 32, color: "#6b675c", marginTop: 44, opacity: fi(9.6), letterSpacing: 1 }}>Here is what that looks like</div>
      </AbsoluteFill>
    </LBgC>
  );
};

export const MentionL: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = MN_TOTAL / 30;
  const apps = [{ k: "mail", bg: "#F1EDE3", bd: LK, x: -420, y: -110 }, { k: "chat", bg: "#F1EDE3", bd: LB, x: -420, y: 110 }, { k: "pdf", bg: LL, bd: LK, x: 420, y: -110 }, { k: "link", bg: "#F1EDE3", bd: LK, x: 420, y: 110 }];
  return (
    <LBgC t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontWeight: 800, fontSize: 24, letterSpacing: 8, color: LB, opacity: fi(0.3), marginBottom: 18 }}>ALSO</div>
        <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 104, letterSpacing: -3, textAlign: "center", lineHeight: 1.05, opacity: fi(0.4, 0.5), transform: `translateY(${(1 - fi(0.4, 0.6)) * 40}px)` }}>AI integration into<br /><span style={{ color: LB }}>your existing apps</span></div>
        <div style={{ position: "relative", width: 1100, height: 280, marginTop: 40 }}>
          {apps.map((a, i) => {
            const s = 1.2 + i * 0.25;
            return (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: 550 + (a.x > 0 ? 70 : -70 - (Math.abs(a.x) - 70)), top: 140, width: Math.abs(a.x) - 70, height: 0, borderTop: `3px solid ${LK}`, transform: `translateY(${a.y * 0.55}px) rotate(${a.x > 0 ? (a.y > 0 ? 8 : -8) : (a.y > 0 ? -8 : 8)}deg)`, opacity: fi(s + 0.2) }} />
                <div style={{ position: "absolute", left: 550 + a.x - 48, top: 140 + a.y - 48, width: 96, height: 96, borderRadius: 26, background: a.bg, border: `3px solid ${a.bd}`, boxShadow: "0 12px 28px rgba(17,17,17,.10)", display: "flex", alignItems: "center", justifyContent: "center", opacity: fi(s, 0.25), transform: `scale(${0.8 + 0.2 * pop(s)})` }}><Ic k={a.k} c={LK} s={44} /></div>
              </React.Fragment>
            );
          })}
          <div style={{ position: "absolute", left: 550 - 70, top: 140 - 70, width: 140, height: 140, borderRadius: 38, background: LB, border: "3px solid #fff", boxShadow: "0 16px 34px rgba(47,107,255,.35)", display: "flex", alignItems: "center", justifyContent: "center", opacity: fi(1.0, 0.3), transform: `scale(${0.8 + 0.2 * pop(1.0)})` }}><Ic k="bolt" c="#fff" s={64} /></div>
        </div>
        <div style={{ fontWeight: 600, fontSize: 24, color: "#6b675c", marginTop: 10, opacity: fi(2.4) }}>Illustration, not a demo</div>
      </AbsoluteFill>
    </LBgC>
  );
};

export const EndL: React.FC = () => {
  const { t, fi, pop } = useAnim();
  const tot = EN_TOTAL / 30;
  return (
    <LBgC t={t} tot={tot}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 40 }}>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 70, color: "#4a463e", textAlign: "center", lineHeight: 1.15, opacity: fi(0.5) * (1 - fi(2.55, 0.35)), position: "absolute", top: 330 }}>A process that<br />wastes your time?</div>
        <div style={{ opacity: fi(2.95, 0.6), display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontWeight: 800, fontSize: 26, letterSpacing: 10, color: LB, marginBottom: 12 }}>AI ENGINEER</div>
          <div style={{ position: "relative", transform: `translateY(${(1 - fi(2.95, 0.7)) * 40}px)` }}>
            <div style={{ position: "absolute", left: 0, bottom: 12, height: 24, width: `${100 * fi(3.3, 0.6)}%`, background: LL, borderRadius: 6 }} />
            <div style={{ position: "relative", fontFamily: HEAD, fontWeight: 900, fontSize: 180, letterSpacing: -5, lineHeight: 1.05 }}>Saud Ahmad</div>
          </div>
          <div style={{ marginTop: 44, borderRadius: 60, padding: "24px 56px", fontWeight: 800, fontSize: 38, background: LK, color: "#fff", boxShadow: "0 16px 34px rgba(17,17,17,.25)", opacity: fi(3.3, 0.3), transform: `scale(${0.85 + 0.15 * pop(3.3)})` }}>Message me on Upwork</div>
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 44, color: LB, marginTop: 34, opacity: fi(4.15) }}>Let's build it together.</div>
        </div>
      </AbsoluteFill>
    </LBgC>
  );
};
