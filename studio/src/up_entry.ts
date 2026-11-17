import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part1, P1_TOTAL } from "./up/Part1";
registerRoot(() => React.createElement(Composition, { id: "UpPart1", component: Part1, durationInFrames: P1_TOTAL, fps: 30, width: 1920, height: 1080 }));
