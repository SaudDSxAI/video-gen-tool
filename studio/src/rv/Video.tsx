import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { PALS } from "./palettes";
import { Stage, SceneState, Cam, V3 } from "./Stage";
import { Battery, Chip, MiniMap, WheelCounter } from "./Overlay";
import { B, END, FPS, TOTAL, clamp, eb, eio, eo, kf, lerp, prog, sceneAt, w, ws, type SceneKey } from "./common";
import { FONT, loadRvFonts } from "./fonts";
import { PATH_LEN, pathAt } from "./Room";
import { RvSound } from "./Sound";

export const RV_TOTAL = TOTAL;
const pal = PALS.B;
const PI = Math.PI;
const cam = (a: number[]): Cam => ({ pos: [a[0], a[1], a[2]] as V3, look: [a[3], a[4], a[5]] as V3, fov: a[6] });

/** room camera: one continuous set of keys; used only while a room scene is on screen */
const RC: [number, number[]][] = [
  [B.s2, [0, 23, 13, 0, 0, 0.5, 55]],
  [B.s3, [0, 19, 11, -1, 0, -1.5, 50]],
  [B.s4, [-2.6, 3.0, -1.0, -5, 0.4, -3.6, 45]],
  [B.s5 - 0.01, [-2.6, 3.0, -1.0, -5, 0.4, -3.6, 45]],
  [B.s6 - 0.01, [-0.5, 9, 3.5, -2.5, 0, -2.5, 50]],
  [B.s8, [-1.5, 13, 6.5, -3, 0, -2.5, 55]],
  [B.s9, [0, 17, 10, 0, 0, -0.5, 56]],
  [B.s11, [0, 19, 12, 0, 0, 0.5, 56]],
  [B.s14, [-1, 15, 10, -1, 0, -1, 52]],
  [B.s15, [0.5, 17, 11, 0.5, 0, 0, 54]],
  [B.s19, [0, 20, 12, 0, 0, 0.5, 56]],
  [B.s20, [2.5, 19, 12, 2.5, 0, 2.0, 56]],
  [B.s21, [-0.5, 14, 6.5, -1.5, 0, -1, 54]],
  [B.s22 - 0.8, [-2.4, 7.5, 0.3, -4.5, 0, -3.5, 48]],
  [B.s22 + 0.8, [-2.6, 3.2, -1.2, -5, 0.4, -3.6, 45]],
  [B.s23, [-1.5, 6.0, 0.5, -4, 0, -3.2, 48]],
];
const roomCam = (t: number) => cam(kf(t, RC));

const DOCK = { x: -4.47, z: -3.6, h: -PI / 2 };
const U14 = 0.35;
const endP = pathAt(1);
const hold = (t: number) => ({ ...DOCK, u: 0 });

