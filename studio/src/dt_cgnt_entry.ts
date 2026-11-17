import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { CgntVideo, TOTAL } from "./dt_cgnt/Video";
registerRoot(() =>
  React.createElement(Composition, { id: "DtCgnt", component: CgntVideo, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }),
);
