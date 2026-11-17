import React, { useMemo } from "react";
import * as THREE from "three";
import { Boxes, BoxItem, Pcb, Part, Cyl, T, useMmCanvas, pinRow } from "./kit";

function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const WHITE = "#EAF0FA";
const mkText = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, rot = 0, bold = true, col = WHITE, align: CanvasTextAlign = "center") => {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.font = `${bold ? "700 " : ""}${size}px "DejaVu Sans Mono", Menlo, monospace`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore();
};
const useTex = (W: number, H: number, ppm: number, f: (g: CanvasRenderingContext2D) => void) => useMmCanvas(W, H, ppm, (g) => f(g), []);

/* ---------------------------------------------------------------- 8-channel relay (138 x 58.4) */
const RW = 138, RH = 58.4;
const RP = (x: number, y: number): [number, number] => [(x / 700 - 0.5) * RW, (y / 297 - 0.5) * RH];
const RXS = [35, 113, 192, 270, 348, 427, 505, 583]; // left edge (px) of each channel, 78.3 px pitch
export const Relay3D: React.FC = () => {
  const silk = useTex(RW, RH, 20, (g) => {
    const P = RP; const t = (s: string, x: number, y: number, size: number, rot = 0, bold = true) => { const [a, b] = P(x, y); mkText(g, s, a, b, size, rot, bold); };
    t("8 Relay Module", 130, 262, 2.5, 0, true);
    ["GND", "IN1", "IN2", "IN3", "IN4", "IN5", "IN6", "IN7", "IN8", "VCC"].forEach((s2, i) => t(s2, 292 + i * 14.2, 286, 1.7, -Math.PI / 2, true));
    ["GND", "VCC", "JD-VCC"].forEach((s2, i) => t(s2, 556 + i * 22, 275, 1.45, 0, true));
    RXS.forEach((x0, i) => { const c = x0 + 38.5; t("D" + (i + 1), c + 6, 192, 1.4, 0, true); t("Q" + (i + 1), c - 12, 236, 1.4, 0, true); t("R" + (2 * i + 1), c - 4, 252, 1.2, 0, true); t("R" + (2 * i + 2), c + 9, 252, 1.2, 0, true); t("IN" + (i + 1), c + 28, 252, 1.3, 0, true); });
    g.strokeStyle = "rgba(75,140,230,0.55)"; g.lineWidth = 0.3; const r = rng(5);
    for (let i = 0; i < 160; i++) { const x = 40 + r() * 620, y = 195 + r() * 95; const a = P(x, y); g.beginPath(); g.moveTo(a[0], a[1]); const len = (10 + r() * 60) * 0.197; if (r() > 0.5) g.lineTo(a[0] + len, a[1]); else g.lineTo(a[0], a[1] + len * 0.6); g.stroke(); }
  });
  const bsilk = useTex(RW, RH, 20, (g) => {
    RXS.forEach((x0) => { const c = RP(x0 + 38.5, 55); [-5.08, 0, 5.08].forEach((dx) => { g.fillStyle = "#D8C58A"; g.beginPath(); g.arc(-(c[0] + dx), c[1], 1.2, 0, 7); g.fill(); g.fillStyle = "#15181c"; g.beginPath(); g.arc(-(c[0] + dx), c[1], 0.55, 0, 7); g.fill(); }); const rp = RP(x0 + 38.5, 132); [[-3, -8], [3, -8], [-6, 8], [6, 8]].forEach(([a, b]) => { g.fillStyle = "#D8C58A"; g.beginPath(); g.arc(-(rp[0] + a), rp[1] + b, 1.0, 0, 7); g.fill(); }); });
  });
  const relayTop = useTex(15.2, 19.8, 40, (g) => {
    g.fillStyle = "#2E67AE"; g.fillRect(-7.6, -9.9, 15.2, 19.8);
    const gr = g.createLinearGradient(-7.6, -9.9, 7.6, 9.9); gr.addColorStop(0, "rgba(255,255,255,0.14)"); gr.addColorStop(1, "rgba(0,0,0,0.10)"); g.fillStyle = gr; g.fillRect(-7.6, -9.9, 15.2, 19.8);
    g.save(); g.rotate(Math.PI / 2); g.fillStyle = "#EEF4FF"; g.strokeStyle = "#EEF4FF"; g.textBaseline = "middle";
    g.font = "italic 700 2.1px sans-serif"; g.textAlign = "left"; g.fillText("S", -8.2, -5.4); g.lineWidth = 0.12; g.beginPath(); g.moveTo(-8.4, -4.3); g.lineTo(-6.2, -4.3); g.moveTo(-8.4, -3.9); g.lineTo(-6.2, -3.9); g.stroke();
    g.font = "italic 700 1.25px sans-serif"; g.fillText("SONGLE", -4.3, -5.2);
    g.lineWidth = 0.14; g.beginPath(); g.arc(-7.2, -1.6, 1.15, 0, 7); g.stroke(); g.font = "700 0.62px sans-serif"; g.textAlign = "center"; g.fillText("CQC", -7.2, -1.6);
    g.beginPath(); g.moveTo(-4.7, -2.7); g.lineTo(-3.2, -0.3); g.lineTo(-6.2, -0.3); g.closePath(); g.stroke();
    g.font = "700 0.85px sans-serif"; g.textAlign = "left"; g.fillText("c", 3.0, -1.0); g.font = "700 1.25px sans-serif"; g.fillText("UL", 3.5, -1.5); g.font = "700 0.6px sans-serif"; g.fillText("US", 5.1, -0.7); g.font = "700 0.95px sans-serif"; g.fillText("1", 6.5, -2.2);
    g.font = "700 0.95px sans-serif"; g.fillText("10A 250VAC  10A 125VAC", -8.6, 1.5); g.fillText("10A  30VDC  10A  28VDC", -8.6, 3.0);
    g.font = "700 1.2px sans-serif"; g.fillText("SRD-05VDC-SL-C", -8.6, 5.7);
    g.restore();
  });
  const screw = useTex(4, 4, 80, (g) => { const gr = g.createRadialGradient(-0.4, -0.4, 0.2, 0, 0, 1.9); gr.addColorStop(0, "#F2F3F5"); gr.addColorStop(1, "#8F949B"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1.9, 0, 7); g.fill(); g.strokeStyle = "#3b3f45"; g.lineWidth = 0.28; g.beginPath(); g.moveTo(-1.5, -0.2); g.lineTo(1.5, 0.2); g.stroke(); g.beginPath(); g.moveTo(-0.6, -1.4); g.lineTo(0.6, 1.4); g.stroke(); });
  const items = useMemo(() => {
    const it: BoxItem[] = []; const r = rng(21);
    RXS.forEach((x0, i) => {
      const cx = x0 + 38.5; // channel centre px
      const [ccx] = RP(cx, 0);
      // optocoupler (DIP-4) + transistor + diode + led + 2 resistors
      const op = RP(cx + 14, 218); it.push({ x: op[0], z: op[1], w: 6.4, d: 4.6, h: 3.2, c: "#17181B" });
      [-1.27, 1.27].forEach((dz) => { it.push({ x: op[0] + 3.7, z: op[1] + dz, w: 1.4, d: 0.5, h: 0.2, c: "#C9CBD0" }, { x: op[0] - 3.7, z: op[1] + dz, w: 1.4, d: 0.5, h: 0.2, c: "#C9CBD0" }); });
      const q = RP(cx - 18, 208); it.push({ x: q[0], z: q[1], w: 2.4, d: 3.0, h: 1.1, c: "#17181B" });
      const d = RP(cx - 6, 208); it.push({ x: d[0], z: d[1], w: 3.6, d: 1.8, h: 1.4, c: "#8A2A22" }, { x: d[0] - 1.1, z: d[1], w: 0.7, d: 1.85, h: 1.45, c: "#17181B" });
      const l = RP(cx - 27, 225); it.push({ x: l[0], z: l[1], w: 2.0, d: 1.25, h: 0.7, c: "#D9D56A" });
      [[-30, 240], [-20, 242], [-8, 238], [2, 244]].forEach(([dx, dy]) => { const p = RP(cx + dx, dy); it.push({ x: p[0], z: p[1], w: 2.0, d: 1.25, h: 0.5, c: r() > 0.4 ? "#232323" : "#CBC7BA" }); });
      if (i % 2 === 0) { // 4 terminal blocks of 6 screws (one per two relays), small gap between blocks
        const c2 = RP(cx + 39.15, 55); const tb = [c2[0], c2[1]];
        it.push({ x: tb[0], z: tb[1], w: 29.6, d: 10.2, h: 10, c: "#1D4F9E" });
        [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((k) => { it.push({ x: tb[0] + k * 4.95, z: tb[1] + 5.12, w: 3.4, d: 0.14, h: 4.2, y: 1.2, c: "#0A1630" }); it.push({ x: tb[0] + k * 4.95, z: tb[1] - 4.5, w: 2.2, d: 1.2, h: 0.3, y: 10, c: "#244fa0" }); });
      }
      void ccx;
    });
    // 10-pin header (GND IN1..IN8 VCC)
    const hx = RP(292, 258); it.push(...pinRow(10, hx[0], hx[1], "x", 2.54, 8.2, 0, 0.64, "#D8B24A"));
    it.push({ x: hx[0] + 4.5 * 2.54, z: hx[1], w: 10 * 2.54, d: 2.54, h: 2.5, c: "#17181B" });
    // 3-pin jumper header (GND VCC JD-VCC) with a black cap on two pins
    const jh = RP(572, 258); it.push({ x: jh[0] + 1.25, z: jh[1], w: 7.62, d: 2.54, h: 2.5, c: "#17181B" });
    it.push(...pinRow(3, jh[0] - 1.27 + 1.27, jh[1], "x", 2.54, 6.0, 2.5, 0.64, "#D8B24A"));
    it.push({ x: jh[0] + 1.27 + 1.27, z: jh[1], w: 5.5, d: 2.7, h: 6.0, y: 2.5, c: "#101012" });
    // power LED + extra smd
    const pl = RP(268, 245); it.push({ x: pl[0], z: pl[1], w: 2.0, d: 1.25, h: 0.7, c: "#CFE8A0" });
    return it;
  }, []);
  const relayRot = useMemo(() => RXS.map((x0) => RP(x0 + 38.5, 132)), []);
  const holes = useMemo(() => [[-RW / 2 + 4, -RH / 2 + 4, 1.6], [RW / 2 - 4, -RH / 2 + 4, 1.6], [-RW / 2 + 4, RH / 2 - 4, 1.6], [RW / 2 - 4, RH / 2 - 4, 1.6]] as [number, number, number][], []);
  return (
    <group>
      <Pcb W={RW} H={RH} mask="#17448A" silk={silk} backSilk={bsilk} holes={holes} r={1.5} />
      <Boxes items={items} />
      {relayRot.map((p, i) => <Part key={i} x={p[0]} z={p[1]} w={13.9} d={19.8} h={15.3} c="#2E67AE" metal={0.05} rough={0.4} map={relayTop} />)}
      {[0, 2, 4, 6].flatMap((i) => { const tb = RP(RXS[i] + 38.5 + 39.15, 55); return [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k, j) => <Cyl key={`${i}-${j}`} x={tb[0] + k * 4.95} z={tb[1] - 0.6} r={1.9} h={0.8} y={10} c="#B9BDC4" metal={0.8} rough={0.3} topMap={screw} seg={28} />); })}
    </group>
  );
};

