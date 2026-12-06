import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression9/plan.json";

export const CHEAT_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const MUTED = "#716F67";
const FONT = "InterReg9";

const EV: any = (plan as any).ev;
const ROWS: any[] = (plan as any).rows;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const CheatMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-cheat"));
  React.useEffect(() => {
    const f = (file: string, weight: string) =>
      new FontFace(FONT, `url(${staticFile(`dt_regression/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all(
      [f("inter-latin-600-normal.woff2", "600"), f("inter-latin-700-normal.woff2", "700"), f("inter-latin-800-normal.woff2", "800")].map((x) => x.load())
    ).then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);

  const panelP = win(t, EV.panel_in, EV.panel_dur);
  const tagOp = win(t, EV.tag_in, 0.4);
  const titleOp = win(t, EV.title_in, 0.4);
  const rowProg = ROWS.map((_, i) => win(t, EV.row_start + i * EV.row_gap, EV.row_dur));
  const endOp = win(t, EV.end_in, EV.end_dur);

  const panelX = 60, panelY = 300, panelW = 960, panelH = 1500;
  const rowH = panelH / ROWS.length;

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 52, fontWeight: 800, color: INK, letterSpacing: -1, opacity: titleOp }}>
        which one should <span style={{ color: MODEL }}>you</span> use?
      </div>
      <div style={{ position: "absolute", right: 64, top: 160, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: MODEL, boxShadow: `0 0 12px 2px ${MODEL}aa`, display: "inline-block" }} />
        CHEAT SHEET
      </div>

      <div style={{
        position: "absolute", left: panelX, top: panelY, width: panelW, height: panelH,
        background: "linear-gradient(145deg,#1E1F22,#161718)", borderRadius: 32,
        border: "1px solid rgba(255,255,255,.06)",
        boxShadow: "0 2px 0 rgba(255,255,255,.04) inset, 0 50px 80px rgba(0,0,0,.55)",
        opacity: panelP, transform: `scale(${lerp(0.94, 1, panelP)})`, overflow: "hidden",
      }}>
        {ROWS.map((r, i) => (
          <div key={i} style={{
            position: "absolute", left: 36, top: i * rowH + 18, width: panelW - 72, height: rowH - 20,
            display: "flex", flexDirection: "column", justifyContent: "center",
            opacity: rowProg[i], transform: `translateX(${lerp(24, 0, rowProg[i])}px)`,
            borderBottom: i < ROWS.length - 1 ? "1px solid rgba(255,255,255,.06)" : "none",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 10, height: 10, borderRadius: 999, background: MODEL, boxShadow: `0 0 10px 2px ${MODEL}aa`, display: "inline-block", flexShrink: 0 }} />
              <span style={{ fontSize: 30, fontWeight: 800, color: INK }}>{r.name}</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 600, color: MUTED, marginLeft: 22, marginTop: 4 }}>{r.use}</div>
          </div>
        ))}
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90, right: 64,
        background: "linear-gradient(135deg,#2a3a1f,#1E1F22)", color: INK, fontSize: 24, fontWeight: 800,
        padding: "20px 26px", borderRadius: 18, boxShadow: "0 14px 28px rgba(0,0,0,.5)", opacity: endOp,
        border: `1px solid ${MODEL}44`, textAlign: "center",
      }}>
        start simple. add complexity only when the data asks for it.
      </div>
    </AbsoluteFill>
  );
};
