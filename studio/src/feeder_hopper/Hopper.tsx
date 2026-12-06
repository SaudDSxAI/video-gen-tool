import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";

/* ===== units: millimetres, y is UP. outlet plane at y = 0. Same numbers as the Blender part01_hopper.py ===== */
export const P = { TOP: 120, OUT: 40, H_TAPER: 110, H_STRAIGHT: 90, WALL: 3, FILL: 150, RIM: 14, RIM_H: 12, LID_T: 10, LID_LIFT: 70 };
const S2 = Math.SQRT2;
const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number]; fov: number }> = ({ p, l, fov }) => {
  const { camera } = useThree(); camera.position.set(...p); camera.lookAt(...l); (camera as THREE.PerspectiveCamera).fov = fov; camera.updateProjectionMatrix(); return null;
};
const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.55; }, [gl, scene]);
  return null;
};

const woodTex = () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1024; const g = c.getContext("2d")!;
  g.fillStyle = "#C99A5E"; g.fillRect(0, 0, 1024, 1024); const r = rng(5);
  for (let i = 0; i < 260; i++) {
    const y0 = r() * 1024, amp = 2 + r() * 10, ph = r() * 6, fr = 0.004 + r() * 0.01;
    g.strokeStyle = `rgba(${110 + r() * 40},${66 + r() * 30},${28 + r() * 20},${0.15 + r() * 0.35})`; g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath(); for (let x = 0; x <= 1024; x += 8) { const y = y0 + Math.sin(x * fr + ph) * amp; x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const Wood: React.FC<{ pos: [number, number, number]; size: [number, number, number] }> = ({ pos, size }) => {
  const tex = useMemo(woodTex, []);
  return <mesh position={pos} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>;
};

/* acrylic shell: frustum (square) + straight box, each as outer + inner skin, with edge lines */
const Shell: React.FC<{ half: number; halfOut: number; y0: number; h: number; wall: number; flip?: boolean }> = ({ half, halfOut, y0, h, wall }) => {
  // CylinderGeometry with 4 sides = square frustum. radius = half-diagonal. top = half (wide end), bottom = halfOut.
  const geo = (a: number, b: number) => new THREE.CylinderGeometry(a * S2, b * S2, h, 4, 1, true);
  const o = useMemo(() => geo(half + wall, halfOut + wall), [half, halfOut, h, wall]);
  const i = useMemo(() => geo(half, halfOut), [half, halfOut, h]);
  const edges = useMemo(() => new THREE.EdgesGeometry(o, 5), [o]);
  return (
    <group position={[0, y0 + h / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
      <mesh geometry={o}><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.30} roughness={0.03} metalness={0} envMapIntensity={2.0} side={THREE.FrontSide} depthWrite={false} /></mesh>
      <mesh geometry={i}><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.18} roughness={0.03} envMapIntensity={1.2} side={THREE.BackSide} depthWrite={false} /></mesh>
      <lineSegments geometry={edges}><lineBasicMaterial color="#6fa3c0" transparent opacity={1} /></lineSegments>
    </group>
  );
};

/* loose seeds: thousands of small ellipsoids inside the hopper (same volume as the Blender grain) */
const Seeds: React.FC = () => {
  const { mesh } = useMemo(() => {
    const N = 42000, r = rng(11);
    const inner = (y: number) => (y <= P.H_TAPER ? P.OUT / 2 + ((P.TOP - P.OUT) / 2) * (y / P.H_TAPER) : P.TOP / 2);
    const geom = new THREE.IcosahedronGeometry(1, 0);
    const m = new THREE.InstancedMesh(geom, new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0 }), N);
    const d = new THREE.Object3D(); const col = new THREE.Color();
    const pal = ["#C9962E", "#B7791F", "#D8B24A", "#8A5A24", "#E2C26B", "#6B4423"];
    const half = P.TOP / 2 - 2.2;
    let k = 0;
    while (k < N) {
      const t = r(); let x = 0, y = 0, z = 0;
      if (t < 0.22) { y = P.FILL - 1.8 - r() * 3.5; const w = inner(y) - 2.2; x = (r() * 2 - 1) * w; z = (r() * 2 - 1) * w; }          // top layer (flat surface)
      else if (t < 0.42) { y = 1.5 + r() * (P.FILL - 4); const w = inner(y) - 2.2; const side = r() < 0.5 ? 1 : -1; x = side * (w - r() * 3); z = (r() * 2 - 1) * w; }   // against the x walls
      else if (t < 0.62) { y = 1.5 + r() * (P.FILL - 4); const w = inner(y) - 2.2; const side = r() < 0.5 ? 1 : -1; z = side * (w - r() * 3); x = (r() * 2 - 1) * w; }   // against the z walls
      else { y = 1.5 + r() * (P.FILL - 4); const w = inner(y) - 2.2; if (r() > (w / half) ** 2) continue; x = (r() * 2 - 1) * w; z = (r() * 2 - 1) * w; }
      d.position.set(x, y, z);
      d.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28);
      const sc = 0.8 + r() * 0.5; d.scale.set(3.6 * sc, 1.9 * sc, 1.9 * sc);
      d.updateMatrix(); m.setMatrixAt(k, d.matrix); col.set(pal[Math.floor(r() * pal.length)]); col.offsetHSL(0, 0, (r() - 0.5) * 0.06); m.setColorAt(k, col); k++;
    }
    m.castShadow = true; m.receiveShadow = true; return { mesh: m };
  }, []);
  return <primitive object={mesh} />;
};

export const Hopper: React.FC = () => {
  const zt = P.H_TAPER + P.H_STRAIGHT, ow = P.TOP + 2 * P.WALL, rimW = ow + 2 * P.RIM - 2 * P.WALL, ry = zt + P.RIM_H / 2;
  const lidY = zt + P.RIM_H + P.LID_T / 2 + P.LID_LIFT;
  return (
    <group>
      <Shell half={P.TOP / 2} halfOut={P.OUT / 2} y0={0} h={P.H_TAPER} wall={P.WALL} />
      <Shell half={P.TOP / 2} halfOut={P.TOP / 2} y0={P.H_TAPER} h={P.H_STRAIGHT} wall={P.WALL} />
      <Seeds />
      <Wood pos={[0, ry, -(ow / 2 + P.RIM / 2 - P.WALL)]} size={[rimW, P.RIM_H, P.RIM]} />
      <Wood pos={[0, ry, (ow / 2 + P.RIM / 2 - P.WALL)]} size={[rimW, P.RIM_H, P.RIM]} />
      <Wood pos={[-(ow / 2 + P.RIM / 2 - P.WALL), ry, 0]} size={[P.RIM, P.RIM_H, ow - 2 * P.WALL]} />
      <Wood pos={[(ow / 2 + P.RIM / 2 - P.WALL), ry, 0]} size={[P.RIM, P.RIM_H, ow - 2 * P.WALL]} />
      <Wood pos={[0, lidY, 0]} size={[rimW, P.LID_T, rimW]} />
      <Wood pos={[0, lidY + P.LID_T / 2 + 7, 0]} size={[22, 14, 22]} />
    </group>
  );
};

export const HopperStill: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
    <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 36, near: 1, far: 6000, position: [520, 340, 620] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
      <Cam p={[520, 340, 620]} l={[0, 130, 0]} fov={36} />
      <Env />
      <ambientLight intensity={0.25} />
      <directionalLight position={[500, 700, 400]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-300} shadow-camera-right={300} shadow-camera-top={400} shadow-camera-bottom={-100} shadow-bias={-0.0004} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
      <Hopper />
    </ThreeCanvas>
  </AbsoluteFill>
);
