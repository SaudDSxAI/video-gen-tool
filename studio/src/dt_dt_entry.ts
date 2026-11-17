import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtDtVideo, DT_DT_TOTAL } from "./dt_dt/Video";
registerRoot(() => React.createElement(Composition, { id: "DtDt", component: DtDtVideo, durationInFrames: DT_DT_TOTAL, fps: 30, width: 1080, height: 1920 }));
