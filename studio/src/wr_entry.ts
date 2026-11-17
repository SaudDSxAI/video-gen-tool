import { registerRoot, Composition } from "remotion";
import React from "react";
import { WRStill, VIEWS } from "./wr/Still";
registerRoot(() => React.createElement(Composition, { id: "WRStill", component: WRStill, durationInFrames: VIEWS.length, fps: 30, width: 1080, height: 1920 }));
