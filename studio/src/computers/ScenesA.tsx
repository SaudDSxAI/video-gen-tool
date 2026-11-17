import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_END, LINE_START, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Board, Chip, Phone, Pill, Laptop, Remote, TV } from "./Icons";
import { Brackets, FILL, Hud, Night, useT } from "./Parts";

const Photo: React.FC<{ file: string }> = ({ file }) => (
  <Img src={staticFile(`computers/${file}`)} style={{ position: "absolute", left: -100, top: 0, width: 1280, height: 1920 }} />
);

/* ===================== 1. Hook: a chip on a fingertip -> pull back along the "size ladder" -> a whole data hall ===================== */
const CHIP_M = { x: 562, y: 468 };                  // chip on the fingertip (macro photo, screen px)
const LIFT = -260;                                    // ladder photo is lifted so the line-up sits above the captions
const CHIP_L = { x: 535, y: 1670 + LIFT };            // the same chip at the bottom of the ladder photo
const HALL = { x: 535, y: 475 + LIFT };               // vanishing point of the ladder (the hall)
const LADDER = [
  { x: 535, y: 1670 + LIFT, text: "CHIP", c: CYAN, side: 1 }, { x: 535, y: 1437 + LIFT, text: "RASPBERRY PI", c: GREEN, side: -1 },
  { x: 535, y: 1137 + LIFT, text: "PHONE", c: WHITE, side: 1 }, { x: 535, y: 900 + LIFT, text: "LAPTOP", c: CYAN, side: -1 },
  { x: 535, y: 537 + LIFT, text: "SERVER", c: ORANGE, side: 1 },
];
export const S1Hook: React.FC = () => {
  const t = useT();
  const out0 = LINE_START(2) - 0.4;
  const compAt = wordAt(1, "computers"), pocketAt = wordAt(1, "pocket"), othersAt = wordAt(1, "others"), roomsAt = wordAt(1, "rooms");
  // 1) macro: slow push in on the chip, then a fast zoom INTO the chip at "Others"
  const push = 1 + prog(t, 0, othersAt - 0.4, lin) * 0.12 + prog(t, othersAt - 0.4, othersAt + 0.02, (x) => x * x * x) * 9;
  const macroOn = t < othersAt + 0.03;
  // 2) ladder: starts zoomed into the same chip, pulls back to reveal the whole line-up, then dives to the hall
  const pull = 1 + (1 - prog(t, othersAt, othersAt + 0.7, eo)) * 9;
  const dive = prog(t, roomsAt - 0.1, out0, (x) => x * x * x) * 3.2;
  const ls = pull * (1 + dive);
  const origin = t < roomsAt - 0.1 ? CHIP_L : HALL;
  const kC = clamp(pop(t, compAt - 0.05)) * (1 - prog(t, othersAt - 0.5, othersAt - 0.3, lin));
  const kR = clamp(pop(t, roomsAt - 0.12));
  const shake = t > othersAt + 0.55 && t < othersAt + 0.75 ? Math.sin(t * 120) * 5 : 0;
  return (
    <AbsoluteFill style={{ background: "#020210", opacity: 1 - prog(t, out0 + 0.25, out0 + 0.4, lin) }}>
      {macroOn ? (
        <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${CHIP_M.x}px ${CHIP_M.y}px` }}>
          <Photo file="hook_macro.png" />
          <svg width={1080} height={1920} style={FILL}>
            {kC > 0 && <Brackets x={CHIP_M.x - 105} y={CHIP_M.y - 105} w={210} h={210} color={CYAN} len={44} sw={7} o={kC} />}
          </svg>
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ transform: `translateY(${shake}px)` }}>
          <AbsoluteFill style={{ transform: `scale(${ls})`, transformOrigin: `${origin.x}px ${origin.y}px` }}>
            <div style={{ ...FILL, transform: `translateY(${LIFT}px)` }}><Photo file="hook_ladder.png" /></div>
            <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(2,2,16,0) 0%, rgba(2,2,16,0) 78%, #020210 90%)" }} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      {/* labels along the ladder */}
      {LADDER.map((l, i) => {
        const at = othersAt + 0.55 + i * 0.14;
        const s = pop(t, at) * (1 - prog(t, roomsAt - 0.05, roomsAt + 0.12, lin));
        return <Pill key={l.text} x={l.x + l.side * 190} y={l.y} text={l.text} s={s} fill={l.c} size={30} rot={l.side * 2} />;
      })}
      <Pill x={CHIP_M.x - 70} y={CHIP_M.y - 190} text="A COMPUTER" s={kC} fill={CYAN} size={36} rot={-3} />
      <Pill x={540} y={190} text="FILLS A ROOM" s={pop(t, roomsAt - 0.12) * (1 - prog(t, out0, out0 + 0.2, lin))} fill={ORANGE} size={56} rot={2} />
      <div style={{ ...FILL, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(2,2,16,0.55) 100%)" }} />
      <div style={{ display: "none" }}>{kR}{pocketAt}</div>
    </AbsoluteFill>
  );
};

/* ===================== 2. The smallest: one chip, one job (TV remote) ===================== */
export const S2Chip: React.FC = () => {
  const t = useT();
  const st = LINE_START(2);
  const tinyAt = wordAt(2, "tiny"), chipAt = wordAt(2, "chip"), tvAt = wordAt(2, "tv"), remAt = wordAt(2, "remote");
  const oneAt = wordAt(2, "one", 0), jobAt = wordAt(2, "job");
  const chipS = clamp(pop(t, tinyAt - 0.05));
  const toRemote = prog(t, tvAt - 0.2, tvAt + 0.5, eo);          // chip shrinks into the remote
  const remoteS = pop(t, tvAt);
  const press = t > oneAt + 0.05 && t < oneAt + 0.4 ? 1 : 0;
  const waves = [0, 0.18, 0.36].map((d) => prog(t, oneAt + 0.2 + d, oneAt + 0.2 + d + 0.6, eo));
  const tvOn = t > jobAt - 0.05 ? 1 : 0;
  const R = { x: 540, y: 760, s: 1.3 };
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        {/* the TV (far away) */}
        <g transform={`translate(540,190) scale(${pop(t, tvAt + 0.1)})`}><TV on={tvOn} w={380} /></g>
        {/* standalone chip */}
        <g transform={`translate(${lerp(540, R.x, toRemote)},${lerp(560, R.y - 30, toRemote)}) scale(${chipS * lerp(1.4, 0.5, toRemote)})`}>
          <Chip size={150} glow={1 - toRemote} />
        </g>
        {/* the remote (x-ray: translucent shell so the chip shows through) */}
        <g transform={`translate(${R.x},${R.y}) scale(${R.s * clamp(remoteS)})`} opacity={clamp(remoteS)}>
          <g opacity={lerp(1, 0.38, prog(t, remAt, remAt + 0.4))}><Remote press={press} led={tvOn || press} /></g>
          <rect x={-95} y={-236} width={190} height={472} rx={58} fill="none" stroke={CYAN} strokeWidth={4} strokeDasharray="12 10" opacity={prog(t, remAt, remAt + 0.3)} />
        </g>
        {/* the chip lights up inside the remote */}
        {toRemote > 0.9 && <g transform={`translate(${R.x},${R.y - 30}) scale(0.5)`}><Chip size={150} glow={0.6 + 0.4 * Math.sin(t * 9)} /></g>}
        {/* signal waves from the remote's LED to the TV */}
        {waves.map((w, i) => w > 0 && w < 1 ? <path key={i} d={`M ${540 - 70 - w * 80} ${R.y - 235 - w * 170} Q 540 ${R.y - 300 - w * 220} ${540 + 70 + w * 80} ${R.y - 235 - w * 170}`} fill="none" stroke={ORANGE} strokeWidth={9 * (1 - w) + 3} strokeLinecap="round" opacity={1 - w * 0.6} /> : null)}
      </svg>
      <Pill x={540} y={1100} text="THE SMALLEST" fill={WHITE} size={46} s={pop(t, wordAt(2, "smallest") - 0.05) * (1 - prog(t, tvAt - 0.15, tvAt + 0.05, lin))} />
      <Pill x={540} y={760} text="MICROCHIP" fill={CYAN} size={48} s={pop(t, chipAt - 0.05) * (1 - prog(t, tvAt - 0.15, tvAt + 0.05, lin))} rot={-3} />
      <Pill x={540} y={1150} text="ONE CHIP = ONE JOB" fill={ORANGE} size={52} s={pop(t, jobAt - 0.15)} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 3. A little bigger: the Raspberry Pi board and the gadgets you build ===================== */
const GADGETS = [
  { name: "LAMP", x: 230, word: "build" },
  { name: "ROBOT", x: 540, word: "own" },
  { name: "WEATHER", x: 850, word: "gadgets" },
];
const Gadget: React.FC<{ kind: number; t: number }> = ({ kind, t }) => {
  if (kind === 0) {
    const on = Math.floor(t * 3) % 2 === 0;
    return <g><circle r={60} fill={on ? "#ffe27a" : "#6b6a96"} stroke={INK} strokeWidth={7} />{on && <circle r={96} fill="#ffe27a" opacity={0.25} />}<rect x={-26} y={54} width={52} height={36} rx={8} fill="#c9ccdf" stroke={INK} strokeWidth={6} /></g>;
  }
  if (kind === 1) return (
    <g stroke={INK} strokeWidth={7}>
      <line x1={0} y1={-86} x2={0} y2={-62} /><circle cx={0} cy={-94} r={9} fill={ORANGE} />
      <rect x={-62} y={-62} width={124} height={96} rx={22} fill="#c9ccdf" />
      <circle cx={-26} cy={-18} r={13} fill={CYAN} /><circle cx={26} cy={-18} r={13} fill={CYAN} />
      <rect x={-32} y={12} width={64} height={10} rx={5} fill={NIGHT3} /><rect x={-48} y={40} width={96} height={52} rx={14} fill="#9a9dbb" />
    </g>
  );
  return (
    <g stroke={INK} strokeWidth={7}>
      <circle cx={-24} cy={-26} r={36} fill="#ffd34d" />
      {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={-24 + Math.cos(i * 0.785 + t) * 46} y1={-26 + Math.sin(i * 0.785 + t) * 46} x2={-24 + Math.cos(i * 0.785 + t) * 62} y2={-26 + Math.sin(i * 0.785 + t) * 62} strokeLinecap="round" />)}
      <path d="M -50 56 Q -70 56 -70 34 Q -70 8 -42 10 Q -34 -14 -4 -8 Q 20 -22 40 0 Q 72 -2 72 32 Q 72 56 44 56 Z" fill={WHITE} />
    </g>
  );
};
export const S3Pi: React.FC = () => {
  const t = useT();
  const st = LINE_START(3);
  const biggerAt = wordAt(3, "bigger"), piAt = wordAt(3, "raspberry"), smallAt = wordAt(3, "small");
  const boardS = clamp(pop(t, biggerAt));
  const blink = Math.floor(t * 4) % 2;
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        {/* wires from the header pins up to each gadget */}
        {GADGETS.map((g, i) => {
          const at = wordAt(3, g.word) - 0.1, k = clamp(prog(t, at, at + 0.45, eo));
          return k > 0 ? <g key={i}>
            <path d={`M ${lerp(330, 740, i / 2)} 740 C ${lerp(330, 740, i / 2)} 640 ${g.x} 640 ${g.x} ${lerp(740, 560, k)}`} fill="none" stroke={CYAN} strokeWidth={7} strokeDasharray="16 12" strokeDashoffset={-t * 90} opacity={0.9} />
          </g> : null;
        })}
        {GADGETS.map((g, i) => { const s = clamp(pop(t, wordAt(3, g.word))); return s > 0.01 ? <g key={i} transform={`translate(${g.x},470) scale(${s})`}><Gadget kind={i} t={t} /></g> : null; })}
        <g transform={`translate(540,930) scale(${boardS})`}><Board blink={blink} /></g>
      </svg>
      {GADGETS.map((g, i) => <Pill key={i} x={g.x} y={600} text={g.name} size={34} s={pop(t, wordAt(3, g.word) + 0.15)} fill={i === 1 ? ORANGE : WHITE} />)}
      <Pill x={540} y={190} text="A LITTLE BIGGER" size={48} fill={WHITE} s={pop(t, wordAt(3, "little") - 0.05) * (1 - prog(t, piAt - 0.2, piAt, lin))} />
      <Pill x={540} y={190} text="RASPBERRY PI" size={58} fill={CYAN} s={pop(t, piAt)} rot={-2} />
      <Pill x={540} y={1160} text="SMALL BOARD" size={40} fill={WHITE} s={pop(t, smallAt) * (1 - prog(t, wordAt(3, "build") - 0.1, wordAt(3, "build") + 0.1, lin))} />
      <Pill x={540} y={1160} text="BUILD YOUR OWN GADGETS" size={42} fill={ORANGE} s={pop(t, wordAt(3, "build") + 0.1)} rot={2} />
    </AbsoluteFill>
  );
};

/* ===================== 4. Phone: apps on the outside, a full computer on the inside ===================== */
const APPS = [CYAN, ORANGE, GREEN, "#c79bff", "#ff7a86", "#ffd34d", "#7fd8ff", WHITE, "#8ef0d0"];
const PARTS: { name: string; x: number; y: number; word: string; w: number; h: number; c: string }[] = [
  { name: "PROCESSOR", x: 0, y: -40, word: "full", w: 100, h: 100, c: CYAN },
  { name: "MEMORY", x: 0, y: 105, word: "computer", w: 120, h: 44, c: ORANGE },
  { name: "CAMERA", x: 78, y: -230, word: "computer", w: 70, h: 70, c: GREEN },
  { name: "BATTERY", x: 0, y: 205, word: "in", w: 170, h: 52, c: "#ffd34d" },
];
export const S4Phone: React.FC = () => {
  const t = useT();
  const st = LINE_START(4);
  const qAt = wordAt(4, "phone"), fullAt = wordAt(4, "full"), handAt = wordAt(4, "hand");
  const xr = prog(t, fullAt - 0.1, fullAt + 0.4);
  const ph = clamp(pop(t, st - 0.05));
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        <g transform={`translate(540,690) scale(${1.12 * ph}) rotate(${(1 - ph) * -8})`}>
          <Phone xray={xr}>
            {/* apps */}
            <g opacity={1 - xr}>
              {APPS.map((c, i) => { const s = clamp(pop(t, st + 0.1 + i * 0.07)); const x = -78 + (i % 3) * 78, y = -190 + Math.floor(i / 3) * 96; return <g key={i} transform={`translate(${x},${y}) scale(${s})`}><rect x={-30} y={-30} width={60} height={60} rx={16} fill={c} stroke={INK} strokeWidth={5} /></g>; })}
              <rect x={-100} y={150} width={200} height={72} rx={26} fill={NIGHT3} stroke={INK} strokeWidth={5} />
            </g>
            {/* inside */}
            <g opacity={xr}>
              {[-90, -40, 10, 60, 110, 160, 210].map((y, i) => <path key={i} d={`M -110 ${y} H -70 L -50 ${y + 20} H -${i % 2 ? 20 : 10}`} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.4} />)}
              {PARTS.map((p, i) => {
                const s = clamp(pop(t, wordAt(4, p.word) + (i % 2) * 0.1 + (i === 3 ? 0.15 : 0)));
                return s > 0.01 ? (
                  <g key={i} transform={`translate(${p.x},${p.y}) scale(${s})`}>
                    {i === 0 ? <Chip size={90} glow={0.8 + 0.2 * Math.sin(t * 8)} /> : i === 2 ? <circle r={34} fill={NIGHT} stroke={p.c} strokeWidth={6} /> : <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx={10} fill="rgba(255,255,255,0.08)" stroke={p.c} strokeWidth={5} />}
                    {i === 3 && <rect x={-p.w / 2 + 10} y={-p.h / 2 + 10} width={(p.w - 20) * (0.55 + 0.45 * Math.sin(t * 2) ** 2)} height={p.h - 20} rx={6} fill={p.c} />}
                  </g>
                ) : null;
              })}
            </g>
          </Phone>
        </g>
        {/* question mark */}
        <g transform={`translate(780,300) scale(${pop(t, qAt) * (1 - xr)})`}>
          <circle r={56} fill={WHITE} stroke={INK} strokeWidth={7} /><text x={0} y={28} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={84} fill={INK}>?</text>
        </g>
      </svg>
      {PARTS.map((p, i) => <Pill key={i} x={p.x > 0 ? 880 : 200} y={690 + 1.12 * p.y} text={p.name} size={30} s={pop(t, wordAt(4, p.word) + 0.18 + i * 0.05) * xr} fill={WHITE} />)}
      <Pill x={540} y={1130} text="A FULL COMPUTER" size={54} fill={CYAN} s={pop(t, wordAt(4, "computer") + 0.1)} rot={-2} />
      <Pill x={540} y={1240} text="IN YOUR HAND" size={42} fill={ORANGE} s={pop(t, handAt - 0.05)} rot={2} />
    </AbsoluteFill>
  );
};

/* ===================== 5. Laptop: built for everyday work ===================== */
const LAP_TEXT = [0.9, 0.7, 0.8, 0.5, 0.75, 0.6];
export const S5Laptop: React.FC = () => {
  const t = useT();
  const st = LINE_START(5);
  const openAt = wordAt(5, "laptop"), aAt = wordAt(5, "computer"), dayAt = wordAt(5, "everyday"), workAt = wordAt(5, "work");
  const open = prog(t, openAt - 0.15, openAt + 0.65, eo);
  const type = prog(t, aAt - 0.1, aAt + 1.4, lin);
  const cards: { x: number; word: string; label: string; c: string }[] = [
    { x: 230, word: "everyday", label: "EMAIL", c: CYAN },
    { x: 540, word: "everyday", label: "DOCS", c: ORANGE },
    { x: 850, word: "everyday", label: "CALLS", c: GREEN },
  ];
  return (
    <AbsoluteFill>
      <Night />
      <svg width={1080} height={1920} style={FILL}>
        <g transform={`translate(540,600) scale(1.05)`}>
          <Laptop open={open}>
            {/* window bar */}
            <rect x={-250} y={-150} width={500} height={34} rx={8} fill={NIGHT3} />
            {[0, 1, 2].map((i) => <circle key={i} cx={-228 + i * 26} cy={-133} r={7} fill={[RED, "#ffd34d", GREEN][i]} />)}
            {/* typing lines */}
            {LAP_TEXT.map((w, i) => { const k = clamp(type * 6 - i); return <rect key={i} x={-240} y={-90 + i * 40} width={230 * w * k} height={14} rx={7} fill={i === 0 ? ORANGE : WHITE} opacity={0.85} />; })}
            {/* bars */}
            {[0.4, 0.75, 0.55, 0.95, 0.7].map((v, i) => { const k = clamp(type * 4 - i * 0.5); return <rect key={i} x={30 + i * 44} y={140 - 190 * v * k} width={30} height={190 * v * k} rx={6} fill={[CYAN, ORANGE, GREEN, "#c79bff", CYAN][i]} />; })}
            <rect x={-20} y={-90 + Math.floor(type * 6) * 40 - 6} width={8} height={26} fill={WHITE} opacity={Math.floor(t * 3) % 2} />
          </Laptop>
        </g>
        {cards.map((c, i) => {
          const s = clamp(pop(t, dayAt + i * 0.14));
          return s > 0.01 ? (
            <g key={i} transform={`translate(${c.x},1090) scale(${s})`}>
              <rect x={-110} y={-70} width={220} height={140} rx={24} fill={NIGHT2} stroke={c.c} strokeWidth={7} />
              {i === 0 && <g stroke={WHITE} strokeWidth={7} fill="none" strokeLinejoin="round"><rect x={-44} y={-30} width={88} height={60} rx={8} /><path d="M -44 -26 L 0 8 L 44 -26" /></g>}
              {i === 1 && <g stroke={WHITE} strokeWidth={7} fill="none" strokeLinecap="round"><rect x={-34} y={-40} width={68} height={80} rx={8} /><path d="M -16 -14 H 16 M -16 6 H 16 M -16 24 H 4" /></g>}
              {i === 2 && <g><circle cx={-18} cy={0} r={26} fill="none" stroke={WHITE} strokeWidth={7} /><path d="M 14 -14 L 50 -30 V 30 L 14 14 Z" fill={WHITE} stroke={WHITE} strokeWidth={4} strokeLinejoin="round" /></g>}
            </g>
          ) : null;
        })}
      </svg>
      {cards.map((c, i) => <Pill key={i} x={c.x} y={1210} text={c.label} size={34} fill={WHITE} s={pop(t, dayAt + 0.2 + i * 0.14)} />)}
      <Pill x={540} y={190} text="YOUR LAPTOP" size={50} fill={WHITE} s={pop(t, openAt) * (1 - prog(t, workAt - 0.1, workAt + 0.1, lin))} />
      <Pill x={540} y={190} text="EVERYDAY WORK" size={54} fill={ORANGE} s={pop(t, workAt - 0.05)} rot={-2} />
    </AbsoluteFill>
  );
};
