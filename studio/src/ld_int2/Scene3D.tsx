import React, { useMemo } from "react";
import { delayRender, continueRender, staticFile } from "remotion";
import { useThree, useLoader } from "@react-three/fiber";
import * as THREE from "three";

export type S = {
  t: number; cam: { p: [number, number, number]; l: [number, number, number] };
  bY: number; bFlip: number; bYaw: number; bTilt: number; bZ: number;     // board pose
  btnY: number; press: number; wires: number;                  // button + wires build
  pulse: number; ring: number; outline: string; outlineA: number; burst: number; shadow: number;
};
const ORANGE = "#FF6A13", INK = "#111214", GREY = "#8E9095";
const KX = 0.922;                       // squeeze board width so pin rows are 9 pitches apart (breadboard rows b and i)
const PXU = 47.9, TW = 513.3, TH = 978.7, X0U = 5.3;
const lx = (xu: number) => (xu - (X0U + TW / 2)) / PXU;     // texture x (u units) -> board local x
const lz = (yu: number) => (yu - TH / 2) / PXU;              // texture y -> board local z

const texCache: Record<string, THREE.Texture> = {};
let shadowTex: THREE.Texture | null = null;
const getShadow = () => { if (shadowTex) return shadowTex; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(0.6, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); shadowTex = new THREE.CanvasTexture(c); return shadowTex; };
const TEX_URLS = ["int/tex_front.png", "int/tex_back.png", "int/tex_bb.png"];
export function loadTextures(): void { /* textures are loaded with useLoader inside the 3D scene */ }

const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number] }> = ({ p, l }) => {
  const { camera } = useThree();
  camera.position.set(p[0], p[1], p[2]); camera.lookAt(l[0], l[1], l[2]); camera.updateProjectionMatrix();
  return null;
};

/** a flat piece of a texture shown on top of a raised block */
const Patch: React.FC<{ tex: THREE.Texture; x0: number; y0: number; x1: number; y1: number; y: number; flip?: boolean }> = ({ tex, x0, y0, x1, y1, y }) => {
  const t = useMemo(() => { const c = tex.clone(); c.needsUpdate = true; c.repeat.set((x1 - x0) / TW, (y1 - y0) / TH); c.offset.set((x0 - X0U) / TW, 1 - (y1) / TH); return c; }, [tex, x0, y0, x1, y1]);
  return (<mesh position={[lx((x0 + x1) / 2), y, lz((y0 + y1) / 2)]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[(x1 - x0) / PXU, (y1 - y0) / PXU]} /><meshStandardMaterial map={t} transparent roughness={0.5} metalness={0.15} /></mesh>);
};

const LEFT_Y = [160, 233, 304, 376, 449, 520, 592, 663, 736, 806, 878, 948, 1019, 1090, 1163].map((v) => v / 1.5);
const RIGHT_Y = [155, 228, 299, 372, 444, 516, 588, 660, 733, 805, 877, 948, 1019, 1090, 1160, 1230].map((v) => v / 1.5);
const PIN_X = { l: 25.3, r: 493.3 };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const BX = 0.5;   // board shift so pins sit on hole centres (x = n + 0.5)
const PIN_COL = 5.5;     // the pin used in the story (left row, 4th pin)
const BTN_X = 15.5;
const W1 = [V(BTN_X - 2, 0.9, -1.5 - 0.0), V(BTN_X - 2, 1.5, -3.5), V(BTN_X - 2, 3.0, -3.5), V(10.5, 3.6, -5.5), V(PIN_COL + 1, 3.0, -5.5), V(PIN_COL, 0.25, -5.5)];
const PULSE_PATH = [V(BTN_X - 2, 2.0, -1.5), ...W1.slice(1), V(PIN_COL, 0.05, -5.5), V(PIN_COL, 0.05, -4.5), V(PIN_COL, 1.55, -4.5), V(PIN_COL, 1.58, -3.4)];
const lens = (P: THREE.Vector3[]) => { const l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + P[i].distanceTo(P[i - 1])); return l; };
const PL = lens(PULSE_PATH);
const ptsAt = (P: THREE.Vector3[], L: number[], p: number) => {
  const d = Math.max(0, Math.min(1, p)) * L[L.length - 1]; const out = [P[0].clone()];
  for (let i = 1; i < P.length; i++) { if (d >= L[i]) out.push(P[i].clone()); else { const f = (d - L[i - 1]) / (L[i] - L[i - 1]); out.push(P[i - 1].clone().lerp(P[i], Math.max(0, f))); break; } }
  return out;
};
const smoothTube = (P: THREE.Vector3[], r: number) => {
  if (P.length < 2) return new THREE.BufferGeometry();
  const c = new THREE.CatmullRomCurve3(P, false, "catmullrom", 0.25);
  return new THREE.TubeGeometry(c, Math.max(12, P.length * 16), r, 8, false);
};
const WIRE_B = [V(BTN_X + 2, 0.9, 1.5), V(BTN_X + 2, 1.6, 3.5), V(BTN_X + 2, 2.6, 5.0), V(BTN_X + 2, 1.2, 7.5)];

