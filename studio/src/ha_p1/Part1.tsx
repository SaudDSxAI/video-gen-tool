import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env } from "../ha/CamEnv";
import { Arduino3D } from "../ha/Arduino3D";
import { Relay3D, MQ2_3D, DHT22_3D, BH1750_3D } from "../ha/Others3D";
import { WoodBoard, WOOD_T } from "../ha/Appliances3D";
import { W, H, FPS, TOTAL, BG, FONT, HF, MF, loadFonts, prog, eo, eb, mix, clamp } from "./common";

const FOV = 26;
/* ---- timeline (seconds) ---- */
const T_BOARD = 0.0;      // slab slides in
const T_TITLE = 0.5;      // title text
type P = { id: string; land: number; pos: [number, number]; lab: [number, number]; title: string; sub: string; col: string };
const PARTS: P[] = [
  { id: "ard", land: 3.8, pos: [-50, -96], lab: [-50, -50], title: "ARDUINO UNO R4 WiFi", sub: "the brain", col: "#2F7BFF" },
  { id: "relay", land: 5.7, pos: [0, 96], lab: [44, 50], title: "8-CHANNEL RELAY", sub: "the switches", col: "#33C2FF" },
  { id: "mq2", land: 7.6, pos: [58, -96], lab: [58, -62], title: "MQ-2", sub: "senses smoke", col: "#FF5A3C" },
  { id: "dht", land: 9.0, pos: [-50, -6], lab: [-58, 38], title: "DHT22", sub: "temperature + humidity", col: "#FFB02E" },
  { id: "bh", land: 10.4, pos: [58, -6], lab: [58, 16], title: "BH1750", sub: "senses light", col: "#F4E04D" },
];
const SLAB = { w: 214, d: 252 };

/* camera: slow push-in, then a small pull-back */
const camAt = (t: number) => {
  const a = eo(prog(t, 0, 3.8)), b = eo(prog(t, 11.2, 15.5));
  const p: [number, number, number] = [mix(mix(60, 0, a), 0, b), mix(mix(800, 860, a), 890, b), mix(mix(300, 240, a), 240, b)];
  const l: [number, number, number] = [0, 0, 6];
  return { p, l };
};
const project = (cam: { p: [number, number, number]; l: [number, number, number] }, v: THREE.Vector3) => {
  const c = new THREE.PerspectiveCamera(FOV, W / H, 1, 3000);
  c.position.set(...cam.p); c.lookAt(...cam.l); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const q = v.clone().project(c); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H] as const;
};

const dropState = (t: number, land: number) => {
  const dur = 0.62; const p = prog(t, land - dur, land);
  const visible = t > land - dur - 0.02;
  const fall = 1 - p * p;
  const since = Math.max(0, t - land);
  const bounce = t > land ? 3.2 * Math.exp(-since * 9) * Math.abs(Math.sin(since * 20)) : 0;
  const y = visible ? 150 * fall + bounce : 400;
  return { y, p, visible, tilt: 0.35 * (1 - p), yaw: 0.5 * (1 - p), land: t >= land };
};

const Shadow: React.FC<{ w: number; d: number; s: number; o: number }> = ({ w, d, s, o }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.6)"); gr.addColorStop(0.65, "rgba(0,0,0,0.28)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, []);
  return (<mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s, 1]}><planeGeometry args={[w * 1.5, d * 1.6]} /><meshBasicMaterial map={tex} transparent opacity={0.75 * o} depthWrite={false} /></mesh>);
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const bp = eo(prog(t, T_BOARD, 1.1));
  const parts: Record<string, React.ReactNode> = {
    ard: <Arduino3D />, relay: <Relay3D />, mq2: <MQ2_3D />, dht: <DHT22_3D />, bh: <BH1750_3D />,
  };
  const size: Record<string, [number, number]> = { ard: [69, 54], relay: [138, 58], mq2: [44, 20], dht: [16, 44], bh: [14, 19] };
  return (
    <>
      <Env intensity={0.1} />
      <ambientLight intensity={0.34} />
      <directionalLight position={[-90, 220, 120]} intensity={2.1} />
      <directionalLight position={[110, 80, -60]} intensity={0.6} />
      <group position={[0, mix(-60, 0, bp), 0]} rotation={[0, mix(0.35, 0, bp), 0]} scale={mix(0.88, 1, bp)} visible={t > 0.01}>
        <mesh position={[0, -WOOD_T - 2, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[SLAB.w * 1.9, SLAB.d * 1.7]} /><meshBasicMaterial color="#000" transparent opacity={0.0} /></mesh>
        <WoodBoard w={SLAB.w} d={SLAB.d} />
        {PARTS.map((P) => {
          const s = dropState(t, P.land);
          const [sw, sd] = size[P.id];
          return (
            <group key={P.id} position={[P.pos[0], 0, P.pos[1]]}>
              {s.visible && <group position={[0, 0, 0]}><Shadow w={sw} d={sd} s={mix(1.9, 1, s.p)} o={s.p * s.p} /></group>}
              <group position={[0, s.y, 0]} rotation={[s.tilt, s.yaw, 0]} visible={s.visible}>{parts[P.id]}</group>
            </group>
          );
        })}
      </group>
    </>
  );
};

