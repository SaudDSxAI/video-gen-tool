import { registerRoot, Composition } from "remotion";
import React from "react";
import { Auger3Still } from "./feeder_v3/Auger3";
registerRoot(() => React.createElement(Composition, { id: "Auger3Still", component: Auger3Still, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
