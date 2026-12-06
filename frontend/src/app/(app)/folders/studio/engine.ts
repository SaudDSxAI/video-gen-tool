/**
 * The Studio player: one clock for the whole timeline, every layer kept in step with it.
 * - Each video clip has its own <video> element (rendered by stage.tsx, keyed by clip id; "bg-<id>" = the blurred
 *   canvas background copy). The engine seeks / plays / pauses them and sets speed and volume. Elements for clips that
 *   start soon are mounted early and parked on their first frame, so cuts and transitions play seamlessly.
 * - Every audio clip gets its own <audio> element and gain node (volume up to +12 dB).
 * Tracks are independent: nothing here links one track to another.
 */
import { type Timeline, duration, end, filePos, findClip, volumeAt } from "./model";
import { drawWindow } from "./look";

type AudioSlot = { el: HTMLAudioElement; gain: GainNode | null; node: MediaElementAudioSourceNode | null; src: string };

export class Player {
  t = 0;
  playing = false;
  private raf = 0;
  private p0 = 0;
  private t0 = 0;
  private videos = new Map<string, HTMLVideoElement>();
  private audios = new Map<string, AudioSlot>();
  private ctx: AudioContext | null = null;
  private extra: { el: HTMLAudioElement } | null = null;

  constructor(
    private tl: Timeline,
    private urlOf: (src: string) => string,
    private onTime: (t: number) => void,
    private onPlaying: (p: boolean) => void,
  ) {}

  setTimeline(tl: Timeline) { this.tl = tl; this.sync(); }
  /**
   * `urlOf` changes whenever a new render lands (the URL's cache-busting `?v=` moves). Changing a <video>'s `src`
   * attribute alone does not reliably make the browser re-fetch and reload the new resource while the element is
   * already loaded/playing -- it can keep showing the old file indefinitely. So on every `urlOf` change we check
   * each mounted video against the URL it *should* have now, and force a real reload (`.load()`) for any that
   * drifted, restoring its playhead position afterwards. This is what makes a finished render show up promptly
   * instead of only after an unrelated remount (e.g. a manual page refresh).
   */
  setUrlOf(f: (src: string) => string) {
    this.urlOf = f;
    for (const [key, el] of this.videos) this.reloadIfStale(key, el);
    for (const [id, a] of this.audios) this.reloadAudioIfStale(id, a);
  }
  private reloadIfStale(key: string, el: HTMLVideoElement) {
    const isBg = key.startsWith("bg-");
    const f = findClip(this.tl, isBg ? key.slice(3) : key);
    if (!f || !f.clip.src) return;
    const want = this.urlOf(f.clip.src);
    if (!want || el.getAttribute("src") === want) return;
    const wasPlaying = !el.paused;
    el.src = want;
    el.load();
    // a position set right after load() is ignored until the new file's metadata is in: re-sync to the clock then,
    // otherwise a paused preview jumps to frame 0 whenever a new render lands
    el.addEventListener("loadedmetadata", () => {
      if (this.videos.get(key) !== el) return;
      this.syncVideo(key, el, true);
      if (wasPlaying && this.playing) el.play().catch(() => {});
    }, { once: true });
  }
  /** Same idea as reloadIfStale, for the <audio> elements the audio sync loop (below) keeps per clip. Audio clips
   * (e.g. edit/stems/voice01.mp3) are files an outside fix can overwrite in place, so they need the same forced
   * reload on URL drift -- otherwise a corrected voiceover keeps playing its old, already-loaded audio forever. */
  private reloadAudioIfStale(id: string, a: AudioSlot) {
    const want = this.urlOf(a.src);
    if (!want || a.el.getAttribute("src") === want) return;
    const at = a.el.currentTime;
    a.el.src = want;
    a.el.load();
    // the audio sync loop puts it back at the right place and plays it again (only while the clock runs)
    a.el.addEventListener("loadedmetadata", () => {
      if (this.audios.get(id) !== a) return;
      try { a.el.currentTime = at; } catch { /* */ }
      this.sync();
    }, { once: true });
  }
  registerVideo(key: string, el: HTMLVideoElement | null) {
    if (el) { this.videos.set(key, el); this.syncVideo(key, el, true); } else this.videos.delete(key);
  }
  get length() { return duration(this.tl); }

