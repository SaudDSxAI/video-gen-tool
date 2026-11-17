import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, VOICE_END, WORDS, TM, sf } from "./common";

/* Saud Ahmad sound family: soft drops, pings, message sends, light chimes. No HUD blips. */
const BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number; dir: string };
const cue = (at: number, file: string, db = -26, len = 0.8, dir = "weedbot/sfx"): Cue => ({ at, file, db, len, dir });
const drops = ["water_drip_1", "water_drip_2", "water_drip_3"];

export const buildCues = (): Cue[] => {
  const o: Cue[] = [];
  let k = 0;
  const pop = (at: number, db = -27) => o.push(cue(at - 0.04, drops[k++ % 3], db, 0.6));
  const ok = (at: number) => o.push(cue(at - 0.03, "success_chime_2", -27, 1.0));
  const ping = (at: number) => o.push(cue(at - 0.03, "notification_ping_2", -28, 0.8));
  const send = (at: number) => o.push(cue(at - 0.03, "message_send_1", -26, 0.8));
  // 1 hook
  pop(0.25); pop(TM.how); ping(TM.better);
  // 2 two ways
  pop(TM.two); pop(TM.prompting); pop(TM.and); pop(TM.finetuning);
  // 3 prompting
  send(TM.p_better - 0.3); pop(TM.p_better + 0.35); pop(TM.p_better + 0.8); ping(TM.p_change); ok(TM.p_diff); pop(TM.p_no); ok(TM.p_needed);
  // 4 fine-tuning (one soft whoosh into the new scene)
  o.push(cue(TM.f_means - 0.35, "whoosh_soft", -29, 0.8, "sfx"));
  pop(TM.f_existing); [0, 1, 2].forEach((i) => pop(TM.f_examples + i * 0.28)); ping(TM.f_further); [0, 1, 2, 3].forEach((i) => pop(TM.f_patterns + i * 0.15)); ok(TM.f_specific);
  // 5 compare
  pop(TM.c_prompting + 0.1); ping(TM.c_quicker); pop(TM.c_fine - 0.1); ping(TM.c_time); ping(TM.c_data); ping(TM.c_res);
  // 6 close
  o.push(cue(TM.e_smart - 0.3, "whoosh_soft", -29, 0.8, "sfx"));
  pop(TM.e_smart); ok(TM.e_start); pop(TM.e_fine); ping(TM.e_only); ok(TM.e_deliver + 0.25);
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

/* music: one calm track, quiet under the voice, a little louder in the gaps, fades out at the end */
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

export const PfSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_prompt-finetune/voice.mp3")} volume={1} />
    <Audio src={staticFile("dt_prompt-finetune/music.mp3")} volume={vol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void VOICE_END;
