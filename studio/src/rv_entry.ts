import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RvVideo, RV_TOTAL } from "./rv/Video";
registerRoot(() => React.createElement(Composition, { id: "RobotVacuum", component: RvVideo, durationInFrames: RV_TOTAL, fps: 30, width: 1080, height: 1920 }));
