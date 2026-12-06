import { registerRoot, Composition } from "remotion";
import React from "react";
import { Hopper3Still } from "./feeder_v3/Hopper3";
registerRoot(() => React.createElement(Composition, { id: "Hopper3Still", component: Hopper3Still, durationInFrames: 2, fps: 30, width: 1080, height: 1920 }));
