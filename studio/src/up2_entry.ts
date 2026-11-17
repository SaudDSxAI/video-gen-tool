import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part2, P2_TOTAL } from "./up/Part2";
registerRoot(() => React.createElement(Composition, { id: "UpPart2", component: Part2, durationInFrames: P2_TOTAL, fps: 30, width: 1920, height: 1080 }));
