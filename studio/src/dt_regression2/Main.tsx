import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression2/plan.json";

export const MLR_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg2";

const EV: any = (plan as any).ev;
const PTS: any[] = (plan as any).points;
const CORNERS: any[] = (plan as any).corners;
const DOM: any = (plan as any).domain;
const PRED = (plan as any).predict;
const M1 = (plan as any).M1;
const M2 = (plan as any).M2;
const B = (plan as any).B;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// --- TRUE 3D: rotate around vertical Y axis, then isometric-project to 2D ---
// coordinate system: x1 = "depth" axis, x2 = "right" axis, y = "up" axis
const SCALE_XY = 46; // px per unit of x1/x2
const SCALE_Y = 11;  // px per unit of y (y has a bigger numeric range)
function project(x1: number, x2: number, y: number, theta: number) {
  // center the horizontal domain so rotation happens around the middle of the data
  const cx1 = (DOM.x1min + DOM.x1max) / 2;
  const cx2 = (DOM.x2min + DOM.x2max) / 2;
  const dx1 = x1 - cx1;
  const dx2 = x2 - cx2;
  // rotate (dx1,dx2) around vertical axis by theta
  const rx1 = dx1 * Math.cos(theta) + dx2 * Math.sin(theta);
  const rx2 = -dx1 * Math.sin(theta) + dx2 * Math.cos(theta);
  // isometric projection (true linear transform of the rotated 3D point)
  const isoX = (rx1 - rx2) * Math.cos(Math.PI / 6);
  const isoY = (rx1 + rx2) * Math.sin(Math.PI / 6);
  return {
    sx: isoX * SCALE_XY,
    sy: isoY * SCALE_XY * 0.5 - (y) * SCALE_Y,
  };
}

