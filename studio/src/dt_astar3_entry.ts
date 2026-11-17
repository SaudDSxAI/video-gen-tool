import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { AStarMain3, MAIN3_TOTAL } from "./dt_astar3/Main3";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtAStarMain3", component: AStarMain3, durationInFrames: MAIN3_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
