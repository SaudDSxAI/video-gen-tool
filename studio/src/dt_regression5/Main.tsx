import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile } from "remotion";
import plan from "../../public/dt_regression5/plan.json";

export const LASSO_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A";
const INK = "#F2F0E8";
const MODEL = "#9BE15D";
const AUX = "#5CC2FF";
const ERR = "#FF5C5C";
const MUTED = "#716F67";
const FONT = "InterReg5";

const EV: any = (plan as any).ev;
const NAMES: string[] = (plan as any).names;
const BETA_TRUE: number[] = (plan as any).beta_true;
const BETA_RIDGE: number[] = (plan as any).beta_ridge;
const BETA_LASSO: number[] = (plan as any).beta_lasso;
const LAM_RIDGE = (plan as any).lam_ridge, LAM_LASSO = (plan as any).lam_lasso;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, dur: number) => smooth((t - a) / dur);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const MAXBAR = Math.max(...BETA_RIDGE.map(Math.abs), ...BETA_LASSO.map(Math.abs)) * 1.15;
const BARW = 380; // max pixel half-width for a bar at MAXBAR
const CX = 480; // center x of the bar chart (zero line)

export const LassoMain: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts-lasso"));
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

  const ridgeProg = NAMES.map((_, i) => win(t, EV.ridge_start + i * EV.ridge_gap, EV.ridge_dur));
  const lassoProg = NAMES.map((_, i) => win(t, EV.lasso_start + i * EV.lasso_gap, EV.lasso_dur));
  const zeroOp = win(t, EV.zero_in, EV.zero_dur);
  const cardsOp = win(t, EV.cards_in, EV.card_dur);

  const panelX = 60, panelY = 420, panelW = 960, panelH = 1300;
  const rowH = 160, rowStart = 140;

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 64, top: 90, fontSize: 48, fontWeight: 800, color: INK, letterSpacing: -1, opacity: formulaOp }}>
        minimize error + <span style={{ color: ERR }}>λ</span>·|coefficients|
      </div>
      <div style={{ position: "absolute", right: 64, top: 230, display: "flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 3, color: MUTED, textTransform: "uppercase", opacity: tagOp }}>
        <span style={{ width: 11, height: 11, borderRadius: 999, background: ERR, boxShadow: `0 0 12px 2px ${ERR}aa`, display: "inline-block" }} />
        LASSO REGRESSION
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
            <filter id="glow5" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <g opacity={axesOp}>
            <text x={CX - 250} y={90} fontFamily={FONT} fontSize={20} fontWeight={700} fill={AUX} textAnchor="middle">RIDGE</text>
            <text x={CX + 250} y={90} fontFamily={FONT} fontSize={20} fontWeight={700} fill={ERR} textAnchor="middle">LASSO</text>
            <line x1={CX} y1={110} x2={CX} y2={rowStart + rowH * NAMES.length} stroke="#55544E" strokeWidth={2} />
          </g>

          {NAMES.map((name, i) => {
            const y = rowStart + i * rowH + rowH / 2;
            const isRelevant = BETA_TRUE[i] !== 0;
            const color = isRelevant ? MODEL : MUTED;
            const rW = (BETA_RIDGE[i] / MAXBAR) * BARW * ridgeProg[i];
            const lW = (BETA_LASSO[i] / MAXBAR) * BARW * lassoProg[i];
            const isZeroedLasso = Math.abs(BETA_LASSO[i]) < 0.01;
            return (
              <g key={i}>
                <text x={CX} y={y - 36} fontFamily={FONT} fontSize={20} fontWeight={800} fill={isRelevant ? INK : MUTED} textAnchor="middle">{name}</text>
                {/* ridge bar, grows left from center */}
                <rect x={rW < 0 ? CX + rW : CX - 1} y={y - 18} width={Math.abs(rW)} height={36} rx={8} fill={AUX} opacity={0.85} />
                <text x={CX - BARW - 20} y={y + 6} fontFamily={FONT} fontSize={17} fontWeight={700} fill={AUX} textAnchor="end" opacity={ridgeProg[i]}>{BETA_RIDGE[i].toFixed(2)}</text>
                {/* lasso bar, grows right from center */}
                <rect x={lW < 0 ? CX + lW : CX + 1} y={y - 18} width={Math.abs(lW)} height={36} rx={8} fill={isZeroedLasso ? MUTED : ERR} opacity={0.9} filter={isZeroedLasso ? undefined : "url(#glow5)"} />
                <text x={CX + BARW + 20} y={y + 6} fontFamily={FONT} fontSize={17} fontWeight={700} fill={isZeroedLasso ? MUTED : ERR} textAnchor="start" opacity={lassoProg[i]}>{BETA_LASSO[i].toFixed(2)}</text>
                {isZeroedLasso && (
                  <text x={CX} y={y + 48} fontFamily={FONT} fontSize={16} fontWeight={800} fill={MUTED} textAnchor="middle" opacity={zeroOp * lassoProg[i]}>→ removed</text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{
        position: "absolute", left: 80, top: panelY + 1050, background: "rgba(32,33,36,.82)", backdropFilter: "blur(6px)",
        border: "1px solid rgba(255,255,255,.10)", borderRadius: 16, padding: "14px 22px", fontSize: 19, fontWeight: 700, color: INK,
        boxShadow: "0 14px 28px rgba(0,0,0,.55)", opacity: cardsOp,
      }}>
        ridge (λ={LAM_RIDGE}) shrinks every feature a little — lasso (λ={LAM_LASSO}) can drop useless ones to exactly 0
      </div>

      <div style={{
        position: "absolute", left: 64, bottom: 90,
        background: "linear-gradient(135deg,#FF6B6B,#FF5C5C)", color: "#1B1B1B", fontSize: 20, fontWeight: 800,
        padding: "16px 26px", borderRadius: 16, boxShadow: "0 14px 26px rgba(0,0,0,.5), 0 4px 14px rgba(255,92,92,.35)", opacity: cardsOp,
      }}>
        still only predicts a number — what if we need yes/no instead?
      </div>
    </AbsoluteFill>
  );
};
