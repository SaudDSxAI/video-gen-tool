import { registerRoot, Composition } from "remotion";
import React from "react";
import { Esp32Still } from "./feeder_auger/Esp32Pins";
registerRoot(() => React.createElement(Composition, { id: "Esp32Still", component: Esp32Still, durationInFrames: 3, fps: 30, width: 1080, height: 1920 }));
