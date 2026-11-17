import React from "react";
import { registerRoot, Composition } from "remotion";
import { CoterLogo, LOGO_TOTAL } from "./coter/Logo";
import { CoterVideoImages, CoterVideoIcons, VIDEO_TOTAL } from "./coter/Video";
const Root: React.FC = () =>
  React.createElement(React.Fragment, null,
    React.createElement(Composition, { id: "CoterLogo", component: CoterLogo, durationInFrames: LOGO_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "CoterVideoImages", component: CoterVideoImages, durationInFrames: VIDEO_TOTAL, fps: 30, width: 1080, height: 1920 }),
    React.createElement(Composition, { id: "CoterVideoIcons", component: CoterVideoIcons, durationInFrames: VIDEO_TOTAL, fps: 30, width: 1080, height: 1920 }));
registerRoot(Root);
