import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { ShwVideo, TOTAL } from "./ld_shw/Video";
registerRoot(() =>
  React.createElement(Composition, { id: "LdShw", component: ShwVideo, durationInFrames: TOTAL, fps: 30, width: 1920, height: 1080 }),
);
