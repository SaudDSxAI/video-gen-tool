import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { IntVideo } from "./ld_int2/Int";
import { TOTAL } from "./ld_int2/common";
registerRoot(() => React.createElement(Composition, { id: "LdInt2", component: IntVideo, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }));
