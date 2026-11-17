import React, { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { CYAN, DrawCtx, GREEN, GREY, HAND, HEAD, INK, ORANGE, P, PAPER, RED, SBox, SCirc, SLine, SPoly, SOFT, YELLOW, back, clamp, lerp, prog } from "./Parts";

/** pop-in group: scales up, ink draws itself over `dur` seconds, optional fade-out at `to` */
export const G: React.FC<{ t: number; at: number; x: number; y: number; s?: number; rot?: number; to?: number; dur?: number; children: React.ReactNode }> = ({ t, at, x, y, s = 1, rot = 0, to, dur = 0.6, children }) => {
  if (t < at) return null;
  const out = to === undefined ? 1 : 1 - prog(t, to - 0.2, to);
  if (out <= 0) return null;
  const p = lerp(0.82, 1, back(prog(t, at, at + 0.35)));
  return (
    <DrawCtx.Provider value={prog(t, at, at + dur)}>
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s * p})`} opacity={clamp(prog(t, at, at + 0.12)) * out}>{children}</g>
    </DrawCtx.Provider>
  );
};

/** svg text that appears with its group's draw progress */
export const T: React.FC<{ x: number; y: number; children: React.ReactNode; size?: number; color?: string; font?: string; anchor?: "middle" | "start" | "end"; weight?: number; rot?: number; o?: number }> = ({ x, y, children, size = 40, color = INK, font = HAND, anchor = "middle", weight = 400, rot = 0, o = 1 }) => {
  const d = useContext(DrawCtx);
  return <text x={x} y={y} fontSize={size} fill={color} fontFamily={font} fontWeight={weight} textAnchor={anchor} dominantBaseline="central" opacity={prog(d, 0.55, 1) * o} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>;
};

export type Mood = "happy" | "think" | "wow" | "flat";

/** the mascot robot, centred on (0,0), about 430 tall */
export const Bot: React.FC<{ t: number; mood?: Mood; plug?: boolean; wave?: boolean; lookX?: number; seed?: number }> = ({ t, mood = "happy", plug = false, wave = false, lookX = 0, seed = 11 }) => {
  const bob = Math.sin(t * 3 + seed) * 5;
  const blink = (t * 1000 + seed * 700) % 3300 < 130;
  const eyeY = -78;
  const eye = (cx: number) => {
    if (mood === "wow") return <SCirc cx={cx + lookX} cy={eyeY} r={blink ? 3 : 15} stroke={PAPER} sw={7} fill={undefined} seed={seed + cx} amp={0.8} />;
    if (blink) return <SLine pts={[[cx - 12, eyeY], [cx + 12, eyeY]]} stroke={PAPER} sw={7} amp={0.6} seed={seed} />;
    if (mood === "happy") return <SLine pts={[[cx - 14, eyeY + 6], [cx, eyeY - 10], [cx + 14, eyeY + 6]]} stroke={PAPER} sw={8} amp={0.6} seed={seed + cx} />;
    return <SCirc cx={cx + lookX} cy={eyeY - (mood === "think" ? 8 : 0)} r={10} stroke={PAPER} fill={PAPER} sw={4} amp={0.5} seed={seed + cx} fillOff={[0, 0]} />;
  };
  const mouth = mood === "wow" ? <SCirc cx={0} cy={-38} r={11} ry={14} stroke={PAPER} sw={6} amp={0.6} seed={seed + 3} />
    : mood === "think" ? <SLine pts={[[-18, -36], [-4, -40], [18, -34]]} stroke={PAPER} sw={7} amp={0.6} seed={seed + 3} />
    : mood === "flat" ? <SLine pts={[[-18, -38], [18, -38]]} stroke={PAPER} sw={7} amp={0.5} seed={seed + 3} />
    : <SLine pts={[[-24, -46], [-10, -32], [10, -32], [24, -46]]} stroke={PAPER} sw={7} amp={0.6} seed={seed + 3} />;
  const wv = wave ? Math.sin(t * 9) * 0.5 : 0;
  const lx = plug ? 150 : 140, ly = plug ? 20 : 110;
  const rx = wave ? 150 + Math.sin(wv) * 10 : 140, ry = wave ? -20 + wv * 40 : 100;
  return (
    <g transform={`translate(0 ${bob})`}>
      {/* legs */}
      <SLine pts={[[-38, 160], [-38, 205]]} sw={8} seed={seed + 1} />
      <SLine pts={[[38, 160], [38, 205]]} sw={8} seed={seed + 2} />
      <SLine pts={[[-62, 208], [-22, 208]]} sw={9} seed={seed + 3} />
      <SLine pts={[[22, 208], [62, 208]]} sw={9} seed={seed + 4} />
      {/* arms */}
      <SLine pts={[[-84, 50], [-lx, ly]]} sw={8} seed={seed + 5} />
      <SCirc cx={-lx} cy={ly} r={12} fill={ORANGE} sw={5} seed={seed + 6} />
      <SLine pts={[[84, 50], [rx, ry]]} sw={8} seed={seed + 7} />
      <SCirc cx={rx} cy={ry} r={12} fill={ORANGE} sw={5} seed={seed + 8} />
      {/* body */}
      <SBox x={-86} y={4} w={172} h={158} r={34} fill={YELLOW} seed={seed + 9} />
      <SBox x={-40} y={42} w={80} h={62} r={14} fill={PAPER} sw={5} seed={seed + 10} fillOff={[3, 3]} />
      <SLine pts={[[-14, 62], [-14, 84]]} sw={6} seed={seed + 11} />
      <SLine pts={[[14, 62], [14, 84]]} sw={6} seed={seed + 12} />
      {/* head */}
      <SLine pts={[[0, -150], [0, -184]]} sw={7} seed={seed + 13} />
      <SCirc cx={0} cy={-198} r={15} fill={ORANGE} sw={6} seed={seed + 14} />
      <SBox x={-108} y={-152} w={216} h={152} r={40} fill={CYAN} seed={seed + 15} />
      <SBox x={-78} y={-128} w={156} h={104} r={26} fill={INK} sw={4} seed={seed + 16} fillOff={[0, 0]} />
      {eye(-38)}{eye(38)}{mouth}
      <SLine pts={[[-108, -86], [-122, -86]]} sw={8} seed={seed + 17} />
      <SLine pts={[[108, -86], [122, -86]]} sw={8} seed={seed + 18} />
    </g>
  );
};

/** plug facing right, centred on its body; tip at x=+66 */
export const Plug: React.FC<{ seed?: number; color?: string }> = ({ seed = 4, color = ORANGE }) => (
  <g>
    <SLine pts={[[-60, 0], [-95, 14], [-130, -6], [-160, 8]]} sw={7} seed={seed} />
    <SBox x={-60} y={-38} w={84} h={76} r={16} fill={color} seed={seed + 1} />
    <SLine pts={[[24, -18], [66, -18]]} sw={9} seed={seed + 2} />
    <SLine pts={[[24, 18], [66, 18]]} sw={9} seed={seed + 3} />
  </g>
);
/** socket facing left; its face is at x=-30 */
export const Socket: React.FC<{ seed?: number; color?: string }> = ({ seed = 6, color = CYAN }) => (
  <g>
    <SBox x={-30} y={-52} w={90} h={104} r={18} fill={color} seed={seed} />
    <SLine pts={[[-18, -18], [8, -18]]} sw={10} seed={seed + 1} />
    <SLine pts={[[-18, 18], [8, 18]]} sw={10} seed={seed + 2} />
  </g>
);

/** app tile with a letter, no real logos */
export const Tile: React.FC<{ letter: string; label?: string; fill?: string; size?: number; seed?: number }> = ({ letter, label, fill = "#FFFFFF", size = 170, seed = 20 }) => (
  <g>
    <SBox x={-size / 2} y={-size / 2} w={size} h={size} r={size * 0.22} fill={fill} seed={seed} />
    <T x={0} y={4} size={letter.length > 1 ? size * 0.32 : size * 0.6} font={HEAD} weight={800}>{letter}</T>
    {label && <T x={0} y={size / 2 + 40} size={42}>{label}</T>}
  </g>
);

export const Phone: React.FC<{ t?: number; seed?: number }> = ({ t = 0, seed = 30 }) => (
  <g>
    <SBox x={-100} y={-180} w={200} h={360} r={40} fill="#FFFFFF" seed={seed} />
    <SLine pts={[[-26, -152], [26, -152]]} sw={7} seed={seed + 1} />
    <SCirc cx={0} cy={-20} r={44} fill={CYAN} seed={seed + 2} />
    <SLine pts={[[-18, -26], [-18, -12]]} sw={7} stroke={PAPER} seed={seed + 3} />
    <SLine pts={[[0, -38], [0, 0]]} sw={7} stroke={PAPER} seed={seed + 4} />
    <SLine pts={[[18, -30], [18, -8]]} sw={7} stroke={PAPER} seed={seed + 5} />
    <SLine pts={[[-50, 110], [50, 110]]} sw={6} seed={seed + 6} o={0.7} />
    {[0, 1, 2].map((i) => { const k = ((t * 1.4 + i / 3) % 1); return <SLine key={i} pts={[[116 + k * 70, -40 - k * 30], [124 + k * 70, -20], [116 + k * 70, 0 + k * 30]]} sw={6} seed={seed + 7 + i} o={(1 - k) * 0.9} stroke={ORANGE} />; })}
  </g>
);

export const Calendar: React.FC<{ tick?: number; seed?: number }> = ({ tick = 0, seed = 40 }) => (
  <g>
    <SBox x={-150} y={-130} w={300} h={260} r={26} fill="#FFFFFF" seed={seed} />
    <SBox x={-150} y={-130} w={300} h={64} r={26} fill={ORANGE} seed={seed + 1} />
    <SLine pts={[[-80, -150], [-80, -112]]} sw={9} seed={seed + 2} />
    <SLine pts={[[80, -150], [80, -112]]} sw={9} seed={seed + 3} />
    {Array.from({ length: 12 }, (_, i) => { const cx = -96 + (i % 4) * 64, cy = -30 + Math.floor(i / 4) * 60; return <SCirc key={i} cx={cx} cy={cy} r={7} fill={INK} sw={2} seed={seed + 10 + i} amp={1} fillOff={[0, 0]} o={i === 6 ? 0 : 0.55} />; })}
    {tick > 0 && <SCirc cx={32} cy={30} r={32} fill={GREEN} sw={5} seed={seed + 30} draw={tick} />}
    {tick > 0.4 && <SLine pts={[[16, 30], [28, 44], [50, 16]]} sw={8} stroke={PAPER} seed={seed + 31} draw={prog(tick, 0.4, 1)} />}
  </g>
);

export const ContactCard: React.FC<{ seed?: number }> = ({ seed = 50 }) => (
  <g>
    <SBox x={-170} y={-85} w={340} h={170} r={24} fill="#FFFFFF" seed={seed} />
    <SCirc cx={-100} cy={-10} r={40} fill={YELLOW} seed={seed + 1} />
    <SCirc cx={-100} cy={-24} r={12} fill={INK} sw={2} seed={seed + 2} amp={0.6} fillOff={[0, 0]} />
    <SLine pts={[[-124, 10], [-100, -2], [-76, 10]]} sw={6} seed={seed + 3} />
    <SLine pts={[[-40, -34], [120, -34]]} sw={8} seed={seed + 4} />
    <SLine pts={[[-40, 4], [90, 4]]} sw={6} seed={seed + 5} o={0.6} />
    <SLine pts={[[-40, 36], [110, 36]]} sw={6} seed={seed + 6} o={0.6} />
  </g>
);

export const Server: React.FC<{ seed?: number; label?: string }> = ({ seed = 60, label }) => (
  <g>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <SBox x={-170} y={-140 + i * 96} w={340} h={84} r={18} fill={i === 1 ? CYAN : "#FFFFFF"} seed={seed + i} />
        <SCirc cx={-130} cy={-98 + i * 96} r={9} fill={i === 1 ? YELLOW : ORANGE} sw={4} seed={seed + 10 + i} amp={0.8} />
        <SLine pts={[[-90, -98 + i * 96], [100, -98 + i * 96]]} sw={6} seed={seed + 20 + i} o={0.5} />
      </g>
    ))}
    {label && <T x={0} y={178} size={46}>{label}</T>}
  </g>
);

export const Doc: React.FC<{ rows?: number; w?: number; h?: number; seed?: number; fill?: string; cells?: boolean }> = ({ rows = 5, w = 260, h = 340, seed = 70, fill = "#FFFFFF", cells = true }) => (
  <g>
    <SBox x={-w / 2} y={-h / 2} w={w} h={h} r={16} fill={fill} seed={seed} />
    {Array.from({ length: rows }, (_, i) => {
      const y = -h / 2 + 50 + i * ((h - 90) / Math.max(1, rows - 1));
      return (
        <g key={i}>
          <SLine pts={[[-w / 2 + 28, y], [w / 2 - 28, y]]} sw={4} seed={seed + 3 + i} o={0.7} />
          {cells && <SLine pts={[[-w / 2 + 28 + (w - 56) / 3, y - 22], [-w / 2 + 28 + (w - 56) / 3, y + 22]]} sw={4} seed={seed + 20 + i} o={0.5} />}
        </g>
      );
    })}
  </g>
);

export const Cross: React.FC<{ s?: number; seed?: number; d?: number }> = ({ s = 120, seed = 80, d = 1 }) => (
  <g>
    <SLine pts={[[-s, -s], [s, s]]} stroke={RED} sw={16} seed={seed} draw={prog(d, 0, 0.55)} />
    <SLine pts={[[s, -s], [-s, s]]} stroke={RED} sw={16} seed={seed + 1} draw={prog(d, 0.45, 1)} />
  </g>
);
export const Check: React.FC<{ s?: number; seed?: number; d?: number; color?: string }> = ({ s = 40, seed = 85, d = 1, color = GREEN }) => (
  <SLine pts={[[-s, 0], [-s * 0.35, s * 0.7], [s, -s * 0.8]]} stroke={color} sw={14} seed={seed} draw={d} />
);

/** bubble with a tail pointing down-left */
export const Bubble: React.FC<{ w: number; h: number; fill?: string; seed?: number; tail?: "l" | "r" | "none" }> = ({ w, h, fill = "#FFFFFF", seed = 90, tail = "l" }) => (
  <g>
    <SBox x={-w / 2} y={-h / 2} w={w} h={h} r={34} fill={fill} seed={seed} />
    {tail !== "none" && <SPoly pts={tail === "l" ? [[-w / 2 + 40, h / 2 - 4], [-w / 2 + 20, h / 2 + 46], [-w / 2 + 90, h / 2 - 4]] : [[w / 2 - 40, h / 2 - 4], [w / 2 - 20, h / 2 + 46], [w / 2 - 90, h / 2 - 4]]} fill={fill} sw={6} seed={seed + 3} amp={1} />}
  </g>
);

/** typewriter text inside svg (fixed start) */
export const Typed: React.FC<{ t: number; at: number; text: string; x: number; y: number; size?: number; cps?: number; color?: string; anchor?: "middle" | "start" }> = ({ t, at, text, x, y, size = 42, cps = 18, color = INK, anchor = "middle" }) => {
  const n = Math.max(0, Math.min(text.length, Math.floor((t - at) * cps)));
  if (t < at) return null;
  const caret = Math.floor(t * 2.5) % 2 === 0 && n < text.length;
  return <text x={x} y={y} fontSize={size} fill={color} fontFamily={HAND} textAnchor={anchor} dominantBaseline="central">{text.slice(0, n)}{caret ? "|" : ""}</text>;
};

export const Cursor: React.FC<{ x: number; y: number; press?: number }> = ({ x, y, press = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${1 - press * 0.12})`}>
    <SPoly pts={[[0, 0], [0, 70], [18, 54], [32, 86], [46, 80], [32, 50], [56, 50]]} fill={"#FFFFFF"} sw={6} seed={95} amp={0.8} />
  </g>
);

