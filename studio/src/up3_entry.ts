import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part3, P3_TOTAL } from "./up/Part3";
registerRoot(() => React.createElement(Composition, { id: "UpPart3", component: Part3, durationInFrames: P3_TOTAL, fps: 30, width: 1920, height: 1080 }));
