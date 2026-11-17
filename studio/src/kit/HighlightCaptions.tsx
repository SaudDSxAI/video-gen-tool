import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { MONT, loadFonts } from "../fonts";

loadFonts();

export type Word = { word: string; start: number; end: number };

/** Split words into short phrases: at most `maxWords`, and a new phrase after . ? ! , or a pause. */
export function toPhrases(words: Word[], maxWords = 6, pause = 0.35): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const endPunct = /[.?!]$/.test(w.word);
    const softPunct = /[,;:]$/.test(w.word) && cur.length >= 3;
    const gap = next ? next.start - w.end : 0;
    if (!next || cur.length >= maxWords || endPunct || softPunct || gap > pause) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
}

type Props = {
  words: Word[];          // exact word times in seconds (from Whisper)
  top?: number;           // y position of the caption block
  size?: number;          // font size
  accent?: string;        // highlight box colour
  ink?: string;           // outline colour
  lead?: number;          // show the highlight this many seconds before the word starts (feels in sync)
  maxWords?: number;
};

/** Whole phrase visible; the word being spoken sits on a highlight box; spoken words full white; coming words dimmed. */
export const HighlightCaptions: React.FC<Props> = ({ words, top = 1330, size = 80, accent = "#ffd400", ink = "#0b0b0b", lead = 0.05, maxWords = 6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + lead;
  const phrases = React.useMemo(() => toPhrases(words, maxWords), [words, maxWords]);
  const idx = phrases.findIndex((p, i) => t >= p[0].start && (i === phrases.length - 1 || t < phrases[i + 1][0].start));
  if (idx < 0) return null;
  const phrase = phrases[idx];
  const last = phrase[phrase.length - 1];
  if (t > last.end + 0.6) return null;
  const inP = Math.min(1, (t - phrase[0].start) / 0.12);
  return (
    <div style={{ position: "absolute", left: 60, width: 960, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px) scale(${0.94 + 0.06 * inP})` }}>
      {phrase.map((w, i) => {
        const next = phrase[i + 1];
        const active = t >= w.start && (next ? t < Math.max(next.start, w.start + 0.06) : t < w.end + 0.35);
        const spoken = t >= w.end;
        const pop = active ? Math.min(1, (t - w.start) / 0.08) : 0;
        return (
          <span
            key={i}
            style={{
              display: "inline-block", margin: "4px 4px", padding: "0 12px 4px", borderRadius: 18, lineHeight: 1.15,
              fontFamily: MONT, fontWeight: 800, fontSize: size,
              background: active ? accent : "transparent",
              border: active ? `6px solid ${ink}` : "6px solid transparent",
              color: active ? ink : spoken ? "#ffffff" : "#cfc9bf",
              WebkitTextStroke: active ? "0px" : `10px ${ink}`, paintOrder: "stroke fill",
              transform: `scale(${active ? 1 + 0.08 * pop : 1}) rotate(${active ? -2 * pop : 0}deg)`,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};
