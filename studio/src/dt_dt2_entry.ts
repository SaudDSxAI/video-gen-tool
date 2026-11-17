import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtDt2Video, DT_DT2_TOTAL } from "./dt_dt2/Video";
registerRoot(() => React.createElement(Composition, { id: "DtDt2", component: DtDt2Video, durationInFrames: DT_DT2_TOTAL, fps: 30, width: 1080, height: 1920 }));
