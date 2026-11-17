import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { ReelVideo } from "./ld_shwreel/Reel";
import { TOTAL } from "./ld_shwreel/common";
registerRoot(() =>
  React.createElement(Composition, { id: "LdShwReel", component: ReelVideo, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }),
);
