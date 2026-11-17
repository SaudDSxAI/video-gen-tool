import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { McpVideo, MCP_TOTAL } from "./mcp/Video";
registerRoot(() => React.createElement(Composition, { id: "McpExplained", component: McpVideo, durationInFrames: MCP_TOTAL, fps: 30, width: 1080, height: 1920 }));
