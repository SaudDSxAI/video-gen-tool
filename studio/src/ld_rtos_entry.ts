import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RtosVideo } from "./ld_rtos/Rtos";
import { TOTAL } from "./ld_rtos/common";
registerRoot(() =>
  React.createElement(Composition, { id: "LdRtos", component: RtosVideo, durationInFrames: TOTAL, fps: 30, width: 1080, height: 1920 }),
);
