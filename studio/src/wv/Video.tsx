import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { WPALS } from "../wr/palettes";
import { ANCHORS, NOZ_X } from "../wr/WeedRobot";
import { WStage, SceneState, Cam, Pose } from "./Stage";
import { makeWeeds, pathAt, PATH_LEN, weedState } from "./Field";
import { W, H, FPS, TOTAL, END, clamp, eb, eio, eo, lerp, prog } from "./common";
import { FONT, loadWvFonts } from "./fonts";
import { WvSound } from "./Sound";
import { T, K, ORDER, sceneAt, nextT } from "./times";

export const WV_TOTAL = TOTAL;
const pal = WPALS.B;
export const MAIN = makeWeeds(1, 260, 8);
const DEMO = makeWeeds(2, 220, 0);
type V3 = [number, number, number];
const MC = ["#79FF4D", "#FFB020", "#00E5FF", "#FF6B8A", "#B388FF", "#FFE14D", "#4DA3FF", "#FF8A3D"];

/* ---------- robot position over time ---------- */
const SEG: [number, number, number][] = [[T.robo + 0.6, T.body, 2.4], [T.rows, T.gps, 2.4], [T.tool, T.say, 1.4], [T.gets, T.lands, 2.2], [T.only, T.speed, 2.2]];
export const M = (t: number) => {
  let d = 0; for (const [a, b, v] of SEG) d += v * clamp(t - a, 0, b - a);
  if (t <= T.ff) return d; return lerp(d, PATH_LEN, eio(prog(t, T.ff, T.clean)));
};
const DEMO_D = (t: number, v = 0.35) => 40 + v * t;     // hero/part shots: robot creeps along row 1 of the demo field

/** world camera from robot-local [px,py,pz, lx,ly,lz, fov] */
const fol = (P: Pose, a: number[]): Cam => {
  const c = Math.cos(P.h), s = Math.sin(P.h); const tw = (x: number, y: number, z: number): V3 => [P.x + x * c + z * s, y, P.z - x * s + z * c];
  return { pos: tw(a[0], a[1], a[2]), look: tw(a[3], a[4], a[5]), fov: a[6] };
};
/** a steady shot: tiny drift from A to B over the shot, eased */
const drift = (t: number, a: number, b: number, A: number[], B: number[]) => { const p = eio(prog(t, a, b)); return A.map((x, i) => x + (B[i] - x) * p); };
const D2R = Math.PI / 180;
/** robot-local camera that keeps the whole robot in the portrait frame: azimuth 0 = from the front, 180 = from behind */
const FULL = (az: number, el: number, d: number, fov = 40, ly = 1.4, lx = 0, lz = 0): number[] => [lx + d * Math.cos(el * D2R) * Math.sin(az * D2R), ly + d * Math.sin(el * D2R), lz + d * Math.cos(el * D2R) * Math.cos(az * D2R), lx, ly, lz, fov];
const TOP = (x: number, z: number, h: number, fov = 50): Cam => ({ pos: [x, h, z + 0.02], look: [x, 0, z], fov });

type Call = { k: string; title: string; sub?: string; side: "l" | "r"; y: number; a?: number };
type Shot = { S: SceneState; calls?: Call[]; chip?: { title: string; sub?: string; col?: string } };

/** weeds the camera sees ahead of the robot (for the "20 weeds" shot) */
function aheadWeeds(dist: number, n: number) {
  const P = pathAt(dist); const out: number[] = [];
  MAIN.forEach((w, i) => { if (w.row === P.row && w.s > dist + 0.6 && out.length < n) out.push(i); });
  return out;
}
/** main-field weeds inside the camera's footprint (wide patch in front of the robot) */
function footprintWeeds(dist: number) {
  const P = pathAt(dist); const c = Math.cos(P.h), s = Math.sin(P.h); const out: number[] = [];
  MAIN.forEach((w, i) => { const dx = w.x - P.x, dz = w.z - P.z; const lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < 1.25 && lz > 1.1 && lz < 3.0) out.push(i); });
  return out;
}
const nozzleOf = (i: number, dist: number) => { const P = pathAt(dist); const w = MAIN[i]; const c = Math.cos(P.h), s = Math.sin(P.h); const lx = (w.x - P.x) * c - (w.z - P.z) * s; let b = 0, bd = 9; NOZ_X.forEach((x, k) => { if (Math.abs(x - lx) < bd) { bd = Math.abs(x - lx); b = k; } }); return b; };

