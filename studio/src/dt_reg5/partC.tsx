// ================= SCENE 3: multiple linear regression =================
const P3 = (() => { const r = rng(9); const pts = Array.from({ length: 9 }, (_, i) => { const x = 0.6 + (i % 5) * 0.95, z = 0.4 + ((i * 7) % 9) * 0.28; return { x, z, y: 1.5 * x + 0.7 * z + 1.2 + (r() - 0.5) * 1.1 }; }); return pts; })();
const S6: React.FC<{ t: number }> = ({ t }) => {
  const id = "q6"; const T = (w: string, n = 0) => at(id, w, n);
  const tBed = T("bedrooms"), tLoc = T("input"), tAge = T("age"), tW = T("weight"), tPlane = T("plane"), tHi = T("inputs"), tReg = T("regression");
  const f = win(t, tBed - 0.2, 1.7);
  const P = (x: number, y: number, z: number): [number, number] => [GX(x) + z * 40 * f, GY(y) - z * 26 * f];
  const pl = (x: number, z: number) => 1.5 * x + 0.7 * z + 1.2;
  const c = (x: number, z: number) => P(x, pl(x, z), z).map((v) => v.toFixed(1)).join(",");
  const fill = win(t, tPlane, 0.6), mesh = win(t, tPlane - 1.0, 1.0);
  const zTip = P(0, 0, 3.6);
  const eq1 = 1 - win(t, tHi - 0.1, 0.3);
  const sub = (s: string) => <tspan fontSize={36} dy={12}>{s}</tspan>;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE VI · FROM A LINE TO A PLANE" title="Multiple Linear Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" xt={[1, 2, 3, 4, 5]} yt={[2, 4, 6, 8, 10, 12]} />
      {/* z axis */}
      {f > 0.02 && <g opacity={f}><path d={`M${P(0, 0, 0)} L${zTip}`} stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
        <Txt x={zTip[0] + 14} y={zTip[1] + 6} size={34} font={MATH} italic anchor="start">bedrooms</Txt></g>}
      {/* plane */}
      <polygon points={`${c(0, 0)} ${c(5, 0)} ${c(5, 3)} ${c(0, 3)}`} fill={GOLD} opacity={0.32 * fill} />
      {mesh > 0 && <g opacity={mesh} stroke={GREEN} strokeWidth={2.5} fill="none">
        {[0, 1, 2, 3, 4, 5].map((x) => <path key={"a" + x} d={`M${c(x, 0)} L${c(x, 3)}`} />)}
        {[0, 1, 2, 3].map((z) => <path key={"b" + z} d={`M${c(0, z)} L${c(5, z)}`} />)}</g>}
      <path d={`M${c(0, 0)} L${c(5, 0)} L${c(5, 3)} L${c(0, 3)} Z`} fill="none" stroke={GREEN} strokeWidth={5} opacity={mesh} strokeLinejoin="round" />
      <Draw d={seg(0, 1.2, 5, 8.7)} p={1} color={ORG} w={7} op={1 - mesh} />
      {P3.map((q, i) => { const [px, py] = P(q.x, q.y, q.z), [bx, by] = P(q.x, pl(q.x, q.z), q.z); const a = (t - (tPlane + 0.2 + i * 0.12)) / 0.3;
        return a <= 0 ? null : <g key={i}><path d={`M${bx},${by} L${px},${py}`} stroke={GREY} strokeWidth={3} strokeDasharray="6 6" /><Dot x={px} y={py} p={a} r={11} fill={GREEN} /></g>; })}
      {f < 0.02 && P2.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P2.ys[i])} p={1} r={13} fill={GREEN} />)}
      {/* extra inputs */}
      <Note t={t} a={tLoc} x={640} y={940} anchor="start" size={44} color={GREEN} rot={-4}>+ location</Note>
      <Note t={t} a={tAge} x={640} y={995} anchor="start" size={44} color={GREEN} rot={-4}>+ age</Note>
      <Note t={t} a={tHi} x={600} y={1050} anchor="start" size={44} color={ORG} rot={-3}>+ more → 4D, 5D …</Note>
      <Card t={t} a={tW - 0.3} w={900}>
        <g opacity={eq1}><text x={0} y={20} fontSize={54} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={win(t, tHi - 0.1, 0.3)}><text x={0} y={20} fontSize={50} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + … + </tspan><tspan fill={ORG}>w{sub("n")}</tspan>x{sub("n")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
      </Card>
      <Stamp t={t} a={tReg - 0.1} x={800} y={835} lines={["MULTIPLE LINEAR", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 6. Each input gets its own weight, so the line grows into a plane.</FigCap>
    </Scene>); };



// ================= SCENE 4: polynomial regression =================
const P4 = (() => { const r = rng(21); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 11; i++) { const x = 0.3 + i * 0.5; xs.push(x); ys.push(Math.max(0.5, Math.min(11.6, 11 * (1 - Math.exp(-1.0 * x)) + (r() - 0.5) * 1.1))); }
  const c1 = polyfit(xs, ys, 1), c3 = polyfit(xs, ys, 3); return { xs, ys, c1: [...c1, 0, 0], c3 }; })();
