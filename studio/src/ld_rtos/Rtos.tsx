import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CAPS, FONT, FPS, HF, LEAD, MF, TOTAL, VOICE, clamp, eb, eo, loadFonts, mix, prog, tw } from "./common";

/* LearnDigit · "When do you need an RTOS" · v01 · style A "PCB Green" · 1080x1920
   safe zone x 90..970, y 160..1320, captions at y 1340 */
const LD = 0.15; // pictures lead the voice
const X0 = 90, CW = 880;

const Win: React.FC<{ t: number; a: number; b: number; fi?: number; fo?: number; children: React.ReactNode }> = ({ t, a, b, fi = 0.2, fo = 0.2, children }) => {
  if (t < a - 0.05 || t > b + 0.05) return null;
  const o = eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
  return <div style={{ position: "absolute", inset: 0, opacity: o }}>{children}</div>;
};

const Head: React.FC<{ step: string; title: string; size?: number }> = ({ step, title, size = 80 }) => (
  <div style={{ position: "absolute", left: X0, top: 165, width: 800, fontFamily: HF }}>
    <div style={{ fontFamily: MF, fontSize: 26, color: C.warm, letterSpacing: 2, fontWeight: 700 }}>{step}</div>
    <div style={{ fontSize: size, color: C.ink, fontWeight: 700, lineHeight: 1.0, textTransform: "uppercase", letterSpacing: 1, marginTop: 6 }}>{title}</div>
  </div>
);

const pop = (t: number, at: number, d = 0.4) => eb(prog(t, at, at + d));

type BoxProps = { t: number; at: number; x: number; y: number; w: number; h: number; title: string; sub?: string; n?: string; active?: boolean; fs?: number; color?: string; until?: number; fill?: string };
/** clear labelled box. border / fill change colour when active */
const Box: React.FC<BoxProps> = ({ t, at, x, y, w, h, title, sub, n, active = false, fs = 44, color = C.hi, until = 1e9, fill }) => {
  const p = pop(t, at - LD, 0.45) * (1 - eo(prog(t, until - 0.25, until)));
  if (p <= 0.01) return null;
  const flash = active ? 1 : 1 - eo(prog(t, at + 0.4, at + 1.2));
  const hot = active || flash > 0.5;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `translateX(${mix(40, 0, eo(p))}px)`, opacity: clamp(p * 1.5), background: active ? color : fill ?? C.card, border: `3px solid ${hot ? color : C.line}`, borderRadius: 8, padding: "0 24px", display: "flex", alignItems: "center", gap: 20 }}>
      {n && <div style={{ fontFamily: MF, fontSize: 24, fontWeight: 700, color: active ? C.dark : color, flex: "none" }}>{n}</div>}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
        <div style={{ fontFamily: HF, fontSize: fs, fontWeight: 700, color: active ? C.dark : C.ink, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: 0.5 }}>{title}</div>
        {sub && <div style={{ fontFamily: MF, fontSize: Math.max(18, Math.round(fs * 0.43)), fontWeight: 500, color: active ? "#1b3a1b" : C.mute, marginTop: 6 }}>{sub}</div>}
      </div>
    </div>
  );
};

