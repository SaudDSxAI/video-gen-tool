import { Easing } from "remotion";
import timing from "../../public/dt_llm-finetuning/timing.json";
import words from "../../public/dt_llm-finetuning/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.0) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice (Saud, 13 Oct 2026: pictures came after the voice). Every picture starts this many seconds BEFORE its word. */
export const LEAD = 0.15;
/** entrance length of every picture: short, so it is fully there when the word lands */
export const ENT = 0.3;

/* Saud Ahmad channel, palette for this video: Cream + Indigo (colour set is chosen per video) */
export const C = {
  bg: "#F7F1E8", white: "#FFFFFF", indigo: "#3B3F9E", indigoD: "#2A2E7A", panel: "#23276B", dial: "#5A5FD0",
  coral: "#F2765B", sun: "#F4C04E", mint: "#6CC4A1", mintD: "#3E9E7C", ink: "#1E1B2E", soft: "#E6DFF5", ice: "#9FD3F0", iceD: "#5FA8D3", grey: "#6B6680",
};

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** time (s) a PICTURE for this word should start = word start minus LEAD */
export function w(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return Math.max(0, h.start - LEAD);
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* key moments (seconds) = picture start (spoken word minus LEAD) */
export const TM = {
  how: w("a1", "How"), fine: w("a1", "fine-tune"), four: w("a1", "Four"), methods: w("a1", "methods"),
  one: w("a2", "One"), full: w("a2", "full"), update: w("a2", "update"), every: w("a2", "every"), weight: w("a2", "weight"), works: w("a2", "works"), but: w("a2", "but"), lot: w("a2", "lot"), power: w("a2", "power"),
  two: w("a3", "Two"), lora: w("a3", "LoRA"), freeze: w("a3", "freeze"), train: w("a3", "train"), small: w("a3", "small"), addon: w("a3", "add-on"), cheaper: w("a3", "cheaper"),
  qlora: w("a3", "QLoRA"), same: w("a3", "same"), compressed: w("a3", "compressed"), model2: w("a3", "model", 1),
  three: w("a4", "Three"), instr: w("a4", "instruction"), questions: w("a4", "questions"), good: w("a4", "good"), answers: w("a4", "answers"), learns: w("a4", "learns"), follow: w("a4", "follow"), instructions: w("a4", "instructions"),
  four2: w("a5", "Four"), pref: w("a5", "preference"), rlhf: w("a5", "RLHF"), dpo: w("a5", "DPO"), teach: w("a5", "teach"), which: w("a5", "which"), ans5: w("a5", "answers"), people: w("a5", "people"), prefer: w("a5", "prefer"),
};

/* scene boundaries (seconds) */
export const B = {
  s1: 0,
  s2: LS("a2") - 0.4,
  s3: LS("a3") - 0.4,
  s4: TM.qlora - 0.35,
  s5: LS("a4") - 0.15,
  s6: LS("a5") - 0.4,
  s7: LS("a6") - 0.3,
};
