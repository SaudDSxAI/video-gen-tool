import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression3/plan.json";

export const POLY_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg3";

const EV: any = (plan as any).ev;
const PTS: any[] = (plan as any).points;
const CURVE: any[] = (plan as any).curve;
const DOM: any = (plan as any).domain;
const PRED = (plan as any).predict;
const M_LIN = (plan as any).m_lin, B_LIN = (plan as any).b_lin;
const A_FIT = (plan as any).a_fit, B_FIT = (plan as any).b_fit, C_FIT = (plan as any).c_fit;
const RMSE_LINE = (plan as any).rmse_line, RMSE_QUAD = (plan as any).rmse_quad;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const PX0 = 90, PX1 = 900, PY0 = 1180, PY1 = 140;
const toPx = (x: number) => PX0 + ((x - DOM.xmin) / (DOM.xmax - DOM.xmin)) * (PX1 - PX0);
const toPy = (y: number) => PY0 - ((y - DOM.ymin) / (DOM.ymax - DOM.ymin)) * (PY0 - PY1);

export const PolyMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-poly"));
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

  const lineP = win(t, EV.line_in, EV.line_dur);
  const lineErrOp = win(t, EV.lineerr_in, EV.lineerr_dur);
  const lineLabelOp = win(t, EV.linelabel_in, EV.linelabel_dur);

  const quadP = win(t, EV.quad_in, EV.quad_dur);
  const quadErrOp = win(t, EV.quaderr_in, EV.quaderr_dur);
  const quadLabelOp = win(t, EV.quadlabel_in, EV.quadlabel_dur);

  const cardsOp = win(t, EV.cards_in, EV.card_dur);
  const predOp = win(t, EV.predict_in, EV.predict_dur);

  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;

  const nShow = Math.max(1, Math.round(CURVE.length * clamp01(lineP)));
  const lineSub = CURVE.slice(0, nShow);
  const linePath = lineSub.map((c, i) => `${i === 0 ? "M" : "L"}${toPx(c.x)},${toPy(c.line_y)}`).join(" ");

  const nShowQ = Math.max(1, Math.round(CURVE.length * clamp01(quadP)));
  const quadSub = CURVE.slice(0, nShowQ);
  const quadPath = quadSub.map((c, i) => `${i === 0 ? "M" : "L"}${toPx(c.x)},${toPy(c.quad_y)}`).join(" ");

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 60, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        Y = <span style={{ color: AUX }}>a</span>X<sup style={{fontSize:32}}>2</sup> + <span style={{ color: MODEL }}>b</span>X + <span style={{ color: MODEL }}>c</span>
      </div>
      <div style={{ position: "absolute", right: 64, top: 110, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: MODEL, boxShadow: `0 0 12px 2px ${MODEL}aa`, display: "inline-block" }} />
        POLYNOMIAL REGRESSION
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
            <radialGradient id="dotg3" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" /><stop offset="55%" stopColor="#E7E4DA" /><stop offset="100%" stopColor="#A9A69C" />
            </radialGradient>
            <filter id="glow3" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g opacity={axesOp}>
            <line x1={70} y1={1200} x2={930} y2={1200} stroke="#55544E" strokeWidth={2} />
            <line x1={70} y1={1200} x2={70} y2={90} stroke="#55544E" strokeWidth={2} />
            <text x={930} y={1230} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">X</text>
            <text x={48} y={100} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">Y</text>
          </g>

          {/* the straight-line fit (too simple for this curved data) */}
          {lineP > 0 && <path d={linePath} stroke={AUX} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />}
          <g opacity={lineErrOp}>
            {PTS.map((p, i) => (
              <line key={i} x1={toPx(p.x)} y1={toPy(p.y)} x2={toPx(p.x)} y2={toPy(p.line_y)} stroke={ERR} strokeWidth={2.5} opacity={0.55} />
            ))}
          </g>
          <text x={850} y={300} fontFamily={FONT} fontSize={20} fontWeight={700} fill={AUX} textAnchor="end" opacity={lineLabelOp}>
            line error (RMSE) = {RMSE_LINE}
          </text>

          {/* the quadratic fit (matches the real curve) */}
          {quadP > 0 && <path d={quadPath} stroke={MODEL} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#glow3)" />}
          <g opacity={quadErrOp}>
            {PTS.map((p, i) => (
              Math.abs(p.quad_err) > 0.5 && (
                <line key={i} x1={toPx(p.x)} y1={toPy(p.y)} x2={toPx(p.x)} y2={toPy(p.quad_y)} stroke={ERR} strokeWidth={3} />
              )
            ))}
          </g>
          <text x={850} y={340} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MODEL} textAnchor="end" opacity={quadLabelOp}>
            curve error (RMSE) = {RMSE_QUAD}
          </text>

          {/* data points on top */}
          {PTS.map((p, i) => (
            <circle key={i} cx={toPx(p.x)} cy={toPy(p.y)} r={8 * (0.3 + 0.9 * dotProg[i])} fill="url(#dotg3)" stroke="#0C0D0E" strokeWidth={1.5} opacity={dotProg[i]} />
          ))}

          {/* predicted point from the curve */}
          <g opacity={predOp}>
            <circle cx={toPx(PRED.x)} cy={toPy(PRED.y_quad)} r={11} fill={BG} stroke={MODEL} strokeWidth={4} filter="url(#glow3)" />
          </g>
        </svg>
      </div>

      <div style={{
        position: "absolute", left: 80, top: panelY + 1050, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 20, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardsOp,
      }}>
        fitted: <span style={{ color: AUX }}>a</span>={A_FIT.toFixed(3)}, <span style={{ color: MODEL }}>b</span>={B_FIT.toFixed(2)}, <span style={{ color: MODEL }}>c</span>={C_FIT.toFixed(2)}
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "rgba(32,33,36,.9)", color: INK, fontSize: 20, fontWeight: 700,
        padding: "14px 22px", borderRadius: 14, boxShadow: "0 14px 28px rgba(0,0,0,.5)", opacity: predOp,
      }}>
        X = {PRED.x} → line says {PRED.y_line} but curve says <b style={{ color: MODEL }}>{PRED.y_quad}</b>
      </div>
    </AbsoluteFill>
  );
};
