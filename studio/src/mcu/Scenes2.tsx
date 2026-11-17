import React from "react";
import { AbsoluteFill } from "remotion";
import { BOARDS } from "./boards";
import { Icon } from "./Icons";
import { AppTag, Badge, Hi, Photo, SpecRow, Tag, Title } from "./Parts";
import { SERIF, MONO } from "./fonts";
import { BOARD_ORDER, BoardId, theme } from "./theme";
import { specs } from "./specs";
import { LE, LS, appear, clamp, count, decay, lerp, prog, w } from "./common";

const ML = 154;
const G = theme.gold;
const rowY = (i: number) => 262 + i * 100;

/* ======================================================= 4: ESP32 */
export const S4Esp: React.FC<{ t: number }> = ({ t }) => {
  const col = theme.boards.esp32;
  const A = "s4a", B = "s4b", C = "s4c", D = "s4d", E = "s4e", F = "s4f", Gg = "s4g", Hh = "s4h";
  const PH = 720, PW = PH * BOARDS.esp32.ar;
  const enter = appear(t, LS(A) - 0.4, 1.0);
  const tit = appear(t, w(A, "esp32") - 0.3, 0.9);
  const fam = appear(t, w(B, "family") - 0.1, 0.8);
  const tCore = w(C, "two"), tClk = w(C, "240"), tFif = w(D, "fifteen"), tRam = w(D, "520"), tWifi = w(F, "wi-fi"), tBt = w(F, "bluetooth");
  const rowsOut = prog(t, LS(Gg) - 0.15, LS(Gg) + 0.35);
  const mod = prog(t, LS(C) + 0.1, LS(C) + 0.9) * (1 - 0.7 * prog(t, tClk + 0.6, tClk + 1.2));
  const demoIn = appear(t, LS(Gg) + 0.2, 0.6);
  // phone -> lamp part, then dashboard part
  const tSwitch = w(Gg, "switch"), tPhone = w(Gg, "phone"), tSend = w(Gg, "send");
  const lampPart = demoIn * (1 - prog(t, tSend - 0.3, tSend + 0.2));
  const lampOn = prog(t, tPhone + 0.1, tPhone + 0.45);
  const wifiPulse = prog(t, tSwitch, tSwitch + 0.4) * (1 - prog(t, tPhone + 0.7, tPhone + 1.0));
  const dash = appear(t, tSend - 0.1, 0.7) * (1 - prog(t, LE(Gg) + 0.2, LE(Gg) + 0.6));
  const warnIn = appear(t, LS(Hh) + 0.05, 0.7);
  const t33 = w(Hh, "3.3"), tNot = w(Hh, "not"), tDmg = w(Hh, "damage"), tPins = w(Hh, "pins");
  const pinsHi = prog(t, tPins - 0.2, tPins + 0.7);
  const big = appear(t, t33 - 0.1, 0.7);
  const sig = (k: number, ph: number) => Math.sin(t * (1.6 + k) + ph) * 0.5 + Math.sin(t * (3.1 + k * 0.7) + ph * 2) * 0.25;
  return (
    <AbsoluteFill>
      <Title x={ML} y={96} text={specs.esp32.name} sub={fam > 0.02 ? "A family, not one chip" : ""} p={tit} w={1000} />
      <Photo id="esp32" x={480 - PW / 2} y={262} w={PW} o={enter} sc={0.97 + 0.03 * enter} glow={0.9} sweep={LS(A) + 0.8} t={t}>
        <Hi r={BOARDS.esp32.chip} p={mod} color={G} label="ESP32 MODULE" pw={PW} ph={PH} />
        <Hi r={[0.005, 0.115, 0.115, 0.86]} p={pinsHi} color={theme.caution} pw={PW} ph={PH} />
        <Hi r={[0.89, 0.115, 0.11, 0.86]} p={pinsHi} color={theme.caution} pw={PW} ph={PH} />
      </Photo>
      <div style={{ opacity: 1 - rowsOut }}>
        <SpecRow x={1126} y={rowY(0)} w={640} label="Cores (most versions)" value={String(count(t, tCore, 2, 0.5))} color={col} p={appear(t, tCore - 0.05, 0.6)} hot={decay(t, tCore + 0.3, 0.8)} />
        <SpecRow x={1126} y={rowY(1)} w={640} label="Clock, up to" value={String(count(t, tClk, 240, 0.9))} unit="MHz" color={col} p={appear(t, tClk - 0.05, 0.6)} hot={decay(t, tClk + 0.3, 0.8)} />
        <SpecRow x={1126} y={rowY(2)} w={640} label="SRAM" value={String(count(t, tRam, 520, 0.9))} unit="KB" color={col} p={appear(t, tRam - 0.05, 0.6)} hot={decay(t, tRam + 0.3, 0.8)} />
        <SpecRow x={1126} y={rowY(3)} w={640} label="Wi-Fi" value="2.4" unit="GHz" color={col} p={appear(t, tWifi - 0.05, 0.6)} hot={decay(t, tWifi + 0.3, 0.8)} />
        <SpecRow x={1126} y={rowY(4)} w={640} label="Bluetooth" value="Classic + LE" vsize={44} color={col} p={appear(t, tBt - 0.05, 0.6)} hot={decay(t, tBt + 0.3, 0.8)} />
        <Tag x={1126} y={rowY(5) + 12} text="15× THE UNO'S CLOCK" p={appear(t, tFif - 0.05, 0.6)} color={col} />
      </div>
      {/* phone -> lamp */}
      <div style={{ position: "absolute", left: 1000, top: 300, width: 766, height: 420, opacity: lampPart }}>
        <div style={{ position: "absolute", left: 40, top: 110, width: 170, height: 220, border: `2px solid ${G}`, borderRadius: 22, background: theme.panel }}>
          <div style={{ position: "absolute", left: 26, top: 80, width: 118, height: 56, borderRadius: 30, background: lampOn > 0.5 ? col : theme.line, transition: "none" }}>
            <div style={{ position: "absolute", top: 6, left: 6 + lampOn * 62, width: 44, height: 44, borderRadius: 22, background: theme.text }} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 270, top: 160, width: 230, height: 120, transform: "rotate(90deg)", transformOrigin: "50% 50%", display: "flex", justifyContent: "center", alignItems: "center", opacity: 0.4 + 0.6 * wifiPulse }}>
          <Icon name="wifi" size={150} color={col} p={1} sw={3.5} />
        </div>
        <div style={{ position: "absolute", left: 560, top: 70, width: 220, height: 300, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <div style={{ position: "absolute", width: 300, height: 300, borderRadius: 150, background: `radial-gradient(circle, ${G}${Math.round(120 * lampOn).toString(16).padStart(2, "0")} 0%, transparent 70%)` }} />
          <Icon name="lamp" size={200} color={lampOn > 0.5 ? G : theme.textSoft} p={1} sw={3} />
        </div>
      </div>
      {/* dashboard */}
      <div style={{ position: "absolute", left: 1000, top: 290, width: 766, height: 430, opacity: dash, border: `1.5px solid ${theme.line}`, borderTop: `2px solid ${col}`, borderRadius: 12, background: "rgba(20,24,36,0.85)" }}>
        <div style={{ position: "absolute", left: 28, top: 22, fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: theme.text, opacity: 0.8 }}>SENSOR DASHBOARD</div>
        <div style={{ position: "absolute", right: 28, top: 22, fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: G, display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: G, opacity: 0.5 + 0.5 * Math.sin(t * 6) }} />LIVE
        </div>
        {[0, 1, 2].map((k) => {
          const pts = Array.from({ length: 40 }, (_, i) => `${i * 17 + 8},${70 + sig(k, (i * 0.35) - t * 1.2 + k) * 40}`).join(" ");
          return (
            <svg key={k} width={700} height={90} style={{ position: "absolute", left: 28, top: 70 + k * 112 }} viewBox="0 0 700 140">
              <line x1={0} y1={139} x2={700} y2={139} stroke={theme.line} strokeWidth={1.5} />
              <polyline points={pts} fill="none" stroke={k === 1 ? G : col} strokeWidth={3} strokeLinejoin="round" />
            </svg>
          );
        })}
        <div style={{ position: "absolute", left: 28, top: 392, fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: theme.textSoft }}>TEMPERATURE · HUMIDITY · LIGHT</div>
      </div>
      {/* 3.3 V warning */}
      <div style={{ position: "absolute", left: 1126, top: 340, width: 640, opacity: warnIn }}>
        <div style={{ opacity: big, transform: `translateY(${(1 - big) * 14}px)`, border: `2.5px solid ${theme.caution}`, borderRadius: 14, padding: "26px 34px", background: "rgba(227,162,59,0.10)" }}>
          <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 84, color: theme.caution, letterSpacing: 2 }}>3.3 V <span style={{ fontSize: 34, letterSpacing: 4 }}>LOGIC</span></div>
          <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 54, color: theme.text, marginTop: 8, opacity: appear(t, tNot - 0.05, 0.5) }}>Not 5 V.</div>
        </div>
        <div style={{ marginTop: 30, fontFamily: MONO, fontWeight: 400, fontSize: 26, letterSpacing: 2, color: theme.caution, opacity: appear(t, tDmg - 0.9, 0.6), lineHeight: 1.5 }}>A 5 V SIGNAL ON ITS PINS<br />CAN DAMAGE IT.</div>
      </div>
    </AbsoluteFill>
  );
};

