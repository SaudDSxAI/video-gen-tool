// Studio page export: renders edit/timeline.json (v2) of any video. Started by studio_mcp/exporter.py with --props.
import { registerRoot, Composition } from "remotion";
import React from "react";
import { StudioTimeline, type StudioProps } from "./studio_timeline/Timeline";
import { duration } from "./studio_timeline/shared/model";

const even = (x: number) => Math.max(2, Math.round(x / 2) * 2);
const Comp = StudioTimeline as unknown as React.FC<Record<string, unknown>>;

registerRoot(() => React.createElement(Composition, {
  id: "StudioTimeline",
  component: Comp,
  durationInFrames: 30,
  fps: 30,
  width: 1080,
  height: 1920,
  defaultProps: { tl: { v: 2, tracks: [] }, urls: {}, scale: 1, fps: 30 },
  calculateMetadata: ({ props }: { props: Record<string, unknown> }) => {
    const p = props as StudioProps;
    const W = p.tl.width ?? 1080, H = p.tl.height ?? 1920;
    return {
      fps: p.fps,
      width: even(W * p.scale),
      height: even(H * p.scale),
      // timeline times are kept to the millisecond: 467 frames = 15.567 s, and 15.567 * 30 = 467.01, so a plain
      // ceil made one extra (black) frame. Rounding error is at most 0.0005 s * fps (0.03 frames at 60 fps).
      durationInFrames: Math.max(1, Math.ceil(duration(p.tl) * p.fps - 0.05)),
    };
  },
}));
