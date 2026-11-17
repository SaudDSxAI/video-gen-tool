import React, { useMemo } from "react";
import * as THREE from "three";
import { Boxes, BoxItem, Pcb, T, useMmCanvas } from "../ha/kit";

function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const WHITE = "#EDEFF2";
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, rot = 0, col = WHITE, al: CanvasTextAlign = "center", bold = true) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = `${bold ? "700 " : ""}${size}px "DejaVu Sans Mono", Menlo, monospace`; g.textAlign = al; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore();
};
const SILVER = { c: "#C4C8CE", metal: 0.92, rough: 0.26 };

/* =====================================================================  ESP32 DevKit (30 pin)  =====
   board frame: x across (28.6), z along (51.5, USB at +z), y up (pcb bottom y=0, top y=T)               */
export const ESP_W = 28.6, ESP_L = 51.5;
export const ESP_PIN_Z0 = -20.32;                    // pin 1 (z) , pitch 2.54, 15 per side, rows at x = +-12.7
export const ESP_RIGHT = ["D23", "D22", "TX0", "RX0", "D21", "D19", "D18", "D5", "TX2", "RX2", "D4", "D2", "D15", "GND", "3V3"];
export const ESP_LEFT = ["EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27", "D14", "D12", "D13", "GND", "VIN"];
const SH = { x: 0, z: -9.6, w: 18, d: 19 };          // metal shield of the module
export const Esp32Dev3D: React.FC<{ shield?: number; glow?: number }> = ({ shield = 1, glow = 0 }) => {
  const silk = useMmCanvas(ESP_W, ESP_L, 30, (g) => {
    ESP_LEFT.forEach((s, i) => txt(g, s, -ESP_W / 2 + 4.4, ESP_PIN_Z0 + i * 2.54, 1.5, 0, WHITE, "left"));
    ESP_RIGHT.forEach((s, i) => txt(g, s, ESP_W / 2 - 4.4, ESP_PIN_Z0 + i * 2.54, 1.5, 0, WHITE, "right"));
    txt(g, "EN", -5.5, 23.0, 1.1, 0); txt(g, "BOOT", 5.5, 23.0, 1.1, 0);
    g.strokeStyle = WHITE; g.lineWidth = 0.18; g.strokeRect(-ESP_W / 2 + 0.7, -ESP_L / 2 + 0.7, ESP_W - 1.4, ESP_L - 1.4);
  }, []);
  const modTex = useMmCanvas(18, 25.5, 40, (g) => {
    // antenna region (top 6.5 mm of the module) : black pcb with a meander trace; shield region marking
    g.fillStyle = "#0E0F12"; g.fillRect(-9, -12.75, 18, 25.5);
    g.strokeStyle = "#C9A24A"; g.lineWidth = 0.45; g.lineJoin = "round"; g.beginPath();
    let x = -7.6, y = -11.4; g.moveTo(x, y);
    for (let i = 0; i < 8; i++) { const dir = i % 2 ? -1 : 1; g.lineTo(x, y + dir * 4.4 + (i % 2 ? 0 : 0)); x += 1.9; g.lineTo(x, y + dir * 4.4); }
    g.lineTo(x, -11.4); g.lineTo(7.6, -11.4); g.stroke();
    g.fillStyle = "#C9A24A"; for (let i = 0; i < 16; i++) g.fillRect(-9 + 0.9 + i * 1.07, 12.2, 0.55, 0.9);
  }, []);
  const shTex = useMmCanvas(SH.w, SH.d, 40, (g) => {
    const gr = g.createLinearGradient(-9, -9.5, 9, 9.5); gr.addColorStop(0, "#DADDE2"); gr.addColorStop(0.5, "#C2C6CC"); gr.addColorStop(1, "#D6D9DE"); g.fillStyle = gr; g.fillRect(-9, -9.5, 18, 19);
    g.strokeStyle = "rgba(90,95,105,0.45)"; g.lineWidth = 0.18; g.strokeRect(-8.4, -8.9, 16.8, 17.8);
  }, []);
  const items = useMemo(() => {
    const it: BoxItem[] = []; const r = rng(3);
    // headers: black body under the board + gold tips (both sides)
    [-12.7, 12.7].forEach((x) => {
      it.push({ x, z: ESP_PIN_Z0 + 7 * 2.54, w: 2.54, d: 38.1, h: 2.5, y: -T - 2.5, c: "#141517" });
      for (let i = 0; i < 15; i++) {
        it.push({ x, z: ESP_PIN_Z0 + i * 2.54, w: 0.64, d: 0.64, h: 3.4, y: -T - 5.9, c: "#E0B94E" });
        it.push({ x, z: ESP_PIN_Z0 + i * 2.54, w: 1.7, d: 1.7, h: 0.15, y: 0.0, c: "#D9B04A" });
      }
    });
    // module pcb (black) under the shield + antenna part
    it.push({ x: 0, z: -ESP_L / 2 + 12.75 + 0.6, w: 18, d: 25.5, h: 0.8, c: "#0E0F12" });
    // components near the usb end
    it.push({ x: 0, z: 14.2, w: 5.2, d: 5.2, h: 0.9, c: "#141416" });                                  // CP2102
    for (let k = 0; k < 7; k++) { it.push({ x: -2.8 + k * 0.9, z: 11.4, w: 0.3, d: 0.8, h: 0.2, c: "#C9CBD0" }, { x: -2.8 + k * 0.9, z: 17.0, w: 0.3, d: 0.8, h: 0.2, c: "#C9CBD0" }); }
    it.push({ x: 7.2, z: 9.4, w: 3.6, d: 6.4, h: 1.7, c: "#16171A" }, { x: 7.2, z: 5.6, w: 3.0, d: 2.4, h: 0.7, c: "#B9BCC2" }); // AMS1117
    it.push({ x: -8.2, z: 8.8, w: 3.4, d: 2.0, h: 1.9, c: "#B38A2F" }, { x: -8.2, z: 5.4, w: 3.4, d: 2.0, h: 1.9, c: "#B38A2F" }); // tantalum caps
    for (let k = 0; k < 14; k++) it.push({ x: -9 + r() * 18, z: 0.5 + r() * 16, w: 1.0, d: 0.5, h: 0.4, c: r() > 0.5 ? "#2A2622" : "#BDB7A6" });
    it.push({ x: -5.5, z: 21.4, w: 4.4, d: 4.4, h: 1.6, c: "#222326" }, { x: 5.5, z: 21.4, w: 4.4, d: 4.4, h: 1.6, c: "#222326" });   // EN / BOOT
    it.push({ x: 10.6, z: 17.8, w: 1.6, d: 0.8, h: 0.6, c: "#E02B20" }, { x: 10.6, z: 19.4, w: 1.6, d: 0.8, h: 0.6, c: "#2E6BFF" });    // power led, blue led
    it.push({ x: 0, z: ESP_L / 2 - 2.9, w: 7.6, d: 5.8, h: 2.6, c: "#C8CCD2" });                                                       // micro-usb shell
    it.push({ x: 0, z: ESP_L / 2 + 1.2, w: 6.4, d: 0.5, h: 1.2, y: 0.6, c: "#101012" });
    return it;
  }, []);
  const holes = useMemo(() => [[-11.5, 23.5, 1.1], [11.5, 23.5, 1.1], [-11.5, -23.5, 1.1], [11.5, -23.5, 1.1]] as [number, number, number][], []);
  const so = Math.max(0, Math.min(1, shield));
  return (
    <group>
      <Pcb W={ESP_W} H={ESP_L} mask="#17181B" silk={silk} holes={holes} r={1.6} />
      <Boxes items={items} metal={0.25} rough={0.5} />
      {/* buttons caps */}
      {[-5.5, 5.5].map((x) => <mesh key={x} position={[x, T + 2.1, 21.4]}><cylinderGeometry args={[1.2, 1.2, 1.0, 20]} /><meshStandardMaterial color="#1B1C1F" roughness={0.45} /></mesh>)}
      {/* antenna end of the module */}
      <mesh position={[0, T + 0.86, -ESP_L / 2 + 12.75 + 0.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[18, 25.5]} /><meshStandardMaterial map={modTex} roughness={0.5} metalness={0.15} /></mesh>
      {/* metal shield (becomes transparent when we look inside) */}
      <mesh position={[SH.x, T + 0.8 + 1.1, SH.z + 4.3]} visible={so > 0.01}>
        <boxGeometry args={[SH.w, 2.2, SH.d]} />
        {[0, 1, 2, 3, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#C7CBD1" metalness={0.95} roughness={0.28} transparent opacity={so} />)}
        <meshStandardMaterial attach="material-2" map={shTex} metalness={0.9} roughness={0.3} transparent opacity={so} />
      </mesh>
      {/* the die seen through the open shield */}
      {so < 0.999 && <mesh position={[SH.x, T + 1.9, SH.z + 4.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[16, 17]} /><meshStandardMaterial color="#3E4A57" metalness={0.6} roughness={0.35} emissive="#FF6A13" emissiveIntensity={glow * 0.9} /></mesh>}
    </group>
  );
};

/* =====================================================================  L298N module (43 x 43)  ===== */
export const L_W = 43, L_D = 43;
const BLUE = "#1C5BB4";
export const L298N3D: React.FC = () => {
  const silk = useMmCanvas(L_W, L_D, 28, (g) => {
    const t = (s: string, x: number, y: number, size: number, rot = 0, al: CanvasTextAlign = "center") => txt(g, s, x, y, size, rot, WHITE, al);
    t("OUT1", -19.2, -7.4, 1.5, -Math.PI / 2); t("OUT2", -19.2, 7.6, 1.5, -Math.PI / 2); t("OUT3", 19.6, -7.4, 1.5, Math.PI / 2); t("OUT4", 19.6, 7.6, 1.5, Math.PI / 2);
    t("12V", -15.8, 20.4, 1.4); t("GND", -10.5, 20.4, 1.4); t("5V", -5.4, 20.4, 1.4);
    ["ENA", "IN1", "IN2", "IN3", "IN4", "ENB"].forEach((s, i) => t(s, 0.2 + i * 2.54 + 1.2, 16.9, 1.15, -Math.PI / 2, "right"));
    t("L298N", 0, 0.6, 1.8, 0); t("5V-EN", -17.5, 12.2, 1.1, 0);
    const r = rng(8); g.strokeStyle = "rgba(255,170,150,0.35)"; g.lineWidth = 0.25; for (let i = 0; i < 70; i++) { const x = -19 + r() * 38, y = -19 + r() * 38; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y + (r() > 0.5 ? 0 : (r() - 0.5) * 8)); g.stroke(); }
  }, []);
  const items = useMemo(() => {
    const it: BoxItem[] = [];
    // eight flyback diodes in two stacks
    for (let k = 0; k < 4; k++) [-17.4, 17.4].forEach((x) => { it.push({ x, z: -16.5 + k * 3.2, w: 3.8, d: 1.7, h: 1.7, c: "#111214" }); it.push({ x: x + (x < 0 ? 1.3 : -1.3), z: -16.5 + k * 3.2, w: 0.6, d: 1.75, h: 1.75, c: "#C9CDD3" }); });
    // 78M05 regulator + ics
    it.push({ x: 4.6, z: 12.8, w: 5.2, d: 3.6, h: 4.5, c: "#141517" }, { x: 4.6, z: 12.8, w: 3.4, d: 0.4, h: 4.9, c: "#B9BCC2" });
    // header (6 pins) bottom-right, gold pins
    it.push({ x: 8.4, z: 19.6, w: 15.24, d: 2.54, h: 2.5, c: "#141517" });
    for (let i = 0; i < 6; i++) it.push({ x: 1.27 + i * 2.54, z: 19.6, w: 0.64, d: 0.64, h: 8.8, y: 0, c: "#E0B94E" });
    // jumper caps (5V-EN, ENA, ENB)
    it.push({ x: -17.4, z: 14.0, w: 5.0, d: 2.6, h: 4.6, c: "#18191B" });
    it.push({ x: 15.2, z: 14.2, w: 2.6, d: 5.4, h: 4.6, c: "#18191B" });
    // leds + small smd
    it.push({ x: 0.8, z: 8.6, w: 2.0, d: 1.2, h: 0.9, c: "#E02B20" });
    for (let k = 0; k < 10; k++) it.push({ x: -2 + (k % 5) * 3.3, z: 3.8 + Math.floor(k / 5) * 3.0, w: 1.6, d: 0.8, h: 0.5, c: k % 3 ? "#2A2622" : "#CBC5B4" });
    return it;
  }, []);
  const SCREW = (x: number, z: number, ry: number) => (
    <group key={x + "_" + z} position={[x, T + 10.2, z]}>
      <mesh rotation={[0, ry, 0]}><cylinderGeometry args={[2.1, 2.1, 0.9, 24]} /><meshStandardMaterial color="#C8CCD2" metalness={0.9} roughness={0.3} /></mesh>
      <mesh position={[0, 0.5, 0]} rotation={[0, ry, 0]}><boxGeometry args={[3.2, 0.12, 0.5]} /><meshStandardMaterial color="#2A2D33" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[0, 0.5, 0]} rotation={[0, ry + Math.PI / 2, 0]}><boxGeometry args={[3.2, 0.12, 0.5]} /><meshStandardMaterial color="#2A2D33" metalness={0.5} roughness={0.5} /></mesh>
    </group>
  );
  const BLOCK = (cx: number, cz: number, nx: number, nz: number, k: number) => (
    <group key={cx + "b" + cz}>
      <mesh position={[cx, T + 4.7, cz]}><boxGeometry args={[nx, 9.4, nz]} /><meshStandardMaterial color={BLUE} roughness={0.35} metalness={0.05} /></mesh>
      {Array.from({ length: k }, (_, i) => SCREW(nx > nz ? cx + (i - (k - 1) / 2) * 5.08 : cx, nx > nz ? cz : cz + (i - (k - 1) / 2) * 5.08, 0.3 * i))}
      {Array.from({ length: k }, (_, i) => { const px = nx > nz ? cx + (i - (k - 1) / 2) * 5.08 : cx + (cx < 0 ? -nx / 2 - 0.05 : nx / 2 + 0.05); const pz = nx > nz ? cz + nz / 2 + 0.05 : cz + (i - (k - 1) / 2) * 5.08;
        return <mesh key={i} position={[px, T + 4.4, pz]}><boxGeometry args={nx > nz ? [3.8, 3.6, 0.2] : [0.2, 3.6, 3.8]} /><meshStandardMaterial color="#0A1630" roughness={0.6} /></mesh>; })}
    </group>
  );
  const ECAP = (x: number, z: number) => (
    <group key={x + "c" + z} position={[x, T, z]}>
      <mesh position={[0, 5.5, 0]}><cylinderGeometry args={[4.4, 4.4, 11, 40]} /><meshStandardMaterial color="#C5C9CF" metalness={0.9} roughness={0.28} /></mesh>
      <mesh position={[0, 11.02, 0]}><cylinderGeometry args={[4.2, 4.2, 0.1, 40]} /><meshStandardMaterial color="#9BA0A8" metalness={0.9} roughness={0.35} /></mesh>
      <mesh position={[0, 8.6, 0]}><cylinderGeometry args={[4.46, 4.46, 4.2, 40]} /><meshStandardMaterial color="#1C1D21" metalness={0.3} roughness={0.5} /></mesh>
    </group>
  );
  return (
    <group>
      <Pcb W={L_W} H={L_D} mask="#C9231A" silk={silk} r={1.2} holes={[[-19.6, -19.6, 1.6], [19.6, -19.6, 1.6], [-19.6, 19.6, 1.6], [19.6, 19.6, 1.6]]} />
      <Boxes items={items} metal={0.2} rough={0.5} />
      {BLOCK(-18.0, -1.6, 10.2, 13.0, 2)}
      {BLOCK(18.0, -1.6, 10.2, 13.0, 2)}
      {BLOCK(-10.5, 17.6, 17.0, 8.4, 3)}
      {ECAP(-8.8, 3.6)}{ECAP(3.8, 6.2)}
      {/* heat sink + the multiwatt chip */}
      <group position={[2.0, T, -12.5]}>
        <mesh position={[0, 6.2, 3.3]}><boxGeometry args={[19, 12.4, 6.6]} /><meshStandardMaterial color="#17181B" roughness={0.5} metalness={0.15} /></mesh>
        <mesh position={[0, 15.5, 1.5]}><boxGeometry args={[19, 2.4, 3.0]} /><meshStandardMaterial color="#C3C7CD" metalness={0.92} roughness={0.28} /></mesh>
        {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, 17.5 + i * 2.2, -1.2 + i * 0.5]}><boxGeometry args={[19.5, 0.9, 9]} /><meshStandardMaterial color="#1A1B1F" metalness={0.65} roughness={0.42} /></mesh>)}
        {Array.from({ length: 15 }, (_, i) => <mesh key={i} position={[-8.9 + i * 1.27, 1.2, 7.2]}><boxGeometry args={[0.5, 2.0, 1.4]} /><meshStandardMaterial color="#C9CDD3" metalness={0.9} roughness={0.3} /></mesh>)}
        <mesh position={[0, 4.4, 6.65]}><boxGeometry args={[7, 0.1, 3]} /><meshStandardMaterial color="#303338" /></mesh>
      </group>
    </group>
  );
};

