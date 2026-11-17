import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_END, LINE_START, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Bank, Cabinet, Plane, Pill } from "./Icons";
import { Brackets, FILL, Hud, Night, useT } from "./Parts";

/* ===================== 6. Mainframe: serious business, never stops ===================== */
export const mainframeStreams = () => { const a = wordAt(6, "processing"); const out: number[] = []; for (let x = a; x < wordAt(6, "stopping") + 0.9; x += 0.13) out.push(x); return out; };
export const S6Mainframe: React.FC = () => {
  const t = useT();
  const st = LINE_START(6);
  const thingsAt = wordAt(6, "things"), seriousAt = wordAt(6, "serious"), mfAt = wordAt(6, "mainframes");
  const bankAt = wordAt(6, "banks"), airAt = wordAt(6, "airlines"), procAt = wordAt(6, "processing"), stopAt = wordAt(6, "stopping");
  const rise = (at: number) => prog(t, at, at + 0.55, eo);
  const cabinets = [{ x: 250, h: 470, w: 210, at: thingsAt + 0.12 }, { x: 830, h: 470, w: 210, at: thingsAt + 0.22 }, { x: 540, h: 620, w: 290, at: thingsAt }];
  const count = Math.floor(Math.max(0, t - procAt) * 7300);
  const shake = t > seriousAt - 0.02 && t < seriousAt + 0.22 ? Math.sin(t * 90) * 6 : 0;
  const streams = mainframeStreams();
  const BY = 1130;
  return (
    <AbsoluteFill>
      <Night glow="rgba(255,140,50,0.13)" grid={0.045} />
      <svg width={1080} height={1920} style={{ ...FILL, transform: `translateY(${shake}px)` }}>
        {/* floor glow */}
        <ellipse cx={540} cy={BY + 10} rx={470} ry={40} fill={ORANGE} opacity={0.12} />
        {cabinets.map((c, i) => <g key={i} transform={`translate(${c.x},${BY + (1 - rise(c.at)) * 700})`}><Cabinet w={c.w} h={c.h} t={t} seed={i * 11} accent={i === 2 ? ORANGE : CYAN} /></g>)}
        {/* bank + airline sources */}
        <g transform={`translate(170,300) scale(${clamp(pop(t, bankAt - 0.05))})`}><Bank /></g>
        <g transform={`translate(910,300) scale(${clamp(pop(t, airAt - 0.05))}) rotate(0)`}><g transform="scale(0.8)"><Plane /></g></g>
        {/* transaction stream */}
        {streams.map((s0, i) => {
          const k = (t - s0) / 0.9; if (k < 0 || k > 1) return null;
          const fromBank = i % 2 === 0;
          const x0 = fromBank ? 170 : 910, y0 = 400;
          const x1 = 540 + (rnd(i) - 0.5) * 120, y1 = BY - 600;
          const e = eo(k);
          const cx = lerp(x0, x1, e), cy = lerp(y0, y1, e) - Math.sin(Math.PI * e) * 70;
          return fromBank
            ? <g key={i} transform={`translate(${cx},${cy}) scale(${1 - 0.5 * k})`}><circle r={18} fill="#ffd34d" stroke={INK} strokeWidth={4} /><text y={7} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={22} fill={INK}>$</text></g>
            : <g key={i} transform={`translate(${cx},${cy}) scale(${1 - 0.5 * k})`}><rect x={-22} y={-13} width={44} height={26} rx={6} fill={CYAN} stroke={INK} strokeWidth={4} /><circle cx={-8} cy={0} r={4} fill={INK} /></g>;
        })}
        {/* counter */}
        {t > procAt - 0.1 && (
          <g transform="translate(540,470)" opacity={clamp(pop(t, procAt))}>
            <rect x={-250} y={-48} width={500} height={96} rx={20} fill={INK} stroke={ORANGE} strokeWidth={6} />
            <text x={0} y={22} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={64} fill={ORANGE}>{count.toLocaleString("en-US").padStart(9, "0")}</text>
          </g>
        )}
        {/* uptime heartbeat: steady, never flat */}
        {t > stopAt - 0.15 && (() => {
          const k = clamp(prog(t, stopAt - 0.15, stopAt + 0.3));
          const pts: string[] = [];
          for (let x = 0; x <= 840; x += 6) { const p = ((x + t * 260) % 210) / 210; const y = p < 0.12 ? -Math.sin((p / 0.12) * Math.PI) * 60 : p < 0.2 ? Math.sin(((p - 0.12) / 0.08) * Math.PI) * 30 : 0; pts.push(`${x},${y}`); }
          return <g transform="translate(120,1210)" opacity={k}><polyline points={pts.join(" ")} fill="none" stroke={GREEN} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" /></g>;
        })()}
      </svg>
      <Pill x={540} y={170} text="THINGS GET SERIOUS" size={50} fill={ORANGE} s={pop(t, seriousAt - 0.5) * (1 - prog(t, mfAt - 0.1, mfAt + 0.1, lin))} rot={-2} />
      <Pill x={540} y={170} text="MAINFRAME" size={64} fill={WHITE} s={pop(t, mfAt)} rot={-2} />
      <Pill x={540} y={260} text="a.k.a. “BIG IRON”" size={32} fill={CYAN} s={pop(t, mfAt + 0.35)} />
      <Pill x={170} y={450} text="BANKS" size={32} fill={WHITE} s={pop(t, bankAt + 0.12)} />
      <Pill x={910} y={450} text="AIRLINES" size={32} fill={WHITE} s={pop(t, airAt + 0.12)} />
      <Pill x={540} y={1290} text="24/7 · NEVER STOPS" size={44} fill={GREEN} s={pop(t, stopAt)} rot={-1} />
    </AbsoluteFill>
  );
};

