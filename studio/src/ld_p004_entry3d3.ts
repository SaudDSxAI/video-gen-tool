import { registerRoot, Composition } from "remotion";
import React from "react";
import { Part3_3D, P3_SECONDS } from "./feeder_v3/Part3_3D";
registerRoot(() => React.createElement(Composition, { id: "P3Real", component: Part3_3D, durationInFrames: Math.round(P3_SECONDS * 30), fps: 30, width: 1080, height: 1920 }));