/* ======================================================= 5: Raspberry Pi Pico 2 */
export const S5Pico: React.FC<{ t: number }> = ({ t }) => {
  const sp = specs.pico2, col = theme.boards.pico2;
  const A = "s5a", B = "s5b", C = "s5c", D = "s5d", E = "s5e", F = "s5f", Gg = "s5g";
  const PW = 880, PH = PW / BOARDS.pico2.ar;
  const enter = appear(t, LS(A) - 0.4, 1.0);
  const tit = appear(t, w(A, "raspberry") - 0.2, 0.9);
  const sub = appear(t, w(A, "rp2350") - 0.1, 0.7);
  const tCore = w(B, "two"), tClk = w(B, "150"), tRam = w(C, "520"), tFl = w(C, "4");
  const tC = w(D, "c"), tMp = w(D, "micropython");
  const t33 = w(E, "3.3"), tNoW = w(F, "wi-fi"), tW = w(F, "pico", 1);
  const rowsOut = prog(t, LS(Gg) + 0.15, LS(Gg) + 0.7);
  const chip = prog(t, w(A, "rp2350") - 0.2, w(A, "rp2350") + 0.7) * (1 - 0.65 * prog(t, tClk + 0.6, tClk + 1.1));
  const apps = [
    { icon: "chart", label: "Data logger", at: w(Gg, "data") - 0.2 },
    { icon: "cloud", label: "Weather station", at: w(Gg, "weather") - 0.2 },
  ];
  return (
    <AbsoluteFill>
      <Title x={ML} y={96} text={sp.name} sub={sub > 0.02 ? "RP2350 chip" : ""} p={tit} w={1100} />
      <Photo id="pico2" x={ML} y={330} w={PW} o={enter} sc={0.97 + 0.03 * enter} glow={0.9} sweep={LS(A) + 0.8} t={t}>
        <Hi r={BOARDS.pico2.chip} p={chip} color={G} label="RP2350" pw={PW} ph={PH} />
      </Photo>
      <div style={{ opacity: 1 - rowsOut }}>
        <SpecRow x={1166} y={rowY(0)} label="Cores · Arm or RISC-V" value={String(count(t, tCore, 2, 0.5))} color={col} p={appear(t, tCore - 0.05, 0.6)} hot={decay(t, tCore + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(1)} label="Clock, up to" value={String(count(t, tClk, 150, 0.9))} unit="MHz" color={col} p={appear(t, tClk - 0.05, 0.6)} hot={decay(t, tClk + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(2)} label="SRAM" value={String(count(t, tRam, 520, 0.9))} unit="KB" color={col} p={appear(t, tRam - 0.05, 0.6)} hot={decay(t, tRam + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(3)} label="Flash" value={String(count(t, tFl, 4, 0.5))} unit="MB" color={col} p={appear(t, tFl - 0.05, 0.6)} hot={decay(t, tFl + 0.3, 0.8)} />
        <Tag x={1166} y={rowY(4) + 6} text="C / C++" p={appear(t, tC - 0.05, 0.6)} color={col} />
        <Tag x={1166 + 232} y={rowY(4) + 6} text="MICROPYTHON" p={appear(t, tMp - 0.05, 0.6)} color={col} />
        <Badge x={1166} y={rowY(4) + 96} text="3.3 V" p={appear(t, t33 - 0.05, 0.6)} />
        <Badge x={1166 + 190} y={rowY(4) + 96} text="NO WI-FI" p={appear(t, tNoW - 0.05, 0.6)} />
        <Tag x={1166} y={rowY(4) + 186} text="PICO 2 W ADDS WIRELESS" p={appear(t, tW - 0.05, 0.6)} />
      </div>
      {apps.map((a, i) => <AppTag key={i} x={1166} y={330 + i * 150} w={600} icon={a.icon} label={a.label} p={appear(t, a.at, 0.7)} color={col} />)}
    </AbsoluteFill>
  );
};

/* ======================================================= 6: STM32 */
const LADDER = [
  { id: "C0", mhz: 48, core: "Cortex-M0+" },
  { id: "G4", mhz: 170, core: "Cortex-M4" },
  { id: "H5", mhz: 250, core: "Cortex-M33" },
  { id: "H7", mhz: 600, core: "Cortex-M7" },
];
export const S6Stm: React.FC<{ t: number }> = ({ t }) => {
  const col = theme.boards.stm32;
  const A = "s6a", B = "s6b", C = "s6c", D = "s6d", E = "s6e", F = "s6f", Gg = "s6g", Hh = "s6h";
  const PH = 700, PW = PH * BOARDS.stm32.ar;
  const enter = appear(t, LS(A) - 0.4, 1.0);
  const tit = appear(t, w(A, "stm32") - 0.4, 0.9);
  const tC0 = w(C, "stm32c0"), t48 = w(C, "48"), tH7 = w(D, "stm32h7"), t600 = w(D, "600"), tPick = w(E, "pick");
  const barOut = prog(t, LS(Gg) - 0.2, LS(Gg) + 0.3);
  const AX0 = 960, AX1 = 1700, X = (m: number) => AX0 + (m / 600) * (AX1 - AX0);
  const fill = Math.max(prog(t, tC0, tC0 + 0.4) * 0.0 + prog(t, t48 - 0.1, t48 + 0.6) * 48, prog(t, t600 - 0.1, t600 + 1.0) * 600);
  const hi = prog(t, w(Hh, "chip") - 0.2, w(Hh, "chip") + 0.7);
  const tags = [
    { text: "ADVANCED TIMERS", at: w(F, "advanced") - 0.1 },
    { text: "PRECISE PWM", at: w(F, "precise") - 0.1 },
    { text: "REAL-TIME RESPONSE", at: w(F, "real-time") - 0.1 },
  ];
  const tagsOut = prog(t, LS(Gg) - 0.2, LS(Gg) + 0.3);
  const apps = [
    { icon: "gear", label: "Motor controllers", at: w(Gg, "motor") - 0.2 },
    { icon: "drone", label: "Drone flight controllers", at: w(Gg, "drone") - 0.2 },
    { icon: "gauge", label: "Industrial sensors", at: w(Gg, "industrial") - 0.2 },
  ];
  const tNuc = w(Hh, "nucleo");
  const subTxt = t >= tNuc - 0.1 ? "Shown: Nucleo-64 board" : "STMicroelectronics";
  return (
    <AbsoluteFill>
      <Title x={ML} y={96} text={specs.stm32.name} sub={subTxt} p={tit} w={1100} />
      <Photo id="stm32" x={190} y={290} w={PW} o={enter} sc={0.97 + 0.03 * enter} glow={0.8} sweep={LS(A) + 0.8} t={t}>
        <Hi r={BOARDS.stm32.chip} p={hi} color={col} label="MCU" pw={PW} ph={PH} />
      </Photo>
      <div style={{ opacity: 1 - barOut }}>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={AX0} y1={470} x2={AX1} y2={470} stroke={theme.line} strokeWidth={3} />
          {[0, 100, 200, 300, 400, 500, 600].map((m) => (
            <g key={m}>
              <line x1={X(m)} y1={462} x2={X(m)} y2={478} stroke={theme.line} strokeWidth={2} />
              <text x={X(m)} y={512} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={theme.textSoft} opacity={0.8}>{m}</text>
            </g>
          ))}
          <line x1={AX0} y1={470} x2={X(fill)} y2={470} stroke={G} strokeWidth={5} />
          <text x={AX0} y={546} fontFamily={MONO} fontSize={18} letterSpacing={3} fill={theme.textSoft} opacity={appear(t, tC0 - 0.2, 0.6)}>MHz</text>
        </svg>
        {LADDER.map((l) => {
          const isEnd = l.id === "C0" || l.id === "H7";
          const at = l.id === "C0" ? tC0 : l.id === "H7" ? tH7 : tPick + (l.id === "G4" ? 0.1 : 0.35);
          const p = appear(t, at - 0.05, 0.6);
          const upper = l.id === "C0" || l.id === "H5";
          const numAt = l.id === "C0" ? t48 : l.id === "H7" ? t600 : at;
          const val = l.id === "C0" || l.id === "H7" ? count(t, numAt, l.mhz, l.id === "H7" ? 1.0 : 0.6) : l.mhz;
          const x = X(l.mhz);
          const right = l.id === "H7";
          return (
            <div key={l.id} style={{ opacity: clamp(p * 2) * (isEnd ? 1 : 0.7) }}>
              <div style={{ position: "absolute", left: x - 9, top: 461, width: 18, height: 18, borderRadius: 9, background: col, border: `3px solid ${theme.text}`, transform: `scale(${0.6 + 0.4 * p})` }} />
              <div style={{ position: "absolute", top: upper ? 330 : 560, left: right ? x - 320 : x - 20, width: 340, textAlign: right ? "right" : "left", transform: `translateY(${(1 - p) * 10}px)` }}>
                <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 26, letterSpacing: 3, color: theme.text }}>{`STM32${l.id}`}</div>
                <div style={{ fontFamily: MONO, fontWeight: 400, fontSize: 19, letterSpacing: 2, color: theme.textSoft, marginTop: 2 }}>{l.core}</div>
                <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: isEnd ? 54 : 38, color: G, marginTop: 6 }}>{val}<span style={{ fontSize: 22, color: theme.textSoft, marginLeft: 8 }}>MHz</span></div>
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: AX0, top: 690, fontFamily: SERIF, fontStyle: "italic", fontSize: 30, color: theme.textSoft, opacity: appear(t, tPick, 0.8) }}>small and low-power</div>
        <div style={{ position: "absolute", left: AX1 - 480, width: 480, textAlign: "right", top: 690, fontFamily: SERIF, fontStyle: "italic", fontSize: 30, color: theme.textSoft, opacity: appear(t, tPick + 0.2, 0.8) }}>high performance</div>
      </div>
      <div style={{ opacity: 1 - tagsOut }}>
        {tags.map((g, i) => <Tag key={i} x={960} y={770 + i * 74} text={g.text} p={appear(t, g.at, 0.6)} color={col} />)}
      </div>
      {apps.map((a, i) => <AppTag key={i} x={960} y={290 + i * 150} w={700} icon={a.icon} label={a.label} p={appear(t, a.at, 0.7)} color={col} />)}
      <Badge x={960} y={780} text="USUALLY 3.3 V" p={appear(t, w(Hh, "3.3") - 0.05, 0.6)} />
      <Tag x={960} y={866} text="CHECK YOUR CHIP'S DATASHEET" p={appear(t, w(Hh, "check") - 0.05, 0.6)} />
    </AbsoluteFill>
  );
};

/* ======================================================= 7: the decision grid */
const COLW = 300, GAP = 28;
const CELLS: Record<BoardId, { k: string; v: string }[]> = {
  uno: [{ k: "Clock", v: "16 MHz" }, { k: "SRAM", v: "2 KB" }, { k: "Flash", v: "32 KB" }, { k: "Wireless", v: "None" }, { k: "Logic", v: "5 V" }],
  mega: [{ k: "Clock", v: "16 MHz" }, { k: "SRAM", v: "8 KB" }, { k: "Flash", v: "256 KB" }, { k: "Wireless", v: "None" }, { k: "Logic", v: "5 V" }],
  esp32: [{ k: "Clock", v: "≤ 240 MHz" }, { k: "SRAM", v: "520 KB" }, { k: "Flash", v: "Varies" }, { k: "Wireless", v: "Wi-Fi + BT" }, { k: "Logic", v: "3.3 V" }],
  pico2: [{ k: "Clock", v: "≤ 150 MHz" }, { k: "SRAM", v: "520 KB" }, { k: "Flash", v: "4 MB" }, { k: "Wireless", v: "None" }, { k: "Logic", v: "3.3 V" }],
  stm32: [{ k: "Clock", v: "48–600 MHz" }, { k: "SRAM", v: "Varies" }, { k: "Flash", v: "Varies" }, { k: "Wireless", v: "Varies" }, { k: "Logic", v: "Usually 3.3 V" }],
};
const BEST: Record<BoardId, string> = { uno: "Learning", mega: "Many connections", esp32: "Wi-Fi · Bluetooth · IoT", pico2: "Compact, no wireless", stm32: "Advanced control" };
export const S7Decide: React.FC<{ t: number }> = ({ t }) => {
  const win: Record<BoardId, [number, number]> = {
    uno: [LS("s7b") + 0.05, LE("s7b")],
    mega: [LS("s7c") + 0.05, LE("s7c")],
    esp32: [LS("s7d") + 0.05, LE("s7d")],
    pico2: [LS("s7e") + 0.2, LE("s7e")],
    stm32: [LS("s7f") + 0.05, LE("s7f")],
  };
  const all = prog(t, LS("s7g") + 0.1, LS("s7g") + 0.7);
  const tit = appear(t, LS("s7a") + 0.1, 0.9);
  const wPlus = appear(t, w("s7e", "w") - 0.1, 0.6);
  const final = appear(t, w("s7g", "speed") - 0.1, 0.9);
  return (
    <AbsoluteFill>
      <Title x={960} y={74} w={1000} align="center" size={56} text="So, which one?" p={tit} />
      {BOARD_ORDER.map((b, i) => {
        const x = ML + i * (COLW + GAP), y = 196, col = theme.boards[b];
        const colIn = appear(t, LS("s7a") + 0.4 + i * 0.14, 0.8);
        const [a, e] = win[b];
        const act = Math.max(prog(t, a - 0.1, a + 0.3) * (1 - prog(t, e, e + 0.4)), all);
        const seen = prog(t, a - 0.1, a + 0.4) > 0 || all > 0;
        const ar = BOARDS[b].ar, pw = Math.min(236, 150 * ar), ph = pw / ar;
        return (
          <div key={b} style={{ position: "absolute", left: x, top: y - 10 * act, width: COLW, height: 700, opacity: clamp(colIn * 2) * (0.5 + 0.5 * Math.max(act, seen ? 0.35 : 0)), transform: `translateY(${(1 - colIn) * 22}px)` }}>
            <div style={{ position: "absolute", inset: 0, border: `${1.5 + act}px solid ${act > 0.02 ? col : theme.line}`, borderRadius: 14, background: "rgba(20,24,36,0.8)", boxShadow: act > 0.02 ? `0 0 ${34 * act}px ${col}55` : "none" }} />
            <div style={{ position: "absolute", left: 0, top: 22, width: COLW, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 31, color: col, lineHeight: 1.1, padding: "0 14px", boxSizing: "border-box", height: 70, display: "flex", alignItems: "center", justifyContent: "center" }}>{BEST[b]}</div>
            <Photo id={b} x={(COLW - pw) / 2} y={104 + (150 - ph) / 2} w={pw} glow={act} t={t} />
            <div style={{ position: "absolute", left: 0, top: 286, width: COLW, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 28, color: theme.text }}>{specs[b].short}</div>
            <div style={{ position: "absolute", left: 30, right: 30, top: 332, height: 1.5, background: col, opacity: 0.8 }} />
            {CELLS[b].map((c, r) => {
              const p = appear(t, a + 0.15 + r * 0.12, 0.5) * (seen ? 1 : 0);
              return (
                <div key={r} style={{ position: "absolute", left: 30, right: 20, top: 350 + r * 66, opacity: clamp(p * 2) }}>
                  <div style={{ fontFamily: MONO, fontSize: 15, letterSpacing: 3, color: theme.text, opacity: 0.6, textTransform: "uppercase" }}>{c.k}</div>
                  <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 29, color: G, whiteSpace: "nowrap" }}>{c.v}</div>
                </div>
              );
            })}
            {b === "pico2" && <div style={{ position: "absolute", left: 30, top: 672, fontFamily: MONO, fontSize: 17, letterSpacing: 2, color: G, opacity: wPlus }}>Pico 2 W adds wireless</div>}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, width: 1920, top: 944, textAlign: "center", opacity: final, transform: `translateY(${(1 - final) * 10}px)` }}>
        <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 40, color: G }}>Match the board to the job.</span>
      </div>
    </AbsoluteFill>
  );
};
