import { registerRoot, Composition } from "remotion";
import React from "react";
import { ElectronicsStill } from "./feeder_auger/Electronics";
registerRoot(() => React.createElement(Composition, { id: "ElectronicsStill", component: ElectronicsStill, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
