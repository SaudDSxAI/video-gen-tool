import React from "react";
import { C, TM, B, TOTAL, FPS, eb, eo, lerp, prog, clamp } from "./common";
import { SANS, SERIF } from "./fonts";
import { Bubble, Card, Check, Chip, Robot, Say, Scene, Title } from "./Parts";

const END = TOTAL / FPS;
type P = { t: number };

const Icon: React.FC<{ kind: "chat" | "sliders"; color: string }> = ({ kind, color }) => (
  <svg width="170" height="170" viewBox="0 0 170 170">
    {kind === "chat" ? (
      <>
        <rect x="10" y="20" width="150" height="104" rx="30" fill={color} />
        <path d="M44 124 l-4 36 l40 -36z" fill={color} />
        <rect x="38" y="52" width="94" height="12" rx="6" fill="#fff" />
        <rect x="38" y="78" width="62" height="12" rx="6" fill="#fff" opacity="0.8" />
      </>
    ) : (
      <>
        {[0, 1, 2].map((i) => (<g key={i}><rect x={24 + i * 52} y="14" width="16" height="142" rx="8" fill={color} opacity="0.35" /><circle cx={32 + i * 52} cy={[50, 112, 76][i]} r="22" fill={color} /></g>))}
      </>
    )}
  </svg>
);

/* 1  hook */
export const S1: React.FC<P> = ({ t }) => (
  <Scene t={t} from={B.s1} to={B.s2} mode="light">
    <Robot t={t} at={0.05} cx={540} cy={500} s={1.7} mouth={t > TM.better ? "o" : "smile"} />
    <Say t={t} at={TM.how} x={60} y={1010} w={960} text="How do you teach AI" size={92} color={C.navy} serif />
    <Say t={t} at={TM.give} x={60} y={1120} w={960} text="to give better answers?" size={92} color={C.greenD} serif />
    <Bubble t={t} at={TM.better} x={640} y={250} w={360} text="Better?" bg={C.green} color="#fff" size={56} tail="left" />
  </Scene>
);

/* 2  two ways */
export const S2: React.FC<P> = ({ t }) => (
  <Scene t={t} from={B.s2} to={B.s3} mode="light">
    <Title t={t} at={TM.two} text="Two ways" color={C.navy} line={C.green} y={190} size={120} />
    <Card t={t} at={TM.prompting} x={70} y={470} w={940} h={330} border={C.green} dir="left">
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 44px", gap: 36 }}>
        <Icon kind="chat" color={C.green} />
        <div><div style={{ fontFamily: SERIF, fontSize: 92, color: C.navy, lineHeight: 1 }}>Prompting</div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 50, color: C.grey, marginTop: 10 }}>Better instructions</div></div>
      </div>
    </Card>
    <Chip t={t} at={TM.and} x={540} y={822} text="vs" bg={C.sun} color={C.navy} size={52} center />
    <Card t={t} at={TM.finetuning} x={70} y={950} w={940} h={330} border={C.navy} dir="right">
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 44px", gap: 36 }}>
        <Icon kind="sliders" color={C.navy} />
        <div><div style={{ fontFamily: SERIF, fontSize: 92, color: C.navy, lineHeight: 1 }}>Fine-tuning</div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 50, color: C.grey, marginTop: 10 }}>More training</div></div>
      </div>
    </Card>
  </Scene>
);

/* 3  prompting */
export const S3: React.FC<P> = ({ t }) => {
  const changed = t >= TM.p_change;
  const swap = eo(prog(t, TM.p_change, TM.p_change + 0.35));
  const answered2 = t >= TM.p_diff;
  const arrowP = eo(prog(t, TM.p_better + 0.3, TM.p_better + 0.7));
  return (
    <Scene t={t} from={B.s3} to={B.s4} mode="light">
      <Title t={t} at={TM.p_means} text="Prompting" color={C.navy} line={C.green} y={150} size={110} />
      <Card t={t} at={TM.p_better - 0.3} x={90} y={400} w={900} h={300} border={C.green}>
        <div style={{ padding: "26px 36px" }}>
          <div style={{ display: "inline-block", background: C.green, color: "#fff", fontFamily: SANS, fontWeight: 700, fontSize: 30, padding: "6px 22px", borderRadius: 30, letterSpacing: 2 }}>PROMPT</div>
          <div style={{ position: "relative", marginTop: 22, height: 150 }}>
            <div style={{ position: "absolute", left: 0, top: 0, fontFamily: SANS, fontWeight: 600, fontSize: 58, lineHeight: 1.12, color: C.ink, opacity: 1 - swap }}>“Explain it simply.”</div>
            <div style={{ position: "absolute", left: 0, top: 0, fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.14, color: C.navy, opacity: swap, transform: `translateY(${(1 - swap) * 20}px)` }}>
              <span style={{ background: `linear-gradient(transparent 62%, ${C.sun} 62%)` }}>“Explain it step by step, like a teacher.”</span>
            </div>
          </div>
        </div>
      </Card>
      {t >= TM.p_better + 0.3 && (
        <div style={{ position: "absolute", left: 536, top: 712, width: 8, height: 100 * arrowP, background: C.navy, borderRadius: 4 }} />
      )}
      <Robot t={t} at={TM.p_better + 0.35} cx={215} cy={960} s={1.15} mouth={answered2 ? "smile" : "think"} />
      {!answered2 && <Bubble t={t} at={TM.p_better + 0.8} x={400} y={850} w={600} text="A short, vague answer" bg={C.sun} color={C.navy} size={54} tail="left" />}
      {answered2 && <Bubble t={t} at={TM.p_diff - 0.05} x={400} y={850} w={600} text="A clear, useful answer" bg={C.green} color="#fff" size={54} tail="left" />}
      <Chip t={t} at={TM.p_no} x={420} y={1080} text="Retraining" bg={C.pink} size={54} strike />
      <Chip t={t} at={TM.p_needed - 0.25} x={420} y={1200} text="Same model ✓" bg={C.navy} size={54} />
    </Scene>
  );
};