function direct(t: number): Shot {
  const k = sceneAt(t); const a = T[k], b = nextT(k); const md = M(t);
  const main = (o: Partial<SceneState>): SceneState => ({ field: "main", dist: md, cam: TOP(0, 0, 38), ...o });
  const demo = (A: number[], B: number[], o: Partial<SceneState> = {}, v = 0): SceneState => { const d = DEMO_D(t, v); const P = pathAt(d); return { field: "demo", dist: d, cam: fol(P, drift(t, a, b, A, B)), ...o }; };
  const flash = ((t * 3) % 1) < 0.12 ? 1 : 0;
  const mainF = (A: number[], B: number[], o: Partial<SceneState> = {}): SceneState => { const P = pathAt(md); return { field: "main", dist: md, cam: fol(P, drift(t, a, b, A, B)), work: true, ledFlash: flash, ...o }; };
  const gh = eio(prog(t, a + 0.1, a + 0.7));
  const demoSpan = (t0: number, t1: number, A: number[], B: number[], o: Partial<SceneState> = {}, v = 0): SceneState => { const d = DEMO_D(t, v); const P = pathAt(d); return { field: "demo", dist: d, cam: fol(P, drift(t, t0, t1, A, B)), ...o }; };
  const FWD = (dist: number) => footprintWeeds(dist);
  switch (k) {
    /* p01: hook */
    case "hook": { const d = 18 + 2.2 * t; const P = pathAt(d); return { S: { field: "demo", dist: d, work: true, ledFlash: ((t * 3) % 1) < 0.12 ? 1 : 0, cam: fol(P, drift(t, 0, T.sun, FULL(40, 12, 12.5, 44, 1.0, 0, 0.4), FULL(32, 14, 12, 44, 1.0, 0, 0.4))) } }; }
    case "sun": return { S: demo(FULL(35, 30, 15, 40, 2.0), FULL(28, 30, 14.5, 40, 2.0), { fx: { sun: 1 } }, 0.8), calls: [{ k: "solar", title: "Solar roof", side: "l", y: 1350 }] };
    /* p02: the field */
    case "field": return { S: main({ cam: TOP(0, 0, lerp(44, 38, eio(prog(t, a, b)))), hide: true }) };
    case "hand": return { S: main({ cam: TOP(0, 0, 38), hide: true }), chip: { title: "By hand", sub: "Slow, hard work" } };
    case "wash": return { S: main({ cam: TOP(0, 0, 38), hide: true, wash: eio(prog(t, a + 0.3, a + 1.6)) * (1 - prog(t, b - 0.6, b)) }), chip: { title: "Spray everything", sub: "Weedkiller wasted", col: "#FF8A3D" } };
    case "robo": case "find1": { const P = pathAt(md); return { S: main({ cam: TOP(P.x + 1.2, P.z + 3.5, lerp(38, 15, eio(prog(t, T.robo, T.robo + 2.2))), 50), marks: 8 * eio(prog(t, T.find1, T.treat - 0.2)) }), chip: k === "find1" ? { title: "Finds each weed" } : undefined }; }
    case "treat": return { S: mainF([1.0, 0.85, 2.4, 0, 0.3, 0.3, 32], [0.8, 0.8, 2.2, 0, 0.3, 0.3, 30], { marks: 8 }), chip: { title: "Only that weed" } };
    /* p03: the body. Whole robot always in frame; robot creeps, camera is locked to it so each part stays still on screen */
    case "body": return { S: demo(FULL(30, 35, 15, 40, 1.5), FULL(20, 38, 14.4, 40, 1.5)) };
    case "wheels": return { S: demo(FULL(180, 78, 15.5, 42, 0.6, 0, 0.2), FULL(180, 76, 15.2, 42, 0.6, 0, 0.2), { focus: "wheels", ghost: 0 }, 0.5), calls: [{ k: "wheels", title: "4 wheels", sub: "same on both sides", side: "l", y: 520 }] };
    case "motors": case "enc": {
      const A = [-0.9, 2.3, 5.3, 1.15, 0.8, 1.55, 36], B = [-0.7, 2.1, 4.8, 1.15, 0.8, 1.55, 35];
      return { S: demoSpan(T.motors, T.solar, A, B, { focus: k === "motors" ? "motors" : "encoders", ghost: eio(prog(t, T.motors + 0.1, T.motors + 0.7)) }, 0.35),
        calls: k === "motors" ? [{ k: "motors", title: "Electric motor", sub: "gearbox in front", side: "l", y: 420 }] : [{ k: "encoders", title: "Encoder", sub: "counts every turn", side: "l", y: 420 }] };
    }
    case "solar": return { S: demo(FULL(30, 50, 15.5, 40, 2.4), FULL(22, 52, 15, 40, 2.4), { focus: "solar", ghost: 0, fx: { sun: 1 } }), calls: [{ k: "solar", title: "Solar panels", side: "l", y: 1380 }] };
    case "batt": case "tank": case "pump": {
      const f = k === "batt" ? "battery" : k === "tank" ? "tank" : "pump";
      return { S: demoSpan(T.batt, T.drive, FULL(25, 50, 13, 32, 1.5), FULL(-40, 52, 12.5, 32, 1.5), { focus: f, ghost: eio(prog(t, T.batt + 0.02, T.batt + 0.35)) }, 0),
        calls: k === "batt" ? [{ k: "battery", title: "Backup battery", sub: "for cloudy hours", side: "l", y: 1400 }] : k === "tank" ? [{ k: "tank", title: "Weedkiller tank", side: "r", y: 360 }] : [{ k: "pump", title: "Pump", side: "l", y: 1400 }] };
    }
    /* p04: driving + senses */
    case "drive": return { S: main({ cam: TOP(0, 0, 38), work: true }) };
    case "maps": return { S: main({ cam: TOP(0, 0, 46), hide: true, boundary: eio(prog(t, a + 0.5, a + 3.6)) }), chip: { title: "Farmer marks the boundary", sub: "Once, on a tablet" } };
    case "rows": return { S: main({ cam: TOP(0, 0, 46), boundary: 1, showPath: eio(prog(t, a + 0.2, b - 0.2)) * PATH_LEN, work: true }), chip: { title: "Robot plans its own rows", sub: "Zig-zag inside the boundary" } };
    case "gps": return { S: demo([6.5, 4.0, -11, 0, 5.0, -1, 54], [6.0, 4.2, -10.5, 0, 5.0, -1, 54], { focus: "gps", ghost: 0, fx: { gps: eio(prog(t, a + 0.4, a + 1.2)) } }), calls: [{ k: "gps", title: "GPS", sub: "about 1 cm accurate", side: "r", y: 1400 }] };
    case "imu": { const d = DEMO_D(t); const P = pathAt(d); const lt = t - a; return { S: { field: "demo", dist: d, pose: { ...P, pitch: 0.09 * Math.sin(lt * 2.4), roll: 0.08 * Math.sin(lt * 1.7 + 1) }, cam: fol(P, drift(t, a, b, FULL(35, 40, 12.8, 40, 1.4), FULL(28, 40, 12.4, 40, 1.4))), focus: "imu", ghost: gh }, calls: [{ k: "imu", title: "Motion sensor", sub: "turn and tilt", side: "l", y: 420 }] }; }
    case "ahead": return { S: demo([3.4, 2.7, 7.4, 0, 2.2, 1.9, 32], [3.0, 2.6, 6.8, 0, 2.2, 1.9, 31]), calls: [{ k: "radar", title: "Radar", side: "l", y: 1450, a: a + 0.6 }, { k: "thermal", title: "Thermal camera", side: "r", y: 1250, a: a + 1.2 }] };
    case "radar": { const d = DEMO_D(t); const P = pathAt(d); const ah = (z: number, x: number): V3 => [P.x + x * Math.cos(P.h) + z * Math.sin(P.h), 0, P.z - x * Math.sin(P.h) + z * Math.cos(P.h)]; return { S: { field: "demo", dist: d, cam: fol(P, drift(t, a, b, [3.6, 2.1, 7.8, 0, 1.5, 2.6, 40], [3.3, 2.0, 7.3, 0, 1.5, 2.6, 39])), fx: { radar: 1, rock: ah(6, 1.4) } }, calls: [{ k: "radar", title: "Radar", sub: "works in dust and bad weather", side: "l", y: 420 }] }; }
    case "thermal": { const d = DEMO_D(t); const P = pathAt(d); const ah = (z: number, x: number): V3 => [P.x + x * Math.cos(P.h) + z * Math.sin(P.h), 0, P.z - x * Math.sin(P.h) + z * Math.cos(P.h)]; return { S: { field: "demo", dist: d, cam: fol(P, drift(t, a, b, [4.4, 3.6, 15.0, 0.1, 2.0, 1.5, 54], [4.0, 3.5, 14.4, 0.1, 2.0, 1.5, 54])), fx: { person: ah(7.0, 1.0), personRy: P.h + Math.PI - 0.3, heat: 1, walk: 0 } }, calls: [{ k: "thermal", title: "Thermal camera", sub: "sees heat", side: "r", y: 330 }] }; }
    case "obst": {
      /* rock in the way: stop, turn on the spot, drive a bit, turn back, drive past, turn, drive back to the row */
      const u = prog(t, a, b); const K: [number, number, number, number][] = [[0, -4.5, -6.6, 0], [0.17, -4.5, -4.8, 0], [0.27, -4.5, -4.8, 0], [0.36, -4.5, -4.8, Math.PI / 2], [0.54, -1.5, -4.8, Math.PI / 2], [0.63, -1.5, -4.8, 0], [0.86, -1.5, 2.4, 0], [0.93, -1.5, 2.4, -Math.PI / 2], [1, -2.6, 2.4, -Math.PI / 2]];
      let x = K[0][1], z = K[0][2], h = K[0][3], trav = 0;
      for (let i = 0; i < K.length - 1; i++) { const [u0, x0, z0, h0] = K[i], [u1, x1, z1, h1] = K[i + 1]; const full = Math.hypot(x1 - x0, z1 - z0) + Math.abs(h1 - h0) * 1.5; if (u >= u1) { trav += full; continue; } if (u > u0) { const e = eio((u - u0) / (u1 - u0)); x = x0 + (x1 - x0) * e; z = z0 + (z1 - z0) * e; h = h0 + (h1 - h0) * e; trav += full * e; } else if (u <= u0) { /* before this segment */ } break; }
      if (u >= 1) { const L = K[K.length - 1]; x = L[1]; z = L[2]; h = L[3]; }
      const P: Pose = { x, z, h };
      return { S: { field: "demo", dist: 30 + trav, pose: P, cam: { pos: [-3.2, 16.5, -6.2], look: [-3.2, 0, -1.4], fov: 50 }, fx: { radar: u > 0.05 && u < 0.3 ? 0.9 : 0, rock: [-4.5, 0, -0.8] } }, chip: { title: "Slows and steers around it" } };
    }
    case "person": {
      const lt = t - a; const stopped = t >= T.off; const tw = Math.min(lt, T.off - a); const P: Pose = { x: -4.5, z: -6.8 + 2.3 * tw, h: 0 };
      const pz = 7.0 - 1.4 * eio(prog(lt, 0, 3.2)), px = 0.6 - 3.6 * eio(prog(lt, 0, 3.2));
      return { S: { field: "demo", dist: 30 + P.z + 6, pose: P, cam: { pos: [-2.2, 8.6, -22.0], look: [-3.4, 2.2, 3.0], fov: 46 }, fx: { person: [px, 0, pz], personRy: Math.PI + 0.25, heat: 1, walk: lt < 3.2 ? 1 : 0 } }, chip: { title: stopped ? "Robot stops" : "Person detected", col: stopped ? "#FF5A4D" : undefined } };
    }
    /* p05: finding weeds */
    case "hard": { const P = pathAt(md); return { S: main({ cam: TOP(P.x, P.z + 5, 16, 46) }) }; }
    case "cam": case "led": { const lt = t - T.led; const fl = k === "led" ? ((Math.floor(lt * 2.75) % 2) === 0 && ((lt * 2.75) % 1) < 0.35 ? 1 : 0) : 0; const ids = FWD(md);
      return { S: mainF([1.9, 2.0, 7.0, 0, 0.3, 2.3, 36], [1.6, 1.9, 6.6, 0, 0.3, 2.3, 35], { focus: k === "cam" ? "camera" : "leds", ghost: eio(prog(t, T.cam + 0.1, T.cam + 0.7)), camBeam: 1, ledFlash: fl, work: false, markFn: k === "led" ? (i) => { const j = ids.indexOf(i); return j < 0 ? 0 : eb(prog(lt, 0.4 + j * 0.25, 0.7 + j * 0.25)); } : undefined }), calls: [k === "cam" ? { k: "camera", title: "Wide-angle camera", sub: "sees a big patch", side: "l", y: 420 } : { k: "leds", title: "LED lights", sub: "flash with the camera", side: "l", y: 420 }] }; }
    case "comp": case "ai": return { S: mainF([3.6, 3.4, 2.6, 0.65, 1.7, 0.1, 40], [3.4, 3.3, 2.4, 0.65, 1.7, 0.1, 40], { focus: "computer", ghost: eio(prog(t, T.comp + 0.1, T.comp + 0.7)), dataPulse: 1, work: false }), calls: k === "comp" ? [{ k: "computer", title: "AI computer", side: "r", y: 360 }] : [] };
    case "tells": { const P = pathAt(md); const ids = aheadWeeds(md, 12); const lt = t - a; return { S: main({ cam: fol(P, [0, 6.5, 4.8, 0, 0, 5.0, 40]), markFn: (i) => { const j = ids.indexOf(i); return j < 0 ? 0 : eb(prog(lt, 0.3 + j * 0.18, 0.6 + j * 0.18)); } }), chip: { title: "Weed or crop?", sub: "AI finds every weed" } }; }
    /* p06: the nozzles */
    case "tool": case "row": return { S: mainF([-0.45, 0.62, 2.9, -0.2, 0.42, -0.1, 34], [-0.42, 0.6, 2.7, -0.2, 0.42, -0.1, 33], { boomY: 0.95 }), calls: k === "row" ? [{ k: "nozzles", title: "Row of small nozzles", side: "r", y: 330 }] : [] };
    case "servo": return { S: mainF([0.7, 1.0, 3.4, 0.3, 0.7, -0.1, 24], [0.65, 0.98, 3.2, 0.3, 0.7, -0.1, 23], { focus: "nozzleMotors", ghost: gh, aimDemo: 1, work: false }), calls: [{ k: "nozzleMotors", title: "Tiny motor", sub: "on every nozzle", side: "r", y: 330 }] };
    case "lift": { const lt = t - a; return { S: mainF([4.6, 1.8, 6.8, 0, 0.9, 1.0, 44], [4.3, 1.8, 6.4, 0, 0.9, 1.0, 44], { focus: "boom", ghost: gh, boomY: 0.95 + 0.2 * Math.sin(lt * 2.0), work: false }), calls: [{ k: "boom", title: "Nozzle row", sub: "moves up and down", side: "r", y: 330 }, { k: "camera", title: "Camera", sub: "moves with it", side: "l", y: 1400, a: a + 0.7 }] }; }
    case "say": case "share": { const P = pathAt(md); const ids = aheadWeeds(md, 20); const lt = t - T.say;
      return { S: main({ cam: fol(P, [0, 9.5, 5.5, 0, 0, 6.0, 42]), markFn: (i) => { const j = ids.indexOf(i); return j < 0 ? 0 : eb(prog(lt, 0.2 + j * 0.07, 0.5 + j * 0.07)); }, markCol: k === "share" ? (i) => MC[nozzleOf(i, md)] : undefined }), chip: k === "say" ? { title: "20 weeds found" } : { title: "Shared between nozzles" } }; }
    case "gets": { const ids = aheadWeeds(M(T.gets), 20); return { S: mainF([2.2, 2.3, 6.2, 0, 0.45, 0.1, 42], [1.8, 2.2, 5.8, 0, 0.45, 0.1, 42], { focus: "boom", ghost: 0.92, markFn: (i) => (ids.includes(i) ? 1 : 0), markCol: (i) => MC[nozzleOf(i, M(T.gets))] }), chip: { title: "Each nozzle aims and fires" } }; }
    case "roll": return { S: mainF(FULL(200, 22, 15, 40, 1.0, 0, 0.5), FULL(190, 24, 14.5, 40, 1.0, 0, 0.5)) };
    /* p07: the weed wilts */
    case "lands": return { S: { field: "macro", dist: 0, cam: { pos: [5.2, 2.8, 9.5], look: [0.3, 2.2, 0.6], fov: 44 }, macro: { wilt: 0, spray: eio(prog(t, a + 0.7, a + 0.9)) * (1 - prog(t, a + 1.6, a + 1.8)) } } };
    case "curl": return { S: { field: "macro", dist: 0, cam: { pos: lerp(3.0, 2.4, eio(prog(t, a, b))) > 0 ? [lerp(3.0, 2.4, eio(prog(t, a, b))), lerp(3.2, 2.6, eio(prog(t, a, b))), lerp(9.0, 7.8, eio(prog(t, a, b)))] : [3, 3, 9], look: [0, 0.8, 0], fov: 32 }, macro: { wilt: eio(prog(t, a, a + 3.2)), spray: 0 } }, chip: { title: "Curls, browns, wilts" } };
    case "only": { const P = pathAt(md); return { S: main({ cam: TOP(P.x, P.z - 2, 14, 46), work: true }), chip: { title: "Only weeds treated", sub: "much less weedkiller" } }; }
    /* p08: fast forward */
    case "speed": return { S: mainF(FULL(215, 20, 15, 42, 1.0, 0, 0.5), FULL(225, 34, 16, 44, 1.0, 0, 0.5)) };
    case "ff": return { S: main({ cam: TOP(0, 0, 38), work: true, showPath: 0 }), chip: { title: "Fast forward" } };
    case "clean": return { S: main({ cam: TOP(0, 0, lerp(38, 32, eio(prog(t, a, b)))) }), chip: { title: "Field clean" } };
    case "done": case "would": {
      /* the robot drives off into the screen and leaves a "field finished" sign behind */
      const lt = t - T.done; const tau = Math.max(0, lt - 0.5); const trav = 1.4 * tau * tau + 0.15 * tau * tau * tau; const z0 = -15;
      const P: Pose = { x: 7.5, z: z0 - trav, h: Math.PI };
      return { S: { field: "main", dist: PATH_LEN + trav, pose: P, cam: { pos: [5.0, 4.2, 8.0], look: [5.0, 2.0, -14], fov: 42 }, sign: eb(prog(t, T.done + 2.4, T.done + 3.2)) } };
    }
    default: { const P = pathAt(PATH_LEN - 0.01); return { S: { field: "main", dist: PATH_LEN, cam: fol({ ...P, h: Math.PI }, drift(t, a, END, [8, 4.2, 9, 0, 1.6, 0.2, 38], [7.2, 4.0, 8.2, 0, 1.6, 0.2, 38])) } }; }
  }
}

