import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO, MONT } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, SEC_END, SEC_START, wordAt as w } from "./common";
import { partR, partTimes } from "./Build";
import { Bar } from "./Scenes2";
import { Bg, Chip, CropTop, FULL, RobotSide, Tag, Title, WeedTop, mix, useT } from "./Parts";

/** a photo in a frame whose children use the picture's own 1536 x 1024 coordinates; `focus` zooms into a point */
export const AnnotPhoto: React.FC<React.PropsWithChildren<{ file: string; x: number; y: number; wpx: number; o?: number; color?: string; zoom?: number; fx?: number; fy?: number; filter?: string; radius?: number }>> = ({
  file, x, y, wpx, o = 1, color = AMBER, zoom = 1, fx = 768, fy = 512, filter, radius = 14, children,
}) => {
  const sc = wpx / 1536, hpx = (wpx * 2) / 3;
  if (o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: wpx, height: hpx, opacity: o, borderRadius: radius, overflow: "hidden", border: `3px solid ${color}`, boxShadow: `0 24px 70px rgba(0,0,0,0.6), 0 0 34px ${color}33`, boxSizing: "content-box" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1536, height: 1024, transform: `scale(${sc * zoom}) translate(${-(fx - 768) * 0}px,0)`, transformOrigin: "0 0", marginLeft: (wpx / 2) - fx * sc * zoom, marginTop: (hpx / 2) - fy * sc * zoom }}>
        <Img src={staticFile(`weedbot/${file}`)} style={{ position: "absolute", left: 0, top: 0, width: 1536, height: 1024, filter }} />
        <svg viewBox="0 0 1536 1024" width={1536} height={1024} style={{ position: "absolute", left: 0, top: 0 }}>{children}</svg>
      </div>
    </div>
  );
};

const WEEDS_T: [number, number, number][] = [[497, 225, 62], [203, 258, 72], [1043, 135, 72], [1068, 322, 72], [795, 262, 52], [574, 352, 56], [195, 390, 56], [778, 484, 42], [500, 630, 76], [570, 722, 62], [207, 605, 62], [186, 722, 56], [1425, 330, 56], [1450, 790, 76], [1430, 565, 52], [1390, 635, 46], [760, 885, 52], [1040, 745, 46]];
const CROPS_T: [number, number, number, number][] = [[270, 30, 200, 300], [255, 330, 220, 250], [585, 50, 210, 340], [585, 400, 230, 270], [840, 90, 190, 310], [850, 380, 190, 290], [1150, 100, 240, 300], [1150, 420, 230, 280]];

export const s4Times = () => ({
  computer: w(4, "computer"), little: w(4, "little"), drain: w(4, "drain"), model: w(4, "model"), pictures: w(4, "pictures"), crops: w(4, "crops"),
  cameras: w(4, "cameras"), down: w(4, "down"), tell: w(4, "tell"), hard: w(4, "hard"), same: w(4, "same"),
  sunlight: w(4, "sunlight"), shakes: w(4, "shakes"), led: w(4, "led"), flash: w(4, "flash"), steadier: w(4, "steadier"), cover: w(4, "cover"), glare: w(4, "glare"),
  combines: w(4, "combines"), position: w(4, "position"), exactly: w(4, "exactly"), weed: w(4, "weed", 3),
});

const Tiles: React.FC<{ t: number; a: number; x: number; y: number }> = ({ t, a, x, y }) => (
  <g transform={`translate(${x},${y})`}>
    {Array.from({ length: 40 }).map((_, i) => {
      const c = i % 8, r = Math.floor(i / 8);
      const weed = rnd(i + 3) > 0.5;
      const on = clamp((t - a - i * 0.045) * 5);
      return (
        <g key={i} transform={`translate(${c * 68},${r * 68})`} opacity={on}>
          <rect width={58} height={58} rx={8} fill="#1c120d" stroke={weed ? MAGENTA : GREEN} strokeWidth={2.5} />
          {weed ? <WeedTop x={29} y={32} s={0.9} rot={rnd(i) * 360} /> : <CropTop x={29} y={29} s={0.9} rot={rnd(i + 8) * 360} />}
        </g>
      );
    })}
  </g>
);

