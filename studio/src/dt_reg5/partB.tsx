
// ================= LINEAR REGRESSION GROUP (q1 to q5): one persistent graph =================
const PX = (x: number) => 170 + 170 * x, PY = (p: number) => 1100 - 1.3 * p;
const SZ = [1, 2, 3], PERFECT = [150, 250, 350], REAL = [120, 260, 330];
const GDP = gradientDescent(SZ, REAL, 100, 50, 0.05, 1000);
const mseOf = (m: number, b: number) => SZ.reduce((s, x, i) => s + Math.pow(REAL[i] - (m * x + b), 2), 0) / 3;
const LS = (x0: number, x1: number, m: number, b: number) => seg(x0, m * x0 + b, x1, m * x1 + b, PX, PY);
const hp = (s: number) => ({
  body: `M${-50 * s},0 L${-50 * s},${-70 * s} L${50 * s},${-70 * s} L${50 * s},0 Z`, roof: `M${-64 * s},${-70 * s} L0,${-124 * s} L${64 * s},${-70 * s}`,
  door: `M${-12 * s},0 L${-12 * s},${-36 * s} L${12 * s},${-36 * s} L${12 * s},0`, win: `M${24 * s},${-54 * s} h${20 * s} v${20 * s} h${-20 * s} Z`, chim: `M${30 * s},${-104 * s} v${-22 * s} h${16 * s} v${40 * s}`,
});
const House: React.FC<{ x: number; y: number; s: number; t: number; a: number; tag: string; tagA: number }> = ({ x, y, s, t, a, tag, tagA }) => {
  const d = hp(s), p = (u: number, v: number) => cl((win(t, a, 1.1) - u) / (v - u));
  return (<g transform={`translate(${x},${y})`}>
    <Draw d={d.body} p={p(0, 0.35)} color={INK} w={3.5} /><Draw d={d.roof} p={p(0.3, 0.62)} color={ORG} w={3.5} /><Draw d={d.door} p={p(0.58, 0.78)} color={INK} w={3} />
    <Draw d={d.win} p={p(0.72, 0.9)} color={INK} w={3} /><Draw d={d.chim} p={p(0.86, 1)} color={INK} w={3} />
    <Txt x={0} y={64} size={40} font={CORM} italic w={600} color={GREEN} op={win(t, tagA, 0.4)}>{tag}</Txt></g>); };

