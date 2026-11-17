import React from "react";
import { Img, staticFile } from "remotion";
import { MONT } from "../fonts";
import {
  CORAL, COBALT, INK, LEMON, PAPER, WHITE, Paper, Pill, Room, Vac, clamp, eio, eo, lerp, lin, pop, prog, sf, useBoil, useScene,
} from "./common";

const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };

/* ---------------- 1: the vacuum goes home... and stops ---------------- */
export const Scene1: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const p = prog(t, 0.6, 4.3, eio);
  const x = lerp(260, 640, p);
  const y = lerp(1560, 1260, p) + (p > 0 && p < 1 ? Math.sin(t * 13) * 3 : 0);
  const size = lerp(560, 420, p);
  const push = 1 + 0.06 * prog(t, 0, 6.7, lin);
  const q = pop(t, 4.55);
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Room scale={push}>
        <Vac x={x} y={y} size={size} tilt={Math.sin(t * 9) * 0.8 * (p > 0 && p < 1 ? 1 : 0)} />
        {t > 4.5 && (
          <div
            style={{
              position: "absolute", left: x - 70 + 20, top: y - size * 0.52 - 150 + (1 - clamp(q)) * 40, width: 140, height: 140, borderRadius: "50%",
              background: CORAL, border: `7px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: MONT, fontWeight: 800, fontSize: 104, color: WHITE, transform: `scale(${Math.max(0, q)}) rotate(${(1 - clamp(q)) * -14}deg)`,
            }}
          >
            ?
          </div>
        )}
      </Room>
    </div>
  );
};

/* ---------------- 2: wheels count every turn ---------------- */
const PATH: [number, number][] = [[170, 1230], [440, 1230], [440, 1060], [800, 1060], [800, 930], [300, 930]];
const segLens = PATH.slice(1).map((pt, i) => Math.hypot(pt[0] - PATH[i][0], pt[1] - PATH[i][1]));
const totalLen = segLens.reduce((a, b) => a + b, 0);
const pointAt = (p: number) => {
  let d = p * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (d <= segLens[i] || i === segLens.length - 1) {
      const k = clamp(d / segLens[i]);
      const a = PATH[i];
      const b = PATH[i + 1];
      return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
    }
    d -= segLens[i];
  }
  return { x: 0, y: 0, ang: 0 };
};

export const Scene2: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const p = prog(t, 0.9, 7.2, lin);
  const turns = p * 37;
  const rot = turns * 360;
  const head = pointAt(p);
  const wheelIn = pop(t, 0.1);
  const pathD = PATH.map((pt, i) => `${i ? "L" : "M"}${pt[0]} ${pt[1]}`).join(" ");
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          {/* wheel */}
          <g transform={`translate(330,520) scale(${Math.max(0.01, wheelIn)})`}>
            {Array.from({ length: 24 }).map((_, i) => (
              <line key={i} x1={0} y1={-262} x2={0} y2={i % 6 === 0 ? -296 : -280} stroke={INK} strokeWidth={i % 6 === 0 ? 9 : 6} strokeLinecap="round" transform={`rotate(${i * 15})`} />
            ))}
            <circle r={230} fill={INK} />
            <circle r={192} fill={WHITE} stroke={INK} strokeWidth={8} />
            <g transform={`rotate(${rot})`}>
              {Array.from({ length: 6 }).map((_, i) => (
                <line key={i} x1={0} y1={-62} x2={0} y2={-186} stroke={INK} strokeWidth={14} strokeLinecap="round" transform={`rotate(${i * 60})`} />
              ))}
              <circle r={64} fill={LEMON} stroke={INK} strokeWidth={9} />
              <polygon points="0,-212 -26,-168 26,-168" fill={CORAL} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            </g>
            {/* the little sensor that counts */}
            <rect x={-30} y={-330} width={60} height={46} rx={10} fill={COBALT} stroke={INK} strokeWidth={7} />
            <circle cx={0} cy={-307} r={9} fill={LEMON} />
          </g>
          {/* plan panel */}
          <rect x={70} y={830} width={940} height={500} rx={36} fill={WHITE} stroke={INK} strokeWidth={9} />
          <path d={pathD} fill="none" stroke="rgba(20,21,26,0.18)" strokeWidth={8} strokeDasharray="4 18" strokeLinecap="round" />
          <path d={pathD} pathLength={1} fill="none" stroke={COBALT} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset={1 - p} />
          <g transform={`translate(${head.x},${head.y}) rotate(${head.ang})`}>
            <circle r={50} fill={WHITE} stroke={INK} strokeWidth={9} />
            <circle r={18} fill={LEMON} stroke={INK} strokeWidth={6} />
            <polygon points="62,0 38,-18 38,18" fill={CORAL} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          </g>
        </g>
      </svg>
      {/* counter */}
      <div style={{ position: "absolute", left: 640, top: 380, width: 360, textAlign: "center", fontFamily: MONT, fontWeight: 800 }}>
        <div style={{ fontSize: 40, letterSpacing: 6, color: INK, opacity: 0.55 }}>TURNS</div>
        <div style={{ fontSize: 170, lineHeight: 1, color: COBALT, WebkitTextStroke: `6px ${INK}`, paintOrder: "stroke fill", fontVariantNumeric: "tabular-nums" }}>
          {String(Math.floor(turns)).padStart(2, "0")}
        </div>
      </div>
      <div style={{ position: "absolute", left: 100, top: 856, fontFamily: MONT, fontWeight: 800, fontSize: 34, letterSpacing: 5, color: INK, opacity: 0.5 }}>TOP VIEW</div>
    </div>
  );
};

/* ---------------- 3: laser builds a map ---------------- */
type Item =
  | { k: "poly"; pts: [number, number][]; w: number; fill?: string }
  | { k: "rect"; x: number; y: number; w: number; h: number; fill: string }
  | { k: "circ"; x: number; y: number; r: number; fill: string };
const VC = { x: 540, y: 880 };
const WALLS: [number, number][] = [[130, 430], [950, 430], [950, 1010], [730, 1010], [730, 1290], [130, 1290], [130, 430]];
const ITEMS: Item[] = [
  { k: "poly", pts: WALLS, w: 14 },
  { k: "rect", x: 170, y: 470, w: 330, h: 120, fill: COBALT },
  { k: "circ", x: 790, y: 640, r: 86, fill: LEMON },
  { k: "rect", x: 170, y: 1120, w: 190, h: 130, fill: CORAL },
  { k: "circ", x: 900, y: 1090, r: 0, fill: PAPER },
  { k: "rect", x: 560, y: 1130, w: 120, h: 120, fill: LEMON },
];
const angleOf = (x: number, y: number) => {
  const a = (Math.atan2(y - VC.y, x - VC.x) * 180) / Math.PI;
  return a < 0 ? a + 360 : a;
};
const centerOf = (it: Item) => (it.k === "poly" ? { x: 540, y: 860 } : it.k === "rect" ? { x: it.x + it.w / 2, y: it.y + it.h / 2 } : { x: it.x, y: it.y });
// walls reveal segment by segment, furniture when the beam crosses it
export const Scene3: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const beam = prog(t, 0.7, 5.2, lin) * 360;
  const wedge = (a0: number, a1: number, r: number) => {
    const p = (a: number) => `${VC.x + r * Math.cos((a * Math.PI) / 180)} ${VC.y + r * Math.sin((a * Math.PI) / 180)}`;
    return `M${VC.x} ${VC.y} L${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} Z`;
  };
  const wallSegs = WALLS.slice(1).map((pt, i) => ({ a: WALLS[i], b: pt }));
  const ringT = (t * 0.9) % 1;
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          {/* beam */}
          {t > 0.7 && t < 5.4 && <path d={wedge(beam - 30, beam, 900)} fill={LEMON} opacity={0.5} />}
          {t > 0.7 && t < 5.4 && (
            <line x1={VC.x} y1={VC.y} x2={VC.x + 900 * Math.cos((beam * Math.PI) / 180)} y2={VC.y + 900 * Math.sin((beam * Math.PI) / 180)} stroke={CORAL} strokeWidth={8} strokeLinecap="round" />
          )}
          {/* scan ring */}
          {t > 0.4 && <circle cx={VC.x} cy={VC.y} r={60 + ringT * 480} fill="none" stroke={COBALT} strokeWidth={6} strokeDasharray="14 14" opacity={(1 - ringT) * 0.6} />}
          {/* walls */}
          {wallSegs.map((s, i) => {
            const mid = angleOf((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2);
            const r = clamp((beam - mid + 20) / 40);
            return (
              <line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} pathLength={1} stroke={INK} strokeWidth={16} strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - r} />
            );
          })}
          {ITEMS.slice(1).map((it, i) => {
            const c = centerOf(it);
            const r = clamp((beam - angleOf(c.x, c.y)) / 30);
            if (it.k === "rect") return <rect key={i} x={it.x} y={it.y} width={it.w} height={it.h} rx={18} fill={it.fill} stroke={INK} strokeWidth={9} opacity={r} transform={`translate(0,${(1 - r) * 18})`} />;
            if (it.k === "circ" && it.r > 0) return <circle key={i} cx={it.x} cy={it.y} r={it.r * (0.6 + 0.4 * r)} fill={it.fill} stroke={INK} strokeWidth={9} opacity={r} />;
            return null;
          })}
          {/* the vacuum, seen from above */}
          <g transform={`translate(${VC.x},${VC.y})`}>
            <circle r={58} fill={WHITE} stroke={INK} strokeWidth={9} />
            <circle r={22} fill={COBALT} stroke={INK} strokeWidth={7} />
          </g>
        </g>
      </svg>
      <Pill x={540} y={330} text="THE MAP" fill={LEMON} color={INK} size={52} scale={Math.max(0, pop(t, 5.2))} />
    </div>
  );
};

/* ---------------- 4: the invisible signal guides it home ---------------- */
export const Scene4: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();
  const p = prog(t, 1.4, 6.0, eio);
  const x = lerp(170, 868, p);
  const y = lerp(1570, 1090, p) + Math.sin(p * Math.PI * 2) * 38 * (1 - p);
  const size = lerp(540, 300, p);
  const fade = 1 - prog(t, 6.0, 7.0, lin);
  const spark = prog(t, 6.0, 6.8, eo);
  const push = 1 + 0.05 * prog(t, 0, 8.6, lin);
  const DOCK = { x: 930, y: 1005 };
  return (
    <div style={{ ...FILL, opacity: o }}>
      <Room scale={push}>
        <svg width="1080" height="1920" style={FILL}>
          <g filter={boil} opacity={fade * prog(t, 0.2, 0.7, lin)}>
            {[0, 1, 2, 3].map((k) => {
              const ph = (t * 0.55 + k / 4) % 1;
              const r = 70 + ph * 560;
              const a0 = 140, a1 = 235;
              const pt = (a: number) => `${DOCK.x + r * Math.cos((a * Math.PI) / 180)} ${DOCK.y - 40 + r * Math.sin((a * Math.PI) / 180)}`;
              return <path key={k} d={`M${pt(a0)} A${r} ${r} 0 0 1 ${pt(a1)}`} fill="none" stroke={COBALT} strokeWidth={9} strokeLinecap="round" strokeDasharray="26 22" opacity={(1 - ph) * 0.95} />;
            })}
          </g>
        </svg>
        <Vac x={x} y={y} size={size} tilt={Math.sin(t * 8) * 0.8 * (p > 0 && p < 1 ? 1 : 0)} />
        {t > 6.0 && (
          <svg width="1080" height="1920" style={FILL}>
            <g transform={`translate(${DOCK.x - 40},${DOCK.y + 70})`} opacity={1 - spark}>
              {Array.from({ length: 8 }).map((_, i) => (
                <line key={i} x1={Math.cos((i * 45 * Math.PI) / 180) * (40 + spark * 30)} y1={Math.sin((i * 45 * Math.PI) / 180) * (40 + spark * 30)}
                  x2={Math.cos((i * 45 * Math.PI) / 180) * (70 + spark * 90)} y2={Math.sin((i * 45 * Math.PI) / 180) * (70 + spark * 90)}
                  stroke={i % 2 ? LEMON : CORAL} strokeWidth={10} strokeLinecap="round" />
              ))}
            </g>
          </svg>
        )}
      </Room>
    </div>
  );
};
void Img; void staticFile; void sf;
