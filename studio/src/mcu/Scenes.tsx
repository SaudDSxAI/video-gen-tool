import React from "react";
import { AbsoluteFill } from "remotion";
import { BOARDS } from "./boards";
import { Icon } from "./Icons";
import { AppTag, Badge, Hi, Photo, SpecRow, Tag, Title } from "./Parts";
import { SERIF, MONO } from "./fonts";
import { BOARD_ORDER, BoardId, theme } from "./theme";
import { specs } from "./specs";
import { LE, LS, appear, clamp, count, decay, eo, lerp, prog, w } from "./common";

const ML = 154, MR = 1766;
const G = theme.gold;
const hold = (t: number, a: number, b: number, d = 0.4) => prog(t, a, a + d) * (1 - prog(t, b, b + d)); // in at a, out at b

/* ======================================================= 1 + 8: the lineup (hook and outro) */
const LINEUP_W: Record<BoardId, number> = { uno: 340, mega: 470, esp32: 160, pico2: 350, stm32: 262 };
const lineupX = () => {
  const gap = 24, total = BOARD_ORDER.reduce((s, b) => s + LINEUP_W[b], 0) + gap * 4;
  let x = (1920 - total) / 2; const out = {} as Record<BoardId, number>;
  BOARD_ORDER.forEach((b) => { out[b] = x; x += LINEUP_W[b] + gap; });
  return out;
};
const LX = lineupX();
const NAME: Record<BoardId, string> = { uno: "ARDUINO UNO", mega: "ARDUINO MEGA", esp32: "ESP32", pico2: "PI PICO 2", stm32: "STM32" };
const LINE_Y = 520;

export const Lineup: React.FC<{ t: number; active: (b: BoardId) => number; labelP: number; push?: number; sweepAt?: number; baseDim?: number; yo?: number }> = ({ t, active, labelP, push = 0, sweepAt = -1, baseDim = 0, yo = 0 }) => (
  <AbsoluteFill style={{ transform: `scale(${1 + push})`, transformOrigin: "50% 55%" }}>
    {BOARD_ORDER.map((b, i) => {
      const wd = LINEUP_W[b], h = wd / BOARDS[b].ar, a = active(b);
      const o = 1;
      const LY = LINE_Y + yo; const y = LY + (330 - h) / 2;
      return (
        <React.Fragment key={b}>
          <Photo id={b} x={LX[b]} y={y} w={wd} sc={1 + 0.05 * a} dim={baseDim * (1 - a)} glow={a} sweep={sweepAt >= 0 ? sweepAt + i * 0.18 : -1} t={t} o={o} />
          <div style={{ position: "absolute", left: LX[b] - 20, width: wd + 40, top: LY + 330 + 44, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 28, letterSpacing: 4, color: theme.boards[b], opacity: labelP * (0.75 + 0.25 * a) }}>{NAME[b]}</div>
          <div style={{ position: "absolute", left: LX[b] + wd / 2 - 40, top: LY + 330 + 86, width: 80, height: 2, background: theme.boards[b], opacity: labelP * a, transform: `scaleX(${a})` }} />
        </React.Fragment>
      );
    })}
  </AbsoluteFill>
);

export const S1Hook: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("s1a");
  const marks: Record<BoardId, [number, number]> = {
    uno: [a, w("s1a", "arduino", 1) - 0.05],
    mega: [w("s1a", "arduino", 1) - 0.05, w("s1a", "esp32") - 0.05],
    esp32: [w("s1a", "esp32") - 0.05, w("s1a", "raspberry") - 0.05],
    pico2: [w("s1a", "raspberry") - 0.05, w("s1a", "stm32") - 0.35],
    stm32: [w("s1a", "stm32") - 0.35, LE("s1a") + 0.3],
  };
  const active = (b: BoardId) => hold(t, marks[b][0], marks[b][1], 0.18) * 0.98;
  const intro = appear(t, 0.1, 0.9);
  const five = prog(t, LS("s1d") + 0.5, LS("s1d") + 0.9);
  return (
    <AbsoluteFill>
      <Title x={960} y={150} w={1760} align="center" size={72} text="Which microcontroller should you choose?" p={intro} />
      <Lineup t={t} active={active} labelP={appear(t, 0.5, 0.8)} baseDim={0.0} sweepAt={0.3} push={0.012 * clamp(t / 20)} />
      <div style={{ position: "absolute", left: 0, width: 1920, top: 880, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 30, letterSpacing: 6, color: G, opacity: five }}>
        {`5 BOARDS  ·  5 JOBS  ·  1 RIGHT CHOICE`}
      </div>
    </AbsoluteFill>
  );
};