function direct(t: number): SceneState {
  const k = sceneAt(t); const lt = t - B[k];
  const room = (over: Partial<Extract<SceneState, { kind: "room" }>> = {}): SceneState => ({ kind: "room", cam: roomCam(t), pos: DOCK, u: 0, rays: false, mapReveal: 0, clean: true, rings: 0, trail: false, ...over });
  switch (k) {
    case "s1": {
      const c = kf(t, [[0, [4.9, 3.8, 7.4, 0, 0.45, 0, 48]], [B.s2, [3.3, 2.8, 5.4, 0, 0.5, 0, 48]]]);
      return { kind: "hero", stage: "plain", cam: cam(c), pos: [0, 0, 0], rotY: -0.7 + t * 0.4, xray: 0, focus: null };
    }
    case "s2": case "s3": case "s4": case "s5": {
      let p: { x: number; z: number; h: number } = DOCK;
      return room({ pos: p, clean: false, rings: 0 });
    }
    case "s6": {
      const c = kf(t, [[B.s6, [2.6, 2.7, 3.2, 0, 0.95, -0.2, 40]], [B.s7, [3.2, 2.5, 2.4, 0, 1.0, -0.2, 40]]]);
      return { kind: "hero", stage: "plain", cam: cam(c), pos: [0, 0, 0], rotY: -0.4, xray: eio(prog(t, B.s6 + 0.15, B.s6 + 0.8)) * 0.5, focus: "lidar" };
    }
    case "s7": {
      const l = lt; let p = -1;
      if (l >= 0.3 && l < 1.5) p = (l - 0.3) / 1.2; else if (l >= 1.5 && l < 1.7) p = 1; else if (l >= 1.7 && l < 2.95) p = 1 + (l - 1.7) / 1.25;
      return { kind: "hero", stage: "lidar", cam: cam([3.6, 4.6, 13.8, 3.4, 0.9, 0, 58]), pos: [0, 0, 0], rotY: 0, xray: 0.3, focus: "lidar", pulse: p };
    }
    case "s8": return room({ pos: DOCK, rays: true, clean: false });
    case "s9": return room({ pos: DOCK, rays: true, mapReveal: eio(prog(t, B.s9 + 0.2, B.s10 - 0.2)), clean: false });
    case "s10": case "s12": return room({ pos: DOCK, rays: true, mapReveal: 1, clean: false });
    case "s13": return room({ pos: DOCK, rays: true, mapReveal: 1, clean: false });
    case "s11": {
      const c = kf(t, [[B.s11, [5.6, 2.4, 3.6, 1.0, 0.5, 0, 36]], [B.s12, [4.8, 1.9, 3.0, 1.0, 0.5, 0, 36]]]);
      const wr = 5 * lt + 1.1 * lt * lt;
      return { kind: "hero", stage: "plain", cam: cam(c), pos: [0, 0, 0], rotY: 0, xray: eio(prog(t, B.s11, B.s11 + 0.5)) * 0.9, focus: "encoder", wheelRot: wr };
    }
    case "s14": {
      const p = prog(t, B.s14, B.s15); const u = U14 * eio(p) * 0.9 + U14 * 0.1 * p;
      const q = pathAt(u); const hr = eio(prog(lt, 0, 0.8)); const h = lerp(-PI / 2, q.h, hr);
      return room({ pos: { x: q.x, z: q.z, h }, u, trail: true });
    }
    case "s15": {
      const a = 0.6 + lt * 0.5;
      return { kind: "hero", stage: "plain", cam: cam([Math.sin(a) * 7.2, 3.9, Math.cos(a) * 7.2, 0, 0.5, 0, 46]), pos: [0, 0, 0], rotY: 0, xray: 0.55, focus: null, cliffBeam: 0.9, wallBeam: 0.7 };
    }
    case "s16": {
      let z = -1.6, ry = 0, push = 0;
      if (lt < 1.3) z = lerp(-1.6, 1.77, eo(lt / 1.3) * 0.7 + (lt / 1.3) * 0.3);
      else { z = 1.77; }
      if (lt >= 1.3 && lt < 1.55) push = prog(lt, 1.3, 1.4); else if (lt >= 1.55 && lt < 1.9) push = 1 - prog(lt, 1.55, 1.9);
      let x = 0;
      if (lt >= 1.9) { const q = prog(lt, 1.9, 2.7); ry = 1.15 * eio(q); z = 1.77 - 0.6 * eio(prog(lt, 1.9, 2.4)); }
      if (lt >= 2.7) { const d = lt - 2.7; x = Math.sin(1.15) * d * 1.4; z = (1.77 - 0.6) + Math.cos(1.15) * d * 1.4; ry = 1.15; }
      return { kind: "hero", stage: "bump", cam: cam([11.0, 2.6, 2.0, 0.0, 0.7, 1.9, 46]), pos: [x, 0, z], rotY: ry, xray: 0, focus: "bumper", bumpPush: push };
    }
    case "s17": {
      let z = -1.2, ry = 0, alert = 0;
      if (lt < 1.5) z = lerp(-1.2, 1.1, eio(lt / 1.5)); else if (lt < 2.2) { z = 1.1; alert = 1; } else { const q = prog(lt, 2.2, 3.2); z = lerp(1.1, -0.5, eio(q)); ry = (PI / 2) * eio(prog(lt, 2.4, 3.4)); alert = q < 0.5 ? 1 : 0; }
      return { kind: "hero", stage: "cliff", cam: cam([3.4, 1.5, 6.4, 0.0, 0.25, 1.1, 50]), pos: [0, 0, z], rotY: ry, xray: 0.35, focus: "cliff", cliffBeam: 1, alert };
    }
    case "s18": {
      const z = lerp(-3.4, 3.4, lt / (B.s19 - B.s18)); const x = 0.75 + 0.05 * Math.sin(lt * 4);
      return { kind: "hero", stage: "wall", cam: cam([6.8, 6.2, 1.8, 1.2, 0.2, 0.2, 52]), pos: [x, 0, z], rotY: 0, xray: 0.35, focus: "wall", wallBeam: 0.65 };
    }
    case "s19": {
      const p = eio(prog(t, B.s19, ws("p05", "done") - 0.1)); const u = lerp(U14, 1, p);
      const q = pathAt(u);
      return room({ pos: { x: q.x, z: q.z, h: q.h }, u, trail: true });
    }
    case "s20": case "s21": case "s22": {
      // robot drives home from the end of its path, docks, charges, then goes on
      const t0 = B.s20 + 0.3, t1 = w("p05", "charger") + 0.3;
      const p = eio(prog(t, t0, t1));
      const sx = endP.x, sz = endP.z; const ax = -4.47 + 0.0, az = -3.6;
      let x = lerp(sx, ax, p), z = lerp(sz, az, p);
      let h = Math.atan2(ax - sx, az - sz); h = lerp(h, -PI / 2, eio(prog(p, 0.85, 1)));
      if (t < t0) { x = sx; z = sz; h = endP.h; }
      let rings = k === "s21" || (k === "s20" && lt > 1.5) ? 1 : 0;
      let u = 1;
      if (k === "s22") {
        const go = w("p05", "back") - 0.1; // robot leaves again
        if (t > go) { const q = eio(prog(t, go, B.s23)); x = lerp(-4.47, -3.4, q); z = -3.6; h = lerp(-PI / 2, PI / 2, eio(prog(t, go, go + 0.7))); }
        rings = 0;
      }
      return room({ pos: { x, z, h }, u, rings, trail: false });
    }
    case "s23": default: {
      const c = kf(t, [[B.s23, [4.6, 3.6, 7.0, 0, 0.5, 0, 48]], [END, [3.2, 2.9, 5.6, 0, 0.5, 0, 48]]]);
      return { kind: "hero", stage: "plain", cam: cam(c), pos: [0, 0, 0], rotY: -0.5 + (t - B.s23) * 0.45, xray: 0, focus: null };
    }
  }
}

