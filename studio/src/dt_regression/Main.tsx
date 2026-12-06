import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression/plan.json";

export const REG_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg";

const EV: any = (plan as any).ev;
const PTS: any[] = (plan as any).points;
const LINE = (plan as any).line;
const BMARK = (plan as any).bmark;
const RUN = (plan as any).run;
const RISE = (plan as any).rise;
const PRED = (plan as any).predict;
const M = (plan as any).M;
const B = (plan as any).B;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const RegressionMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-regression"));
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

  // --- panel entrance ---
  const panelP = win(t, EV.panel_in, EV.panel_dur);
  const tagOp = win(t, EV.tag_in, 0.4);
  const formulaOp = win(t, EV.formula_in, 0.4);
  const axesOp = win(t, EV.axes_in, EV.axes_dur);

  // --- dots ---
  const dotProg = PTS.map((_, i) => win(t, EV.dot_start + i * EV.dot_gap, EV.dot_dur));

  // --- B marker ---
  const bOp = win(t, EV.bmark_in, EV.bmark_dur);

  // --- line draw: ONE true straight segment from B marker to the far end of the line ---
  const lineP = win(t, EV.line_start, EV.line_dur);
  const lx = lerp(LINE.x0, LINE.x1, lineP);
  const ly = lerp(LINE.y0, LINE.y1, lineP);
  const lineDrawn = lineP > 0;

  // --- RUN / RISE guides (anchored exactly on the line, numbers come straight from plan.json) ---
  const runOp = win(t, EV.run_in, EV.run_dur);
  const riseOp = win(t, EV.rise_in, EV.rise_dur);

  // --- info cards ---
  const cardMOp = win(t, EV.cardM_in, EV.card_dur);
  const cardBOp = win(t, EV.cardB_in, EV.card_dur);

  // --- error ticks: only shown on points whose |err| is meaningfully large, straight from data ---
  const errOp = win(t, EV.err_in, EV.err_dur);

  // --- predicted point ---
  const predOp = win(t, EV.predict_in, EV.predict_dur);

  const W = 1080, H = 1920;
  // panel occupies a tall vertical box; graph coords in plan.json are already laid out for this box
  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      {/* title row */}
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 64, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        Y = <span style={{ color: MODEL, textShadow: `0 0 22px ${MODEL}77` }}>M</span>X + <span style={{ color: AUX, textShadow: `0 0 22px ${AUX}77` }}>B</span>
      </div>
      <div style={{ position: "absolute", right: 64, top: 110, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: MODEL, boxShadow: `0 0 12px 2px ${MODEL}aa`, display: "inline-block" }} />
        LINEAR REGRESSION
      </div>

      {/* floating panel */}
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
            <radialGradient id="dotg" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E7E4DA" />
              <stop offset="100%" stopColor="#A9A69C" />
            </radialGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* axes */}
          <g opacity={axesOp}>
            <line x1={70} y1={1200} x2={930} y2={1200} stroke="#55544E" strokeWidth={2} />
            <line x1={70} y1={1200} x2={70} y2={90} stroke="#55544E" strokeWidth={2} />
            <text x={930} y={1230} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">X</text>
            <text x={48} y={100} fontFamily={FONT} fontSize={20} fontWeight={700} fill={MUTED} textAnchor="end">Y</text>
          </g>

          {/* B marker */}
          <g opacity={bOp}>
            <circle cx={BMARK.px} cy={BMARK.py} r={7} fill={AUX} filter="url(#glow)" />
            <line x1={BMARK.px} y1={1200} x2={BMARK.px} y2={BMARK.py} stroke={AUX} strokeWidth={3} strokeDasharray="4 6" />
          </g>

          {/* the fitted line: one true straight segment */}
          {lineDrawn && (
            <path d={`M${LINE.x0},${LINE.y0} L${lx},${ly}`} stroke={MODEL} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#glow)" />
          )}
          {lineP > 0 && lineP < 1 && (
            <>
              <circle cx={lx} cy={ly} r={5} fill={INK} />
              <circle cx={lx} cy={ly} r={10} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.5} />
            </>
          )}

          {/* data points, each with its own true residual against the real line */}
          {PTS.map((p, i) => (
            <g key={i}>
              <circle
                cx={p.px} cy={p.py} r={8 * (0.3 + 0.9 * dotProg[i])}
                fill="url(#dotg)" stroke="#0C0D0E" strokeWidth={1.5}
                opacity={dotProg[i]}
              />
              {Math.abs(p.err) > 10 && (
                <line x1={p.px} y1={p.py} x2={p.px} y2={p.py_true} stroke={ERR} strokeWidth={3.5} opacity={errOp} />
              )}
            </g>
          ))}

          {/* RUN / RISE: anchored exactly on the line, labelled with the real numbers from plan.json */}
          <g opacity={runOp}>
            <line x1={RUN.p0[0]} y1={RUN.p0[1]} x2={RUN.p1[0]} y2={RUN.p1[1]} stroke={AUX} strokeWidth={3.5} strokeDasharray="3 7" />
            <text x={(RUN.p0[0] + RUN.p1[0]) / 2} y={RUN.p0[1] + 26} fontFamily={FONT} fontSize={18} fontWeight={700} fill={AUX} textAnchor="middle">
              RUN = {RUN.value}
            </text>
          </g>
          <g opacity={riseOp}>
            <line x1={RISE.p0[0]} y1={RISE.p0[1]} x2={RISE.p1[0]} y2={RISE.p1[1]} stroke={MODEL} strokeWidth={3.5} strokeDasharray="3 7" />
            <text x={RISE.p1[0] + 70} y={(RISE.p0[1] + RISE.p1[1]) / 2} fontFamily={FONT} fontSize={18} fontWeight={700} fill={MODEL} textAnchor="middle">
              RISE = {RISE.value}
            </text>
          </g>

          {/* predicted point, computed purely from Y = MX + B */}
          <g opacity={predOp}>
            <circle cx={PRED.px} cy={PRED.py} r={11} fill={BG} stroke={MODEL} strokeWidth={4} filter="url(#glow)" />
            <line x1={PRED.px} y1={PRED.py} x2={PRED.px} y2={1200} stroke={MODEL} strokeWidth={1.5} strokeDasharray="5 7" opacity={0.4} />
          </g>
        </svg>
      </div>

      {/* info cards (outside the panel, flat) */}
      <div style={{
        position: "absolute", left: 80, top: panelY + 820, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 22, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardMOp,
      }}>
        <span style={{ color: MODEL, fontWeight: 800 }}>M</span> = rise ÷ run = {RISE.value} ÷ {RUN.value} = <b>{M}</b>
      </div>
      <div style={{
        position: "absolute", left: 80, top: panelY + 900, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 22, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardBOp,
      }}>
        <span style={{ color: AUX, fontWeight: 800 }}>B</span> = starting value = <b>{B}</b>
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "linear-gradient(135deg,#FF6B6B,#FF5C5C)", color: "#1B1B1B", fontSize: 24, fontWeight: 800,
        padding: "16px 26px", borderRadius: 16, boxShadow: "0 14px 26px rgba(0,0,0,.5), 0 4px 14px rgba(255,92,92,.35)",
        opacity: errOp,
      }}>
        ERROR → gap between the line and real data
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 170,
        background: "rgba(32,33,36,.9)", color: INK, fontSize: 22, fontWeight: 700,
        padding: "14px 22px", borderRadius: 14, boxShadow: "0 14px 28px rgba(0,0,0,.5)",
        opacity: predOp,
      }}>
        X = {PRED.x} → Y = {M} × {PRED.x} + {B} = <b style={{ color: MODEL }}>{PRED.y}</b>
      </div>
    </AbsoluteFill>
  );
};
