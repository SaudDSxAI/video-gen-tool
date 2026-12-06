import { registerRoot, Composition } from "remotion";
import React from "react";
import { HopperStill } from "./feeder_hopper/Hopper";
registerRoot(() => React.createElement(Composition, { id: "HopperStill", component: HopperStill, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }));
