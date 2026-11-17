import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtRsVideo, DT_RS_TOTAL } from "./dt_rs/Video";
registerRoot(() => React.createElement(Composition, { id: "DtRs", component: DtRsVideo, durationInFrames: DT_RS_TOTAL, fps: 30, width: 1080, height: 1920 }));
