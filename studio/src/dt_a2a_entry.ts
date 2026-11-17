import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { A2aMain, A2A_TOTAL } from "./dt_a2a/Main";
registerRoot(() => React.createElement(Composition, { id: "DtA2a", component: A2aMain, durationInFrames: A2A_TOTAL, fps: 30, width: 1080, height: 1920 }));
