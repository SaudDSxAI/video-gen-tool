import { Easing } from "remotion";
import timing from "../../public/dt_prompt-finetune/timing.json";
import words from "../../public/dt_prompt-finetune/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.0) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* Saud Ahmad channel, palette chosen for this video: Mint + Navy */
export const C = {
  bg: "#E8F5EF", white: "#FFFFFF", navy: "#1D3557", navyD: "#142640", green: "#2BA882", greenD: "#1F8A69",
  sun: "#FFC857", pink: "#F28BA8", ink: "#10202E", soft: "#CDE9DF", grey: "#5C6F7C",
};

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** time (s) a word starts: line id + word (nth match) */
export function w(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));

/* scene boundaries (seconds) */
export const B = {
  s1: 0,
  s2: w("a1", "There") - 0.25,
  s3: LS("a2") - 0.3,
  s4: LS("a3") - 0.3,
  s5: LS("a4") - 0.3,
  s6: LS("a5") - 0.3,
};

/* key moments (seconds) = spoken word start times */
export const TM = {
  how: w("a1", "How"), give: w("a1", "give"), better: w("a1", "better"),
  two: w("a1", "two"), prompting: w("a1", "prompting"), and: w("a1", "and"), finetuning: w("a1", "fine-tuning"),
  p_means: LS("a2"), p_better: w("a2", "better"), p_change: w("a2", "change"), p_diff: w("a2", "differently"), p_no: w("a2", "No"), p_needed: w("a2", "needed"),
  f_means: LS("a3"), f_existing: w("a3", "existing"), f_further: w("a3", "further"), f_examples: w("a3", "examples"), f_patterns: w("a3", "patterns"), f_specific: w("a3", "specific"), f_task: w("a3", "task"),
  c_prompting: LS("a4"), c_quicker: w("a4", "quicker"), c_fine: w("a4", "Fine-tuning"), c_time: w("a4", "time"), c_data: w("a4", "data"), c_res: w("a4", "resources"),
  e_smart: LS("a5"), e_start: w("a5", "Start"), e_fine: w("a5", "Fine-tune"), e_only: w("a5", "only"), e_more: w("a5", "more"), e_deliver: w("a5", "deliver"),
};
