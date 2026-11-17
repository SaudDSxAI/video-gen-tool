import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { KMeansIntro, KM_INTRO_TOTAL } from "./dt_kmeans/Intro";
import { KMeansMain, KM_MAIN_TOTAL } from "./dt_kmeans/Main";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtKmIntro", component: KMeansIntro, durationInFrames: KM_INTRO_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtKmMain", component: KMeansMain, durationInFrames: KM_MAIN_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
