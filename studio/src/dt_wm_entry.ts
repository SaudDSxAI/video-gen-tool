import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtWmVideo, DT_WM_TOTAL } from "./dt_wm/Video";
registerRoot(() => React.createElement(Composition, { id: "DtWm", component: DtWmVideo, durationInFrames: DT_WM_TOTAL, fps: 30, width: 1080, height: 1920 }));