const S7: React.FC<{ t: number }> = ({ t }) => {
  const id = "q7"; const T = (w: string, n = 0) => at(id, w, n);
  const tJump = T("rise"), tLvl = T("slow"), tLine = T("line"), tCan = T("follow"), tSq = T("squared"), tCu = T("cubed"), tCur = T("bend"), tReg = T("regression");
  const mp = win(t, tCu + 0.1, 1.3); const co = P4.c1.map((v, i) => lerp(v, P4.c3[i], mp)); const f = (x: number) => peval(co, x);
  const sup = (s: string) => <tspan fontSize={34} dy={-20}>{s}</tspan>;
  const pc = (a: number) => win(t, a, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE VII · WHEN THE PATTERN BENDS" title="Polynomial Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" />
      {P4.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P4.ys[i])} p={(t - (cs(id) + 0.4 + i * 0.1)) / 0.3} r={13} fill={GREEN} />)}
      <Note t={t} a={tJump} x={GX(0.9) + 40} y={GY(3.2)} anchor="start" size={42} color={GREEN} rot={-8}>jumps</Note>
      <Note t={t} a={tLvl} x={GX(3.6)} y={GY(12.1)} size={42} color={GREEN} rot={-2}>then levels off</Note>
      {t > tCan - 0.2 && P4.xs.map((x, i) => <path key={i} d={seg(x, P4.ys[i], x, f(x))} stroke={GOLD} strokeWidth={5} strokeDasharray="9 7" fill="none" opacity={win(t, tCan + i * 0.04, 0.4)} />)}
      <Draw d={curve(f, 0, 6, 90)} p={win(t, tLine - 0.3, 0.7)} color={ORG} w={8} />
      <Txt x={GX(5.4)} y={GY(5.5)} size={62} font={MATH} color={ORG} op={win(t, tCan, 0.3) * (1 - mp)} w={700}>✗</Txt>
      <Txt x={GX(5.4)} y={GY(5.5)} size={62} font={MATH} color={GREEN} op={mp} w={700}>✓</Txt>
      <Card t={t} a={tLine} w={960}>
        <text x={-440} y={20} fontSize={54} fontFamily={MATH} fontStyle="italic" fill={INK}>
          <tspan fillOpacity={1}>y = </tspan><tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>1</tspan><tspan dy={-12}>x</tspan>
          <tspan fillOpacity={pc(T("terms"))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T("terms"))}>b</tspan>
          <tspan fillOpacity={pc(tSq)}> + <tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>2</tspan><tspan dy={-12}>x</tspan>{sup("2")}</tspan>
          <tspan fillOpacity={pc(tCu)}><tspan dy={20}> + </tspan><tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>3</tspan><tspan dy={-12}>x</tspan>{sup("3")}</tspan></text>
      </Card>
      <Stamp t={t} a={tReg - 0.1} x={780} y={960} lines={["POLYNOMIAL", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 7. Extra terms like x² and x³ let the straight line bend.</FigCap>
    </Scene>); };



