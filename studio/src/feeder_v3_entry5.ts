import { registerRoot, Composition } from "remotion";
import React from "react";
import { Layout3Still } from "./feeder_v3/Layout3";
registerRoot(() => React.createElement(Composition, { id: "Layout3Still", component: Layout3Still, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