const Ex: React.FC<{ t: number; at: number; i: number }> = ({ t, at, i }) => {
  if (t < at) return null;
  const x0 = 70 + i * 330, y0 = 330;
  const pIn = eb(prog(t, at, at + 0.4)), f = eio2(prog(t, at + 0.7, at + 1.15));
  const x = lerp(x0, 540 - 150, f), y = lerp(y0, 850, f);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 300, height: 140, opacity: clamp(pIn) * (1 - f), transform: `scale(${(0.8 + 0.2 * pIn) * (1 - 0.6 * f)})`, background: "#fff", borderRadius: 30, boxShadow: "0 14px 30px rgba(0,0,0,0.3)", padding: "20px 24px", boxSizing: "border-box" }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.navy }}>Question</div>
      <div style={{ height: 12, width: 190, background: C.soft, borderRadius: 6, margin: "10px 0 14px" }} />
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.greenD }}>Good answer</div>
    </div>
  );
};
const eio2 = (p: number) => p * p * (3 - 2 * p);

const Shape: React.FC<{ t: number; at: number; x: number; y: number; kind: "c" | "t" | "s"; col: string }> = ({ t, at, x, y, kind, col }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.4));
  return (
    <svg style={{ position: "absolute", left: x - 55, top: y - 55 + Math.sin(t * 3 + x) * 6, transform: `scale(${clamp(p)})` }} width="110" height="110" viewBox="0 0 110 110">
      {kind === "c" && <circle cx="55" cy="55" r="46" fill={col} />}
      {kind === "t" && <path d="M55 8 L104 98 H6 Z" fill={col} strokeLinejoin="round" />}
      {kind === "s" && <rect x="10" y="10" width="90" height="90" rx="18" fill={col} />}
    </svg>
  );
};

/* 4  fine-tuning */
export const S4: React.FC<P> = ({ t }) => {
  const bar = eo(prog(t, TM.f_further, TM.f_patterns + 0.3));
  const specific = t >= TM.f_specific - 0.1;
  return (
    <Scene t={t} from={B.s4} to={B.s5} mode="navy">
      <Title t={t} at={TM.f_means} text="Fine-tuning" color="#fff" line={C.sun} y={150} size={110} />
      <Robot t={t} at={TM.f_existing - 0.1} cx={540} cy={700} s={1.4} body={C.green} light="#fff" glow={C.sun} mouth={t > TM.f_patterns ? "smile" : "think"} />
      {[0, 1, 2].map((i) => <Ex key={i} t={t} at={TM.f_examples + i * 0.28} i={i} />)}
      {!specific && <Chip t={t} at={TM.f_existing} x={540} y={1075} text="Existing AI model" bg="#fff" color={C.navy} size={50} center />}
      {t >= TM.f_further && (
        <div style={{ position: "absolute", left: 120, top: 1205, width: 840, textAlign: "center", fontFamily: SANS, fontWeight: 600, fontSize: 46, color: "#fff", opacity: eo(prog(t, TM.f_further, TM.f_further + 0.3)) }}>Learning from examples
          <div style={{ height: 36, background: "rgba(255,255,255,0.22)", borderRadius: 18, marginTop: 14, overflow: "hidden" }}><div style={{ width: `${bar * 100}%`, height: 36, background: C.sun, borderRadius: 18 }} /></div>
        </div>
      )}
      <Shape t={t} at={TM.f_patterns} x={170} y={600} kind="c" col={C.pink} />
      <Shape t={t} at={TM.f_patterns + 0.15} x={910} y={600} kind="t" col={C.sun} />
      <Shape t={t} at={TM.f_patterns + 0.3} x={170} y={830} kind="s" col={C.soft} />
      <Shape t={t} at={TM.f_patterns + 0.45} x={910} y={830} kind="c" col={C.green} />
      {specific && <Chip t={t} at={TM.f_specific - 0.1} x={540} y={1075} text="◎ Specific task" bg={C.sun} color={C.navy} size={56} center />}
    </Scene>
  );
};

