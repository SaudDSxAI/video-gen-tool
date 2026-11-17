import React, { useMemo } from "react";
import * as THREE from "three";
import { Cam, Env } from "../ha/CamEnv";
import { WoodBoard } from "../ha/Appliances3D";
import { Esp32Dev3D, L298N3D, MotorRig3D, Supply3D, Breadboard3D, AX, BBH, BBW, BBD } from "./Parts3D";
import { SLAB, MOTOR, SUPPLY, L298, BB, ESP, WIRES, WireDef, End, V } from "./layout";
import { HOOK_END, LAND, RUN0 } from "./timeline";
import { prog, eo, clamp } from "./common";

const vec = (p: V) => new THREE.Vector3(...p);
const OFF = { f: 8, m: 8, s: 4 };
const start = (e: End): V => [e.p[0] + e.dir[0] * OFF[e.kind], e.p[1] + e.dir[1] * OFF[e.kind], e.p[2] + e.dir[2] * OFF[e.kind]];
const lead = (e: End): V => { const s = start(e); return [s[0] + e.dir[0] * 4, s[1] + e.dir[1] * 4, s[2] + e.dir[2] * 4]; };
const SEG = 160, RAD = 8;
const Plug: React.FC<{ e: End; color: string; r: number }> = ({ e, color, r }) => {
  const d = vec(e.dir).normalize(); const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), [e]);
  if (e.kind === "s") {
    const c = new THREE.Vector3(...e.p).add(d.clone().multiplyScalar(2.0));
    return (<group><mesh position={c} quaternion={q}><cylinderGeometry args={[r * 0.55, r * 0.55, 4.4, 12]} /><meshStandardMaterial color="#C98A4B" metalness={0.8} roughness={0.35} /></mesh>
      <mesh position={new THREE.Vector3(...e.p).add(d.clone().multiplyScalar(5.0))} quaternion={q}><cylinderGeometry args={[r * 1.05, r * 1.05, 3.2, 12]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh></group>);
  }
  const c = new THREE.Vector3(...e.p).add(d.clone().multiplyScalar(e.kind === "m" ? 3.6 : 4.0));
  return (<group><mesh position={c} quaternion={q}><boxGeometry args={[2.6, e.kind === "m" ? 7.2 : 8, 2.6]} /><meshStandardMaterial color="#17181B" roughness={0.5} metalness={0.1} /></mesh>
    <mesh position={new THREE.Vector3(...e.p).add(d.clone().multiplyScalar(e.kind === "m" ? 7.4 : 8.2))} quaternion={q}><cylinderGeometry args={[r * 1.0, r * 1.0, 0.9, 12]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh></group>);
};
export const wireCurve = (w: WireDef) => new THREE.CatmullRomCurve3([start(w.a), lead(w.a), ...w.mid.map(vec), lead(w.b), start(w.b)].map((v) => (v instanceof THREE.Vector3 ? v : vec(v as V))), false, "centripetal");
export const PulseDots: React.FC<{ id: string; t: number; t0: number; t1: number; period: number; travel: number; col: string }> = ({ id, t, t0, t1, period, travel, col }) => {
  const w = WIRES.find((x) => x.id === id)!; const c = useMemo(() => wireCurve(w), [w]);
  if (t < t0 || t > t1 + travel) return null;
  const dots: number[] = []; for (let k = 0; k < 400; k++) { const ts = t0 + k * period; if (ts > t1) break; const p = (t - ts) / travel; if (p > 0 && p < 1) dots.push(p); }
  return (<>{dots.map((p, i) => { const q = c.getPointAt(p); const lift = 1.6; return (<group key={i} position={[q.x, q.y + lift, q.z]}><mesh><sphereGeometry args={[1.6, 16, 16]} /><meshBasicMaterial color="#ffffff" /></mesh><mesh><sphereGeometry args={[3.1, 16, 16]} /><meshBasicMaterial color={col} transparent opacity={0.45} /></mesh></group>); })}</>);
};
export const WireMesh: React.FC<{ w: WireDef; p: number }> = ({ w, p }) => {
  const geo = useMemo(() => {
    const pts = [start(w.a), lead(w.a), ...w.mid.map(vec), lead(w.b), start(w.b)].map((v) => (v instanceof THREE.Vector3 ? v : vec(v as V)));
    const base = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const bbMin = (x: number, z: number) => { const dx = Math.max(Math.abs(x - BB.x) - BBW / 2, 0), dz = Math.max(Math.abs(z - BB.z) - BBD / 2, 0); const k = Math.max(0, 1 - Math.hypot(dx, dz) / 10); return k * (BBH + w.r + 0.8); };
    const dense = base.getPoints(300).map((v) => new THREE.Vector3(v.x, Math.max(v.y, w.r + 0.4, bbMin(v.x, v.z)), v.z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dense, false, "centripetal"), SEG, w.r, RAD);
  }, [w]);
  geo.setDrawRange(0, Math.floor(p * SEG) * RAD * 6);
  if (p <= 0) return null;
  return (<group><mesh geometry={geo}><meshStandardMaterial color={w.color} roughness={0.42} /></mesh><Plug e={w.a} color={w.color} r={w.r} />{p >= 0.995 && <Plug e={w.b} color={w.color} r={w.r} />}</group>);
};

const Shadow: React.FC<{ w: number; d: number; o: number }> = ({ w, d, o }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, []);
  return <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w * 1.4, d * 1.4]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} /></mesh>;
};
/* a part falls from above, bounces once; before the hook ends everything is simply "in place" */
const drop = (t: number, land: number) => {
  if (t < HOOK_END) return { y: 0, vis: true, o: 1 };
  const dur = 0.5; const p = prog(t, land - dur, land); const vis = t > land - dur - 0.02; const since = Math.max(0, t - land);
  const bounce = t > land ? 2.4 * Math.exp(-since * 9) * Math.abs(Math.sin(since * 20)) : 0;
  return { y: vis ? 140 * (1 - p * p) + bounce : 500, vis, o: clamp(p * 1.4) };
};

