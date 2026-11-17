import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtGdVideo, DT_GD_TOTAL } from "./dt_gd/Video";
registerRoot(() => React.createElement(Composition, { id: "DtGd", component: DtGdVideo, durationInFrames: DT_GD_TOTAL, fps: 30, width: 1080, height: 1920 }));
