import React from "react";
import { BODY, CLAY, CLAY_SOFT, Card, Chip, GREEN, GREY, HAND, HEAD, HeadSeq, INK, Logo, Num, PAPER, Pop, RED, S, SOFT, WHITE, YELLOW, clamp, eo, lerp, prog } from "./Parts";
import { END, L0, SC, VOICE_END, w } from "./common";

const P0 = "p00s00", P1 = "p01s00", P2 = "p02s00", P3 = "p03s00", P4 = "p04s00", P5 = "p05s00", P6 = "p06s00";
const mono: React.CSSProperties = { fontFamily: "Menlo, Monaco, 'Courier New', monospace", fontWeight: 700 };
const Arrow: React.FC<{ len: number; color?: string; o?: number }> = ({ len, color = INK, o = 1 }) => (
  <svg width={len} height={40} style={{ opacity: o }}><line x1={4} y1={20} x2={len - 14} y2={20} stroke={color} strokeWidth={7} strokeLinecap="round" /><polyline points={`${len - 30},4 ${len - 6},20 ${len - 30},36`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Box: React.FC<{ label: string; fill?: string; color?: string; w?: number; dashed?: boolean; size?: number }> = ({ label, fill = WHITE, color = INK, w: bw = 200, dashed, size = 38 }) => (
  <div style={{ width: bw, padding: "18px 8px", textAlign: "center", fontFamily: HEAD, fontWeight: 800, fontSize: size, color, background: fill, border: `4px ${dashed ? "dashed" : "solid"} ${INK}`, borderRadius: 22, boxShadow: dashed ? "none" : `6px 6px 0 ${INK}` }}>{label}</div>
);

// ------------------------------------------------------------ intro
export const SIntro: React.FC<{ t: number }> = ({ t }) => {
  const labels = ["Real code", "Think", "Honest", "Tools", "Own use"];
  const at = [w(P0, "choices"), w(P0, "Anthropic") + 0.1, w(P0, "made"), w(P0, "help"), w(P0, "explain")];
  return (
    <S t={t} r={SC.intro} z1={1.06} fy={1000}>
      <HeadSeq t={t} items={[{ text: "Why is Claude so good at coding?", from: w(P0, "Why"), size: 88, hl: [3, 4, 5], top: 130 }]} />
      <Pop t={t} at={w(P0, "Claude")} x={540} y={720} s={1}><Logo file="claude-logo-slate" w={820} /></Pop>
      <Pop t={t} at={w(P0, "single")} x={540} y={1000} rot={-2}>
        <Card w={780} pad={26} style={{ textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
            <svg width={110} height={80} viewBox="0 0 110 80"><circle cx={26} cy={40} r={20} fill="none" stroke={INK} strokeWidth={8} /><line x1={46} y1={40} x2={100} y2={40} stroke={INK} strokeWidth={8} strokeLinecap="round" /><line x1={84} y1={40} x2={84} y2={58} stroke={INK} strokeWidth={8} strokeLinecap="round" /><line x1={98} y1={40} x2={98} y2={54} stroke={INK} strokeWidth={8} strokeLinecap="round" /></svg>
            <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 60, color: INK }}>One secret?</div>
          </div>
          {t > w(P0, "secret") && <svg width={780} height={140} style={{ position: "absolute", left: 0, top: 0 }}><line x1={150} y1={30} x2={640} y2={120} stroke={RED} strokeWidth={14} strokeLinecap="round" strokeDasharray="1000" strokeDashoffset={1000 * (1 - prog(t, w(P0, "secret"), w(P0, "secret") + 0.4))} /></svg>}
        </Card>
      </Pop>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1280, display: "flex", justifyContent: "center", gap: 26 }}>
        {labels.map((l, i) => (
          <Pop key={i} t={t} at={at[i]} x={0} y={0} z={1}>
            <div style={{ position: "relative", left: 0, top: 0 }} />
          </Pop>
        ))}
      </div>
      {labels.map((l, i) => (
        <Pop key={l} t={t} at={at[i]} x={110 + i * 215} y={1380}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}><Num n={i + 1} size={112} /><div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 32, color: INK }}>{l}</div></div>
        </Pop>
      ))}
    </S>
  );
};

