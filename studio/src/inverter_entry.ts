import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { InverterVideo, INV_TOTAL } from "./inverter/Video";
registerRoot(() => React.createElement(Composition, { id: "Inverter", component: InverterVideo, durationInFrames: INV_TOTAL, fps: 30, width: 1080, height: 1920 }));
