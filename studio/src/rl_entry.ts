import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RlVideo, RL_TOTAL } from "./rl/Video";
registerRoot(() => React.createElement(Composition, { id: "ReinforcementLearning", component: RlVideo, durationInFrames: RL_TOTAL, fps: 30, width: 1080, height: 1920 }));