/* =====================================================================  12 V geared motor + encoder + wheel + angle bracket  =====
   motor frame: shaft axis = x, origin = shaft axis on the bracket plate, y up (axis height AX above the slab) */
export const AX = 38;
const STEEL = "#C9CED4";
const cylX = (len: number, r: number, x: number, mat: React.ReactNode, y = 0, z = 0) => (
  <mesh position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r, r, len, 48]} />{mat}</mesh>
);
export const MotorRig3D: React.FC<{ spin?: number; magnet?: number }> = ({ spin = 0, magnet = 0 }) => {
  const treads = useMemo(() => Array.from({ length: 34 }, (_, i) => i), []);
  const wheelRim = useMemo(() => {
    const geo = new THREE.TorusGeometry(31.0, 4.6, 18, 64); return geo;
  }, []);
  const lab = useMmCanvas(40, 26, 24, (g) => {
    g.fillStyle = "#16181C"; g.fillRect(-20, -13, 40, 26); g.fillStyle = "#E8EAEE"; g.font = "700 3.6px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("12V DC", 0, -5); g.fillText("GEAR MOTOR", 0, 0.5); g.font = "600 2.8px sans-serif"; g.fillText("WITH ENCODER", 0, 6.6);
  }, []);
  return (
    <group>
      {/* angle bracket: vertical plate + base plate, screwed to the slab */}
      <mesh position={[0, (24 - AX) / 2, 0]}><boxGeometry args={[2.6, AX + 24, 40]} /><meshStandardMaterial color={STEEL} metalness={0.88} roughness={0.35} /></mesh>
      <mesh position={[-29.5, -AX + 1.3, 0]}><boxGeometry args={[62, 2.6, 40]} /><meshStandardMaterial color={STEEL} metalness={0.88} roughness={0.35} /></mesh>
      {[-14, 14].map((z) => <mesh key={z} position={[-44, -AX + 2.7, z]}><cylinderGeometry args={[2.3, 2.3, 1.2, 6]} /><meshStandardMaterial color="#9EA3AA" metalness={0.9} roughness={0.3} /></mesh>)}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b], i) => <mesh key={i} position={[1.8, a * 6.2, b * 6.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.5, 1.5, 1.4, 6]} /><meshStandardMaterial color="#8E939B" metalness={0.9} roughness={0.3} /></mesh>)}
      {/* gearbox + motor can + black end cap */}
      {cylX(22, 12.5, -12.4, <meshStandardMaterial color="#AEB3BA" metalness={0.9} roughness={0.34} />)}
      {cylX(42.5, 12.2, -44.8, <meshStandardMaterial color="#BFC4CB" metalness={0.92} roughness={0.27} />)}
      {cylX(2.0, 12.3, -23.6, <meshStandardMaterial color="#8A8F97" metalness={0.8} roughness={0.4} />)}
      {cylX(3.2, 12.1, -67.4, <meshStandardMaterial color="#141518" roughness={0.55} metalness={0.15} />)}
      <mesh position={[-44.8, 0, 12.3]} rotation={[0, 0, 0]}><boxGeometry args={[18, 8, 0.2]} /><meshStandardMaterial map={lab} roughness={0.5} /></mesh>
      {/* output shaft with the wheel */}
      {cylX(41, 3.0, 19.8, <meshStandardMaterial color="#D5D9DE" metalness={0.95} roughness={0.2} />)}
      {cylX(8.2, 6.4, 5.4, <meshStandardMaterial color="#9EA3AA" metalness={0.9} roughness={0.3} />)}
      <group position={[20.5, 0, 0]} rotation={[spin, 0, 0]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[34.4, 34.4, 22, 72, 1, true]} /><meshStandardMaterial color="#15161A" roughness={0.9} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[27.6, 27.6, 22, 72, 1, true]} /><meshStandardMaterial color="#101114" roughness={0.9} side={THREE.BackSide} /></mesh>
          <mesh position={[0, 0, 11]}><ringGeometry args={[27.6, 34.4, 72]} /><meshStandardMaterial color="#17181C" roughness={0.9} /></mesh>
          <mesh position={[0, 0, -11]} rotation={[0, Math.PI, 0]}><ringGeometry args={[27.6, 34.4, 72]} /><meshStandardMaterial color="#17181C" roughness={0.9} /></mesh>
          {treads.map((i) => { const a = (i / 34) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 34.7, Math.sin(a) * 34.7, 0]} rotation={[0, 0, a]}><boxGeometry args={[1.1, 2.0, 19.5]} /><meshStandardMaterial color="#1F2025" roughness={0.9} /></mesh>; })}
          <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[27.2, 27.2, 17, 56]} /><meshStandardMaterial color="#4A505A" roughness={0.5} metalness={0.25} /></mesh>
          {[7.6, -7.6].map((zz) => (
            <group key={zz} position={[0, 0, zz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[25, 25, 1.2, 56]} /><meshStandardMaterial color="#B4B9C0" metalness={0.85} roughness={0.34} /></mesh>
              {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return <mesh key={i} position={[Math.cos(a) * 15.5, Math.sin(a) * 15.5, 0.7 * Math.sign(zz)]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[4.6, 4.6, 0.8, 24]} /><meshStandardMaterial color="#181A1E" roughness={0.6} /></mesh>; })}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.9 * Math.sign(zz)]}><cylinderGeometry args={[6.4, 6.4, 1.6, 32]} /><meshStandardMaterial color="#9EA3AA" metalness={0.9} roughness={0.3} /></mesh>
            </group>
          ))}
          {/* orange marker so you can see it turn */}
          <mesh position={[18.6, 0, 8.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.4, 2.4, 0.3, 20]} /><meshStandardMaterial color="#FF6A13" roughness={0.45} /></mesh>
        </group>
      </group>
      {cylX(2.2, 4.2, 41.2, <meshStandardMaterial color="#8E939B" metalness={0.9} roughness={0.3} />)}
      {/* encoder: pcb disc, two hall sensors, ring magnet on the rear shaft, connector */}
      {cylX(1.3, 12.0, -70.6, <meshStandardMaterial color="#177B47" roughness={0.42} metalness={0.08} />)}
      {/* two small black hall sensors on the board face, next to the magnet ring (90 deg apart) */}
      {[50, 140].map((deg, i) => { const a = (deg * Math.PI) / 180; const y = Math.cos(a) * 9.0, z = Math.sin(a) * 9.0; return (
        <group key={i} position={[-72.4, y, z]}>
          <mesh><boxGeometry args={[2.0, 3.8, 3.8]} /><meshStandardMaterial color="#0C0D0F" roughness={0.45} metalness={0.1} /></mesh>
          {[-1, 0, 1].map((k) => <mesh key={k} position={[1.1, -2.4, k * 1.2]}><boxGeometry args={[0.5, 1.2, 0.5]} /><meshStandardMaterial color="#C9CED4" metalness={0.9} roughness={0.3} /></mesh>)}
        </group>); })}
      {cylX(7, 1.0, -72.5, <meshStandardMaterial color="#D5D9DE" metalness={0.95} roughness={0.2} />)}
      <group position={[-74.3, 0, 0]} rotation={[magnet, 0, 0]}>
        {cylX(3.2, 6.8, 0, <meshStandardMaterial color="#8E9299" metalness={0.9} roughness={0.28} />)}
        {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-1.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[6.6, 6.6, 0.5, 12, 1, false, (i * Math.PI) / 4, Math.PI / 4]} /><meshStandardMaterial color={i % 2 ? "#D64B3C" : "#3E64C8"} roughness={0.45} metalness={0.25} side={THREE.DoubleSide} /></mesh>)}
      </group>
      <mesh position={[-70.6, -4.5, 11.2]}><boxGeometry args={[5, 12, 3.2]} /><meshStandardMaterial color="#EDEAE2" roughness={0.55} /></mesh>
      {/* dc motor terminals (two small solder lugs) */}
      {[-3.6, 3.6].map((z) => <mesh key={z} position={[-68.6, 0, z]}><boxGeometry args={[2.4, 0.5, 2.0]} /><meshStandardMaterial color="#C9A24A" metalness={0.8} roughness={0.35} /></mesh>)}
    </group>
  );
};

