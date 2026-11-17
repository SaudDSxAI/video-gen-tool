import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import plan from "../../public/dt_a2a/plan.json";

export const A2A_TOTAL = Math.ceil(plan.TOTAL * 30);
const BG = "#EFE6D5", FLOOR = "#F7F1E4", WALL = "#2B3A32", DESK = "#D9C7A4", DS = "#BFAA82", TERRA = "#C65A3A", GREEN = "#2F5D4A", MUST = "#D9A441", SAGE = "#7A8F6B", PAPER = "#FFFDF6", INK = "#232323", RUG = "#E9DCC3", SKIN = "#F0D5B8";
const FONT = "PoppinsA2A";
const EV: any = (plan as any).ev;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t: number, a: number, d: number) => clamp((t - a) / d);
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eb = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const popS = (t: number, a: number, d = 0.35) => (t < a ? 0 : eb(prog(t, a, d)));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const HX = [240, 540, 840];
const NAMES = ["FLIGHT", "HOTEL", "CALENDAR"];
const HC = [GREEN, MUST, SAGE];

const KEYS: number[][] = [
  [0, 540, 735, 1, 0],
  [EV.cam_comp, 540, 430, 1.3, 0.9],
  [EV.cam_badge, 540, 570, 1.25, 0.9],
  [EV.cam_wide1, 540, 735, 1, 0.8],
  [EV.cam_cards, 540, 500, 1.2, 0.9],
  [EV.cam_card, 240, 675, 1.5, 0.9],
  [EV.cam_wide2, 540, 735, 1, 0.9],
  [EV.cam_task1, 400, 700, 1.1, 0.8],
  [EV.cam_task2, 240, 400, 1.6, 0.8],
  [EV.cam_q, 390, 690, 1.05, 0.9],
  [EV.cam_res, 540, 900, 1.3, 0.9],
  [EV.cam_wide3, 540, 735, 1, 0.8],
  [EV.cam_plan, 540, 980, 1.4, 0.9],
  [EV.cam_hid, 540, 520, 1.15, 0.9],
  [EV.cam_mcp, 540, 735, 1, 0.5],
];
const cam = (t: number) => {
  let c = { x: KEYS[0][1], y: KEYS[0][2], s: KEYS[0][3] };
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i];
    if (t < k[0]) break;
    const p = eio(prog(t, k[0], k[4]));
    c = { x: lerp(c.x, k[1], p), y: lerp(c.y, k[2], p), s: lerp(c.s, k[3], p) };
  }
  return c;
};

const Tx = ({ x, y, t, s = 30, w = 700, fill = INK, a = "middle", ls = 0, op = 1 }: any) => (
  <text x={x} y={y} textAnchor={a} fontFamily={FONT} fontWeight={w} fontSize={s} fill={fill} letterSpacing={ls} opacity={op}>{t}</text>
);
const Pill = ({ x, y, w, h = 44, t, bg = INK, fg = "#fff", s = 22, stroke = "none", op = 1 }: any) => (
  <g opacity={op}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} stroke={stroke} strokeWidth={3} /><Tx x={x} y={y + s * 0.36} t={t} s={s} w={800} fill={fg} /></g>
);
const Person = ({ x, y, col, s = 1, bob = 0 }: any) => (
  <g transform={`translate(${x},${y + bob}) scale(${s})`}>
    <ellipse cx={0} cy={8} rx={27} ry={15} fill={col} stroke={INK} strokeWidth={2.5} />
    <circle cx={0} cy={-2} r={14} fill={SKIN} stroke={INK} strokeWidth={2.5} />
    <path d="M-14,-4 Q0,-24 14,-4 Q0,-12 -14,-4Z" fill={INK} />
  </g>
);
const Desk = ({ x, y, w, h, shape = "rect", fill = DESK }: any) => {
  if (shape === "round") return <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2 + 6} fill={fill} stroke={INK} strokeWidth={3} />;
  return (<g><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={shape === "soft" ? 36 : 8} fill={fill} stroke={INK} strokeWidth={3} />{shape === "rect" && <rect x={x - w / 2} y={y + h / 2 - 8} width={w} height={8} fill={DS} />}</g>);
};
const Laptop = ({ x, y, col, s = 1, t = 0, typing = false }: any) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-30} y={-20} width={60} height={40} rx={5} fill={INK} />
    <rect x={-25} y={-15} width={50} height={30} rx={2} fill={col} />
    {typing && [0, 1, 2].map((i) => <rect key={i} x={-21} y={-11 + i * 9} width={8 + (Math.sin(t * 7 + i * 2) + 1) * 12} height={4} rx={2} fill="#fff" opacity={0.85} />)}
  </g>
);
const PaperDoc = ({ x, y, w, h, col, rot = 0, sc = 1, children }: any) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${sc})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={col} stroke={INK} strokeWidth={3} />
    {children}
  </g>
);
const Hatch = ({ x, y, w, h, op }: any) => (
  <g opacity={op}>
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={DS} stroke={INK} strokeWidth={3} />
    {Array.from({ length: Math.floor(w / 10) }).map((_, i) => <line key={i} x1={x - w / 2 + 6 + i * 10} y1={y + h / 2} x2={x - w / 2 + 16 + i * 10} y2={y - h / 2} stroke={INK} strokeWidth={1.5} opacity={0.3} />)}
    <rect x={x - 14} y={y - 4} width={28} height={20} rx={4} fill={INK} /><path d={`M${x - 8},${y - 4} v-8 a8,8 0 0 1 16,0 v8`} fill="none" stroke={INK} strokeWidth={4} />
  </g>
);