// ------------------------------------------------------------ 1 real code
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const tasks = [{ l: "Fix a bug", at: w(P1, "practice") }, { l: "Add a test", at: w(P1, "tasks") }, { l: "Edit real code", at: w(P1, "and", 0) }];
  const rew = w(P1, "rewards");
  const steps = [{ l: "Write", at: w(P1, "writing") }, { l: "Test", at: w(P1, "testing") }, { l: "Fix", at: w(P1, "fixing") }];
  return (
    <S t={t} r={SC.s1} z1={1.06} fy={1000}>
      <div style={{ position: "absolute", left: 450, top: 70 }}><Num n={1} size={110} /></div>
      <HeadSeq t={t} items={[{ text: "Training on real code", from: w(P1, "First"), size: 84, hl: [2, 3], top: 200 }]} />
      <Pop t={t} at={w(P1, "real")} x={540} y={720}>
        <Card w={860} pad={0} fill="#23201B" shadow={CLAY}>
          <div style={{ padding: "18px 22px", display: "flex", gap: 12 }}>{["#FF5F56", "#FFBD2E", "#27C93F"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
          <div style={{ ...mono, padding: "0 34px 34px", fontSize: 38, lineHeight: 1.55, color: "#E9E4D6" }}>
            <div><span style={{ color: CLAY }}>def</span> total(items):</div>
            <div>&nbsp;&nbsp;s = 0</div>
            <div>&nbsp;&nbsp;<span style={{ color: CLAY }}>for</span> x <span style={{ color: CLAY }}>in</span> items:</div>
            <div>&nbsp;&nbsp;&nbsp;&nbsp;s = x <span style={{ background: t > rew ? "#2F9E6B" : "#D64545", padding: "0 6px", borderRadius: 6 }}>{t > rew ? "+=" : "-="}</span> x.price</div>
            <div>&nbsp;&nbsp;<span style={{ color: CLAY }}>return</span> s</div>
          </div>
        </Card>
      </Pop>
      <Pop t={t} at={w(P1, "team")} x={540} y={1130} rot={-2}><Chip text="Anthropic's team builds…" fill={CLAY_SOFT} size={40} /></Pop>
      {tasks.map((k, i) => (
        <Pop key={k.l} t={t} at={k.at} x={290 + (i % 2) * 500} y={1270 + Math.floor(i / 2) * 130} s={0.95}>
          <Card w={440} pad={20} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 36, color: INK }}>{k.l}</div>
            {t > rew + i * 0.12 && <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 34, color: INK, background: YELLOW, borderRadius: 14, padding: "4px 14px", border: `3px solid ${INK}` }}>★ reward</div>}
          </Card>
        </Pop>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1560, display: "flex", justifyContent: "center", alignItems: "center", gap: 18 }}>
        {steps.map((s, i) => (
          <React.Fragment key={s.l}>
            {i > 0 && <div style={{ opacity: clamp(prog(t, s.at, s.at + 0.2)) }}><Arrow len={70} /></div>}
            <div style={{ opacity: clamp(prog(t, s.at, s.at + 0.2)), transform: `scale(${lerp(0.8, 1, eo(prog(t, s.at, s.at + 0.3)))})` }}><Box label={s.l} fill={[CLAY_SOFT, WHITE, "#CBE8D8"][i]} w={230} /></div>
          </React.Fragment>
        ))}
      </div>
    </S>
  );
};

