import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Auger, A, Cam, Env, woodTex } from "./Auger";

/* ===== Part 3: NEMA 17 motor + coupler + wood mount. Part 4: discharge dish. units mm, y UP, axis = x ===== */
/* Verified (datasheets): NEMA 17 face 42.3 sq, 4xM3 on 31 mm, pilot 22, shaft 5 mm, exposed shaft ~24, 17HS4401 body 40 mm.
   Design choices: plate thickness 10, coupler 19 x 24, dish size. */
export const M = {
  FACE_X: -70,            // motor front face (touches the back of the mount plate)
  BODY_L: 40, FACE: 42.3, HOLES: 31, PILOT: 22, SHAFT_D: 5, SHAFT_L: 24,
  PLATE_X0: -70, PLATE_T: 10, PLATE_W: 64, PLATE_H: 73,
  CPL_X0: -58, CPL_L: 24, CPL_D: 19,
  DISH_X: 190, DISH_R: 52, DISH_H: 14,
};

const Plate: React.FC = () => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape(); const w = M.PLATE_W / 2;
    sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, M.PLATE_H); sh.lineTo(-w, M.PLATE_H); sh.lineTo(-w, 0);
    const h = new THREE.Path(); h.absarc(0, A.YC, M.PILOT / 2 + 0.3, 0, Math.PI * 2, true); sh.holes.push(h);
    return new THREE.ExtrudeGeometry(sh, { depth: M.PLATE_T, bevelEnabled: false, curveSegments: 48 });
  }, []);
  const tex = useMemo(() => { const t = woodTex(); t.repeat.set(1 / 90, 1 / 90); return t; }, []);
  // extrude axis z -> x : rotate +90 deg about y (shape x -> -z, symmetric)
  return <mesh geometry={geo} position={[M.PLATE_X0, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow><meshStandardMaterial map={tex} roughness={0.6} /></mesh>;
};

export const Motor: React.FC<{ angle?: number }> = ({ angle = 0 }) => {
  const body = useMemo(() => new RoundedBoxGeometry(M.BODY_L - 12, M.FACE, M.FACE, 3, 2), []);
  const cap = useMemo(() => new RoundedBoxGeometry(6, M.FACE, M.FACE, 3, 2), []);
  const alu = <meshStandardMaterial color="#b9bec5" metalness={1} roughness={0.35} />;
  const dark = <meshStandardMaterial color="#1b1c1f" metalness={0.5} roughness={0.55} />;
  const steel = <meshStandardMaterial color="#c9ced4" metalness={1} roughness={0.28} />;
  const x0 = M.FACE_X, h = M.HOLES / 2;
  return (
    <group>
      {/* mount plate with the 22 mm pilot hole */}
      <Plate />
      {/* riser block under the motor body */}
      <mesh position={[x0 - M.BODY_L / 2, (A.YC - M.FACE / 2) / 2, 0]} castShadow receiveShadow><boxGeometry args={[M.BODY_L - 2, A.YC - M.FACE / 2, 40]} /><meshStandardMaterial color="#B98A52" roughness={0.65} /></mesh>
      {/* motor: front cap, dark stack, back cap (aluminium) */}
      <group position={[0, A.YC, 0]}>
        <mesh geometry={cap} position={[x0 - 3, 0, 0]} castShadow>{alu}</mesh>
        <mesh geometry={body} position={[x0 - 6 - 14, 0, 0]} castShadow>{dark}</mesh>
        <mesh geometry={cap} position={[x0 - M.BODY_L + 3, 0, 0]} castShadow>{alu}</mesh>
        {/* pilot boss goes through the plate */}
        <mesh position={[x0 + 1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>{<cylinderGeometry args={[M.PILOT / 2, M.PILOT / 2, 2, 48]} />}{alu}</mesh>
        {/* four M3 screws, heads on the front of the plate */}
        {[[-h, -h], [-h, h], [h, -h], [h, h]].map(([y, z], n) => (
          <mesh key={n} position={[M.PLATE_X0 + M.PLATE_T + 1.25, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[2.75, 2.75, 2.5, 24]} />{steel}</mesh>
        ))}
        {/* spinning part: motor shaft (24 mm), coupler 19 x 24 with two grub screws */}
        <group rotation={[angle, 0, 0]}>
          <mesh position={[x0 + M.SHAFT_L / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[M.SHAFT_D / 2, M.SHAFT_D / 2, M.SHAFT_L, 32]} />{steel}</mesh>
          <mesh position={[M.CPL_X0 + M.CPL_L / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[M.CPL_D / 2, M.CPL_D / 2, M.CPL_L, 48]} /><meshStandardMaterial color="#aab0b8" metalness={1} roughness={0.3} /></mesh>
          {[M.CPL_X0 + 6, M.CPL_X0 + M.CPL_L - 6].map((x, n) => (
            <mesh key={n} position={[x, M.CPL_D / 2 + 0.6, 0]} castShadow><cylinderGeometry args={[2.2, 2.2, 1.4, 20]} /><meshStandardMaterial color="#25272b" metalness={0.8} roughness={0.4} /></mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/* Part 4: shallow round dish (lathe profile) that catches the grain at the open tube end */
export const Dish: React.FC = () => {
  const geo = useMemo(() => {
    const R = M.DISH_R, H = M.DISH_H, pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(0.01, 3));
    pts.push(new THREE.Vector2(R - 8, 3));
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push(new THREE.Vector2(R - 8 + 8 * Math.sin(a), 3 + (H - 3) * (1 - Math.cos(a)) * 1)); }
    pts.push(new THREE.Vector2(R, H + 1)); pts.push(new THREE.Vector2(R - 2, H + 1)); pts.push(new THREE.Vector2(R - 2, H - 1));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  return <mesh geometry={geo} position={[M.DISH_X, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#7f98a8" roughness={0.45} metalness={0.05} side={THREE.DoubleSide} /></mesh>;
};

export const Drive: React.FC<{ angle?: number }> = ({ angle = 0 }) => (<group><Auger angle={angle} /><Motor angle={angle} /><Dish /></group>);

export const DCAMS = [
  { p: [-120, 125, 270] as [number, number, number], l: [-62, 38, 0] as [number, number, number], fov: 40 },   // drive end: motor + coupler + plate
  { p: [640, 380, 470] as [number, number, number], l: [85, 20, 0] as [number, number, number], fov: 38 },    // all parts so far
  { p: [330, 140, 190] as [number, number, number], l: [150, 14, 0] as [number, number, number], fov: 30 },   // tube end + dish
];
export const DriveStill: React.FC = () => {
  const f = useCurrentFrame(); const c = DCAMS[Math.min(f, DCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[300, 700, 450]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-300} shadow-camera-right={300} shadow-camera-top={300} shadow-camera-bottom={-300} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -12.5, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Drive angle={0.4} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
