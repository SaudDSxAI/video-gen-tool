import React from "react";
import { Composition } from "remotion";
import { TokenRace, TOTAL } from "./TokenRace";
import { RobotVideo, ROBOT_TOTAL } from "./robot/RobotVideo";
import { KitTest } from "./kit/KitTest";
import { NeuronVideo, NEURON_TOTAL } from "./neuron/NeuronVideo";
import { SelfDrivingVideo, SELFDRIVING_TOTAL } from "./selfdriving/SelfDrivingVideo";
import { ComputersVideo, COMPUTERS_TOTAL } from "./computers/ComputersVideo";
import { DroneVideo, DRONE_TOTAL } from "./drone/DroneVideo";
import { WeedBotVideo, WEEDBOT_TOTAL } from "./weedbot/WeedBotVideo";
import { McuVideo, MCU_TOTAL } from "./mcu/McuVideo";
import { GameAiVideo, GAMEAI_TOTAL } from "./gameai/GameAiVideo";
import { GameAi2Video, GAMEAI2_TOTAL } from "./gameai2/GameAi2Video";
import { DtAiEngineerVideo, DT_AI_ENGINEER_TOTAL } from "./dt_ai-engineer/DtAiEngineerVideo";
import { DtPromptFinetuneVideo, DT_PROMPT_FINETUNE_TOTAL } from "./dt_prompt-finetune/Video";
import { DtLlmFinetuningVideo, DT_LLM_FINETUNING_TOTAL } from "./dt_llm-finetuning/Video";
import { FdeVideo, FDE_TOTAL } from "./fde/Video";
import { CpuGpuVideo, CPUGPU_TOTAL } from "./cpugpu/Video";
import { DtRagVideo, DT_RAG_TOTAL } from "./dt_rag/Video";
import { DtVectorDbVideo, DT_VECTORDB_TOTAL } from "./dt_vectordb/Video";
import { FiberDroneVideo, FIBERDRONE_TOTAL } from "./fiberdrone/Video";
import { DtTransformerVideo, DT_TRANSFORMER_TOTAL } from "./dt_transformer/Video";
import { InductionVideo, INDUCTION_TOTAL } from "./induction/Video";
import { XfmrVideo, XFMR_TOTAL } from "./xfmr/Video";
import { DtAgent1Video, DT_AGENT1_TOTAL } from "./dt_agent1/Video";
import { DtArdP1V1BVideo, DT_ARD_P1V1B_TOTAL } from "./dt_ard_p1v1b/Video";
import { DtArdP1V2BVideo, DT_ARD_P1V2B_TOTAL } from "./dt_ard_p1v2b/Video";
import { DtArdP1V3Video, DT_ARD_P1V3_TOTAL } from "./dt_ard_p1v3/Video";
import { DtArdP1V4Video, DT_ARD_P1V4_TOTAL } from "./dt_ard_p1v4/Video";
import { DtArdP1V5Video, DT_ARD_P1V5_TOTAL } from "./dt_ard_p1v5/Video";
import { DtArdP1V6Video, DT_ARD_P1V6_TOTAL } from "./dt_ard_p1v6/Video";
import { DtArdP1V6RVideo, DT_ARD_P1V6R_TOTAL } from "./dt_ard_p1v6r/Video";
import { DtArdReelTinymlVideo, DT_ARD_REEL_TINYML_TOTAL } from "./dt_ard_reel_tinyml/Video";
import { DtArdReelPiVideo, DT_ARD_REEL_PI_TOTAL } from "./dt_ard_reel_pi/Video";
import { DtArdReelNpVideo, DT_ARD_REEL_NP_TOTAL } from "./dt_ard_reel_np/Video";
import { DtComputerVideo, DT_COMPUTER_TOTAL } from "./dt_computer/Video";
import { DtBpVideo, DT_BP_TOTAL } from "./dt_bp/Video";
import { DtMpVideo, DT_MP_TOTAL } from "./dt_mp/Video";
import { DtArdB1Video, DT_ARD_B1_TOTAL } from "./dt_ard_b1/Video";
import { DtArdReelPwmVideo, DT_ARD_REEL_PWM_TOTAL } from "./dt_ard_reel_pwm/Video";
import { DtArdReelClockVideo, DT_ARD_REEL_CLOCK_TOTAL } from "./dt_ard_reel_clock/Video";
import { DtArdReelAdcVideo, DT_ARD_REEL_ADC_TOTAL } from "./dt_ard_reel_adc/Video";
import { DtArdReelI2cVideo, DT_ARD_REEL_I2C_TOTAL } from "./dt_ard_reel_i2c/Video";
import { DtArdReelIntrVideo, DT_ARD_REEL_INTR_TOTAL } from "./dt_ard_reel_intr/Video";
import { DtArdB2Video, DT_ARD_B2_TOTAL } from "./dt_ard_b2/Video";
import { DtArdB3Video, DT_ARD_B3_TOTAL } from "./dt_ard_b3/Video";
import { SupUnsupVideo, SUPUNSUP_TOTAL } from "./supunsup/SupUnsupVideo";
import { DtMathVideo, DTMATH_TOTAL } from "./dt_math/Video";
import { RegressionMain, REG_TOTAL } from "./dt_regression/Main";
import { MlrMain, MLR_TOTAL } from "./dt_regression2/Main";
import { PolyMain, POLY_TOTAL } from "./dt_regression3/Main";
import { RidgeMain, RIDGE_TOTAL } from "./dt_regression4/Main";
import { LassoMain, LASSO_TOTAL } from "./dt_regression5/Main";
import { LogiMain, LOGI_TOTAL } from "./dt_regression6/Main";
import { DtMain, DT_TOTAL } from "./dt_regression7/Main";
import { RfMain, RF_TOTAL } from "./dt_regression8/Main";
import { CheatMain, CHEAT_TOTAL } from "./dt_regression9/Main";
import { RegressionFullMain, FULL_TOTAL } from "./dt_regression_full/Main";
import { Reg3Main, REG3_TOTAL } from "./dt_reg3/Main";
import { Reg4Main, REG4_TOTAL } from "./dt_reg4/Main";
import { Reg5Main, REG5_TOTAL } from "./dt_reg5/Main";
import { Reg6Main, REG6_TOTAL } from "./dt_reg6/Main";
import { Reg7Main, REG7_TOTAL } from "./dt_reg7/Main";