const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; until?: number; fs?: number }> = ({ t, at, x, y, text, color = C.warm, until = 1e9, fs = 24 }) => {
  const p = pop(t, at - LD) * (1 - eo(prog(t, until - 0.3, until)));
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${mix(0.85, 1, p)})`, opacity: clamp(p), transformOrigin: "left top", fontFamily: MF, fontWeight: 700, fontSize: fs, color: C.dark, background: color, padding: "8px 16px", whiteSpace: "nowrap", borderRadius: 4 }}>{text}</div>
  );
};

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const cap = CAPS.find((c) => t >= c.a - 0.02 && t < c.b);
  if (!cap) return null;
  return (
    <div style={{ position: "absolute", left: X0, width: CW, top: 1340, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 54, color: C.ink, lineHeight: 1.2, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{cap.text}</div>
  );
};

/* ===================== scenes (t = voice time) ===================== */
const A = { hook: [-0.3, 3.0], plain: [3.2, 14.7], prob: [14.7, 29.8], fix: [29.8, 47.0], ex: [47.0, 62.9], lin: [62.9, 73.5], rule: [73.5, 85.7], end: [85.7, 999] } as const;

/* hook: the question + a heartbeat ring that speeds up, then dark, then the hit */
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.hook;
  const tRtos = tw("RTOS");
  const ph = 1.2 * t + 0.55 * t * t; // beat phase speeds up
  const beat = Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2)), 8);
  const line = (txt: string, y: number, at: number, size = 124) => {
    const p = pop(t, at - LD, 0.45);
    return <div style={{ position: "absolute", left: X0, top: y, fontFamily: HF, fontWeight: 700, fontSize: size, lineHeight: 1, color: C.ink, textTransform: "uppercase", opacity: clamp(p * 1.4), transform: `translateX(${mix(-50, 0, eo(p))}px)`, whiteSpace: "nowrap" }}>{txt}</div>;
  };
  const pr = pop(t, tRtos - LD, 0.5);
  return (
    <Win t={t} a={a} b={b} fi={0.05} fo={0.18}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={540} cy={1010} r={170 + i * 95 + beat * 34} fill="none" stroke={i === 0 ? C.hi : C.line} strokeWidth={i === 0 ? 8 : 4} opacity={(0.9 - i * 0.28) * (0.55 + 0.45 * beat)} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: X0, top: 185, fontFamily: MF, fontSize: 26, fontWeight: 700, color: C.warm, letterSpacing: 2 }}>// MICROCONTROLLERS</div>
      {line("When does a", 260, tw("When"))}
      {line("microcontroller", 390, tw("microcontroller"))}
      {line("need an", 520, tw("need"))}
      <div style={{ position: "absolute", left: X0, top: 640, fontFamily: HF, fontWeight: 700, fontSize: 330, lineHeight: 1, color: C.hi, textTransform: "uppercase", opacity: clamp(pr * 1.4), transform: `scale(${mix(0.85, 1, pr)})`, transformOrigin: "left center" }}>RTOS?</div>
    </Win>
  );
};

/* 01: plain code, one loop */
const Plain: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.plain;
  const tAr = tw("Arduino", 3), tNo = tw("no", 5), tOne = tw("One", 7), tRead = tw("Read"), tCheck = tw("check"), tBlink = tw("blink"), tFine = tw("simple", 12);
  const cyc = t > tBlink + 1.0 ? Math.floor((t - tBlink - 1.0) / 0.8) % 3 : -1;
  const hotRepeat = t > tBlink + 0.6;
  return (
    <Win t={t} a={a} b={b} fi={0.1}>
      <Head step="01 · NO OPERATING SYSTEM" title="One simple loop" />
      <Box t={t} at={tw("On", 3) + 0.2} x={X0} y={330} w={CW} h={130} title="Small Arduino board" sub="your code runs directly on the chip" fs={48} />
      <Tag t={t} at={tNo} x={X0} y={490} text="NO OPERATING SYSTEM" color={C.warm} />
      <Tag t={t} at={tOne} x={X0 + 400} y={490} text="ONE LOOP" color={C.hi} />
      <Box t={t} at={tRead} x={X0} y={590} w={640} h={130} n="[1]" title="Read a sensor" active={cyc === 0} fs={50} />
      <Box t={t} at={tCheck} x={X0} y={750} w={640} h={130} n="[2]" title="Check a button" active={cyc === 1} fs={50} />
      <Box t={t} at={tBlink} x={X0} y={910} w={640} h={130} n="[3]" title="Blink an LED" active={cyc === 2} fs={50} />
      {hotRepeat && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: eo(prog(t, tBlink + 0.6, tBlink + 1.0)) }}>
          <path d="M730 975 H830 V655 H735" fill="none" stroke={C.hi} strokeWidth={6} strokeDasharray="14 10" strokeDashoffset={-t * 60} />
          <path d="M745 655 l22 -14 v28 z" fill={C.hi} transform="translate(-20 0)" />
          <text x={870} y={820} fill={C.hi} fontFamily={MF} fontWeight={700} fontSize={30} transform="rotate(90 870 820)" textAnchor="middle">REPEAT</text>
        </svg>
      )}
      <Box t={t} at={tFine} x={X0} y={1100} w={CW} h={120} title="Fine for a simple project ✓" active fs={52} />
    </Win>
  );
};

/* 02: the problem, shown on a timeline (EXAMPLE) */
const Prob: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.prob;
  const tMot = tw("motor", 15), tDis = tw("display"), tWifi = tw("WiFi", 17), tTakes = tw("takes"), tBtn = tw("button", 21), tLate = tw("late"), tMot2 = tw("motor", 23), tStop = tw("stop", 24), tBoard = tw("board", 25), tTim = tw("timing"), tOne = tw("one", 18);
  const blocks = [
    { x: 90, w: 70, l: "SENS", c: C.line, at: 18.0 }, { x: 160, w: 70, l: "BTN", c: C.line, at: 18.1 }, { x: 230, w: 70, l: "LED", c: C.line, at: 18.2 },
    { x: 300, w: 90, l: "MOTOR", c: C.line, at: 18.3 }, { x: 390, w: 90, l: "DISP", c: C.line, at: 18.4 }, { x: 480, w: 300, l: "WIFI · SLOW JOB", c: C.red, at: tTakes },
    { x: 780, w: 70, l: "SENS", c: C.line, at: 18.6 }, { x: 850, w: 70, l: "BTN", c: C.hi, at: 18.7 }, { x: 920, w: 50, l: "LED", c: C.line, at: 18.8 },
  ];
  const guide = (x: number, at: number, col: string) => <div style={{ position: "absolute", left: x, top: 470, width: 0, height: 345, borderLeft: `3px dashed ${col}`, opacity: eo(prog(t, at - LD, at)) }} />;
  return (
    <Win t={t} a={a} b={b}>
      <Head step="02 · THE PROBLEM" title="Too many jobs" />
      <Box t={t} at={tMot} x={X0} y={320} w={280} h={90} title="Motor" fs={42} />
      <Box t={t} at={tDis} x={X0 + 300} y={320} w={280} h={90} title="Display" fs={42} />
      <Box t={t} at={tWifi} x={X0 + 600} y={320} w={280} h={90} title="WiFi" fs={42} />
      <div style={{ position: "absolute", left: X0, top: 440, fontFamily: MF, fontSize: 22, fontWeight: 700, color: C.mute, opacity: eo(prog(t, tOne - 0.5, tOne)) }}>ONE LOOP · jobs run one after another →</div>
      {blocks.map((k, i) => {
        const p = i === 5 ? eo(prog(t, k.at - LD, k.at + 1.2)) : pop(t, k.at - LD, 0.3);
        if (p <= 0.01) return null;
        return (
          <div key={i} style={{ position: "absolute", left: k.x, top: 480, width: (i === 5 ? k.w * p : k.w) - 4, height: 90, background: k.c === C.line ? C.card : k.c, border: `3px solid ${k.c === C.line ? C.line : k.c}`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MF, fontWeight: 700, fontSize: i === 5 ? 24 : 17, color: k.c === C.line ? C.mute : C.dark, overflow: "hidden", whiteSpace: "nowrap", opacity: clamp(p * 1.5) }}>{k.l}</div>
        );
      })}
      {guide(490, tBtn, C.warm)}
      {guide(885, tLate, C.hi)}
      {/* button row */}
      <div style={{ position: "absolute", left: X0, top: 605, fontFamily: HF, fontWeight: 700, fontSize: 34, color: C.ink, opacity: eo(prog(t, tBtn - LD, tBtn)) }}>BUTTON</div>
      <Tag t={t} at={tBtn} x={400} y={600} text="PRESSED" color={C.warm} fs={22} />
      <div style={{ position: "absolute", left: 490, top: 650, width: 395 * eo(prog(t, tLate - LD, tLate + 0.4)), height: 12, background: C.red, borderRadius: 6 }} />
      <Tag t={t} at={tLate} x={760} y={600} text="RESPONDS LATE" color={C.red} fs={22} />
      {/* motor row */}
      <div style={{ position: "absolute", left: X0, top: 715, fontFamily: HF, fontWeight: 700, fontSize: 34, color: C.ink, opacity: eo(prog(t, tMot2 - LD, tMot2)) }}>MOTOR</div>
      <Tag t={t} at={tMot2} x={400} y={710} text="MUST STOP" color={C.warm} fs={22} />
      <div style={{ position: "absolute", left: 490, top: 760, width: 395 * eo(prog(t, tStop - LD, tStop + 0.4)), height: 12, background: C.red, borderRadius: 6 }} />
      <Tag t={t} at={tStop} x={760} y={710} text="STOPS LATE" color={C.red} fs={22} />
      <div style={{ position: "absolute", left: X0, top: 810, fontFamily: MF, fontSize: 18, color: C.mute }}>EXAMPLE (ILLUSTRATION) · time goes left to right</div>
      <Box t={t} at={tBoard} x={X0} y={900} w={CW} h={120} title="The board can do it ✓" fs={52} />
      <Box t={t} at={tTim} x={X0} y={1060} w={CW} h={140} title="One loop makes timing hard" sub="this is a timing problem, not a power problem" active color={C.red} fs={52} />
    </Win>
  );
};

/* 03: tasks + scheduler + priority + interrupt */
const Fix: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.fix;
  const tRtos = tw("RTOS", 30), tSplit = tw("split"), tTasks = tw("tasks"), tStack = tw("stack"), tSched = tw("scheduler", 37), tRuns = tw("runs"), tPri = tw("priority"), tInt = tw("interrupt"), tUrg = tw("urgent");
  const switched = t >= tInt;
  const taskBox = (y: number, name: string, sub: string, pri: string, priCol: string, at: number, stackW: number, border: string) => {
    const p = pop(t, at - LD, 0.45);
    if (p <= 0.01) return null;
    const sp = pop(t, tStack - LD, 0.4);
    const pp = pop(t, tPri - LD + (pri === "LOW" ? 0 : pri === "MEDIUM" ? 0.25 : 0.5), 0.35);
    return (
      <div key={name} style={{ position: "absolute", left: X0, top: y, width: 560, height: 150, opacity: clamp(p * 1.5), transform: `translateX(${mix(-40, 0, eo(p))}px)`, background: C.card, border: `3px solid ${border}`, borderRadius: 8, padding: "16px 22px" }}>
        <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 46, textTransform: "uppercase", lineHeight: 1, color: C.ink }}>{name}</div>
        <div style={{ fontFamily: MF, fontSize: 21, color: C.mute, marginTop: 8 }}>{sub}</div>
        <div style={{ position: "absolute", left: 22, bottom: 16, height: 14, width: stackW * clamp(sp), background: C.line, borderRadius: 3 }} />
        <div style={{ position: "absolute", left: 22 + stackW + 14, bottom: 8, fontFamily: MF, fontSize: 18, color: C.mute, opacity: clamp(sp) }}>own stack</div>
        {pp > 0.01 && <div style={{ position: "absolute", right: 18, top: 16, fontFamily: MF, fontWeight: 700, fontSize: 22, color: C.dark, background: priCol, padding: "6px 12px", borderRadius: 4, opacity: clamp(pp * 1.5), transform: `scale(${mix(0.8, 1, pp)})` }}>{pri}</div>}
      </div>
    );
  };
  const arrow = (y: number, at: number) => {
    const o = eo(prog(t, at - LD, at));
    return o > 0.01 ? (
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
        <path d={`M655 ${y} H715`} stroke={C.mute} strokeWidth={6} fill="none" /><path d={`M712 ${y - 12} l20 12 l-20 12 z`} fill={C.mute} />
      </svg>
    ) : null;
  };
  const sp = pop(t, tSched - LD, 0.45);
  const cpuP = pop(t, tRuns - LD - 0.3, 0.45);
  const flash = switched ? 1 - eo(prog(t, tInt, tInt + 0.7)) : 0;
  return (
    <Win t={t} a={a} b={b}>
      <Head step="03 · THE FIX" title="Tasks + scheduler" />
      {taskBox(330, "Sensor task", "reads the sensors", "LOW", C.hi, tSplit, 150, C.line)}
      {taskBox(510, "WiFi task", "sends the data", "MEDIUM", C.warm, tSplit + 0.5, 200, C.line)}
      {taskBox(690, "Motor task", "stops the motor on time", "HIGH", C.red, tTasks, 110, C.red)}
      {arrow(405, tSched)}{arrow(585, tSched)}{arrow(765, tSched)}
      {sp > 0.01 && (
        <div style={{ position: "absolute", left: 735, top: 330, width: 235, height: 510, opacity: clamp(sp * 1.5), transform: `scale(${mix(0.9, 1, eo(sp))})`, transformOrigin: "left center", background: C.warm, border: `3px solid ${C.warm}`, borderRadius: 8, padding: "26px 16px", textAlign: "center" }}>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 44, lineHeight: 1, color: C.dark, textTransform: "uppercase" }}>Scheduler</div>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 25, lineHeight: 1.3, color: C.dark, marginTop: 22 }}>picks the highest priority task that is ready</div>
        </div>
      )}
      {cpuP > 0.01 && (
        <div style={{ position: "absolute", left: X0, top: 900, width: CW, height: 200, opacity: clamp(cpuP * 1.5), background: switched ? `rgba(255,107,74,${0.15 + flash * 0.35})` : C.card, border: `4px solid ${switched ? C.red : C.hi}`, borderRadius: 8, padding: "20px 30px" }}>
          <div style={{ fontFamily: MF, fontWeight: 700, fontSize: 24, color: switched ? C.red : C.hi }}>CPU RUNS NOW</div>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 84, lineHeight: 1.05, color: C.ink, textTransform: "uppercase", marginTop: 4 }}>{switched ? "Motor task" : "Sensor task"} <span style={{ color: switched ? C.red : C.hi }}>▶</span></div>
        </div>
      )}
      <Tag t={t} at={tInt} x={X0} y={1130} text="⚡ INTERRUPTED: SENSOR TASK PAUSES" color={C.red} fs={26} />
      <Tag t={t} at={tUrg} x={X0} y={1200} text="URGENT TASK RUNS FIRST" color={C.hi} fs={26} />
      <Box t={t} at={tRtos} x={X0} y={0} w={0} h={0} title="" />
    </Win>
  );
};

/* 04: real examples */
const Ex: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.ex;
  const tEsp = tw("ESP32"), tFree = tw("FreeRTOS", 50), tArd = tw("Arduino", 51), tLoop = tw("loop", 53), tIn = tw("inside", 54), tTask = tw("task", 55), tZep = tw("Zephyr"), tOpen = tw("open", 58), tSup = tw("supports");
  const lay = (at: number, x: number, y: number, w: number, h: number, col: string, label: string, lc: string, dashed = false) => {
    const p = pop(t, at - LD, 0.45);
    if (p <= 0.01) return null;
    return (
      <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p * 1.5), transform: `scale(${mix(0.96, 1, eo(p))})`, border: `${dashed ? 4 : 3}px ${dashed ? "dashed" : "solid"} ${col}`, borderRadius: 10, background: dashed ? "transparent" : "rgba(20,56,40,0.55)" }}>
        <div style={{ position: "absolute", left: 16, top: 10, fontFamily: MF, fontWeight: 700, fontSize: 22, color: lc, letterSpacing: 1 }}>{label}</div>
      </div>
    );
  };
  const pl = pop(t, tLoop - LD, 0.45);
  return (
    <Win t={t} a={a} b={b}>
      <Head step="04 · REAL EXAMPLES" title="You may use one already" size={72} />
      {lay(tEsp, X0, 330, CW, 560, C.mute, "ESP32 BOARD", C.mute)}
      {lay(tFree, X0 + 30, 395, CW - 60, 465, C.warm, "FREERTOS (the RTOS)", C.warm)}
      {lay(tArd, X0 + 60, 455, CW - 120, 385, C.line, "ARDUINO CODE ON ESP32", C.mute)}
      {lay(tTask, X0 + 90, 515, CW - 180, 300, C.hi, "A FREERTOS TASK (loopTask)", C.hi, true)}
      {pl > 0.01 && (
        <div style={{ position: "absolute", left: X0 + 130, top: 590, width: CW - 260, height: 150, opacity: clamp(pl * 1.5), transform: `translateY(${mix(20, 0, eo(pl))}px)`, background: tIn <= t ? "rgba(198,242,78,0.18)" : C.card, border: `3px solid ${C.hi}`, borderRadius: 8, padding: "20px 28px" }}>
          <div style={{ fontFamily: MF, fontSize: 22, color: C.mute }}>YOUR ARDUINO CODE</div>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 70, color: C.hi, lineHeight: 1.05 }}>setup() + loop()</div>
        </div>
      )}
      <Box t={t} at={tZep} x={X0} y={940} w={CW} h={130} title="Zephyr" sub="another RTOS" fs={64} color={C.warm} />
      <Tag t={t} at={tOpen} x={X0 + 560} y={968} text="OPEN SOURCE" color={C.hi} fs={26} />
      <Box t={t} at={tSup} x={X0} y={1100} w={CW} h={130} title="Supports the UNO R4 WiFi board ✓" active color={C.hi} fs={46} />
    </Win>
  );
};

/* 05: Linux */
const Lin: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.lin;
  const tApp = tw("applications", 63), tFile = tw("file", 63), tScr = tw("screen"), tLin = tw("Linux", 66), tVer = tw("version"), tReal = tw("real", 70), tPre = tw("Preempt");
  const ar = eo(prog(t, tLin - LD - 0.2, tLin - LD));
  return (
    <Win t={t} a={a} b={b}>
      <Head step="05 · A BIGGER SYSTEM" title="Need a full OS?" />
      <Box t={t} at={tApp} x={X0} y={330} w={CW} h={110} n="[1]" title="Many applications" fs={50} />
      <Box t={t} at={tFile} x={X0} y={460} w={CW} h={110} n="[2]" title="A file system" fs={50} />
      <Box t={t} at={tScr} x={X0} y={590} w={CW} h={110} n="[3]" title="A screen" fs={50} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: ar }}>
        <path d="M540 715 V775" stroke={C.mute} strokeWidth={8} fill="none" /><path d="M520 770 l20 24 l20 -24 z" fill={C.mute} />
      </svg>
      <Box t={t} at={tLin} x={X0} y={810} w={CW} h={150} title="Use Linux" sub="a full operating system" active fs={78} />
      <Box t={t} at={tVer} x={X0} y={1010} w={CW} h={120} title="Linux 6.12 · PREEMPT_RT" sub="added to the main Linux kernel" fs={46} color={C.warm} />
      <Box t={t} at={tReal} x={X0} y={1150} w={CW} h={110} title="Can be set up for real time work" fs={40} color={C.hi} />
      <Box t={t} at={tPre} x={0} y={0} w={0} h={0} title="" />
    </Win>
  );
};

/* 06: the rule + question */
const Rule: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = A.rule;
  const tSimple = tw("simple", 73), tMany = tw("Many", 73), tBig = tw("big"), tWhat = tw("What"), tCom = tw("comments");
  const row = (y: number, at: number, to: number, title: string, sub: string, col: string, appear = at) => {
    const act = t >= at - LD && t < to;
    return <Box t={t} at={appear} x={X0} y={y} w={CW} h={150} title={title} sub={sub} active={act} color={col} fs={72} />;
  };
  return (
    <Win t={t} a={a} b={b}>
      <Head step="06 · THE RULE" title="Which one is yours?" />
      {row(330, tSimple, tMany - 0.1, "Plain code", "a few simple jobs", C.hi, tw("So", 73) + 0.3)}
      {row(510, tMany, tBig - 0.1, "An RTOS", "many jobs with timing", C.warm)}
      {row(690, tBig, tWhat - 0.1, "Linux", "a big system with applications", C.hi)}
      <Box t={t} at={tWhat} x={X0} y={900} w={CW} h={200} title="What are you building?" active color={C.hi} fs={74} />
      <Box t={t} at={tCom} x={X0} y={1130} w={CW} h={100} title="Tell me in the comments" fs={50} color={C.warm} />
    </Win>
  );
};

const End: React.FC<{ t: number }> = ({ t }) => {
  const a = A.end[0];
  if (t < a - 0.05) return null;
  const p = eo(prog(t, a, a + 0.6));
  return (
    <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: p, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("shw/logo_t.png")} style={{ width: 380 }} />
    </div>
  );
};

/* ---------- audio ---------- */
const cue = (w: string, after: number, name: string, vol = 0.1, d = 0.2, nth = 0): [number, string, number] => [tw(w, after, nth) - d, name, vol];
const CUES = (): [number, string, number][] => {
  const L: [number, string, number][] = [];
  for (const k of ["prob", "fix", "ex", "lin", "rule"] as const) L.push([A[k][0] - 0.1, "swish_fast_1", 0.06]);
  L.push(cue("Arduino", 3, "ui_pop_1"), cue("no", 5, "ui_pop_2", 0.08), cue("One", 7, "ui_pop_1", 0.08));
  L.push(cue("Read", 8, "ui_pop_2"), cue("check", 9, "ui_pop_1"), cue("blink", 10, "ui_pop_2"), cue("simple", 12, "ui_confirm_2", 0.14));
  L.push(cue("motor", 15, "ui_pop_1"), cue("display", 16, "ui_pop_2"), cue("WiFi", 17, "ui_pop_1"), cue("takes", 18, "ui_pop_2", 0.12));
  L.push(cue("button", 21, "ui_pop_1"), cue("late", 22, "impact_soft_1", 0.14, 0.15), cue("motor", 23, "ui_pop_1"), cue("stop", 24, "impact_soft_1", 0.14, 0.15));
  L.push(cue("board", 25, "ui_confirm_2", 0.14), cue("timing", 26, "ui_pop_2", 0.12));
  L.push(cue("split", 32, "ui_pop_1"), cue("tasks", 34, "ui_pop_2"), cue("stack", 36, "ui_pop_1", 0.1), cue("scheduler", 37, "data_blips_1", 0.1), cue("priority", 40, "ui_pop_2", 0.1));
  L.push(cue("interrupt", 43, "impact_soft_1", 0.2, 0.15), cue("urgent", 45, "ui_confirm_2", 0.14));
  L.push(cue("ESP32", 48, "ui_pop_1"), cue("FreeRTOS", 50, "ui_pop_2"), cue("Arduino", 51, "ui_pop_1"), cue("loop", 53, "ui_pop_2"), cue("task", 55, "ui_confirm_2", 0.12));
  L.push(cue("Zephyr", 57, "ui_pop_1"), cue("open", 58, "ui_pop_2", 0.08), cue("supports", 60, "ui_confirm_2", 0.14));
  L.push(cue("applications", 63, "ui_pop_1"), cue("file", 64, "ui_pop_2"), cue("screen", 65, "ui_pop_1"), cue("Linux", 66, "ui_confirm_2", 0.16), cue("version", 67, "ui_pop_2"), cue("real", 70, "ui_pop_1", 0.1));
  L.push(cue("simple", 73, "ui_pop_1"), cue("Many", 76, "ui_pop_2"), cue("big", 80, "ui_pop_1"), cue("What", 82, "ui_confirm_2", 0.16), cue("comments", 85, "ui_pop_2", 0.1));
  L.push([VOICE + 0.2, "success_chime_1", 0.1]);
  return L;
};

export const RtosVideo: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS - LEAD;
  let dip = 0;
  for (const k of ["prob", "fix", "ex", "lin", "rule"] as const) dip = Math.max(dip, 1 - Math.abs(t - A[k][0]) / 0.14);
  const flash = t >= 3.2 && t < 3.55 ? 1 - prog(t, 3.2, 3.55) : 0; // the hit
  const musicLevel = (f: number) => {
    const x = f / FPS - LEAD;
    if (x < 3.2) return 0;
    if (x > VOICE + 0.1) return 0.07;
    return 0.035;
  };
  const cues = CUES();
  const showLogo = t > 3.3 && t < A.end[0] - 0.1;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Hook t={t} /><Plain t={t} /><Prob t={t} /><Fix t={t} /><Ex t={t} /><Lin t={t} /><Rule t={t} />
      {dip > 0 && <div style={{ position: "absolute", inset: 0, background: C.bg, opacity: clamp(dip) * 0.8 }} />}
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: C.hi, opacity: flash * 0.45 }} />}
      <Captions t={t} />
      <End t={t} />
      {showLogo && <Img src={staticFile("shw/logo_t.png")} style={{ position: "absolute", right: 110, top: 168, width: 78, opacity: 0.9 }} />}
      <Sequence from={Math.round(LEAD * FPS)}><Audio src={staticFile("shw/rtos_voice.mp3")} volume={1} /></Sequence>
      <Sequence from={0}><Audio src={staticFile("rtos/hook_sfx.wav")} volume={0.55} /></Sequence>
      <Audio src={staticFile("shw/music.mp3")} loop volume={(f) => musicLevel(f) * interpolate(f, [0, 20, TOTAL - 60, TOTAL], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {cues.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, Math.round((LEAD + at) * FPS))} durationInFrames={Math.round(1.3 * FPS)}>
          <Audio src={staticFile(`shw/sfx/${name}.wav`)} volume={(f) => vol * interpolate(f, [0, 28, 39], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
