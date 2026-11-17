/**
 * Forgiving search for the Videos page: works with partial words ("interr"), numbers ("18" finds 018),
 * joined words ("dcmotor"), small typos ("intrupt"), any word order, and a few everyday short names.
 */
const ALIASES: Record<string, string[]> = {
  ai: ["artificial", "intelligence"],
  ml: ["machine", "learning"],
  esp: ["esp32"],
  irq: ["interrupt", "interrupts"],
  isr: ["interrupt"],
  mcu: ["microcontroller"],
  rpi: ["raspberry"],
  pi: ["raspberry"],
  gpu: ["graphics"],
  cpu: ["processor"],
  bot: ["robot"],
  motor: ["motors"],
  ld: ["learndigit"],
  eg: ["easy", "go"],
};

export const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

export type Indexed<T> = { item: T; words: string[]; extra: string[]; joined: string; title: string };

const wordsOf = (text: string) => {
  const words = Array.from(new Set(text.split(" ").filter(Boolean)));
  for (const w of [...words]) if (/^0+\d+$/.test(w)) words.push(String(parseInt(w, 10)));   // "018" also as "18"
  return words;
};

/** fields: the main things (title first); extra: background text (plan, script) that counts less. */
export function buildIndex<T>(items: T[], fields: (t: T) => (string | number | null | undefined)[], extra?: (t: T) => string): Indexed<T>[] {
  return items.map((item) => {
    const parts = fields(item).filter((x) => x !== null && x !== undefined).map(String);
    const text = norm(parts.join(" "));
    return { item, words: wordsOf(text), extra: extra ? wordsOf(norm(extra(item))) : [], joined: text.replace(/ /g, ""), title: norm(parts[0] ?? "") };
  });
}

function typoClose(tok: string, w: string): boolean {
  if (tok.length < 4 || w.length < 3) return false;
  const max = tok.length >= 7 ? 2 : 1;
  for (let L = tok.length - 1; L <= tok.length + 2; L++) {
    if (L > w.length) break;
    if (lev(tok, w.slice(0, L), max) <= max) return true;
  }
  return lev(tok, w, max) <= max;
}

function wordScore(tok: string, words: string[]): number {
  let best = 0;
  for (const w of words) {
    if (w === tok) return 3;
    if (w.startsWith(tok)) best = Math.max(best, 2.2);
    else if (tok.length >= 3 && w.includes(tok)) best = Math.max(best, 1.5);
    else if (best < 1 && typoClose(tok, w)) best = 1;
  }
  return best;
}

function tokenScore(tok: string, e: Indexed<unknown>): number {
  let best = wordScore(tok, e.words);
  if (!best && tok.length >= 3 && e.joined.includes(tok)) best = 1.2;
  if (!best && e.extra.length) best = wordScore(tok, e.extra) * 0.35;
  return best;
}

export function search<T>(index: Indexed<T>[], query: string): T[] {
  const toks = norm(query).split(" ").filter(Boolean);
  if (!toks.length) return index.map((e) => e.item);
  const scored: { item: T; score: number }[] = [];
  for (const e of index) {
    let total = 0;
    let ok = true;
    for (const t of toks) {
      let s = tokenScore(t, e);
      if (!s && ALIASES[t]) s = Math.max(0, ...ALIASES[t].map((a) => tokenScore(a, e) * 0.9));
      if (!s) { ok = false; break; }
      total += s;
    }
    if (!ok) continue;
    if (e.title.includes(norm(query))) total += 2;      // the whole phrase in the title
    scored.push({ item: e.item, score: total });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.item);
}
