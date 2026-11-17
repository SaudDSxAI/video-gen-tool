import React from "react";
import { AbsoluteFill } from "remotion";
import { TOTAL } from "./common";
import { loadFonts } from "./fonts";
import { Bg, useT } from "./Parts";
import { SAsk, SBuild, SCare, SEnd, SHow, SIntro, SRetail, SSum, SVoice } from "./Scenes";
import { McpSound } from "./Sound";

export const MCP_TOTAL = TOTAL;
export const McpVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Bg />
      <SIntro t={t} /><SRetail t={t} /><SVoice t={t} /><SBuild t={t} /><SAsk t={t} /><SHow t={t} /><SCare t={t} /><SSum t={t} /><SEnd t={t} />
      <McpSound />
    </AbsoluteFill>
  );
};
