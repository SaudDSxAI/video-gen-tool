"use client";
/**
 * The playhead time lives here, NOT in React state of the whole editor. The player writes it every animation frame;
 * only the small pieces that show it (preview canvas, playhead line, timecode, inspector) subscribe, so playback does
 * not re-render the timeline, the left panel and every clip 60 times a second.
 */
import { useEffect, useState, useSyncExternalStore } from "react";

export class Clock {
  t = 0;
  private subs = new Set<() => void>();
  set = (t: number) => {
    if (t === this.t) return;
    this.t = t;
    for (const f of this.subs) f();
  };
  get = () => this.t;
  subscribe = (f: () => void) => {
    this.subs.add(f);
    return () => { this.subs.delete(f); };
  };
}

/** the current time, updated every frame. */
export function useClock(clock: Clock) {
  return useSyncExternalStore(clock.subscribe, clock.get, clock.get);
}

/** the current time, updated at most every `ms` (0 = every change). For heavier panels during playback. */
export function useClockThrottled(clock: Clock, ms: number) {
  const [t, setT] = useState(clock.t);
  useEffect(() => {
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const push = () => { last = performance.now(); setT(clock.t); };
    const upd = () => {
      if (ms <= 0) { push(); return; }
      const now = performance.now();
      if (now - last >= ms) push();
      else if (!timer) timer = setTimeout(() => { timer = undefined; push(); }, ms - (now - last));
    };
    push();
    const off = clock.subscribe(upd);
    return () => { off(); if (timer) clearTimeout(timer); };
  }, [clock, ms]);
  return t;
}