const A2aMainInner = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const E = EV;
  const c = cam(t);

  // ---------- world ----------
  const officeOp = prog(t, E.you - 0.25, 0.4);
  const helperVis = (i: number) => popS(t, [E.h1, E.h2, E.h3][i], 0.4);
  const mainVis = popS(t, E.you - 0.1, 0.4);
  const labP = popS(t, E.main, 0.35);
  const compOn = t >= E.plates;
  const symT = t - E.symbols;
  const unifyP = prog(t, E.unify, 0.35);
  const hatchOp = prog(t, E.hidden, 0.3);
  const shapes = ["round", "rect", "soft"];
  const deskTint = ["#E3C9A0", "#CFC3AA", "#D8CDB0"];
  const working = t > E.work && t < E.s5;
  const bobOf = (i: number) => (i === 0 && working ? Math.sin(t * 9) * 2.5 : 0);

  // task paper (terra)
  const tp = prog(t, E.taskfly, E.tasklands - E.taskfly);
  const taskShown = t >= E.task && t < E.resultdepart - 0.3;
  const st2 = eio(prog(t, E.tmonday + 1.0, 0.6));
  const tpx = lerp(lerp(540, 240, eio(tp)), 118, st2), tpy = lerp(lerp(985, 345, eio(tp)), 575, st2);
  const tpS = (t < E.taskfly ? 0.55 * popS(t, E.task, 0.3) : lerp(0.55, 1.0, eo(tp))) * lerp(1, 0.5, st2);
  const tfind = t >= E.tfind, tfl = t >= E.tflight - 0.1, tfor = t >= E.tflight + 0.12, tmon = t >= E.tmonday - 0.05;

  // result paper (green): flight helper -> IN tray
  const rp = prog(t, E.resultdepart, E.resultland - E.resultdepart);
  const resShown = t >= E.resultdepart;
  const rx = lerp(240, 690, eio(rp)), ry = lerp(330, 985, eio(rp));
  const rS = lerp(1.0, 0.6, eio(rp));
  const rText = t >= E.rflight - 0.1;
  const combP = (k: number) => prog(t, E.comb + k * 0.35, 0.9);
  const fold = prog(t, E.plan, 0.5);

  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {/* ---------- WORLD ---------- */}
        <g opacity={officeOp} transform={`translate(540,775) scale(${c.s}) translate(${-c.x},${-c.y})`}>
          <rect x={60} y={170} width={960} height={1120} rx={12} fill={FLOOR} stroke={WALL} strokeWidth={14} />
          <rect x={260} y={850} width={560} height={420} rx={26} fill={RUG} />
          <rect x={92} y={1276} width={90} height={28} fill={BG} />
          <path d="M92,1280 A90,90 0 0 1 182,1190" stroke={INK} strokeWidth={3} fill="none" strokeDasharray="6 8" opacity={0.4} />
          {[[100, 700], [980, 700], [980, 1230], [100, 420]].map((p, i) => (<g key={i}><circle cx={p[0]} cy={p[1]} r={24} fill={SAGE} stroke={INK} strokeWidth={3} /><circle cx={p[0]} cy={p[1]} r={8} fill={INK} opacity={0.3} /></g>))}

          {/* paths main <-> helpers */}
          {HX.map((hx, i) => {
            const p = prog(t, [E.h1, E.h2, E.h3][i] + 0.2, 0.5);
            return <path key={i} d={`M${hx},545 L${hx},700 L540,860`} stroke={INK} strokeWidth={4} fill="none" strokeDasharray="4 12" strokeLinecap="round" opacity={0.5 * p} />;
          })}

          {/* helpers */}
          {HX.map((hx, i) => {
            const v = helperVis(i);
            if (v <= 0) return null;
            const shape = compOn ? shapes[i] : "rect";
            const fill = compOn ? deskTint[i] : DESK;
            return (
              <g key={i} transform={`translate(${hx},${310}) scale(${v}) translate(${-hx},${-310})`} opacity={Math.min(1, v)}>
                <Desk x={hx} y={310} w={i === 0 ? 230 : 240} h={120} shape={shape} fill={fill} />
                <Laptop x={hx} y={305} col={HC[i]} s={1.3} t={t} typing={i === 0 && working} />
                {i === 0 && <g transform={`translate(${hx - 88},288)`}><path d="M0,0 l38,15 l-38,15 l9,-15z" fill={INK} /></g>}
                {i === 1 && <g transform={`translate(${hx + 84},290)`}><circle cx={0} cy={0} r={9} fill="none" stroke={INK} strokeWidth={4} /><rect x={8} y={-3} width={26} height={6} fill={INK} /></g>}
                {i === 2 && <g transform={`translate(${hx + 70},270)`}><rect x={0} y={0} width={44} height={52} rx={5} fill={PAPER} stroke={INK} strokeWidth={3} /><rect x={0} y={0} width={44} height={14} rx={5} fill={TERRA} /><circle cx={12} cy={32} r={4} fill={INK} /><circle cx={30} cy={32} r={4} fill={TERRA} /></g>}
                <Person x={hx} y={480} col={HC[i]} s={1.75} bob={bobOf(i)} />
                <Pill x={hx} y={205} w={176} h={44} t={NAMES[i]} s={22} />
                {compOn && <Pill x={hx} y={372} w={150} h={32} t={["COMPANY X", "COMPANY Y", "COMPANY Z"][i]} bg={PAPER} fg={INK} s={15} stroke={INK} op={popS(t, E.plates + i * 0.0, 0.3)} />}
              </g>
            );
          })}

          {/* main desk and agent */}
          <Desk x={540} y={1000} w={400} h={130} />
          <Laptop x={540} y={992} col={TERRA} s={1.4} t={t} typing={t > E.read && t < E.read + 2} />
          <g transform="translate(690,988)"><rect x={-48} y={-26} width={96} height={52} rx={6} fill={TERRA} stroke={INK} strokeWidth={3} /><Tx x={0} y={9} t="IN" s={26} w={800} fill="#fff" /></g>
          <g transform="translate(398,990)"><rect x={-22} y={-26} width={44} height={52} rx={4} fill={PAPER} stroke={INK} strokeWidth={3} transform="rotate(-6)" /><rect x={-18} y={-22} width={44} height={52} rx={4} fill={PAPER} stroke={INK} strokeWidth={3} transform="rotate(6)" /></g>
          {mainVis > 0 && (<g transform={`translate(540,1150) scale(${mainVis}) translate(-540,-1150)`}><Person x={540} y={1150} col={TERRA} s={2.2} /></g>)}
          {labP > 0 && (<g><g transform={`translate(540,1262) scale(${labP}) translate(-540,-1262)`}><Pill x={540} y={1262} w={250} h={46} t="MAIN AGENT" bg={TERRA} s={22} /></g>
            {t < E.main + 1.3 && <circle cx={540} cy={1155} r={70 + (t - E.main) * 70} fill="none" stroke={TERRA} strokeWidth={7} opacity={1 - prog(t, E.main, 1.3)} />}</g>)}

          {/* the main agent is asked */}
          {t > E.you && t < E.main + 1.4 && (
            <g opacity={t < E.main + 1 ? 1 : 1 - prog(t, E.main + 1, 0.4)}>
              <g transform={`translate(300,1195) scale(${popS(t, E.you, 0.4)})`}><rect x={-190} y={-44} width={380} height={88} rx={30} fill={PAPER} stroke={INK} strokeWidth={3} /><path d="M185,-34 L232,-50 L185,12Z" fill={PAPER} stroke={INK} strokeWidth={3} /><Tx x={0} y={-6} t="Plan my" s={26} w={800} /><Tx x={0} y={26} t="business trip" s={26} w={800} /></g>
            </g>
          )}

          {/* "different languages" bubbles over helpers */}
          {t >= E.symbols && t < E.googleland && HX.map((hx, i) => {
            const sh = Math.sin(symT * 14 + i) * (t < E.unify ? 2 : 0);
            const sym = ["{ }", "< >", "01"][i];
            const o = 1 - unifyP;
            const aOp = unifyP;
            return (
              <g key={i} transform={`translate(${hx + sh},625) scale(${popS(t, E.symbols + i * 0.12, 0.35)})`}>
                <rect x={-62} y={-34} width={124} height={68} rx={26} fill={PAPER} stroke={INK} strokeWidth={3} />
                <Tx x={0} y={11} t={sym} s={34} w={800} op={o} />
                <Tx x={0} y={11} t="A2A" s={34} w={800} fill={TERRA} op={aOp} />
                {o > 0.3 && <g transform="translate(52,-38)"><circle r={17} fill={TERRA} /><Tx x={0} y={8} t="?" s={22} w={800} fill="#fff" /></g>}
              </g>
            );
          })}
          {/* A2A badge */}
          {t >= E.badge && t < E.googleland && (
            <g transform={`translate(540,800) scale(${popS(t, E.badge, 0.45)})`}>
              {HX.map((hx, i) => <line key={i} x1={0} y1={-60} x2={hx - 540} y2={-170} stroke={INK} strokeWidth={4} strokeDasharray="4 10" opacity={prog(t, E.protocol, 0.5) * 0.7} />)}
              <rect x={-170} y={-65} width={340} height={130} rx={26} fill={TERRA} stroke={INK} strokeWidth={4} />
              <Tx x={0} y={14} t="A2A" s={70} w={800} fill="#fff" />
              <Tx x={0} y={46} t="one common language" s={20} w={600} fill="#fff" />
            </g>
          )}

          {/* mini agent cards on desks */}
          {t >= E.minicards && HX.map((hx, i) => {
            const v = popS(t, E.minicards + i * 0.22, 0.35);
            const big = i === 0 ? prog(t, E.card, 0.55) : 0;
            return (
              <g key={i} opacity={i === 0 && t >= E.card ? 0 : 1} transform={`translate(${hx + 120},392) rotate(-6) scale(${v})`}>
                <rect x={-46} y={-30} width={92} height={60} rx={8} fill={PAPER} stroke={INK} strokeWidth={3} /><rect x={-46} y={-30} width={92} height={18} rx={8} fill={HC[i]} /><rect x={-34} y={-2} width={44} height={5} fill={INK} opacity={0.5} /><rect x={-34} y={9} width={30} height={5} fill={INK} opacity={0.5} />
              </g>
            );
          })}
          {/* big Agent Card for flight helper */}
          {t >= E.card && t < E.s2 - 0.1 && (() => {
            const v = eo(prog(t, E.card, 0.55));
            const px = lerp(360, 240, v), py = lerp(392, 860, v), sc = lerp(0.3, 1, v);
            return (
              <g transform={`translate(${px},${py}) scale(${sc})`}>
                <rect x={-190} y={-170} width={380} height={340} rx={22} fill={PAPER} stroke={INK} strokeWidth={4} />
                <rect x={-190} y={-170} width={380} height={68} rx={22} fill={GREEN} /><rect x={-190} y={-130} width={380} height={28} fill={GREEN} />
                <circle cx={-148} cy={-136} r={22} fill={SKIN} stroke={INK} strokeWidth={3} />
                <Tx x={-110} y={-126} t="FLIGHT AGENT" s={26} w={800} fill="#fff" a="start" />
                <Tx x={-160} y={-70} t="WHAT I CAN DO" s={15} w={800} fill={TERRA} a="start" />
                <Tx x={-160} y={-38} t="• Search flights" s={24} w={600} a="start" />
                <Tx x={-160} y={-6} t="• Book tickets" s={24} w={600} a="start" />
                <Tx x={-160} y={26} t="• Send updates" s={24} w={600} a="start" />
                <rect x={-172} y={-62} width={344} height={102} rx={10} fill="none" stroke={TERRA} strokeWidth={4} opacity={prog(t, E.skills, 0.3) * (1 - prog(t, E.addr - 0.2, 0.2))} />
                <line x1={-160} y1={54} x2={160} y2={54} stroke={DS} strokeWidth={3} />
                <Tx x={-160} y={90} t="HOW TO REACH ME" s={15} w={800} fill={TERRA} a="start" />
                <Tx x={-160} y={126} t="agent-card.json" s={26} w={600} a="start" />
                <rect x={-172} y={100} width={344} height={42} rx={10} fill="none" stroke={TERRA} strokeWidth={4} opacity={prog(t, E.addr, 0.3)} />
                <g opacity={prog(t, E.card + 0.4, 0.25) * (1 - prog(t, E.addrbar - 0.05, 0.15))}><Pill x={0} y={-224} w={230} h={42} t="AGENT CARD" bg={TERRA} s={19} /></g>
                {t >= E.addrbar && (
                  <g transform={`translate(0,-224) scale(${popS(t, E.addrbar, 0.4)})`}>
                    <rect x={-190} y={-38} width={380} height={76} rx={22} fill={PAPER} stroke={INK} strokeWidth={4} />
                    <circle cx={-156} cy={0} r={19} fill="none" stroke={INK} strokeWidth={3.5} /><ellipse cx={-156} cy={0} rx={8} ry={19} fill="none" stroke={INK} strokeWidth={3} /><line x1={-175} y1={0} x2={-137} y2={0} stroke={INK} strokeWidth={3} />
                    <Tx x={-124} y={-6} t="flight-agent.example.com" s={19} w={700} a="start" />
                    <Tx x={-124} y={22} t="/.well-known/agent-card.json" s={17} w={700} a="start" fill={TERRA} />
                    <g transform="translate(150,-50) rotate(5)"><rect x={-40} y={-14} width={80} height={28} rx={14} fill={INK} /><Tx x={0} y={6} t="example" s={14} w={800} fill="#fff" /></g>
                  </g>
                )}
                {t >= E.server && <g transform={`translate(0,-298) scale(${popS(t, E.server, 0.35)})`}><Pill x={0} y={0} w={300} h={42} t="ON ITS OWN SERVER" bg={INK} s={18} /></g>}
              </g>
            );
          })()}

          {/* step 2: main reads cards, picks helpers */}
          {t >= E.read && t < E.s3 && HX.map((hx, i) => {
            const pk = prog(t, E.pick + i * 0.45, 0.3);
            const rd = prog(t, E.read, 0.5);
            return (
              <g key={i}>
                <path d={`M540,1090 L${hx},520`} stroke={pk > 0 ? TERRA : INK} strokeWidth={pk > 0 ? 6 : 3} fill="none" strokeDasharray={pk > 0 ? "0" : "3 9"} opacity={rd * (pk > 0 ? 0.9 : 0.4)} />
                {pk > 0 && <rect x={hx - 125} y={165 + 25} width={250} height={420} rx={26} fill="none" stroke={TERRA} strokeWidth={6} opacity={pk} />}
              </g>
            );
          })}

          {/* progress and question (step 4) */}
          {t >= E.work && t < E.s5 + 0.2 && (
            <g>
              <g transform={`translate(380,470) scale(${popS(t, E.work, 0.3)})`}><rect x={-92} y={-20} width={184} height={40} rx={20} fill={PAPER} stroke={INK} strokeWidth={3} /><rect x={-82} y={-10} width={164 * prog(t, E.work + 0.2, 2.6)} height={20} rx={10} fill={GREEN} /><Tx x={0} y={-30} t="working..." s={17} w={700} /></g>
              {t >= E.progress && t < E.question + 0.2 && [0, 1].map((k) => {
                const p = prog(t, E.progress + k * 0.55, 0.9);
                return p > 0 && p < 1 ? <g key={k} transform={`translate(${lerp(300, 440, p)},${lerp(560, 760, p)})`} opacity={1 - Math.abs(p - 0.5) * 1.2}><Pill x={0} y={0} w={190} h={38} t={k ? "3 flights found" : "searching..."} bg={PAPER} fg={INK} s={16} stroke={INK} /></g> : null;
              })}
              {t >= E.question && (
                <g transform={`translate(${lerp(330, 360, prog(t, E.question, 0.9))},${lerp(580, 640, prog(t, E.question, 0.9))}) scale(${popS(t, E.question, 0.35)})`}>
                  <rect x={-130} y={-32} width={260} height={64} rx={26} fill={PAPER} stroke={INK} strokeWidth={3} /><Tx x={0} y={9} t="Which airport?" s={26} w={800} />
                </g>
              )}
              {t >= E.answer && (
                <g transform={`translate(${lerp(540, 460, eo(prog(t, E.answer, 0.9)))},${lerp(900, 700, eo(prog(t, E.answer, 0.9)))}) scale(${popS(t, E.answer, 0.35)})`}>
                  <rect x={-122} y={-32} width={244} height={64} rx={26} fill={TERRA} stroke={INK} strokeWidth={3} /><Tx x={0} y={9} t="Dubai (example)" s={22} w={800} fill="#fff" />
                </g>
              )}
            </g>
          )}

          {/* task paper (terracotta) */}
          {taskShown && (
            <PaperDoc x={tpx} y={tpy} w={290} h={190} col={TERRA} rot={lerp(-6, 3, eio(tp))} sc={tpS}>
              <Tx x={0} y={-52} t="TASK" s={20} w={800} fill="#fff" ls={4} />
              <Tx x={0} y={-8} t={(tfind ? "Find " : "") + (tfl ? "a flight" : "")} s={32} w={800} fill="#fff" />
              <Tx x={0} y={32} t={(tfor ? "for " : "") + (tmon ? "Monday" : "")} s={32} w={800} fill="#fff" />
              <rect x={-52} y={52} width={104} height={28} rx={14} fill="#fff" /><Tx x={0} y={72} t="example" s={16} w={800} fill={TERRA} />
            </PaperDoc>
          )}

          {/* result paper (green) + artifact tag */}
          {resShown && (
            <PaperDoc x={rx} y={ry} w={290} h={190} col={GREEN} rot={lerp(5, -4, eio(rp))} sc={rS * (t < E.comb ? 1 : 1)}>
              <Tx x={0} y={-52} t="RESULT" s={20} w={800} fill="#fff" ls={4} />
              <Tx x={0} y={-8} t={rText ? "Flight" : ""} s={34} w={800} fill="#fff" />
              <Tx x={0} y={32} t={rText ? "booked ✓" : ""} s={34} w={800} fill="#fff" />
              <rect x={-52} y={52} width={104} height={28} rx={14} fill="#fff" /><Tx x={0} y={72} t="example" s={16} w={800} fill={GREEN} />
            </PaperDoc>
          )}
          {t >= E.artifact && t < E.comb + 0.3 && (
            <g transform={`translate(${rx + 140},${ry - 110}) scale(${popS(t, E.artifact, 0.35)})`}><Pill x={0} y={0} w={170} h={46} t="ARTIFACT" bg={TERRA} s={22} /><path d="M-30,24 L-60,58" stroke={TERRA} strokeWidth={5} /></g>
          )}

          {/* combine: other results and trip plan */}
          {t >= E.comb && [1, 2].map((i) => {
            const p = eio(combP(i - 1));
            const px = lerp(HX[i], 600 + (i - 1) * 20, p), py = lerp(330, 980 + (i - 1) * 6, p);
            return <g key={i} opacity={1 - fold}><PaperDoc x={px} y={py} w={220} h={140} col={GREEN} sc={lerp(1, 0.6, p)} rot={i === 1 ? -4 : 4}><Tx x={0} y={-6} t={i === 1 ? "Hotel" : "Meetings"} s={26} w={800} fill="#fff" /><Tx x={0} y={28} t={i === 1 ? "booked ✓" : "set ✓"} s={26} w={800} fill="#fff" /></PaperDoc></g>;
          })}
          {t >= E.plan && (
            <g transform={`translate(540,990) scale(${popS(t, E.plan, 0.45)})`}>
              <path d="M-210,-110 L-210,-130 Q-210,-146 -194,-146 L-110,-146 L-92,-126 L210,-126 L210,120 L-210,120Z" fill={TERRA} stroke={INK} strokeWidth={4} />
              <Tx x={0} y={-80} t="TRIP PLAN" s={40} w={800} fill="#fff" />
              {["Flight booked", "Hotel booked", "Meetings set"].map((r, i) => (
                <g key={i} opacity={prog(t, E.plan + 0.1 + i * 0.3, 0.25)} transform={`translate(0,${-28 + i * 52})`}>
                  <rect x={-180} y={-22} width={360} height={44} rx={10} fill={PAPER} stroke={INK} strokeWidth={2.5} />
                  <circle cx={-152} cy={0} r={13} fill={GREEN} /><Tx x={-152} y={7} t="✓" s={18} w={800} fill="#fff" />
                  <Tx x={-124} y={9} t={r} s={26} w={700} a="start" />
                </g>
              ))}
            </g>
          )}

          {/* hidden inside */}
          {hatchOp > 0 && HX.map((hx, i) => (<g key={i}><Hatch x={hx} y={305} w={84} h={58} op={hatchOp} /><g opacity={hatchOp}><Pill x={hx} y={372} w={196} h={34} t="INSIDE IS HIDDEN" bg={INK} s={14} /></g></g>))}
        </g>

        {/* ---------- OVERLAYS ---------- */}
        {/* title card */}
        {t < E.you + 0.3 && (() => {
          const out = prog(t, E.you - 0.3, 0.45);
          const a = popS(t, E.title, 0.5);
          return (
            <g opacity={1 - out} transform={`translate(0,${-out * 120})`}>
              <rect width={1080} height={1920} fill={BG} />
              <g transform={`translate(540,640) scale(${a})`}><Tx x={0} y={0} t="A2A" s={400} w={800} /></g>
              <g opacity={prog(t, 1.2, 0.4)}><Tx x={540} y={760} t="AGENT-TO-AGENT PROTOCOL" s={36} w={700} ls={5} fill={TERRA} /></g>
              <g opacity={prog(t, 1.6, 0.4)}>
                <Person x={250} y={1040} col={GREEN} s={3} /><Person x={830} y={1040} col={TERRA} s={3} />
                {[0, 1, 2].map((k) => <circle key={k} cx={540 + (k - 1) * 40} cy={940} r={9} fill={INK} opacity={0.25 + 0.75 * Math.max(0, Math.sin(t * 7 - k))} />)}
                <g transform={`translate(${t % 1.6 < 0.8 ? 330 : 750},820)`}><rect x={-80} y={-34} width={160} height={68} rx={26} fill={PAPER} stroke={INK} strokeWidth={3} /><Tx x={0} y={11} t={t % 1.6 < 0.8 ? "{ }" : "01"} s={32} w={800} /></g>
              </g>
            </g>
          );
        })()}
        {/* step tags */}
        {[[E.s1, E.s2 - 0.1, 1, "Discovery"], [E.s2, E.s3 - 0.1, 2, "Pick a helper"], [E.s3, E.s4 - 0.1, 3, "Send a task"], [E.s4, E.s5 - 0.1, 4, "Work and ask"], [E.s5, E.comb - 0.2, 5, "Send back the result"]].map((s: any, i) => {
          if (t < s[0] || t > s[1]) return null;
          const p = eo(prog(t, s[0], 0.35));
          const w = 150 + (s[3] as string).length * 17;
          return (
            <g key={i} transform={`translate(0,${(1 - p) * -90})`} opacity={p}>
              <rect x={90} y={160} width={w} height={56} rx={28} fill={INK} /><circle cx={122} cy={188} r={19} fill={TERRA} /><Tx x={122} y={197} t={String(s[2])} s={24} w={800} fill="#fff" />
              <Tx x={156} y={198} t={s[3]} s={27} w={700} fill="#fff" a="start" />
            </g>
          );
        })}
        {t >= E.howit && t < E.s1 - 0.05 && <g opacity={eo(prog(t, E.howit, 0.3))}><Pill x={540} y={188} w={420} h={56} t="HOW IT WORKS" bg={INK} s={28} /></g>}
        {/* Google / Linux tags */}
        {t >= E.google && t < E.googleout && (() => {
          const a = eo(prog(t, E.google, 0.4)), o = 1 - prog(t, E.googleout - 0.4, 0.4);
          const b = popS(t, E.googleopen, 0.35), c2 = popS(t, E.linux, 0.35);
          return (
            <g opacity={o}>
              <rect width={1080} height={1920} fill={BG} opacity={a * 0.9} />
              <g transform={`translate(${lerp(-700, 540, a)},560)`}><rect x={-330} y={-60} width={660} height={120} rx={60} fill={PAPER} stroke={INK} strokeWidth={5} /><Tx x={0} y={16} t="CREATED BY GOOGLE" s={46} w={800} /></g>
              <g transform={`translate(540,760) scale(${b})`}><rect x={-330} y={-60} width={660} height={120} rx={60} fill={INK} /><Tx x={0} y={16} t="AN OPEN STANDARD" s={46} w={800} fill="#fff" /></g>
              <g transform={`translate(540,960) scale(${c2})`}><rect x={-330} y={-60} width={660} height={120} rx={60} fill={TERRA} stroke={INK} strokeWidth={5} /><Tx x={0} y={16} t="LINUX FOUNDATION" s={46} w={800} fill="#fff" /></g>
            </g>
          );
        })()}
        {/* MCP vs A2A + team */}
        {t >= E.mcpq - 0.3 && (() => {
          const base = prog(t, E.mcpq - 0.3, 0.4);
          const teamP = prog(t, E.team - 0.1, 0.5);
          const q = prog(t, E.mcpq, 0.3);
          return (
            <g opacity={base}>
              <rect width={1080} height={1920} fill={BG} />
              <g opacity={1 - teamP}>
                {/* MCP panel */}
                <g opacity={prog(t, E.mcppanel, 0.3)}>
                  <rect x={90} y={230} width={900} height={500} rx={36} fill={FLOOR} stroke={INK} strokeWidth={5} />
                  <Pill x={230} y={230} w={170} h={56} t="MCP" bg={TERRA} s={30} />
                  <Person x={260} y={500} col={TERRA} s={2.4} /><Tx x={260} y={620} t="AGENT" s={26} w={800} />
                  <g opacity={prog(t, E.tools - 0.4, 0.3)}><path d="M360,500 L610,500" stroke={INK} strokeWidth={6} /><path d="M610,500 l-26,-16 v32z" transform="translate(52,0)" fill={INK} /></g>
                  <g transform={`translate(780,440) scale(${popS(t, E.tools, 0.4)})`}>
                    <ellipse cx={0} cy={-52} rx={70} ry={22} fill={PAPER} stroke={INK} strokeWidth={4} /><path d="M-70,-52 v100 a70,22 0 0 0 140,0 v-100" fill={PAPER} stroke={INK} strokeWidth={4} /><path d="M-70,-8 a70,22 0 0 0 140,0" fill="none" stroke={INK} strokeWidth={4} /><path d="M-70,34 a70,22 0 0 0 140,0" fill="none" stroke={INK} strokeWidth={4} />
                    <Tx x={0} y={118} t="TOOLS + DATA" s={26} w={800} />
                  </g>
                </g>
                {/* A2A panel */}
                <g opacity={prog(t, E.a2a2, 0.3)}>
                  <rect x={90} y={790} width={900} height={500} rx={36} fill={FLOOR} stroke={INK} strokeWidth={5} />
                  <Pill x={230} y={790} w={170} h={56} t="A2A" bg={GREEN} s={30} />
                  <Person x={260} y={1060} col={GREEN} s={2.4} /><Tx x={260} y={1180} t="AGENT" s={26} w={800} />
                  <Person x={820} y={1060} col={MUST} s={2.4} /><Tx x={820} y={1180} t="AGENT" s={26} w={800} />
                  <g opacity={prog(t, E.link, 0.3)}><path d="M370,1060 L710,1060" stroke={INK} strokeWidth={6} /><path d="M370,1060 l26,-16 v32z M710,1060 l-26,-16 v32z" fill={INK} /></g>
                </g>
                {t < E.mcppanel + 0.25 && <g opacity={q * (1 - prog(t, E.mcppanel - 0.15, 0.3))} transform={`translate(540,${760})`}><Tx x={0} y={0} t="MCP?" s={260} w={800} /></g>}
              </g>
              {teamP > 0 && (
                <g opacity={teamP}>
                  <circle cx={540} cy={740} r={300 + prog(t, E.teamhit, 0.5) * 30} fill="none" stroke={TERRA} strokeWidth={6} strokeDasharray="4 14" opacity={1 - prog(t, E.teamhit, 0.9) * 0.5} />
                  {[[540, 440, TERRA], [840, 740, GREEN], [540, 1040, MUST], [240, 740, SAGE]].map((p: any, i) => <g key={i} transform={`translate(${p[0]},${p[1]}) scale(${popS(t, E.team + i * 0.08, 0.4)}) translate(${-p[0]},${-p[1]})`}><Person x={p[0]} y={p[1]} col={p[2]} s={2.2} bob={Math.sin(t * 5 + i) * 4} /></g>)}
                  <g transform={`translate(540,760) scale(${popS(t, E.team + 0.2, 0.5)})`}><Tx x={0} y={0} t="TEAM" s={118} w={800} /></g>
                </g>
              )}
            </g>
          );
        })()}
        {/* captions */}
        {(plan as any).capItems.map((cp: any, i: number) => {
          if (t < cp.t0 || t >= cp.t1) return null;
          const op = clamp((t - cp.t0) / 0.1);
          const fs = cp.text.length > 27 ? 44 : 50;
          return <g key={i} opacity={op}><rect x={120} y={1340} width={840} height={84} rx={42} fill={PAPER} opacity={0.96} /><Tx x={540} y={1397} t={cp.text} s={fs} w={700} /></g>;
        })}
      </svg>
      <Audio src={staticFile("dt_a2a/voice.mp3")} volume={1} />
      <Audio src={staticFile("dt_a2a/sfx.mp3")} volume={0.22} />
    </AbsoluteFill>
  );
};

export const A2aMain: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    const f = (file: string, weight: string) => new FontFace(FONT, `url(${staticFile(`dt_a2a/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all([f("poppins-latin-600-normal.woff2", "600"), f("poppins-latin-700-normal.woff2", "700"), f("poppins-latin-800-normal.woff2", "800")].map((x) => x.load())).then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  return <A2aMainInner />;
};