// ================= SCENE 5: overfitting, ridge, lasso =================
const P5 = (() => {
  const r = rng(33); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 9; i++) { const x = 0.5 + i * 0.65; xs.push(x); ys.push(Math.max(0.8, Math.min(8.4, 1.5 + 1.4 * x - 0.14 * x * x + (r() - 0.5) * 2.6))); }
  const sp = spline(xs, ys), pf = polyfit(xs, ys, 2);
  const rr = rng(12), n = 30, X: number[][] = [], y: number[] = [];
  for (let i = 0; i < n; i++) { const z = [gauss(rr), gauss(rr), gauss(rr), gauss(rr)]; X.push([z[0], z[0] + 0.12 * gauss(rr), z[1], z[1] + 0.12 * gauss(rr), z[2], z[3]]); y.push(3 * z[0] + 2 * z[1] + 0.6 * gauss(rr)); }
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length; const cm = X[0].map((_, j) => mean(X.map((q) => q[j]))); const Xc = X.map((q) => q.map((v, j) => v - cm[j])); const yc = y.map((v) => v - mean(y));
  return { xs, ys, sp, pf, ols: olsRidge(Xc, yc, 1e-6), ridge: olsRidge(Xc, yc, 25), las: lasso(Xc, yc, 40) };
})();
const fy5 = (y: number) => 790 - 36 * y;
const S8: React.FC<{ t: number }> = ({ t }) => {
  const id = "q8"; const T = (w: string, n = 0) => at(id, w, n);
  const tFlex = T("flexibility"), tNoise = T("noise"), tOver = T("overfitting"), tRidge = T("Ridge"), tShr = T("shrinks"), tLasso = T("Lasso"), tZero = T("zero"), tRem = T("removing"), tCalm = T("shrinks");
  const sm1 = win(t, tCalm - 0.2, 1.3);
  const f = (x: number) => lerp(P5.sp(x), peval(P5.pf, x), sm1);
  const rp = win(t, T("weights", 0) - 0.2, 1.0), lp = win(t, T("push") - 0.3, 1.2);
  const val = (i: number) => lerp(lerp(P5.ols[i], P5.ridge[i], rp), P5.las[i], lp);
  const zero = (i: number) => Math.abs(P5.las[i]) < 1e-9; const snap = win(t, tZero, 0.3);
  const base = 1035, sc = 30; const bx = (i: number) => 270 + i * 108;
  const phase = t < tRidge - 0.2 ? "NO PENALTY" : t < tLasso - 0.2 ? "RIDGE  (L2)" : "LASSO  (L1)";
  const barCol = t < tRidge - 0.2 ? GOLD : t < tLasso - 0.2 ? ORG : GREEN;
  const bars = win(t, tRidge - 1.3, 0.5);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE VIII · TAMING THE CURVE" title="Overfitting: Ridge & Lasso" />
      <Axes t={t} a={cs(id)} fast fy={fy5} xt={[]} yt={[2, 4, 6, 8]} />
      <Draw d={curve(f, 0.5, 5.7, 120, GX, fy5)} p={win(t, tFlex, 1.0)} color={ORG} w={7} />
      {P5.xs.map((x, i) => <Dot key={i} x={GX(x)} y={fy5(P5.ys[i])} p={(t - (cs(id) + 0.3 + i * 0.1)) / 0.3} r={11} fill={GREEN} />)}
      <Note t={t} a={tNoise} x={GX(3.4)} y={fy5(9.2)} size={42} color={GREEN} rot={-3}>it learns the noise</Note>
      <Stamp t={t} a={tOver - 0.1} x={330} y={520} lines={["OVERFITTING"]} />
      {/* weights panel */}
      <g opacity={bars}>
        <Txt x={540} y={872} size={26} ls={3} color={barCol} w={600}>WEIGHTS · {phase}</Txt>
        <line x1={190} y1={base} x2={890} y2={base} stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3, 4, 5].map((i) => { const v = val(i), h = v * sc, z = zero(i) && lp > 0.98; const col = z ? GREY : barCol; const yT = h >= 0 ? base - h : base;
          return (<g key={i}>
            <rect x={bx(i) - 28} y={yT} width={56} height={Math.max(2, Math.abs(h))} fill={col} stroke={INK} strokeWidth={2.5} opacity={z ? 0.5 : 0.95} />
            <text x={bx(i)} y={h >= 0 ? base - h - 12 : base - h + 34} fontSize={26} fontFamily={MONO} fontWeight={600} textAnchor="middle" fill={z ? ORG : INK}>{z ? "0.00" : v.toFixed(2)}</text>
            <text x={bx(i)} y={1128} fontSize={34} fontFamily={MATH} fontStyle="italic" textAnchor="middle" fill={INK} opacity={z ? 1 - 0.6 * snap : 1}>w<tspan fontSize={22} dy={8}>{i + 1}</tspan></text>
            {z && snap > 0 && <path d={`M${bx(i) - 22},1104 L${bx(i) + 22},1138 M${bx(i) + 22},1104 L${bx(i) - 22},1138`} stroke={ORG} strokeWidth={4} opacity={win(t, tRem, 0.4)} strokeLinecap="round" />}
          </g>); })}
      </g>
      <Card t={t} a={tRidge} w={820}>
        <g opacity={1 - win(t, tLasso - 0.1, 0.3)}><text x={0} y={18} fontSize={44} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">loss + <tspan fill={ORG}>λ</tspan> · Σ w<tspan fontSize={30} dy={-18}>2</tspan></text></g>
        <g opacity={win(t, tLasso - 0.1, 0.3)}><text x={0} y={18} fontSize={44} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">loss + <tspan fill={GREEN}>λ</tspan> · Σ |w|</text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 8. Ridge shrinks weights; lasso can push them to exactly zero.</FigCap>
    </Scene>); };




