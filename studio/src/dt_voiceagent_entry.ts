import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { DtVoiceAgentVideo, DT_VOICE_AGENT_TOTAL } from "./dt_voice-agent/Video";
registerRoot(() => React.createElement(Composition, { id: "DtVoiceAgent", component: DtVoiceAgentVideo, durationInFrames: DT_VOICE_AGENT_TOTAL, fps: 30, width: 1080, height: 1920 }));
