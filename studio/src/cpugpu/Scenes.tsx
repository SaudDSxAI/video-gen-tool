import React from "react";
import { BG, BLUE, BLUE_L, ENT, GREEN, GREEN_L, GREY, LS, WHITE, appear, clamp, eb, eo, lerp, pop, prog, rnd, w } from "./common";
import { MONO, MONT } from "./fonts";
import { Big, Pic, Scene, Small, Tag } from "./Parts";

export const B = { s1: 0, s2: LS("b1") - 0.15, s3: LS("c1") - 0.15, s4: LS("d1") - 0.15, s5: LS("e1") - 0.15, s6: LS("f1") - 0.15 };
type P = { t: number };

/* ============================================================ 1: CPU vs GPU (a1-a2) */
export const S1: React.FC<P> = ({ t }) => {
  const cpu = w("a1", "CPU"), vs = w("a1", "vs"), gpu = w("a1", "GPU."), diff = w("a2", "different");
  const vp = pop(t, vs);
  const shake = t >= diff ? Math.sin((t - diff) * 40) * 6 * (1 - prog(t, diff + 0.1, diff + 0.6)) : 0;
  return (
    <Scene t={t} from={B.s1} to={B.s2}>
      <Big t={t} at={cpu} x={60} y={250} w={440} text="CPU" size={170} color={BLUE} glow />
      <Big t={t} at={gpu} x={580} y={250} w={440} text="GPU" size={170} color={GREEN} align="right" glow />
      {t >= vs && <div style={{ position: "absolute", left: 470, top: 270, width: 140, height: 140, borderRadius: 70, background: WHITE, color: BG, fontFamily: MONT, fontWeight: 800, fontSize: 58, lineHeight: "140px", textAlign: "center", opacity: clamp(vp), transform: `scale(${0.5 + 0.5 * vp}) rotate(${(1 - vp) * -40}deg)` }}>VS</div>}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateX(${shake}px)` }}>
        <Pic t={t} at={cpu} img="p1_cpu" x={50} y={500} w={460} h={760} color={BLUE} from="left" ox={45} oy={45} />
        <Pic t={t} at={gpu} img="p2_gpu" x={570} y={500} w={460} h={760} color={GREEN} from="right" ox={50} oy={50} />
      </div>
      {t >= diff && <div style={{ position: "absolute", left: 536, top: 480, width: 8, height: 800 * eo(prog(t, diff, diff + 0.3)), background: WHITE, boxShadow: `0 0 20px ${WHITE}` }} />}
    </Scene>
  );
};

/* ============================================================ 2: the CPU (b1-b3) */
const AppIcon: React.FC<{ k: number; s: number }> = ({ k, s }) => (
  <svg width={s} height={s} viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="16" fill="#0E1A2A" stroke={BLUE_L} strokeWidth="3" />
    <g stroke={WHITE} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {k === 0 && <><circle cx="32" cy="32" r="16" /><path d="M16 32h32M32 16c-7 8-7 24 0 32M32 16c7 8 7 24 0 32" /></>}
      {k === 1 && <><path d="M26 44V20l18-4v24" /><circle cx="22" cy="44" r="5" /><circle cx="40" cy="40" r="5" /></>}
      {k === 2 && <><path d="M20 14h18l8 8v28H20z" /><path d="M26 30h14M26 37h14M26 44h9" /></>}
      {k === 3 && <><path d="M14 18h36v22H30l-9 8v-8h-7z" /></>}
      {k === 4 && <><circle cx="32" cy="32" r="7" /><path d="M32 14v6M32 44v6M14 32h6M44 32h6M19 19l4 4M41 41l4 4M19 45l4-4M41 23l4-4" /></>}
    </g>
  </svg>
);
export const S2: React.FC<P> = ({ t }) => {
  const few = w("b1", "few"), pw = w("b1", "powerful"), fast = w("b2", "fast"), hard = w("b2", "hard"), one = w("b2", "one"), perf = w("b3", "perfect"), apps = w("b3", "apps"), comp = w("b3", "computer.");
  const taskP = (i: number) => prog(t, one + i * 0.42, one + i * 0.42 + 0.3);
  const tasksOut = t >= perf ? 1 - prog(t, perf - 0.1, perf + 0.15) : 1;
  return (
    <Scene t={t} from={B.s2} to={B.s3}>
      <Pic t={t} at={B.s2} img="p1_cpu" x={60} y={250} w={960} h={460} color={BLUE} ox={45} oy={45} dur={12} />
      <Big t={t} at={B.s2 + 0.05} x={100} y={580} w={500} text="CPU" size={110} color={WHITE} glow />
      {/* a few big cores */}
      {[0, 1, 2, 3].map((i) => {
        const p = pop(t, few + i * 0.1), hot = t >= fast ? 0.5 + 0.5 * Math.sin(t * 7 + i) : 0.3;
        const busy = i === 0 && t >= one && t < perf ? 1 : 0;
        if (t < few + i * 0.1) return null;
        return (
          <div key={i} style={{ position: "absolute", left: 95 + i * 230, top: 760, width: 200, height: 200, borderRadius: 26, background: `linear-gradient(145deg, ${BLUE_L}, ${BLUE})`, opacity: clamp(p), transform: `scale(${(0.5 + 0.5 * p) * (1 + 0.04 * busy * Math.sin(t * 20))})`, boxShadow: `0 0 ${20 + 40 * hot}px ${BLUE}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 30, color: WHITE }}>CORE</div>
        );
      })}
      <Tag t={t} at={pw} x={540} y={985} text="A FEW POWERFUL CORES" color={BLUE} center size={40} />
      {/* hard tasks, one step at a time */}
      <div style={{ opacity: tasksOut }}>
        {[0, 1, 2, 3, 4].map((i) => {
          if (t < hard + i * 0.06) return null;
          const p = eb(prog(t, hard + i * 0.06, hard + i * 0.06 + ENT)), d = taskP(i);
          return (
            <div key={i} style={{ position: "absolute", left: 95 + i * 182, top: 1090, width: 160, height: 110, borderRadius: 14, border: `4px solid ${d > 0.5 ? BLUE_L : "rgba(255,255,255,0.35)"}`, background: d > 0.5 ? BLUE : "rgba(255,255,255,0.05)", opacity: clamp(p), transform: `scale(${0.6 + 0.4 * p})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONT, fontWeight: 800, fontSize: 40, color: WHITE }}>{d > 0.5 ? "✓" : `#${i + 1}`}</div>
          );
        })}
        <Small x={0} y={1222} w={1080} text="One step at a time" o={appear(t, one)} color={BLUE_L} size={30} align="center" />
      </div>
      {/* apps and your computer */}
      {t >= perf && [0, 1, 2, 3, 4].map((k) => {
        const at = apps + k * 0.08, p = pop(t, at);
        if (t < at) return null;
        return <div key={k} style={{ position: "absolute", left: 105 + k * 180, top: 1090, opacity: clamp(p), transform: `scale(${0.5 + 0.5 * p}) translateY(${Math.sin(t * 3 + k) * 6}px)` }}><AppIcon k={k} s={150} /></div>;
      })}
      <Small x={0} y={1255} w={1080} text="Apps · your computer" o={appear(t, comp)} color={BLUE_L} size={30} align="center" />
      <Tag t={t} at={perf} x={540} y={985} text="PERFECT FOR EVERYDAY WORK" color={BLUE} center size={40} />
    </Scene>
  );
};

