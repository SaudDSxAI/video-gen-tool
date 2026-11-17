import React from "react";
import { MONT } from "../fonts";
import { CORAL, COBALT, INK, LEMON, PAPER, WHITE, Paper, Pill, Room, Vac, clamp, eio, eo, lerp, lin, pop, prog, useBoil, useScene } from "./common";

const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
const BASE = { x: 270, y: 990 };
const L1 = 400;
const L2 = 330;
const rad = (d: number) => (d * Math.PI) / 180;

const fk = (a1: number, a2: number) => {
  const p1 = { x: BASE.x + L1 * Math.cos(rad(a1)), y: BASE.y + L1 * Math.sin(rad(a1)) };
  const abs = a1 + a2;
  const p2 = { x: p1.x + L2 * Math.cos(rad(abs)), y: p1.y + L2 * Math.sin(rad(abs)) };
  return { p1, p2, abs };
};

const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const pt = (a: number) => `${cx + r * Math.cos(rad(a))} ${cy + r * Math.sin(rad(a))}`;
  return `M${pt(a0)} A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${pt(a1)}`;
};

const Arm: React.FC<{ a1: number; a2: number; chips?: boolean; pulse?: number; handScale?: number }> = ({ a1, a2, chips = true, pulse = 0, handScale = 1 }) => {
  const { p1, p2, abs } = fk(a1, a2);
  return (
    <g>
      {/* floor */}
      <line x1={60} y1={BASE.y + 62} x2={1020} y2={BASE.y + 62} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      {/* base */}
      <path d={`M${BASE.x - 120} ${BASE.y + 62} L${BASE.x - 80} ${BASE.y + 6} L${BASE.x + 80} ${BASE.y + 6} L${BASE.x + 120} ${BASE.y + 62} Z`} fill={LEMON} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      {/* links */}
      <line x1={BASE.x} y1={BASE.y} x2={p1.x} y2={p1.y} stroke={INK} strokeWidth={82} strokeLinecap="round" />
      <line x1={BASE.x} y1={BASE.y} x2={p1.x} y2={p1.y} stroke={COBALT} strokeWidth={62} strokeLinecap="round" />
      <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={INK} strokeWidth={76} strokeLinecap="round" />
      <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={COBALT} strokeWidth={56} strokeLinecap="round" />
      {/* joints + sensor chips */}
      {[{ x: BASE.x, y: BASE.y }, p1].map((j, i) => (
        <g key={i}>
          <circle cx={j.x} cy={j.y} r={46} fill={LEMON} stroke={INK} strokeWidth={9} />
          <circle cx={j.x} cy={j.y} r={14} fill={INK} />
          {chips && (
            <g transform={`translate(${j.x},${j.y}) rotate(${i === 0 ? -90 : a1 + 90})`}>
              <rect x={-24} y={-86} width={48} height={34} rx={9} fill={CORAL} stroke={INK} strokeWidth={7} />
              {pulse > 0 && <circle cx={0} cy={-69} r={30 + pulse * 26} fill="none" stroke={CORAL} strokeWidth={6} opacity={1 - pulse} />}
            </g>
          )}
        </g>
      ))}
      {/* hand */}
      <g transform={`translate(${p2.x},${p2.y}) rotate(${abs}) scale(${handScale})`}>
        <rect x={-6} y={-30} width={78} height={60} rx={12} fill={WHITE} stroke={INK} strokeWidth={9} />
        <line x1={64} y1={-22} x2={118} y2={-30} stroke={INK} strokeWidth={14} strokeLinecap="round" />
        <line x1={64} y1={22} x2={118} y2={30} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      </g>
    </g>
  );
};

/** the hand tip (centre of the gripper) in screen space */
const tip = (a1: number, a2: number) => {
  const { p2, abs } = fk(a1, a2);
  return { x: p2.x + 70 * Math.cos(rad(abs)), y: p2.y + 70 * Math.sin(rad(abs)) };
};

