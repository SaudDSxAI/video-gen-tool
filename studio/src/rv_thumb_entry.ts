import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Thumb } from "./rv/Thumb";
registerRoot(() => React.createElement(Composition, { id: "RvThumb", component: Thumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }));