/* ===================== 7. The giants: a hall of racks, El Capitan ===================== */
const Corridor: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const VP = { x: 540, y: 600 };
  const N = 16;
  const racks: React.ReactNode[] = [];
  const base = Math.floor(f);
  for (let k = N; k >= 0; k--) {
    const z = k - (f - base);                    // distance in slices
    if (z < 0.05) continue;
    const s = 1 / (0.55 + z * 0.5);
    const w = 230 * s, h = 760 * s;
    const idx = base + k;
    const fade = clamp((N - z) / 5);
    for (const side of [-1, 1]) {
      const cx = VP.x + side * 330 * s, bottom = VP.y + 330 * s;
      racks.push(
        <g key={`${k}${side}`} opacity={fade}>
          <rect x={cx - w / 2} y={bottom - h} width={w} height={h} rx={10 * s} fill="#12113a" stroke="#34308a" strokeWidth={Math.max(1.5, 5 * s)} />
          {Array.from({ length: 9 }).map((_, r) => {
            const on = rnd(idx * 31 + r * 7 + side + Math.floor(t * 5 + r)) > 0.4;
            return <g key={r}><rect x={cx - w * 0.38} y={bottom - h + h * (0.07 + r * 0.1)} width={w * 0.76} height={h * 0.06} rx={3 * s} fill="#1f1d58" /><circle cx={cx - w * 0.28} cy={bottom - h + h * (0.1 + r * 0.1)} r={Math.max(1.5, 5 * s)} fill={on ? (r % 3 ? ORANGE : CYAN) : "#33306e"} /></g>;
          })}
        </g>
      );
    }
  }
  return (
    <svg width={1080} height={1920} style={FILL}>
      <defs><linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2670" stopOpacity="0.9" /><stop offset="1" stopColor={NIGHT} stopOpacity="1" /></linearGradient></defs>
      <rect x={0} y={VP.y + 20} width={1080} height={1400} fill="url(#floorG)" />
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => <line key={i} x1={VP.x} y1={VP.y + 20} x2={VP.x + i * 420} y2={1500} stroke={CYAN} strokeWidth={2} opacity={0.35} />)}
      {Array.from({ length: 14 }).map((_, i) => { const z = i - (f % 1); if (z < 0.1) return null; const y = VP.y + 20 + 700 / (0.55 + z * 0.5) * 0.55; return <line key={i} x1={0} y1={y} x2={1080} y2={y} stroke={CYAN} strokeWidth={2} opacity={0.3} />; })}
      <circle cx={VP.x} cy={VP.y} r={160} fill={CYAN} opacity={0.12} />
      {racks}
      {/* tiny person far away, for scale */}
      <g transform={`translate(${VP.x},${VP.y + 150})`} opacity={0.9}><circle cy={-26} r={7} fill={WHITE} /><rect x={-7} y={-16} width={14} height={30} rx={5} fill={WHITE} /></g>
    </svg>
  );
};
export const S7Giants: React.FC = () => {
  const t = useT();
  const st = LINE_START(7);
  const giantsAt = wordAt(7, "giants"), elAt = wordAt(7, "el"), mostAt = wordAt(7, "most"), superAt = wordAt(7, "supercomputers");
  const f = (t - st) * 1.0 + prog(t, giantsAt - 0.6, giantsAt + 0.3, eio) * 1.4;
  const meter = prog(t, mostAt - 0.1, superAt - 0.05, eo);
  return (
    <AbsoluteFill>
      <Night grid={0} glow="rgba(46,196,241,0.15)" />
      <Corridor f={f} t={t} />
      <svg width={1080} height={1920} style={FILL}>
        {t > elAt && <Brackets x={290} y={330} w={500} h={540} color={ORANGE} len={60} sw={8} o={clamp(pop(t, elAt))} />}
        {/* power meter */}
        <g transform="translate(140,1150)" opacity={clamp(pop(t, mostAt - 0.1))}>
          <rect x={0} y={0} width={800} height={50} rx={25} fill={INK} stroke={WHITE} strokeWidth={5} />
          <rect x={8} y={8} width={784 * (0.12 + 0.86 * meter)} height={34} rx={17} fill="url(#pw)" />
          <defs><linearGradient id="pw" x1="0" x2="1"><stop offset="0" stopColor={CYAN} /><stop offset="1" stopColor={ORANGE} /></linearGradient></defs>
        </g>
      </svg>
      <Pill x={540} y={170} text="THE GIANTS" size={62} fill={ORANGE} s={pop(t, giantsAt - 0.05) * (1 - prog(t, elAt - 0.1, elAt + 0.1, lin))} rot={-2} />
      <Pill x={540} y={170} text="EL CAPITAN" size={70} fill={WHITE} s={pop(t, elAt)} rot={-2} />
      <Pill x={540} y={265} text="SUPERCOMPUTER" size={34} fill={CYAN} s={pop(t, superAt - 0.1)} />
      <Pill x={540} y={1250} text="ONE OF THE MOST POWERFUL" size={38} fill={WHITE} s={pop(t, mostAt)} />
      <Hud x={80} y={110} text="● HALL 01" o={0.5 + 0.5 * (Math.floor(t * 3) % 2)} />
    </AbsoluteFill>
  );
};

