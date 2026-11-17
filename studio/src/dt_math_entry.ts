import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtMathVideo, DTMATH_TOTAL } from "./dt_math/Video";
registerRoot(() => React.createElement(Composition, { id: "DtMath", component: DtMathVideo, durationInFrames: DTMATH_TOTAL, fps: 30, width: 1080, height: 1920 }));
