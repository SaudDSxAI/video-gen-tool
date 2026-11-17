import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtTransformerVideo, DT_TRANSFORMER_TOTAL } from "./dt_transformer/Video";
registerRoot(() => React.createElement(Composition, { id: "DtTransformer", component: DtTransformerVideo, durationInFrames: DT_TRANSFORMER_TOTAL, fps: 30, width: 1080, height: 1920 }));
