import { registerRoot, Composition } from "remotion";
import React from "react";
import { M6Video } from "./m6/Video";
import { TOTAL } from "./m6/common";
registerRoot(() => React.createElement(Composition, { id: "M6Video", component: M6Video, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }));