/** wheel angle (rad) from the distance the robot really drives (signed: backing up turns the wheels backwards) */
const WR: number[] = (() => {
  const a = [0]; let prev = direct(0);
  for (let f = 1; f <= TOTAL; f++) {
    const t = f / FPS; const cur = direct(t); let d = 0;
    if (sceneAt(t) === sceneAt((f - 1) / FPS)) {
      const pp = prev.kind === "room" ? { x: prev.pos.x, z: prev.pos.z, h: prev.pos.h, r: 0.42 * 0.34 } : { x: prev.pos[0], z: prev.pos[2], h: prev.rotY, r: 0.42 };
      const cc = cur.kind === "room" ? { x: cur.pos.x, z: cur.pos.z } : { x: cur.pos[0], z: cur.pos[2] };
      d = ((cc.x - pp.x) * Math.sin(pp.h) + (cc.z - pp.z) * Math.cos(pp.h)) / pp.r;
    }
    a.push(a[f - 1] + d); prev = cur;
  }
  return a;
})();

/** cut boundaries get a quick dip to dark */
const CUTS = [B.s2, B.s6, B.s7, B.s8, B.s11, B.s13, B.s14, B.s15, B.s16, B.s17, B.s18, B.s19, B.s23];
const dip = (t: number) => CUTS.reduce((m, c) => Math.max(m, clamp(1 - Math.abs(t - c) / 0.11)), 0);

