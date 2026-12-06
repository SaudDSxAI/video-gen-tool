import React from "react";
import { AbsoluteFill, Series, Audio, staticFile } from "remotion";
import { RegressionMain, REG_TOTAL } from "../dt_regression/Main";
import { MlrMain, MLR_TOTAL } from "../dt_regression2/Main";
import { PolyMain, POLY_TOTAL } from "../dt_regression3/Main";
import { RidgeMain, RIDGE_TOTAL } from "../dt_regression4/Main";
import { LassoMain, LASSO_TOTAL } from "../dt_regression5/Main";
import { LogiMain, LOGI_TOTAL } from "../dt_regression6/Main";
import { DtMain, DT_TOTAL } from "../dt_regression7/Main";
import { RfMain, RF_TOTAL } from "../dt_regression8/Main";
import { CheatMain, CHEAT_TOTAL } from "../dt_regression9/Main";

export const FULL_TOTAL =
  REG_TOTAL + MLR_TOTAL + POLY_TOTAL + RIDGE_TOTAL + LASSO_TOTAL + LOGI_TOTAL + DT_TOTAL + RF_TOTAL + CHEAT_TOTAL;

export const RegressionFullMain: React.FC = () => {
  return (
    <AbsoluteFill>
      <Audio src={staticFile("dt_regression/audio/voice_full.wav")} />
      <Series>
        <Series.Sequence durationInFrames={REG_TOTAL}><RegressionMain /></Series.Sequence>
        <Series.Sequence durationInFrames={MLR_TOTAL}><MlrMain /></Series.Sequence>
        <Series.Sequence durationInFrames={POLY_TOTAL}><PolyMain /></Series.Sequence>
        <Series.Sequence durationInFrames={RIDGE_TOTAL}><RidgeMain /></Series.Sequence>
        <Series.Sequence durationInFrames={LASSO_TOTAL}><LassoMain /></Series.Sequence>
        <Series.Sequence durationInFrames={LOGI_TOTAL}><LogiMain /></Series.Sequence>
        <Series.Sequence durationInFrames={DT_TOTAL}><DtMain /></Series.Sequence>
        <Series.Sequence durationInFrames={RF_TOTAL}><RfMain /></Series.Sequence>
        <Series.Sequence durationInFrames={CHEAT_TOTAL}><CheatMain /></Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