const Lin: React.FC<{ t: number }> = ({ t }) => {
  const Q = (q: string, w: string, n = 0) => at(q, w, n);
  const s1 = cs("q1"), e5 = ce("q5"); const vis = Math.min(win(t, s1 - 0.1, 0.3), 1 - win(t, e5 + 0.05, 0.3)); if (vis <= 0) return null;
  // q1
  const tTake = Q("q1", "Take"), tBig = Q("q1", "bigger"), tHigh = Q("q1", "higher"), tGraph = Q("q1", "Graph"), tSizeL = Q("q1", "size", 0), tPriceL = Q("q1", "price", 1), tConn = Q("q1", "Connect");
  const tF = [Q("q1", "fifty", 0), Q("q1", "fifty", 1), Q("q1", "fifty", 2)];
  const houseFade = 1 - win(t, tGraph - 0.1, 0.5);
  // q2
  const tExt = Q("q2", "Extend"), tB50 = Q("q2", "fifty", 0), tInt = Q("q2", "intercept"), tBl = Q("q2", "b", 0), tRight = Q("q2", "right"), tRise = Q("q2", "rises"), tH100 = Q("q2", "hundred", 0), tSlope = Q("q2", "slope"), tSo = Q("q2", "So"), tHere = Q("q2", "Here");
  const tFour = Q("q2", "four", 0), tFour2 = Q("q2", "four", 1), t450 = Q("q2", "fifty", 2);
  // q3
  const t3But = Q("q3", "But"), tT20 = Q("q3", "twenty"), tT60 = Q("q3", "sixty"), tT30 = Q("q3", "thirty"), tMiss = Q("q3", "miss"), tStr = Q("q3", "straight"), tDraw = Q("q3", "draw"), tClose = Q("q3", "close"), tEst = Q("q3", "estimate"), tAcc = Q("q3", "accurate");
  // q4
  const tMeas = Q("q4", "measure"), tErrs = Q("q4", "errors"), tE = [Q("q4", "thirty"), Q("q4", "ten"), Q("q4", "twenty")], tCan = Q("q4", "cancel"), tSq = Q("q4", "square"), tAvg = Q("q4", "average"), t467 = Q("q4", "sixty"), tMean = Q("q4", "Mean"), tSmall = Q("q4", "Smaller");
  // q5
  const tNow = cs("q5"), tAdj = Q("q5", "adjust"), t104 = Q("q5", "four"), t275 = Q("q5", "seventy"), tGD = Q("q5", "Gradient"), tSmallSteps = Q("q5", "small"), tSeven = Q("q5", "seven"), tPred = Q("q5", "predict"), t289 = Q("q5", "nine"), tReg5 = Q("q5", "regression");
  // line state
  let m = 100, b = 50;
  const jump = win(t, t104, 0.8); const back0 = win(t, tGD, 0.35);
  const gdp = win(t, tSmallSteps, tSeven + 0.4 - tSmallSteps); const idx = Math.round(1000 * (1 - Math.pow(1 - gdp, 2.4)));
  if (t >= tGD && gdp > 0) { m = GDP[idx].m; b = GDP[idx].b; }
  else if (t >= tGD) { m = lerp(104, 100, back0); b = lerp(30, 50, back0); }
  else if (t >= t104) { m = lerp(100, 104, jump); b = lerp(50, 30, jump); }
  const mse = mseOf(m, b);
  const lineShow = t >= tConn;
  // q1 line draw (through the perfect dots), then it is the same line for the whole scene
  const lp1 = win(t, tConn, 1.7);
  const inQ1 = t < tExt - 0.2; const x0draw = inQ1 ? 0.7 : 0;
  const backDash = win(t, tExt, 1.3), fwd = win(t, tFour - 0.2, 0.7);
  const x1 = Math.min(3.35 + fwd * 1.15, 4.5);
  // dots
  const perfOp = t < tT20 - 0.3 ? 1 : lerp(1, 0.28, win(t, tT20 - 0.3, 0.4));
  const real = [tT20, tT60, tT30];
  const pred = SZ.map((x) => m * x + b); const errs = REAL.map((r, i) => r - pred[i]);
  const showErr = t >= tErrs - 0.1; const sqA = win(t, tSq, 0.7);
  const eqA = 1 - win(t, tHere - 0.1, 0.3), eqB = win(t, tHere - 0.1, 0.3) * (1 - win(t, cs("q4") + 0.2, 0.3)), eqC = win(t, cs("q4") + 0.2, 0.3) * (1 - win(t, cs("q5") - 0.1, 0.3)), eqD = win(t, cs("q5") + 0.1, 0.3);
  const pc = (a: number) => win(t, a, 0.25);
  const hudA = win(t, tNow, 0.4);
  const fnl = win(t, tSeven + 0.3, 0.3);
  const lossPts = (() => { const n = Math.min(idx, 1000); let d = ""; for (let i = 0; i <= n; i += 10) { const x = 640 + (i / 1000) * 330, y = 410 - ((GDP[i].loss - 265) / 215) * 110; d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); } return d; })();
  const nx = 2.5, ny = 105 * nx + 26.67;
  return (
    <g opacity={vis}>
      {/* houses */}
      <g opacity={houseFade}>
        <House x={250} y={740} s={0.8} t={t} a={tTake} tag="$" tagA={tTake + 0.9} />
        <House x={540} y={740} s={1.15} t={t} a={tBig - 0.3} tag="$$" tagA={tBig + 0.6} />
        <House x={830} y={740} s={1.6} t={t} a={tBig + 0.5} tag="$$$" tagA={tHigh} />
        <Note t={t} a={tHigh + 0.4} x={540} y={900} size={48} color={ORG} rot={-2}>bigger house, higher price</Note>
      </g>
      <Axes t={t} a={tGraph} fx={PX} fy={PY} xt={[1, 2, 3, 4]} yt={[100, 200, 300, 400, 500]} xl="size" yl="price ($ thousands)" xlA={tSizeL} ylA={tPriceL} xmax={4.6} />
      {/* perfect dots */}
      {SZ.map((x, i) => <g key={"p" + i} opacity={perfOp}><Dot x={PX(x)} y={PY(PERFECT[i])} p={(t - tF[i]) / 0.3} r={12} fill={GREEN} />
        <Txt x={PX(x) - 18} y={PY(PERFECT[i]) - 24} size={30} anchor="end" font={EBG} italic color={SEPIA} op={win(t, tF[i] + 0.2, 0.3) * (t < tExt ? 1 : 0.0 + (t < t3But ? 0.9 : 0))}>({x}, {PERFECT[i]})</Txt></g>)}
      {/* the line */}
      {lineShow && <Draw d={LS(x0draw, x1, m, b)} p={t < tExt ? lp1 : 1} color={ORG} w={6} />}
      {t >= tExt && <Draw d={LS(0, 0.7, 100, 50)} p={backDash} color={ORG} w={5} dash="10 8" />}
      {/* intercept */}
      <Dot x={PX(0)} y={PY(50)} p={(t - tB50) / 0.3} r={13} fill={OLIVE} stroke={INK} sw={2.5} />
      <Note t={t} a={tInt} x={PX(0) + 34} y={PY(50) + 54} anchor="start" size={46} color={GREEN} rot={-2}>b = 50 (intercept)</Note>
      {/* slope step */}
      <Draw d={seg(1, 150, 2, 150, PX, PY)} p={win(t, tRight, 0.5)} color={INK} w={4} /><Txt x={PX(1.5)} y={PY(150) + 38} size={32} italic op={win(t, tRight + 0.3, 0.3)}>1</Txt>
      <Draw d={seg(2, 150, 2, 250, PX, PY)} p={win(t, tRise, 0.6)} color={GREEN} w={4} /><Txt x={PX(2) + 26} y={PY(200) + 10} size={32} italic color={GREEN} anchor="start" op={win(t, tH100, 0.3)}>+100</Txt>
      <Note t={t} a={tSlope} x={PX(2.15)} y={PY(430)} anchor="start" size={46} color={ORG} rot={-3}>slope m = 100 ÷ 1 = 100</Note>
      {/* size four */}
      <Draw d={seg(4, 0, 4, 450, PX, PY)} p={win(t, tFour, 0.5)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, 450, 4, 450, PX, PY)} p={win(t, tFour + 0.4, 0.5)} color={SEPIA} w={3} dash="10 8" />
      <Dot x={PX(4)} y={PY(450)} p={(t - tFour2) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />
      <Note t={t} a={t450} x={PX(4) - 36} y={PY(450) - 42} anchor="end" size={44} color={INK} rot={-3}>exactly 450</Note>
      {/* real dots */}
      {SZ.map((x, i) => <g key={"r" + i}><Dot x={PX(x)} y={PY(REAL[i])} p={(t - real[i]) / 0.3} r={13} fill={GREEN} stroke={INK} sw={2} />
        <Txt x={PX(x) + 22} y={PY(REAL[i]) + 6} size={30} anchor="start" font={EBG} italic color={GREEN} op={win(t, real[i] + 0.2, 0.3) * (1 - win(t, tMeas, 0.3))}>{REAL[i]}</Txt></g>)}
      {/* q3 notes */}
      {t > tStr - 0.2 && t < tDraw && [[1, 120, 2, 260, 330], [2, 260, 3, 330, 0], [1, 120, 3, 330, 0]].map((c, i) => { const m1 = (c[3] - c[1]) / (c[2] - c[0]), b1 = c[1] - m1 * c[0]; const o = win(t, tStr + i * 0.55, 0.25) * (1 - win(t, tStr + i * 0.55 + 0.5, 0.25)); return <path key={i} d={LS(0.5, 3.6, m1, b1)} stroke={SEPIA} strokeWidth={4} strokeDasharray="8 8" opacity={o * 0.9} fill="none" />; })}
      <Note t={t} a={Q("q3", "all")} x={PX(3.6)} y={PY(120)} size={42} color={SEPIA} rot={-3}>no line hits all three</Note>
      <Note t={t} a={tClose} x={PX(2.55)} y={PY(430)} size={42} color={GREEN} rot={-3}>as close as possible</Note>
      <Note t={t} a={tEst} x={PX(3.9)} y={PY(300) + 40} size={44} color={ORG} rot={-4}>best estimate</Note>
      {/* q4 errors */}
      {showErr && SZ.map((x, i) => { const o = win(t, tErrs + i * 0.2, 0.4); return <g key={"e" + i}><path d={seg(x, REAL[i], x, pred[i], PX, PY)} stroke={GOLD} strokeWidth={5} strokeDasharray="8 6" opacity={o} />
        <Txt x={PX(x) - 24} y={PY((REAL[i] + pred[i]) / 2) + 8} size={34} anchor="end" font={EBG} italic color={GOLD} w={500} op={win(t, tE[i], 0.3) * (t < cs("q5") ? 1 : 0.0)}>{errs[i] > 0 ? "+" : "−"}{Math.abs(Math.round(errs[i]))}</Txt>
        {sqA > 0 && t < cs("q5") && <g opacity={sqA}><rect x={PX(x) + 4} y={Math.min(PY(REAL[i]), PY(pred[i]))} width={Math.abs(PY(REAL[i]) - PY(pred[i]))} height={Math.abs(PY(REAL[i]) - PY(pred[i]))} fill={GOLD} fillOpacity={0.28} stroke={GOLD} strokeWidth={2} />
          <text x={PX(x) + 4 + Math.abs(PY(REAL[i]) - PY(pred[i])) + 10} y={Math.min(PY(REAL[i]), PY(pred[i])) + 30} fontSize={30} fontFamily={EBG} fontStyle="italic" fill={GOLD}>{Math.round(errs[i] * errs[i])}</text></g>}</g>; })}
      <Note t={t} a={tCan} x={PX(3.55)} y={PY(180)} size={42} color={SEPIA} rot={-3}>+ and − cancel out</Note>
      <Note t={t} a={tMean} x={PX(3.3)} y={PY(60)} size={44} color={ORG} rot={-3}>Mean Squared Error</Note>
      <Note t={t} a={tSmall} x={PX(3.3)} y={PY(20)} size={40} color={GREEN} rot={-3}>smaller = better fit</Note>
      {/* q5 hud + loss chart */}
      {hudA > 0 && t < Q("q5", "regression") + 4.5 && (<g opacity={hudA}>
        <rect x={196} y={284} width={400} height={150} fill={CARDF} stroke={INK} strokeWidth={2.2} /><rect x={202} y={290} width={388} height={138} fill="none" stroke={SEPIA} strokeWidth={0.9} />
        <text x={222} y={334} fontSize={34} fontFamily={EBG} fill={ORG} fontStyle="italic">m = {m.toFixed(1)}</text>
        <text x={222} y={378} fontSize={34} fontFamily={EBG} fill={GREEN} fontStyle="italic">b = {b.toFixed(1)}</text>
        <text x={222} y={422} fontSize={34} fontFamily={EBG} fill={INK} fontStyle="italic">error = {mse.toFixed(0)}</text>
        {fnl > 0 && <text x={576} y={422} fontSize={30} fontFamily={EBG} fill={GREEN} textAnchor="end" opacity={fnl} fontStyle="italic">best ✓</text>}
        <line x1={640} y1={410} x2={980} y2={410} stroke={INK} strokeWidth={2} /><line x1={640} y1={410} x2={640} y2={290} stroke={INK} strokeWidth={2} />
        <text x={980} y={438} fontSize={24} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="end">steps</text><text x={646} y={284} fontSize={24} fontFamily={EBG} fontStyle="italic" fill={SEPIA}>error</text>
        {gdp > 0 && <path d={lossPts} fill="none" stroke={ORG} strokeWidth={3.5} />}
      </g>)}
      {/* q5 predict */}
      <Draw d={seg(nx, 0, nx, ny, PX, PY)} p={win(t, tPred, 0.5)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, ny, nx, ny, PX, PY)} p={win(t, tPred + 0.4, 0.5)} color={SEPIA} w={3} dash="10 8" />
      <Dot x={PX(nx)} y={PY(ny)} p={(t - (tPred + 0.8)) / 0.3} r={14} fill={ORG} stroke={INK} sw={2.5} />
      <Note t={t} a={t289} x={PX(nx) + 30} y={PY(ny) + 70} anchor="start" size={46} color={GREEN} rot={-3}>≈ 289 thousand</Note>
      <Stamp t={t} a={tReg5 - 0.1} x={800} y={1000} lines={["LINEAR", "REGRESSION"]} />
      {/* equation card */}
      <Card t={t} a={tSo - 0.2}>
        <g opacity={eqA}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(Q("q2", "Y", 1))}>y</tspan><tspan fillOpacity={pc(Q("q2", "equals"))}> = </tspan><tspan fill={ORG} fillOpacity={pc(Q("q2", "m", 1))}>m</tspan>
          <tspan fillOpacity={pc(Q("q2", "X"))}>x</tspan><tspan fillOpacity={pc(Q("q2", "plus", 0))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(Q("q2", "b", 1))}>b</tspan></text></g>
        <g opacity={eqB}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(Q("q2", "price", 1))}>price</tspan><tspan fillOpacity={pc(Q("q2", "is", 1))}> = </tspan><tspan fill={ORG} fillOpacity={pc(Q("q2", "hundred", 1))}>100</tspan>
          <tspan fillOpacity={pc(Q("q2", "times"))}> × size</tspan><tspan fillOpacity={pc(Q("q2", "plus", 1))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(Q("q2", "fifty", 1))}>50</tspan></text></g>
        <g opacity={eqC}><text x={0} y={20} fontSize={46} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(tSq)}>error = (900 + 100 + 400) ÷ 3</tspan><tspan fill={ORG} fillOpacity={pc(t467)}> ≈ 467</tspan></text></g>
        <g opacity={eqD}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          price = <tspan fill={ORG}>{m.toFixed(0)}</tspan> × size + <tspan fill={GREEN}>{b.toFixed(0)}</tspan></text></g>
      </Card>
    </g>); };
