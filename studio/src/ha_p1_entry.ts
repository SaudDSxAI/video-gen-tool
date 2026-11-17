import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Part1 } from "./ha_p1/Part1";
import { TOTAL } from "./ha_p1/common";
registerRoot(() => React.createElement(Composition, { id: "HaPart1", component: Part1, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }));
