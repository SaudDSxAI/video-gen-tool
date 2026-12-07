// The end-to-end test video (audit item 5, 7 Dec 2026): tools/e2e_test.py makes a new video with this composition and
// runs voice -> scenes -> render -> export on it. Not a real video. Its voice.wav / plan.json are written by the test.
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import plan from "../../public/e2e_test/plan.json";

type Clip = { id: string; start: number; dur: number; text: string };

export const E2ETest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const clips = (plan.clips || []) as Clip[];
  const clip = clips.find((c) => t >= c.start && t < c.start + c.dur);
  const hue = Math.round((t / Math.max(1, plan.TOTAL)) * 300);
  return (
    <AbsoluteFill style={{ background: `hsl(${hue}, 50%, 22%)`, color: "white", fontFamily: "Arial, sans-serif",
      justifyContent: "center", alignItems: "center", padding: 90, textAlign: "center" }}>
      <Audio src={staticFile("e2e_test/voice.wav")} />
      <div style={{ fontSize: 40, opacity: 0.6, position: "absolute", top: 160 }}>END-TO-END TEST</div>
      <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.2 }}>{clip ? clip.text : "…"}</div>
      <div style={{ position: "absolute", bottom: 140, fontSize: 44, opacity: 0.7 }}>{clip?.id ?? "gap"} · {t.toFixed(2)} s</div>
    </AbsoluteFill>
  );
};
