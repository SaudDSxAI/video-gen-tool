import React from "react";
import { Img, staticFile } from "remotion";
import { BLUE, Chip, GREEN, HeadSeq, INK, ORANGE, Page, RED, Scene, clamp, eio, eo, lerp, prog } from "./Parts";
import { L0, SC, w } from "./common";
import { BODY, HEAD } from "./fonts";

const FR = 960, FX = 60, FY = 520; // frame
const BASE = 6;
const lerpc = (c1: number[], c2: number[], t: number) => c1.map((v, i) => Math.round(lerp(v, c2[i], clamp(t))));
const rgb = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const heatCol = (h: number) => (h < 0.5 ? rgb(lerpc([150, 168, 200], [255, 160, 40], h * 2)) : rgb(lerpc([255, 160, 40], [255, 50, 30], (h - 0.5) * 2)));

const opK = (k: number, Z: number) => (k === 0 ? 1 : clamp((Z - (k - 0.45)) / 0.45)) * (k === 3 ? 1 : 1 - clamp((Z - (k + 0.55)) / 0.45));
const STOPS = [-0.523, -1.222, -2.699, -8.699];
const fovLog = (Z: number) => { const k = Math.min(2, Math.floor(clamp(Z, 0, 2.999))), f = Z - k; return lerp(STOPS[k], STOPS[k + 1], clamp(f)); };
const fmt = (lg: number) => {
  const v = Math.pow(10, lg);
  if (v >= 0.01) return `${(v * 100).toFixed(v * 100 >= 10 ? 0 : 1)} cm`;
  if (v >= 1e-3) return `${(v * 1000).toFixed(v * 1000 >= 10 ? 0 : 1)} mm`;
  if (v >= 1e-6) return `${(v * 1e6).toFixed(v * 1e6 >= 10 ? 0 : 1)} µm`;
  return `${(v * 1e9).toFixed(v * 1e9 >= 10 ? 0 : 1)} nm`;
};