// ------------------------------------------------------------ 2 think
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const fast = w(P2, "fast"), pl = w(P2, "plan");
  const th = [{ l: "Plan", at: pl }, { l: "Try", at: w(P2, "work") }, { l: "Check", at: w(P2, "hard") }, { l: "Answer", at: w(P2, "first", 1) }];
  return (
    <S t={t} r={SC.s2} z1={1.06} fy={1000}>
      <div style={{ position: "absolute", left: 450, top: 70 }}><Num n={2} size={110} /></div>
      <HeadSeq t={t} items={[{ text: "More time to think", from: w(P2, "Second"), size: 88, hl: [1, 2, 3], top: 200 }]} />
      <Pop t={t} at={w(P2, "February")} x={540} y={470} rot={-2}><Chip text="February 2025" size={46} fill={YELLOW} /></Pop>
      <Pop t={t} at={w(P2, "Claude")} x={540} y={640}><Logo file="claude-logo-slate" w={620} /></Pop>
      <Pop t={t} at={w(P2, "3.7")} x={540} y={770}><div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 64, color: INK }}>3.7 Sonnet</div></Pop>
      <Pop t={t} at={w(P2, "hybrid")} x={540} y={900} rot={1.5}><Chip text="first hybrid reasoning model" size={40} fill={CLAY_SOFT} /></Pop>
      <Pop t={t} at={fast} x={540} y={1120} s={1}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 40, width: 150, color: GREY }}>FAST</div>
          <Box label="Question" w={240} size={34} /><Arrow len={110} color={GREEN} /><Box label="Answer" w={240} fill="#CBE8D8" size={34} />
        </div>
      </Pop>
      <Pop t={t} at={pl - 0.1} x={540} y={1330}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 40, color: CLAY }}>THINK FIRST</div>
        </div>
      </Pop>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1400, display: "flex", justifyContent: "center", alignItems: "center", gap: 6 }}>
        {th.map((s, i) => (
          <React.Fragment key={s.l}>
            {i > 0 && <div style={{ opacity: clamp(prog(t, s.at, s.at + 0.2)) }}><Arrow len={46} /></div>}
            <div style={{ opacity: clamp(prog(t, s.at, s.at + 0.2)), transform: `scale(${lerp(0.8, 1, eo(prog(t, s.at, s.at + 0.3)))})` }}><Box label={s.l} w={200} size={34} fill={i === 3 ? "#CBE8D8" : i === 1 ? CLAY_SOFT : WHITE} dashed={i === 1 && t < th[2].at} /></div>
          </React.Fragment>
        ))}
      </div>
    </S>
  );
};

// ------------------------------------------------------------ 3 honesty
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const q = [{ s: "“diplomatically honest", at: w(P3, "diplomatically") }, { s: "rather than", at: w(P3, "rather") }, { s: "dishonestly diplomatic.”", at: w(P3, "dishonestly") }];
  const pt = w(P3, "point");
  return (
    <S t={t} r={SC.s3} z1={1.06} fy={1000}>
      <div style={{ position: "absolute", left: 450, top: 70 }}><Num n={3} size={110} /></div>
      <HeadSeq t={t} items={[{ text: "Honest, not just polite", from: w(P3, "honesty") - 0.5, size: 84, hl: [0, 1], top: 200 }]} />
      <Pop t={t} at={w(P3, "constitution")} x={540} y={520} rot={-2}><Chip text="Anthropic's constitution" size={40} /></Pop>
      <Pop t={t} at={w(P3, "says")} x={540} y={800}>
        <Card w={900} pad={40}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 64, lineHeight: 1.2, color: INK, textAlign: "center" }}>
            {q.map((x, i) => <span key={i} style={{ display: "inline", opacity: clamp(prog(t, x.at, x.at + 0.2)), color: i === 0 ? CLAY : i === 2 ? GREY : INK }}>{x.s} </span>)}
          </div>
        </Card>
      </Pop>
      <Pop t={t} at={w(P3, "So")} x={310} y={1230}>
        <div style={{ position: "relative" }}>
          <Card w={500} pad={26} fill={SOFT} shadow={GREY} style={{ opacity: t > pt ? 0.45 : 1 }}><div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 40, color: INK }}>Great code! 👍</div></Card>
          {t > pt && <svg width={500} height={110} style={{ position: "absolute", left: 0, top: 0 }}><line x1={30} y1={80} x2={470} y2={30} stroke={RED} strokeWidth={12} strokeLinecap="round" /></svg>}
        </div>
      </Pop>
      <Pop t={t} at={pt} x={640} y={1440}>
        <Card w={720} pad={26} fill="#E4F4EC" shadow={GREEN}><div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 40, color: INK }}>Line 12 has a bug. Here is the fix.</div></Card>
      </Pop>
      <Pop t={t} at={w(P3, "mistakes") - 0.2} x={540} y={1690} rot={1.5}><Chip text="It can still make mistakes" size={38} fill={YELLOW} /></Pop>
    </S>
  );
};

