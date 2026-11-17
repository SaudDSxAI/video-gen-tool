import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { FiberDroneVideo, FIBERDRONE_TOTAL } from "./fiberdrone/Video";
registerRoot(() => React.createElement(Composition, { id: "FiberDrone", component: FiberDroneVideo, durationInFrames: FIBERDRONE_TOTAL, fps: 30, width: 1080, height: 1920 }));