export const SZ: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.z;
  const tPush = w("p03s01", "pushes"), tCreating = w("p03s01", "creating"), tEddy = w("p03s01", "eddy");
  const tElecs = w("p04s00", "electrons"), tInter = w("p04s00", "interacting"), tAtomic = w("p04s00", "atomic"), tTrans = w("p04s00", "transferred"), tMaking = w("p04s00", "making"), tVib = w("p04s00", "vibrate");
  const tThat = L0("p04s01"), tHeatW = w("p04s01", "heat"), tNext = L0("p05s00"), tTheir = w("p04s00", "Their"), tThe = w("p03s01", "The");
  const ZT0 = a + 0.35, ZT1 = ZT0 + 7.2, ZR0 = tThat, ZR1 = tNext - 0.05;
  const Z = t < ZR0 ? 3 * eio(prog(t, ZT0, ZT1)) : 3 * (1 - eio(prog(t, ZR0, ZR1)));
  const hf = prog(t, ZR0, ZR0 + 1.4);
  const frameIn = eo(prog(t, a, a + 0.5));
  const LAY = [
    { src: t >= ZR0 ? "thermal_hob" : "cutaway_hob", org: t >= ZR0 ? "50% 40%" : "49% 42%" },
    { src: "pan_base", org: "51% 44%" },
    { src: "steel_grains", org: "50% 50%" },
  ];
  // ---- atom world ----
  const acT = Math.max(0, t - tPush), ramp = prog(t, tPush, tPush + 1.2);
  const fAC = 0.5;
  const sw = Math.sin(2 * Math.PI * fAC * acT) * ramp;
  const dirv = Math.cos(2 * Math.PI * fAC * acT);
  const h = Math.pow(prog(t, tTrans, tVib + 2.6), 0.9);
  const collOn = prog(t, tInter - 0.1, tInter + 0.5);
  const amp = 2.5 + 15 * h;
  const atoms: { x: number; y: number; i: number; j: number }[] = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) atoms.push({ x: 60 + 120 * i, y: 60 + 120 * j, i, j });
  const aPos = (A: { x: number; y: number; i: number; j: number }) => {
    const k = A.i * 8 + A.j;
    return [A.x + amp * Math.sin(t * (6.1 + (k % 5) * 0.7) + k * 1.9), A.y + amp * Math.cos(t * (5.3 + (k % 4) * 0.8) + k * 2.3)];
  };
  const eN = 34;
  const els = Array.from({ length: eN }, (_, e) => {
    const lane = e % 7, x0 = 70 + ((e * 173) % 820), y0 = 120 * (lane + 1);
    const x = x0 + 120 * sw + 4 * Math.sin(t * 9 + e * 2.7);
    const y = y0 + 30 * Math.sin(x * 0.047 + e * 1.3) * ramp + 0.0004 * (x - 480) * (x - 480) * 0.0 + 3 * Math.cos(t * 8 + e);
    return { x, y, e, lane };
  });
  const flashes: React.ReactNode[] = [];
  els.forEach((E) => {
    if (collOn <= 0) return;
    const col = Math.round((E.x - 60) / 120), cx = 60 + 120 * col;
    const ar = E.y > 120 * (E.lane + 1) ? E.lane + 1 : E.lane;
    const ay = 60 + 120 * ar;
    const d = Math.hypot(E.x - cx, E.y - ay);
    if (d < 58 && col >= 0 && col < 8) {
      const f = (1 - d / 58) * collOn;
      const mx = (E.x + cx) / 2, my = (E.y + ay) / 2;
      const R = (16 + 18 * f) * (1 + 0.6 * h);
      flashes.push(
        <g key={E.e} opacity={clamp(f * 1.6)}>
          <circle cx={mx} cy={my} r={R} fill={h > 0.05 ? "#FFE3A0" : "#fff"} opacity={0.9} />
          {[0, 1, 2, 3, 4, 5].map((q) => <line key={q} x1={mx + Math.cos(q * 1.05) * R * 0.9} y1={my + Math.sin(q * 1.05) * R * 0.9} x2={mx + Math.cos(q * 1.05) * R * 1.9} y2={my + Math.sin(q * 1.05) * R * 1.9} stroke="#FFD27A" strokeWidth={5} strokeLinecap="round" />)}
        </g>,
      );
    }
  });
  const atomOp = opK(3, Z), atomScale = Math.pow(BASE, Z - 3);
  // eddy inset
  const inOn = eo(prog(t, tCreating - 0.1, tCreating + 0.4)) * (1 - prog(t, ZR0 - 0.1, ZR0 + 0.3));
  const rot = 1.6 * Math.sin(2 * Math.PI * fAC * acT);
  // HUD
  const lg = fovLog(Z);
  const hudOn = eo(prog(t, a + 0.2, a + 0.6)) * (1 - prog(t, ZR1 + 0.1, ZR1 + 0.4));
  const eP = els[6];
  const aTag = aPos(atoms[8 * 6 + 6]);
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: FX, top: FY, width: FR, height: FR, borderRadius: 48, overflow: "hidden", background: "#E9EDF3", boxShadow: "0 30px 70px rgba(11,27,58,0.3), 0 6px 18px rgba(11,27,58,0.18)", opacity: frameIn, transform: `scale(${0.96 + 0.04 * frameIn})` }}>
        {LAY.map((L, k) => {
          const o = opK(k, Z);
          if (o <= 0.01) return null;
          return (
            <div key={k} style={{ position: "absolute", inset: 0, opacity: o, transform: `scale(${Math.pow(BASE, Z - k)})`, transformOrigin: L.org }}>
              <Img src={staticFileInd(L.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              {k > 0 && hf > 0 && <div style={{ position: "absolute", inset: 0, background: "rgba(255,70,20,0.45)", opacity: hf }} />}
            </div>
          );
        })}
        {atomOp > 0.01 && (
          <div style={{ position: "absolute", inset: 0, opacity: atomOp, transform: `scale(${atomScale})`, transformOrigin: "50% 50%", background: "radial-gradient(circle at 50% 45%, #1B2F5E 0%, #0B1B3A 75%)" }}>
            <svg viewBox="0 0 960 960" width={FR} height={FR}>
              {atoms.map((A) => {
                const [x, y] = aPos(A);
                const col = heatCol(h);
                return (
                  <g key={`${A.i}_${A.j}`}>
                    {h > 0.02 && <circle cx={x} cy={y} r={40 + 28 * h} fill={RED} opacity={0.34 * h} />}
                    <circle cx={x} cy={y} r={36} fill={col} stroke="#fff" strokeWidth={3} opacity={0.97} />
                    <circle cx={x - 11} cy={y - 12} r={11} fill="#fff" opacity={0.4} />
                  </g>
                );
              })}
              {flashes}
              {els.map((E) => (
                <g key={E.e}>
                  <circle cx={E.x} cy={E.y} r={14} fill={ORANGE} stroke="#fff" strokeWidth={3} />
                  <rect x={E.x - 6} y={E.y - 2} width={12} height={4} rx={2} fill="#fff" />
                </g>
              ))}
              {ramp > 0 && (
                <g opacity={ramp} transform="translate(400 52)">
                  <rect x={-250} y={-34} width={500} height={68} rx={34} fill="#fff" opacity={0.95} />
                  <g transform={`translate(-140 0) scale(${dirv >= 0 ? 1 : -1} 1)`}>
                    <line x1={-70} y1={0} x2={70} y2={0} stroke={BLUE} strokeWidth={10} strokeLinecap="round" />
                    <path d="M 48 -20 L 76 0 L 48 20" fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                  <text x={50} y={12} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={32} fill={INK}>FIELD PUSHES</text>
                </g>
              )}
              {t > tElecs && (
                <g opacity={eo(prog(t, tElecs, tElecs + 0.3)) * (1 - prog(t, tAtomic - 0.2, tAtomic))}>
                  <line x1={eP.x} y1={eP.y} x2={190} y2={890} stroke="#fff" strokeWidth={4} />
                  <rect x={70} y={862} width={240} height={58} rx={16} fill={ORANGE} />
                  <text x={190} y={902} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={36} fill="#fff">ELECTRON</text>
                </g>
              )}
              {t > tAtomic && (
                <g opacity={eo(prog(t, tAtomic, tAtomic + 0.3)) * (1 - prog(t, tTrans - 0.1, tTrans + 0.1))}>
                  <line x1={aTag[0]} y1={aTag[1]} x2={770} y2={890} stroke="#fff" strokeWidth={4} />
                  <rect x={640} y={862} width={260} height={58} rx={16} fill="#5B6B8C" />
                  <text x={770} y={902} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={36} fill="#fff">IRON ATOM</text>
                </g>
              )}
            </svg>
            {inOn > 0.01 && (
              <svg viewBox="0 0 960 960" width={FR} height={FR} style={{ position: "absolute", left: 0, top: 0, opacity: inOn }}>
                <g transform="translate(790 180)">
                  <circle r={152} fill="#fff" opacity={0.95} stroke={INK} strokeWidth={6} />
                  {[48, 92, 132].map((r, qi) => (
                    <g key={r}>
                      <circle r={r} fill="none" stroke={ORANGE} strokeWidth={7} opacity={0.4} />
                      {Array.from({ length: 5 + qi * 2 }, (_, i) => {
                        const n = 5 + qi * 2, ang = (i / n) * Math.PI * 2 + rot * (1 + qi * 0.2);
                        return <circle key={i} cx={Math.cos(ang) * r} cy={Math.sin(ang) * r} r={9} fill={ORANGE} stroke="#fff" strokeWidth={2.5} />;
                      })}
                    </g>
                  ))}
                  <circle r={13} fill={BLUE} /><circle r={5} fill="#fff" />
                </g>
                <g transform="translate(790 372)" opacity={eo(prog(t, tEddy, tEddy + 0.3))}>
                  <rect x={-155} y={-26} width={310} height={52} rx={26} fill={ORANGE} />
                  <text x={0} y={11} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={31} fill="#fff">EDDY CURRENTS</text>
                </g>
                <g transform="translate(790 418)"><rect x={-150} y={-18} width={300} height={34} rx={17} fill="#0B1B3A" opacity={0.85} /><text x={0} y={7} textAnchor="middle" fontFamily={BODY} fontWeight={500} fontSize={22} fill="#fff">top view of the pan base</text></g>
              </svg>
            )}
          </div>
        )}
      </div>
      <HeadSeq t={t} items={[
        { text: "NOW, SOMETHING INTERESTING HAPPENS", from: a + 0.15, to: tThe - 0.1, top: 130, size: 60 },
        { text: "THE FIELD PUSHES ELECTRONS AROUND", from: tThe, to: tCreating - 0.1, top: 120, size: 58, color: BLUE },
        { text: "LOOPS OF CURRENT: EDDY CURRENTS", from: tCreating, to: L0("p04s00") - 0.1, top: 120, size: 58, color: ORANGE },
        { text: "ELECTRONS KEEP HITTING ATOMS", from: L0("p04s00"), to: tTheir - 0.1, top: 120, size: 58 },
        { text: "THEIR ENERGY GOES TO THE ATOMS", from: tTheir, to: tMaking - 0.1, top: 120, size: 56, color: ORANGE },
        { text: "THE ATOMS VIBRATE MORE", from: tMaking, to: tThat - 0.1, top: 120, size: 62, color: RED },
        { text: "VIBRATION = HEAT", from: tThat, top: 140, size: 88, color: RED },
      ]} />
      <Page>
        <g opacity={hudOn}>
          <text x={540} y={1548} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={28} fill="#5B6B8C" letterSpacing={4}>FIELD OF VIEW</text>
          <text x={540} y={1626} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={74} fill={INK}>{fmt(lg)}</text>
          <line x1={140} y1={1690} x2={940} y2={1690} stroke="#5B6B8C" strokeWidth={5} strokeLinecap="round" opacity={0.5} />
          {["HOB", "PAN", "STEEL", "ATOMS"].map((s, i) => (
            <g key={s}>
              <circle cx={140 + (800 * i) / 3} cy={1690} r={9} fill="#5B6B8C" />
              <text x={140 + (800 * i) / 3} y={1730} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={26} fill="#5B6B8C">{s}</text>
            </g>
          ))}
          <circle cx={140 + (800 * Z) / 3} cy={1690} r={19} fill={ORANGE} stroke="#fff" strokeWidth={6} />
        </g>
        {t > tTrans - 0.3 && (
          <g opacity={eo(prog(t, tTrans - 0.3, tTrans + 0.2)) * (1 - prog(t, ZR1 - 0.3, ZR1 + 0.2))}>
            <defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stopColor="#96A8C8" /><stop offset="0.5" stopColor="#FFA028" /><stop offset="1" stopColor="#FF321E" /></linearGradient></defs>
            <rect x={140} y={1792} width={800} height={34} rx={17} fill="url(#tg)" stroke="#fff" strokeWidth={4} />
            <circle cx={140 + 800 * h} cy={1809} r={24} fill="#fff" stroke={INK} strokeWidth={6} />
            <text x={140} y={1775} fontFamily={BODY} fontWeight={700} fontSize={28} fill={INK}>ATOM VIBRATION</text>
            <text x={940} y={1775} textAnchor="end" fontFamily={BODY} fontWeight={700} fontSize={28} fill={RED}>= HEAT</text>
          </g>
        )}
      </Page>
      <Chip t={t} at={tHeatW} x={540} y={1470} text="HEAT" color={RED} fill size={54} />
      {void GREEN}{void ZT1}
    </Scene>
  );
};

const staticFileInd = (n: string) => staticFile(`ind/img/${n}.jpg`);
