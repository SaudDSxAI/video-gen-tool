import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Intro } from "./ha_i/Intro";
import { TOTAL, FPS, W, H } from "./ha_i/common";
registerRoot(() => React.createElement(Composition, { id: "HaIntro", component: Intro, durationInFrames: TOTAL, fps: FPS, width: W, height: H }));
