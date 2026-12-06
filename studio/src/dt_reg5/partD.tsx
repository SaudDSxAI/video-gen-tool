const Mini: React.FC<{ k: number }> = ({ k }) => {
  const st = { fill: "none", stroke: INK, strokeWidth: 3.5, strokeLinecap: "round" as const };
  if (k === 0) return <g><path d="M-120,50 L120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-90, 40], [-50, 0], [-10, 20], [30, -30], [70, -10], [100, -50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 1) return <g><polygon points="-110,40 70,20 120,-30 -60,-10" fill={GOLD} opacity={0.4} stroke={GREEN} strokeWidth={3.5} />{[[-60, 10], [0, -20], [60, -5], [20, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 2) return <g><path d="M-120,40 C-60,-60 20,-60 120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-100, 20], [-60, -20], [-10, -40], [40, -50], [90, -52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 3) return <g>{[[-90, 40, GOLD], [-45, 20, ORG], [0, 36, ORG], [45, 0, GREEN], [90, 0, GREEN]].map(([x, h, c], i) => <rect key={i} x={(x as number) - 14} y={50 - (h as number) * 1.3 - (i > 2 ? 0 : 0)} width={28} height={(h as number) * 1.3} fill={c as string} stroke={INK} strokeWidth={2.5} opacity={i > 2 ? 0.3 : 1} />)}<path d="M-120,50 L120,50" {...st} /></g>;
  if (k === 4) return <g><path d={Array.from({ length: 50 }, (_, i) => { const x = -120 + i * 4.9; const y = 40 - 90 / (1 + Math.exp(-(x / 22))); return (i ? "L" : "M") + x + "," + y; }).join("")} {...st} stroke={ORG} strokeWidth={5} /><path d="M-120,-5 L120,-5" {...st} strokeDasharray="8 7" strokeWidth={2} /></g>;
  return <g><path d="M0,-50 L-50,0 M0,-50 L50,0 M-50,0 L-80,40 M-50,0 L-20,40" {...st} /><circle cx={0} cy={-50} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} /><circle cx={-50} cy={0} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} />{[[50, 0], [-80, 40], [-20, 40]].map(([x, y], i) => <path key={i} transform={`translate(${x},${y})`} d="M0,-14 C16,-12 16,12 0,16 C-16,12 -16,-12 0,-14 Z" fill={GREEN} stroke={INK} strokeWidth={2} />)}</g>;
};

const CARDS = ["line", "plane", "curve", "ridge · lasso", "sigmoid", "trees"];
const S11: React.FC<{ t: number }> = ({ t }) => {
  const id = "q11"; const T = (w: string, n = 0) => at(id, w, n);
  const tFrom = T("From"), tLearn = T("learn"), tPast = T("past"), tPred = T("predict"), tFut = T("future");
  return (
    <Scene id={id} t={t} last>
      <Head id={id} t={t} fig="PLATE XI · THE WHOLE FAMILY" title="One Goal, Many Models" />
      {CARDS.map((c, i) => { const col = i % 2, row = Math.floor(i / 2); const x = 100 + col * 480, y = 330 + row * 250; const p = back((t - (tFrom + 0.1 + i * 0.28)) / 0.4);
        const hi = win(t, tLearn + i * 0.12, 0.25) * (1 - win(t, tLearn + i * 0.12 + 0.35, 0.3));
        return p <= 0 ? null : (<g key={i} transform={`translate(${x + 200},${y + 100}) scale(${p})`}>
          <rect x={-200} y={-100} width={400} height={214} fill={CARDF} stroke={hi > 0.3 ? ORG : INK} strokeWidth={hi > 0.3 ? 4.5 : 2.5} />
          <rect x={-193} y={-93} width={386} height={200} fill="none" stroke={SEPIA} strokeWidth={0.9} opacity={0.7} />
          <g transform="translate(0,-10)"><Mini k={i} /></g>
          <text x={0} y={98} fontSize={26} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="middle" letterSpacing={1}>{c}</text></g>); })}
      <Note t={t} a={tPast} x={230} y={1130} size={50} color={GREEN} rot={-3}>past data</Note>
      <Draw d="M330,1118 C380,1100 430,1100 480,1118" p={win(t, tLearn + 0.3, 0.5)} color={SEPIA} w={3} />
      <Note t={t} a={tLearn + 0.4} x={560} y={1130} size={50} color={ORG} rot={-3}>learn</Note>
      <Draw d="M650,1118 C700,1100 750,1100 800,1118" p={win(t, tPred - 0.2, 0.5)} color={SEPIA} w={3} />
      <Note t={t} a={tPred} x={880} y={1130} size={50} color={GREEN} rot={-3}>predict</Note>
      <FigCap id={id} t={t}>Fig. 11. Every model learns from past data to predict something new.</FigCap>
    </Scene>); };
cue(at("q11", "From"), "swish"); for (let i = 0; i < 6; i++) cue(at("q11", "From") + 0.1 + i * 0.28 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("q11", "past"), "pop3"); cue(at("q11", "learn"), "click"); cue(at("q11", "predict"), "pop2"); cue(at("q11", "future"), "snap"); cue(at("q11", "future", 0, -0.05), "impact");

