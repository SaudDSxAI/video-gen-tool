import { registerRoot, Composition } from "remotion";
import React from "react";
import { Base3Still } from "./feeder_v3/Base3";
registerRoot(() => React.createElement(Composition, { id: "Base3Still", component: Base3Still, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
