import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { KnnIntro, KNN_INTRO_TOTAL } from "./dt_knn/Intro";
import { KnnOpen2, KNN_OPEN2_TOTAL } from "./dt_knn/Open2";
registerRoot(() =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "DtKnnOpen", component: KnnOpen2, durationInFrames: KNN_OPEN2_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "DtKnnIntro", component: KnnIntro, durationInFrames: KNN_INTRO_TOTAL, fps: 30, width: 1080, height: 1920 }),
  ));