// sounds for q6 to q10
cue(at("q6", "bedrooms"), "swish"); cue(at("q6", "input"), "pop"); cue(at("q6", "age"), "pop2"); cue(at("q6", "weight"), "click"); cue(at("q6", "inputs"), "pop3");
cue(at("q6", "plane", 0, 1.0), "swish"); cue(at("q6", "plane"), "snap"); cue(at("q6", "regression", 0, 0.3), "confirm");
cue(at("q7", "rise"), "pop"); cue(at("q7", "slow"), "pop2"); cue(at("q7", "line"), "swish"); cue(at("q7", "follow"), "snap"); cue(at("q7", "squared"), "click"); cue(at("q7", "cubed"), "click");
cue(at("q7", "bend", 0, 0.1), "swish"); cue(at("q7", "bend"), "snap"); cue(at("q7", "regression", 0, 0.3), "confirm");
cue(at("q8", "flexibility"), "swish"); cue(at("q8", "noise"), "pop"); cue(at("q8", "overfitting", 0, 0.3), "confirm"); cue(at("q8", "Ridge", 0, 1.3), "pop2");
cue(at("q8", "shrinks"), "swish"); cue(at("q8", "weights", 0), "click"); cue(at("q8", "Lasso"), "click"); cue(at("q8", "push"), "swish"); cue(at("q8", "zero"), "snap"); cue(at("q8", "zero", 0, 0.05), "impact"); cue(at("q8", "removing"), "snap");
cue(at("q9", "sell"), "pop"); cue(at("q9", "sell", 0, -0.35), "pop2"); cue(at("q9", "weighted"), "click"); cue(at("q9", "sshaped"), "swish"); cue(at("q9", "sigmoid"), "snap");
cue(at("q9", "between"), "pop2"); cue(at("q9", "stay"), "pop"); cue(at("q9", "zero"), "click"); cue(at("q9", "one"), "click");
cue(at("q10", "asks"), "pop"); cue(at("q10", "questions"), "pop2"); cue(at("q10", "bigger"), "click"); cue(at("q10", "branch", 0, 0.6), "pop"); cue(at("q10", "branch"), "pop2");
cue(at("q10", "Each"), "swish"); cue(at("q10", "prediction"), "snap"); cue(at("q10", "forest"), "pop"); for (let i = 1; i < 5; i++) cue(at("q10", "forest") + 0.1 + i * 0.15 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("q10", "averages"), "swish"); cue(at("q10", "averages", 0, -0.4), "snap"); cue(at("q10", "trees"), "click");

// ================= MAIN =================
export const Reg5Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg5"));
  React.useEffect(() => {
    const f = (fam: string, file: string, weight: string, style = "normal") => new FontFace(fam, `url(${staticFile(`dt_reg5/fonts/${file}`)}) format("woff2")`, { weight, style });
    Promise.all([f(CORM, "cormorant-garamond-latin-500-italic.woff2", "500", "italic"), f(CORM, "cormorant-garamond-latin-600-italic.woff2", "600", "italic"),
      f(EBG, "eb-garamond-latin-400-normal.woff2", "400"), f(EBG, "eb-garamond-latin-500-normal.woff2", "500"), f(EBG, "eb-garamond-latin-400-italic.woff2", "400", "italic"), f(EBG, "eb-garamond-latin-400-italic.woff2", "500", "italic"),
      f(HAND, "caveat-latin-700-normal.woff2", "700")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame(); const t = frame / 30;
  const page = Math.max(1, CLIPS.filter((c) => t >= c.start - 0.05).length);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Audio src={staticFile("dt_reg5/voice.wav")} />
      <Audio src={staticFile("dt_reg5/music.mp3")} volume={(f) => 0.04 * Math.min(1, f / 45) * Math.min(1, (REG5_TOTAL - f) / 90)} />
      {CUES.map((c, i) => { const [file, vol, off] = SFX[c.k]; return (
        <Sequence key={i} from={Math.max(0, Math.round((c.t - off) * 30))} durationInFrames={75}><Audio src={staticFile(`dt_reg5/sfx/${file}`)} volume={vol} /></Sequence>); })}
      {CLIPS.map((c, i) => (<Sequence key={"c" + i} from={Math.max(0, Math.round(c.start * 30))} durationInFrames={40}><Audio src={staticFile("dt_reg5/sfx/tick.wav")} volume={0.16} /></Sequence>))}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <image href={staticFile("dt_reg5/paper.png")} x={0} y={0} width={1080} height={1920} preserveAspectRatio="xMidYMid slice" />
        <Grid /><Frame /><Compass t={t} />
        <Lin t={t} /><LinHeads t={t} />
        <S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} /><S11 t={t} />
        <Captions t={t} />
        <text x={540} y={1845} fontSize={26} fontFamily={EBG} fill={SEPIA} textAnchor="middle" letterSpacing={3}>— {page} —</text>
      </svg>
    </AbsoluteFill>
  );
};
