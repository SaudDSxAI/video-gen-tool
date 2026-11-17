import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { Int3 } from "./ld_int3/Int3";
import { TOTAL, FPS, W, H } from "./ld_int3/common";
registerRoot(() => React.createElement(Composition, { id: "LdInt3", component: Int3, durationInFrames: TOTAL, fps: FPS, width: W, height: H }));
