import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part2 } from "./ha_p2/Part2";
import { TOTAL, FPS, W, H } from "./ha_p2/common";
registerRoot(() => React.createElement(Composition, { id: "HaPart2", component: Part2, durationInFrames: TOTAL, fps: FPS, width: W, height: H }));