const CHIPS: { s: SceneKey; title: string; sub?: string; off?: number }[] = [
  { s: "s2", title: "How does it know?", sub: "where to go", off: 0.4 },
  { s: "s3", title: "One cleaning trip" },
  { s: "s4", title: "Charging dock", sub: "home base", off: 1.0 },
  { s: "s5", title: "See the room" },
  { s: "s6", title: "LiDAR", sub: "a spinning laser" },
  { s: "s7", title: "Light out, light back", sub: "the time = the distance" },
  { s: "s8", title: "Distance", sub: "walls and furniture" },
  { s: "s9", title: "Map", sub: "drawn slowly" },
  { s: "s11", title: "Wheel sensor", sub: "counts every turn" },
  { s: "s14", title: "Neat rows", sub: "not random paths", off: 1.0 },
  { s: "s15", title: "Sensors", sub: "bumper · cliff · wall" },
  { s: "s16", title: "Bumper", sub: "feels a touch" },
  { s: "s17", title: "Cliff sensor", sub: "watches the floor" },
  { s: "s18", title: "Wall sensor", sub: "follows walls" },
  { s: "s19", title: "Memory", sub: "which places are clean" },
  { s: "s20", title: "Low battery", sub: "heads home" },
  { s: "s21", title: "Invisible light signal", sub: "from the dock" },
  { s: "s22", title: "Charging", sub: "then back to work" },
];
const nextB = (s: SceneKey) => { const i = ["s1","s2","s3","s4","s5","s6","s7","s8","s9","s10","s11","s12","s13","s14","s15","s16","s17","s18","s19","s20","s21","s22","s23"].indexOf(s); const n = ["s1","s2","s3","s4","s5","s6","s7","s8","s9","s10","s11","s12","s13","s14","s15","s16","s17","s18","s19","s20","s21","s22","s23"][i + 1]; return n ? (B as any)[n] as number : END; };

const KEYWORDS = [{ w: "senses", t: "SENSES" }, { w: "map", t: "MAKES A MAP" }, { w: "remembers", t: "REMEMBERS WHERE IT IS" }, { w: "checking", t: "CHECKS ITSELF" }];