/* ---------------- 5: a sensor in every joint ---------------- */
export const Scene5: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const settle = prog(t, 0, 1.0, eo);
  const a1 = -78 + 30 * settle + 18 * Math.sin(t * 0.95) * prog(t, 0.8, 1.6, lin);
  const a2 = 28 + 26 * Math.sin(t * 0.95 + 1.2) * prog(t, 0.8, 1.6, lin) + 30 * (1 - settle);
  const { p1, abs } = fk(a1, a2);
  const d1 = pop(t, 1.3);
  const d2 = pop(t, 2.6);
  const wipe = 1 - prog(t, 0, 0.5, lin);
  const pulse1 = (t * 1.3) % 1;
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          <Arm a1={a1} a2={a2} pulse={t > 1.0 ? pulse1 : 0} />
          {/* joint 1 dial */}
          {t > 1.3 && (
            <g opacity={clamp(d1)}>
              <line x1={BASE.x} y1={BASE.y} x2={BASE.x + 200} y2={BASE.y} stroke={INK} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
              <path d={arc(BASE.x, BASE.y, 150, 0, a1)} fill="none" stroke={CORAL} strokeWidth={14} strokeLinecap="round" />
            </g>
          )}
          {/* joint 2 dial */}
          {t > 2.6 && (
            <g opacity={clamp(d2)}>
              <line x1={p1.x} y1={p1.y} x2={p1.x + 190 * Math.cos(rad(a1))} y2={p1.y + 190 * Math.sin(rad(a1))} stroke={INK} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
              <path d={arc(p1.x, p1.y, 140, a1, abs)} fill="none" stroke={CORAL} strokeWidth={14} strokeLinecap="round" />
            </g>
          )}
        </g>
      </svg>
      {t > 1.3 && <Pill x={BASE.x + 215} y={BASE.y - 45 + (a1 + 60) * 0.6} text={`${Math.abs(Math.round(a1))}°`} fill={WHITE} color={INK} size={48} scale={Math.max(0, d1)} />}
      {t > 2.6 && <Pill x={p1.x + 215 * Math.cos(rad((a1 + abs) / 2)) + 40} y={p1.y + 215 * Math.sin(rad((a1 + abs) / 2))} text={`${Math.abs(Math.round(a2))}°`} fill={WHITE} color={INK} size={48} scale={Math.max(0, d2)} />}
      <Pill x={540} y={330} text="A SENSOR IN EVERY JOINT" fill={LEMON} color={INK} size={46} scale={Math.max(0, pop(t, 3.4))} />
      {/* ink swipe that carries us in from the map */}
      <div style={{ ...FILL, background: LEMON, transform: `translateX(${-100 + (1 - wipe) * 0 + (wipe - 1) * 100}%)`, opacity: wipe > 0.01 ? 1 : 0, borderRight: `10px solid ${INK}` }} />
    </div>
  );
};

/* ---------------- 6: lengths + angles = position ---------------- */
const A1 = -58;
const A2 = 36;
export const Scene6: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const { p1, p2 } = fk(A1, A2);
  const h = tip(A1, A2);
  const nrm = (a: number) => ({ x: -Math.sin(rad(a)), y: Math.cos(rad(a)) });
  const n1 = nrm(A1);
  const n2 = nrm(A1 + A2);
  const off = 78;
  const b1 = prog(t, 0.6, 1.8, eio);
  const b2 = prog(t, 1.5, 2.7, eio);
  const proj = prog(t, 3.0, 4.5, eio);
  const lock = pop(t, 4.7);
  const dim = (ax: number, ay: number, bx: number, by: number, n: { x: number; y: number }, r: number, kk: number) => {
    const sx = ax + n.x * kk, sy = ay + n.y * kk, ex = lerp(sx, bx + n.x * kk, r), ey = lerp(sy, by + n.y * kk, r);
    return (
      <g>
        <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={CORAL} strokeWidth={10} strokeLinecap="round" />
        <line x1={sx - n.x * 22} y1={sy - n.y * 22} x2={sx + n.x * 22} y2={sy + n.y * 22} stroke={CORAL} strokeWidth={10} strokeLinecap="round" />
        {r > 0.98 && <line x1={ex - n.x * 22} y1={ey - n.y * 22} x2={ex + n.x * 22} y2={ey + n.y * 22} stroke={CORAL} strokeWidth={10} strokeLinecap="round" />}
      </g>
    );
  };
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          <Arm a1={A1} a2={A2} />
          {dim(BASE.x, BASE.y, p1.x, p1.y, n1, b1, off)}
          {dim(p1.x, p1.y, p2.x, p2.y, n2, b2, off)}
          {/* projections down and across */}
          {proj > 0.001 && <line x1={BASE.x} y1={BASE.y + 120} x2={lerp(BASE.x, h.x, proj)} y2={BASE.y + 120} stroke={COBALT} strokeWidth={9} strokeDasharray="4 18" strokeLinecap="round" />}
          {proj > 0.001 && <line x1={h.x} y1={BASE.y + 120} x2={h.x} y2={lerp(BASE.y + 120, h.y, proj)} stroke={COBALT} strokeWidth={9} strokeDasharray="4 18" strokeLinecap="round" />}
          {/* lock-on */}
          {t > 4.7 && (
            <g transform={`translate(${h.x},${h.y}) scale(${Math.max(0, lock)})`}>
              <circle r={82} fill="none" stroke={CORAL} strokeWidth={12} />
              {[0, 90, 180, 270].map((a) => (
                <line key={a} x1={Math.cos(rad(a)) * 62} y1={Math.sin(rad(a)) * 62} x2={Math.cos(rad(a)) * 112} y2={Math.sin(rad(a)) * 112} stroke={CORAL} strokeWidth={12} strokeLinecap="round" />
              ))}
            </g>
          )}
        </g>
      </svg>
      <Pill x={(BASE.x + p1.x) / 2 + n1.x * (off + 56)} y={(BASE.y + p1.y) / 2 + n1.y * (off + 56)} text="LENGTH 1" size={36} scale={Math.max(0, pop(t, 1.8))} />
      <Pill x={(p1.x + p2.x) / 2 + n2.x * (off + 56)} y={(p1.y + p2.y) / 2 + n2.y * (off + 56)} text="LENGTH 2" size={36} scale={Math.max(0, pop(t, 2.7))} />
      <Pill x={(BASE.x + h.x) / 2} y={BASE.y + 190} text="ACROSS" fill={COBALT} size={34} scale={Math.max(0, pop(t, 4.4))} />
      <Pill x={h.x + 120} y={(h.y + BASE.y + 120) / 2} text="UP" fill={COBALT} size={34} scale={Math.max(0, pop(t, 4.5))} />
      <Pill x={h.x} y={h.y - 150} text="HAND IS HERE" fill={LEMON} color={INK} size={42} scale={Math.max(0, lock)} />
    </div>
  );
};

