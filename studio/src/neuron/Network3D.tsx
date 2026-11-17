import React from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";

const LAYERS = [4, 6, 7, 7, 6, 3];
const GAP_X = 1.55;

type Node = { x: number; y: number; z: number; layer: number };
const NODES: Node[] = LAYERS.flatMap((n, li) =>
  Array.from({ length: n }, (_, k) => ({
    x: (li - (LAYERS.length - 1) / 2) * GAP_X,
    y: (k - (n - 1) / 2) * 0.78,
    z: Math.sin(k * 1.7 + li) * 0.35,
    layer: li,
  })),
);

/** Lines between every node of one layer and every node of the next. */
const EDGES = (() => {
  const pts: number[] = [];
  NODES.forEach((a) => NODES.forEach((b) => {
    if (b.layer === a.layer + 1) pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }));
  return new Float32Array(pts);
})();

/**
 * A layered network of AI neurons in the Ink look (toon spheres with black outlines, ink lines).
 * `reveal` 0..1 pulls the camera back from one neuron to the whole network; `t` (seconds) drives the activation wave.
 */
export const Network3D: React.FC<{ width: number; height: number; reveal: number; t: number; wave?: number }> = ({ width, height, reveal, t, wave = 1 }) => {
  const sphere = React.useMemo(() => new THREE.SphereGeometry(0.2, 24, 16), []);
  const outline = React.useMemo(() => new THREE.SphereGeometry(0.255, 24, 16), []);
  const edges = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(EDGES, 3));
    return g;
  }, []);
  // camera: from very close to the first node to far away, slowly orbiting
  const r = 1.2 + reveal * 10.5;
  const ang = -0.55 + reveal * 0.35 + t * 0.05;
  const target = NODES[1];
  const cx = target.x * (1 - reveal) + Math.sin(ang) * r;
  const cz = target.z * (1 - reveal) + Math.cos(ang) * r;
  const cy = target.y * (1 - reveal) + 0.8 * reveal;
  return (
    <ThreeCanvas width={width} height={height} camera={{ position: [cx, cy, cz], fov: 42 }} style={{ background: "transparent" }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
      <CameraAim x={target.x * (1 - reveal)} y={target.y * (1 - reveal)} z={target.z * (1 - reveal)} pos={[cx, cy, cz]} />
      <ambientLight intensity={1.15} />
      <directionalLight position={[3, 6, 5]} intensity={1.5} />
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#14151a" transparent opacity={0.28} />
      </lineSegments>
      {NODES.map((n, i) => {
        // a wave of activity travelling from the first layer to the last
        const phase = ((t * 1.1 - n.layer * 0.35) % 2.2 + 2.2) % 2.2;
        const on = wave > 0 && phase < 0.45 && (i * 7) % 3 !== 0;
        return (
          <group key={i} position={[n.x, n.y, n.z]}>
            <mesh geometry={sphere}>
              <meshToonMaterial color={on ? "#ff8c42" : n.layer === 0 || n.layer === LAYERS.length - 1 ? "#a8e6cf" : "#0b6e6e"} />
            </mesh>
            <mesh geometry={outline}>
              <meshBasicMaterial color="#14151a" side={THREE.BackSide} />
            </mesh>
          </group>
        );
      })}
    </ThreeCanvas>
  );
};

/* points the camera at a moving target every frame */
import { useThree } from "@react-three/fiber";
const CameraAim: React.FC<{ x: number; y: number; z: number; pos: [number, number, number] }> = ({ x, y, z, pos }) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(x, y, z);
  return null;
};
