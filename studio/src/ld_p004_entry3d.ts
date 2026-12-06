import { registerRoot, Composition } from "remotion";
import React from "react";
import { Part2_3D, P2_SECONDS } from "./feeder_v3/Part2_3D";
registerRoot(() => React.createElement(Composition, { id: "P2Real", component: Part2_3D, durationInFrames: Math.round(P2_SECONDS * 30), fps: 30, width: 1080, height: 1920 }));