/* ============================================================ 3: the GPU (c1-c2) */
const COLS = 24, ROWS = 11;
export const S3: React.FC<P> = ({ t }) => {
  const th = w("c1", "thousands"), simple = w("c2", "simple,"), all = w("c2", "all");
  const fill = prog(t, th, th + 0.9);
  const zoom = t >= simple && t < all ? eo(prog(t, simple, simple + 0.25)) : t >= all ? 1 - prog(t, all, all + 0.2) : 0;
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c, on = fill * COLS * ROWS > i ? 1 : 0;
    const sync = t >= all ? 0.75 + 0.25 * Math.sin((t - all) * 14) : 0;
    const lit = t >= all ? sync : 0.35 + 0.25 * rnd(i + Math.floor(t * 6));
    cells.push(<div key={i} style={{ position: "absolute", left: 100 + c * 37, top: 760 + r * 37, width: 31, height: 31, borderRadius: 6, background: GREEN, opacity: on * lit, boxShadow: t >= all ? `0 0 10px ${GREEN}` : "none" }} />);
  }
  return (
    <Scene t={t} from={B.s3} to={B.s4}>
      <Pic t={t} at={B.s3} img="p2_gpu" x={60} y={250} w={960} h={460} color={GREEN} ox={50} oy={40} dur={8} />
      <Big t={t} at={B.s3 + 0.05} x={100} y={580} w={500} text="GPU" size={110} color={WHITE} glow />
      {cells}
      {zoom > 0 && (
        <div style={{ position: "absolute", left: 540, top: 960, transform: `translate(-50%,-50%) scale(${0.3 + 0.7 * zoom})`, opacity: zoom, width: 230, height: 230, borderRadius: 30, background: GREEN, border: `6px solid ${WHITE}`, boxShadow: `0 0 50px ${GREEN}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONT, fontWeight: 800, fontSize: 44, color: BG }}>SIMPLE</div>
      )}
      <Tag t={t} at={th} x={540} y={1185} text="THOUSANDS OF SMALL CORES" color={GREEN} center size={40} />
      <Small x={0} y={1265} w={1080} text="All at the same time" o={appear(t, all)} color={GREEN_L} size={30} align="center" />
    </Scene>
  );
};

/* ============================================================ 4: what GPUs are great for (d1) */
const CALC = ["2×7", "9+4", "3×3", "8−1", "6×5", "1+1", "4×9", "7+2", "5×5", "0.5×8", "12÷3", "6+6"];
export const S4: React.FC<P> = ({ t }) => {
  const why = w("d1", "why"), gr = w("d1", "graphics,"), ga = w("d1", "games"), tr = w("d1", "training"), mil = w("d1", "millions"), tog = w("d1", "together.");
  return (
    <Scene t={t} from={B.s4} to={B.s5}>
      <Pic t={t} at={why} img="p5_games_ai" x={60} y={250} w={960} h={700} color={GREEN} ox={50} oy={40} dur={8} />
      <Tag t={t} at={gr} x={70} y={990} text="GRAPHICS" color={GREEN} size={44} />
      <Tag t={t} at={ga} x={390} y={990} text="GAMES" color={GREEN} size={44} />
      <Tag t={t} at={tr} x={625} y={990} text="TRAINING AI" color={GREEN} size={44} />
      <Big t={t} at={mil} x={0} y={1110} w={1080} text="MILLIONS OF CALCULATIONS" size={56} color={WHITE} align="center" />
      {t >= mil && CALC.map((c, i) => {
        const at = t >= tog ? tog : mil + 0.2 + rnd(i) * 1.0, p = eb(prog(t, at, at + 0.2));
        if (t < at) return null;
        return <div key={i} style={{ position: "absolute", left: 80 + (i % 6) * 156, top: 1195 + Math.floor(i / 6) * 70, width: 140, textAlign: "center", fontFamily: MONO, fontSize: 34, color: t >= tog ? BG : GREEN_L, background: t >= tog ? GREEN : "transparent", borderRadius: 8, opacity: clamp(p), transform: `scale(${0.6 + 0.4 * p})` }}>{c}</div>;
      })}
    </Scene>
  );
};

/* ============================================================ 5: geniuses vs team (e1) */
export const S5: React.FC<P> = ({ t }) => {
  const cpu = w("e1", "CPU"), gen = w("e1", "geniuses,"), gpu = w("e1", "GPU"), huge = w("e1", "huge");
  return (
    <Scene t={t} from={B.s5} to={B.s6}>
      <Big t={t} at={cpu} x={60} y={250} w={460} text="CPU" size={110} color={BLUE} glow />
      <Big t={t} at={gpu} x={560} y={250} w={460} text="GPU" size={110} color={GREEN} align="right" glow />
      <Pic t={t} at={cpu} img="p3_geniuses" x={50} y={400} w={470} h={700} color={BLUE} from="left" ox={50} oy={45} />
      <Pic t={t} at={gpu} img="p4_team" x={560} y={400} w={470} h={700} color={GREEN} from="right" ox={50} oy={50} />
      <Tag t={t} at={gen} x={285} y={1140} text="A FEW GENIUSES" color={BLUE} center size={38} />
      <Tag t={t} at={huge} x={795} y={1140} text="A HUGE TEAM" color={GREEN} center size={38} />
    </Scene>
  );
};

/* ============================================================ 6: follow (f1) */
export const S6: React.FC<P> = ({ t }) => {
  const f = w("f1", "Follow"), m = w("f1", "more.");
  return (
    <Scene t={t} from={B.s6} to={99}>
      <Small x={0} y={520} w={1080} text="Easy Go" o={appear(t, f)} color={WHITE} size={40} align="center" />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 590, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 210, lineHeight: 1, opacity: appear(t, f), transform: `translateY(${(1 - appear(t, f)) * 40}px)` }}>
        <span style={{ color: BLUE }}>Fol</span><span style={{ color: GREEN }}>low</span>
      </div>
      <Big t={t} at={m - 0.1} x={0} y={820} w={1080} text="for more" size={120} color={WHITE} align="center" />
    </Scene>
  );
};
void lerp; void GREY;
