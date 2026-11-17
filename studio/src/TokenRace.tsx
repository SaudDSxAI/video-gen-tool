import React, { useMemo } from "react";
import {
  AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { noise2D } from "@remotion/noise";
import { DISPLAY, MONO, loadFonts } from "./fonts";

loadFonts();

/* ---------- look ---------- */
const INK = "#08080B";
const CREAM = "#F2EDE4";
const ACCENT = "#FF6B2C";
const COOL = "#3BC9DB";

/* ---------- token layout (mono font = every letter is the same width, so the layout is exact) ---------- */
const FS = 70;
const CW = FS * 0.6;
const PADX = 18;
const CHIP_H = 100;
const GAP = 16;
const LINE_H = 122;
const MARGIN_X = 60;
const SENT_Y = 420;
const MAXW = 1080 - 2 * MARGIN_X;

const PROMPT = ["The", "capital", "of", "France", "is"];
const WINNER = "Paris";
const CONT = [".", "It", "'s", "famous", "for", "the", "Eiffel", "Tower", "."];
const ALL = [...PROMPT, WINNER, ...CONT];
const WIN_IDX = PROMPT.length;

const chipW = (t: string) => t.length * CW + 2 * PADX;

type Box = { x: number; y: number; w: number };
function layout(tokens: string[]): Box[] {
  // fill lines left to right, then centre every line
  const raw: { x: number; line: number; w: number }[] = [];
  const lineW: number[] = [0];
  let x = 0;
  let line = 0;
  for (const t of tokens) {
    const w = chipW(t);
    if (x > 0 && x + w > MAXW) {
      x = 0;
      line += 1;
      lineW.push(0);
    }
    raw.push({ x, line, w });
    lineW[line] = x + w;
    x += w + GAP;
  }
  return raw.map((r) => ({ x: MARGIN_X + (MAXW - lineW[r.line]) / 2 + r.x, y: SENT_Y + r.line * LINE_H, w: r.w }));
}
const BOXES = layout(ALL);

/* ---------- timeline (frames at 30 fps) ---------- */
const PROMPT_AT = [8, 14, 20, 26, 32];
const SLOT_AT = 40;
const PANEL_AT = 48;
const RACE_END = 146;
const PICK = 152;
const FLY_START = 166;
const LAND = 188;
const CONT_START = 204;
const STEPS = [9, 8, 7, 6, 5, 5, 4, 4, 4];
const CONT_AT: number[] = [];
{
  let s = CONT_START;
  for (const d of STEPS) {
    s += d;
    CONT_AT.push(s);
  }
}
const DONE = CONT_AT[CONT_AT.length - 1];
const HEAD_AT = [266, 276, 286];
export const TOTAL = 322;

/* ---------- probability panel ---------- */
const PANEL_X = 80;
const PANEL_Y = 860;
const PANEL_W = 920;
const ROW0 = 118;
const ROW_H = 122;
const ROWS = [
  { t: "a", start: 0.3, end: 0.03 },
  { t: "the", start: 0.24, end: 0.025 },
  { t: "Paris", start: 0.2, end: 0.91 },
  { t: "known", start: 0.16, end: 0.02 },
  { t: "Lyon", start: 0.1, end: 0.015 },
];
const WIN_ROW = 2;
const rowChipPos = (i: number) => ({ x: PANEL_X + 40, y: PANEL_Y + ROW0 + i * ROW_H + (ROW_H - CHIP_H) / 2 });

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeIO = Easing.inOut(Easing.cubic);
const easeOut = Easing.out(Easing.cubic);

function raceValues(f: number): number[] {
  const p = easeIO(clamp01((f - PANEL_AT - 10) / (RACE_END - PANEL_AT - 10)));
  const raw = ROWS.map((r, i) => {
    const jitter = noise2D(`row${i}`, f * 0.07, 0) * 0.13 * Math.pow(1 - p, 1.4);
    return Math.max(0.006, r.start + (r.end - r.start) * p + jitter);
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / sum);
}
const leaderAt = (f: number) => {
  const v = raceValues(f);
  return v.indexOf(Math.max(...v));
};

/* ---------- small building blocks ---------- */
const Chip: React.FC<{
  text: string; x: number; y: number; appear: number; tone: "prompt" | "win" | "gen"; glow?: number; scale?: number;
}> = ({ text, x, y, appear, tone, glow = 0, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - appear, fps, config: { damping: 13, stiffness: 180, mass: 0.6 } });
  if (frame < appear) return null;
  const color = tone === "prompt" ? CREAM : ACCENT;
  const border = tone === "prompt" ? "rgba(242,237,228,0.20)" : tone === "win" ? ACCENT : "rgba(255,107,44,0.45)";
  const bg = tone === "win" ? "rgba(255,107,44,0.14)" : tone === "gen" ? "rgba(255,107,44,0.06)" : "rgba(242,237,228,0.045)";
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: chipW(text), height: CHIP_H, borderRadius: 16,
        border: `2px solid ${border}`, background: bg, color, fontFamily: MONO, fontWeight: 500, fontSize: FS,
        display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "pre",
        opacity: s, filter: `blur(${(1 - s) * 10}px)`,
        transform: `translateY(${(1 - s) * 34}px) scale(${(0.6 + 0.4 * s) * scale})`,
        boxShadow: glow > 0 ? `0 0 ${50 * glow}px rgba(255,107,44,${0.7 * glow}), inset 0 0 ${24 * glow}px rgba(255,107,44,${0.35 * glow})` : "none",
      }}
    >
      {text}
    </div>
  );
};