/* ---------- 2D overlays ---------- */
const project = (cam: Cam, p: V3) => {
  const c = new THREE.PerspectiveCamera(cam.fov, W / H, 0.03, 400); c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, ok: v.z < 1 };
};
const anchorWorld = (S: SceneState, key: string): V3 => {
  const P: Pose = S.pose ?? pathAt(S.dist); const a = ANCHORS[key] ?? [0, 1, 0]; const c = Math.cos(P.h), s = Math.sin(P.h);
  const y = key === "boom" ? (S.boomY ?? 0.95) + 0.03 : key === "nozzles" || key === "nozzleMotors" ? a[1] + ((S.boomY ?? 0.95) - 0.95) : a[1];
  return [P.x + a[0] * c + a[2] * s, y, P.z - a[0] * s + a[2] * c];
};

const Callout: React.FC<{ S: SceneState; c: Call; t: number; a: number; b: number }> = ({ S, c, t, a, b }) => {
  const p = project(S.cam, anchorWorld(S, c.k)); if (!p.ok) return null;
  const pin = eo(prog(t, a, a + 0.45)), pout = prog(t, b - 0.25, b); const o = pin * (1 - pout); if (o < 0.01) return null;
  const bw = 470; const bx = c.side === "l" ? 50 : W - 50 - bw; const ex = c.side === "l" ? bx + bw : bx; const ey = c.y + 46;
  const lx = lerp(ex, p.x, eo(prog(t, a + 0.15, a + 0.55))), ly = lerp(ey, p.y, eo(prog(t, a + 0.15, a + 0.55)));
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <line x1={ex} y1={ey} x2={lx} y2={ly} stroke={pal.accent} strokeWidth={5} strokeLinecap="round" />
        <circle cx={p.x} cy={p.y} r={14 + 4 * Math.sin(t * 6)} fill="none" stroke={pal.accent} strokeWidth={5} opacity={prog(t, a + 0.45, a + 0.6)} />
        <circle cx={p.x} cy={p.y} r={6} fill={pal.accent} opacity={prog(t, a + 0.45, a + 0.6)} />
      </svg>
      <div style={{ position: "absolute", left: bx, top: c.y, width: bw, opacity: o, transform: `translateX(${(1 - pin) * (c.side === "l" ? -40 : 40)}px)` }}>
        <div style={{ background: "rgba(8,14,10,0.86)", border: `4px solid ${pal.accent}`, borderRadius: 16, padding: "16px 26px" }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 54, color: "#fff", lineHeight: 1.05 }}>{c.title}</div>
          {c.sub && <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 34, color: pal.accent, marginTop: 6 }}>{c.sub}</div>}
        </div>
      </div>
    </>
  );
};
const Chip: React.FC<{ t: number; a: number; b: number; title: string; sub?: string; col?: string }> = ({ t, a, b, title, sub, col = pal.accent }) => {
  const pin = eb(prog(t, a + 0.1, a + 0.4)), pout = prog(t, b - 0.25, b); const o = pin * (1 - pout); if (o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", opacity: o, transform: `scale(${0.94 + 0.06 * pin})` }}>
      <div style={{ background: "rgba(8,14,10,0.84)", borderLeft: `10px solid ${col}`, borderRadius: 14, padding: "16px 34px" }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 58, color: "#fff", textTransform: "uppercase", letterSpacing: 1.5 }}>{title}</div>
        {sub && <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 34, color: col, marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
};
const Tablet: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const o = eo(prog(t, a + 0.1, a + 0.5)) * (1 - prog(t, b - 0.3, b)); if (o < 0.01) return null;
  const p = eio(prog(t, a + 0.5, a + 3.6)); const X0 = 100, X1 = 680, Y0 = 130, Y1 = 470; const per = 2 * (X1 - X0) + 2 * (Y1 - Y0); const d = p * per;
  const pts: [number, number][] = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0]]; let rem = d, fx = X0, fy = Y0;
  for (let i = 0; i < 4; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const L = Math.hypot(bx - ax, by - ay); const f = Math.min(1, rem / L); fx = ax + (bx - ax) * f; fy = ay + (by - ay) * f; rem -= L; if (rem <= 0) break; }
  const done = prog(t, a + 3.6, a + 4.0);
  return (
    <div style={{ position: "absolute", left: 150, bottom: 150, width: 780, height: 560, opacity: o, transform: `translateY(${(1 - o) * 60}px)` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 40, background: "#12161b", border: "8px solid #3a4250", boxShadow: "0 20px 60px rgba(0,0,0,.5)" }} />
      <svg width={780} height={560} style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x={30} y={30} width={720} height={500} rx={18} fill="#1d2a1f" />
        <text x={60} y={90} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#fff">FIELD MAP</text>
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill="#4c7a38" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={X0 + 14 + i * 47} y={Y0} width={14} height={Y1 - Y0} fill="#5a8d44" />)}
        <polyline points={`${X0},${Y0} ${X1},${Y0} ${X1},${Y1} ${X0},${Y1} ${X0},${Y0}`} fill="none" stroke={pal.accent} strokeWidth={9} pathLength={1} strokeDasharray={`${p} 2`} strokeLinecap="round" />
        {[[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={p * 4 > i ? 15 : 0} fill="#fff" stroke={pal.accent} strokeWidth={6} />)}
        {p > 0 && p < 1 && <circle cx={fx} cy={fy} r={26} fill="rgba(255,255,255,0.45)" stroke="#fff" strokeWidth={4} />}
        <text x={390} y={515} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill={pal.accent} opacity={done}>Boundary saved</text>
      </svg>
    </div>
  );
};
const ThermalInset: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const o = prog(t, a + 0.6, a + 1.0) * (1 - prog(t, b - 0.3, b)); if (o < 0.01) return null; const heat = prog(t, a + 0.9, a + 1.5);
  return (
    <div style={{ position: "absolute", left: 60, bottom: 170, width: 380, height: 470, opacity: o, borderRadius: 18, overflow: "hidden", border: "4px solid #FFB020", background: "linear-gradient(#120826,#2a0f45)" }}>
      <div style={{ position: "absolute", left: 125, top: 80, width: 130, height: 130, borderRadius: "50%", background: `radial-gradient(circle,rgba(255,240,140,${heat}) 0%,rgba(255,120,20,${heat * 0.9}) 45%,rgba(120,20,120,0) 75%)` }} />
      <div style={{ position: "absolute", left: 95, top: 185, width: 190, height: 250, borderRadius: "60px 60px 30px 30px", background: `radial-gradient(ellipse,rgba(255,200,70,${heat}) 0%,rgba(255,80,20,${heat * 0.85}) 50%,rgba(100,10,100,0) 80%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 12, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 32, color: "#FFB020", letterSpacing: 2 }}>THERMAL VIEW</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 12, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 34, color: "#fff", opacity: heat }}>PERSON</div>
    </div>
  );
};
const AiTiles: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const o = prog(t, a + 0.2, a + 0.6) * (1 - prog(t, b - 0.3, b)); if (o < 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, bottom: 200, opacity: o, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
      {Array.from({ length: 12 }, (_, i) => { const weed = (i * 7 + 3) % 5 < 2; const show = prog(t, a + 0.4 + i * 0.25, a + 0.7 + i * 0.25);
        return (
          <div key={i} style={{ height: 180, borderRadius: 14, background: "#3d2c1e", border: `4px solid ${show > 0.5 ? (weed ? "#FFD21F" : pal.accent) : "#2a3328"}`, position: "relative", overflow: "hidden" }}>
            {weed ? <svg width="100%" height="100%" viewBox="0 0 100 100">{Array.from({ length: 8 }, (_, j) => <ellipse key={j} cx={50} cy={50} rx={34} ry={9} fill="#86C43F" transform={`rotate(${j * 45 + i * 9} 50 50) translate(16 0)`} />)}<circle cx={56} cy={44} r={9} fill="#FFD21F" /></svg>
              : <svg width="100%" height="100%" viewBox="0 0 100 100">{Array.from({ length: 7 }, (_, j) => <line key={j} x1={50} y1={88} x2={22 + j * 9} y2={14 + (j % 2) * 10} stroke="#4F9A31" strokeWidth={5} strokeLinecap="round" />)}</svg>}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 30, color: weed ? "#FFD21F" : "#B9F7A0", opacity: show, textShadow: "0 2px 6px #000" }}>{weed ? "WEED" : "CROP"}</div>
          </div>
        ); })}
    </div>
  );
};

export const WvVideo: React.FC = () => {
  loadWvFonts();
  const f = useCurrentFrame(); const t = f / FPS; const k = sceneAt(t); const a = T[k], b = nextT(k);
  const { S, calls, chip } = direct(t);
  const CUT: K[] = ["done", "sun", "field", "treat", "body", "wheels", "motors", "enc", "solar", "batt", "tank", "drive", "gps", "imu", "ahead", "radar", "thermal", "obst", "person", "hard", "cam", "comp", "tells", "tool", "servo", "lift", "say", "gets", "roll", "lands", "only", "speed", "ff", "would"];
  const dip = CUT.reduce((m, c) => Math.max(m, clamp(1 - Math.abs(t - T[c]) / 0.08)), 0);
  const enc = Math.floor(S.dist * 24) % 100000;
  return (
    <AbsoluteFill style={{ background: "#BFD8E6" }}>
      <WStage pal={pal} S={S} t={t} main={MAIN} demo={DEMO} />
      <AbsoluteFill style={{ background: "#000", opacity: dip * 0.45 }} />
      {calls?.map((c, i) => <Callout key={i} S={S} c={c} t={t} a={c.a ?? a + 0.2} b={b} />)}
      {chip && <Chip t={t} a={a} b={b} title={chip.title} sub={chip.sub} col={chip.col} />}
      {k === "thermal" && <ThermalInset t={t} a={a} b={b} />}
      {k === "maps" && <Tablet t={t} a={a} b={b} />}
      {k === "ai" && <AiTiles t={t} a={a} b={b} />}
      {k === "enc" && (
        <div style={{ position: "absolute", right: 60, bottom: 260, background: "rgba(8,14,10,.86)", borderRadius: 16, padding: "16px 30px", border: `4px solid ${pal.accent}`, opacity: prog(t, a + 0.6, a + 1) }}>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 30, color: pal.accent }}>TICKS COUNTED</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 80, color: "#fff", fontVariantNumeric: "tabular-nums" }}>{Math.floor((t - a) * 96)}</div>
        </div>
      )}
      {k === "would" && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 260, textAlign: "center", opacity: eio(prog(t, a + 0.3, a + 0.9)) }}>
          <div style={{ display: "inline-block", background: "rgba(8,14,10,.88)", borderLeft: `10px solid ${pal.accent}`, borderRadius: 14, padding: "24px 40px", maxWidth: 940 }}>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 62, color: "#fff", lineHeight: 1.12 }}>Would you trust a robot like this on a farm?</div>
            <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 38, color: pal.accent, marginTop: 10 }}>Tell me in the comments</div>
          </div>
        </div>
      )}
      <Audio src={staticFile("wv/voice.wav")} />
      <WvSound />
      {void enc}
      {void weedState}
    </AbsoluteFill>
  );
};
