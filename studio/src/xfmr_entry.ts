import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { XfmrVideo, XFMR_TOTAL } from "./xfmr/Video";
registerRoot(() => React.createElement(Composition, { id: "Xfmr", component: XfmrVideo, durationInFrames: XFMR_TOTAL, fps: 30, width: 1080, height: 1920 }));
