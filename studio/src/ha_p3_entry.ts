import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part3 } from "./ha_p3/Part3";
import { TOTAL, FPS, W, H } from "./ha_p3/common";
registerRoot(() => React.createElement(Composition, { id: "HaPart3", component: Part3, durationInFrames: TOTAL, fps: FPS, width: W, height: H }));
