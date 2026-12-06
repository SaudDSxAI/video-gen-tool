import { registerRoot, Composition } from "remotion";
import React from "react";
import { AugerStill } from "./feeder_auger/Auger";
registerRoot(() => React.createElement(Composition, { id: "AugerStill", component: AugerStill, durationInFrames: 2, fps: 30, width: 1080, height: 1920 }));
