import { registerRoot, Composition } from "remotion";
import React from "react";
import { Part2, P2_SECONDS } from "./ld_p004/Part2";
registerRoot(() => React.createElement(Composition, { id: "P004Part2", component: Part2, durationInFrames: Math.round(P2_SECONDS * 30), fps: 30, width: 1080, height: 1920 }));
