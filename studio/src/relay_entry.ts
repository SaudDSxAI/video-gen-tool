import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RelayVideo, RELAY_TOTAL } from "./relay/Video";
registerRoot(() => React.createElement(Composition, { id: "Relay", component: RelayVideo, durationInFrames: RELAY_TOTAL, fps: 30, width: 1080, height: 1920 }));