export const Root: React.FC = () => (
  <>
    <Composition id="TokenRace" component={TokenRace} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="RobotVideo" component={RobotVideo} durationInFrames={ROBOT_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="KitTest" component={KitTest} durationInFrames={150} fps={30} width={1080} height={1920} />
    <Composition id="NeuronVideo" component={NeuronVideo} durationInFrames={NEURON_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="SelfDrivingVideo" component={SelfDrivingVideo} durationInFrames={SELFDRIVING_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="ComputersVideo" component={ComputersVideo} durationInFrames={COMPUTERS_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DroneVideo" component={DroneVideo} durationInFrames={DRONE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="WeedBotVideo" component={WeedBotVideo} durationInFrames={WEEDBOT_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="SupUnsupVideo" component={SupUnsupVideo} durationInFrames={SUPUNSUP_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="GameAiVideo" component={GameAiVideo} durationInFrames={GAMEAI_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="GameAi2Video" component={GameAi2Video} durationInFrames={GAMEAI2_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtAiEngineer" component={DtAiEngineerVideo} durationInFrames={DT_AI_ENGINEER_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtPromptFinetune" component={DtPromptFinetuneVideo} durationInFrames={DT_PROMPT_FINETUNE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtLlmFinetuning" component={DtLlmFinetuningVideo} durationInFrames={DT_LLM_FINETUNING_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Fde" component={FdeVideo} durationInFrames={FDE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="CpuGpu" component={CpuGpuVideo} durationInFrames={CPUGPU_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRag" component={DtRagVideo} durationInFrames={DT_RAG_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtVectorDb" component={DtVectorDbVideo} durationInFrames={DT_VECTORDB_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="FiberDrone" component={FiberDroneVideo} durationInFrames={FIBERDRONE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtTransformer" component={DtTransformerVideo} durationInFrames={DT_TRANSFORMER_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Induction" component={InductionVideo} durationInFrames={INDUCTION_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Xfmr" component={XfmrVideo} durationInFrames={XFMR_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="McuVideo" component={McuVideo} durationInFrames={MCU_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtAgent1" component={DtAgent1Video} durationInFrames={DT_AGENT1_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V1B" component={DtArdP1V1BVideo} durationInFrames={DT_ARD_P1V1B_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V2B" component={DtArdP1V2BVideo} durationInFrames={DT_ARD_P1V2B_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V3" component={DtArdP1V3Video} durationInFrames={DT_ARD_P1V3_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V4" component={DtArdP1V4Video} durationInFrames={DT_ARD_P1V4_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V5" component={DtArdP1V5Video} durationInFrames={DT_ARD_P1V5_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V6" component={DtArdP1V6Video} durationInFrames={DT_ARD_P1V6_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdP1V6R" component={DtArdP1V6RVideo} durationInFrames={DT_ARD_P1V6R_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtArdReelTinyml" component={DtArdReelTinymlVideo} durationInFrames={DT_ARD_REEL_TINYML_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtArdReelPi" component={DtArdReelPiVideo} durationInFrames={DT_ARD_REEL_PI_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtArdReelNp" component={DtArdReelNpVideo} durationInFrames={DT_ARD_REEL_NP_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtComputer" component={DtComputerVideo} durationInFrames={DT_COMPUTER_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtBp" component={DtBpVideo} durationInFrames={DT_BP_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtMp" component={DtMpVideo} durationInFrames={DT_MP_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtArdB1" component={DtArdB1Video} durationInFrames={DT_ARD_B1_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdB2" component={DtArdB2Video} durationInFrames={DT_ARD_B2_TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="DtArdB3" component={DtArdB3Video} durationInFrames={DT_ARD_B3_TOTAL} fps={30} width={1920} height={1080} />
  <Composition id="DtArdReelPwm" component={DtArdReelPwmVideo} durationInFrames={DT_ARD_REEL_PWM_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtArdReelClock" component={DtArdReelClockVideo} durationInFrames={DT_ARD_REEL_CLOCK_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtArdReelAdc" component={DtArdReelAdcVideo} durationInFrames={DT_ARD_REEL_ADC_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtArdReelI2c" component={DtArdReelI2cVideo} durationInFrames={DT_ARD_REEL_I2C_TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="DtArdReelIntr" component={DtArdReelIntrVideo} durationInFrames={DT_ARD_REEL_INTR_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtMath" component={DtMathVideo} durationInFrames={DTMATH_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression" component={RegressionMain} durationInFrames={REG_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression2" component={MlrMain} durationInFrames={MLR_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression3" component={PolyMain} durationInFrames={POLY_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression4" component={RidgeMain} durationInFrames={RIDGE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression5" component={LassoMain} durationInFrames={LASSO_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression6" component={LogiMain} durationInFrames={LOGI_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression7" component={DtMain} durationInFrames={DT_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression8" component={RfMain} durationInFrames={RF_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegression9" component={CheatMain} durationInFrames={CHEAT_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtReg3" component={Reg3Main} durationInFrames={REG3_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtReg4" component={Reg4Main} durationInFrames={REG4_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtReg5" component={Reg5Main} durationInFrames={REG5_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtReg6" component={Reg6Main} durationInFrames={REG6_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtReg7" component={Reg7Main} durationInFrames={REG7_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="DtRegressionFull" component={RegressionFullMain} durationInFrames={FULL_TOTAL} fps={30} width={1080} height={1920} />
  </>
);
