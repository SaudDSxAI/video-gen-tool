import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { INK, LEAD, LS, OLIVE, ORANGE, PAPER2, RED, WHITE, clamp, eb, eo, lerp, prog, w } from "./common";
import { Drone, FILL, Fiber, Head, Jammer, Label, Noise, Photo, Radio, Scene, Stamp, Station } from "./Parts";
import { MONT, PLEX } from "./fonts";

/** scene starts (picture lead included) */
export const B = {
  s1: 0,
  s2: LS("b1") - LEAD,
  s3: LS("c1") - LEAD,
  s4: LS("d1") - LEAD,
  s5: LS("e1") - LEAD,
  s6: LS("f1") - LEAD,
};
const T = (t: number) => t; // readability

/* 1 ─ hook: a drone on a hair-thin cable */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const hair = w("a1", "hair-thin"), cab = w("a1", "cable?");
  const ring = eo(prog(t, hair, hair + 0.3));
  return (
    <Scene t={t} from={B.s1} to={B.s2}>
      <Photo t={t} at={0} img="p1_fiberdrone" x={90} y={290} w={856} h={1000} rot={-1.5} ox={45} oy={40} z0={1.0} z1={1.1} dur={6} />
      <Label t={t} at={w("a1", "advanced")} x={150} y={330} text="FIG. 1 · MODERN COMBAT DRONE" size={28} color={WHITE} w={760} />
      <svg width={1080} height={1920} style={FILL}>
        {ring > 0 && <ellipse cx={700} cy={790} rx={150 * ring} ry={110 * ring} fill="none" stroke={ORANGE} strokeWidth={9} strokeDasharray="22 12" transform={`rotate(${-25 + t * 8} 700 790)`} />}
      </svg>
      <Label t={t} at={hair} x={170} y={1120} text="GLASS FIBER" size={40} color={WHITE} lx={660} ly={850} w={500} />
      <Label t={t} at={cab} x={170} y={1172} text="≈ as thin as a hair" size={32} color={WHITE} bold={false} w={500} />
      <Stamp t={t} at={w("a2", "strange,")} x={760} y={480} text="STRANGE?" color={ORANGE} size={80} rot={-9} />
    </Scene>
  );
};

/* 2 ─ wireless link, then jamming */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const drn = w("b1", "drones"), wl = w("b1", "wireless"), com = w("b1", "communicate"), op = w("b1", "operators.");
  const dis = w("b2", "disrupted"), el = w("b2", "electronic"), jam = w("b2", "jamming.");
  const broken = 0.35 * prog(t, dis, dis + 0.3) + 0.65 * prog(t, jam, jam + 0.3);
  const wob = broken > 0.6 ? Math.sin(t * 22) * 9 * broken : 0;
  const DX = 820, DY = 560, SX = 260, SY = 1120;
  return (
    <Scene t={t} from={B.s2} to={B.s3}>
      <Photo t={t} at={B.s2} img="p2_operator" x={60} y={270} w={400} h={500} rot={-3} ox={45} oy={40} caption="radio control" o={1 - prog(t, el, el + 0.2)} />
      <Photo t={t} at={el} img="p3_jammer" x={70} y={270} w={400} h={500} rot={2.5} ox={50} oy={50} caption="jammer" />
      <svg width={1080} height={1920} style={FILL}>
        {t >= drn && <g transform={`translate(0,${(1 - eb(prog(t, drn, drn + 0.3))) * -60})`} opacity={eo(prog(t, drn, drn + 0.25))}><Drone t={t} x={DX + wob} y={DY} s={1.25} antenna rot={wob} /></g>}
        {t >= op && <g opacity={eo(prog(t, op, op + 0.25))}><Station x={SX} y={SY} s={1.2} /></g>}
        {t >= wl && <Radio t={t} x1={t >= op ? SX + 40 : 120} y1={t >= op ? SY - 110 : 1000} x2={DX - 40} y2={DY + 60} broken={broken} o={eo(prog(t, wl, wl + 0.3))} />}
        {t >= com && <Radio t={t + 0.5} x1={DX - 60} y1={DY + 80} x2={SX + 60} y2={SY - 120} broken={broken} o={eo(prog(t, com, com + 0.3)) * 0.8} color={OLIVE} />}
        {t >= el && <g opacity={eo(prog(t, el, el + 0.25))}><Jammer x={820} y={1160} s={1.3} /></g>}
        <Noise t={t} x={820} y={1100} r={520} p={prog(t, el, jam + 0.4)} dir={-115} spread={60} />
      </svg>
      <Label t={t} at={w("b1", "signals")} x={560} y={830} text="RADIO SIGNALS" size={32} />
      <Label t={t} at={dis} x={560} y={872} text="… scrambled" size={30} color={RED} bold={false} />
      <Stamp t={t} at={jam} x={800} y={380} text="JAMMED" color={RED} size={86} rot={-8} />
    </Scene>
  );
};

