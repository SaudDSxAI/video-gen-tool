import React from "react";
import { Composition } from "remotion";
import { HeroFlow, N, W, H } from "./HeroFlow";
export const Root: React.FC = () => (
  <Composition id="HeroFlow" component={HeroFlow} durationInFrames={N} fps={30} width={W} height={H} />
);