const Slot: React.FC<{ box: Box; from: number; to: number; strong?: boolean }> = ({ box, from, to, strong }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from || frame >= to) return null;
  const s = spring({ frame: frame - from, fps, config: { damping: 14 } });
  const blink = Math.floor((frame - from) / 9) % 2 === 0 ? 1 : 0.15;
  const pulse = strong ? 0.5 + 0.5 * Math.sin((frame - from) / 6) : 0;
  return (
    <div
      style={{
        position: "absolute", left: box.x, top: SENT_Y + (box.y - SENT_Y), width: box.w, height: CHIP_H, borderRadius: 16,
        border: `2px dashed rgba(242,237,228,${0.25 + 0.3 * pulse})`, opacity: s, transform: `scale(${0.8 + 0.2 * s})`,
        display: "flex", alignItems: "center", paddingLeft: PADX,
        boxShadow: strong ? `0 0 ${30 * pulse}px rgba(255,107,44,${0.25 * pulse})` : "none",
      }}
    >
      <div style={{ width: 5, height: 54, background: ACCENT, opacity: blink, borderRadius: 2 }} />
    </div>
  );
};

/* tiny bars that flicker above each new word: "it is guessing again" */
const MiniRace: React.FC<{ box: Box; from: number; to: number; seed: number }> = ({ box, from, to, seed }) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  const p = (frame - from) / Math.max(1, to - from);
  return (
    <div style={{ position: "absolute", left: box.x + PADX + 14, top: box.y + 26, display: "flex", flexDirection: "column", gap: 9 }}>
      {[0, 1, 2].map((i) => {
        const room = Math.max(24, box.w - 2 * PADX - 22);
        const w = room * (i === 0 ? 0.35 + 0.65 * p : (0.15 + 0.6 * random(`mr${seed}-${i}-${frame}`)) * (1 - p));
        return <div key={i} style={{ width: w, height: 8, borderRadius: 4, background: i === 0 ? ACCENT : "rgba(242,237,228,0.35)" }} />;
      })}
    </div>
  );
};

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="1080" height="1920">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 12} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const ax = 540 + noise2D("ax", frame * 0.004, 0) * 260;
  const ay = 820 + noise2D("ay", frame * 0.004, 0) * 260;
  const bx = 540 + noise2D("bx", frame * 0.003, 0) * 300;
  const by = 1500 + noise2D("by", frame * 0.003, 0) * 200;
  const heat = interpolate(frame, [PANEL_AT, LAND, LAND + 30], [0.16, 0.26, 0.18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: INK }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 900px at ${ax}px ${ay}px, rgba(255,107,44,${heat}), transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(800px 700px at ${bx}px ${by}px, rgba(59,201,219,0.07), transparent 70%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(242,237,228,0.11) 1.6px, transparent 1.8px)",
          backgroundSize: "44px 44px", backgroundPosition: `0px ${-frame * 0.5}px`,
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 80%)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 48%, transparent 55%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ---------- the probability card ---------- */
const Panel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < PANEL_AT || frame > LAND + 4) return null;
  const inS = spring({ frame: frame - PANEL_AT, fps, config: { damping: 16, stiffness: 120 } });
  const out = easeIO(clamp01((frame - FLY_START) / (LAND - FLY_START - 2)));
  const vals = raceValues(Math.min(frame, RACE_END + 4));
  const lead = vals.indexOf(Math.max(...vals));
  const picked = frame >= PICK;
  const pickFlash = picked ? interpolate(frame - PICK, [0, 4, 16], [0, 1, 0.35], { extrapolateRight: "clamp" }) : 0;
  return (
    <div
      style={{
        position: "absolute", left: PANEL_X, top: PANEL_Y, width: PANEL_W, height: ROW0 + ROWS.length * ROW_H + 34,
        borderRadius: 36, border: "1.5px solid rgba(242,237,228,0.12)",
        background: "linear-gradient(180deg, rgba(242,237,228,0.06), rgba(242,237,228,0.02))",
        opacity: inS * (1 - out), transform: `translateY(${(1 - inS) * 140 + out * 90}px) scale(${1 - out * 0.05})`,
        boxShadow: "0 40px 120px rgba(0,0,0,0.55)",
      }}
    >
      <div style={{ position: "absolute", left: 40, top: 40, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 6, color: "rgba(242,237,228,0.55)" }}>
        NEXT WORD?
      </div>
      <div style={{ position: "absolute", right: 40, top: 40, fontFamily: MONO, fontWeight: 500, fontSize: 30, letterSpacing: 4, color: "rgba(242,237,228,0.35)" }}>
        CHANCE
      </div>
      {ROWS.map((r, i) => {
        const rs = spring({ frame: frame - PANEL_AT - 6 - i * 4, fps, config: { damping: 15 } });
        const isLead = i === lead;
        const isWin = i === WIN_ROW;
        const dim = picked && !isWin ? interpolate(frame - PICK, [0, 10], [1, 0.25], { extrapolateRight: "clamp" }) : 1;
        const top = ROW0 + i * ROW_H;
        const barW = 400 * vals[i] * rs;
        const hidden = isWin && frame >= FLY_START; // the flying copy takes over
        return (
          <div key={r.t} style={{ position: "absolute", left: 0, top, width: PANEL_W, height: ROW_H, opacity: rs * dim, transform: `translateX(${(1 - rs) * -60}px)` }}>
            {isWin && picked && (
              <div style={{ position: "absolute", left: 18, right: 18, top: 8, bottom: 8, borderRadius: 22, background: `rgba(255,107,44,${0.16 * pickFlash})`, border: `2px solid rgba(255,107,44,${0.6 * pickFlash})` }} />
            )}
            {!hidden && (
              <div
                style={{
                  position: "absolute", left: 40, top: (ROW_H - CHIP_H) / 2, width: chipW(r.t), height: CHIP_H, borderRadius: 16,
                  border: `2px solid ${isLead ? ACCENT : "rgba(242,237,228,0.18)"}`,
                  background: isLead ? "rgba(255,107,44,0.12)" : "rgba(242,237,228,0.04)",
                  color: isLead ? ACCENT : CREAM, fontFamily: MONO, fontWeight: 500, fontSize: FS,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transform: `scale(${isWin && picked ? 1 + 0.08 * pickFlash : 1})`,
                }}
              >
                {r.t}
              </div>
            )}
            <div style={{ position: "absolute", left: 310, top: ROW_H / 2 - 13, width: 400, height: 26, borderRadius: 13, background: "rgba(242,237,228,0.07)" }} />
            <div
              style={{
                position: "absolute", left: 310, top: ROW_H / 2 - 13, width: barW, height: 26, borderRadius: 13,
                background: isLead ? `linear-gradient(90deg, #FF9A5C, ${ACCENT})` : "rgba(242,237,228,0.38)",
                boxShadow: isLead ? "0 0 28px rgba(255,107,44,0.6)" : "none",
              }}
            />
            <div
              style={{
                position: "absolute", right: 40, top: 0, height: ROW_H, display: "flex", alignItems: "center",
                fontFamily: MONO, fontWeight: 700, fontSize: 50, color: isLead ? ACCENT : "rgba(242,237,228,0.7)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round(vals[i] * 100)}%
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------- the winner flies into the sentence ---------- */
const Flight: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < FLY_START || frame >= LAND) return null;
  const S = rowChipPos(WIN_ROW);
  const E = BOXES[WIN_IDX];
  const C = { x: (S.x + E.x) / 2 + 220, y: Math.min(S.y, E.y) - 120 };
  const at = (fr: number) => {
    const t = easeIO(clamp01((fr - FLY_START) / (LAND - FLY_START)));
    const x = (1 - t) * (1 - t) * S.x + 2 * (1 - t) * t * C.x + t * t * E.x;
    const y = (1 - t) * (1 - t) * S.y + 2 * (1 - t) * t * C.y + t * t * E.y;
    return { x, y, t };
  };
  const ghosts = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((k) => ({ k, ...at(frame - k * 0.55) }));
  const cur = at(frame);
  const chip = (x: number, y: number, t: number, op: number, key: string, blur = 0) => (
    <div
      key={key}
      style={{
        position: "absolute", left: x, top: y, width: chipW(WINNER), height: CHIP_H, borderRadius: 16,
        border: `2px solid ${ACCENT}`, background: "rgba(255,107,44,0.2)", color: ACCENT,
        fontFamily: MONO, fontWeight: 500, fontSize: FS, display: "flex", alignItems: "center", justifyContent: "center",
        opacity: op, transform: `scale(${1 + 0.4 * Math.sin(Math.PI * t)}) rotate(${-7 * Math.sin(Math.PI * t)}deg)`,
        boxShadow: `0 0 ${60 * op}px rgba(255,107,44,${0.6 * op})`, filter: blur ? `blur(${blur}px)` : undefined,
      }}
    >
      {WINNER}
    </div>
  );
  return (
    <>
      {ghosts.map((g) => chip(g.x, g.y, g.t, 0.2 * (1 - g.k / 11), `g${g.k}`, 1 + g.k * 0.7))}
      {chip(cur.x, cur.y, cur.t, 1, "cur")}
    </>
  );
};

/* ---------- landing burst ---------- */
const Burst: React.FC = () => {
  const frame = useCurrentFrame();
  const f = frame - LAND;
  if (f < 0 || f > 30) return null;
  const b = BOXES[WIN_IDX];
  const cx = b.x + b.w / 2;
  const cy = b.y + CHIP_H / 2;
  const ringP = easeOut(clamp01(f / 20));
  return (
    <>
      <div
        style={{
          position: "absolute", left: cx - 80, top: cy - 80, width: 160, height: 160, borderRadius: "50%",
          border: `${6 * (1 - ringP) + 1}px solid ${ACCENT}`, opacity: 1 - ringP, transform: `scale(${0.4 + ringP * 5})`,
        }}
      />
      {new Array(28).fill(0).map((_, i) => {
        const ang = random(`pa${i}`) * Math.PI * 2;
        const dist = (90 + random(`pd${i}`) * 300) * easeOut(clamp01(f / 26));
        const size = 5 + random(`ps${i}`) * 9;
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: cx + Math.cos(ang) * dist - size / 2, top: cy + Math.sin(ang) * dist - size / 2,
              width: size, height: size, borderRadius: "50%", background: i % 3 === 0 ? CREAM : ACCENT,
              opacity: 1 - clamp01(f / 28), boxShadow: `0 0 12px ${ACCENT}`,
            }}
          />
        );
      })}
    </>
  );
};

/* ---------- the closing words ---------- */
const Headline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = ["Guess.", "Pick.", "Repeat."];
  return (
    <>
      {words.map((w, i) => {
        const s = spring({ frame: frame - HEAD_AT[i], fps, config: { damping: 12, stiffness: 160, mass: 0.7 } });
        if (frame < HEAD_AT[i]) return null;
        return (
          <div
            key={w}
            style={{
              position: "absolute", left: 0, width: 1080, top: 1050 + i * 190, textAlign: "center",
              fontFamily: DISPLAY, fontWeight: 700, fontSize: 168, letterSpacing: -4, lineHeight: 1,
              color: i === 2 ? ACCENT : CREAM, opacity: clamp01(s * 1.4),
              transform: `scale(${interpolate(s, [0, 1], [2.1, 1])})`, filter: `blur(${(1 - s) * 18}px)`,
              textShadow: i === 2 ? "0 0 60px rgba(255,107,44,0.55)" : "none",
            }}
          >
            {w}
          </div>
        );
      })}
    </>
  );
};

/* ---------- sound ---------- */
const Sfx: React.FC<{ at: number; src: string; vol?: number; len?: number }> = ({ at, src, vol = 1, len = 90 }) => (
  <Sequence from={at} durationInFrames={len} layout="none">
    <Audio src={staticFile(`sfx/${src}`)} volume={vol} />
  </Sequence>
);

const Sound: React.FC = () => {
  const leaderChanges = useMemo(() => {
    const out: number[] = [];
    let prev = leaderAt(PANEL_AT + 10);
    for (let f = PANEL_AT + 11; f <= RACE_END; f++) {
      const l = leaderAt(f);
      if (l !== prev && (out.length === 0 || f - out[out.length - 1] > 5)) out.push(f);
      prev = l;
    }
    return out;
  }, []);
  return (
    <>
      <Sequence from={0} durationInFrames={TOTAL} layout="none">
        <Audio
          src={staticFile("sfx/bed_space.wav")} loop
          volume={(f) => interpolate(f, [0, 15, TOTAL - 20, TOTAL], [0, 0.32, 0.32, 0], { extrapolateRight: "clamp" })}
        />
      </Sequence>
      <Sequence from={PANEL_AT} durationInFrames={LAND - PANEL_AT} layout="none">
        <Audio src={staticFile("sfx/electric_hum_1.wav")} volume={(f) => interpolate(f, [0, 20, LAND - PANEL_AT - 10, LAND - PANEL_AT], [0, 0.1, 0.16, 0], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Sfx at={0} src="keyboard_typing_1.wav" vol={0.28} len={26} />
      {PROMPT_AT.map((a) => <Sfx key={`p${a}`} at={a} src="pop_in.wav" vol={0.7} len={8} />)}
      <Sfx at={PANEL_AT} src="whoosh_soft.wav" vol={0.6} len={25} />
      <Sfx at={PANEL_AT + 10} src="blips.wav" vol={0.3} len={34} />
      {leaderChanges.map((a) => <Sfx key={`l${a}`} at={a} src="switch_click_1.wav" vol={0.45} len={10} />)}
      <Sfx at={PICK} src="switch_click_1.wav" vol={0.9} len={10} />
      <Sfx at={FLY_START - 8} src="whoosh_rise.wav" vol={0.7} len={30} />
      <Sfx at={LAND} src="impact.wav" vol={1} len={40} />
      {CONT_AT.map((a) => <Sfx key={`c${a}`} at={a} src="tick.wav" vol={0.85} len={4} />)}
      <Sfx at={DONE + 1} src="shimmer.wav" vol={0.45} len={54} />
      <Sfx at={HEAD_AT[0] - 2} src="whoosh_hit_1.wav" vol={0.8} len={12} />
      <Sfx at={HEAD_AT[1] - 2} src="whoosh_hit_2.wav" vol={0.8} len={12} />
      <Sfx at={HEAD_AT[2] - 1} src="impact.wav" vol={0.85} len={36} />
    </>
  );
};

/* ---------- the whole scene ---------- */
export const TokenRace: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // camera: slow push in, a small tilt that settles, and a shake when the word lands
  const push = interpolate(frame, [0, TOTAL], [1, 1.03]);
  const tilt = interpolate(frame, [0, LAND], [7, 0], { extrapolateRight: "clamp", easing: easeOut });
  const shakeAmp = frame >= LAND && frame < LAND + 14 ? 20 * Math.pow(1 - (frame - LAND) / 14, 2) : 0;
  const sx = noise2D("sx", frame * 0.9, 0) * shakeAmp;
  const sy = noise2D("sy", frame * 0.9, 0) * shakeAmp;
  const flash = interpolate(frame, [LAND, LAND + 2, LAND + 14], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const landBox = BOXES[WIN_IDX];
  // the camera leans into the sentence while it writes itself, then pulls back for the headline
  const zoom = interpolate(frame, [LAND, CONT_START, DONE, HEAD_AT[0] - 6, HEAD_AT[0] + 10], [1, 1.02, 1.06, 1.06, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeIO,
  });

  // when the headline arrives, the sentence steps back
  const back = easeIO(clamp01((frame - (HEAD_AT[0] - 6)) / 14));
  // after the card leaves, the sentence glides to the middle of the screen; it goes back up for the headline
  const centre = easeIO(clamp01((frame - (LAND + 6)) / 18)) * (1 - back) * 300;

  const kicker = "HOW CHATGPT PICKS ITS NEXT WORD";
  const typed = Math.floor(interpolate(frame, [0, 22], [0, kicker.length], { extrapolateRight: "clamp" }));
  const generated = (frame >= LAND ? 1 : 0) + CONT_AT.filter((a) => frame >= a).length;
  const counterS = spring({ frame: frame - SLOT_AT, fps, config: { damping: 16 } });

  const winGlow = frame >= LAND ? interpolate(frame - LAND, [0, 30], [1, 0.35], { extrapolateRight: "clamp" }) : 0;
  const doneWave = (i: number) => {
    const d = frame - (DONE + 2) - (i - WIN_IDX) * 1.5;
    return d > 0 && d < 12 ? Math.sin((d / 12) * Math.PI) : 0;
  };

  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      <Background />
      <AbsoluteFill
        style={{
          transform: `translate(${sx}px, ${sy}px) perspective(1800px) rotateX(${tilt}deg) scale(${push})`,
          transformOrigin: "50% 40%",
        }}
      >
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `540px ${SENT_Y + LINE_H + centre}px` }}>
        {/* top label + step counter */}
        <div style={{ position: "absolute", left: 80, top: 250, fontFamily: MONO, fontWeight: 700, fontSize: 32, letterSpacing: 5, color: "rgba(242,237,228,0.6)", whiteSpace: "pre" }}>
          {kicker.slice(0, typed)}
          <span style={{ color: ACCENT, opacity: frame < 30 && Math.floor(frame / 6) % 2 === 0 ? 1 : 0 }}>▍</span>
        </div>
        <div
          style={{
            position: "absolute", left: 80, top: 302, fontFamily: MONO, fontWeight: 500, fontSize: 30, letterSpacing: 4,
            color: "rgba(242,237,228,0.38)", opacity: counterS, fontVariantNumeric: "tabular-nums",
          }}
        >
          WORDS WRITTEN: <span style={{ color: generated ? ACCENT : "rgba(242,237,228,0.38)" }}>{String(generated).padStart(2, "0")}</span>
        </div>

        {/* the sentence */}
        <AbsoluteFill style={{ opacity: 1 - back * 0.45, transform: `translateY(${centre - back * 60}px) scale(${1 - back * 0.08})`, filter: `blur(${back * 2}px)`, transformOrigin: "50% 25%" }}>
          {PROMPT.map((t, i) => (
            <Chip key={`p${i}`} text={t} x={BOXES[i].x} y={BOXES[i].y} appear={PROMPT_AT[i]} tone="prompt" />
          ))}
          <Slot box={BOXES[WIN_IDX]} from={SLOT_AT} to={LAND} strong />
          {frame >= LAND && (
            <Chip text={WINNER} x={BOXES[WIN_IDX].x} y={BOXES[WIN_IDX].y} appear={LAND - 30} tone="win" glow={winGlow + doneWave(WIN_IDX)} />
          )}
          {CONT.map((t, k) => {
            const idx = WIN_IDX + 1 + k;
            const from = k === 0 ? CONT_START : CONT_AT[k - 1];
            return (
              <React.Fragment key={`c${k}`}>
                <Slot box={BOXES[idx]} from={from} to={CONT_AT[k]} />
                <MiniRace box={BOXES[idx]} from={from} to={CONT_AT[k]} seed={k} />
                <Chip text={t} x={BOXES[idx].x} y={BOXES[idx].y} appear={CONT_AT[k]} tone="gen" glow={doneWave(idx)} />
              </React.Fragment>
            );
          })}
        </AbsoluteFill>

        <Panel />
        <Flight />
        <Burst />
      </AbsoluteFill>
        <Headline />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `radial-gradient(520px 520px at ${landBox.x + landBox.w / 2}px ${landBox.y + CHIP_H / 2}px, rgba(255,190,140,0.55), transparent 70%)`,
          opacity: flash, mixBlendMode: "screen",
        }}
      />
      <Grain />
      <Sound />
    </AbsoluteFill>
  );
};