/* 3 ─ fiber-optic: commands up, video down, as light */
const CABLE = "M 230 1150 C 190 950, 560 980, 520 790 S 760 560, 810 520";
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const fo = w("c1", "fiber-optic"), drn = w("c1", "drones"), att = w("c1", "attention.");
  const ins = w("c2", "Instead"), rad = w("c2", "radio"), cmd = w("c2", "commands"), vid = w("c2", "live"), thin = w("c2", "ultra-thin"), pul = w("c2", "pulses"), lig = w("c2", "light.");
  const ctl = w("c3", "control"), res = w("c3", "resistant"), jam = w("c3", "jamming.");
  const intro = 1 - prog(t, ins, ins + 0.25);          // headline + spool photo, then the diagram
  const diag = eo(prog(t, ins, ins + 0.3));
  const inset = eb(prog(t, pul, pul + 0.3)) * (1 - prog(t, LS("c3") - LEAD, LS("c3") - LEAD + 0.25));
  const blink = Math.floor((t - pul) * 6) % 5;
  return (
    <Scene t={t} from={B.s3} to={B.s4}>
      <AbsoluteFill style={{ opacity: intro }}>
        <Head t={t} at={fo} x={70} y={270} text="[FIBER-OPTIC] DRONES" size={92} />
        <Photo t={t} at={drn} img="p4_spool" x={190} y={520} w={660} h={740} rot={2} ox={50} oy={45} caption="spool of glass fiber" />
        <Stamp t={t} at={att} x={800} y={400} text="ON THE RISE" color={OLIVE} size={60} rot={-6} />
      </AbsoluteFill>
      {t >= ins && (
        <AbsoluteFill style={{ opacity: diag }}>
          <svg width={1080} height={1920} style={FILL}>
            <Station x={230} y={1220} s={1.2} />
            <Drone t={t} x={830} y={470} s={1.25} spool />
            {/* radio crossed out */}
            {t >= rad && <g opacity={eo(prog(t, rad, rad + 0.25))}>
              <Radio t={t} x1={120} y1={420} x2={420} y2={420} />
              <line x1={130} y1={330} x2={420} y2={510} stroke={RED} strokeWidth={12} strokeLinecap="round" />
            </g>}
            <Fiber t={t} d={CABLE} draw={prog(t, cmd, cmd + 0.3)}
              pulses={[{ dir: 1, from: cmd + 0.15, color: ORANGE, n: 4, speed: 0.75 }, { dir: -1, from: vid, color: PAPER2, n: 3, speed: 0.6, shape: "dash" }]} />
            {inset > 0 && <g transform={`translate(790,1065) scale(${inset})`}>
              <circle r={190} fill={INK} stroke={INK} strokeWidth={10} />
              <clipPath id="fdIns"><circle r={182} /></clipPath>
              <image href={staticFile("fiberdrone/img/p5_light.jpg")} x={-200} y={-300} width={400} height={600} clipPath="url(#fdIns)" preserveAspectRatio="xMidYMid slice" />
              <circle r={190} fill="none" stroke={ORANGE} strokeWidth={8} />
            </g>}
          </svg>
          <Label t={t} at={rad} x={120} y={540} text="no radio waves" size={30} color={RED} />
          <Label t={t} at={cmd} x={600} y={690} text="COMMANDS ↑" size={34} color={ORANGE} w={400} />
          <Label t={t} at={vid} x={80} y={740} text={"LIVE VIDEO ↓"} size={34} color={OLIVE} w={420} />
          <Label t={t} at={thin} x={560} y={830} text={t >= ctl ? "CONTROL LINK" : "ULTRA-THIN CABLE"} size={30} lx={530} ly={800} w={460} />
          {inset > 0.5 && <div style={{ position: "absolute", left: 560, top: 1275, width: 460, textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 38, letterSpacing: 2, color: INK, opacity: clamp((inset - 0.5) * 2) }}>
            DATA = LIGHT <span style={{ color: ORANGE }}>{[1, 0, 1, 1, 0].map((b, i) => <span key={i} style={{ opacity: t >= lig && i === blink ? 1 : 0.55, fontWeight: 700 }}>{b}</span>)}</span>
          </div>}
          {t >= res && <svg width={1080} height={1920} style={FILL}>
            <g opacity={eo(prog(t, res, res + 0.25))}><Jammer x={860} y={1110} s={1.2} /></g>
            <Noise t={t} x={860} y={1050} r={330} p={prog(t, res, res + 0.5)} dir={-150} spread={50} />
          </svg>}
          <Stamp t={t} at={jam} x={600} y={1335} text="STILL CLEAR" color={OLIVE} size={62} rot={-5} />
        </AbsoluteFill>
      )}
    </Scene>
  );
};

