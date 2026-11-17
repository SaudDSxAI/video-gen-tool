import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, VOICE_END, WORDS, B, sf } from "./common";
import { TM } from "./Scenes";

/* Saud Ahmad sound family: soft drops, pings, message sends, light chimes, clicks. No HUD blips. */
const BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number; dir?: string };
const cue = (at: number, file: string, db = -26, len = 0.8, dir = "weedbot/sfx"): Cue => ({ at, file, db, len, dir });
const drops = ["water_drip_1", "water_drip_2", "water_drip_3"];

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  let k = 0;
  const pop = (at: number, db = -27) => o.push(cue(at - 0.04, drops[k++ % 3], db, 0.6));
  const ok = (at: number) => o.push(cue(at - 0.03, "success_chime_2", -27, 1.0));
  const ping = (at: number) => o.push(cue(at - 0.03, "notification_ping_2", -28, 0.8));
  const send = (at: number) => o.push(cue(at - 0.03, "message_send_1", -26, 0.8));
  // intro
  [TM.q1, TM.q2, TM.q3].forEach((a) => pop(a));
  ok(TM.allOk); ping(TM.none); o.push(cue(TM.statement - 0.15, "whoosh_soft", -29, 0.8, "sfx")); ok(TM.statement + 0.15); pop(TM.example);
  // 1
  send(TM.n1); pop(TM.n2); pop(TM.n3); pop(TM.n4); ping(TM.simple); ping(TM.only); pop(TM.eng); pop(TM.code); pop(TM.api); pop(TM.errors); ok(TM.product);
  // 2
  send(TM.ask); ping(TM.unknown); pop(TM.search); pop(TM.retr); pop(TM.pass); pop(TM.answer); ok(TM.source); pop(TM.rag); ping(TM.c1); ping(TM.c2);
  // 3
  send(TM.cancel); pop(TM.s1); pop(TM.s2); pop(TM.s3); ping(TM.agent); pop(TM.access); pop(TM.actions); ping(TM.refund); ok(TM.ordinary);
  // 4
  ping(TM.some); pop(TM.existing); [TM.f1, TM.f2, TM.f3, TM.f4].forEach((a) => pop(a));
  // 5
  [TM.b1, TM.b2, TM.b3, TM.b4].forEach((a) => o.push(cue(a - 0.03, "notification_ping_3", -27, 0.8)));
  [TM.l1, TM.l2, TM.l3, TM.l4, TM.l5].forEach((a) => pop(a));
  [TM.m1, TM.m2, TM.m3].forEach((a) => ping(a)); ok(TM.keep);
  // 6
  [TM.k1, TM.k2, TM.k3, TM.k4].forEach((a) => pop(a)); [TM.p1, TM.p2, TM.p3].forEach((a) => ping(a));
  // close
  [TM.r1, TM.r2, TM.r3, TM.r4, TM.r5].forEach((a) => pop(a));
  o.push(cue(TM.made - 0.2, "whoosh_soft", -29, 0.8, "sfx")); ok(TM.made + 0.1); ping(TM.next); ok(TM.sub);
  return o.filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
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

/* music: two calm tracks, quiet under the voice, a little louder in the gaps */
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
const UNDER = 0.05, GAP = 0.13;
const XF = 118; // second track starts here (crossfade 4 s)
const lvl = (t: number) => GAP - (GAP - UNDER) * duck(t);
const volA = (f: number, off: number) => {
  const t = (f + off) / FPS, end = TOTAL / FPS;
  return lvl(t) * interpolate(t, [0, 0.8, XF, XF + 4], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
const volB = (f: number, off: number) => {
  const t = (f + off) / FPS, end = TOTAL / FPS;
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return lvl(t) * lift * interpolate(t, [XF, XF + 4, end - 1.8, end - 0.05], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

export const DtSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ai-engineer/voice.mp3")} volume={1} />
    <Sequence from={0} durationInFrames={sf(XF + 5)} layout="none"><Audio src={staticFile("dt_ai-engineer/music_a.mp3")} volume={(f) => volA(f, 0)} /></Sequence>
    <Sequence from={sf(XF)} layout="none"><Audio src={staticFile("dt_ai-engineer/music_b.mp3")} volume={(f) => volB(f, sf(XF))} /></Sequence>
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
