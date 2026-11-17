import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DiffVideo, DIFF_TOTAL } from "./dt_diffusion/Video";
registerRoot(() => React.createElement(Composition, { id: "DtDiffusion", component: DiffVideo, durationInFrames: DIFF_TOTAL, fps: 30, width: 1080, height: 1920 }));
