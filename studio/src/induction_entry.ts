import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { InductionVideo, INDUCTION_TOTAL } from "./induction/Video";
registerRoot(() => React.createElement(Composition, { id: "Induction", component: InductionVideo, durationInFrames: INDUCTION_TOTAL, fps: 30, width: 1080, height: 1920 }));
