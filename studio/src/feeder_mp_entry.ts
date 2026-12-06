import { registerRoot, Composition } from "remotion";
import React from "react";
import { MpStill } from "./feeder_auger/Mp1584Real";
registerRoot(() => React.createElement(Composition, { id: "MpStill", component: MpStill, durationInFrames: 2, fps: 30, width: 1080, height: 1920 }));
