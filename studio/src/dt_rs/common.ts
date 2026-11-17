import { Easing } from "remotion";
import timing from "../../public/dt_rs/timing.json";
import wordsJson from "../../public/dt_rs/words.json";
import caps from "../../public/dt_rs/captions.json";

export const FPS = 30, W = 1080, H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 2.6) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* palette B: Sand & Forest */
export const C = { sand: "#FFFFFF", forest: "#0F1A2E", orange: "#FF7A1A", mint: "#B6F23C", white: "#FFFFFF", dim: "rgba(15,26,46,0.55)", soft: "#E3EAF7", blue: "#2F6BFF", card: "#F1F5FC" };

const TM = timing as { ids: string[]; starts: number[]; durs: number[] };
const idx = (id: string) => TM.ids.indexOf(id);
export const LS = (id: string) => TM.starts[idx(id)];
export const LE = (id: string) => LS(id) + TM.durs[idx(id)];

type Wd = { word: string; start: number; end: number };
const WORDS = (Array.isArray(wordsJson) ? wordsJson : (wordsJson as { words: Wd[] }).words) as Wd[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
export const LEAD = 0.12;
/** start (s) of the nth spoken `word` inside line `id`, minus LEAD. Throws if missing. */
export const K = (id: string, word: string, nth = 1, lead = LEAD): number => {
  const a = LS(id) - 0.6, b = LE(id) + 0.2;
  let n = 0;
  for (const w of WORDS) {
    if (w.start < a || w.start > b) continue;
    if (norm(w.word) === norm(word)) { n++; if (n === nth) return Math.max(0, w.start - lead); }
  }
  throw new Error(`word "${word}" #${nth} not found in ${id}`);
};
/** end (s) of the nth spoken word */
export const KE = (id: string, word: string, nth = 1): number => K(id, word, nth, 0) + (() => {
  const a = LS(id) - 0.6, b = LE(id) + 0.2; let n = 0;
  for (const w of WORDS) { if (w.start < a || w.start > b) continue; if (norm(w.word) === norm(word)) { n++; if (n === nth) return w.end - w.start; } }
  return 0.3;
})();

export const CAPS = caps as { t0: number; t1: number; text: string }[];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));

export type Cue = { at: number; file: string; vol: number };
export const CUES: Cue[] = [];
export const Q = (at: number, file: string, vol = 0.14) => { CUES.push({ at, file, vol }); return at; };

/** all spoken words with times */
export const WL = WORDS;
/** index of first word matching `word` at/after time `after` */
export const WI = (word: string, after: number): number => WL.findIndex((w) => w.start >= after - 0.05 && norm(w.word) === norm(word));