export const Gear: React.FC<{ rot: number; r?: number; seed?: number }> = ({ rot, r = 60, seed = 100 }) => {
  const pts: P[] = [];
  const n = 8;
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + (rot * Math.PI) / 180; const rr = i % 2 === 0 ? r : r * 0.78; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); pts.push([Math.cos(a + 0.12) * rr, Math.sin(a + 0.12) * rr]); }
  return (
    <g>
      <SPoly pts={pts} fill={YELLOW} sw={6} seed={seed} amp={0.8} />
      <SCirc cx={0} cy={0} r={r * 0.3} fill={PAPER} sw={5} seed={seed + 1} amp={0.6} fillOff={[0, 0]} />
    </g>
  );
};

/** wire between two points with a gentle bend; p = draw progress */
export const Wire: React.FC<{ a: P; b: P; bend?: number; p?: number; color?: string; sw?: number; seed?: number; dash?: string }> = ({ a, b, bend = 0, p = 1, color = INK, sw = 7, seed = 120, dash }) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const m: P = [mx - (dy / L) * bend, my + (dx / L) * bend];
  return <SLine pts={[a, [lerp(a[0], m[0], 0.5), lerp(a[1], m[1], 0.5)], m, [lerp(m[0], b[0], 0.5), lerp(m[1], b[1], 0.5)], b]} stroke={color} sw={sw} draw={p} seed={seed} dash={dash} />;
};

/** little packet travelling along a wire */
export const Packet: React.FC<{ a: P; b: P; u: number; color?: string; size?: number }> = ({ a, b, u, color = YELLOW, size = 18 }) => {
  if (u <= 0 || u >= 1) return null;
  return <SBox x={lerp(a[0], b[0], u) - size} y={lerp(a[1], b[1], u) - size} w={size * 2} h={size * 2} r={8} fill={color} sw={5} seed={7} amp={0.6} fillOff={[2, 2]} />;
};

export const Spark: React.FC<{ x: number; y: number; k: number; color?: string }> = ({ x, y, k, color = ORANGE }) => {
  if (k <= 0 || k >= 1) return null;
  const f = useCurrentFrame();
  void f;
  return (
    <g opacity={1 - k}>
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const r0 = 22 + k * 20, r1 = 40 + k * 70; return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={y + Math.sin(a) * r1} stroke={color} strokeWidth={8} strokeLinecap="round" />; })}
    </g>
  );
};

export { GREY, SOFT };
