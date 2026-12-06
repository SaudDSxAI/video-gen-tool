import { registerRoot, Composition } from "remotion";
import React from "react";
import { Demo3 } from "./feeder_v3/Demo3";
registerRoot(() => React.createElement(Composition, { id: "Demo3", component: Demo3, durationInFrames: 945, fps: 30, width: 1080, height: 1920 }));