/* 4 ─ the catch: weight, tangle / break, range */
const Row: React.FC<{ t: number; at: number; y: number; n: string; title: string; children?: React.ReactNode }> = ({ t, at, y, n, title, children }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.3));
  return (
    <div style={{ position: "absolute", left: 70, top: y, width: 940, height: 300, opacity: p, transform: `translateX(${(1 - p) * -40}px)`, borderTop: `4px solid ${INK}` }}>
      <div style={{ position: "absolute", left: 0, top: 22, fontFamily: PLEX, fontWeight: 700, fontSize: 34, color: OLIVE, letterSpacing: 3 }}>{n}</div>
      <div style={{ position: "absolute", left: 0, top: 74, width: 470, fontFamily: MONT, fontWeight: 900, fontSize: 70, lineHeight: 1.02, color: INK, textTransform: "uppercase" }}>{title}</div>
      {children}
    </div>
  );
};
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const ca = w("d1", "catch:"), wt = w("d1", "weight,"), tg = w("d1", "tangled"), br = w("d1", "break,"), lim = w("d1", "limits"), far = w("d1", "far"), tr = w("d1", "travel.");
  const sink = eo(prog(t, wt, wt + 0.5));
  const run = eo(prog(t, lim, tr));
  const tug = t > tr ? Math.sin((t - tr) * 30) * 6 * (1 - prog(t, tr, tr + 0.8)) : 0;
  return (
    <Scene t={t} from={B.s4} to={B.s5}>
      <Head t={t} at={w("d1", "But")} x={70} y={270} text={t >= ca ? "THE [CATCH]" : "BUT…"} size={110} />
      <Row t={t} at={wt} y={430} n="01" title="Extra weight">
        <svg width={470} height={290} style={{ position: "absolute", left: 470, top: 0 }}>
          <Drone t={t} x={235} y={100 + sink * 45} s={1.3} spool />
          <rect x={60} y={230} width={350} height={22} rx={11} fill="none" stroke={INK} strokeWidth={4} />
          <rect x={64} y={234} width={342 * (0.3 + 0.55 * sink)} height={14} rx={7} fill={ORANGE} />
          <text x={60} y={220} fontFamily={PLEX} fontWeight={700} fontSize={22} fill={INK}>LOAD</text>
        </svg>
      </Row>
      <Row t={t} at={tg} y={760} n="02" title={t >= br ? "Tangles & breaks" : "Tangles"}>
        <Photo t={t} at={tg} img="p6_tangled" x={490} y={20} w={400} h={230} rot={2} ox={50} oy={60} />
        <svg width={470} height={80} style={{ position: "absolute", left: 0, top: 210 }}>
          <path d="M 0 40 C 60 0, 80 80, 120 40 S 170 0, 190 40 C 205 70, 240 70, 230 40 S 200 10, 260 40 L 420 40" fill="none" stroke={INK} strokeWidth={5} strokeDasharray={t >= br ? "330 30 400" : "1000"} />
          {t >= br && <g opacity={1 - prog(t, br + 0.3, br + 0.8)}>{[0, 1, 2, 3, 4].map((i) => <line key={i} x1={345} y1={40} x2={345 + Math.cos(i * 1.3) * 34 * eo(prog(t, br, br + 0.3))} y2={40 + Math.sin(i * 1.3) * 34 * eo(prog(t, br, br + 0.3))} stroke={ORANGE} strokeWidth={5} strokeLinecap="round" />)}</g>}
        </svg>
      </Row>
      <Row t={t} at={lim} y={1090} n="03" title="Limited range">
        <svg width={470} height={290} style={{ position: "absolute", left: 470, top: 0 }}>
          <rect x={10} y={150} width={40} height={50} rx={6} fill={PAPER2} stroke={INK} strokeWidth={4} />
          <path d={`M 50 175 Q ${lerp(60, 230, run)} ${lerp(185, 200, run)} ${lerp(60, 380, run) + tug} ${lerp(130, 120, run)}`} fill="none" stroke={INK} strokeWidth={4} />
          <Drone t={t} x={lerp(60, 380, run) + tug} y={lerp(130, 100, run)} s={0.85} spool />
          <line x1={420} y1={40} x2={420} y2={250} stroke={RED} strokeWidth={5} strokeDasharray="14 10" opacity={eo(prog(t, far, far + 0.3))} />
          <text x={412} y={275} textAnchor="end" fontFamily={PLEX} fontWeight={700} fontSize={22} fill={RED} opacity={eo(prog(t, far, far + 0.3))}>END OF CABLE</text>
        </svg>
      </Row>
    </Scene>
  );
};

