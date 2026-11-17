import { registerRoot, Composition } from "remotion";
import React from "react";
import { WvVideo, WV_TOTAL } from "./wv/Video";
registerRoot(() => React.createElement(Composition, { id: "WeedVideo", component: WvVideo, durationInFrames: WV_TOTAL, fps: 30, width: 1080, height: 1920 }));
