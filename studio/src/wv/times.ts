import { w, ws, END } from "./common";
/** shot start times, tied to spoken words (pictures lead words by 0.15 s) */
export const T = {
  hook: 0, sun: w("p01", "It", 0),
  field: w("p02", "This"), hand: w("p02", "Removing"), wash: w("p02", "Spraying"), robo: w("p02", "So"), find1: w("p02", "It", 0), treat: w("p02", "treats") - 0.3,
  body: w("p03", "First"), wheels: w("p03", "four") - 0.2, motors: w("p03", "electric") - 0.4, enc: w("p03", "encoder", 0) - 0.2, solar: w("p03", "Solar"), batt: w("p03", "They"), tank: w("p03", "Inside"), pump: w("p03", "pump") - 0.1,
  drive: w("p04", "Now"), maps: w("p04", "farmer"), rows: w("p04", "plans") - 0.2, gps: w("p04", "GPS") - 0.2, imu: w("p04", "motion") - 0.2, ahead: w("p04", "see") - 0.25,
  radar: w("p04", "radar") - 0.2, thermal: w("p04", "thermal") - 0.3, obst: w("p04", "If", 0) - 1.2, person: w("p04", "If", 1), off: ws("p04", "stops"),
  hard: w("p05", "Now"), cam: w("p05", "camera", 0) - 0.2, led: w("p05", "LED"), comp: w("p05", "go") - 0.4, ai: w("p05", "runs") - 0.25, tells: w("p05", "tells") - 0.4,
  tool: w("p06", "Now"), row: w("p06", "Instead"), servo: w("p06", "Each", 0), lift: w("p06", "lift") - 0.3, say: w("p06", "Say"), share: w("p06", "shares") - 0.35, gets: w("p06", "Each", 1), roll: w("p06", "All"),
  lands: w("p07", "And"), curl: w("p07", "leaves") - 0.1, only: w("p07", "Only"),
  speed: w("p08", "Now"), ff: w("p08", "Row"), clean: w("p08", "whole") - 0.5, done: w("p08", "cleaned") - 0.2, would: w("p08", "Would"),
  end: END,
};
export type K = Exclude<keyof typeof T, "end">;
export const ORDER = (Object.keys(T) as (keyof typeof T)[]).filter((k) => k !== "end" && k !== "off").sort((a, b) => T[a] - T[b]) as K[];
export const sceneAt = (t: number): K => { let c: K = "hook"; for (const k of ORDER) if (t >= T[k]) c = k; return c; };
export const nextT = (k: K) => { const i = ORDER.indexOf(k); return i + 1 < ORDER.length ? T[ORDER[i + 1]] : T.end; };
