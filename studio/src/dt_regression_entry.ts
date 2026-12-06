import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RegressionMain, REG_TOTAL } from "./dt_regression/Main";
registerRoot(() =>
  React.createElement(Composition, {
    id: "DtRegression",
    component: RegressionMain,
    durationInFrames: REG_TOTAL,
    fps: 30,
    width: 1080,
    height: 1920,
  })
);
