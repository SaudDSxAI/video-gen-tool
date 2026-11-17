import React from "react";
import { interpolate, spring, Easing } from "remotion";

const BLUE = "#2F6BFF", LIME = "#C6F432", INK = "#111111";
export type HLab = { t0: number; t1: number; box: number[]; text: string; pos: string };
const clampO = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Animated highlight: the frame glides from the previous target to this one,
// glowing corner brackets, a soft pulse, and a numbered tag that pops in.
export const renderHighlights = (labs: HLab[], rt: number, W: number, vidH: number, off: number, fps: number, BODY: string) => {
  const R = (b: number[]) => ({ x: b[0] * W, y: b[1] * vidH - off, w: b[2] * W, h: b[3] * vidH });
  return labs.map((lb, i) => {
    if (rt < lb.t0 - 0.05 || rt > lb.t1 + 0.12) return null;
    const prev = i > 0 && lb.t0 - labs[i - 1].t1 < 0.9 ? labs[i - 1] : null;
    const lt = rt - lb.t0;
    const k = Math.min(1, Math.max(0, spring({ frame: Math.round(lt * fps), fps, config: { damping: 15, stiffness: 120 } })));
    const e = interpolate(lt, [0, 0.55], [0, 1], { ...clampO, easing: Easing.out(Easing.cubic) });
    const fade = interpolate(rt, [lb.t0 - 0.05, lb.t0 + 0.15, lb.t1 - 0.12, lb.t1 + 0.1], [0, 1, 1, 0], clampO);
    const T = R(lb.box);
    // start rect: previous target if close in time, otherwise the target expanded
    const S = prev ? R(prev.box) : { x: T.x - 36, y: T.y - 26, w: T.w + 72, h: T.h + 52 };
    const x = S.x + (T.x - S.x) * e, y = S.y + (T.y - S.y) * e, w = S.w + (T.w - S.w) * e, h = S.h + (T.h - S.h) * e;
    const pulse = 0.5 + 0.5 * Math.sin(rt * 5.2);
    const pillH = 46;
    let pl = x + 2, pt = y - pillH - 12;
    if (lb.pos === "b") pt = y + h + 12;
    if (lb.pos === "r") { pl = x + w + 16; pt = y + 18; }
    if (pt < 6) pt = y + 12;
    const brk = (s: React.CSSProperties) => <div style={{ position: "absolute", width: 30, height: 30, borderColor: INK, borderStyle: "solid", borderWidth: 0, ...s }} />;
    return (
      <div key={i} style={{ position: "absolute", inset: 0, opacity: fade, pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: x - 6, top: y - 6, width: w + 12, height: h + 12, borderRadius: 18, border: `3px solid ${BLUE}`, background: "rgba(47,107,255,.07)", boxShadow: `0 0 0 ${6 + 6 * pulse}px rgba(47,107,255,${0.10 + 0.08 * (1 - pulse)}), 0 0 34px rgba(47,107,255,.45)` }} />
        <div style={{ position: "absolute", left: x - 6, top: y - 6, width: w + 12, height: h + 12 }}>
          {brk({ left: -4, top: -4, borderTopWidth: 6, borderLeftWidth: 6, borderTopLeftRadius: 18 })}
          {brk({ right: -4, top: -4, borderTopWidth: 6, borderRightWidth: 6, borderTopRightRadius: 18 })}
          {brk({ left: -4, bottom: -4, borderBottomWidth: 6, borderLeftWidth: 6, borderBottomLeftRadius: 18 })}
          {brk({ right: -4, bottom: -4, borderBottomWidth: 6, borderRightWidth: 6, borderBottomRightRadius: 18 })}
        </div>
        <div style={{ position: "absolute", left: pl, top: pt, transform: `translateY(${(1 - k) * 12}px) scale(${0.75 + 0.25 * k})`, transformOrigin: "0 100%", opacity: Math.min(1, k * 1.6), padding: "0 20px 0 8px", height: pillH, display: "flex", alignItems: "center", gap: 10, borderRadius: 26, background: LIME, color: INK, border: `2.5px solid ${INK}`, fontFamily: BODY, fontWeight: 800, fontSize: 23, whiteSpace: "nowrap", boxShadow: "0 10px 24px rgba(17,17,17,.22)" }}>
          <span style={{ width: 28, height: 28, borderRadius: 14, background: BLUE, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{i + 1}</span>{lb.text}
        </div>
      </div>
    );
  });
};
