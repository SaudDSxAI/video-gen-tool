import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression6/plan.json";

export const LOGI_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg6";

const EV: any = (plan as any).ev;
const PTS: any[] = (plan as any).points;
const CURVE: any[] = (plan as any).curve;
const DOM: any = (plan as any).domain;
const PRED = (plan as any).predict;
const BOUNDARY = (plan as any).boundary_x;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const PX0 = 90, PX1 = 900, PY0 = 1140, PY1 = 180;
const toPx = (x: number) => PX0 + ((x - DOM.xmin) / (DOM.xmax - DOM.xmin)) * (PX1 - PX0);
const toPy = (prob: number) => PY0 - prob * (PY0 - PY1);

export const LogiMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-logi"));
  React.useEffect(() => {
    const f = (file: string, weight: string) =>
      new FontFace(FONT, `url(${staticFile(`dt_regression/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all(
      [f("inter-latin-600-normal.woff2", "600"), f("inter-latin-700-normal.woff2", "700"), f("inter-latin-800-normal.woff2", "800")].map((x) => x.load())
    ).then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);

  const panelP = win(t, EV.panel_in, EV.panel_dur);
  const tagOp = win(t, EV.tag_in, 0.4);
  const formulaOp = win(t, EV.formula_in, 0.4);
  const axesOp = win(t, EV.axes_in, EV.axes_dur);
  const dotProg = PTS.map((_, i) => win(t, EV.dot_start + i * EV.dot_gap, EV.dot_dur));
  const curveP = win(t, EV.curve_in, EV.curve_dur);
  const boundaryOp = win(t, EV.boundary_in, EV.boundary_dur);
  const cardsOp = win(t, EV.cards_in, EV.card_dur);
  const predOp = win(t, EV.predict_in, EV.predict_dur);

  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;
  const nShow = Math.max(1, Math.round(CURVE.length * clamp01(curveP)));
  const curvePath = CURVE.slice(0, nShow).map((c, i) => `${i === 0 ? "M" : "L"}${toPx(c.x)},${toPy(c.p)}`).join(" ");

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 48, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        P(Y=1) = <span style={{ color: MODEL }}>sigmoid</span>(MX + B)
      </div>
      <div style={{ position: "absolute", right: 64, top: 110, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: MODEL, boxShadow: `0 0 12px 2px ${MODEL}aa`, display: "inline-block" }} />
        LOGISTIC REGRESSION
      </div>

      <div style={{
        position: "absolute", left: panelX, top: panelY, width: panelW, height: panelH,
        background: "linear-gradient(145deg,#1E1F22,#161718)", borderRadius: 32,
        border: "1px solid rgba(255,255,255,.06)",
        boxShadow: "0 2px 0 rgba(255,255,255,.04) inset, 0 50px 80px rgba(0,0,0,.55)",
        opacity: panelP, transform: `scale(${lerp(0.94, 1, panelP)})`, overflow: "hidden",
      }}>
        <svg width={panelW} height={panelH} viewBox={`0 0 ${panelW} ${panelH}`}>
          <defs>
            <filter id="glow6" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g opacity={axesOp}>
            <line x1={70} y1={PY0} x2={930} y2={PY0} stroke="#55544E" strokeWidth={2} />
            <line x1={70} y1={PY0} x2={70} y2={100} stroke="#55544E" strokeWidth={2} />
            <text x={930} y={PY0 + 30} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">X</text>
            <text x={48} y={110} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">P</text>
            <line x1={70} y1={toPy(1)} x2={930} y2={toPy(1)} stroke="#33342E" strokeWidth={1} strokeDasharray="3 6" />
            <line x1={70} y1={toPy(0.5)} x2={930} y2={toPy(0.5)} stroke="#33342E" strokeWidth={1} strokeDasharray="3 6" />
            <text x={60} y={toPy(1)+6} fontFamily={FONT} fontSize={16} fill={MUTED} textAnchor="end">1</text>
            <text x={60} y={toPy(0)+6} fontFamily={FONT} fontSize={16} fill={MUTED} textAnchor="end">0</text>
          </g>

          {/* decision boundary */}
          <g opacity={boundaryOp}>
            <line x1={toPx(BOUNDARY)} y1={PY0} x2={toPx(BOUNDARY)} y2={100} stroke={AUX} strokeWidth={2.5} strokeDasharray="5 7" />
            <text x={toPx(BOUNDARY)} y={90} fontFamily={FONT} fontSize={17} fontWeight={700} fill={AUX} textAnchor="middle">boundary</text>
          </g>

          {/* sigmoid S-curve */}
          {curveP > 0 && <path d={curvePath} stroke={MODEL} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#glow6)" />}

          {/* data points plotted at y=0 or y=1 (their real class) */}
          {PTS.map((p, i) => (
            <circle key={i} cx={toPx(p.x)} cy={toPy(p.label)} r={8 * (0.3 + 0.9 * dotProg[i])}
              fill={p.label === 1 ? MODEL : ERR} stroke="#0C0D0E" strokeWidth={1.5} opacity={dotProg[i]} />
          ))}

          <g opacity={predOp}>
            <circle cx={toPx(PRED.x)} cy={toPy(PRED.prob)} r={11} fill={BG} stroke={MODEL} strokeWidth={4} filter="url(#glow6)" />
          </g>
        </svg>
      </div>

      <div style={{
        position: "absolute", left: 80, top: panelY + 1050, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 19, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardsOp,
      }}>
        boundary at X = {BOUNDARY} — above it, more likely class 1
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "rgba(32,33,36,.9)", color: INK, fontSize: 19, fontWeight: 700,
        padding: "14px 22px", borderRadius: 14, boxShadow: "0 14px 28px rgba(0,0,0,.5)", opacity: predOp,
      }}>
        X = {PRED.x} → P = {PRED.prob} → class <b style={{ color: MODEL }}>{PRED.cls}</b>
      </div>
    </AbsoluteFill>
  );
};