// ================= SCENE 6: logistic regression =================
const fy6 = (y: number) => 1090 - 600 * y;
const sig = (x: number) => 1 / (1 + Math.exp(-(x - 3) * 1.6));
const NOT = [0.4, 0.9, 1.3, 1.8, 2.2, 2.6], SPAM = [3.4, 3.8, 4.3, 4.7, 5.2, 5.6];
const S9: React.FC<{ t: number }> = ({ t }) => {
  const id = "q9"; const T = (w: string, n = 0) => at(id, w, n);
  const tEmail = T("sell"), tSpam = T("sell"), tW = T("weighted"), tS = T("sshaped"), tSig = T("sigmoid"), tRes = T("between"), tProb = T("stay"), tZero = T("zero"), tOne = T("one");
  const probe = win(t, tRes, 0.9); const px = lerp(1.2, 4.0, probe);
  const tw = win(t, tSig - 0.1, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE IX · FROM NUMBERS TO ODDS" title="Logistic Regression" />
      <Axes t={t} a={cs(id)} fast fy={fy6} xt={[]} yt={[0.5, 1]} ytxt={(v) => String(v)} xl="weighted sum" yl="probability" />
      <Txt x={GX(0) - 22} y={fy6(0) + 9} size={26} anchor="end" color={INK} op={1 + 0 * win(t, tZero, 0.3)}>0</Txt>
      {/* highlight 0 and 1 */}
      <circle cx={GX(0)} cy={fy6(0)} r={24 * (1 - win(t, tZero + 0.5, 0.4)) + 0.01} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tZero, 0.2) * (1 - win(t, tZero + 0.6, 0.3))} />
      <circle cx={GX(0)} cy={fy6(1)} r={24} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tOne, 0.2) * (1 - win(t, tOne + 0.8, 0.3))} />
      {NOT.map((x, i) => <Dot key={"n" + i} x={GX(x)} y={fy6(0)} p={(t - (tEmail + i * 0.1)) / 0.3} r={13} fill={PAPER} stroke={GREEN} sw={5} />)}
      {SPAM.map((x, i) => <Dot key={"s" + i} x={GX(x)} y={fy6(1)} p={(t - (tEmail + 0.2 + i * 0.1)) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />)}
      <Note t={t} a={tSpam} x={GX(4.6)} y={fy6(1) - 40} size={44} color={ORG} rot={-3}>sells</Note>
      <Note t={t} a={tSpam + 0.2} x={GX(1.0)} y={fy6(0) - 110} size={44} color={GREEN} rot={-3}>doesn't sell</Note>
      <Draw d={curve(sig, 0, 6.2, 120, GX, fy6)} p={win(t, tS, 1.6)} color={ORG} w={8} />
      <Note t={t} a={tSig} x={GX(1.2)} y={fy6(0.55)} size={46} color={INK} rot={-5}>sigmoid</Note>
      {/* threshold */}
      <Draw d={seg(0, 0.5, 6.2, 0.5, GX, fy6)} p={win(t, tProb, 0.7)} color={GREY} w={3.5} dash="12 9" />
      <Note t={t} a={tProb + 0.4} x={GX(6.1)} y={fy6(0.5) + 46} anchor="end" size={40} color={GREEN} rot={-2}>threshold 0.5</Note>
      {probe > 0 && probe < 1.01 && <g opacity={win(t, tRes, 0.2)}><Dot x={GX(px)} y={fy6(sig(px))} p={1} r={13} fill={GREEN} /><Txt x={GX(px) + 24} y={fy6(sig(px)) - 20} size={28} anchor="start" w={600}>p = {sig(px).toFixed(2)}</Txt></g>}
      <Card t={t} a={tW - 0.1} w={860}>
        <g opacity={1 - tw}><text x={0} y={20} fontSize={56} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle"><tspan fill={GREEN}>z</tspan> = <tspan fill={ORG}>w</tspan>x + <tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={tw}><text x={0} y={20} fontSize={52} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">p = 1 / (1 + e<tspan fontSize={34} dy={-22}>-z</tspan><tspan dy={22}>)</tspan></text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 9. The S-shaped curve squeezes any number into a probability from 0 to 1.</FigCap>
    </Scene>); };



