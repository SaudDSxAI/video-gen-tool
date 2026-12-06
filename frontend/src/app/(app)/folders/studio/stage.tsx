"use client";
/** The player canvas: draws renderPlan() (look.ts) with real <video>/<img>/text elements. Same plan as the export. */
import { useMemo } from "react";
import type { CSSProperties, ReactNode } from "react";
import { type Timeline, LAYER_FX, end } from "./model";
import { type PlanItem, drawWindow, renderPlan } from "./look";

export const studioFileUrl = (p: string) => `/api/studio-files/${p.split("/").map(encodeURIComponent).join("/")}`;

type Item = PlanItem & { parked?: boolean };
const PARKED_BOX: CSSProperties = { position: "absolute", left: 0, top: 0, width: 2, height: 2, opacity: 0, pointerEvents: "none", overflow: "hidden" };
const PARKED_INNER: CSSProperties = { width: "100%", height: "100%" };

/**
 * renderPlan() lists only what is visible now. If we drew just that, React would build a NEW <video> element at every
 * cut (and rebuild all of them whenever an effect/filter layer starts, because those wrap the layers below), which is
 * what made playback stutter at cuts. So the stage keeps a stable layout:
 *  - every effect / filter / adjustment layer on a shown track is always drawn as a wrapper (empty style when inactive),
 *    so the nesting never changes while playing;
 *  - videos that start within 2.5 s (or just ended) are drawn in the exact place they will occupy, parked invisibly on
 *    their first frame, so becoming visible is only a style change on the same element.
 */
function stablePlan(tl: Timeline, t: number, k: number): Item[] {
  const plan = renderPlan(tl, t, k);
  const byKey = new Map(plan.map((p) => [p.key, p]));
  const out: Item[] = plan.filter((p) => p.kind === "fill" || (p.kind === "media" && p.bg));
  for (const tr of tl.tracks.filter((x) => x.kind === "video").reverse()) {
    if (tr.hidden) continue;
    for (const c of tr.clips) {
      const live = byKey.get(c.id);
      if (live) { out.push(live); continue; }
      if (LAYER_FX.includes(c.media)) { out.push({ kind: "wrap", clip: c, key: c.id, style: {}, overlays: [] }); continue; }
      if (c.media !== "video" || !c.src) continue;
      const [w0] = drawWindow(tr, c);
      const soon = (w0 > t && w0 - t < 2.5) || (t >= end(c) && t - end(c) < 0.3);
      if (soon) out.push({ kind: "media", clip: c, track: tr, key: c.id, srcT: 0, box: PARKED_BOX, inner: PARKED_INNER, parked: true });
    }
  }
  return out;
}

export function Stage({ tl, t, k, urlOf, refFor, selected, onPick, onHandle }: {
  tl: Timeline; t: number; k: number;
  urlOf: (src: string) => string;
  refFor: (key: string) => (el: HTMLVideoElement | null) => void;
  selected: string[];
  onPick: (id: string | null, e: React.PointerEvent) => void;
  onHandle: (kind: "scale" | "rotate", e: React.PointerEvent) => void;
}) {
  const plan = useMemo(() => stablePlan(tl, t, k), [tl, t, k]);

  let children: ReactNode[] = [];
  const sel = new Set(selected);
  let frame: ReactNode = null;
  for (const it of plan) children = draw(it, children);

  function draw(it: Item, acc: ReactNode[]): ReactNode[] {
    if (it.kind === "fill") return [...acc, <div key={it.key} style={it.style} />];
    if (it.kind === "wrap") {
      return [
        <div key={it.key} style={{ position: "absolute", inset: 0, ...it.style }}>{acc}</div>,
        ...it.overlays.map((o, i) => <div key={`${it.key}-o${i}`} style={o} />),
      ];
    }
    const isSel = !it.parked && sel.has(it.clip.id) && !(it.kind === "media" && it.bg);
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
    const pickable = !it.bg && !it.parked;
    const media = c.media === "image"
      ? <img src={urlOf(c.src!) || undefined} alt="" draggable={false} style={it.inner} />
      // no render yet (scenes still rendering): no src at all -- "" makes the browser fetch the page itself
      : <video ref={refFor(it.key)} src={urlOf(c.src!) || undefined} playsInline preload="auto" muted style={it.inner} />;
    return [...acc, (
      <div key={it.key} data-clip={pickable ? c.id : undefined} style={{ ...it.box, cursor: pickable ? "move" : "default" }}
        onPointerDown={(e) => { if (pickable) onPick(c.id, e); }}>
        {media}
      </div>
    )];
  }

  // (the font CSS is injected once by the Studio page)
  return (
    <div className="absolute inset-0 overflow-hidden" onPointerDown={(e) => { if (e.target === e.currentTarget) onPick(null, e); }}>
      {children}
      {frame}
    </div>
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