const Label: React.FC<{ x: number; y: number; t: number; at: number; title: string; sub: string; col: string; }> = ({ x, y, t, at, title, sub, col }) => {
  const p = eb(prog(t, at, at + 0.3)); const out = 1 - prog(t, 11.4, 11.9);
  if (p <= 0 || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * p})`, opacity: Math.min(1, p) * out }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, whiteSpace: "nowrap", background: "rgba(14,16,20,0.86)", borderRadius: 22, padding: "14px 26px 14px 18px", boxShadow: "0 8px 30px rgba(0,0,0,0.45)", borderLeft: `8px solid ${col}` }}>
        <div>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 46, letterSpacing: 1, color: "#fff", lineHeight: 1 }}>{title}</div>
          <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 28, color: "#C9CCD2", marginTop: 6 }}>{sub}</div>
        </div>
      </div>
    </div>
  );
};

const SFX: { at: number; name: string; vol: number }[] = [
  { at: 0.0, name: "swish_fast_1", vol: 0.35 },
  { at: 0.55, name: "ui_pop_1", vol: 0.45 },
  ...PARTS.flatMap((P, i) => [
    { at: P.land - 0.62, name: "swish_fast_3", vol: 0.28 },
    { at: P.land - 0.05, name: i === 1 ? "impact_soft_1" : "lock_snap_1", vol: i === 1 ? 0.6 : 0.5 },
  ]),
  { at: 11.6, name: "reveal_shimmer_1", vol: 0.3 },
  { at: 11.85, name: "ui_confirm_3", vol: 0.4 },
];

export const Part1: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(); const t = frame / FPS;
  const cam = camAt(t);
  const title = eb(prog(t, T_TITLE, T_TITLE + 0.45));
  const titleUp = 1 - prog(t, 11.4, 11.9);
  const endP = eb(prog(t, 11.9, 12.4));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, #1C2027 0%, ${BG} 70%)` }}>
      <ThreeCanvas width={W} height={H} camera={{ fov: FOV, near: 1, far: 3000, position: cam.p }}>
        <Cam p={cam.p} l={cam.l} />
        <Scene t={t} />
      </ThreeCanvas>
      {/* labels follow the parts */}
      {PARTS.map((P) => {
        const [sx, sy] = project(cam, new THREE.Vector3(P.lab[0], 0, P.lab[1]));
        return <Label key={P.id} x={sx} y={sy} t={t} at={P.land + 0.1} title={P.title} sub={P.sub} col={P.col} />;
      })}
      {/* title */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", opacity: Math.min(1, title) * titleUp, transform: `translateY(${(1 - title) * 40}px)` }}>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 118, color: "#fff", letterSpacing: 2, lineHeight: 0.95 }}>HOME AUTOMATION</div>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 82, color: "#FF8A1F", letterSpacing: 3, lineHeight: 1.05, marginTop: 8 }}>+ DANGER ALERT SYSTEM</div>
      </div>
      {/* end text */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 185, textAlign: "center", opacity: Math.min(1, endP), transform: `scale(${0.9 + 0.1 * Math.min(1, endP)})` }}>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 84, color: "#fff", letterSpacing: 2 }}>5 PARTS. <span style={{ color: "#FF8A1F" }}>ONE BOARD.</span></div>
      </div>
      {/* sound */}
      <Audio src={staticFile("ha3d/music.mp3")} volume={(f) => 0.17 * interpolate(f, [0, 20, TOTAL - 45, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {SFX.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={Math.round(1.2 * FPS)}>
          <Audio src={staticFile(`ha3d/sfx/${s.name}.wav`)} volume={(f) => s.vol * interpolate(f, [0, 24, 35], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