/* ---------------- 7: errors add up, sensors correct each other ---------------- */
const Icon: React.FC<{ kind: "cam" | "bal" | "joint"; x: number; y: number; s: number }> = ({ kind, x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={84} fill={LEMON} stroke={INK} strokeWidth={9} />
    {kind === "cam" && (
      <g>
        <rect x={-46} y={-28} width={92} height={62} rx={14} fill={WHITE} stroke={INK} strokeWidth={8} />
        <rect x={-20} y={-44} width={40} height={20} rx={7} fill={WHITE} stroke={INK} strokeWidth={8} />
        <circle cy={4} r={20} fill={COBALT} stroke={INK} strokeWidth={7} />
      </g>
    )}
    {kind === "bal" && (
      <g>
        <rect x={-54} y={-20} width={108} height={40} rx={20} fill={WHITE} stroke={INK} strokeWidth={8} />
        <circle cx={0} cy={0} r={13} fill={CORAL} stroke={INK} strokeWidth={5} />
        <line x1={-22} y1={-20} x2={-22} y2={-8} stroke={INK} strokeWidth={5} />
        <line x1={22} y1={-20} x2={22} y2={-8} stroke={INK} strokeWidth={5} />
      </g>
    )}
    {kind === "joint" && (
      <g>
        <circle r={40} fill={WHITE} stroke={INK} strokeWidth={8} />
        <line x1={0} y1={0} x2={22} y2={-22} stroke={COBALT} strokeWidth={10} strokeLinecap="round" />
        {[-90, -45, 0, 45, 90].map((a) => (
          <line key={a} x1={Math.cos(rad(a - 90)) * 40} y1={Math.sin(rad(a - 90)) * 40} x2={Math.cos(rad(a - 90)) * 52} y2={Math.sin(rad(a - 90)) * 52} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        ))}
      </g>
    )}
  </g>
);

export const Scene7: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const h = tip(A1, A2);
  const drift = prog(t, 0.5, 3.8, eio);
  const snap = prog(t, 5.7, 6.1, eo);
  const k = drift * (1 - snap);
  const gx = h.x + (60 * drift + Math.sin(t * 3) * 6 * drift) * (1 - snap);
  const gy = h.y + (-125 * drift + Math.cos(t * 2.3) * 6 * drift) * (1 - snap);
  const icons = [
    { kind: "cam" as const, x: 250, at: 3.9 },
    { kind: "bal" as const, x: 540, at: 4.25 },
    { kind: "joint" as const, x: 830, at: 4.6 },
  ];
  const arrows = prog(t, 4.9, 5.6, eio);
  const boom = prog(t, 5.7, 6.5, eo);
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          <Arm a1={A1} a2={A2} />
          {/* where the robot THINKS its hand is */}
          {drift > 0.01 && (
            <g opacity={snap < 1 ? 1 : 0}>
              <line x1={h.x} y1={h.y} x2={gx} y2={gy} stroke={CORAL} strokeWidth={9} strokeDasharray="4 16" strokeLinecap="round" />
              <circle cx={gx} cy={gy} r={64} fill="rgba(255,111,97,0.18)" stroke={CORAL} strokeWidth={10} strokeDasharray="18 14" />
              <circle cx={gx} cy={gy} r={10} fill={CORAL} />
            </g>
          )}
          {/* sensors */}
          {icons.map((ic) => {
            const s = Math.max(0, pop(t, ic.at));
            const bob = 1 + 0.04 * Math.sin(t * 5 + ic.x) * (t > 5.7 ? 1 : 0);
            return (
              <g key={ic.kind}>
                {t > 4.9 && (
                  <path
                    d={`M${ic.x} ${1200 - 90} Q${(ic.x + h.x) / 2} ${(1200 + h.y) / 2 - 80} ${h.x} ${h.y + 80}`}
                    pathLength={1} fill="none" stroke={COBALT} strokeWidth={9} strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - arrows} opacity={1 - boom * 0.6}
                  />
                )}
                <Icon kind={ic.kind} x={ic.x} y={1200} s={s * bob} />
              </g>
            );
          })}
          {/* snap burst */}
          {t > 5.7 && t < 6.7 && (
            <g transform={`translate(${h.x},${h.y})`} opacity={1 - boom}>
              {Array.from({ length: 10 }).map((_, i) => (
                <line key={i} x1={Math.cos(rad(i * 36)) * (60 + boom * 40)} y1={Math.sin(rad(i * 36)) * (60 + boom * 40)} x2={Math.cos(rad(i * 36)) * (90 + boom * 120)} y2={Math.sin(rad(i * 36)) * (90 + boom * 120)} stroke={i % 2 ? LEMON : COBALT} strokeWidth={11} strokeLinecap="round" />
              ))}
            </g>
          )}
        </g>
      </svg>
      <Pill x={(h.x + gx) / 2 - 130} y={(h.y + gy) / 2} text="ERROR" size={38} scale={Math.max(0, pop(t, 2.2)) * (k > 0.05 ? 1 : 0)} />
      <Pill x={540} y={330} text={t < 3.9 ? "SMALL ERRORS ADD UP" : t < 5.7 ? "SENSORS CHECK EACH OTHER" : "CORRECTED"} fill={t < 5.7 ? LEMON : COBALT} color={t < 5.7 ? INK : WHITE} size={44} scale={Math.max(0, pop(t, 0.2))} />
    </div>
  );
};

