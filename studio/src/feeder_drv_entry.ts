import { registerRoot, Composition } from "remotion";
import React from "react";
import { DrvStill } from "./feeder_auger/Drv8825";
registerRoot(() => React.createElement(Composition, { id: "DrvStill", component: DrvStill, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
