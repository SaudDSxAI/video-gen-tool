import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtIdeasVideo, DTIDEAS_TOTAL } from "./dt_ideas/Video";
registerRoot(() => React.createElement(Composition, { id: "DtIdeas", component: DtIdeasVideo, durationInFrames: DTIDEAS_TOTAL, fps: 30, width: 1080, height: 1920 }));