// scene headings and captions for the group
const LinHeads: React.FC<{ t: number }> = ({ t }) => (<g>
  <Scene id="q1" t={t}><Head id="q1" t={t} fig="PLATE I · HOUSES AND PRICES" title="Linear Regression" /><FigCap id="q1" t={t}>Fig. 1. Bigger houses cost more, so the dots follow a line.</FigCap></Scene>
  <Scene id="q2" t={t}><Head id="q2" t={t} fig="PLATE II · THE EQUATION OF A LINE" title="Intercept and Slope" /><FigCap id="q2" t={t}>Fig. 2. Every straight line is described by m and b.</FigCap></Scene>
  <Scene id="q3" t={t}><Head id="q3" t={t} fig="PLATE III · REAL DATA IS MESSY" title="The Best Estimate" /><FigCap id="q3" t={t}>Fig. 3. No single line can pass through every price.</FigCap></Scene>
  <Scene id="q4" t={t}><Head id="q4" t={t} fig="PLATE IV · HOW WRONG IS THE LINE?" title="Measuring the Error" /><FigCap id="q4" t={t}>Fig. 4. Squared errors never cancel; their mean is the score.</FigCap></Scene>
  <Scene id="q5" t={t}><Head id="q5" t={t} fig="PLATE V · LEARNING" title="Gradient Descent" /><FigCap id="q5" t={t}>Fig. 5. Small steps lower the error until the line fits best.</FigCap></Scene></g>);

