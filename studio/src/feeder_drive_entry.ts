import { registerRoot, Composition } from "remotion";
import React from "react";
import { DriveStill } from "./feeder_auger/Motor";
registerRoot(() => React.createElement(Composition, { id: "DriveStill", component: DriveStill, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
