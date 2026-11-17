import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { WPal } from "../wr/palettes";
import { WeedRobot, Jet, NOZ } from "../wr/WeedRobot";
import { Field, Weed, FIELD, nozzleWork, pathAt, weedRosette } from "./Field";
import { W, H } from "./common";

type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number };
export type Pose = { x: number; z: number; h: number; pitch?: number; roll?: number };
export type SceneState = {
  cam: Cam; field: "main" | "demo" | "macro";
  dist: number; pose?: Pose; hide?: boolean;
  xray?: number; focus?: string | null; ghost?: number; boomY?: number; camBeam?: number; ledFlash?: number; dataPulse?: number;
  work?: boolean; aimDemo?: number; sprayOff?: boolean;
  marks?: number; markAll?: number; markFn?: (i: number) => number; markCol?: (i: number) => string;
  showPath?: number; wash?: number;
  fx?: { sun?: number; gps?: number; lidar?: number; radar?: number; person?: V3; personRy?: number; walk?: number; rock?: V3; heat?: number };
  boundary?: number; sign?: number;
  macro?: { wilt: number; spray: number };
};

export const CamRig: React.FC<{ cam: Cam }> = ({ cam }) => {
  const { camera } = useThree();
  React.useLayoutEffect(() => { camera.position.set(...cam.pos); (camera as THREE.PerspectiveCamera).fov = cam.fov; camera.lookAt(...cam.look); camera.updateProjectionMatrix(); });
  return null;
};
const Env: React.FC<{ bg: string; fog: number }> = ({ bg, fog }) => {
  const { gl, scene } = useThree();
  React.useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = 0.75;
    scene.background = new THREE.Color(bg); scene.fog = fog > 0 ? new THREE.Fog(bg, fog, fog * 3) : null;
  }, [gl, scene, bg, fog]);
  return null;
};

/** a farmer, about 1.75 m tall (5.1 units): legs, shoes, belt, shirt, arms, hands, neck, head, hair, wide-brim hat. Walks when `walk` is on. */
const Person: React.FC<{ pos: V3; heat: number; t: number; ry: number; walk?: number }> = ({ pos, heat, t, ry, walk = 1 }) => {
  const sw = Math.sin(t * 5.2) * 0.5 * walk; const h = heat; const em = (b: number) => ({ emissive: "#FF7A1A", emissiveIntensity: b * h });
  return (
    <group position={[pos[0], 0, pos[2]]} rotation={[0, ry, 0]}>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.24, 2.5, 0]} rotation={[sd * sw, 0, 0]}>
          <mesh position={[0, -0.62, 0]}><capsuleGeometry args={[0.2, 0.95, 4, 12]} /><meshStandardMaterial color="#2E3B4E" roughness={0.9} {...em(0.3)} /></mesh>
          <mesh position={[0, -1.7, 0.02]}><capsuleGeometry args={[0.16, 0.95, 4, 12]} /><meshStandardMaterial color="#2E3B4E" roughness={0.9} {...em(0.3)} /></mesh>
          <mesh position={[0, -2.42, 0.14]}><boxGeometry args={[0.3, 0.2, 0.62]} /><meshStandardMaterial color="#3a2a1c" roughness={0.8} /></mesh>
        </group>
      ))}
      <mesh position={[0, 2.55, 0]}><cylinderGeometry args={[0.44, 0.44, 0.09, 20]} /><meshStandardMaterial color="#20150d" roughness={0.6} /></mesh>
      <mesh position={[0, 3.35, 0]} scale={[1.25, 1, 0.78]}><capsuleGeometry args={[0.46, 0.8, 6, 16]} /><meshStandardMaterial color="#B84A25" roughness={0.85} {...em(0.45)} /></mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.74, 4.05, 0]} rotation={[-sd * sw * 1.0, 0, sd * 0.06]}>
          <mesh position={[0, -0.42, 0]}><capsuleGeometry args={[0.14, 0.62, 4, 10]} /><meshStandardMaterial color="#B84A25" roughness={0.85} {...em(0.4)} /></mesh>
          <mesh position={[0, -1.2, 0.04]}><capsuleGeometry args={[0.115, 0.6, 4, 10]} /><meshStandardMaterial color="#D9A27A" roughness={0.7} {...em(0.7)} /></mesh>
          <mesh position={[0, -1.72, 0.06]}><sphereGeometry args={[0.13, 12, 10]} /><meshStandardMaterial color="#D9A27A" roughness={0.7} {...em(0.7)} /></mesh>
        </group>
      ))}
      <mesh position={[0, 4.45, 0]}><cylinderGeometry args={[0.13, 0.15, 0.22, 12]} /><meshStandardMaterial color="#D9A27A" roughness={0.7} {...em(0.7)} /></mesh>
      <mesh position={[0, 4.82, 0]} scale={[0.92, 1.08, 1]}><sphereGeometry args={[0.33, 20, 16]} /><meshStandardMaterial color="#D9A27A" roughness={0.65} {...em(1.0)} /></mesh>
      <mesh position={[0, 4.92, -0.04]} scale={[0.95, 0.9, 1.0]}><sphereGeometry args={[0.345, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshStandardMaterial color="#2b1d12" roughness={0.9} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.12, 4.86, 0.3]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#1b1b1b" /></mesh>)}
      <mesh position={[0, 5.12, 0]}><cylinderGeometry args={[0.66, 0.66, 0.04, 28]} /><meshStandardMaterial color="#D8C38A" roughness={0.9} /></mesh>
      <mesh position={[0, 5.24, 0]}><cylinderGeometry args={[0.3, 0.34, 0.26, 20]} /><meshStandardMaterial color="#D8C38A" roughness={0.9} /></mesh>
      <mesh position={[0, 5.17, 0]}><cylinderGeometry args={[0.345, 0.345, 0.06, 20]} /><meshStandardMaterial color="#6b3d1e" roughness={0.8} /></mesh>
    </group>
  );
};

