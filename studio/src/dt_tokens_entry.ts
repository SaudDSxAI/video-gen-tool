import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { TokensMain, TOKENS_TOTAL } from "./dt_tokens/Main";
registerRoot(() => React.createElement(Composition, { id: "DtTokens", component: TokensMain, durationInFrames: TOKENS_TOTAL, fps: 30, width: 1080, height: 1920 }));
