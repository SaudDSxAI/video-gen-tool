import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { AStarVideo, ASTAR_TOTAL } from "./dt_astar/Video";
registerRoot(() => React.createElement(Composition, { id: "DtAStar", component: AStarVideo, durationInFrames: ASTAR_TOTAL, fps: 30, width: 1080, height: 1920 }));
