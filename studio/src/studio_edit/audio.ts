/**
 * Clip model read by a composition at render time.
 * The app writes videos/<video>/edit/timeline.json and copies it to the path named in
 * scenes.json ("remotion.timeline_file", e.g. public/dt_tokens/timeline.json); the composition
 * imports that file. All times here are SOURCE seconds (the original, uncut frame numbers) --
 * deleted video pieces (whatever isn't in clips.video) are applied afterwards, outside Remotion,
 * by trimming the rendered file. A composition never needs to know about gaps.
 *
 * Shape: { duration, clips: { video?: Clip[], voice?: Clip[], music?: Clip[], sfx?: Clip[], ... } }
 *   Clip = {
 *     id, file?, name?
 *     start, end          where this clip plays on the timeline (seconds)
 *     srcStart?           seconds into the file where playback begins (default = start)
 *     gain?               0..2, default 1
 *     fadeIn?, fadeOut?   seconds
 *     mute?
 *     loop?
 *     points?             {t,v}[] fine volume automation (absolute seconds); overrides gain when set
 *   }
 */
export type EnvPoint = { t: number; v: number };
export type Clip = {
  id: string;
  file?: string;
  name?: string;
  start: number;
  end: number;
  srcStart?: number;
  gain?: number;
  fadeIn?: number;
  fadeOut?: number;
  mute?: boolean;
  loop?: boolean;
  points?: EnvPoint[];
};
export type Timeline = {
  duration?: number;
  clips?: Record<string, Clip[] | undefined>;
};

const clampN = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const pointsAt = (pts0: EnvPoint[] | undefined, t: number) => {
  const pts = [...(pts0 ?? [])].sort((a, b) => a.t - b.t);
  if (!pts.length) return 1;
  if (t <= pts[0].t) return pts[0].v;
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i].t) {
      const a = pts[i - 1], b = pts[i];
      return a.v + (b.v - a.v) * ((t - a.t) / Math.max(1e-6, b.t - a.t));
    }
  }
  return pts[pts.length - 1].v;
};

const fadeFactor = (c: Clip, t: number) => {
  const fi = c.fadeIn ?? 0, fo = c.fadeOut ?? 0;
  let f = 1;
  if (fi > 0) f = Math.min(f, clampN((t - c.start) / fi));
  if (fo > 0) f = Math.min(f, clampN((c.end - t) / fo));
  return Math.max(0, f);
};

const clipVolume = (c: Clip, t: number) => {
  if (c.mute) return 0;
  const base = c.points?.length ? pointsAt(c.points, t) : (c.gain ?? 1);
  return base * fadeFactor(c, t);
};

/** The clip of a track that covers time t (source seconds), if any. */
export const clipAt = (tl: Timeline | undefined, track: string, t: number): Clip | undefined =>
  (tl?.clips?.[track] ?? []).find((c) => t >= c.start && t < c.end);

/** Volume factor (0..~2) of a track at time t: 0 when nothing is playing there. */
export const envAt = (tl: Timeline | undefined, track: string, t: number): number => {
  const c = clipAt(tl, track, t);
  return c ? clipVolume(c, t) : 0;
};

export const clipById = (tl: Timeline | undefined, track: string, id: string): Clip | undefined =>
  (tl?.clips?.[track] ?? []).find((c) => c.id === id);

/** Volume factor of one specific clip (e.g. one sound effect) at time t. */
export const itemGain = (tl: Timeline | undefined, track: string, id: string, t: number): number => {
  const c = clipById(tl, track, id);
  return c ? clipVolume(c, t) : 0;
};

/** Start / end (seconds) of a clip, or the track's first clip when no id is given. */
export const spanOf = (tl: Timeline | undefined, track: string, id?: string) => {
  const clips = tl?.clips?.[track] ?? [];
  const c = id ? clips.find((x) => x.id === id) : clips[0];
  return { start: c?.start ?? 0, end: c?.end ?? 0 };
};