/* =====================================================================  12 V supply (battery pack)  ===== */
export const Supply3D: React.FC<{ sw?: number }> = ({ sw = 0 }) => {
  const tex = useMmCanvas(70, 38, 20, (g) => {
    g.fillStyle = "#23262B"; g.fillRect(-35, -19, 70, 38);
    g.fillStyle = "#F2C230"; g.fillRect(-35, -19, 70, 7);
    g.fillStyle = "#EDEFF2"; g.font = "700 11px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("12 V", 0, 3.5);
    g.font = "600 3.4px sans-serif"; g.fillText("DC SUPPLY", 0, 11.6); g.fillStyle = "#23262B"; g.font = "700 3.4px sans-serif"; g.fillText("+       -", 0, -15.6);
  }, []);
  const swTex = useMmCanvas(15, 4, 40, (g) => { g.fillStyle = "#EDEFF2"; g.font = "700 2.6px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("OFF", -4.2, 0); g.fillText("ON", 4.2, 0); }, []);
  return (
    <group>
      <mesh position={[0, 11, 0]}>
        <boxGeometry args={[70, 22, 38]} />
        <meshStandardMaterial attach="material-0" color="#2B2E33" roughness={0.55} /><meshStandardMaterial attach="material-1" color="#2B2E33" roughness={0.55} />
        <meshStandardMaterial attach="material-2" map={tex} roughness={0.5} /><meshStandardMaterial attach="material-3" color="#2B2E33" roughness={0.55} />
        <meshStandardMaterial attach="material-4" color="#2B2E33" roughness={0.55} /><meshStandardMaterial attach="material-5" color="#2B2E33" roughness={0.55} />
      </mesh>
      {/* power switch: rocker on the top, green lamp, ON / OFF letters */}
      <mesh position={[22, 22.6, 0]}><boxGeometry args={[15, 1.2, 11]} /><meshStandardMaterial color="#111215" roughness={0.5} /></mesh>
      <group position={[22, 23.2, 0]} rotation={[0, 0, (0.5 - sw) * 0.62]}>
        <mesh position={[0, 2.0, 0]}><boxGeometry args={[9, 4, 8]} /><meshStandardMaterial color={sw > 0.5 ? "#D7352A" : "#6A1C16"} roughness={0.4} /></mesh>
      </group>
      <mesh position={[22, 23.4, 9.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[15, 4]} /><meshBasicMaterial map={swTex} transparent /></mesh>
      <mesh position={[22, 22.9, -12.6]}><sphereGeometry args={[1.7, 20, 12]} /><meshStandardMaterial color={sw > 0.5 ? "#35E07A" : "#173A25"} emissive={sw > 0.5 ? "#35E07A" : "#000000"} emissiveIntensity={sw > 0.5 ? 1.4 : 0} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 9, 3.5, 19.4]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.4, 2.4, 3, 18]} /><meshStandardMaterial color={s < 0 ? "#141414" : "#C7261C"} roughness={0.5} /></mesh>)}
    </group>
  );
};

