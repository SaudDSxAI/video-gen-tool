import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { IndVideo, IND_TOTAL } from "./ind2/Video";
registerRoot(() => React.createElement(Composition, { id: "InductionCooking", component: IndVideo, durationInFrames: IND_TOTAL, fps: 30, width: 1080, height: 1920 }));