const Bar: React.FC<{ t: number; at: number; y: number; label: string; pct: number; col: string }> = ({ t, at, y, label, pct, col }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.7)), o = clamp(prog(t, at, at + 0.2));
  return (
    <div style={{ position: "absolute", left: 120, top: y, width: 840, opacity: o }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 52, color: C.ink, marginBottom: 8 }}>{label}</div>
      <div style={{ height: 46, background: C.soft, borderRadius: 23 }}><div style={{ width: `${pct * p}%`, height: 46, background: col, borderRadius: 23 }} /></div>
    </div>
  );
};

/* 5  compare */
export const S5: React.FC<P> = ({ t }) => (
  <Scene t={t} from={B.s5} to={B.s6} mode="light">
    <Title t={t} at={TM.c_prompting} text="Quick vs heavy" color={C.navy} line={C.sun} y={150} size={104} />
    <Card t={t} at={TM.c_prompting + 0.1} x={70} y={400} w={940} h={330} border={C.green}>
      <div style={{ padding: "26px 44px" }}>
        <div style={{ fontFamily: SERIF, fontSize: 76, color: C.navy, lineHeight: 1 }}>Prompting</div>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 50, color: C.greenD, margin: "12px 0 0", opacity: eo(prog(t, TM.c_quicker, TM.c_quicker + 0.3)) }}>⚡ Quick and easy to adjust</div>
        <div style={{ height: 44, background: C.soft, borderRadius: 22, marginTop: 24 }}><div style={{ width: `${26 * eo(prog(t, TM.c_quicker, TM.c_quicker + 0.6))}%`, height: 44, background: C.green, borderRadius: 22 }} /></div>
      </div>
    </Card>
    <Card t={t} at={TM.c_fine - 0.1} x={70} y={780} w={940} h={510} border={C.navy}>
      <div style={{ padding: "26px 44px", fontFamily: SERIF, fontSize: 76, color: C.navy, lineHeight: 1 }}>Fine-tuning</div>
    </Card>
    <div style={{ position: "absolute", left: 0, top: 0 }}>
      <Bar t={t} at={TM.c_time} y={950} label="Time" pct={92} col={C.sun} />
      <Bar t={t} at={TM.c_data} y={1060} label="Data" pct={80} col={C.pink} />
      <Bar t={t} at={TM.c_res} y={1170} label="Resources" pct={88} col={C.navy} />
    </div>
  </Scene>
);

/* 6  close */
export const S6: React.FC<P> = ({ t }) => (
  <Scene t={t} from={B.s6} to={END + 1} mode="green">
    <Title t={t} at={TM.e_smart} text="The smart approach" color="#fff" line={C.sun} y={170} size={100} />
    <Card t={t} at={TM.e_start} x={70} y={450} w={940} h={300} fill="#fff" dir="left">
      <div style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 44px", gap: 30 }}>
        <div style={{ width: 120, height: 120, borderRadius: 60, background: C.green, color: "#fff", fontFamily: SERIF, fontSize: 80, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>1</div>
        <div style={{ fontFamily: SERIF, fontSize: 78, color: C.navy, lineHeight: 1.02 }}>Start with prompting</div>
      </div>
    </Card>
    <Check t={t} at={TM.e_start + 0.5} x={955} y={470} r={44} />
    {t >= TM.e_fine - 0.15 && <div style={{ position: "absolute", left: 536, top: 770, width: 8, height: 60 * eo(prog(t, TM.e_fine - 0.15, TM.e_fine + 0.15)), background: "#fff", borderRadius: 4 }} />}
    <Card t={t} at={TM.e_fine} x={70} y={850} w={940} h={330} fill={C.sun} dir="right">
      <div style={{ padding: "30px 44px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ width: 120, height: 120, borderRadius: 60, background: C.navy, color: "#fff", fontFamily: SERIF, fontSize: 80, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>2</div>
          <div style={{ fontFamily: SERIF, fontSize: 84, color: C.navy, lineHeight: 1 }}>Fine-tune</div>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.navy, marginTop: 22, opacity: eo(prog(t, TM.e_only, TM.e_only + 0.3)) }}>Only when prompts are not enough</div>
      </div>
    </Card>
  </Scene>
);
