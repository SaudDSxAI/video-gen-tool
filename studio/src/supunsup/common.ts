import { Easing } from "remotion";
import timing from "../../public/supunsup/timing.json";
import words from "../../public/supunsup/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const TOTAL = 900;           // 30.0 s
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const sf = (s: number) => Math.round(s * FPS);

/* colours: one meaning each */
export const BG = "#0d0724";
export const BG2 = "#1b1142";
export const LIME = "#b6ff3b";      // SUPERVISED
export const VIOLET = "#b388ff";    // UNSUPERVISED
export const CATC = "#ff9f43";      // the label CAT
export const DOGC = "#38d6ff";      // the label DOG
export const YEL = "#ffe14a";       // headline / captions
export const MINT = "#52ffb8";      // group 1 (no name)
export const PINK = "#ff7ac8";      // group 2 (no name)
export const RED = "#ff4d6d";
export const INK = "#12082e";

export type Word = { word: string; start: number; end: number };
export const WORDS: Word[] = words as Word[];
export const LINE = (id: string) => (timing as { starts: Record<string, number> }).starts[id];

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** time a word is spoken. nth = which match; exact = whole word (not prefix) */
export function w(word: string, nth = 0, exact = false): number {
  const want = clean(word);
  const hits = WORDS.filter((x) => (exact ? clean(x.word) === want : clean(x.word).startsWith(want)));
  const h = hits[nth] || hits[0];
  if (!h) throw new Error("word not found: " + word + " #" + nth);
  return h.start;
}
export function has(word: string, nth = 0, exact = false): boolean {
  const want = clean(word);
  return WORDS.filter((x) => (exact ? clean(x.word) === want : clean(x.word).startsWith(want))).length > nth;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eio = Easing.inOut(Easing.cubic);
export const eo = Easing.out(Easing.cubic);
export const ein = Easing.in(Easing.cubic);
export const prog = (t: number, a: number, b: number, e: (x: number) => number = eio) => e(clamp((t - a) / (b - a)));
/** springy 0 -> 1 with overshoot */
export const pop = (t: number, at: number) => {
  if (t < at) return 0;
  const x = (t - at) * FPS;
  return 1 - Math.exp(-x / 3.0) * Math.cos(x / 1.9);
};
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** every spoken moment the pictures react to */
export const K = () => ({
  teacher: w("teacher", 0), other: w("other"), noTeacher: w("teacher", 1), atAll: w("all", 0, true),
  supervised: w("supervised", 0), show: w("show"), photos: w("photos", 0), labels: w("labels", 0),
  cat1: w("cat", 0, true), dog1: w("dog", 0, true), cat2: w("cat", 1, true), dog2: w("dog", 1, true),
  now: w("now"), name: w("name"), newPhotos: w("photos", 1), itself: w("itself"), spam: w("spam"), filter: w("filter"), works: w("works"),
  unsup: w("unsupervised", 0), noLabels: w("labels", 1), no2: w("no", 1, true), no1: w("no", 0, true), just: w("just"), messy: w("messy"), pile: w("pile"),
  groups: w("groups"), alike: w("alike"), never: w("never"), word: w("word"), cat3: w("cat", 2, true),
  answer: w("answer"), key: w("key"), figures: w("figures"), alone: w("alone"),
});
