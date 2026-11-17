import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { LlmVideo, LLM_TOTAL } from "./dt_llm/Video";
registerRoot(() => React.createElement(Composition, { id: "DtLlm", component: LlmVideo, durationInFrames: LLM_TOTAL, fps: 30, width: 1080, height: 1920 }));