/** "This field is finished" sign planted in the field (just for the video) */
const Sign: React.FC<{ pos: V3; pop: number }> = ({ pos, pop }) => {
  const tex = React.useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d")!;
    x.fillStyle = "#F7F4E8"; x.fillRect(0, 0, 1024, 512); x.strokeStyle = "#2E8B3E"; x.lineWidth = 26; x.strokeRect(13, 13, 998, 486);
    x.fillStyle = "#1B3A22"; x.textAlign = "center"; x.font = "900 150px Arial, Helvetica, sans-serif"; x.fillText("THIS FIELD", 512, 190); x.fillText("IS FINISHED", 512, 350);
    x.fillStyle = "#2E8B3E"; x.beginPath(); x.arc(512, 440, 0, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
  const e = Math.min(1, pop); const sc = e <= 0 ? 0.0001 : (1 + 0.12 * Math.sin(Math.min(1, e) * Math.PI)) * e * 0.86;
  return (
    <group position={pos} scale={[sc, sc, sc]}>
      {[-1.5, 1.5].map((x) => <mesh key={x} position={[x, 1.4, 0]}><boxGeometry args={[0.2, 2.8, 0.2]} /><meshStandardMaterial color="#7a5232" roughness={0.9} /></mesh>)}
      <mesh position={[0, 3.2, 0.12]}><boxGeometry args={[4.4, 2.3, 0.14]} /><meshStandardMaterial color="#5a3c22" roughness={0.9} /></mesh>
      <mesh position={[0, 3.2, 0.2]}><planeGeometry args={[4.2, 2.1]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

/** sensor helpers drawn in the world around the robot */
const SensorFx: React.FC<{ pal: WPal; t: number; fx: NonNullable<SceneState["fx"]>; pose: Pose }> = ({ pal, t, fx, pose }) => {
  const rays = React.useRef<THREE.InstancedMesh>(null); const N = 48;
  const c = Math.cos(pose.h), s = Math.sin(pose.h);
  const W2 = (x: number, y: number, z: number): V3 => [pose.x + x * c + z * s, y, pose.z - x * s + z * c];
  React.useLayoutEffect(() => {
    if (!rays.current || !fx.lidar) return;
    const o = new THREE.Object3D(); const L0 = W2(0, 3.0, 1.92);
    const obs: { x: number; z: number; r: number }[] = [];
    if (fx.rock) obs.push({ x: fx.rock[0], z: fx.rock[2], r: 0.9 }); if (fx.person) obs.push({ x: fx.person[0], z: fx.person[2], r: 0.35 });
    for (let i = 0; i < N; i++) {
      const a = -1.5 + (3.0 * ((i + t * 9) % N)) / N; const dl = { x: Math.sin(a), z: Math.cos(a) };
      const dx = dl.x * c + dl.z * s, dz = -dl.x * s + dl.z * c; let r = 7.5;
      obs.forEach((b) => { const fx0 = L0[0] - b.x, fz = L0[2] - b.z; const B = fx0 * dx + fz * dz; const Cc = fx0 * fx0 + fz * fz - b.r * b.r; const D = B * B - Cc; if (D > 0) { const hit = -B - Math.sqrt(D); if (hit > 0 && hit < r) r = hit; } });
      const st = new THREE.Vector3(...L0), en = new THREE.Vector3(L0[0] + dx * r, 0.6, L0[2] + dz * r); const d = en.clone().sub(st);
      o.position.copy(st).add(en).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); rays.current!.setMatrixAt(i, o.matrix);
    }
    rays.current.instanceMatrix.needsUpdate = true;
  });
  const waves = [0, 0.25, 0.5, 0.75].map((k) => (t * 0.8 + k) % 1);
  const sats: V3[] = [[-5, 11, 3], [5.5, 12, 0], [0.5, 13, -6]];
  const top = new THREE.Vector3(...W2(0, 3.3, -1.65));
  return (
    <group>
      {fx.rock && <mesh position={[fx.rock[0], 0.35, fx.rock[2]]} rotation={[0.4, 0.6, 0]} scale={[0.8, 0.55, 0.75]}><dodecahedronGeometry args={[0.8, 1]} /><meshStandardMaterial color="#7E7A72" roughness={0.95} flatShading /></mesh>}
      {fx.person && <Person pos={fx.person} heat={fx.heat ?? 0} t={t} ry={fx.personRy ?? pose.h + Math.PI} walk={fx.walk ?? 1} />}
      {!!fx.lidar && <instancedMesh ref={rays} args={[undefined, undefined, N]} frustumCulled={false}><cylinderGeometry args={[0.01, 0.01, 1, 5]} /><meshBasicMaterial color="#FF3B3B" transparent opacity={0.7 * fx.lidar} depthWrite={false} /></instancedMesh>}
      {!!fx.radar && waves.map((p, k) => (
        <mesh key={k} position={W2(0, 1.72, 2.05)} rotation={[-Math.PI / 2, 0, pose.h]} scale={[0.4 + p * 8, 0.4 + p * 8, 1]}><ringGeometry args={[0.96, 1, 48, 1, Math.PI / 2 - 0.6, 1.2]} /><meshBasicMaterial color="#4DD2FF" transparent opacity={0.85 * (fx.radar ?? 0) * (1 - p)} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      ))}
      {!!fx.gps && sats.map((sp, k) => {
        const from = new THREE.Vector3(pose.x + sp[0], sp[1], pose.z + sp[2]); const d = top.clone().sub(from); const L = d.length();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <group key={k}>
            <group position={from.toArray() as V3} rotation={[0.3, k, 0.2]}><mesh><boxGeometry args={[0.9, 0.6, 0.6]} /><meshStandardMaterial color="#D5DCE4" metalness={0.8} roughness={0.3} /></mesh>{[-1, 1].map((sx) => <mesh key={sx} position={[sx * 1.2, 0, 0]}><boxGeometry args={[1.3, 0.04, 0.8]} /><meshStandardMaterial color="#17407F" metalness={0.5} roughness={0.3} /></mesh>)}<mesh position={[0, -0.4, 0]}><coneGeometry args={[0.2, 0.25, 12]} /><meshStandardMaterial color="#cfd5dc" metalness={0.9} /></mesh></group>
            <mesh position={from.clone().add(top).multiplyScalar(0.5).toArray() as V3} quaternion={q} scale={[1, L, 1]}><cylinderGeometry args={[0.02, 0.02, 1, 5]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.35 * (fx.gps ?? 0)} depthWrite={false} /></mesh>
            {[0, 0.33, 0.66].map((o2) => { const p = (t * 0.7 + k * 0.21 + o2) % 1; return <mesh key={o2} position={from.clone().lerp(top, p).toArray() as V3}><sphereGeometry args={[0.13, 10, 8]} /><meshBasicMaterial color={pal.accent} transparent opacity={(fx.gps ?? 0) * (p < 0.92 ? 1 : (1 - p) * 12)} /></mesh>; })}
          </group>
        );
      })}
      {!!fx.sun && (
        <group>
          <mesh position={W2(-9, 15, -8)}><sphereGeometry args={[1.6, 24, 16]} /><meshBasicMaterial color="#FFF1B0" /></mesh>
          <mesh position={W2(-9, 15, -8)}><sphereGeometry args={[2.6, 24, 16]} /><meshBasicMaterial color="#FFD25A" transparent opacity={0.3} depthWrite={false} /></mesh>
          {Array.from({ length: 30 }, (_, i) => { const p = (t * 0.5 + i / 30) % 1; const tx = (i % 6 - 2.5) * 0.5, tz = (Math.floor(i / 6) - 2) * 0.75; const pos = new THREE.Vector3(...W2(-9, 15, -8)).lerp(new THREE.Vector3(...W2(tx, 3.15, tz)), p); return <mesh key={i} position={pos.toArray() as V3}><sphereGeometry args={[0.08, 8, 6]} /><meshBasicMaterial color="#FFD25A" transparent opacity={(fx.sun ?? 0) * (p < 0.9 ? 1 : (1 - p) * 10)} /></mesh>; })}
        </group>
      )}
    </group>
  );
};

/** macro: one big dandelion; a nozzle above turns, fires one jet; the weed curls, browns, collapses */
const Macro: React.FC<{ pal: WPal; t: number; wilt: number; spray: number }> = ({ pal, t, wilt, spray }) => {
  const ros = React.useMemo(() => weedRosette(), []);
  const leafC = new THREE.Color(FIELD.weed).lerp(new THREE.Color(FIELD.dead), Math.min(1, wilt * 1.4));
  const flC = new THREE.Color(FIELD.flower).lerp(new THREE.Color("#8a8070"), Math.min(1, wilt * 1.2));
  const curl = 1 - 0.45 * wilt; const S = 4.2;
  const NZ: V3 = [0.9, 4.4, 1.8]; const dv = new THREE.Vector3(0, 0.25, 0).sub(new THREE.Vector3(...NZ)); const NQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dv.clone().normalize()); const NL = dv.length() / 3.2 - 0.06;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[30, 48]} /><meshStandardMaterial color={FIELD.soil} roughness={1} /></mesh>
      {Array.from({ length: 40 }, (_, i) => { const a = i * 2.4, r = 1.8 + (i % 7) * 0.5; return <mesh key={i} position={[Math.cos(a) * r, 0.05, Math.sin(a) * r - 1]} rotation={[0, a, 0]} scale={[1, 1.5 + (i % 3) * 0.4, 1]}><coneGeometry args={[0.05, 1.2, 4]} /><meshStandardMaterial color={FIELD.crop} roughness={0.8} /></mesh>; })}
      <group scale={[S * curl, S * (1 + 1.4 * wilt), S * curl]} rotation={[0, 0.5 + wilt * 0.4, 0]}>
        <mesh geometry={ros}><meshStandardMaterial color={leafC} roughness={0.6} side={THREE.DoubleSide} /></mesh>
        <group rotation={[wilt * 1.2, 0, 0.1]}>
          <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.012, 0.014, 0.3, 6]} /><meshStandardMaterial color={leafC} /></mesh>
          <mesh position={[0, 0.3, 0]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.045, 12, 8]} /><meshStandardMaterial color={flC} emissive="#4a3800" emissiveIntensity={0.3 * (1 - wilt)} /></mesh>
        </group>
      </group>
      <group position={NZ} quaternion={NQ} scale={3.2}>
        <mesh position={[0, 0.16, 0]}><boxGeometry args={[0.14, 0.12, 0.2]} /><meshStandardMaterial color="#1d2329" metalness={0.4} roughness={0.4} /></mesh>
        <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.08, 0.07, 0.08]} /><meshStandardMaterial color="#2f3640" metalness={0.6} roughness={0.35} /></mesh>
        <mesh position={[0, 0.07, -0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 14]} /><meshStandardMaterial color="#B8733A" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[0, 0.0, 0]}><cylinderGeometry args={[0.022, 0.014, 0.07, 14]} /><meshStandardMaterial color="#D4A23A" metalness={0.95} roughness={0.22} /></mesh>
        <group position={[0, -0.04, 0]}><Jet t={t} L={NL} sp={spray} seed={2} /></group>
      </group>
    </group>
  );
};