export const RvVideo: React.FC = () => {
  loadRvFonts();
  const f = useCurrentFrame(); const t = f / FPS;
  const S0 = direct(t); const k = sceneAt(t);
  const S = { ...S0, wheelRot: S0.wheelRot ?? WR[Math.min(f, WR.length - 1)] } as SceneState;
  const tl = t - B[k];
  // sensor counters
  const wr = k === "s11" ? 5 * tl + 1.1 * tl * tl : 0;
  const ticks = Math.floor((wr / (2 * PI)) * 14);
  const showCard = k === "s10" || k === "s12" || k === "s13";
  const cardMode = k === "s10" ? "map" : k === "s12" ? "drift" : "fix";
  const kk = k === "s12" ? prog(t, B.s12 + 0.1, B.s13 - 0.2) : k === "s13" ? prog(t, w("p03", "fixes") - 0.9, w("p03", "fixes") + 0.1) : 0;
  const cardIn = k === "s10" ? eb(prog(t, B.s10 + 0.1, B.s10 + 0.5)) : 1;
  const cleanPct = k === "s19" ? Math.round(clamp((S.kind === "room" ? S.u : 1)) * 100) : 100;
  const done = k === "s19" && t > w("p05", "done");
  return (
    <AbsoluteFill style={{ background: pal.bg }}>
      <Stage pal={pal} S={S} t={t} />
      {/* title */}
      {t < B.s2 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: FONT, opacity: eo(prog(t, 0.2, 0.7)) * (1 - prog(t, B.s2 - 0.4, B.s2)) }}>
          <div style={{ fontWeight: 800, fontSize: 112, color: "#F2F5F7", lineHeight: 1.0 }}>HOW A ROBOT</div>
          <div style={{ fontWeight: 800, fontSize: 112, color: pal.accent, lineHeight: 1.05 }}>VACUUM WORKS</div>
        </div>
      )}
      {CHIPS.map((c) => <Chip key={c.s} pal={pal} t={t} a={B[c.s] + (c.off ?? 0.15)} b={nextB(c.s)} title={c.title} sub={c.sub} />)}
      {showCard && (
        <>
          <div style={{ position: "absolute", inset: 0, background: "rgba(8,11,16,0.62)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 480, display: "flex", justifyContent: "center", opacity: cardIn, transform: `scale(${0.9 + 0.1 * cardIn})` }}>
            <MiniMap pal={pal} size={880} mode={cardMode as any} t={t} k={kk} />
          </div>
          {k === "s12" && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 1440, fontFamily: FONT, fontWeight: 800, fontSize: 52, display: "flex", justifyContent: "center", gap: 60 }}>
              <span style={{ color: pal.accent }}>● REAL PATH</span><span style={{ color: pal.hi }}>● WHAT IT THINKS</span>
            </div>
          )}
          {k === "s13" && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 1440, fontFamily: FONT, fontWeight: 800, fontSize: 52, display: "flex", justifyContent: "center", gap: 60 }}>
              <span style={{ color: pal.accent }}>● LASER SEES</span><span style={{ color: pal.hi }}>● STORED MAP</span>
            </div>
          )}
          {k === "s10" && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 1440, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 64, color: "#F2F5F7", opacity: eo(prog(t, w("p03", "know") - 0.1, w("p03", "know") + 0.3)) }}>WHERE AM I ON THE MAP?</div>
          )}
        </>
      )}
      {k === "s11" && <WheelCounter pal={pal} ticks={ticks} frac={clamp(wr / 40)} />}
      {k === "s19" && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, display: "flex", justifyContent: "center", gap: 40, alignItems: "center" }}>
          <MiniMap pal={pal} size={520} mode="clean" t={t} k={0} u={S.kind === "room" ? S.u : 1} />
          <div style={{ fontFamily: FONT, fontWeight: 800, color: done ? pal.accent : "#F2F5F7" }}>
            <div style={{ fontSize: 150 }}>{cleanPct}%</div>
            <div style={{ fontSize: 48, color: done ? pal.accent : "#9AA6B2" }}>{done ? "DONE ✓" : "CLEANED"}</div>
          </div>
        </div>
      )}
      {(k === "s14" || k === "s19") && <div style={{ position: "absolute", left: 50, top: 1560, fontFamily: FONT, fontWeight: 600, fontSize: 34, color: "#9AA6B2", opacity: k === "s19" ? 0 : 1 }}>TIME-LAPSE</div>}
      {k === "s20" && <Battery pal={pal} t={t} level={0.14} low y={1480} />}
      {k === "s21" && <Battery pal={pal} t={t} level={0.12} low y={1480} />}
      {k === "s22" && <Battery pal={pal} t={t} level={lerp(0.12, 1, eio(prog(t, B.s22 + 0.5, w("p05", "back") - 0.1)))} charging={t < w("p05", "back")} y={1480} />}
      {k === "s23" && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1380, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          {KEYWORDS.map((kw, i) => {
            const a = ws("p06", kw.w) - 0.2; const p = eb(prog(t, a, a + 0.35));
            return <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, fontFamily: FONT, fontWeight: 800, fontSize: 64, color: "#F2F5F7", background: "rgba(11,15,21,0.85)", borderLeft: `10px solid ${i % 2 ? pal.hi : pal.accent}`, padding: "10px 36px", borderRadius: 12 }}>{kw.t}</div>;
          })}
        </div>
      )}
      {t > END - 1.5 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 110, color: "#F2F5F7", opacity: eo(prog(t, END - 1.5, END - 1.0)) }}>EASY <span style={{ color: pal.accent }}>GO</span></div>
      )}
      <div style={{ position: "absolute", inset: 0, background: "#05070a", opacity: dip(t), pointerEvents: "none" }} />
      <Audio src={staticFile("rv/voice.wav")} />
      <RvSound />
    </AbsoluteFill>
  );
};
