import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression4/plan.json";

export const RIDGE_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg4";

const EV: any = (plan as any).ev;
const PTS: any[] = (plan as any).points;
const CURVE: any[] = (plan as any).curve;
const DOM: any = (plan as any).domain;
const PRED = (plan as any).predict;
const LAMBDA = (plan as any).lambda;
const RMSE_OVER = (plan as any).rmse_over, RMSE_RIDGE = (plan as any).rmse_ridge;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const PX0 = 90, PX1 = 900, PY0 = 1180, PY1 = 140;
const toPx = (x: number) => PX0 + ((x - DOM.xmin) / (DOM.xmax - DOM.xmin)) * (PX1 - PX0);
const toPy = (y: number) => PY0 - ((y - DOM.ymin) / (DOM.ymax - DOM.ymin)) * (PY0 - PY1);

export const RidgeMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-ridge"));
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

  const overP = win(t, EV.over_in, EV.over_dur);
  const overLabelOp = win(t, EV.overlabel_in, EV.overlabel_dur);
  const ridgeP = win(t, EV.ridge_in, EV.ridge_dur);
  const ridgeLabelOp = win(t, EV.ridgelabel_in, EV.ridgelabel_dur);
  const cardsOp = win(t, EV.cards_in, EV.card_dur);
  const predOp = win(t, EV.predict_in, EV.predict_dur);

  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;

  const nOver = Math.max(1, Math.round(CURVE.length * clamp01(overP)));
  const overPath = CURVE.slice(0, nOver).map((c, i) => `${i === 0 ? "M" : "L"}${toPx(c.x)},${toPy(c.over_y)}`).join(" ");
  const nRidge = Math.max(1, Math.round(CURVE.length * clamp01(ridgeP)));
  const ridgePath = CURVE.slice(0, nRidge).map((c, i) => `${i === 0 ? "M" : "L"}${toPx(c.x)},${toPy(c.ridge_y)}`).join(" ");

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 48, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        minimize error + <span style={{ color: AUX }}>λ</span>·(coefficients)<sup style={{fontSize:28}}>2</sup>
      </div>
      <div style={{ position: "absolute", right: 64, top: 230, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: AUX, boxShadow: `0 0 12px 2px ${AUX}aa`, display: "inline-block" }} />
        RIDGE REGRESSION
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
            <radialGradient id="dotg4" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" /><stop offset="55%" stopColor="#E7E4DA" /><stop offset="100%" stopColor="#A9A69C" />
            </radialGradient>
            <filter id="glow4" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g opacity={axesOp}>
            <line x1={70} y1={1200} x2={930} y2={1200} stroke="#55544E" strokeWidth={2} />
            <line x1={70} y1={1200} x2={70} y2={90} stroke="#55544E" strokeWidth={2} />
            <text x={930} y={1230} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">X</text>
            <text x={48} y={100} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">Y</text>
          </g>

          {/* overfit: unregularized degree-8 fit, wiggles between points */}
          {overP > 0 && <path d={overPath} stroke={ERR} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />}
          <text x={850} y={300} fontFamily={FONT} fontSize={18} fontWeight={700} fill={ERR} textAnchor="end" opacity={overLabelOp}>
            no regularization — wiggles (train RMSE {RMSE_OVER})
          </text>

          {/* ridge: regularized fit, smooth */}
          {ridgeP > 0 && <path d={ridgePath} stroke={AUX} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#glow4)" />}
          <text x={850} y={336} fontFamily={FONT} fontSize={18} fontWeight={700} fill={AUX} textAnchor="end" opacity={ridgeLabelOp}>
            ridge (λ={LAMBDA}) — smooth (train RMSE {RMSE_RIDGE})
          </text>

          {PTS.map((p, i) => (
            <circle key={i} cx={toPx(p.x)} cy={toPy(p.y)} r={8 * (0.3 + 0.9 * dotProg[i])} fill="url(#dotg4)" stroke="#0C0D0E" strokeWidth={1.5} opacity={dotProg[i]} />
          ))}

          <g opacity={predOp}>
            <circle cx={toPx(PRED.x)} cy={toPy(PRED.y_over)} r={9} fill={BG} stroke={ERR} strokeWidth={3.5} />
            <circle cx={toPx(PRED.x)} cy={toPy(PRED.y_ridge)} r={9} fill={BG} stroke={AUX} strokeWidth={3.5} filter="url(#glow4)" />
          </g>
        </svg>
      </div>

      <div style={{
        position: "absolute", left: 80, top: panelY + 1050, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 19, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardsOp,
      }}>
        more λ → smaller coefficients → smoother, less overfit line
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "rgba(32,33,36,.9)", color: INK, fontSize: 19, fontWeight: 700,
        padding: "14px 22px", borderRadius: 14, boxShadow: "0 14px 28px rgba(0,0,0,.5)", opacity: predOp,
      }}>
        X = {PRED.x} (true {PRED.y_true}) → no-reg says <b style={{color:ERR}}>{PRED.y_over}</b>, ridge says <b style={{color:AUX}}>{PRED.y_ridge}</b>
      </div>
    </AbsoluteFill>
  );
};