/* 5 ─ verdict: not unstoppable; a simple strand changing robotics and warfare */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const un = w("e1", "unstoppable,"), sim = w("e1", "simple"), tech = w("e1", "technology"), rob = w("e1", "robotics"), war = w("e1", "warfare.");
  const strand = "M 90 790 C 330 730, 700 850, 990 770";
  return (
    <Scene t={t} from={B.s5} to={B.s6}>
      <Head t={t} at={un} x={70} y={320} text="UNSTOPPABLE?" size={104} />
      <Stamp t={t} at={un + 0.25} x={720} y={470} text="NOT QUITE" color={RED} size={70} rot={-9} />
      <svg width={1080} height={1920} style={FILL}>
        {t >= sim && <Fiber t={t} d={strand} draw={prog(t, sim, sim + 0.4)} w={7} glow={0.35} pulses={[{ dir: 1, from: sim + 0.2, n: 5, speed: 0.6 }]} />}
        {t >= rob && <path d={`M 400 830 L 300 ${lerp(830, 960, eo(prog(t, rob, rob + 0.3)))}`} stroke={INK} strokeWidth={5} markerEnd="" />}
        {t >= war && <path d={`M 680 830 L 780 ${lerp(830, 960, eo(prog(t, war, war + 0.3)))}`} stroke={INK} strokeWidth={5} />}
      </svg>
      <Label t={t} at={tech} x={540} y={640} text="ONE SIMPLE STRAND OF GLASS" size={34} align="center" w={900} />
      {[[rob, 300, "ROBOTICS", OLIVE], [war, 780, "WARFARE", RED]].map(([at, x, txt, col], i) => {
        const a = at as number;
        if (t < a) return null;
        const p = eb(prog(t, a, a + 0.3));
        return <div key={i} style={{ position: "absolute", left: (x as number) - 210, top: 960, width: 420, textAlign: "center", transform: `scale(${0.7 + 0.3 * p})`, opacity: clamp(p), fontFamily: MONT, fontWeight: 900, fontSize: 70, color: WHITE, background: col as string, padding: "14px 0", border: `5px solid ${INK}` }}>{txt as string}</div>;
      })}
    </Scene>
  );
};

/* 6 ─ the question + follow */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const q = w("f1", "question:"), wl = w("f1", "wireless"), wd = w("f1", "wired"), one = w("f1", "one?"), fol = w("g1", "Follow");
  return (
    <Scene t={t} from={B.s6} to={999}>
      <Head t={t} at={w("f1", "Now")} x={70} y={270} text={t >= q ? "YOUR [CALL]" : "NOW…"} size={110} />
      <Photo t={t} at={wl - 0.1} img="p7_versus" x={100} y={440} w={836} h={600} rot={-1} ox={50} oy={48} z0={1.0} z1={1.06} />
      {[[wl, 300, "WIRELESS", OLIVE], [wd, 760, "WIRED", ORANGE]].map(([at, x, txt, col], i) => {
        const a = at as number;
        if (t < a) return null;
        const p = eb(prog(t, a, a + 0.3));
        return <div key={i} style={{ position: "absolute", left: (x as number) - 190, top: 1110, width: 380, textAlign: "center", transform: `scale(${0.7 + 0.3 * p})`, opacity: clamp(p), fontFamily: MONT, fontWeight: 900, fontSize: 58, color: WHITE, background: col as string, padding: "12px 0", border: `5px solid ${INK}` }}>{txt as string}</div>;
      })}
      <Stamp t={t} at={one} x={530} y={1150} text="?" color={INK} size={120} rot={0} out={fol - 0.05} />
      <Stamp t={t} at={fol} x={540} y={1300} text="FOLLOW FOR MORE" color={OLIVE} size={62} rot={-4} />
    </Scene>
  );
};
export { T };