// sound cues for the group
cue(at("q1", "Take"), "pop"); cue(at("q1", "bigger", 0, 0.4), "pop2"); cue(at("q1", "bigger", 0, -0.4), "pop"); cue(at("q1", "higher"), "pop3");
cue(at("q1", "Graph"), "swish"); cue(at("q1", "size", 0), "click"); cue(at("q1", "price", 1), "click");
for (let i = 0; i < 3; i++) cue(at("q1", "fifty", i), "pop2"); cue(at("q1", "Connect"), "swish"); cue(at("q1", "perfectly"), "snap");
cue(at("q2", "Extend"), "swish"); cue(at("q2", "fifty", 0), "snap"); cue(at("q2", "intercept"), "pop"); cue(at("q2", "right"), "swish"); cue(at("q2", "rises"), "swish");
cue(at("q2", "slope"), "pop"); cue(at("q2", "So"), "pop2"); cue(at("q2", "Y", 1), "click"); cue(at("q2", "m", 1), "click"); cue(at("q2", "b", 1), "click");
cue(at("q2", "Here"), "pop"); cue(at("q2", "hundred", 1), "click"); cue(at("q2", "fifty", 1), "click");
cue(at("q2", "four", 0), "swish"); cue(at("q2", "four", 1), "pop2"); cue(at("q2", "fifty", 2), "snap"); cue(at("q2", "fifty", 2, -0.05), "impact");
cue(at("q3", "twenty"), "pop2"); cue(at("q3", "sixty"), "pop2"); cue(at("q3", "thirty"), "pop2"); cue(at("q3", "miss"), "tick");
cue(at("q3", "straight"), "swish"); cue(at("q3", "straight", 0, -0.55), "swish"); cue(at("q3", "draw"), "snap"); cue(at("q3", "close"), "pop"); cue(at("q3", "estimate"), "pop3");
cue(at("q4", "errors"), "swish"); cue(at("q4", "thirty"), "click"); cue(at("q4", "ten"), "click"); cue(at("q4", "twenty"), "click"); cue(at("q4", "cancel"), "pop");
cue(at("q4", "square"), "snap"); cue(at("q4", "average"), "pop2"); cue(at("q4", "sixty"), "impact"); cue(at("q4", "Mean"), "pop3");
cue(at("q5", "Now", 0, 0), "pop"); cue(at("q5", "four"), "swish"); cue(at("q5", "seventy"), "click"); cue(at("q5", "Gradient"), "swish");
for (let k = 0; k < 8; k++) cue(at("q5", "small") + k * 0.65, "tick"); cue(at("q5", "seven", 0, 0.1), "snap"); cue(at("q5", "predict"), "swish");
cue(at("q5", "nine"), "snap"); cue(at("q5", "regression", 0, 0.3), "confirm");
