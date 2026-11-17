import React from "react";
import * as THREE from "three";

export type RobotProps = {
  xray: number; focus: string | null; accent: string; hi: string; board: string;
  spin?: number; wheelRot?: number; brushRot?: number; fanRot?: number; pulse?: number;
  cliffBeam?: number; alert?: number; wallBeam?: number; bumpPush?: number; scale?: number;
};

const Mat: React.FC<{ c: string; o?: number; m?: number; r?: number; em?: string; ei?: number; cc?: number; side?: THREE.Side }> = ({ c, o = 1, m = 0.2, r = 0.4, em, ei = 0, cc = 0, side }) => (
  <meshPhysicalMaterial color={c} transparent={o < 0.999} opacity={o} metalness={m} roughness={r} emissive={em ?? "#000000"} emissiveIntensity={ei}
    clearcoat={cc} clearcoatRoughness={0.18} depthWrite={o > 0.97} side={side} />
);

const R = 1.7;
const BLACK = "#0c0d10", DGRAY = "#1d2025", MGRAY = "#3a3f47", LGRAY = "#8d949e", RUBBER = "#141518", COPPER = "#B8733A", GOLD = "#E3B243";

/** deterministic pseudo random */
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const TRACES = Array.from({ length: 46 }, (_, i) => {
  const horiz = i % 2 === 0;
  return { x: (rnd(i) - 0.5) * 1.7, z: (rnd(i + 50) - 0.5) * 1.1, l: 0.15 + rnd(i + 99) * 0.5, h: horiz };
});
const CHIPS = [
  { x: 0.0, z: 0.05, w: 0.36, d: 0.36, h: 0.05, k: "mcu" }, { x: -0.55, z: 0.25, w: 0.24, d: 0.18, h: 0.04, k: "c" }, { x: 0.55, z: 0.3, w: 0.22, d: 0.22, h: 0.04, k: "c" },
  { x: -0.5, z: -0.35, w: 0.3, d: 0.2, h: 0.04, k: "c" }, { x: 0.45, z: -0.35, w: 0.16, d: 0.16, h: 0.04, k: "c" }, { x: 0.8, z: 0.0, w: 0.12, d: 0.28, h: 0.07, k: "con" },
  { x: -0.82, z: 0.0, w: 0.12, d: 0.28, h: 0.07, k: "con" }, { x: 0.15, z: -0.5, w: 0.2, d: 0.12, h: 0.04, k: "c" }, { x: -0.2, z: 0.45, w: 0.18, d: 0.12, h: 0.04, k: "c" },
];

