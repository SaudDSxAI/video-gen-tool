import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { AStarIntro, INTRO_TOTAL } from "./dt_astar2/Intro";
import { AStarMain, MAIN_TOTAL } from "./dt_astar2/Main";
import { AStarMain2, MAIN2_TOTAL } from "./dt_astar2/Main2";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtAStarIntro", component: AStarIntro, durationInFrames: INTRO_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtAStarMain", component: AStarMain, durationInFrames: MAIN_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtAStarMain2", component: AStarMain2, durationInFrames: MAIN2_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
