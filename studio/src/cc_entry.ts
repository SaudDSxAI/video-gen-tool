import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { CcVideo, CC_TOTAL } from "./cc/Video";
registerRoot(() => React.createElement(Composition, { id: "ClaudeCoding", component: CcVideo, durationInFrames: CC_TOTAL, fps: 30, width: 1080, height: 1920 }));
