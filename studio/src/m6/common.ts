import { Easing } from "remotion";
import timing from "../../public/m6/timing.json";
import words from "../../public/m6/words.json";
import capsData from "../../public/m6/captions.json";

export const FPS = 30, W = 1080, H = 1920;
export const VOICE_END = (timing as unknown as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;
export type Word = { word: string; start: number; end: number; line: string };
export const WORDS = words as Word[];
export type Cap = { line: string; text: string; start: number; end: number };
export const CAPS = capsData as Cap[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
export function ws(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const h = WORDS.filter((x) => x.line === line && norm(x.word) === want)[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}
/** a picture for this word starts LEAD earlier */
export const w = (line: string, text: string, nth = 0) => Math.max(0, ws(line, text, nth) - LEAD);
export const CLIP = (id: string) => (timing as unknown as Record<string, { start: number; dur: number }>)[id];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const C = { bg: "#F6EFDD", ink: "#1B2A49", blue: "#2F5BEA", yel: "#FFD23F", gold: "#E9A800", card: "#FFFBF0", grey: "#8E93A6", coral: "#F26B4F", sky: "#7D9BFF", pale: "#C9D4FF" };
