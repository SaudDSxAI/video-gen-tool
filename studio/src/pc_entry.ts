import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { PcVideo, PC_TOTAL } from "./pc/Video";
registerRoot(() => React.createElement(Composition, { id: "PromptVsContext", component: PcVideo, durationInFrames: PC_TOTAL, fps: 30, width: 1080, height: 1920 }));
