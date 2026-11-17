import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { RagMain, RAG_TOTAL } from "./dt_ragvdb/Main";
registerRoot(() => React.createElement(Composition, { id: "DtRagVdb", component: RagMain, durationInFrames: RAG_TOTAL, fps: 30, width: 1080, height: 1920 }));