// ================= SCENE 7: trees and forests =================
const Leaf: React.FC<{ x: number; y: number; p: number; label: string; hot?: boolean }> = ({ x, y, p, label, hot }) => {
  const s = back(p); if (s <= 0) return null;
  return (<g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0,-44 C52,-38 52,38 0,48 C-52,38 -52,-38 0,-44 Z" fill={GREEN} stroke={INK} strokeWidth={3} />
    <path d="M0,-34 L0,40" stroke={PAPER} strokeWidth={1.8} opacity={0.6} />
    <text x={0} y={9} fontSize={28} fontFamily={MONO} fontWeight={600} fill={PAPER2} textAnchor="middle">{label}</text>
    {hot && <path d="M0,-44 C52,-38 52,38 0,48 C-52,38 -52,-38 0,-44 Z" fill="none" stroke={ORG} strokeWidth={6} />}
  </g>); };
const QBox: React.FC<{ x: number; y: number; p: number; label: string }> = ({ x, y, p, label }) => {
  const s = back(p); if (s <= 0) return null;
  return (<g transform={`translate(${x},${y}) scale(${s})`}><rect x={-140} y={-38} width={280} height={76} fill={PAPER2} stroke={INK} strokeWidth={3} />
    <rect x={-132} y={-30} width={264} height={60} fill="none" stroke={INK} strokeWidth={1} opacity={0.5} />
    <text x={0} y={10} fontSize={30} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle">{label}</text></g>); };
const FOREST = [{ v: 232 }, { v: 245 }, { v: 228 }, { v: 251 }, { v: 239 }]; const FMEAN = Math.round(FOREST.reduce((s, q) => s + q.v, 0) / FOREST.length);
const MiniTree: React.FC<{ cx: number; y0: number; p: number; v: number; hot: number }> = ({ cx, y0, p, v, hot }) => {
  if (p <= 0) return null; const o = cl(p * 2);
  const nodes: [number, number][] = [[cx, y0], [cx - 46, y0 + 70], [cx + 46, y0 + 70], [cx - 80, y0 + 140], [cx - 14, y0 + 140]];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4]];
  return (<g opacity={o}>
    {edges.map(([a, b], i) => <path key={i} d={`M${nodes[a][0]},${nodes[a][1]} L${nodes[b][0]},${nodes[b][1]}`} stroke={INK} strokeWidth={3} />)}
    {nodes.slice(0, 3).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} />)}
    {[nodes[2], nodes[3], nodes[4]].map(([x, y], i) => <path key={"l" + i} transform={`translate(${x},${y + 8})`} d="M0,-14 C16,-12 16,12 0,16 C-16,12 -16,-12 0,-14 Z" fill={i === 2 ? (hot > 0 ? ORG : GREEN) : GREEN} stroke={INK} strokeWidth={2} />)}
    <text x={cx - 14} y={y0 + 200} fontSize={28} fontFamily={MONO} fontWeight={600} fill={ORG} textAnchor="middle" opacity={hot}>${v}k</text>
  </g>); };
