import React from "react";
import { AbsoluteFill } from "remotion";
import { CYAN, eio, eo, prog } from "./common";
import { useT } from "./Parts";

/** circle that opens from (x,y) at time `at` */
export const Iris: React.FC<React.PropsWithChildren<{ at: number; x?: number; y?: number; dur?: number }>> = ({ at, x = 540, y = 700, dur = 0.45, children }) => {
  const t = useT();
  const r = prog(t, at, at + dur, eo) * 2300;
  return <AbsoluteFill style={{ clipPath: `circle(${r}px at ${x}px ${y}px)` }}>{children}</AbsoluteFill>;
};
/** slides up from the bottom */
export const SlideUp: React.FC<React.PropsWithChildren<{ at: number; dur?: number }>> = ({ at, dur = 0.4, children }) => {
  const t = useT();
  return <AbsoluteFill style={{ transform: `translateY(${(1 - prog(t, at, at + dur, eo)) * 1920}px)` }}>{children}</AbsoluteFill>;
};
/** slides in from the side */
export const SlideIn: React.FC<React.PropsWithChildren<{ at: number; dur?: number; from?: 1 | -1 }>> = ({ at, dur = 0.4, from = 1, children }) => {
  const t = useT();
  return <AbsoluteFill style={{ transform: `translateX(${(1 - prog(t, at, at + dur, eo)) * 1080 * from}px)` }}>{children}</AbsoluteFill>;
};
/** cyan scan line that wipes top->bottom, revealing children below it */
export const ScanWipe: React.FC<React.PropsWithChildren<{ at: number; dur?: number }>> = ({ at, dur = 0.5, children }) => {
  const t = useT();
  const y = prog(t, at, at + dur, eio) * 1940;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 ${1920 - y}px 0)` }}>{children}</AbsoluteFill>
      {y > 0 && y < 1935 && <div style={{ position: "absolute", left: 0, top: y - 4, width: 1080, height: 8, background: CYAN, boxShadow: `0 0 40px 12px ${CYAN}` }} />}
    </AbsoluteFill>
  );
};
