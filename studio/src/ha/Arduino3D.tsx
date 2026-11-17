import React, { useMemo } from "react";
import * as THREE from "three";
import { Boxes, BoxItem, Pcb, Part, Cyl, T, useMmCanvas } from "./kit";

const W = 68.58, H = 53.34;
// mapping from the real photo (p9.jpg) pixels to board millimetres (board spans x 460..1315, y 112..792)
const SX = 855 / W, SZ = 680 / H, CX = 887.5, CZ = 452;
const X = (x: number) => (x - CX) / SX, Z = (y: number) => (y - CZ) / SZ;
const PX = (x: number, y: number): [number, number] => [X(x), Z(y)];
const BLUE = "#1A2C78";
const WHITE = "#F2F6FF";
function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// pin positions (mm, board centre = 0) -- same on silk and 3D
const ANA = Array.from({ length: 6 }, (_, i) => -31.5 + 2.54 * i);          // A5..A0
const PWR = Array.from({ length: 8 }, (_, i) => -10.5 + 2.54 * i);          // VIN GND GND 5V 3.3V RESET IOREF NC
const DA = Array.from({ length: 8 }, (_, i) => -32.7 + 2.54 * i);           // 0..7
const DB = Array.from({ length: 10 }, (_, i) => -7.5 + 2.54 * i);           // 8..13 GND AREF SDA SCL
const ZT = -25.2, ZB = 25.2;

const OUT: [number, number][] = [[478, 112], [978, 112], [986, 126], [1296, 126], [1315, 145], [1315, 775], [1298, 792], [478, 792], [460, 774], [460, 130]].map(([x, y]) => PX(x, y));