  play() {
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { this.ctx = null; }
      this.dropAudio();
    }
    void this.ctx?.resume();
    const total = duration(this.tl);
    if (total <= 0) return;
    if (this.t >= total - 0.03) this.t = 0;
    this.playing = true;
    this.t0 = this.t; this.p0 = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
    this.onPlaying(true);
  }
  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.sync(true);
    this.onPlaying(false);
  }
  toggle() { if (this.playing) this.pause(); else this.play(); }
  seek(t: number) {
    this.t = Math.max(0, t);
    if (this.playing) { this.t0 = this.t; this.p0 = performance.now(); }
    this.sync(true);
    this.onTime(this.t);
  }
  close() {
    cancelAnimationFrame(this.raf);
    this.playing = false;
    this.dropAudio();
    if (this.extra) { this.extra.el.pause(); this.extra = null; }
    for (const el of this.videos.values()) el.pause();
    void this.ctx?.close();
  }

  private loop = () => {
    const total = duration(this.tl);
    this.t = this.t0 + (performance.now() - this.p0) / 1000;
    if (this.t >= total) { this.t = total; this.onTime(this.t); this.pause(); return; }
    this.sync();
    this.onTime(this.t);
    this.raf = requestAnimationFrame(this.loop);
  };

  private dropAudio() {
    for (const a of this.audios.values()) { a.el.pause(); a.node?.disconnect(); a.gain?.disconnect(); a.el.removeAttribute("src"); }
    this.audios.clear();
  }

  private makeAudio(src: string): AudioSlot {
    const el = new Audio();
    el.preload = "auto";
    el.crossOrigin = "anonymous";
    el.src = this.urlOf(src);
    let gain: GainNode | null = null, node: MediaElementAudioSourceNode | null = null;
    if (this.ctx) {
      try {
        node = this.ctx.createMediaElementSource(el);
        gain = this.ctx.createGain();
        node.connect(gain).connect(this.ctx.destination);
      } catch { gain = null; node = null; }
    }
    return { el, gain, node, src };
  }

  private setVol(a: AudioSlot, v: number) {
    if (a.gain && this.ctx) a.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.012);
    else a.el.volume = Math.max(0, Math.min(1, v));
  }

  private syncVideo(key: string, el: HTMLVideoElement, hard: boolean) {
    const isBg = key.startsWith("bg-");
    const f = findClip(this.tl, isBg ? key.slice(3) : key);
    if (!f) { if (!el.paused) el.pause(); return; }
    const { clip: c, track: tr } = f;
    const t = this.t;
    const [w0, w1] = drawWindow(tr, c);
    const fd = el.duration && isFinite(el.duration) ? el.duration : c.srcDur ?? 0;
    const at = t < w0 ? w0 : t;
    const want = Math.max(0, Math.min(filePos(c, at, fd), (fd || 1e9) - 0.04));
    const active = t >= w0 && t < w1 && !tr.hidden;
    const rate = c.speed ?? 1;
    if (Math.abs(el.playbackRate - rate) > 1e-3) el.playbackRate = rate;
    const v = isBg || tr.mute ? 0 : volumeAt(c, t);
    el.muted = v <= 0.001;
    el.volume = Math.max(0, Math.min(1, v));
    if (this.playing && active) {
      if (Math.abs(el.currentTime - want) > 0.3) el.currentTime = want;
      if (el.paused) el.play().catch(() => {});
    } else {
      if (!el.paused) el.pause();
      if (hard || Math.abs(el.currentTime - want) > 0.04) { try { el.currentTime = want; } catch { /* not loaded yet */ } }
    }
  }

  /** Put every layer where the clock says. `hard` = also nudge paused elements to the exact frame. */
  sync(hard = false) {
    const t = this.t;
    for (const [k, el] of this.videos) this.syncVideo(k, el, hard);

    const seen = new Set<string>();
    for (const tr of this.tl.tracks) {
      if (tr.kind !== "audio") continue;
      for (const c of tr.clips) {
        if (!c.src || t < c.start - 2 || t >= end(c)) continue;
        seen.add(c.id);
        let a = this.audios.get(c.id);
        if (!a || a.src !== c.src) { if (a) { a.el.pause(); a.node?.disconnect(); } a = this.makeAudio(c.src); this.audios.set(c.id, a); }
        const inside = t >= c.start;
        this.setVol(a, tr.mute ? 0 : volumeAt(c, t));
        const fd = a.el.duration || c.srcDur || 0;
        const want = filePos(c, inside ? t : c.start, fd);
        if (!this.playing || !inside || (!c.loop && fd > 0 && want >= fd)) {
          if (!a.el.paused) a.el.pause();
          if (Math.abs(a.el.currentTime - want) > 0.03) { try { a.el.currentTime = Math.max(0, want); } catch { /* */ } }
          continue;
        }
        const rate = c.speed ?? 1;
        if (Math.abs(a.el.playbackRate - rate) > 1e-3) a.el.playbackRate = rate;
        if (Math.abs(a.el.currentTime - want) > 0.15) a.el.currentTime = want;
        if (a.el.paused) a.el.play().catch(() => {});
      }
    }
    for (const [id, a] of this.audios) if (!seen.has(id)) { a.el.pause(); a.node?.disconnect(); a.gain?.disconnect(); this.audios.delete(id); }
  }

  /** play one file once (sound previews in the left panel), stopping the previous one. */
  preview(url: string | null) {
    if (this.extra) { this.extra.el.pause(); this.extra = null; }
    if (!url) return;
    const el = new Audio(url);
    void el.play();
    this.extra = { el };
  }
}

export const vkey = (_trackId: string, clipId: string) => clipId;