export const S8Outro: React.FC<{ t: number }> = ({ t }) => {
  const a = LS("s8a");
  const l1 = appear(t, a + 0.3, 0.8);
  const l2 = appear(t, w("s8a", "only") - 0.05, 0.8);
  const c = appear(t, LS("s8c") + 0.05, 0.7);
  const s = appear(t, LS("s8d") + 0.05, 0.7);
  const rest = 1 - l2 * 0.0;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, width: 1920, top: 120, textAlign: "center", opacity: clamp(l1 * 1.5) * (1 - 0.0 * rest), transform: `translateY(${(1 - l1) * 14}px)` }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 64, color: theme.text }}>There's no single best microcontroller.</div>
      </div>
      <div style={{ position: "absolute", left: 0, width: 1920, top: 226, textAlign: "center", opacity: clamp(l2 * 1.5), transform: `translateY(${(1 - l2) * 14}px)` }}>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 60, color: G }}>Choose the right board for the job.</div>
        <div style={{ height: 2, background: G, width: `${l2 * 560}px`, margin: "18px auto 0", opacity: 0.9 }} />
      </div>
      <Lineup t={t} yo={-130} active={() => 0.0} labelP={1} sweepAt={-1} push={0.01 * clamp((t - a) / 14)} />
      <div style={{ position: "absolute", left: 0, width: 1920, top: 900, textAlign: "center", opacity: clamp(c * 2), fontFamily: MONO, fontWeight: 400, fontSize: 30, letterSpacing: 2, color: theme.text }}>
        Which board are you using right now? <span style={{ color: G }}>Tell me in the comments.</span>
      </div>
      <div style={{ position: "absolute", left: 0, width: 1920, top: 962, textAlign: "center", opacity: clamp(s * 2) * 0.85, fontFamily: MONO, fontWeight: 400, fontSize: 26, letterSpacing: 3, color: theme.textSoft }}>
        SEND THIS TO A FRIEND WHO'S STUCK CHOOSING
      </div>
    </AbsoluteFill>
  );
};