/* ===================== 8. Thousands of processors, working together ===================== */
const COLS = 18, ROWS = 24, PITCH = 52, GX = 540 - (COLS * PITCH) / 2, GY = 230;
export const S8Cores: React.FC = () => {
  const t = useT();
  const st = LINE_START(8);
  const thouAt = wordAt(8, "thousands"), procAt = wordAt(8, "processors"), workAt = wordAt(8, "work"), togAt = wordAt(8, "together");
  const enormAt = wordAt(8, "enormous"), calcAt = wordAt(8, "calculations");
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ c: i % COLS, r: Math.floor(i / COLS), i }));
  const shatter = prog(t, calcAt - 0.05, calcAt + 0.55, eo);
  const PIECES = 12;
  return (
    <AbsoluteFill>
      <Night grid={0.03} glow="rgba(46,196,241,0.10)" />
      <svg width={1080} height={1920} style={FILL}>
        {cells.map(({ c, r, i }) => {
          const d = Math.hypot(c - COLS / 2, r - ROWS / 2);
          const appear = clamp(pop(t, thouAt - 0.05 + d * 0.028));
          if (appear <= 0.01) return null;
          const sweep = t > workAt - 0.05 ? Math.max(0, 1 - Math.abs(((t - workAt) * 1.1 - (c + r) / (COLS + ROWS)) % 1.6) * 4) : 0;
          // pieces of the big problem land in groups of cells; the group lights orange while "working", then green
          const piece = Math.floor(c / (COLS / 4)) + 4 * Math.floor(r / (ROWS / 3));
          const landAt = calcAt + 0.5 + (piece % 12) * 0.045;
          const working = t > landAt, done = t > landAt + 0.55 + (rnd(i) * 0.5);
          const col = done ? GREEN : working ? ORANGE : sweep > 0.05 ? WHITE : CYAN;
          const op = 0.35 + 0.65 * Math.max(sweep, working ? 1 : 0.25);
          return <rect key={i} x={GX + c * PITCH + 4} y={GY + r * PITCH * 0.98 + 4} width={PITCH - 10} height={PITCH - 10} rx={8} fill={col} opacity={op * appear} transform={`scale(${appear})`} style={{ transformOrigin: `${GX + c * PITCH + PITCH / 2}px ${GY + r * PITCH + PITCH / 2}px` }} />;
        })}
        {/* connecting traffic between cores while "together" */}
        {t > togAt - 0.1 && Array.from({ length: 18 }).map((_, i) => {
          const a = Math.floor(rnd(i * 3) * COLS * ROWS), b = Math.floor(rnd(i * 3 + 1) * COLS * ROWS);
          const ph = ((t * 1.3 + rnd(i)) % 1);
          const ax = GX + (a % COLS) * PITCH + PITCH / 2, ay = GY + Math.floor(a / COLS) * PITCH + PITCH / 2;
          const bx = GX + (b % COLS) * PITCH + PITCH / 2, by = GY + Math.floor(b / COLS) * PITCH + PITCH / 2;
          return <circle key={i} cx={lerp(ax, bx, ph)} cy={lerp(ay, by, ph)} r={7} fill={WHITE} opacity={0.9 * Math.sin(ph * Math.PI) * clamp(prog(t, togAt - 0.1, togAt + 0.3))} />;
        })}
        {/* the enormous problem: a big block that shatters into pieces that fly to the cores */}
        {t > enormAt - 0.05 && t < calcAt + 0.85 && (
          <g>
            {shatter < 0.02 && (
              <g transform={`translate(540,720) scale(${clamp(pop(t, enormAt))})`}>
                <rect x={-300} y={-190} width={600} height={380} rx={34} fill={NIGHT2} stroke={ORANGE} strokeWidth={9} />
                <text x={0} y={-30} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={84} fill={WHITE}>ENORMOUS</text>
                <text x={0} y={70} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={84} fill={ORANGE}>PROBLEM</text>
              </g>
            )}
            {shatter >= 0.02 && Array.from({ length: PIECES }).map((_, i) => {
              const pc = i % 4, pr = Math.floor(i / 4);
              const x0 = 540 - 225 + pc * 150, y0 = 720 - 150 + pr * 150;
              const tx = GX + (pc + 0.5) * (COLS / 4) * PITCH, ty = GY + (pr + 0.5) * (ROWS / 3) * PITCH;
              const k = eo(clamp((shatter - i * 0.02) / 0.8));
              return <rect key={i} x={lerp(x0, tx, k) - 70 * (1 - 0.6 * k)} y={lerp(y0, ty, k) - 70 * (1 - 0.6 * k)} width={140 * (1 - 0.6 * k)} height={140 * (1 - 0.6 * k)} rx={20} fill={NIGHT2} stroke={ORANGE} strokeWidth={7} opacity={1 - k * 0.3} />;
            })}
          </g>
        )}
      </svg>
      <Pill x={540} y={150} text="THOUSANDS OF PROCESSORS" size={44} fill={CYAN} s={pop(t, thouAt) * (1 - prog(t, enormAt - 0.1, enormAt + 0.1, lin))} rot={-1} />
      <Pill x={540} y={150} text="SPLIT. SOLVE. TOGETHER." size={46} fill={ORANGE} s={pop(t, enormAt)} rot={-1} />
      <Pill x={540} y={1275} text="WORKING TOGETHER" size={40} fill={WHITE} s={pop(t, togAt)} />
    </AbsoluteFill>
  );
};