export const WStage: React.FC<{ pal: WPal; S: SceneState; t: number; main: Weed[]; demo: Weed[] }> = ({ pal, S, t, main, demo }) => {
  const weeds = S.field === "demo" ? demo : main;
  const pose: Pose = S.pose ?? pathAt(S.dist);
  const boomY = S.boomY ?? 0.95;
  const wk = nozzleWork(weeds, S.dist, boomY, !!S.work && !S.pose && !S.sprayOff);
  let aim = wk.aim;
  if (S.aimDemo) aim = Array.from({ length: NOZ }, (_, i) => [Math.sin(t * 1.6 + i) * 1.4 * S.aimDemo!, (0.35 + 0.3 * Math.sin(t * 2.1 + i * 0.7)) * S.aimDemo!] as [number, number]);
  const marks = S.marks ?? 0;
  const mark = S.markFn ?? (S.markAll != null ? () => S.markAll! : (i: number) => Math.min(1, Math.max(0, marks - i)));
  return (
    <ThreeCanvas width={W} height={H} camera={{ fov: 40, position: [4, 3, 5], near: 0.03, far: 400 }} gl={{ antialias: true }}>
      <Env bg={FIELD.sky} fog={S.field === "macro" ? 0 : 60} />
      <CamRig cam={S.cam} />
      <hemisphereLight args={["#DDEBFF", "#5C4430", 0.9]} />
      <directionalLight position={[pose.x - 12, 22, pose.z - 8]} intensity={2.6} color="#FFF0D6" />
      <directionalLight position={[pose.x + 10, 8, pose.z + 12]} intensity={0.7} color="#CFE6FF" />
      {S.field !== "macro" && <Field pal={pal} seed={S.field === "main" ? 1 : 2} weeds={weeds} dist={S.dist} t={t} mark={mark} markCol={S.markCol} showPath={S.showPath} wash={S.wash} boundary={S.boundary ?? 0} />}
      {!!S.sign && <Sign pos={[3.0, 0, -11]} pop={S.sign} />}
      {S.field === "macro" && S.macro && <Macro pal={pal} t={t} wilt={S.macro.wilt} spray={S.macro.spray} />}
      {!S.hide && S.field !== "macro" && (
        <group position={[pose.x, 0, pose.z]} rotation={new THREE.Euler(pose.pitch ?? 0, pose.h, pose.roll ?? 0, "YXZ")}>
          <WeedRobot pal={pal} xray={S.xray ?? 0} focus={S.focus ?? null} ghost={S.ghost ?? 0} t={t} wheelRot={S.dist / 0.62} lidarSpin={t * 9} boomY={boomY}
            ledFlash={S.ledFlash ?? 0} camBeam={S.camBeam ?? 0} dataPulse={S.dataPulse ?? 0} aim={aim} spray={S.sprayOff ? new Array(NOZ).fill(0) : wk.spray} jetL={wk.jetL} />
        </group>
      )}
      {S.fx && S.field !== "macro" && <SensorFx pal={pal} t={t} fx={S.fx} pose={pose} />}
    </ThreeCanvas>
  );
};