/* =====================================================================  breadboard (full size 165 x 55)  ===== */
export const BBW = 165, BBD = 55, BBH = 8.5;
export const Breadboard3D: React.FC = () => {
  const tex = useMmCanvas(BBW, BBD, 12, (g) => {
    g.fillStyle = "#F2EFE7"; g.fillRect(-BBW / 2, -BBD / 2, BBW, BBD);
    g.fillStyle = "#CFCABD"; g.fillRect(-BBW / 2, -1.5, BBW, 3.0); g.fillStyle = "#B9B4A7"; g.fillRect(-BBW / 2, -0.25, BBW, 0.5);
    const dot = (x: number, z: number) => { g.fillStyle = "#2A2A2D"; g.fillRect(x - 0.55, z - 0.55, 1.1, 1.1); g.fillStyle = "#BDB9AE"; g.fillRect(x - 0.7, z + 0.55, 1.4, 0.15); };
    for (let k = -31; k <= 31; k++) { const x = k * 2.54; for (let r = 0; r < 5; r++) { dot(x, -(3.81 + r * 2.54)); dot(x, 3.81 + r * 2.54); } }
    for (let k = -29; k <= 29; k++) { if ((k + 29) % 6 === 5) continue; const x = k * 2.54; dot(x, 23.3); dot(x, 25.84); dot(x, -23.3); dot(x, -25.84); }
    g.lineWidth = 0.4;
    g.strokeStyle = "#E8352B"; g.beginPath(); g.moveTo(-BBW / 2 + 2, 21.9); g.lineTo(BBW / 2 - 2, 21.9); g.moveTo(-BBW / 2 + 2, -27.1); g.lineTo(BBW / 2 - 2, -27.1); g.stroke();
    g.strokeStyle = "#2F7BFF"; g.beginPath(); g.moveTo(-BBW / 2 + 2, 27.2); g.lineTo(BBW / 2 - 2, 27.2); g.moveTo(-BBW / 2 + 2, -21.9); g.lineTo(BBW / 2 - 2, -21.9); g.stroke();
    g.font = "600 2.0px sans-serif"; g.textAlign = "center"; g.fillStyle = "#8A8A8C";
    for (let k = -30; k <= 30; k += 5) { g.fillText(String(k + 31), k * 2.54, 13.7); g.fillText(String(k + 31), k * 2.54, -13.7 + 0.8); }
  }, []);
  return (
    <mesh position={[0, BBH / 2, 0]}>
      <boxGeometry args={[BBW, BBH, BBD]} />
      {[0, 1, 3, 4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#E9E5DB" roughness={0.6} />)}
      <meshStandardMaterial attach="material-2" map={tex} roughness={0.5} />
    </mesh>
  );
};
