// The end-to-end test video's entry (tools/e2e_test.py). Length = plan.json TOTAL (the voice the test builds).
import { registerRoot, Composition } from "remotion";
import React from "react";
import { E2ETest } from "./e2e_test/E2ETest";
import plan from "../public/e2e_test/plan.json";

registerRoot(() => React.createElement(Composition, {
  id: "E2ETest",
  component: E2ETest,
  durationInFrames: Math.ceil(plan.TOTAL * 30),
  fps: 30,
  width: 1080,
  height: 1920,
}));