/* ---------------- 8: home again + call to action ---------------- */
const Bolt: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={78} fill={WHITE} stroke={INK} strokeWidth={9} />
    <polygon points="8,-52 -30,6 -4,6 -14,52 30,-8 4,-8" fill={LEMON} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
  </g>
);
export const Scene8: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const push = 1 - 0.02 * prog(t, 0, 7.6, lin);
  const bolt = 1 + 0.07 * Math.sin(t * 4);
  const planeP = pop(t, 2.4);
  const bubbleP = pop(t, 4.9);
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Room scale={push}>
        <Vac x={868} y={1090} size={300} />
        <svg width="1080" height="1920" style={FILL}>
          <g filter={boil}>
            <Bolt x={868} y={880} s={Math.max(0, pop(t, 0.5)) * bolt} />
          </g>
        </svg>
      </Room>
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          <g transform={`translate(300,560) scale(${Math.max(0, planeP)}) rotate(${(1 - clamp(planeP)) * -20})`}>
            <circle r={120} fill={LEMON} stroke={INK} strokeWidth={10} />
            <polygon points="-62,-6 66,-48 28,58 8,12" fill={WHITE} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
            <line x1={8} y1={12} x2={66} y2={-48} stroke={INK} strokeWidth={8} strokeLinecap="round" />
          </g>
          <g transform={`translate(780,560) scale(${Math.max(0, bubbleP)}) rotate(${(1 - clamp(bubbleP)) * 20})`}>
            <circle r={120} fill={CORAL} stroke={INK} strokeWidth={10} />
            <path d="M-62,-40 Q-62,-62 -40,-62 L40,-62 Q62,-62 62,-40 L62,18 Q62,40 40,40 L-6,40 L-40,70 L-34,40 L-40,40 Q-62,40 -62,18 Z" fill={WHITE} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
            <circle cx={-26} cy={-10} r={8} fill={INK} /><circle cx={0} cy={-10} r={8} fill={INK} /><circle cx={26} cy={-10} r={8} fill={INK} />
          </g>
        </g>
      </svg>
      <Pill x={300} y={740} text="SEND IT" fill={WHITE} color={INK} size={46} scale={Math.max(0, planeP)} />
      <Pill x={780} y={740} text="COMMENT" fill={WHITE} color={INK} size={46} scale={Math.max(0, bubbleP)} />
    </div>
  );
};
void PAPER; void MONT; void Vac; void Room; void eio; void lerp;
