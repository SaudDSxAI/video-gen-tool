import { Easing } from "remotion";
import timing from "../../public/dt_llm/timing.json";
import words from "../../public/dt_llm/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;
export const ENT = 0.3;

/* Saud Ahmad "Build an LLM from scratch" reel: style A "Blueprint" (paper + cobalt grid, ink, cobalt, coral) */
export const BG = "#F7F2E8", INK = "#16254F", COBALT = "#2F54EB", CORAL = "#FF6B4A", CARD = "#FFFFFF", LT = "#E3E9FC", LC = "#FFE3DB", DIM = "#5C6A8F", GOOD = "#2FA36B";

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
function find(line: string, text: string, nth: number): Word {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h;
}
export const ws = (line: string, text: string, nth = 0): number => find(line, text, nth).start;
export const w = (line: string, text: string, nth = 0): number => Math.max(0, ws(line, text, nth) - LEAD);
export const we = (line: string, text: string, nth = 0): number => find(line, text, nth).end;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));
export const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

/* scene ranges: each scene starts when its paragraph starts */
const P0 = (id: string) => Math.max(0, (timing as { starts: Record<string, number> }).starts[id] - LEAD);
export const PS = {
  p01: P0("p01"), p02: P0("p02"), p03: P0("p03"), p04: P0("p04"), p05: P0("p05"), p06: P0("p06"),
  p07: P0("p07"), p08: P0("p08"), p09: P0("p09"), p10: P0("p10"), p11: P0("p11"), p12: P0("p12"), p13: P0("p13"),
};
export const T = {
  s0: [0, PS.p01], s1: [PS.p01, PS.p02], s2: [PS.p02, PS.p03], s3: [PS.p03, PS.p04], s4: [PS.p04, PS.p05], s5: [PS.p05, PS.p06],
  s6: [PS.p06, PS.p07], s7: [PS.p07, PS.p08], s8: [PS.p08, PS.p09], s9: [PS.p09, PS.p10], s10: [PS.p10, PS.p11], s11: [PS.p11, PS.p12],
  s12: [PS.p12, PS.p13 - 0.1], s13: [PS.p13 - 0.1, END],
} as const;
/** 8 progress dots: neuron, network, tokens, embeddings, transformer, data, training, fine-tune */
export const STAGES: [number, number][] = [[PS.p01, 0], [PS.p02, 1], [PS.p03, 2], [PS.p04, 3], [PS.p05, 4], [PS.p08, 5], [PS.p09, 6], [PS.p11, 7], [PS.p12, 8]];
export const stageAt = (t: number) => { let s = -1; for (const [a, i] of STAGES) if (t >= a) s = i; return s; };
