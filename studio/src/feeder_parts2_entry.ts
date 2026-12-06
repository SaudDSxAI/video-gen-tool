import { registerRoot, Composition } from "remotion";
import React from "react";
import { ChgStill } from "./feeder_auger/Ip2326Charger";
import { HolderStill } from "./feeder_auger/Holder3S18650";
import { MpStill } from "./feeder_auger/Mp1584Real";
const R = () => React.createElement(React.Fragment, null,
  React.createElement(Composition, { id: "ChgStill", component: ChgStill, durationInFrames: 2, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "HolderStill", component: HolderStill, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "MpStill", component: MpStill, durationInFrames: 2, fps: 30, width: 1080, height: 1920 }));
registerRoot(R);
