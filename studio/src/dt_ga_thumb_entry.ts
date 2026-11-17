import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { GaThumb } from "./dt_ga/Thumb";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtGaThumb", component: GaThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtGaThumbWide", component: GaThumb, durationInFrames: 1, fps: 30, width: 1280, height: 720, defaultProps: { wide: true } }),
  ));
