import React from "react";
import { C, clamp, eb, eo, lerp, prog, ENT } from "./common";
import { SANS } from "./fonts";

/** colour mix a→b by p */
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, p: number) => {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(p))).join(",")})`;
};

export type LLMProps = {
  t: number; at: number; cx: number; cy: number; s?: number;
  lit?: (i: number) => number;        // 0..1 per dial (glow + spin)
  freeze?: number;                    // 0..1 ice
  squeeze?: number;                   // 0..1 compressed (pixel dials)
  face?: "smile" | "o" | "think" | "wow";
  adapters?: number;                  // 0..1 add-on layers clipped on
  adapterGlow?: number;               // pulse of the add-ons
  shiver?: boolean;
  locked?: (i: number) => number;     // 0..1 per dial: padlock + ice, no turning
};

const COLS = 5, ROWS = 4;

/** the LLM: a friendly block with a face and a panel of weight dials */
export const LLM: React.FC<LLMProps> = ({ t, at, cx, cy, s = 1, lit, freeze = 0, squeeze = 0, face = "smile", adapters = 0, adapterGlow = 0, shiver, locked }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT + 0.1));
  const body = mix(C.indigo, C.iceD, freeze), panel = mix(C.panel, "#2B6E96", freeze);
  const blink = (t % 3.4) > 3.27 ? 0.15 : 1;
  const sh = shiver && freeze > 0.5 ? Math.sin(t * 40) * 3 : 0;
  const sq = eo(squeeze);
  const dials = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c, l = lit ? clamp(lit(i)) : 0, lk = locked ? clamp(locked(i)) : 0;
    const x = 130 + c * 110, y = 268 + r * 66;
    const ang = l > 0 ? -40 + 80 * Math.sin(t * 5 + i * 0.7) * l : -40;
    const fill = lk > 0 ? mix(C.dial, C.ice, lk) : freeze > 0.5 ? mix(C.dial, C.ice, freeze) : mix(C.dial, C.coral, l);
    if (sq > 0.5) dials.push(<rect key={i} x={x - 26} y={y - 26} width="52" height="52" rx="10" fill={C.sun} opacity={0.9} />);
    else dials.push(
      <g key={i}>
        {l > 0.05 && <circle cx={x} cy={y} r={30 + 6 * l} fill={C.coral} opacity={0.3 * l} />}
        <circle cx={x} cy={y} r="26" fill={fill} stroke="#fff" strokeWidth="4" opacity={0.95} />
        <line x1={x} y1={y} x2={x + 20 * Math.sin((ang * Math.PI) / 180)} y2={y - 20 * Math.cos((ang * Math.PI) / 180)} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        {lk > 0.05 && (
          <g opacity={lk} transform={`translate(${x - 4}, ${y - 12 - (1 - lk) * 10}) scale(1.5)`}>
            <rect x="0" y="6" width="26" height="20" rx="5" fill="#fff" stroke={C.iceD} strokeWidth="3" />
            <path d="M5 6 v-5 a8 8 0 0 1 16 0 v5" stroke="#fff" strokeWidth="4.5" fill="none" />
            <circle cx="13" cy="16" r="3.4" fill={C.iceD} />
          </g>
        )}
      </g>,
    );
  }
  const ad = eo(adapters);
  const pulse = 1 + 0.06 * Math.sin(t * 8) * adapterGlow;
  const pillY = [262, 352, 442];
  return (
    <div style={{ position: "absolute", left: cx - 350 + sh, top: cy - 280, width: 700, height: 560, opacity: clamp(p), transform: `scale(${s * (0.7 + 0.3 * p)})`, transformOrigin: "50% 50%" }}>
      <svg width="700" height="560" viewBox="0 0 700 560" style={{ overflow: "visible" }}>
        <rect x="20" y="130" width="660" height="410" rx="58" fill={body} />
        <rect x="190" y="20" width="320" height="150" rx="48" fill="#fff" />
        <rect x="340" y="-24" width="20" height="46" fill={body} />
        <circle cx="350" cy="-30" r="24" fill={C.sun} />
        <ellipse cx="285" cy="84" rx="20" ry={20 * blink} fill={C.ink} />
        <ellipse cx="415" cy="84" rx="20" ry={20 * blink} fill={C.ink} />
        {face === "smile" && <path d="M300 126 q50 34 100 0" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round" />}
        {face === "wow" && <path d="M300 122 q50 50 100 0 z" fill={C.ink} />}
        {face === "o" && <ellipse cx="350" cy="130" rx="15" ry="17" fill={C.ink} />}
        {face === "think" && <path d="M315 132 h70" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round" />}
        <rect x="64" y="212" width="572" height="296" rx="38" fill={panel} />
        {dials}
        <text x="350" y="540" textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize="30" fill="#fff" opacity={0.9} letterSpacing="6">LLM</text>
        {freeze > 0 && (
          <g opacity={eo(freeze)}>
            <rect x="570" y="140" width="76" height="58" rx="12" fill="#fff" />
            <path d="M584 142 v-22 a24 24 0 0 1 48 0 v22" stroke="#fff" strokeWidth="9" fill="none" />
            <circle cx="608" cy="168" r="9" fill={C.iceD} />
            {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={90 + k * 105} cy={150 + ((k * 37) % 40)} r={5 + (k % 2) * 3} fill="#fff" opacity={0.5 + 0.4 * Math.sin(t * 4 + k)} />)}
          </g>
        )}
        {ad > 0 && [0, 1, 2].map((k) => {
          const left = k !== 2;
          const x = left ? lerp(-210, -40, ad) : lerp(910, 590, ad);
          return (
            <g key={k} transform={`translate(${x}, ${pillY[k]}) scale(${pulse})`} style={{ transformOrigin: "center" }}>
              <rect x="0" y="0" width="150" height="46" rx="23" fill={C.mint} stroke="#fff" strokeWidth="5" />
              <rect x="22" y="17" width="106" height="12" rx="6" fill="#fff" opacity="0.85" />
              {adapterGlow > 0 && <rect x="-8" y="-8" width="166" height="62" rx="31" fill="none" stroke={C.mint} strokeWidth="5" opacity={0.5 * adapterGlow} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