export const MlrMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-mlr"));
  React.useEffect(() => {
    const f = (file: string, weight: string) =>
      new FontFace(FONT, `url(${staticFile(`dt_regression/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all(
      [
        f("inter-latin-600-normal.woff2", "600"),
        f("inter-latin-700-normal.woff2", "700"),
        f("inter-latin-800-normal.woff2", "800"),
      ].map((x) => x.load())
    )
      .then((fs) => {
        fs.forEach((x) => (document as any).fonts.add(x));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);

  const panelP = win(t, EV.panel_in, EV.panel_dur);
  const tagOp = win(t, EV.tag_in, 0.4);
  const formulaOp = win(t, EV.formula_in, 0.4);
  const axesOp = win(t, EV.axes_in, EV.axes_dur);

  // camera orbit: eases from a starting angle to a final nice viewing angle, then holds
  const THETA0 = -0.15;
  const THETA1 = 0.62;
  const orbitP = win(t, EV.orbit_in, EV.orbit_dur);
  const theta = lerp(THETA0, THETA1, orbitP);

  const dotProg = PTS.map((_, i) => win(t, EV.dot_start + i * EV.dot_gap, EV.dot_dur));
  const planeOp = win(t, EV.plane_in, EV.plane_dur);
  const errOp = win(t, EV.err_in, EV.err_dur);
  const cardM1Op = win(t, EV.cardM1_in, EV.card_dur);
  const cardM2Op = win(t, EV.cardM2_in, EV.card_dur);
  const cardBOp = win(t, EV.cardB_in, EV.card_dur);
  const predOp = win(t, EV.predict_in, EV.predict_dur);
  const limitOp = win(t, EV.limit_in, EV.limit_dur);

  const W = 1080, H = 1920;
  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;
  const originX = panelW / 2, originY = panelH * 0.62;

  // project every 3D point once per frame, using the single source-of-truth data
  const projPts = PTS.map((p) => project(p.x1, p.x2, p.y, theta));
  const projTrue = PTS.map((p) => project(p.x1, p.x2, p.y_true, theta));
  const projCorners = CORNERS.map((c) => project(c.x1, c.x2, c.y, theta));
  const projPred = project(PRED.x1, PRED.x2, PRED.y, theta);

  const planeD = `M ${originX + projCorners[0].sx},${originY + projCorners[0].sy} L ${originX + projCorners[1].sx},${originY + projCorners[1].sy} L ${originX + projCorners[2].sx},${originY + projCorners[2].sy} L ${originX + projCorners[3].sx},${originY + projCorners[3].sy} Z`;

  // axis endpoints (x1, x2, y) from the origin, real 3D, rotated with the same camera
  const axX1 = project(DOM.x1max + 0.6, DOM.x2min, 0, theta);
  const axX2 = project(DOM.x1min, DOM.x2max + 0.6, 0, theta);
  const axY = project(DOM.x1min, DOM.x2min, 24, theta);

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 56, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        Y = <span style={{ color: MODEL, textShadow: `0 0 22px ${MODEL}77` }}>M1</span>X1 + <span style={{ color: MODEL, textShadow: `0 0 22px ${MODEL}77` }}>M2</span>X2 + <span style={{ color: AUX, textShadow: `0 0 22px ${AUX}77` }}>B</span>
      </div>
      <div style={{ position: "absolute", right: 64, top: 230, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: MODEL, boxShadow: `0 0 12px 2px ${MODEL}aa`, display: "inline-block" }} />
        MULTIPLE LINEAR REGRESSION
      </div>

      <div
        style={{
          position: "absolute", left: panelX, top: panelY, width: panelW, height: panelH,
          background: "linear-gradient(145deg,#1E1F22,#161718)", borderRadius: 32,
          border: "1px solid rgba(255,255,255,.06)",
          boxShadow: "0 2px 0 rgba(255,255,255,.04) inset, 0 50px 80px rgba(0,0,0,.55)",
          opacity: panelP, transform: `scale(${lerp(0.94, 1, panelP)})`,
          overflow: "hidden",
        }}
      >
        <svg width={panelW} height={panelH} viewBox={`0 0 ${panelW} ${panelH}`}>
          <defs>
            <radialGradient id="dotg2" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E7E4DA" />
              <stop offset="100%" stopColor="#A9A69C" />
            </radialGradient>
            <filter id="glow2" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g opacity={axesOp}>
            <line x1={originX} y1={originY} x2={originX + axX1.sx} y2={originY + axX1.sy} stroke="#55544E" strokeWidth={2} />
            <line x1={originX} y1={originY} x2={originX + axX2.sx} y2={originY + axX2.sy} stroke="#55544E" strokeWidth={2} />
            <line x1={originX} y1={originY} x2={originX + axY.sx} y2={originY + axY.sy} stroke="#55544E" strokeWidth={2} />
            <text x={originX + axX1.sx} y={originY + axX1.sy + 24} fontFamily={FONT} fontSize={18} fontWeight={700} fill={MUTED} textAnchor="middle">X1</text>
            <text x={originX + axX2.sx + 14} y={originY + axX2.sy} fontFamily={FONT} fontSize={18} fontWeight={700} fill={MUTED} textAnchor="start">X2</text>
            <text x={originX + axY.sx} y={originY + axY.sy - 14} fontFamily={FONT} fontSize={18} fontWeight={700} fill={MUTED} textAnchor="middle">Y</text>
          </g>

          {/* the fitted plane: exact flat plane through the real corner values */}
          <path d={planeD} fill={MODEL} fillOpacity={0.16 * planeOp} stroke={MODEL} strokeWidth={2} strokeOpacity={planeOp} />

          {/* data points in 3D, each with a true vertical residual stick to the plane */}
          {PTS.map((p, i) => {
            const proj = projPts[i];
            const projT = projTrue[i];
            const sx = originX + proj.sx, sy = originY + proj.sy;
            const tx = originX + projT.sx, ty = originY + projT.sy;
            return (
              <g key={i} opacity={dotProg[i]}>
                {Math.abs(p.err) > 0.6 && (
                  <line x1={sx} y1={sy} x2={tx} y2={ty} stroke={ERR} strokeWidth={3} opacity={errOp} />
                )}
                <circle cx={sx} cy={sy} r={8 * (0.3 + 0.9 * dotProg[i])} fill="url(#dotg2)" stroke="#0C0D0E" strokeWidth={1.5} />
              </g>
            );
          })}

          {/* predicted point */}
          <g opacity={predOp}>
            <circle cx={originX + projPred.sx} cy={originY + projPred.sy} r={11} fill={BG} stroke={MODEL} strokeWidth={4} filter="url(#glow2)" />
          </g>
        </svg>
      </div>

      <div style={{
        position: "absolute", left: 80, top: panelY + 1020, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "12px 20px", fontSize: 20, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardM1Op,
      }}>
        <span style={{ color: MODEL, fontWeight: 800 }}>M1</span> = {M1} (effect of X1)
      </div>
      <div style={{
        position: "absolute", left: 80, top: panelY + 1090, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "12px 20px", fontSize: 20, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardM2Op,
      }}>
        <span style={{ color: MODEL, fontWeight: 800 }}>M2</span> = {M2} (effect of X2)
      </div>
      <div style={{
        position: "absolute", left: 80, top: panelY + 1160, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "12px 20px", fontSize: 20, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardBOp,
      }}>
        <span style={{ color: AUX, fontWeight: 800 }}>B</span> = {B}
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 170,
        background: "rgba(32,33,36,.9)", color: INK, fontSize: 20, fontWeight: 700,
        padding: "14px 22px", borderRadius: 14, boxShadow: "0 14px 28px rgba(0,0,0,.5)",
        opacity: predOp,
      }}>
        X1={PRED.x1}, X2={PRED.x2} → Y = {M1}×{PRED.x1} + {M2}×{PRED.x2} + {B} = <b style={{ color: MODEL }}>{PRED.y}</b>
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "linear-gradient(135deg,#FF6B6B,#FF5C5C)", color: "#1B1B1B", fontSize: 22, fontWeight: 800,
        padding: "16px 26px", borderRadius: 16, boxShadow: "0 14px 26px rgba(0,0,0,.5), 0 4px 14px rgba(255,92,92,.35)",
        opacity: limitOp,
      }}>
        Still just a flat plane — curved data needs more than this
      </div>
    </AbsoluteFill>
  );
};