/* ---------------------------------------------------------------- MQ-2 gas sensor module (32 x 20.1) */
const MW = 32, MH = 20.1;
const MP = (x: number, y: number): [number, number] => [(x / 613 - 0.5) * MW, (y / 386 - 0.5) * MH];
export const MQ2_3D: React.FC<{ back?: boolean }> = () => {
  const silk = useTex(MW, MH, 40, (g) => {
    g.strokeStyle = "rgba(70,140,235,0.55)"; g.lineWidth = 0.35; g.beginPath(); let p = MP(430, 90); g.moveTo(p[0], p[1]); p = MP(430, 270); g.lineTo(p[0], p[1]); p = MP(478, 250); g.lineTo(p[0], p[1]); p = MP(478, 80); g.lineTo(p[0], p[1]); p = MP(545, 40); g.lineTo(p[0], p[1]); g.stroke();
    const t = MP(497, 190); mkText(g, "Flying-Fish", t[0], t[1], 1.9, -Math.PI / 2);
    [120, 168, 215, 262].forEach((y) => { const c = MP(565, y); g.fillStyle = "#C9CBD0"; g.beginPath(); g.arc(c[0], c[1], 1.15, 0, 7); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(c[0], c[1], 0.55, 0, 7); g.fill(); });
    [[290, 320], [395, 320]].forEach(([x, y]) => { const c = MP(x, y); g.fillStyle = "#C9CBD0"; g.fillRect(c[0] - 0.9, c[1] - 0.9, 1.8, 1.8); });
  });
  const bsilk = useTex(MW, MH, 40, (g) => {
    mkText(g, "MH", 3.2, -3.4, 1.7); mkText(g, "MQ Sensor", 3.2, 0.2, 1.7);
    ["AO", "DO", "GND", "VCC"].forEach((s2, i) => mkText(g, s2, -7.3, 4.3 - i * 2.9, 1.7, 0, true));
    mkText(g, "DOUT_LED", 8.2, 3.2, 1.2, -Math.PI / 2, true); mkText(g, "POWER_LED", -3.6, 3.4, 1.2, -Math.PI / 2, true);
  });
  const mesh = useTex(16, 16, 40, (g) => {
    g.fillStyle = "#A7A7A0"; g.fillRect(-8, -8, 16, 16); g.strokeStyle = "#D6D6CE"; g.lineWidth = 0.05;
    for (let i = -8; i <= 8; i += 0.28) { g.beginPath(); g.moveTo(i, -8); g.lineTo(i + 8, 8); g.stroke(); g.beginPath(); g.moveTo(i, -8); g.lineTo(i - 8, 8); g.stroke(); }
    g.strokeStyle = "#7d7d77"; g.lineWidth = 0.05; for (let i = -8; i <= 8; i += 0.28) { g.beginPath(); g.moveTo(i, -8); g.lineTo(i, 8); g.stroke(); }
  });
  const holes = useMemo(() => [[52, 53], [562, 47], [52, 340], [565, 335]].map(([x, y]) => [...MP(x, y), 1.6] as [number, number, number]), []);
  const cap = MP(215, 195);
  const mqBack: BoxItem[] = useMemo(() => {
    // authored in world x, with z negated (group is rotated to hang under the board)
    const it: BoxItem[] = [];
    it.push({ x: -3.8, z: -4.9, w: 5.0, d: 4.0, h: 1.7, c: "#17181B" });
    for (let i = 0; i < 4; i++) it.push({ x: -5.4 + i * 1.27 * 1.0, z: -4.9 + 2.6, w: 0.45, d: 1.1, h: 0.25, c: "#C9CBD0" }, { x: -5.4 + i * 1.27, z: -4.9 - 2.6, w: 0.45, d: 1.1, h: 0.25, c: "#C9CBD0" });
    it.push({ x: 13.4, z: 0.1, w: 2.6, d: 10.4, h: 2.5, c: "#17181B" });
    [[-10.5, -6.8, "#D9D56A"], [-10.5, -1.5, "#3AA655"], [9.8, 6.8, "#D9D56A"], [9.8, 1.5, "#D9D56A"]].forEach(([x, z, c]) => it.push({ x: x as number, z: z as number, w: 2.0, d: 1.25, h: 0.7, c: c as string }));
    [[-11, 2.6], [-11, 5.2], [-8, 7.2], [10, -7.4], [10, -4.0], [5, 7.4]].forEach(([x, z]) => it.push({ x, z, w: 1.25, d: 2.0, h: 0.5, c: "#1d1d1f" }));
    return it;
  }, []);
  const pins: BoxItem[] = useMemo(() => [120, 168, 215, 262].map((y) => { const p = MP(565, y); return { x: p[0] + 5.5, z: p[1], w: 11, d: 0.8, h: 0.8, y: 0.3, c: "#8C9098" }; }), []);
  return (
    <group>
      <Pcb W={MW} H={MH} mask="#1B53A3" silk={silk} backSilk={bsilk} holes={holes} r={0.6} />
      <Boxes items={pins} metal={0.85} rough={0.28} />
      <group position={[0, T, 0]} rotation={[Math.PI, 0, 0]}>
        <Boxes items={mqBack} metal={0.2} rough={0.5} />
        <Part x={-1.5} z={-3.6} w={9.6} d={4.8} h={5.2} c="#1E4FD6" metal={0.05} rough={0.4} />
        <Cyl x={-1.5} z={-3.6} r={1.5} h={0.2} y={5.2} c="#E8E6DE" metal={0.5} rough={0.4} />
      </group>
      <Cyl x={cap[0]} z={cap[1]} r={9.2} h={0.9} c="#CFCFC8" metal={0.9} rough={0.28} seg={64} />
      <Cyl x={cap[0]} z={cap[1]} r={8.5} rt={8.4} h={8.6} y={0.9} c="#C9C9C2" metal={0.9} rough={0.3} seg={64} />
      <Cyl x={cap[0]} z={cap[1]} r={7.3} h={0.15} y={9.45} c="#A9A9A2" metal={0.4} rough={0.55} seg={64} topMap={mesh} />
    </group>
  );
};

