import { registerRoot, Composition } from "remotion";
import React from "react";
import { Real3Still } from "./feeder_v3/Real3";
registerRoot(() => React.createElement(Composition, { id: "Real3Still", component: Real3Still, durationInFrames: 10, fps: 30, width: 1080, height: 1920 }));
