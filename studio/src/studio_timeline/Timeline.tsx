/**
 * Export of the Studio page's timeline (edit/timeline.json, v2) as a Remotion composition.
 * The look comes from ./shared/look.ts -- a copy of the Studio page's own file, refreshed by the exporter before every
 * render (studio_mcp/exporter.py) -- so the export matches the browser preview.
 * Props: { tl, urls: {src -> http url}, scale, fps }.
 */
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { type Clip, type Timeline, end, volumeAt } from "./shared/model";
import { type PlanItem, drawWindow, renderPlan } from "./shared/look";
import { FONTS } from "./shared/fonts";

/** urls: where each clip's file is served; audioUrls: the sound of each video file, extracted by the exporter. */
export type StudioProps = { tl: Timeline; urls: Record<string, string>; audioUrls?: Record<string, string>; scale: number; fps: number } & Record<string, unknown>;

const FontLoader: React.FC = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const jobs = FONTS.flatMap((f) => (f.files ?? []).map((x) =>
      new FontFace(f.family, `url(${staticFile(x.path)})`, { weight: String(x.weight) }).load().then((ff) => { document.fonts.add(ff); }).catch(() => {})));
    Promise.all(jobs).then(() => continueRender(handle));
  }, [handle]);
  return null;
};

/** a video clip, timed so that every frame shows exactly the source time the preview shows. */
const VideoLayer: React.FC<{ c: Clip; url: string; fps: number; w0: number; style: React.CSSProperties }> = ({ c, url, fps, w0, style }) => {
  const sp = c.speed ?? 1;
  const from = Math.round(w0 * fps);
  const startFrom = Math.max(0, Math.round(((c.in ?? 0) + (from / fps - c.start) * sp) * fps));
  return (
    <Sequence from={from} layout="none">
      <OffthreadVideo src={url} startFrom={startFrom} playbackRate={sp} style={style} pauseWhenBuffering muted />
    </Sequence>
  );
};

/** every sound to play: audio clips, plus the own sound of video clips; a looping clip is cut into one piece per loop
 * (so the volume curve keeps counting in timeline time). Muted / hidden tracks and muted clips are left out. */
function soundPieces(tl: Timeline, urls: Record<string, string>, audioUrls: Record<string, string>, fps: number) {
  const out: { key: string; clip: Clip; url: string; from: number; frames: number; startFrom: number; rate: number; t0: number }[] = [];
  for (const tr of tl.tracks) {
    if (tr.mute || tr.hidden) continue;
    for (const c of tr.clips) {
      if (c.mute || !c.src || (c.media !== "audio" && c.media !== "video")) continue;
      const url = c.media === "video" ? audioUrls[c.src] : urls[c.src];
      if (!url) continue;
      const sp = c.speed ?? 1;
      let t = c.start, s = c.in ?? 0, i = 0;
      const fd = c.loop && c.srcDur ? c.srcDur : 0;
      if (fd) s = ((s % fd) + fd) % fd;
      while (t < end(c) - 1e-4 && i < 500) {
        const len = fd ? Math.min(end(c) - t, (fd - s) / sp) : end(c) - t;
        const from = Math.round(t * fps), frames = Math.max(1, Math.round((t + len) * fps) - from);
        out.push({ key: `${c.id}-${i}`, clip: c, url, from, frames, startFrom: Math.round(s * fps), rate: sp, t0: from / fps });
        t += len; s = 0; i++;
        if (!fd) break;
      }
    }
  }
  return out;
}

export const StudioTimeline: React.FC<StudioProps> = ({ tl, urls, audioUrls, scale, fps }) => {
  const frame = useCurrentFrame();
  const t = frame / fps;
  const plan = renderPlan(tl, t, scale);

  let children: React.ReactNode[] = [];
  for (const it of plan) children = draw(it, children);
  function draw(it: PlanItem, acc: React.ReactNode[]): React.ReactNode[] {
    if (it.kind === "fill") return [...acc, <div key={it.key} style={it.style} />];
    if (it.kind === "wrap") return [<div key={it.key} style={{ position: "absolute", inset: 0, ...it.style }}>{acc}</div>, ...it.overlays.map((o, i) => <div key={`${it.key}-o${i}`} style={o} />)];
    if (it.kind === "text") return [...acc, <div key={it.key} style={it.box}><div style={it.textStyle}>{it.content || " "}</div></div>];
    const c = it.clip;
    const url = urls[c.src ?? ""];
    if (!url) return acc;
    if (c.media === "image") return [...acc, <div key={it.key} style={it.box}><Img src={url} style={it.inner} /></div>];
    const [w0] = drawWindow(it.track, c);
    return [...acc, <div key={it.key} style={it.box}><VideoLayer c={c} url={url} fps={fps} w0={w0} style={it.inner} /></div>];
  }

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <FontLoader />
      {children}
      {soundPieces(tl, urls, audioUrls ?? {}, fps).map((p) => (
        <Sequence key={p.key} from={p.from} durationInFrames={p.frames} layout="none">
          <Audio src={p.url} startFrom={p.startFrom} playbackRate={p.rate} volume={(f) => volumeAt(p.clip, p.t0 + f / fps)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