export const Rig: React.FC<{ t: number; ang: number; cam: { p: V; l: V }; shield?: number; glow?: number; dots?: [number, number, number, number] }> = ({ t, ang, cam, shield = 1, glow = 0, dots }) => {
  const dm = drop(t, LAND.motor), ds = drop(t, LAND.supply), dl = drop(t, LAND.l298), db = drop(t, LAND.bb), de = drop(t, LAND.esp);
  const mag = ang * 5.2;
  const built = t < HOOK_END;
  const usb = useMemo(() => { const c = new THREE.CatmullRomCurve3([vec([ESP.x + 33, ESP.y + 3.4, ESP.z]), vec([ESP.x + 48, 13.4, ESP.z + 1]), vec([ESP.x + 66, 12.8, ESP.z + 3]), vec([86, 11.4, 46]), vec([97, 5.5, 53]), vec([112, 2.4, 62]), vec([140, 2.4, 72]), vec([172, 2.6, 78])]); return new THREE.TubeGeometry(c, 60, 1.9, 10); }, []);
  const usbOn = built || t > LAND.esp + 0.5;
  return (
    <>
      <Cam p={cam.p} l={cam.l} />
      <Env intensity={0.55} />
      <ambientLight intensity={0.16} />
      <directionalLight position={[-160, 520, 240]} intensity={1.7} />
      <directionalLight position={[220, 300, -200]} intensity={0.5} color="#dfe8ff" />
      <group position={[0, 0, SLAB.cz]}><WoodBoard w={SLAB.w} d={SLAB.d} /></group>
      {dm.vis && <group position={[MOTOR.x, AX + dm.y, MOTOR.z]}><MotorRig3D spin={ang} magnet={mag} /></group>}
      {ds.vis && <group position={[SUPPLY.x, ds.y, SUPPLY.z]}><Supply3D sw={t < HOOK_END ? 1 : eo(prog(t, RUN0 - 0.25, RUN0 - 0.02))} /></group>}
      {dl.vis && <group position={[L298.x, dl.y, L298.z]}>
        {[[-19.6, -19.6], [19.6, -19.6], [-19.6, 19.6], [19.6, 19.6]].map(([x, z], i) => <mesh key={i} position={[x, L298.y / 2, z]}><cylinderGeometry args={[2.2, 2.2, L298.y, 6]} /><meshStandardMaterial color="#C9A24A" metalness={0.85} roughness={0.35} /></mesh>)}
        <group position={[0, L298.y, 0]}><L298N3D /></group></group>}
      {db.vis && <group position={[BB.x, db.y, BB.z]}><Breadboard3D /></group>}
      {de.vis && <group position={[ESP.x, ESP.y + de.y, ESP.z]} rotation={[0, Math.PI / 2, 0]}><Esp32Dev3D shield={shield} glow={glow} /></group>}
      {usbOn && <><mesh geometry={usb}><meshStandardMaterial color="#141518" roughness={0.6} /></mesh>
        <mesh position={[ESP.x + 28.2, ESP.y + 3.4, ESP.z]}><boxGeometry args={[11, 4.2, 8.4]} /><meshStandardMaterial color="#17181B" roughness={0.45} /></mesh>
        <mesh position={[ESP.x + 33.6, ESP.y + 3.4, ESP.z]}><boxGeometry args={[2.2, 2.6, 6.6]} /><meshStandardMaterial color="#C8CCD2" metalness={0.9} roughness={0.28} /></mesh></>}
      {dots && <PulseDots id="ea" t={t} t0={dots[0]} t1={dots[1]} period={dots[2]} travel={dots[3]} col="#F2C230" />}
      {WIRES.map((w) => { const p = built ? 1 : eo(prog(t, w.t0, w.t1)); return <WireMesh key={w.id} w={w} p={p} />; })}
    </>
  );
};