// ------------------------------------------------------------ 4 tools
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const mcp = w(P4, "MCP");
  const cmd = "> fix the failing test";
  const n = clamp(Math.floor((t - w(P4, "developers")) * 22), 0, cmd.length);
  const outs = [{ l: "Files", at: w(P4, "apps") }, { l: "Apps", at: w(P4, "outside") }, { l: "Data", at: w(P4, "data") }];
  return (
    <S t={t} r={SC.s4} z1={1.06} fy={1000}>
      <div style={{ position: "absolute", left: 450, top: 70 }}><Num n={4} size={110} /></div>
      <HeadSeq t={t} items={[{ text: "Tools around the model", from: w(P4, "Fourth"), size: 84, hl: [0, 1], top: 200 }]} />
      <Pop t={t} at={w(P4, "Code")} x={540} y={520}><Logo file="claude-code-logo-slate" w={780} /></Pop>
      <Pop t={t} at={w(P4, "terminal") - 1.0} x={540} y={800}>
        <Card w={860} pad={0} fill="#23201B" shadow={CLAY}>
          <div style={{ padding: "16px 22px", display: "flex", gap: 12 }}>{["#FF5F56", "#FFBD2E", "#27C93F"].map((c) => <div key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}</div>
          <div style={{ ...mono, padding: "6px 34px 34px", fontSize: 40, color: "#E9E4D6", lineHeight: 1.6 }}>
            <div><span style={{ color: "#7EE0A1" }}>{cmd.slice(0, n)}</span>{Math.floor(t * 2.5) % 2 === 0 ? "▍" : ""}</div>
            {t > w(P4, "terminal") + 0.4 && <div style={{ color: "#9A9484" }}>running tests… <span style={{ color: "#7EE0A1" }}>passed</span></div>}
          </div>
        </Card>
      </Pop>
      <Pop t={t} at={mcp} x={200} y={1240}>
        <div style={{ width: 200, height: 200, borderRadius: 44, overflow: "hidden", border: `4px solid ${INK}`, boxShadow: `8px 8px 0 ${INK}` }}><Logo file="claude-icon-rounded" w={200} /></div>
      </Pop>
      <Pop t={t} at={mcp + 0.15} x={540} y={1240}><Box label="MCP" fill={YELLOW} w={210} size={50} /></Pop>
      <Pop t={t} at={w(P4, "open")} x={540} y={1380} rot={-2}><Chip text="open standard" size={38} /></Pop>
      {outs.map((o, i) => (
        <Pop key={o.l} t={t} at={o.at} x={890} y={1090 + i * 150}><Box label={o.l} w={220} size={38} fill={[WHITE, CLAY_SOFT, "#CBE8D8"][i]} /></Pop>
      ))}
      {t > mcp && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={300} y1={1240} x2={430} y2={1240} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          {outs.map((o, i) => <line key={i} x1={650} y1={1240} x2={780} y2={1090 + i * 150} stroke={INK} strokeWidth={7} strokeLinecap="round" strokeDasharray="300" strokeDashoffset={300 * (1 - prog(t, o.at, o.at + 0.3))} />)}
        </svg>
      )}
    </S>
  );
};

