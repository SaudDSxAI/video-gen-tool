"use client";
/** The player canvas: draws renderPlan() (look.ts) with real <video>/<img>/text elements. Same plan as the export. */
import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";
import { type Timeline, end } from "./model";
import { type PlanItem, drawWindow, renderPlan } from "./look";
import { fontFaceCss } from "./fonts";

export const studioFileUrl = (p: string) => `/api/studio-files/${p.split("/").map(encodeURIComponent).join("/")}`;

export function Stage({ tl, t, k, urlOf, refFor, selected, onPick, onHandle }: {
  tl: Timeline; t: number; k: number;
  urlOf: (src: string) => string;
  refFor: (key: string) => (el: HTMLVideoElement | null) => void;
  selected: string[];
  onPick: (id: string | null, e: React.PointerEvent) => void;
  onHandle: (kind: "scale" | "rotate", e: React.PointerEvent) => void;
}) {
  const plan = useMemo(() => renderPlan(tl, t, k), [tl, t, k]);
  const fonts = useMemo(() => fontFaceCss(studioFileUrl), []);
  const shown = new Set(plan.filter((p) => p.kind === "media").map((p) => p.key));
  // videos that start within 2.5 s: mounted now, parked on their first frame
  const soon: { key: string; src: string }[] = [];
  for (const tr of tl.tracks) {
    if (tr.kind !== "video" || tr.hidden) continue;
    for (const c of tr.clips) {
      if (c.media !== "video" || !c.src || shown.has(c.id)) continue;
      const [w0] = drawWindow(tr, c);
      if (w0 > t && w0 - t < 2.5) soon.push({ key: c.id, src: c.src });
      else if (t >= end(c) && t - end(c) < 0.3) soon.push({ key: c.id, src: c.src });
    }
  }

  let children: ReactNode[] = [];
  const sel = new Set(selected);
  let frame: ReactNode = null;
  for (const it of plan) children = draw(it, children);

  function draw(it: PlanItem, acc: ReactNode[]): ReactNode[] {
    if (it.kind === "fill") return [...acc, <div key={it.key} style={it.style} />];
    if (it.kind === "wrap") {
      return [
        <div key={it.key} style={{ position: "absolute", inset: 0, ...it.style }}>{acc}</div>,
        ...it.overlays.map((o, i) => <div key={`${it.key}-o${i}`} style={o} />),
      ];
    }
    const isSel = sel.has(it.clip.id) && !(it.kind === "media" && it.bg);
    // the selection frame copies the layer's box (position / size / rotation / scale) without its look
    const plain = (b: CSSProperties): CSSProperties => ({ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, transform: b.transform });
    if (it.kind === "text") {
      if (isSel) frame = (
        <div key="sel" style={{ ...plain(it.box), outline: "2px solid #22d3ee", pointerEvents: "none" }}>
          <div style={{ ...it.textStyle, visibility: "hidden" }}>{it.content || " "}</div>
          <Handles onHandle={onHandle} />
        </div>
      );
      return [...acc, (
        <div key={it.key} data-clip={it.clip.id} style={{ ...it.box, cursor: "move" }} onPointerDown={(e) => onPick(it.clip.id, e)}>
          <div style={it.textStyle}>{it.content || " "}</div>
        </div>
      )];
    }
    const c = it.clip;
    if (isSel) frame = (
      <div key="sel" style={{ ...plain(it.box), outline: "2px solid #22d3ee", pointerEvents: "none" }}>
        <Handles onHandle={onHandle} />
      </div>
    );
    const media = c.media === "image"
      ? <img src={urlOf(c.src!)} alt="" draggable={false} style={it.inner} />
      : <video ref={refFor(it.key)} src={urlOf(c.src!)} playsInline preload="auto" muted style={it.inner} />;
    return [...acc, (
      <div key={it.key} data-clip={it.bg ? undefined : c.id} style={{ ...it.box, cursor: it.bg ? "default" : "move" }}
        onPointerDown={(e) => { if (!it.bg) onPick(c.id, e); }}>
        {media}
      </div>
    )];
  }

  return (
    <>
      <style>{fonts}</style>
      <div className="absolute inset-0 overflow-hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) onPick(null, e); }}>
        {children}
        {frame}
        {soon.map((s) => (
          <video key={s.key} ref={refFor(s.key)} src={urlOf(s.src)} playsInline preload="auto" muted style={{ position: "absolute", width: 2, height: 2, opacity: 0, pointerEvents: "none" }} />
        ))}
      </div>
    </>
  );
}

function Handles({ onHandle }: { onHandle: (kind: "scale" | "rotate", e: React.PointerEvent) => void }) {
  const dot: CSSProperties = { position: "absolute", pointerEvents: "auto", width: 12, height: 12, borderRadius: 999, background: "#fff", border: "2px solid #22d3ee", boxSizing: "border-box" };
  return (
    <>
      {([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map(([x, y]) => (
        <div key={`${x}${y}`} title="Drag to resize" onPointerDown={(e) => { e.stopPropagation(); onHandle("scale", e); }}
          style={{ ...dot, left: `calc(${x * 100}% - 6px)`, top: `calc(${y * 100}% - 6px)`, cursor: x === y ? "nwse-resize" : "nesw-resize" }} />
      ))}
      <div title="Drag to rotate" onPointerDown={(e) => { e.stopPropagation(); onHandle("rotate", e); }}
        style={{ ...dot, left: "calc(50% - 6px)", top: -28, cursor: "grab" }} />
    </>
  );
}
