import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { WcVideo, WC_TOTAL } from "./wc/Video";
registerRoot(() => React.createElement(Composition, { id: "WirelessCharging", component: WcVideo, durationInFrames: WC_TOTAL, fps: 30, width: 1080, height: 1920 }));