// ------------------------------------------------------------ 5 own product
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const nin = w(P5, "ninety");
  const v = Math.round(90 * eo(prog(t, nin, nin + 0.9)));
  return (
    <S t={t} r={SC.s5} z1={1.07} fy={1000}>
      <div style={{ position: "absolute", left: 450, top: 70 }}><Num n={5} size={110} /></div>
      <HeadSeq t={t} items={[{ text: "Using its own product", from: w(P5, "Fifth"), size: 84, hl: [2, 3], top: 200 }]} />
      <Pop t={t} at={w(P5, "says")} x={540} y={480} rot={-2}><Chip text="Anthropic says" size={42} /></Pop>
      <Pop t={t} at={w(P5, "about")} x={540} y={800}>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 330, color: CLAY, lineHeight: 1, letterSpacing: -10, textShadow: `10px 10px 0 ${INK}` }}>~{v}%</div>
      </Pop>
      <Pop t={t} at={w(P5, "of")} x={540} y={1090}>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 52, color: INK, textAlign: "center", lineHeight: 1.2, width: 900 }}>of Claude Code is written<br />with Claude Code</div>
      </Pop>
      <Pop t={t} at={w(P5, "Claude", 0) + 0.2} x={540} y={1450}>
        <div style={{ position: "relative", width: 360, height: 360 }}>
          <svg width={360} height={360} style={{ position: "absolute", left: 0, top: 0, transform: `rotate(${t * 40}deg)` }}>
            <circle cx={180} cy={180} r={160} fill="none" stroke={INK} strokeWidth={9} strokeDasharray="60 28" strokeLinecap="round" />
            <polygon points="180,10 220,50 150,50" fill={INK} />
          </svg>
          <div style={{ position: "absolute", left: 90, top: 90, width: 180, height: 180, borderRadius: 40, overflow: "hidden", border: `4px solid ${INK}` }}><Logo file="claude-icon-rounded" w={180} /></div>
        </div>
      </Pop>
    </S>
  );
};

// ------------------------------------------------------------ 6 summary + end
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const items = [{ l: "Coding-focused training", at: w(P6, "coding-focused") }, { l: "Time to think", at: w(P6, "time") }, { l: "Honest feedback", at: w(P6, "honest") }, { l: "Good tools", at: w(P6, "good") }];
  const rec = w(P6, "recipe") - 1.2;
  return (
    <S t={t} r={SC.s6} z1={1.05} fy={1000}>
      <HeadSeq t={t} items={[{ text: "No magic ingredient", from: w(P6, "So"), size: 90, hl: [1, 2], top: 200 }]} />
      {items.map((it, i) => (
        <Pop key={it.l} t={t} at={it.at} x={540} y={560 + i * 190}>
          <Card w={860} pad={22} style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Num n={["1", "2", "3", "4"][i]} size={92} fill={[CLAY, CLAY, CLAY, CLAY][i]} />
            <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 52, color: INK }}>{it.l}</div>
          </Card>
        </Pop>
      ))}
      <Pop t={t} at={w(P6, "publicly") - 0.1} x={540} y={1420} rot={-1.5}><Chip text="Only what is public" size={44} fill={YELLOW} /></Pop>
      <Pop t={t} at={rec} x={540} y={1600}>
        <div style={{ width: 760, padding: "34px 20px", border: `5px dashed ${INK}`, borderRadius: 28, textAlign: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 52, color: GREY, background: "rgba(255,255,255,0.5)" }}>The full recipe is not shared</div>
      </Pop>
    </S>
  );
};

export const SEnd: React.FC<{ t: number }> = ({ t }) => {
  const a = SC.end[0];
  return (
    <S t={t} r={SC.end} z1={1.05} fy={1000}>
      <Pop t={t} at={a + 0.05} x={540} y={620}><Logo file="claude-spark-clay" w={380} /></Pop>
      <Pop t={t} at={a + 0.3} x={540} y={1000}>
        <div style={{ position: "relative", padding: "10px 40px" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 16, bottom: 6, background: CLAY_SOFT, borderRadius: 18, zIndex: -1 }} />
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 96, color: INK, letterSpacing: -2 }}>FOLLOW FOR MORE</div>
        </div>
      </Pop>
      <Pop t={t} at={a + 0.55} x={540} y={1190}><div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 110, color: CLAY, letterSpacing: -2, textShadow: `6px 6px 0 ${INK}` }}>Easy Go</div></Pop>
    </S>
  );
};
export { END, L0, VOICE_END, HAND };