/* ======================================================= 2: Arduino Uno */
export const S2Uno: React.FC<{ t: number }> = ({ t }) => {
  const sp = specs.uno, col = theme.boards.uno;
  const A = "s2a", B = "s2b", C = "s2c", D = "s2d", E = "s2e", F = "s2f";
  const tit = appear(t, LS(A) + 0.1, 0.9);
  const sub = appear(t, w(B, "atmega328p") - 0.05, 0.8);
  const PW = 880, PH = PW / BOARDS.uno.ar;
  const enter = appear(t, LS(A) - 0.4, 1.0);
  const t16 = w(B, "16"), tS = w(C, "2"), tF = w(C, "32"), tD = w(D, "14"), tA = w(D, "6"), t5 = w(E, "5");
  const rowsOut = prog(t, LS(F) + 0.9, LS(F) + 1.5);
  const chip = prog(t, w(B, "atmega328p") - 0.1, w(B, "atmega328p") + 0.7) * (1 - 0.65 * prog(t, t16 + 0.4, t16 + 0.9));
  const dig = prog(t, tD - 0.1, tD + 0.7) * (1 - 0.65 * prog(t, tA - 0.2, tA + 0.2));
  const ana = prog(t, tA - 0.1, tA + 0.7);
  const apps = [
    { icon: "thermometer", label: "Temperature monitor", at: w(F, "temperature") - 0.15 },
    { icon: "drop", label: "Automatic plant waterer", at: w(F, "automatic") - 0.15 },
    { icon: "bulb", label: "Light that turns on in the dark", at: w(F, "light") - 0.15 },
  ];
  const rowY = (i: number) => 262 + i * 100;
  return (
    <AbsoluteFill>
      <Title x={ML} y={96} text={sp.name} sub="ATmega328P · 8-bit AVR" p={tit} w={1000} />
      <Photo id="uno" x={ML} y={330} w={PW} o={enter} sc={0.97 + 0.03 * enter + 0.02 * clamp((t - LS(A)) / 30)} glow={0.9} sweep={LS(A) + 0.8} t={t}>
        <Hi r={BOARDS.uno.chip} p={chip} color={G} label="ATMEGA328P" pw={PW} ph={PH} />
        <Hi r={BOARDS.uno.digital!} p={dig} color={col} label="14 DIGITAL" pw={PW} ph={PH} />
        <Hi r={BOARDS.uno.analog!} p={ana} color={col} label="6 ANALOG" pw={PW} ph={PH} />
      </Photo>
      <div style={{ opacity: 1 - rowsOut }}>
        <SpecRow x={1166} y={rowY(0)} label="Clock" value={String(count(t, t16, 16, 0.8))} unit="MHz" color={col} p={appear(t, t16 - 0.05, 0.6)} hot={decay(t, t16 + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(1)} label="SRAM" value={String(count(t, tS, 2, 0.6))} unit="KB" color={col} p={appear(t, tS - 0.05, 0.6)} hot={decay(t, tS + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(2)} label="Flash" value={String(count(t, tF, 32, 0.8))} unit="KB" color={col} p={appear(t, tF - 0.05, 0.6)} hot={decay(t, tF + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(3)} label="Digital I/O" value={String(count(t, tD, 14, 0.8))} color={col} p={appear(t, tD - 0.05, 0.6)} hot={decay(t, tD + 0.3, 0.8)} />
        <SpecRow x={1166} y={rowY(4)} label="Analog in" value={String(count(t, tA, 6, 0.6))} color={col} p={appear(t, tA - 0.05, 0.6)} hot={decay(t, tA + 0.3, 0.8)} />
        <Tag x={1166} y={rowY(5) + 12} text="5 V LOGIC" p={appear(t, t5 - 0.05, 0.6)} color={col} />
      </div>
      {apps.map((a, i) => <AppTag key={i} x={1166} y={290 + i * 150} w={600} icon={a.icon} label={a.label} p={appear(t, a.at, 0.7)} color={col} />)}
    </AbsoluteFill>
  );
};

/* ======================================================= 3: Arduino Mega (versus) */
const VS: { label: string; uno: number; mega: number; unit: string; key: string }[] = [
  { label: "Digital pins", uno: 14, mega: 54, unit: "", key: "d" },
  { label: "Analog inputs", uno: 6, mega: 16, unit: "", key: "a" },
  { label: "SRAM", uno: 2, mega: 8, unit: " KB", key: "s" },
  { label: "Flash", uno: 32, mega: 256, unit: " KB", key: "f" },
];
export const S3Mega: React.FC<{ t: number }> = ({ t }) => {
  const cu = theme.boards.uno, cm = theme.boards.mega;
  const A = "s3a", B = "s3b", C = "s3c", D = "s3d", F = "s3f", Gg = "s3g";
  const times = [w(C, "54"), w(C, "16"), w(D, "8"), w(D, "256")];
  const mIn = appear(t, w(A, "mega") - 0.2, 0.9);
  const uIn = appear(t, LS(A) - 0.3, 0.9);
  const hint = appear(t, w(B, "connections") - 0.1, 0.7);
  const barsOut = prog(t, w(Gg, "choose") + 0.2, w(Gg, "choose") + 0.8);
  const UW = 400, MW = 760;
  const same = appear(t, w(F, "same") - 0.1, 0.6);
  const nowl = appear(t, w(F, "no") - 0.1, 0.6);
  const badgesOut = prog(t, w(Gg, "choose") + 0.1, w(Gg, "choose") + 0.6);
  const serial = appear(t, w(D, "4") - 0.05, 0.6);
  const robot = appear(t, w(Gg, "robot") - 0.6, 0.8);
  const dig = prog(t, times[0], times[0] + 0.7) * (1 - prog(t, times[1] - 0.2, times[1] + 0.3) * 0.7);
  const ana = prog(t, times[1], times[1] + 0.7);
  const BX = 960, BAR = 470, OFF = 160, ROW0 = 596, DY = 82;
  return (
    <AbsoluteFill>
      <Photo id="uno" x={560 - UW / 2} y={156 + (366 - UW / BOARDS.uno.ar) / 2} w={UW} o={uIn} glow={0.6} t={t}>
      </Photo>
      <Photo id="mega" x={1360 - MW / 2} y={156} w={MW} o={mIn} sc={0.97 + 0.03 * mIn} glow={0.9} sweep={w(A, "mega")} t={t}>
        <Hi r={BOARDS.mega.digital!} p={dig} color={cm} pw={MW} ph={MW / BOARDS.mega.ar} />
        <Hi r={BOARDS.mega.analog!} p={ana} color={cm} pw={MW} ph={MW / BOARDS.mega.ar} />
      </Photo>
      <div style={{ position: "absolute", left: 560 - 300, width: 600, top: 540, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 4, color: cu, opacity: uIn }}>ARDUINO UNO</div>
      <div style={{ position: "absolute", left: 1360 - 400, width: 800, top: 540, textAlign: "center", fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 4, color: cm, opacity: mIn }}>ARDUINO MEGA 2560</div>
      <Title x={960} y={74} w={900} align="center" size={46} text="More connections" p={hint} color={G} />
      <div style={{ opacity: 1 - barsOut }}>
        {VS.map((r, i) => {
          const at = times[i];
          const p = appear(t, at - 0.1, 0.5);
          const y = ROW0 + i * DY;
          const maxV = r.mega;
          const gu = prog(t, at, at + 0.9), gm = prog(t, at, at + 0.9);
          const hot = decay(t, at + 0.4, 1.0);
          const dim = 0;
          return (
            <div key={i} style={{ opacity: clamp(p * 2) * (1 - dim) }}>
              <div style={{ position: "absolute", left: BX - 150, width: 300, top: y + 22, textAlign: "center", fontFamily: MONO, fontWeight: 400, fontSize: 24, letterSpacing: 3, color: theme.text, opacity: 0.9, textTransform: "uppercase" }}>{r.label}</div>
              {/* uno (left, grows left) */}
              <div style={{ position: "absolute", left: BX - OFF - Math.max(8, (r.uno / maxV) * BAR) * gu, top: y + 14, width: Math.max(8, (r.uno / maxV) * BAR) * gu, height: 40, background: cu, opacity: 0.9, borderRadius: 3 }} />
              <div style={{ position: "absolute", left: BX - OFF - BAR - 130, width: 120, top: y + 4, textAlign: "right", fontFamily: MONO, fontWeight: 500, fontSize: 44, color: G, textShadow: `0 0 ${20 * hot}px ${G}88` }}>{count(t, at, r.uno, 0.9)}<span style={{ fontSize: 22, color: theme.textSoft }}>{r.unit}</span></div>
              {/* mega (right, grows right) */}
              <div style={{ position: "absolute", left: BX + OFF, top: y + 14, width: (r.mega / maxV) * BAR * gm, height: 40, background: cm, opacity: 0.9, borderRadius: 3 }} />
              <div style={{ position: "absolute", left: BX + OFF + BAR + 14, top: y + 4, fontFamily: MONO, fontWeight: 500, fontSize: 44, color: G, textShadow: `0 0 ${20 * hot}px ${G}88`, whiteSpace: "nowrap" }}>{count(t, at, r.mega, 0.9)}<span style={{ fontSize: 22, color: theme.textSoft }}>{r.unit}</span></div>
            </div>
          );
        })}
        <Tag x={BX + OFF} y={ROW0 + 4 * DY + 6} text="4 SERIAL PORTS" p={serial} color={cm} />
      </div>
      <div style={{ opacity: 1 - badgesOut }}>
        <Badge x={ML} y={ROW0 + 4 * DY + 6} text="SAME 16 MHz AS THE UNO" p={same} />
        <Badge x={ML + 560} y={ROW0 + 4 * DY + 6} text="NO BUILT-IN WIRELESS" p={nowl} />
      </div>
      <AppTag x={560} y={640} w={800} icon="robot" label="A big robot with many sensors" p={robot} color={cm} />
    </AbsoluteFill>
  );
};
