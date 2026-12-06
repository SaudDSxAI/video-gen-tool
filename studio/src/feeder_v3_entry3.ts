import { registerRoot, Composition } from "remotion";
import React from "react";
import { Tube3Still } from "./feeder_v3/Tube3";
registerRoot(() => React.createElement(Composition, { id: "Tube3Still", component: Tube3Still, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
