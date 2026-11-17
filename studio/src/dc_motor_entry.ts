import { registerRoot, Composition } from "remotion";
import React from "react";
import { DcMotorVideo } from "./dc_motor/Reel";
import { NF } from "./dc_motor/tl";
registerRoot(() => React.createElement(Composition, { id: "DcMotorVideo", component: DcMotorVideo, durationInFrames: NF, fps: 30, width: 1080, height: 1920 }));