export const Scene3D: React.FC<{ s: S }> = ({ s }) => {
  const [front, back, bb] = useLoader(THREE.TextureLoader, TEX_URLS.map((u) => staticFile(u))) as THREE.Texture[];
  [front, back, bb].forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const ready = true;
  const nQ = Math.round(Math.max(0, s.pulse) * 100);
  const hot = useMemo(() => (nQ > 0 ? smoothTube(ptsAt(PULSE_PATH, PL, nQ / 100), 0.2) : new THREE.BufferGeometry()), [nQ]);
  const w1 = useMemo(() => smoothTube(ptsAt(W1, lens(W1), 1), 0.17), []);
  const wb = useMemo(() => smoothTube(WIRE_B, 0.17), []);
  const ball = ptsAt(PULSE_PATH, PL, Math.max(0, s.pulse)).slice(-1)[0];
  const pins = useMemo(() => [
    ...LEFT_Y.map((y, i) => ({ x: lx(PIN_X.l), z: lz(y), k: "l" + i })),
    ...RIGHT_Y.map((y, i) => ({ x: lx(PIN_X.r), z: lz(y), k: "r" + i })),
  ], []);

  const THK = 0.63;
  const boardTop = THK / 2;
  const ring = s.ring >= 0 ? [0, 1, 2].map((i) => { const ph = (s.ring + i / 3) % 1; return { r: 3.2 + ph * 5.0, o: (1 - ph) * 0.6 }; }) : [];
  return (
    <>
      <Cam p={s.cam.p} l={s.cam.l} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[10, 40, 18]} intensity={1.9} />
      <directionalLight position={[-18, 20, -10]} intensity={0.6} color="#dfe6ff" />
      {/* breadboard */}
      <mesh position={[0, -1.5, 0]}><boxGeometry args={[60, 3, 20]} /><meshStandardMaterial color="#e9e8e3" roughness={0.7} /></mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 20]} /><meshStandardMaterial map={bb} roughness={0.75} /></mesh>
      {/* soft shadow under the board */}
      <mesh position={[BX, 0.03, s.bZ]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[27 + s.bY * 0.3, 17 + s.bY * 0.25]} /><meshBasicMaterial map={getShadow()} transparent opacity={s.shadow / (1 + s.bY * 0.1)} depthWrite={false} /></mesh>
      {/* the ESP32 board */}
      <group position={[BX, s.bY + 0.9 + boardTop, s.bZ]} rotation={[s.bFlip, s.bYaw, s.bTilt]}>
        <group rotation={[0, -Math.PI / 2, 0]} scale={[KX, 1, 1]}>
          <mesh><boxGeometry args={[TW / PXU, THK, TH / PXU]} /><meshStandardMaterial color="#0e0e10" roughness={0.6} /></mesh>
          <mesh position={[0, THK / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[TW / PXU, TH / PXU]} /><meshStandardMaterial map={front} transparent alphaTest={0.4} roughness={0.55} metalness={0.1} /></mesh>
          <mesh position={[0, -THK / 2 - 0.004, 0]} rotation={[Math.PI / 2, Math.PI, 0]} scale={[1, 1, 1]}><planeGeometry args={[TW / PXU, TH / PXU]} /><meshStandardMaterial map={back} transparent alphaTest={0.4} roughness={0.55} metalness={0.1} /></mesh>
          {/* raised parts */}
          <group position={[0, THK / 2, 0]}>
            <mesh position={[lx(250), 0.45, lz(285)]}><boxGeometry args={[(393 - 107) / PXU, 0.9, (448 - 125) / PXU]} /><meshStandardMaterial color="#b5b6b0" metalness={0.85} roughness={0.35} /></mesh>
            <Patch tex={front} x0={107} y0={125} x1={393} y1={448} y={0.905} />
            <mesh position={[lx(259), 0.65, lz(915)]}><boxGeometry args={[(341 - 177) / PXU, 1.3, (1010 - 852) / PXU]} /><meshStandardMaterial color="#c9cbcf" metalness={0.9} roughness={0.3} /></mesh>
            {[110, 404].map((cx) => (<mesh key={cx} position={[lx(cx), 0.22, lz(905)]}><boxGeometry args={[1.25, 0.45, 2.3]} /><meshStandardMaterial color="#c8cacd" metalness={0.7} roughness={0.4} /></mesh>))}
            <mesh position={[lx(340), 0.1, lz(660)]}><boxGeometry args={[3.0, 0.2, 3.3]} /><meshStandardMaterial color="#17171a" roughness={0.5} /></mesh>
          </group>
          {/* gold pins through the board */}
          {pins.map((p) => (<group key={p.k}><mesh position={[p.x, -1.5, p.z]}><boxGeometry args={[0.26, 3.4, 0.26]} /><meshStandardMaterial color="#d9a93a" metalness={0.9} roughness={0.3} /></mesh><mesh position={[p.x, THK / 2 + 0.03, p.z]}><boxGeometry args={[0.28, 0.1, 0.28]} /><meshStandardMaterial color="#e8c15a" metalness={0.9} roughness={0.25} /></mesh></group>))}
        </group>
        {/* outline on the module: shows what the chip is doing */}
        {s.outlineA > 0.01 && (
          <mesh position={[(0.86 + 7.6) / 2 * 1 - 0.0, 0, 0]} />
        )}
      </group>
      {/* module outline (world space, board is seated when used) */}
      {s.outlineA > 0.01 && (
        <group position={[BX + 4.2, 1.9, 0]}>
          {[[0, -3.0, 6.9, 0.14], [0, 3.0, 6.9, 0.14]].map((r, i) => (<mesh key={i} position={[r[0], 0, r[1]]}><boxGeometry args={[r[2], 0.12, r[3]]} /><meshBasicMaterial color={s.outline} transparent opacity={s.outlineA} /></mesh>))}
          {[-3.45, 3.45].map((x) => (<mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.14, 0.12, 6.0]} /><meshBasicMaterial color={s.outline} transparent opacity={s.outlineA} /></mesh>))}
        </group>
      )}
      {ring.map((r, i) => (<mesh key={i} position={[BX + 4.2, 1.95, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r.r, r.r + 0.13, 64]} /><meshBasicMaterial color={INK} transparent opacity={r.o * 0.55} side={THREE.DoubleSide} /></mesh>))}
      {s.burst > 0 && (<mesh position={[BX + 4.2, 1.95, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[3.0 + s.burst * 7, 3.2 + s.burst * 7, 64]} /><meshBasicMaterial color={ORANGE} transparent opacity={(1 - s.burst) * 0.9} side={THREE.DoubleSide} /></mesh>)}
      {/* push button on the breadboard */}
      <group position={[BTN_X, s.btnY, 0]}>
        <mesh position={[0, 0.75, 0]}><boxGeometry args={[4.6, 1.5, 4.6]} /><meshStandardMaterial color="#17181b" roughness={0.5} /></mesh>
        <mesh position={[0, 1.5 + 0.8 - s.press * 0.45, 0]}><cylinderGeometry args={[1.75, 1.85, 1.6, 48]} /><meshStandardMaterial color={ORANGE} roughness={0.35} emissive={ORANGE} emissiveIntensity={0.05 + s.press * 0.6} /></mesh>
        {[[-2, -1.5], [-2, 1.5], [2, -1.5], [2, 1.5]].map((q, i) => (<mesh key={i} position={[q[0], -0.4, q[1]]}><boxGeometry args={[0.3, 1.8, 0.3]} /><meshStandardMaterial color="#cfd0d3" metalness={0.9} roughness={0.3} /></mesh>))}
      </group>
      {/* jumper wires */}
      {s.wires > 0.02 && (<>
        <mesh geometry={w1} scale={[1, s.wires, 1]}><meshStandardMaterial color={GREY} roughness={0.5} /></mesh>
        <mesh geometry={wb} scale={[1, s.wires, 1]}><meshStandardMaterial color={INK} roughness={0.5} /></mesh>
      </>)}
      {nQ > 0 && <mesh geometry={hot}><meshBasicMaterial color={ORANGE} /></mesh>}
      {s.pulse > 0 && s.pulse < 1 && (<>
        <mesh position={ball}><sphereGeometry args={[0.55, 20, 20]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <mesh position={ball}><sphereGeometry args={[1.2, 20, 20]} /><meshBasicMaterial color={ORANGE} transparent opacity={0.4} /></mesh>
      </>)}
    </>
  );
};