export const Robot: React.FC<RobotProps> = ({ xray, focus, accent, hi, board, spin = 0, wheelRot = 0, brushRot = 0, fanRot = 0, pulse = 0, cliffBeam = 0, alert = 0, wallBeam = 0, bumpPush = 0, scale = 1 }) => {
  const inner = xray > 0.02;
  const dim = (k: string, base = 1) => (focus && focus !== k ? 0.2 : 1) * base;
  const glow = (k: string) => (focus === k ? 0.45 + 0.35 * Math.sin(pulse * 6) : 0);
  const iop = (k: string) => xray * dim(k);                // inner parts: visible only when opened
  const oop = (k: string) => (focus && focus !== k && xray > 0.05 ? 1 - 0.65 * xray : 1);
  const shellO = 1 - 0.92 * xray;

  const shellGeo = React.useMemo(() => {
    const p = [[0.0, 0.8], [0.7, 0.79], [1.2, 0.76], [1.52, 0.68], [1.67, 0.55], [1.7, 0.4], [1.7, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(p, 72);
  }, []);
  const cables = React.useMemo(() => {
    const mk = (pts: [number, number, number][]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 24, 0.018, 6, false);
    return [
      { g: mk([[0.1, 0.5, 0.2], [0.6, 0.45, 0.0], [0.7, 0.34, -0.05]]), c: "#E23B3B" },
      { g: mk([[0.0, 0.5, -0.3], [-0.2, 0.42, -0.8], [0, 0.34, -0.95]]), c: "#2A2A2A" },
      { g: mk([[-0.2, 0.5, 0.0], [-0.9, 0.45, 0.0], [-1.2, 0.38, 0.0]]), c: "#3B7BE2" },
      { g: mk([[0.2, 0.5, 0.0], [0.9, 0.45, 0.0], [1.2, 0.38, 0.0]]), c: "#E2C13B" },
      { g: mk([[0, 0.5, 0.35], [0, 0.4, 0.9], [0.0, 0.3, 1.3]]), c: "#2FB36A" },
    ];
  }, []);

  const wheel = (sx: number) => (
    <group position={[sx * 1.2, 0.42, 0]}>
      <group rotation={[wheelRot, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.42, 0.42, 0.3, 40]} /><Mat c={RUBBER} r={0.85} o={oop("wheels")} em={hi} ei={glow("wheels")} /></mesh>
        {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return (
          <mesh key={i} position={[0, Math.sin(a) * 0.425, Math.cos(a) * 0.425]} rotation={[-a + Math.PI / 2, 0, 0]}><boxGeometry args={[0.31, 0.03, 0.07]} /><Mat c="#26282c" r={0.9} o={oop("wheels")} /></mesh>
        ); })}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[sx * 0.16, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.02, 32]} /><Mat c={MGRAY} m={0.6} r={0.3} o={oop("wheels")} /></mesh>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[sx * 0.165, 0, 0]} rotation={[(i / 5) * Math.PI * 2, 0, 0]}><boxGeometry args={[0.02, 0.4, 0.06]} /><Mat c={LGRAY} m={0.7} r={0.3} o={oop("wheels")} /></mesh>
        ))}
      </group>
      {inner && (
        <group visible={inner}>
          {/* wheel motor + gearbox */}
          <group position={[-sx * 0.5, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.42, 24]} /><Mat c="#9aa3ad" m={0.85} r={0.25} o={iop("wheelMotor")} em={hi} ei={glow("wheelMotor")} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.25, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.08, 24]} /><Mat c={COPPER} m={0.8} r={0.3} o={iop("wheelMotor")} em={hi} ei={glow("wheelMotor")} /></mesh>
            <mesh position={[sx * 0.2, 0, 0]}><boxGeometry args={[0.22, 0.3, 0.3]} /><Mat c="#2c3036" m={0.5} r={0.4} o={iop("wheelMotor")} /></mesh>
          </group>
          {/* encoder: slotted disc + optical fork */}
          <group position={[-sx * 0.2, 0, 0]}>
            <group rotation={[wheelRot, 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.24, 0.24, 0.015, 32]} /><Mat c="#cfd5dc" m={0.5} r={0.3} o={iop("encoder")} em={hi} ei={glow("encoder")} /></mesh>
              {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return (
                <mesh key={i} position={[0, Math.sin(a) * 0.19, Math.cos(a) * 0.19]} rotation={[-a, 0, 0]}><boxGeometry args={[0.02, 0.07, 0.035]} /><Mat c={BLACK} o={iop("encoder")} /></mesh>
              ); })}
            </group>
            <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.1, 0.1, 0.1]} /><Mat c="#111317" o={iop("encoder")} em={accent} ei={0.2 + glow("encoder")} /></mesh>
          </group>
        </group>
      )}
    </group>
  );

  const sideBrush = (
    <group position={[-1.05, 0.2, 1.1]} rotation={[0, brushRot * -1.4, 0]}>
      <mesh><cylinderGeometry args={[0.1, 0.12, 0.08, 16]} /><Mat c={MGRAY} m={0.4} o={oop("brushSide")} /></mesh>
      {[0, 1, 2].map((a) => (
        <group key={a} rotation={[0, (a / 3) * Math.PI * 2, 0]}>
          <mesh position={[0.2, 0, 0]}><boxGeometry args={[0.38, 0.02, 0.03]} /><Mat c="#c9ccd1" o={oop("brushSide")} em={hi} ei={glow("brushSide")} /></mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0.36 + i * 0.012, -0.03, (i - 2.5) * 0.015]} rotation={[0, 0, 0.2]}><cylinderGeometry args={[0.006, 0.006, 0.22, 4]} /><Mat c="#E33A3A" r={0.8} o={oop("brushSide")} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );

  const bumperGeo = React.useMemo(() => new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.36, 56, 1, true, -1.05, 2.1), []);
  const sensorAngles = [-0.62, -0.22, 0.22, 0.62];

  return (
    <group scale={scale}>
      {/* ----- body shell (black) ----- */}
      <mesh geometry={shellGeo}><Mat c={BLACK} m={0.35} r={0.2} cc={1} o={shellO * oop("shell")} side={THREE.DoubleSide} em={hi} ei={glow("shell")} /></mesh>
      {xray > 0.05 && (
        <mesh geometry={shellGeo}><meshBasicMaterial color={accent} wireframe transparent opacity={0.07 * xray} depthWrite={false} /></mesh>
      )}
      {/* chassis bottom plate */}
      <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[1.66, 1.66, 0.05, 64]} /><Mat c={DGRAY} m={0.3} r={0.5} o={oop("shell")} /></mesh>
      {/* seam + start ring + buttons */}
      <mesh position={[0, 0.775, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.88, 0.014, 8, 64]} /><Mat c="#2b2e34" o={shellO} /></mesh>
      <mesh position={[0, 0.78, 0.0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.62, 0.025, 8, 48]} /><Mat c="#111" em={accent} ei={0.5 + glow("shell") * 0.5} o={shellO} /></mesh>

      {/* ----- bumper (front) + bump switches ----- */}
      <group position={[0, 0.33, -bumpPush * 0.1]} rotation={[0, 0, 0]}>
        <mesh geometry={bumperGeo}><Mat c="#26292f" m={0.4} r={0.25} cc={1} o={oop("bumper") * (1 - 0.55 * xray)} side={THREE.DoubleSide} em={hi} ei={glow("bumper")} /></mesh>
      </group>
      {inner && sensorAngles.slice(1, 3).concat([-1.1 / 2, 1.1 / 2]).map((a, i) => (
        <mesh key={i} position={[Math.sin(a) * 1.5, 0.33, Math.cos(a) * 1.5]} rotation={[0, a, 0]}>
          <boxGeometry args={[0.18, 0.14, 0.1]} /><Mat c="#cfd3d9" o={iop("bumper")} em={hi} ei={0.15 + glow("bumper")} />
        </mesh>
      ))}

      {/* ----- lidar turret ----- */}
      <group position={[0, 0.8, -0.2]}>
        <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.44, 0.5, 0.2, 40]} /><Mat c={DGRAY} m={0.4} r={0.3} cc={1} o={oop("lidar")} em={hi} ei={glow("lidar")} /></mesh>
        <group position={[0, 0.3, 0]} rotation={[0, spin, 0]}>
          <mesh><cylinderGeometry args={[0.4, 0.4, 0.2, 40]} /><Mat c="#14161a" m={0.5} r={0.25} cc={1} o={oop("lidar")} em={hi} ei={glow("lidar")} /></mesh>
          <mesh position={[0.26, 0, 0.0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.2, 20]} /><Mat c="#050505" m={0.9} r={0.1} em={accent} ei={0.9} o={oop("lidar")} /></mesh>
          <mesh position={[-0.26, 0, 0.0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.2, 20]} /><Mat c="#050505" m={0.9} r={0.1} em={hi} ei={0.25} o={oop("lidar")} /></mesh>
          <mesh position={[0, 0.115, 0]}><cylinderGeometry args={[0.3, 0.38, 0.03, 32]} /><Mat c="#2d3138" m={0.5} r={0.3} o={oop("lidar")} /></mesh>
        </group>
        <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.1, 0.1, 0.06, 16]} /><Mat c="#0a0a0a" o={oop("lidar")} /></mesh>
      </group>

      {/* ----- cliff sensors (underside) + IR beams ----- */}
      {sensorAngles.map((a, i) => (
        <group key={i} position={[Math.sin(a) * 1.42, 0.13, Math.cos(a) * 1.42]} rotation={[0, a, 0]}>
          <mesh><boxGeometry args={[0.2, 0.06, 0.12]} /><Mat c="#0a0b0d" em={accent} ei={0.35 + glow("cliff") + cliffBeam * 0.8} o={oop("cliff")} /></mesh>
          <mesh position={[-0.05, -0.035, 0]}><sphereGeometry args={[0.022, 8, 8]} /><meshBasicMaterial color={accent} /></mesh>
          <mesh position={[0.05, -0.035, 0]}><sphereGeometry args={[0.022, 8, 8]} /><meshBasicMaterial color={hi} /></mesh>
          {cliffBeam > 0.01 && (
            <mesh position={[0, alert > 0.5 ? -0.7 : -0.065, 0.0]}><coneGeometry args={[alert > 0.5 ? 0.3 : 0.16, alert > 0.5 ? 1.35 : 0.13, 16, 1, true]} />
              <meshBasicMaterial color={alert > 0.5 ? hi : accent} transparent opacity={0.5 * cliffBeam} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}

      {/* ----- wall sensor (right side) ----- */}
      <group position={[Math.sin(1.18) * 1.7, 0.4, Math.cos(1.18) * 1.7]} rotation={[0, 1.18, 0]}>
        <mesh><boxGeometry args={[0.1, 0.12, 0.26]} /><Mat c="#0a0b0d" em={accent} ei={0.35 + glow("wall") + wallBeam * 0.7} o={oop("wall")} /></mesh>
        <mesh position={[0.06, 0, 0.06]}><sphereGeometry args={[0.025, 8, 8]} /><meshBasicMaterial color={accent} /></mesh>
        <mesh position={[0.06, 0, -0.06]}><sphereGeometry args={[0.025, 8, 8]} /><meshBasicMaterial color={hi} /></mesh>
        {wallBeam > 0.01 && (
          <mesh position={[0.7 * wallBeam, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.18 * wallBeam + 0.04, 1.4 * wallBeam, 16, 1, true]} />
            <meshBasicMaterial color={accent} transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* ----- wheels, castor ----- */}
      {wheel(1)}{wheel(-1)}
      <mesh position={[0, 0.2, 1.18]}><sphereGeometry args={[0.2, 24, 16]} /><Mat c="#9aa0a8" m={0.9} r={0.2} o={oop("wheels")} /></mesh>

      {/* ----- brushes ----- */}
      <group position={[0, 0.2, 0.62]} rotation={[brushRot, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 1.3, 24]} /><Mat c={MGRAY} m={0.3} r={0.5} o={oop("brushMain")} em={hi} ei={glow("brushMain")} /></mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation={[(i / 6) * Math.PI * 2, 0, 0]} position={[0, 0, 0]}><boxGeometry args={[1.3, 0.34, 0.02]} /><Mat c="#E85D2F" r={0.8} o={oop("brushMain")} /></mesh>
        ))}
      </group>
      {sideBrush}

      {/* ----- charging contacts ----- */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.45, 0.22, 1.66]} rotation={[0.12, 0, 0]}><boxGeometry args={[0.3, 0.1, 0.03]} /><Mat c={GOLD} m={1} r={0.2} o={oop("contacts")} em={GOLD} ei={0.15 + glow("contacts")} /></mesh>
      ))}

      {/* ===== INSIDE (shown when the robot is opened) ===== */}
      {inner && (
        <group>
          {/* PCB */}
          <group position={[0, 0.52, -0.05]}>
            <mesh><boxGeometry args={[1.9, 0.05, 1.35]} /><Mat c={board} m={0.2} r={0.45} o={iop("pcb")} em={hi} ei={glow("pcb")} /></mesh>
            {TRACES.map((t, i) => (
              <mesh key={i} position={[t.x, 0.028, t.z]}><boxGeometry args={t.h ? [t.l, 0.004, 0.012] : [0.012, 0.004, t.l]} /><Mat c="#e3c46b" m={0.8} r={0.3} o={iop("pcb")} /></mesh>
            ))}
            {CHIPS.map((c, i) => (
              <group key={i} position={[c.x, 0.025 + c.h / 2, c.z]}>
                <mesh><boxGeometry args={[c.w, c.h, c.d]} /><Mat c={c.k === "con" ? "#f0efe9" : "#101114"} r={0.5} o={iop("pcb")} /></mesh>
                {c.k === "mcu" && <mesh position={[-0.1, c.h / 2 + 0.002, -0.1]}><cylinderGeometry args={[0.018, 0.018, 0.004, 12]} /><Mat c="#b9bec6" o={iop("pcb")} /></mesh>}
              </group>
            ))}
            {[[-0.3, 0.5], [0.3, 0.52], [-0.7, -0.5], [0.7, -0.5]].map(([x, z], i) => (
              <mesh key={i} position={[x, 0.07, z]}><cylinderGeometry args={[0.06, 0.06, 0.09, 14]} /><Mat c={i % 2 ? "#2b4f9e" : "#222"} m={0.4} o={iop("pcb")} /></mesh>
            ))}
            {/* status LED */}
            <mesh position={[0.35, 0.04, 0.55]}><sphereGeometry args={[0.025, 8, 8]} /><meshBasicMaterial color={hi} transparent opacity={Math.max(0.15, xray)} /></mesh>
            {/* gyro chip */}
            <group position={[-0.35, 0.05, 0.05]}>
              <mesh><boxGeometry args={[0.2, 0.06, 0.2]} /><Mat c="#15171b" o={iop("gyro")} em={hi} ei={0.1 + glow("gyro") * 1.6} /></mesh>
              <mesh position={[0, 0.034, 0]}><boxGeometry args={[0.16, 0.002, 0.16]} /><Mat c="#8c929b" m={0.7} o={iop("gyro")} /></mesh>
            </group>
          </group>
          {/* battery */}
          <group position={[0, 0.32, -1.0]}>
            <mesh><boxGeometry args={[1.1, 0.3, 0.55]} /><Mat c="#262a31" m={0.3} r={0.5} o={iop("battery")} em={hi} ei={glow("battery")} /></mesh>
            <mesh position={[0, 0.152, 0]}><boxGeometry args={[0.9, 0.004, 0.3]} /><Mat c={hi} o={iop("battery")} em={hi} ei={0.5} /></mesh>
            {[-0.3, -0.1, 0.1, 0.3].map((x) => <mesh key={x} position={[x, 0.157, 0]}><boxGeometry args={[0.14, 0.004, 0.2]} /><Mat c="#0b0c0e" o={iop("battery")} /></mesh>)}
          </group>
          {/* suction fan unit */}
          <group position={[0.62, 0.34, 0.0]}>
            <mesh><cylinderGeometry args={[0.4, 0.4, 0.26, 36, 1, true]} /><Mat c="#3d444d" m={0.5} r={0.4} o={iop("fan") * 0.55} side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.4, 0.4, 0.015, 36]} /><Mat c="#2e343c" m={0.4} o={iop("fan") * 0.5} /></mesh>
            <group rotation={[0, fanRot, 0]}>
              <mesh><cylinderGeometry args={[0.14, 0.14, 0.2, 20]} /><Mat c={COPPER} m={0.8} r={0.3} o={iop("fan")} em={hi} ei={glow("fan")} /></mesh>
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} rotation={[0, (i / 9) * Math.PI * 2, 0.0]} position={[0, 0, 0]}>
                  <mesh position={[0.26, 0, 0]} rotation={[0.6, 0, 0]}><boxGeometry args={[0.2, 0.18, 0.015]} /><Mat c="#cfd5dc" m={0.7} r={0.3} o={iop("fan")} /></mesh>
                </mesh>
              ))}
            </group>
          </group>
          {/* dust bin */}
          <group position={[-0.5, 0.3, 0.12]}>
            <mesh><boxGeometry args={[0.95, 0.38, 0.85]} /><Mat c="#cfe3ea" m={0.1} r={0.1} o={iop("dustbin") * 0.28} /></mesh>
            {Array.from({ length: 36 }, (_, i) => (
              <mesh key={i} position={[(rnd(i) - 0.5) * 0.8, -0.16 + rnd(i + 5) * 0.12, (rnd(i + 9) - 0.5) * 0.7]}><sphereGeometry args={[0.03 + rnd(i + 3) * 0.03, 6, 6]} /><Mat c={i % 3 ? "#6b5a44" : "#3a3a3a"} r={0.9} o={iop("dustbin")} /></mesh>
            ))}
          </group>
          {/* cables */}
          {cables.map((c, i) => (
            <mesh key={i} geometry={c.g}><Mat c={c.c} r={0.6} o={iop("wires")} /></mesh>
          ))}
        </group>
      )}
    </group>
  );
};
