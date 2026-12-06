import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";

/* ===== units: mm, y UP. Auger axis = x. Plate top is y = 0. ===== */
export const A = {
  TUBE_ID: 40, TUBE_WALL: 2, TUBE_L: 150,           // clear acrylic tube. inner 40 = same as hopper outlet
  FLIGHT_D: 36,                                       // screw diameter -> radial gap (40-36)/2 = 2 mm (less than a 3.8 mm seed)
  SHAFT_D: 8,                                         // 0.22 x flight dia (rule of thumb 0.1 - 0.3)
  PITCH: 32,                                          // 0.89 x flight dia (rule of thumb 0.8 - 1.0)
  FLIGHT_X0: 8, FLIGHT_L: 132,                        // 4.1 turns
  SADDLE_H: 18, YC: 40,                               // tube centre height = SADDLE_H + tube outer radius
  WIN_X0: 10, WIN_X1: 50,                             // inlet window in the tube top (hopper outlet sits here)
};
const rngf = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

export const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number]; fov: number }> = ({ p, l, fov }) => {
  const { camera } = useThree(); camera.position.set(...p); camera.lookAt(...l); (camera as THREE.PerspectiveCamera).fov = fov; camera.updateProjectionMatrix(); return null;
};
export const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.7; }, [gl, scene]);
  return null;
};
export const woodTex = () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d")!;
  g.fillStyle = "#C99A5E"; g.fillRect(0, 0, 1024, 1024); const r = rngf(5);
  for (let i = 0; i < 260; i++) { const y0 = r() * 1024, amp = 2 + r() * 10, ph = r() * 6, fr = 0.004 + r() * 0.01;
    g.strokeStyle = `rgba(${110 + r() * 40},${66 + r() * 30},${28 + r() * 20},${0.15 + r() * 0.35})`; g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath(); for (let x = 0; x <= 1024; x += 8) { const y = y0 + Math.sin(x * fr + ph) * amp; x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export const Wood: React.FC<{ pos: [number, number, number]; size: [number, number, number] }> = ({ pos, size }) => {
  const tex = useMemo(woodTex, []);
  return <mesh position={pos} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>;
};

/* helical flight: a flat ribbon wound around the shaft (inner radius = shaft, outer = flight radius), real thickness 1.6 mm */
const helixGeometry = (rIn: number, rOut: number, pitch: number, length: number, thick: number) => {
  const turns = length / pitch, steps = Math.round(turns * 96);
  const pos: number[] = [], idx: number[] = [];
  const corner = (u: number, r: number, dz: number) => { const a = u * turns * Math.PI * 2, x = u * length + dz; return [x, r * Math.cos(a), r * Math.sin(a)]; };
  for (let i = 0; i <= steps; i++) { const u = i / steps; // 4 corners per step: in-low, in-high, out-high, out-low
    for (const [r, dz] of [[rIn, -thick / 2], [rIn, thick / 2], [rOut, thick / 2], [rOut, -thick / 2]] as const) pos.push(...corner(u, r, dz)); }
  for (let i = 0; i < steps; i++) { const a = i * 4, b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, b + k2, a + k, b + k2, a + k2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

export const Auger: React.FC<{ angle?: number }> = ({ angle = 0 }) => {
  const R_IN = A.TUBE_ID / 2, R_OUT = R_IN + A.TUBE_WALL;
  const helix = useMemo(() => helixGeometry(A.SHAFT_D / 2 - 0.2, A.FLIGHT_D / 2, A.PITCH, A.FLIGHT_L, 1.6), []);
  // tube = 3 pieces so the middle piece has the inlet window on top. cylinder axis y -> rotated to x.
  const win = 2 * Math.asin((A.WIN_X1 - A.WIN_X0) / 2 / R_OUT) * 0 + 2 * Math.asin(18 / R_OUT);   // window chord ~36 mm
  const piece = (x0: number, x1: number, gap: number) => {
    const len = x1 - x0, ts = gap ? 1.5 * Math.PI + gap / 2 : 0, tl = gap ? 2 * Math.PI - gap : 2 * Math.PI;
    const o = new THREE.CylinderGeometry(R_OUT, R_OUT, len, 64, 1, true, ts, tl), i = new THREE.CylinderGeometry(R_IN, R_IN, len, 64, 1, true, ts, tl);
    return { o, i, e: new THREE.EdgesGeometry(o, 30), x: (x0 + x1) / 2 };
  };
  const tube = useMemo(() => [piece(0, A.WIN_X0, 0), piece(A.WIN_X0, A.WIN_X1, win), piece(A.WIN_X1, A.TUBE_L, 0)], []);
  const metal = <meshStandardMaterial color="#c9ced4" metalness={1} roughness={0.28} />;
  return (
    <group>
      {/* wood base plate + saddles */}
      <Wood pos={[65, -6, 0]} size={[380, 12, 90]} />
      <Wood pos={[40, A.SADDLE_H / 2, 0]} size={[16, A.SADDLE_H, 64]} />
      <Wood pos={[125, A.SADDLE_H / 2, 0]} size={[16, A.SADDLE_H, 64]} />
      {/* rear bearing block (wood) with a brass bush */}
      <Wood pos={[-14, 28, 0]} size={[16, 56, 64]} />
      <mesh position={[-14, A.YC, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[9, 9, 20, 40]} /><meshStandardMaterial color="#B08D3A" metalness={1} roughness={0.35} /></mesh>
      {/* acrylic tube */}
      <group position={[0, A.YC, 0]}>
        {tube.map((t, n) => (
          <group key={n} position={[t.x, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <mesh geometry={t.o}><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.28} roughness={0.03} envMapIntensity={2} depthWrite={false} /></mesh>
            <mesh geometry={t.i}><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.16} roughness={0.03} envMapIntensity={1.2} side={THREE.BackSide} depthWrite={false} /></mesh>
            <lineSegments geometry={t.e}><lineBasicMaterial color="#6fa3c0" transparent opacity={0.9} /></lineSegments>
          </group>
        ))}
      </group>
      {/* spinning auger: shaft + flight (turn about the x axis) */}
      <group position={[0, A.YC, 0]} rotation={[angle, 0, 0]}>
        <mesh position={[50, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>{/* shaft from x=-46 to x=146 */}
          <cylinderGeometry args={[A.SHAFT_D / 2, A.SHAFT_D / 2, 192, 40]} />{metal}
        </mesh>
        <mesh geometry={helix} position={[A.FLIGHT_X0, 0, 0]} castShadow><meshStandardMaterial color="#8fd4cc" metalness={0.9} roughness={0.3} side={THREE.DoubleSide} /></mesh>
        </group>
      {/* hopper outlet collar: clean wood frame, 70 x 70 outside, 40 x 40 hole, 10 thick, sits on the tube over the inlet window */}
      {[-27.5, 27.5].map((z, n) => <Wood key={"c" + n} pos={[30, A.YC + R_OUT + 5, z]} size={[70, 10, 15]} />)}
      {[-27.5, 27.5].map((x, n) => <Wood key={"d" + n} pos={[30 + x, A.YC + R_OUT + 5, 0]} size={[15, 10, 40]} />)}
    </group>
  );
};

export const CAMS = [
  { p: [380, 270, 250] as [number, number, number], l: [70, 30, 0] as [number, number, number], fov: 38, angle: 0.4 },    // hero: whole assembly
  { p: [105, 62, 125] as [number, number, number], l: [95, 40, 0] as [number, number, number], fov: 30, angle: 0.4 },     // close-up: flight, shaft and the 2 mm gap
];
export const AugerStill: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 350]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-250} shadow-camera-right={250} shadow-camera-top={250} shadow-camera-bottom={-250} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -12.5, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Auger angle={c.angle} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