/* ===================== 9. Difference: built to never fail vs built for extreme speed ===================== */
const Shield: React.FC<{ s: number; ok: number }> = ({ s, ok }) => (
  <g transform={`scale(${s})`}>
    <path d="M 0 -120 L 100 -80 L 100 10 Q 100 90 0 130 Q -100 90 -100 10 L -100 -80 Z" fill={NIGHT2} stroke={GREEN} strokeWidth={10} strokeLinejoin="round" />
    <path d="M -42 6 L -10 40 L 48 -28" fill="none" stroke={GREEN} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={140} strokeDashoffset={140 * (1 - ok)} />
  </g>
);
const Gauge: React.FC<{ v: number; t: number }> = ({ v, t }) => {
  const a = lerp(-210, 30, v) + Math.sin(t * 40) * 1.6 * v;
  return (
    <g>
      <path d="M -150 60 A 150 150 0 1 1 150 60" fill="none" stroke={NIGHT3} strokeWidth={26} strokeLinecap="round" />
      <path d="M -150 60 A 150 150 0 1 1 150 60" fill="none" stroke="url(#gg)" strokeWidth={26} strokeLinecap="round" strokeDasharray={`${v * 590} 1000`} />
      <defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stopColor={CYAN} /><stop offset="1" stopColor={ORANGE} /></linearGradient></defs>
      {Array.from({ length: 11 }).map((_, i) => { const r = ((-210 + i * 24) * Math.PI) / 180; return <line key={i} x1={Math.cos(r) * 112} y1={Math.sin(r) * 112} x2={Math.cos(r) * 126} y2={Math.sin(r) * 126} stroke={WHITE} strokeWidth={5} opacity={0.6} />; })}
      <g transform={`rotate(${a})`}><path d="M 0 -8 L 120 0 L 0 8 Z" fill={WHITE} stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>
      <circle r={18} fill={WHITE} stroke={INK} strokeWidth={5} />
    </g>
  );
};
export const S9Contrast: React.FC = () => {
  const t = useT();
  const diffAt = wordAt(9, "difference"), mfAt = wordAt(9, "mainframe"), neverAt = wordAt(9, "never"), failAt = wordAt(9, "fail");
  const scAt = wordAt(9, "supercomputer"), extAt = wordAt(9, "extreme"), speedAt = wordAt(9, "speed");
  const topS = clamp(pop(t, mfAt - 0.1)), botS = clamp(pop(t, scAt - 0.1));
  const ok = prog(t, neverAt, failAt + 0.25, eo);
  const gv = prog(t, extAt - 0.1, speedAt + 0.25, (x) => 1 - Math.pow(1 - x, 4));
  return (
    <AbsoluteFill>
      <Night grid={0.04} />
      <svg width={1080} height={1920} style={FILL}>
        {/* top: mainframe */}
        <g transform={`translate(540,420) scale(${topS})`}>
          <rect x={-480} y={-250} width={960} height={500} rx={40} fill="rgba(29,26,82,0.8)" stroke={GREEN} strokeWidth={7} />
          <g transform="translate(-270,10)"><Cabinet w={150} h={300} t={t} seed={3} accent={GREEN} /></g>
          <g transform="translate(-270,150) "><rect x={-70} y={0} width={0} height={0} /></g>
          <g transform="translate(150,-10)"><Shield s={1.15} ok={ok} /></g>
          <rect x={-120} y={170} width={500} height={26} rx={13} fill={INK} stroke={WHITE} strokeWidth={4} /><rect x={-114} y={176} width={488 * ok} height={14} rx={7} fill={GREEN} />
        </g>
        {/* bottom: supercomputer */}
        <g transform={`translate(540,1010) scale(${botS})`}>
          <rect x={-480} y={-250} width={960} height={500} rx={40} fill="rgba(29,26,82,0.8)" stroke={ORANGE} strokeWidth={7} />
          <g transform="translate(150,40)"><Gauge v={gv} t={t} /></g>
          <g transform="translate(-270,10)">{[0, 1, 2].map((i) => <g key={i} transform={`translate(${(i - 1) * 90},0)`}><Cabinet w={80} h={300} t={t * 3} seed={i * 5} accent={ORANGE} /></g>)}</g>
          <path d="M -250 -130 L -280 -60 L -250 -60 L -280 30" fill="none" stroke="#ffd34d" strokeWidth={0} />
        </g>
        {/* VS badge */}
        <g transform={`translate(540,715) scale(${clamp(pop(t, diffAt))})`}>
          <circle r={62} fill={WHITE} stroke={INK} strokeWidth={8} /><text y={20} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={58} fill={INK}>VS</text>
        </g>
      </svg>
      <Pill x={540} y={140} text="THE DIFFERENCE" size={44} fill={WHITE} s={pop(t, diffAt - 0.1) * (1 - prog(t, mfAt, mfAt + 0.15, lin))} />
      <Pill x={300} y={235} text="MAINFRAME" size={36} fill={GREEN} s={pop(t, mfAt + 0.05)} rot={-2} />
      <Pill x={600} y={640} text="NEVER FAIL" size={50} fill={GREEN} s={pop(t, neverAt - 0.05)} rot={2} />
      <Pill x={300} y={825} text="SUPERCOMPUTER" size={36} fill={ORANGE} s={pop(t, scAt + 0.05)} rot={-2} />
      <Pill x={620} y={1230} text="EXTREME SPEED" size={50} fill={ORANGE} s={pop(t, extAt - 0.05)} rot={2} />
    </AbsoluteFill>
  );
};
