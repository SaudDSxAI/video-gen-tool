import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { GaOpen, GA_OPEN_TOTAL } from "./dt_ga/Open";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtGaOpen", component: GaOpen, durationInFrames: GA_OPEN_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