const silkTex = (g: CanvasRenderingContext2D) => {
  const txt = (s: string, mx: number, mz: number, size: number, rot = 0, col = WHITE, bold = true, al: CanvasTextAlign = "center") => { g.save(); g.translate(mx, mz); g.rotate(rot); g.fillStyle = col; g.font = `${bold ? "700 " : ""}${size}px "DejaVu Sans Mono", Menlo, monospace`; g.textAlign = al; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore(); };
  const wbox = (cx: number, cz: number, w: number, h: number, s: string, size: number, rot = 0) => { g.save(); g.translate(cx, cz); g.rotate(rot); g.fillStyle = WHITE; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = "#14215E"; g.font = `700 ${size}px "DejaVu Sans Mono", Menlo, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore(); };
  const obox = (x0: number, z0: number, x1: number, z1: number, w = 0.3) => { g.strokeStyle = WHITE; g.lineWidth = w; g.strokeRect(x0, z0, x1 - x0, z1 - z0); };
  const line = (x0: number, z0: number, x1: number, z1: number, w = 0.3) => { g.strokeStyle = WHITE; g.lineWidth = w; g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.stroke(); };
  // faint copper traces
  const r = rng(7); g.strokeStyle = "rgba(70,130,220,0.5)"; g.lineWidth = 0.3;
  for (let i = 0; i < 80; i++) { const a = PX(480 + r() * 820, 160 + r() * 600); g.beginPath(); g.moveTo(a[0], a[1]); const h = r() > 0.5; const len = 2 + r() * 8; g.lineTo(a[0] + (h ? len : 0), a[1] + (h ? 0 : len)); g.stroke(); }
  // top labels
  ["A5", "A4", "A3", "A2", "A1", "A0"].forEach((s, i) => txt(s, ANA[i], -20.8, 1.75));
  line(X(505), Z(236), X(690), Z(236)); line(X(728), Z(236), X(990), Z(236));
  wbox(X(628), Z(225), 10.5, 1.9, "ANALOG IN", 1.45); wbox(X(766), Z(229), 6.2, 1.9, "POWER", 1.5);
  ["VIN", "", "", "5V", "3.3V", "RESET", "IOREF"].forEach((s, i) => { if (s) txt(s, PWR[i], -23.0, 1.8, -Math.PI / 2, WHITE, true, "right"); });
  wbox((PWR[1] + PWR[2]) / 2, -21.2, 5.2, 2.2, "GND", 1.7);
  // bottom labels (rotated, bright)
  ["RX←0", "TX↑1", "2", "~3", "4", "~5", "~6", "7"].forEach((s, i) => txt(s, DA[i], 23.0, i < 2 ? 1.5 : 1.8, -Math.PI / 2, WHITE, true, "left"));
  ["8", "~9", "~10", "~11", "12", "13", "", "AREF", "SDA", "SCL"].forEach((s, i) => { if (s) txt(s, DB[i], 23.0, 1.8, -Math.PI / 2, WHITE, true, "left"); });
  wbox(DB[6], 20.6, 5.0, 2.4, "GND", 1.6, -Math.PI / 2);
  wbox(X(862), Z(676), 15.5, 1.9, "DIGITAL (PWM~)", 1.45);
  // UART/RTC header labels
  const ux = [X(1025), X(1057), X(1089)];
  txt("VRTC", ux[0], -23.0, 1.6, -Math.PI / 2, WHITE, true, "right"); wbox(ux[1], -21.0, 4.4, 2.2, "GND", 1.5, -Math.PI / 2); txt("OFF", ux[2], -23.0, 1.6, -Math.PI / 2, WHITE, true, "right");
  // logo + names
  g.strokeStyle = WHITE; g.lineWidth = 0.7; const L = PX(845, 632); g.beginPath();
  g.ellipse(L[0] - 1.9, L[1], 1.9, 1.7, 0, 0, Math.PI * 2); g.ellipse(L[0] + 1.9, L[1], 1.9, 1.7, 0, 0, Math.PI * 2); g.stroke();
  g.fillStyle = WHITE; g.fillRect(L[0] - 3.0, L[1] - 0.18, 2.0, 0.36); g.fillRect(L[0] + 1.0, L[1] - 0.18, 2.0, 0.36); g.fillRect(L[0] + 1.82, L[1] - 1.0, 0.36, 2.0);
  const A = PX(865, 595); txt("ARDUINO", A[0], A[1], 2.1, -0.05);
  obox(X(800), Z(525), X(915), Z(552)); line(X(854), Z(525), X(854), Z(552), 0.25); txt("UNO", X(827), Z(538.5), 2.2); txt("R4", X(885), Z(538.5), 2.2);
  wbox(X(884), Z(504), 7.2, 2.4, "WIFI", 2.0); txt("V1744", X(808), Z(504), 1.2, 0, WHITE, false);
  txt("ICSP", X(497), Z(526), 1.5, 0); txt("TX", X(1012), Z(578), 1.5); txt("RX", X(1012), Z(548), 1.5); txt("L", X(1002), Z(650), 1.5);
  txt("RESET", X(1237), Z(690), 1.7, -0.08);
  txt("ESP32-S3", X(1110), Z(318), 0.01, 0);
};

const BP = (x: number, y: number): [number, number] => [((900 - x) / 900 - 0.5) * W, ((700 - y) / 700 - 0.5) * H]; // positions turned 180deg (new front orientation), text stays upright
const backTex = (g: CanvasRenderingContext2D) => {
  const t = (s: string, x: number, y: number, size: number, rot = 0, col = "#EAF0FA", al: CanvasTextAlign = "center") => { const [a, b] = BP(x, y); g.save(); g.translate(a, b); g.rotate(rot); g.fillStyle = col; g.font = `700 ${size}px "DejaVu Sans Mono", Menlo, monospace`; g.textAlign = al; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore(); };
  const bx = (x0: number, y0: number, x1: number, y1: number, w = 0.3) => { const a = BP(x0, y0), b = BP(x1, y1); g.strokeStyle = "#EAF0FA"; g.lineWidth = w; g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
  const pad = (x: number, y: number, r = 0.85) => { const [a, b] = BP(x, y); g.fillStyle = "#D8C58A"; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.fillStyle = "#15181c"; g.beginPath(); g.arc(a, b, r * 0.45, 0, 7); g.fill(); };
  // header pads along top and bottom edges
  for (let i = 0; i < 18; i++) pad(130 + i * 25.5, 20); for (let i = 0; i < 14; i++) pad(110 + i * 25.5 + 310 * 0 + 0, 678);
  // logo + names
  g.strokeStyle = "#EAF0FA"; g.lineWidth = 1.0; const [lx, lz] = BP(190, 232); g.beginPath(); g.ellipse(lx - 2.4, lz, 2.4, 2.1, 0, 0, 7); g.ellipse(lx + 2.4, lz, 2.4, 2.1, 0, 0, 7); g.stroke();
  t("ARDUINO", 190, 290, 2.4); bx(320, 160, 510, 205); t("UNO R4", 415, 182, 2.6); bx(320, 215, 450, 255); t("WIFI", 385, 235, 2.6);
  t("DESIGNED AND ASSEMBLED IN ITALY", 340, 330, 1.35); t("OPEN SOURCE IS \u2665", 245, 378, 1.5);
  bx(110, 430, 535, 505, 0.25); ["WEEE", "KC", "CE", "FC", "UK CA", "IC"].forEach((s, i) => t(s, 150 + i * 70, 468, 1.5));
  t("FCC ID:2AN9S-ABX00087  IC:26792-ABX00087", 330, 563, 1.0); t("SKU:ABX00087 RoHS\u2713", 190, 585, 1.0);
  t("ESP_DOWNLOAD", 590, 58, 1.0); t("ESP_EN", 690, 70, 1.0); t("GND", 690, 105, 1.0); t("DN", 730, 178, 1.0); t("DP", 790, 178, 1.0); t("VUSB", 722, 208, 1.0); t("GND", 800, 210, 1.0); t("RA4M1", 745, 272, 1.0); t("USB", 745, 292, 1.0); t("V1.2", 790, 632, 1.0);
  [[610, 90], [630, 90], [650, 90], [610, 108], [630, 108], [650, 108]].forEach(([x, y]) => pad(x, y, 0.7));
};
export const Arduino3D: React.FC = () => {
  const silk = useMmCanvas(W, H, 26, (g) => silkTex(g), []);
  const bsilk = useMmCanvas(W, H, 24, (g) => backTex(g), []);
  const holes = useMemo(() => [[1128, 150], [1120, 772], [500, 607]].map(([x, y]) => [...PX(x, y), 1.6] as [number, number, number]), []);
  const items = useMemo(() => {
    const it: BoxItem[] = [];
    const r = rng(11);
    // female headers (black body + square sockets)
    const hdr = (xs: number[], z: number) => {
      const a = xs[0], b = xs[xs.length - 1];
      it.push({ x: (a + b) / 2, z, w: b - a + 2.54, d: 2.54, h: 8.4, c: "#161719" });
      xs.forEach((x) => it.push({ x, z, w: 1.0, d: 1.0, h: 0.05, y: 8.4, c: "#000000" }));
    };
    hdr(ANA, ZT); hdr(PWR, ZT); hdr(DA, ZB); hdr(DB, ZB);
    // male headers
    const male = (cx: number, cz: number, nx: number, nz: number) => {
      it.push({ x: cx, z: cz, w: nx * 2.54, d: nz * 2.54, h: 2.5, c: "#1B1C1F" });
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) it.push({ x: cx + (i - (nx - 1) / 2) * 2.54, z: cz + (j - (nz - 1) / 2) * 2.54, w: 0.64, d: 0.64, h: 5.8, y: 2.5, c: "#D8B24A" });
    };
    const ux = (X(1025) + X(1089)) / 2; male(ux, Z(147), 3, 1);               // VRTC GND OFF
    male(...PX(494, 468), 2, 3);                                              // ICSP 2x3
    male(...PX(1074, 650), 3, 2);                                             // 3x2 (SPI)
    { const [x, z] = PX(500, 386); it.push({ x, z, w: 5.4, d: 2.7, h: 2.4, c: "#15161A" }); }
    // LED matrix 12x8 (all off, like the photo)
    const cp = 290 / 11 / SX, rp = 204 / 7 / SZ; const [mx0, mz0] = PX(590, 268);
    for (let r2 = 0; r2 < 8; r2++) for (let c2 = 0; c2 < 12; c2++) {
      const x = mx0 + c2 * cp, z = mz0 + r2 * rp;
      it.push({ x, z, w: 1.5, d: 0.8, h: 0.5, c: "#F1EFE8", rot: 0.62 });
      it.push({ x, z, w: 0.5, d: 0.45, h: 0.12, y: 0.5, c: "#D9D5C9", rot: 0.62 });
    }
    // SMD passives in free zones (px boxes)
    const zones: [number, number, number, number][] = [[560, 600, 575, 690], [760, 560, 990, 600], [1040, 560, 1200, 690], [1010, 300, 1050, 345], [545, 540, 575, 580], [930, 400, 1040, 470], [1110, 250, 1150, 290]];
    for (let k = 0; k < 90; k++) {
      const zz = zones[Math.floor(r() * zones.length)];
      const [x, z] = PX(zz[0] + r() * (zz[2] - zz[0]), zz[1] + r() * (zz[3] - zz[1])); const h = r() > 0.5; const dk = r() > 0.45;
      it.push({ x, z, w: h ? 1.6 : 0.8, d: h ? 0.8 : 1.6, h: 0.45, c: dk ? "#2A2622" : "#C9C3B5" });
      it.push({ x, z, w: h ? 0.35 : 0.85, d: h ? 0.85 : 0.35, h: 0.5, c: "#B9BCC2" });
    }
    // regulator SOT-223
    { const [x, z] = PX(973, 258); it.push({ x, z, w: 4.6, d: 4.0, h: 1.6, c: "#161616" }); const [tx, tz] = PX(980, 212); it.push({ x: tx, z: tz, w: 3.2, d: 2.6, h: 0.7, c: "#B8BBC1" }); [-1.6, 0, 1.6].forEach((o) => it.push({ x: x + o, z: z + 3.0, w: 0.9, d: 1.6, h: 0.3, c: "#B8BBC1" })); }
    // small ICs + tantalum caps
    { const [x, z] = PX(972, 396); it.push({ x, z, w: 4.4, d: 3.4, h: 1.0, c: "#17171A" }); }
    { const [x, z] = PX(1075, 540); it.push({ x, z, w: 4.8, d: 2.4, h: 1.0, c: "#17171A" }); }
    { const [x, z] = PX(1195, 535); it.push({ x, z, w: 3.4, d: 5.2, h: 1.9, c: "#1D1D20" }); it.push({ x: x - 1.2, z, w: 0.6, d: 5.2, h: 0.1, y: 1.9, c: "#C8C8C8" }); }
    { const [x, z] = PX(1085, 243); it.push({ x, z, w: 2.4, d: 2.2, h: 1.6, c: "#1D1D20" }); }
    [[925, 415], [925, 438], [925, 460]].forEach(([a, b]) => { const [x, z] = PX(a, b); it.push({ x, z, w: 1.9, d: 1.2, h: 0.6, c: "#2A2622" }); it.push({ x: x + 1.0, z, w: 0.4, d: 1.2, h: 0.65, c: "#B9BCC2" }); });
    // JST-SH (white)
    { const [x, z] = PX(492, 292); it.push({ x, z, w: 4.8, d: 6.2, h: 4.0, c: "#F4F2EA" }); }
    return it;
  }, []);
  const shield = useMmCanvas(14, 14, 40, (g) => {
    const gr = g.createLinearGradient(-7, -7, 7, 7); gr.addColorStop(0, "#E6E8EB"); gr.addColorStop(0.5, "#CBCED3"); gr.addColorStop(1, "#DCDFE3"); g.fillStyle = gr; g.fillRect(-7, -7, 14, 14);
    g.fillStyle = "#555"; g.font = "700 0.85px sans-serif"; g.textAlign = "left"; g.save(); g.rotate(-Math.PI / 2); g.fillText("ESP32-S3-MINI-1", -5.4, 0.1); g.font = "700 0.55px sans-serif"; g.fillText("FCC ID:2AC7Z-ESPS3MINI1", -5.4, 1.2); g.restore();
    g.fillStyle = "#333"; g.beginPath(); g.arc(-5.6, -5.6, 0.45, 0, 7); g.fill();
  }, []);
  const mcu = useMmCanvas(10, 10, 40, (g) => { g.fillStyle = "#121214"; g.fillRect(-5, -5, 10, 10); g.fillStyle = "#70737A"; g.font = "700 0.8px monospace"; g.textAlign = "center"; ["R7FA4M1", "AB3TFM", "504AZ01"].forEach((s, i) => g.fillText(s, 0.3, -0.8 + i * 1.2)); g.beginPath(); g.arc(-3.6, 3.6, 0.5, 0, 7); g.fill(); }, []);
  const ind = useMmCanvas(5, 4.4, 40, (g) => { g.fillStyle = "#3A322C"; g.fillRect(-2.5, -2.2, 5, 4.4); g.fillStyle = "#EEE"; g.font = "700 1.3px monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("100", 0, 0); }, []);
  const [ex, ez] = PX(1146, 390), [mx, mz] = PX(648, 568), [ux, uz] = PX(1280, 605), [dx, dz] = PX(1251, 217), [bx, bz] = PX(1235, 752), [ix, iz] = PX(937, 332);
  const pins: BoxItem[] = useMemo(() => {
    const o: BoxItem[] = []; const [cx, cz] = PX(648, 568);
    for (let i = 0; i < 16; i++) { const t = -4.4 + i * 0.585; o.push({ x: cx + t, z: cz - 5.35, w: 0.3, d: 0.9, h: 0.15, c: "#C7CACF" }, { x: cx + t, z: cz + 5.35, w: 0.3, d: 0.9, h: 0.15, c: "#C7CACF" }, { x: cx - 5.35, z: cz + t, w: 0.9, d: 0.3, h: 0.15, c: "#C7CACF" }, { x: cx + 5.35, z: cz + t, w: 0.9, d: 0.3, h: 0.15, c: "#C7CACF" }); }
    return o;
  }, []);
  const anten = PX(1270, 390);
  return (
    <group>
      <Pcb W={W} H={H} mask={BLUE} silk={silk} backSilk={bsilk} pts={OUT} holes={holes} />
      <Boxes items={items} />
      <Boxes items={pins} metal={0.8} rough={0.3} />
      {/* USB-C (silver) at the right edge */}
      <Part x={ux + 0.8} z={uz} w={7.2} d={10.2} h={3.3} c="#C8CBD0" metal={0.85} rough={0.3} />
      <Part x={ux + 4.3} z={uz} w={0.4} d={7.4} h={1.6} y={0.9} c="#0a0a0a" />
      {/* DC jack (black) at the top right */}
      <Part x={dx + 0.4} z={dz} w={16} d={10.8} h={11} c="#17181A" metal={0.15} rough={0.6} />
      <Part x={dx + 8.5} z={dz} w={0.4} d={3.4} h={4.6} y={3} c="#050505" />
      {/* reset button */}
      <Part x={bx} z={bz} w={7.6} d={6.4} h={3.4} c="#B4B7BD" metal={0.8} rough={0.35} />
      <Cyl x={bx} z={bz} r={1.4} h={1.2} y={3.4} c="#F4F4F2" rough={0.5} />
      {/* inductor "100" */}
      <Part x={ix} z={iz} w={5} d={4.4} h={3.0} c="#3A322C" map={ind} />
      {/* ESP32-S3 module: silver shield + antenna board (right) */}
      <Part x={ex} z={ez} w={13.8} d={14.1} h={2.4} c="#D8DBDF" metal={0.8} rough={0.35} map={shield} />
      <Part x={anten[0] - 0.2} z={anten[1]} w={6.0} d={14.1} h={0.9} c="#101012" />
      {[-5, -3, -1, 1, 3, 5].map((k, i) => <Part key={i} x={anten[0] - 0.2} z={anten[1] + k} w={4.4} d={0.5} h={0.12} y={0.9} c="#C9A24A" metal={0.6} />)}
      {/* RA4M1 MCU */}
      <Part x={mx} z={mz} w={10} d={10} h={1.4} c="#101012" map={mcu} />
    </group>
  );
};
