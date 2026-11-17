import { Easing } from "remotion";
import timing from "../../public/dt_bp/bp_timing.json";
import wordsJson from "../../public/dt_bp/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;

type Tm = { ids: string[]; starts: number[]; durs: number[]; voice_end: number };
const TM = timing as Tm;
export const VOICE_END = TM.voice_end;
export const IDS = TM.ids;
export const TOTAL = Math.ceil((VOICE_END + 2.4) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* LearnDigit "Marker Sketch" shapes, PCB palette */
export const C = {
  bg: "#07261C", ink: "#F0EFED", copper: "#E3B04B", orange: "#FF8A3D", mint: "#7CFFB2", grey: "#C9D4CF",
  dim: "rgba(240,239,237,0.55)", card: "rgba(240,239,237,0.06)",
};

/* ---- line timing: ids b01..b09 ---- */
const idx = (id: string) => TM.ids.indexOf(id);
export const LS = (id: string) => TM.starts[idx(id)];
export const LE = (id: string) => LS(id) + TM.durs[idx(id)];
/** start of the next line (a scene ends here) */
export const NX = (id: string) => (idx(id) >= TM.ids.length - 1 ? VOICE_END + 1.4 : TM.starts[idx(id) + 1]);

/* ---- word timing: from the app's transcribe job on the FINAL voice (words.json) ---- */
type Wd = { word: string; start: number; end: number };
const WORDS = (Array.isArray(wordsJson) ? wordsJson : (wordsJson as { words: Wd[] }).words) as Wd[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** pictures LEAD the spoken word by this many seconds so they are fully visible when the word lands */
export const LEAD = 0.15;
/** start time (seconds) of the nth (1-based) spoken `word` inside line `id`, minus LEAD. Throws if the word is missing. */
export const K = (id: string, word: string, nth = 1, lead = LEAD): number => {
  const a = LS(id) - 0.35, b = LE(id) + 0.15;
  const target = norm(word);
  let n = 0;
  for (const w of WORDS) {
    if (w.start < a || w.start > b) continue;
    if (norm(w.word) === target) { n++; if (n === nth) return w.start - lead; }
  }
  throw new Error(`word "${word}" #${nth} not found in line ${id}`);
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));

/* sound cues: second + sound file + gain */
export type Cue = { at: number; file: string; vol: number; len: number };
export const CUES: Cue[] = [];
export const Q = (at: number, file: string, vol = 0.16, len = 1.2) => { CUES.push({ at, file, vol, len }); return at; };

/* board glow pulses */
export const PUL: { who: "n" | "b"; at: number }[] = [];
export const Pl = (who: "n" | "b", at: number) => { PUL.push({ who, at }); return at; };