/* ---------------------------------------------------------------- DHT22 / AM2302 module */
export const DHT22_3D: React.FC = () => {
  const W = 16.4, H = 36;
  const silk = useTex(W, H, 40, (g) => {
    g.strokeStyle = "#D8D8D8"; g.lineWidth = 0.22; g.strokeRect(-6.6, 7.6, 13.2, 9.4);
    mkText(g, "+", -5.0, 16.0, 2.2); mkText(g, "out", 0, 16.0, 1.9); mkText(g, "\u2212", 5.0, 16.0, 2.2);
  });
  const bsilk = useTex(W, H, 40, (g) => {
    g.strokeStyle = "#E6E6E6"; g.lineWidth = 0.25; g.beginPath(); g.arc(0, -8.2, 6.3, 0, 7); g.stroke(); g.strokeRect(-2.6, -10.8, 5.2, 5.2);
    [-3.4, -1.1, 1.1, 3.4].forEach((x) => { g.fillStyle = "#C9CBD0"; g.beginPath(); g.arc(x, -3.6, 0.8, 0, 7); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(x, -3.6, 0.38, 0, 7); g.fill(); });
    [-2.54, 0, 2.54].forEach((x) => { g.fillStyle = "#C9CBD0"; g.beginPath(); g.arc(x, 14.8, 0.95, 0, 7); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(x, 14.8, 0.42, 0, 7); g.fill(); });
    mkText(g, "\u2212", -2.54, 12.6, 1.9); mkText(g, "out", 0, 12.6, 1.6); mkText(g, "+", 2.54, 12.6, 1.9);
    g.strokeStyle = "#C9CBD0"; g.lineWidth = 0.5; g.beginPath(); g.arc(0, 8.2, 2.6, 0, 7); g.stroke();
  });
  const GL = 19.5, GW = 15.1;
  const grid = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-GW / 2, -GL / 2); s.lineTo(GW / 2, -GL / 2); s.lineTo(GW / 2, GL / 2); s.lineTo(-GW / 2, GL / 2); s.closePath();
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const sw = 2.35, sd = 2.45; const x0 = -GW / 2 + 1.5 + c * (sw + 1.2), y0 = -GL / 2 + 1.3 + r * (sd + 1.1);
      const h = new THREE.Path(); h.moveTo(x0, y0); h.lineTo(x0, y0 + sd); h.lineTo(x0 + sw, y0 + sd); h.lineTo(x0 + sw, y0); h.closePath(); s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 6.6, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
  }, []);
  const holes = useMemo(() => [[0, 10.6, 1.7]] as [number, number, number][], []);
  const gz = -H / 2 + GL / 2;
  return (
    <group>
      <Pcb W={W} H={H} mask="#17181C" silk={silk} backSilk={bsilk} holes={holes} r={0.6} />
      <Part x={0} z={gz} w={GW} d={GL} h={1.1} c="#0E1A30" />
      <mesh geometry={grid} position={[0, T + 1.1, gz]}><meshStandardMaterial color="#F3F3EF" roughness={0.45} /></mesh>
      <Part x={0} z={-H / 2 + GL + 2.75} w={GW} d={5.5} h={7.7} c="#F3F3EF" rough={0.45} metal={0.02} />
      <Part x={0} z={-H / 2 - 1.9} w={7.0} d={4.0} h={2.4} c="#F3F3EF" rough={0.45} metal={0.02} />
      <Cyl x={0} z={-H / 2 - 2.0} r={1.25} h={0.05} y={2.4} c="#2a2a2c" seg={24} />
      <Cyl x={0} z={10.6} r={3.3} h={0.1} y={0} c="#C9CBD0" metal={0.8} rough={0.3} seg={40} />
      <Part x={0} z={14.8} w={7.8} d={2.54} h={2.5} c="#17181B" />
      {[-2.54, 0, 2.54].map((x, i) => (
        <group key={i}>
          <mesh position={[x, T + 1.25, 14.8]}><boxGeometry args={[0.8, 0.8, 0.8]} /><meshStandardMaterial color="#E3C25A" metalness={0.6} roughness={0.3} /></mesh>
          <mesh position={[x, T + 1.25, 14.8 + 7]}><boxGeometry args={[0.9, 0.9, 14]} /><meshStandardMaterial color="#8C9098" metalness={0.5} roughness={0.35} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------------------------------------------------------------- BH1750 (GY-302 style) 14.4 x 19.2 */
const BW = 14.4, BH = 19.2;
const BP = (x: number, y: number): [number, number] => [(x / 675 - 0.5) * BW, (y / 900 - 0.5) * BH];
export const BH1750_3D: React.FC = () => {
  const silk = useTex(BW, BH, 60, (g) => {
    const t = BP(365, 462); mkText(g, "BH1750", t[0], t[1], 1.75);
    g.strokeStyle = "rgba(80,145,240,0.6)"; g.lineWidth = 0.2; g.beginPath(); let p = BP(150, 330); g.moveTo(p[0], p[1]); p = BP(220, 250); g.lineTo(p[0], p[1]); p = BP(540, 250); g.lineTo(p[0], p[1]); p = BP(600, 340); g.lineTo(p[0], p[1]); p = BP(560, 560); g.lineTo(p[0], p[1]); p = BP(160, 560); g.lineTo(p[0], p[1]); g.closePath(); g.stroke();
    g.fillStyle = WHITE; let a = BP(60, 500); g.fillRect(a[0], a[1], 1.0, 0.45); a = BP(60, 545); g.fillRect(a[0], a[1], 1.0, 0.45);
    [75, 207, 340, 472, 605].forEach((x) => { const c = BP(x, 830); g.fillStyle = "#D9DBDF"; g.beginPath(); g.arc(c[0], c[1], 1.1, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(c[0], c[1], 0.5, 0, 7); g.fill(); });
  });
  const bsilk = useTex(BW, BH, 60, (g) => {
    mkText(g, "GY-302", 3.4, -3.0, 1.5, -Math.PI / 2);
    ["VCC", "GND", "SCL", "SDA", "ADDR"].forEach((s2, i) => mkText(g, s2, (i - 2) * 2.54, 4.8, 1.9, -Math.PI / 2, true));
    [-2, -1, 0, 1, 2].forEach((i) => { g.fillStyle = "#D9DBDF"; g.beginPath(); g.arc(i * 2.54, 8.3, 1.0, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(i * 2.54, 8.3, 0.5, 0, 7); g.fill(); });
  });
  const bhHeader: BoxItem[] = useMemo(() => {
    const hz = BP(340, 830)[1]; const o: BoxItem[] = [{ x: 0, z: hz, w: 12.7, d: 2.54, h: 2.5, c: "#17181B" }];
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 2.54; o.push({ x, z: hz, w: 0.8, d: 0.8, h: 7.5, y: 2.5, c: "#E3C25A" }); }
    return o;
  }, []);
  const holes = useMemo(() => [[112, 138], [572, 138]].map(([x, y]) => [...BP(x, y), 1.7] as [number, number, number]), []);
  const items = useMemo(() => {
    const it: BoxItem[] = [];
    const smd = (px: number, py: number, w: number, d: number, c: string, h = 0.5) => { const p = BP(px, py); it.push({ x: p[0], z: p[1], w, d, h, c }); it.push({ x: p[0] - w / 2 + 0.2, z: p[1], w: 0.4, d: d + 0.05, h: h + 0.05, c: "#C9CBD0" }, { x: p[0] + w / 2 - 0.2, z: p[1], w: 0.4, d: d + 0.05, h: h + 0.05, c: "#C9CBD0" }); };
    smd(340, 155, 2.8, 1.2, "#CBBF9E"); smd(340, 232, 2.8, 1.2, "#1d1d1f");
    smd(45, 650, 1.2, 2.8, "#1d1d1f"); smd(130, 650, 1.2, 2.8, "#1d1d1f"); smd(208, 650, 1.2, 2.8, "#1d1d1f");
    smd(283, 650, 1.2, 2.8, "#C9B98F"); smd(358, 650, 1.2, 2.8, "#C9B98F"); smd(630, 652, 1.2, 2.8, "#C9B98F");
    smd(440, 598, 1.3, 1.1, "#CFCFCF", 0.4);
    const sot = BP(487, 645); it.push({ x: sot[0], z: sot[1], w: 1.6, d: 2.6, h: 1.0, c: "#17181B" });
    const ic = BP(342, 350); it.push({ x: ic[0], z: ic[1], w: 3.1, d: 1.9, h: 0.9, c: "#15161A" }, { x: ic[0] - 0.4, z: ic[1], w: 0.9, d: 1.0, h: 0.95, c: "#0b0b0d" });
    [-0.65, 0, 0.65].forEach((dz) => it.push({ x: ic[0] - 1.65, z: ic[1] + dz, w: 0.5, d: 0.3, h: 0.2, c: "#C9CBD0" }, { x: ic[0] + 1.65, z: ic[1] + dz, w: 0.5, d: 0.3, h: 0.2, c: "#C9CBD0" }));
    return it;
  }, []);
  return (
    <group>
      <Pcb W={BW} H={BH} mask="#1B4FA0" silk={silk} backSilk={bsilk} holes={holes} r={0.5} />
      <Boxes items={items} />
      <Boxes items={bhHeader} metal={0.5} rough={0.35} />
    </group>
  );
};
