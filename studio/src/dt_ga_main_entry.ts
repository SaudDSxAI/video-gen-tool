import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { GaMain, GA_TOTAL } from "./dt_ga/Main";
import { GaHook, GA_HOOK_TOTAL } from "./dt_ga/Hook";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtGaMain", component: GaMain, durationInFrames: GA_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtGaHook", component: GaHook, durationInFrames: GA_HOOK_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
