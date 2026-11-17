import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Pal } from "./palettes";
import { Robot } from "./Robot";
import { Room, RS, RoomPos } from "./Room";
import { W, H } from "./common";

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number };
export type HeroState = {
  kind: "hero"; stage: "plain" | "lidar" | "bump" | "cliff" | "wall"; cam: Cam; pos: V3; rotY: number; xray: number; focus: string | null;
  cliffBeam?: number; alert?: number; wallBeam?: number; bumpPush?: number; wheelRot?: number; pulse?: number; blockZ?: number;
};
export type RoomState = { kind: "room"; cam: Cam; pos: RoomPos; u: number; rays: boolean; mapReveal: number; clean: boolean; rings: number; trail: boolean; wheelRot?: number };
export type SceneState = HeroState | RoomState;

export const CamRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  React.useLayoutEffect(() => { camera.position.set(...cam.pos); (camera as THREE.PerspectiveCamera).fov = cam.fov; camera.lookAt(...cam.look); camera.updateProjectionMatrix(); });
  return null;
};
export const Env: React.FC<{ i: number; bg: string }> = ({ i, bg }) => {
  const { gl, scene } = useThree();
  React.useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = i; scene.background = new THREE.Color(bg); }, [gl, scene, i, bg]);
  return null;
};

export const Stage: React.FC<{ pal: Pal; S: SceneState; t: number }> = ({ pal, S, t }) => {
  const rp = (xray: number, focus: string | null, extra: object = {}) => ({
    xray, focus, accent: pal.accent, hi: pal.hi, board: pal.board, spin: t * 9, wheelRot: t * 3, brushRot: t * 14, fanRot: t * 26, pulse: t, ...extra,
  });
  const c = S.cam;
  return (
    <ThreeCanvas width={W} height={H} camera={{ fov: 50, position: [0, 6, 9], near: 0.1, far: 300 }} gl={{ antialias: true }}>
      <Env i={pal.envI} bg={pal.bg} />
      <CamRig cam={c} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 12, 6]} intensity={2.0} />
      <pointLight position={[-6, 4, -4]} intensity={30} color={pal.hi} />
      <pointLight position={[7, 3, 5]} intensity={22} color={pal.accent} />
      {S.kind === "room" ? (
        <Room pal={pal} u={S.u} sweep={t * 9} showRays={S.rays} mapReveal={S.mapReveal} showClean={S.clean} pos={S.pos} ringT={S.rings > 0 ? t : -1} trail={S.trail}
          robot={<Robot {...rp(0, null, { wheelRot: S.wheelRot ?? t * 3 })} scale={RS} />} />
      ) : (
        <HeroWorld pal={pal} S={S} rp={rp} t={t} />
      )}
    </ThreeCanvas>
  );
};

const HeroWorld: React.FC<{ pal: Pal; S: HeroState; rp: (x: number, f: string | null, e?: object) => any; t: number }> = ({ pal, S, rp, t }) => {
  const mat = (c: string, r = 0.6) => <meshStandardMaterial color={c} roughness={r} />;
  const pulse = S.pulse ?? -1;
  return (
    <group>
      {S.stage !== "cliff" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[S.stage === "lidar" ? 3 : 0, -0.01, 0]}><circleGeometry args={[S.stage === "lidar" ? 20 : 15, 64]} />{mat(pal.floor, 0.55)}</mesh>
          {Array.from({ length: 15 }, (_, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[S.stage === "lidar" ? 3 : 0, 0.002, -7 + i]}><planeGeometry args={[40, 0.05]} /><meshBasicMaterial color={pal.floorLine} /></mesh>
          ))}
        </>
      )}
      {S.stage === "lidar" && (
        <>
          <mesh position={[7.2, 1.3, -0.2]}><boxGeometry args={[0.5, 2.6, 4.5]} />{mat(pal.wall, 0.7)}</mesh>
          <mesh position={[6.9, 1.3, -0.2]}><boxGeometry args={[0.04, 2.4, 4.3]} /><meshBasicMaterial color={pal.floorLine} /></mesh>
          {pulse >= 0 && (() => {
            const p = pulse <= 1 ? pulse : 2 - pulse; const x = 0.55 + p * 6.2;
            return (
              <group>
                <mesh position={[x, 1.1, -0.2]}><sphereGeometry args={[0.2, 16, 12]} /><meshBasicMaterial color={pulse <= 1 ? pal.accent : pal.hi} /></mesh>
                <mesh position={[(0.55 + x) / 2, 1.1, -0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, Math.max(0.01, x - 0.55), 8]} /><meshBasicMaterial color={pulse <= 1 ? pal.accent : pal.hi} transparent opacity={0.55} /></mesh>
                {Math.abs(pulse - 1) < 0.12 && <mesh position={[6.9, 1.1, -0.2]} rotation={[0, Math.PI / 2, 0]}><ringGeometry args={[0.15, 0.55, 32]} /><meshBasicMaterial color={pal.hi} transparent opacity={0.8} side={THREE.DoubleSide} /></mesh>}
              </group>
            );
          })()}
        </>
      )}
      {S.stage === "bump" && (
        <mesh position={[0, 0.9, S.blockZ ?? 3.9]}><boxGeometry args={[3.2, 1.8, 0.7]} />{mat(pal.sofa, 0.6)}</mesh>
      )}
      {S.stage === "cliff" && (
        <group>
          <mesh position={[0, -0.15, -6.5]}><boxGeometry args={[24, 0.3, 18]} />{mat(pal.floor, 0.6)}</mesh>
          {[0, 1, 2, 3].map((i) => (
            <group key={i}>
              <mesh position={[0, -0.9 - i * 0.9, 2.5 + i * 2.6 + 1.3]}><boxGeometry args={[24, 0.3, 2.6]} />{mat(i % 2 ? pal.floorLine : pal.floor, 0.6)}</mesh>
              <mesh position={[0, -0.55 - i * 0.9, 2.5 + i * 2.6]}><boxGeometry args={[24, 0.9, 0.05]} /><meshStandardMaterial color={pal.shelf} roughness={0.8} /></mesh>
            </group>
          ))}
        </group>
      )}
      {S.stage === "wall" && (
        <>
          <mesh position={[3.4, 0.4, 0]}><boxGeometry args={[0.4, 0.8, 20]} />{mat(pal.wall, 0.7)}</mesh>
          <mesh position={[3.18, 0.05, 0]}><boxGeometry args={[0.05, 0.1, 20]} />{mat(pal.shelf, 0.6)}</mesh>
        </>
      )}
      {S.stage !== "cliff" && <mesh position={[S.pos[0], 0.012, S.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.3, 40]} /><meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} /></mesh>}
      <group position={S.pos} rotation={[0, S.rotY, 0]}>
        <Robot {...rp(S.xray, S.focus, { cliffBeam: S.cliffBeam ?? 0, alert: S.alert ?? 0, wallBeam: S.wallBeam ?? 0, bumpPush: S.bumpPush ?? 0, wheelRot: S.wheelRot ?? t * 3 })} />
      </group>
    </group>
  );
};
