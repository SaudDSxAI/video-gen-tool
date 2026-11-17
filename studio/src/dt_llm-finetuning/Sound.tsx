import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { B, FPS, TOTAL, WORDS, TM, sf, w } from "./common";

/* Saud Ahmad sound family: soft drops, pings, message sends, light chimes. Max 2 soft whooshes. */
const BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number; dir: string };
const cue = (at: number, file: string, db = -26, len = 0.8, dir = "weedbot/sfx"): Cue => ({ at, file, db, len, dir });
const drops = ["water_drip_1", "water_drip_2", "water_drip_3"];

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  let k = 0;
  const pop = (at: number, db = -27) => o.push(cue(at, drops[k++ % 3], db, 0.6));
  const ok = (at: number) => o.push(cue(at, "success_chime_2", -27, 1.0));
  const ping = (at: number) => o.push(cue(at, "notification_ping_2", -28, 0.8));
  const send = (at: number) => o.push(cue(at, "message_send_1", -26, 0.8));
  const whoosh = (at: number) => o.push(cue(at, "whoosh_soft", -29, 0.8, "sfx"));
  // 1 hook
  pop(TM.how); pop(TM.fine); [0, 0.2, 0.45, 0.7].forEach((d) => pop(TM.four + d));
  // 2 full fine-tuning
  pop(TM.one); [0, 0.3, 0.6, 0.9].forEach((d) => pop(TM.update + d)); ping(TM.every); ok(TM.works); ping(TM.lot); ping(TM.power);
  // 3 LoRA + QLoRA
  pop(TM.two); whoosh(TM.freeze - 0.05); [0, 0.2, 0.4, 0.6, 0.8].forEach((d) => pop(TM.freeze + 0.15 + d)); pop(TM.freeze + 0.3);
  send(TM.train); [0, 0.14, 0.28].forEach((d) => pop(TM.train + 0.45 + d)); ping(TM.small);
  ping(w("a3", "Much")); ok(w("a3", "Much") + 0.55);
  pop(TM.qlora); ping(TM.same); whoosh(TM.compressed - 0.05); ok(TM.model2);
  // 4 instruction tuning
  pop(TM.three); send(TM.instr + 0.1); pop(TM.instr + 0.7); send(TM.questions); send(27.0); ping(TM.good); ping(27.25); ok(TM.learns); send(TM.follow); ok(TM.instructions + 0.15);
  // 5 preference tuning
  pop(TM.four2); [0, 0.55, 1.05, 1.65].forEach((d) => pop(TM.rlhf + d)); [0, 1, 2, 3, 4].forEach((k) => ping(TM.rlhf + 0.9 + k * 0.28)); [0, 0.45, 0.85].forEach((d) => pop(TM.dpo + d)); ok(TM.dpo + 1.2);
  send(TM.teach); pop(TM.which); pop(TM.ans5); ping(TM.people); ok(TM.prefer); pop(TM.prefer + 0.3);
  // 6 follow
  ok(w("a6", "Follow")); pop(w("a6", "for")); pop(w("a6", "for") + 0.3);
  return o.map((c) => ({ ...c, at: c.at - 0.03 })).filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 3 + BOOST) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`${c.dir}/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};

const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) {
    const b = Math.max(g.b, g.a + 0.1);
    d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const UNDER = 0.05, GAP = 0.12;
const vol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  const l = GAP - (GAP - UNDER) * duck(t);
  return l * interpolate(t, [0, 0.8, end - 1.2, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

export const LfSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_llm-finetuning/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_llm-finetuning/music.mp3")} volume={vol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void B;
