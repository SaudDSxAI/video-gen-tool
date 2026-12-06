import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";

/* DESIGN V3 hopper. mm, y up, outlet plane y=0. Clear acrylic box 110 (x) x 100 (z) x 160 (y), funnel bottom. */
export const H3 = { W: 110, D: 100, H: 160, FUN: 55, OUT: 30, STUB: 14, WALL: 3, FILL: 128 };
const rngf = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

export const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number]; fov: number }> = ({ p, l, fov }) => {
  const { camera } = useThree(); camera.position.set(...p); camera.lookAt(...l); (camera as THREE.PerspectiveCamera).fov = fov; camera.updateProjectionMatrix(); return null;
};
export const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.55; }, [gl, scene]);
  return null;
};

/* rectangular frustum (open) from y0 to y0+h : bottom w0 x d0, top w1 x d1 */
const frustum = (w0: number, d0: number, w1: number, d1: number, y0: number, h: number) => {
  const c = (w: number, d: number, y: number) => [[-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]];
  const b = c(w0, d0, y0), t = c(w1, d1, y0 + h), pos: number[] = [], idx: number[] = [];
  [...b, ...t].forEach((v) => pos.push(...v));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(i, j, 4 + j, i, 4 + j, 4 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const edgesOf = (g: THREE.BufferGeometry) => new THREE.EdgesGeometry(g, 20);

const Glass: React.FC<{ g: THREE.BufferGeometry }> = ({ g }) => {
  const e = useMemo(() => edgesOf(g), [g]);
  return (<group>
    <mesh geometry={g}><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.22} roughness={0.03} envMapIntensity={2} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <lineSegments geometry={e}><lineBasicMaterial color="#5f97b5" transparent opacity={0.95} /></lineSegments>
  </group>);
};

const Seeds: React.FC = () => {
  const { W, D, FUN, OUT, FILL } = H3;
  const data = useMemo(() => {
    const r = rngf(11), m: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    const pal = ["#d9a441", "#c98a2b", "#e6bf6a", "#b87420", "#ecd08a"];
    let n = 0;
    while (n < 14000) {
      const y = 2 + r() * (FILL - 2), k = Math.min(1, y / FUN);
      const hw = (OUT / 2 + (W / 2 - OUT / 2) * k) - 3, hd = (OUT / 2 + (D / 2 - OUT / 2) * k) - 3;
      const x = (r() * 2 - 1) * hw, z = (r() * 2 - 1) * hd;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
      const s = 0.85 + r() * 0.4;
      m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(2.6 * s, 1.5 * s, 1.5 * s)));
      cols.push(new THREE.Color(pal[Math.floor(r() * pal.length)]).multiplyScalar(0.85 + r() * 0.3)); n++;
    }
    return { m, cols };
  }, []);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { const im = ref.current!; data.m.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, data.cols[i]); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }, [data]);
  return <instancedMesh ref={ref} args={[undefined, undefined, data.m.length]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.6} /></instancedMesh>;
};

export const Hopper3: React.FC<{ seeds?: boolean }> = ({ seeds = true }) => {
  const { W, D, H, FUN, OUT, STUB, WALL } = H3;
  const fun = useMemo(() => frustum(OUT, OUT, W, D, 0, FUN), []);
  const box = useMemo(() => frustum(W, D, W, D, FUN, H - FUN), []);
  const stub = useMemo(() => frustum(OUT, OUT, OUT, OUT, -STUB, STUB), []);
  const plastic = <meshStandardMaterial color="#2b2f33" roughness={0.5} />;
  return (
    <group>
      <Glass g={fun} /><Glass g={box} /><Glass g={stub} />
      {seeds && <Seeds />}
      {/* top rim frame + lid (clear lid with small handle) */}
      <mesh position={[0, H + 1.5, 0]}><boxGeometry args={[W + 10, 3, D + 10]} />{plastic}</mesh>
      <mesh position={[0, H + 5, 0]} castShadow><boxGeometry args={[W + 4, 4, D + 4]} /><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.35} roughness={0.05} envMapIntensity={2} /></mesh>
      <mesh position={[0, H + 12, 0]}><boxGeometry args={[26, 10, 12]} />{plastic}</mesh>
      {/* flange at the outlet (where the auger housing bolts on) */}
      <mesh position={[0, -STUB - 1.5, 0]}><boxGeometry args={[OUT + 16, 3, OUT + 16]} />{plastic}</mesh>
    </group>
  );
};

const CAMS = [
  { p: [330, 230, 380] as [number, number, number], l: [0, 85, 0] as [number, number, number], fov: 34 },  // 3/4 view
  { p: [0, 90, 640] as [number, number, number], l: [0, 80, 0] as [number, number, number], fov: 24 },    // front, to read sizes
];
export const Hopper3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 350]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-250} shadow-camera-right={250} shadow-camera-top={300} shadow-camera-bottom={-100} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -17, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Hopper3 />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