export const S4: React.FC = () => {
  const t = useT();
  const k = s4Times();
  const pt = partTimes();
  const r = partR(t, pt);
  const v1 = t < k.cameras - 0.5;
  const v2 = t >= k.cameras - 0.7 && t < k.sunlight - 0.5;
  const v3 = t >= k.sunlight - 0.7 && t < k.combines - 0.5;
  const v4 = t >= k.combines - 0.7;
  const fade = (a: number, b: number) => prog(t, a, a + 0.5) * (1 - prog(t, b - 0.5, b));
  const rx = 150, ry = 190, rs = 1.0;
  /* eye view: scan line detects everything */
  const scan = prog(t, k.tell - 0.4, k.tell + 3.2, eio);
  /* the hard case */
  const hardOn = t >= k.hard - 0.3;
  const decide = prog(t, k.same + 1.2, k.same + 1.8);
  const flick = Math.floor(t * 5) % 2 === 0;
  /* light problem */
  const ph = t - k.sunlight;
  const flicker = 0.62 + 0.55 * Math.abs(Math.sin(ph * 7.3)) * (1 - prog(t, k.led + 1.5, k.led + 2.2));
  const blur = (1 - prog(t, k.led + 1.5, k.led + 2.3)) * (2 + 3 * Math.abs(Math.sin(ph * 9)));
  const shutter = (a: number) => Math.round((t - a) * 6);
  const coverP = prog(t, k.cover - 0.1, k.cover + 0.9, eo);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Bg t={t} />
      {/* ------------ V1: the computer and the AI model ------------ */}
      {v1 && (
        <AbsoluteFill style={{ opacity: fade(SEC_START(4) - 0.4, k.cameras) }}>
          <svg width={1920} height={1080} style={FULL}>
            <RobotSide x={rx} y={ry} s={rs} r={r} wheelRot={t * 30} batt={0.85} sunHit={0.3} glow={{ computer: pulse(t, pt.computer + 0.3, pt.computer + 1.8) }} />
            {/* the AI model: a wall of pictures flows into the chip */}
            <g opacity={prog(t, k.model - 0.4, k.model + 0.5)}>
              <rect x={1030} y={140} width={800} height={430} rx={18} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
              <text x={1060} y={188} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={4} fill={CYAN}>AI MODEL LEARNS FROM PICTURES</text>
              <Tiles t={t} a={k.pictures - 0.2} x={1068} y={215} />
            </g>
            {/* flow from the wall to the chip */}
            {Array.from({ length: 12 }).map((_, i) => {
              const p = ((t * 0.5 + i / 12) % 1), on = clamp((t - k.pictures) * 2);
              const sx = 1030, sy = 220 + rnd(i) * 300, ex = rx + 640 * rs, ey = ry + 283 * rs;
              const x = (1 - p) * sx + p * ex + Math.sin(p * 3.14) * -30, y = (1 - p) * sy + p * ey;
              return <rect key={i} x={x - 6} y={y - 6} width={12} height={12} rx={3} fill={i % 2 ? GREEN : MAGENTA} opacity={Math.sin(p * Math.PI) * on} />;
            })}
            <Bar x={1060} y={690} w={420} v={0.12} label="AI CHIP POWER USE" color={CYAN} o={prog(t, k.little - 0.3, k.little + 0.5)} />
            <Bar x={1060} y={780} w={420} v={0.85} label="BATTERY" color={SUN} o={prog(t, k.drain - 0.5, k.drain + 0.4)} />
          </svg>
          <Chip x={rx + 640 * rs} y={ry + 195 * rs} text="SMALL, TOUGH, BUILT FOR ROBOTS" color={CYAN} size={22} align="center" s={pop(t, k.computer + 0.3)} />
          <Chip x={1500} y={740} text="BARELY TOUCHES THE BATTERY" color={CYAN} size={20} s={pop(t, k.drain)} />
          <Chip x={1060} y={622} text="LITTLE POWER" color={CYAN} size={22} s={pop(t, k.little)} />
        </AbsoluteFill>
      )}
      {/* ------------ V2: what the cameras see ------------ */}
      {v2 && (
        <AbsoluteFill style={{ opacity: fade(k.cameras - 0.7, k.sunlight) }}>
          {!hardOn && (
            <AnnotPhoto file="top_weeds.png" x={110} y={130} wpx={1170} color={CYAN} o={1 - prog(t, k.hard - 0.5, k.hard - 0.2)}>
              {WEEDS_T.map(([cx, cy, sz], i) => {
                const a = clamp((scan * 1030 - cy) / 70);
                return (
                  <g key={i} opacity={a > 0 ? 1 : 0}>
                    <rect x={cx - sz} y={cy - sz} width={sz * 2} height={sz * 2} rx={6} fill={MAGENTA} fillOpacity={0.14} stroke={MAGENTA} strokeWidth={6} strokeDasharray={`${a * 700} 700`} />
                    {a > 0.6 && <text x={cx - sz} y={cy - sz - 10} fontFamily={MONO} fontWeight={700} fontSize={30} fill={MAGENTA}>WEED</text>}
                  </g>
                );
              })}
              {CROPS_T.map(([bx, by, bw, bh], i) => {
                const a = clamp((scan * 1030 - by) / 70);
                return (
                  <g key={i} opacity={a > 0 ? 1 : 0}>
                    <rect x={bx} y={by} width={bw} height={bh} rx={8} fill={GREEN} fillOpacity={0.1} stroke={GREEN} strokeWidth={6} strokeDasharray={`${a * 1600} 1600`} />
                    {a > 0.6 && <text x={bx} y={by - 10} fontFamily={MONO} fontWeight={700} fontSize={30} fill={GREEN}>CROP</text>}
                  </g>
                );
              })}
              <rect x={0} y={scan * 1030 - 4} width={1536} height={8} fill={CYAN} opacity={scan > 0 && scan < 1 ? 0.9 : 0} />
            </AnnotPhoto>
          )}
          {hardOn && (
            <AnnotPhoto file="top_lookalike.png" x={110} y={130} wpx={1170} color={AMBER} o={prog(t, k.hard - 0.5, k.hard - 0.1)}>
              <rect x={240} y={245} width={515} height={500} rx={10} fill="none" strokeWidth={7} stroke={decide > 0 ? GREEN : flick ? GREEN : MAGENTA} />
              <rect x={778} y={365} width={555} height={355} rx={10} fill="none" strokeWidth={7} stroke={decide > 0 ? MAGENTA : flick ? MAGENTA : GREEN} />
              <text x={250} y={232} fontFamily={MONO} fontWeight={700} fontSize={36} fill={decide > 0 ? GREEN : TEXT}>{decide > 0 ? "CROP" : "?"}</text>
              <text x={788} y={352} fontFamily={MONO} fontWeight={700} fontSize={36} fill={decide > 0 ? MAGENTA : TEXT}>{decide > 0 ? "WEED" : "?"}</text>
            </AnnotPhoto>
          )}
          <svg width={1920} height={1080} style={FULL}>
            {/* camera diagram on the right */}
            <g opacity={prog(t, k.cameras - 0.2, k.cameras + 0.6)}>
              <RobotSide x={1330} y={190} s={0.52} r={r} dim={0.9} stroke={5} />
              <path d={`M ${1330 + 520 * 0.52} ${190 + 364 * 0.52} L ${1330 + 430 * 0.52} ${190 + 535 * 0.52} H ${1330 + 610 * 0.52} Z`} fill={CYAN} opacity={0.2} />
              <path d={`M ${1330 + 520 * 0.52} ${190 + 364 * 0.52} L ${1330 + 430 * 0.52} ${190 + 535 * 0.52} M ${1330 + 520 * 0.52} ${190 + 364 * 0.52} L ${1330 + 610 * 0.52} ${190 + 535 * 0.52}`} stroke={CYAN} strokeWidth={3} strokeDasharray="8 8" />
            </g>
            <g opacity={prog(t, k.tell - 0.2, k.tell + 0.6)}>
              <rect x={1330} y={540} width={26} height={26} rx={4} fill={GREEN} fillOpacity={0.2} stroke={GREEN} strokeWidth={4} />
              <text x={1372} y={562} fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={3} fill={GREEN}>CROP: PROTECT</text>
              <rect x={1330} y={600} width={26} height={26} rx={4} fill={MAGENTA} fillOpacity={0.2} stroke={MAGENTA} strokeWidth={4} />
              <text x={1372} y={622} fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={3} fill={MAGENTA}>WEED: TARGET</text>
            </g>
          </svg>
          <Chip x={1330} y={150} text="CAMERAS LOOK STRAIGHT DOWN" color={CYAN} size={22} s={pop(t, k.down)} />
          {hardOn && <Chip x={140} y={950} text="CROP OR WEED? ALMOST THE SAME" color={AMBER} s={pop(t, k.hard)} />}
          {hardOn && <Chip x={1330} y={700} text={decide > 0 ? "DECIDED: THE RIGHT ONE IS A WEED" : "DECIDING..."} color={decide > 0 ? MAGENTA : AMBER} size={22} s={pop(t, k.same - 0.4)} />}
        </AbsoluteFill>
      )}
      {/* ------------ V3: the light problem ------------ */}
      {v3 && (
        <AbsoluteFill style={{ opacity: fade(k.sunlight - 0.7, k.combines) }}>
          <AnnotPhoto file="top_weeds.png" x={110} y={150} wpx={780} color={RED} zoom={2.2} fx={1060} fy={300} filter={`brightness(${flicker}) blur(${blur}px)`} radius={14}>
            <rect x={0} y={0} width={1536} height={1024} fill="none" />
          </AnnotPhoto>
          <AnnotPhoto file="top_weeds.png" x={1030} y={150} wpx={780} color={GREEN} zoom={2.2} fx={1060} fy={300} filter={`brightness(${lerp(flicker, 1, prog(t, k.led + 1.4, k.led + 2.2))}) blur(${blur * 0.0}px)`} o={prog(t, k.led - 0.3, k.led + 0.5)} radius={14} />
          <Chip x={110} y={110} text="NO LIGHTS: BRIGHTNESS JUMPS, PICTURE BLURS" color={RED} size={21} s={pop(t, k.sunlight + 0.3)} />
          <Chip x={1030} y={110} text="SYNCED FLASHES: STEADY PICTURE" color={GREEN} size={21} s={pop(t, k.steadier - 0.4)} />
          <svg width={1920} height={1080} style={FULL}>
            {/* camera shutter vs LED flash timeline */}
            <g opacity={prog(t, k.led - 0.2, k.led + 0.6)} transform="translate(1030,860)">
              <text x={0} y={-72} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={3} fill={DIM}>CAMERA SHUTTER</text>
              <text x={0} y={-12} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={3} fill={DIM}>LED FLASH</text>
              <rect x={190} y={-98} width={590} height={40} rx={6} fill="#0b1115" stroke="#2a3a44" strokeWidth={2} />
              <rect x={190} y={-38} width={590} height={40} rx={6} fill="#0b1115" stroke="#2a3a44" strokeWidth={2} />
              {Array.from({ length: 9 }).map((_, i) => {
                const px = 215 + i * 66, on = ((t * 4.5 - i * 0.5) % 4.5) >= 0 && clamp((t - k.led) * 3 - i * 0.12) > 0;
                const hit = Math.max(0, 1 - Math.abs(((t * 3) % 1) - (i / 9)) * 9);
                return (
                  <g key={i} opacity={on ? 1 : 0}>
                    <rect x={px} y={-92} width={16} height={28} rx={3} fill={CYAN} />
                    <rect x={px - 6} y={-32} width={28} height={28} rx={3} fill="#fff" opacity={0.55 + 0.45 * hit} />
                  </g>
                );
              })}
            </g>
            {/* the robot belly with the cover dropping down */}
            <g transform="translate(300,790)" opacity={prog(t, k.cover - 0.6, k.cover + 0.2)}>
              <rect x={-140} y={-20} width={280} height={36} rx={10} fill="rgba(255,176,32,0.1)" stroke={AMBER} strokeWidth={4} />
              <circle cx={0} cy={26} r={20} fill="#10161a" stroke={CYAN} strokeWidth={4} />
              {Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 46} cy={26 + Math.sin(a) * 12} r={5} fill="#fff" />; })}
              {/* the cover: walls come down around it */}
              <path d={`M -64 ${lerp(-10, 8, coverP)} V ${lerp(20, 98, coverP)} H 64 V ${lerp(-10, 8, coverP)}`} fill="none" stroke={AMBER} strokeWidth={8} strokeLinejoin="round" />
              {/* glare and wind blocked */}
              {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${-190 + i * 20} ${-60 + i * 22} H ${-90} `} stroke={SUN} strokeWidth={6} strokeLinecap="round" opacity={(1 - coverP) * 0.9 + 0.1} />)}
              {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${190 - i * 20} ${-60 + i * 22} H ${90} `} stroke={CYAN2} strokeWidth={6} strokeLinecap="round" strokeDasharray="12 10" opacity={(1 - coverP) * 0.9 + 0.1} />)}
              {coverP > 0.9 && [-1, 1].map((sd) => <path key={sd} d={`M ${sd * 100} -30 L ${sd * 76} -12`} stroke={RED} strokeWidth={6} strokeLinecap="round" />)}
            </g>
          </svg>
          <Chip x={300} y={915} text="COVER BLOCKS GLARE AND WIND" color={AMBER} size={21} align="center" s={pop(t, k.cover)} />
        </AbsoluteFill>
      )}
      {/* ------------ V4: the map ------------ */}
      {v4 && (
        <AbsoluteFill style={{ opacity: prog(t, k.combines - 0.7, k.combines - 0.2) }}>
          <svg width={1920} height={1080} style={FULL}>
            <rect x={110} y={130} width={1150} height={780} rx={18} fill="#1f3a28" stroke="#2f5a3d" strokeWidth={3} />
            {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M 110 ${200 + i * 105} H 1260`} stroke="#2b5037" strokeWidth={26} opacity={0.6} />)}
            {Array.from({ length: 24 }).map((_, i) => <path key={i} d={`M ${110 + i * 48} 130 V 910`} stroke="#2a4a37" strokeWidth={1} opacity={0.45} />)}
            {Array.from({ length: 16 }).map((_, i) => <path key={i} d={`M 110 ${130 + i * 49} H 1260`} stroke="#2a4a37" strokeWidth={1} opacity={0.45} />)}
            {/* the camera footprint moving along a row */}
            {(() => {
              const p = prog(t, k.combines, k.exactly + 1.8, eio);
              const cx = 190 + p * 940;
              return (
                <g>
                  <rect x={cx - 70} y={425} width={140} height={110} rx={8} fill={CYAN} fillOpacity={0.16} stroke={CYAN} strokeWidth={4} />
                  <circle cx={cx} cy={480} r={9} fill={AMBER} />
                  {[[260, 300], [420, 560], [560, 340], [690, 610], [850, 330], [980, 570]].map(([px, py], i) => {
                    const a = clamp((t - (k.position - 0.2 + i * 0.5)) * 3);
                    return (
                      <g key={i} opacity={a} transform={`translate(${px},${py - (1 - a) * 40})`}>
                        <path d="M0 0 C -26 -34 -26 -66 0 -66 C 26 -66 26 -34 0 0 Z" fill={MAGENTA} stroke="#fff" strokeWidth={2.5} />
                        <circle cy={-46} r={8} fill="#fff" />
                        <circle cy={4} r={14 * a} fill="none" stroke={MAGENTA} strokeWidth={2.5} opacity={1 - a * 0.7} />
                      </g>
                    );
                  })}
                </g>
              );
            })()}
            {/* GPS satellites + the position */}
            <g opacity={prog(t, k.position - 0.3, k.position + 0.5)} transform="translate(1520,300)">
              <text x={-150} y={-120} fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={4} fill={CYAN}>WHERE AM I?</text>
              <circle r={70} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.5} />
              <circle r={40} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.8} />
              <circle r={8} fill={AMBER} />
              <path d="M-150 -60 L -9 -6 M150 -50 L 9 -6 M0 -150 L 0 -14" stroke={CYAN} strokeWidth={2} strokeDasharray="6 8" />
              {[[-150, -60], [150, -50], [0, -150]].map(([sx, sy], i) => <rect key={i} x={sx - 14} y={sy - 8} width={28} height={16} rx={3} fill="#10161a" stroke={CYAN} strokeWidth={3} />)}
            </g>
            <g opacity={prog(t, k.combines - 0.3, k.combines + 0.5)} transform="translate(1520,620)">
              <text x={-150} y={-100} fontFamily={MONO} fontWeight={700} fontSize={26} letterSpacing={4} fill={MAGENTA}>WHAT DO I SEE?</text>
              <rect x={-150} y={-80} width={300} height={190} rx={12} fill="#2b1f18" />
              <WeedTop x={-70} y={10} s={1.4} /><WeedTop x={40} y={50} s={1.1} rot={40} /><CropTop x={90} y={-20} s={1.1} />
              <rect x={-150} y={-80} width={300} height={190} rx={12} fill="none" stroke={CYAN} strokeWidth={3} />
            </g>
          </svg>
          <Chip x={110} y={95} text="CAMERA PICTURE + POSITION = WEED PIN ON THE MAP" color={CYAN} size={22} s={pop(t, k.combines)} />
          <Chip x={1520} y={830} text="EXACT SPOT OF EVERY WEED" color={MAGENTA} size={22} align="center" s={pop(t, k.exactly)} />
        </AbsoluteFill>
      )}
      <Tag />
    </AbsoluteFill>
  );
};