const S10: React.FC<{ t: number }> = ({ t }) => {
  const id = "q10"; const T = (w: string, n = 0) => at(id, w, n);
  const tTree = T("tree", 0), tSplit = T("asks"), tQ = T("questions"), tBig = T("bigger"), tEach = T("Each"), tGroup = T("branch"), tPred = T("prediction"), tForest = T("forest"), tMany = T("forest"), tAvg = T("averages"), tSteady = T("trees");
  const treeO = 1 - win(t, tForest - 0.25, 0.3);
  const P = (a: number) => (t - a) / 0.35;
  const trav = win(t, tEach, 1.3); // marker travels root -> left -> leaf
  const mx = trav < 0.5 ? lerp(540, 300, trav * 2) : lerp(300, 170, (trav - 0.5) * 2), my = trav < 0.5 ? lerp(585, 682, trav * 2) : lerp(682, 900, (trav - 0.5) * 2);
  const fa = (i: number) => (t - (tMany + 0.1 + i * 0.15)) / 0.4;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE X · TREES AND FORESTS" title="Decision Trees & Forests" />
      <g opacity={treeO}>
        {[[540, 540, 300, 720], [540, 540, 780, 920], [300, 720, 170, 920], [300, 720, 430, 920]].map(([x0, y0, x1, y1], i) => <Draw key={i} d={`M${x0},${y0 + 38} C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2 - 40} ${x1},${y1 - (i === 1 ? 50 : i > 1 ? 48 : 38)}`} p={win(t, [tSplit, tSplit + 0.2, tBig + 0.4, tBig + 0.6][i], 0.5)} color={INK} w={4} />)}
        <QBox x={540} y={540} p={P(tSplit)} label="size > 3 ?" />
        <QBox x={300} y={720} p={P(tBig + 0.3)} label="bedrooms > 2 ?" />
        <Note t={t} a={tQ} x={420} y={600} size={36} color={ORG} rot={-8}>no</Note><Note t={t} a={tQ} x={690} y={600} size={36} color={GREEN} rot={8}>yes</Note>
        <Leaf x={780} y={940} p={P(tGroup - 0.6)} label="$410k" /><Leaf x={170} y={940} p={P(tGroup - 0.3)} label="$180k" hot={t > tPred} /><Leaf x={430} y={940} p={P(tGroup)} label="$260k" />
        <Note t={t} a={tGroup} x={300} y={810} size={34} color={ORG} rot={-8}>no</Note><Note t={t} a={tGroup} x={450} y={810} size={34} color={GREEN} rot={8}>yes</Note>
        {trav > 0 && trav < 1 && <circle cx={mx} cy={my} r={16} fill={ORG} stroke={INK} strokeWidth={3} />}
        <Note t={t} a={tPred} x={170} y={1040} size={40} color={ORG} rot={-3}>prediction = $180k</Note>
      </g>
      {/* forest */}
      {FOREST.map((q, i) => <MiniTree key={i} cx={190 + i * 175} y0={520} p={fa(i)} v={q.v} hot={win(t, tMany + 0.5 + i * 0.15, 0.4)} />)}
      {FOREST.map((q, i) => <Draw key={"a" + i} d={`M${176 + i * 175},760 C${176 + i * 175},840 540,830 540,890`} p={win(t, tAvg + i * 0.1, 0.6)} color={GREY} w={3} dash="9 7" />)}
      {t > tAvg - 0.1 && (<g transform={`translate(540,940) scale(${back((t - tAvg - 0.4) / 0.4)})`}><rect x={-230} y={-48} width={460} height={96} fill={PAPER2} stroke={INK} strokeWidth={3} />
        <text x={0} y={12} fontSize={36} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle">average = <tspan fill={ORG}>${FMEAN}k</tspan></text></g>)}
      <Note t={t} a={tSteady} x={540} y={1070} size={44} color={GREEN} rot={-3}>average of many trees</Note>
      <FigCap id={id} t={t}>Fig. 10. A forest averages many trees, so one odd tree matters less.</FigCap>
    </Scene>); };




