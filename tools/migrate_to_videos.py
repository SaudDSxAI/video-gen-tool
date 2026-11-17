#!/usr/bin/env python3
"""
One-time move of every video's files into videos/ (20 Oct 2026). Safe to run again: files already moved are skipped.

  python3 tools/migrate_to_videos.py            dry run: prints every planned move, changes nothing
  python3 tools/migrate_to_videos.py --apply    does it, and logs every move to videos/_migration/log.jsonl

What it does
  1. renames flagship/ (the Remotion code project) to studio/ and leaves a `flagship` link to it for old commands
  2. one folder per video in videos/ (Arduino episodes inside videos/arduino-in-the-ai-era/), with video.json
  3. renders become <slug>_vNN.mp4 (upload-ready copies <slug>_vNN_publish.mp4), thumbnails/scripts/captions follow
  4. a video's Remotion assets (studio/public/<x>) move into videos/<video>/assets/remotion/<x>; studio/public/<x>
     becomes a link to them, so the Remotion code keeps working unchanged
  5. a video's app job results (backend/claude_jobs/out/<job>) move into videos/<video>/jobs/<job>, with a link back
  6. byte-identical copies are detected (sha256): only one copy is kept (the other is deleted with --delete-duplicates,
     otherwise parked in videos/_migration/duplicates/)
  7. videos made inside the app (backend/storage/local) get a folder too, as hard links (no extra disk space)
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
import sqlite3
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("video_library", ROOT / "backend/app/services/video_library.py")
lib = importlib.util.module_from_spec(_spec)
sys.modules["video_library"] = lib
_spec.loader.exec_module(lib)  # type: ignore[union-attr]

STUDIO = ROOT / "studio"
FLAG = ROOT / "flagship"
VIDEOS = lib.videos_root()
MIG = VIDEOS / "_migration"
JOBS_OUT = ROOT / "backend/claude_jobs/out"
JOBS_FILES = ROOT / "backend/claude_jobs/files"
APPLY = False
DELETE_DUPS = False
moves: list[dict] = []
problems: list[str] = []


# ------------------------------------------------------------------ the map
def V(slug, title, channel, *, playlist=None, episode=None, status="published", apps=(), aliases=(), entry="src/index.ts",
      comp=None, public=(), code=(), jobs=(), job_prefixes=(), versions=(), related=(), assets=(), work=(), notes=None):
    return dict(slug=slug, title=title, channel=channel, playlist=playlist, episode=episode, status=status, apps=list(apps),
                aliases=list(aliases), entry=entry, comp=comp, public=list(public), code=list(code), jobs=list(jobs),
                job_prefixes=list(job_prefixes), versions=list(versions), related=list(related), assets=list(assets),
                work=list(work), notes=notes)


S = "studio"             # paths below are relative to the project folder; studio/ = the old flagship/
F = "backend/claude_jobs/files"
O = "studio/out"
EG, SA = "Easy Go", "Saud Ahmad"
PL = "arduino-in-the-ai-era"
AS = "Arduino Series"

VIDEOS_MAP = [
    # ---------------- Easy Go
    V("how-a-robot-knows-where-its-body-is", "How does a robot know where its body is?", EG, apps=["1c10784e-f515-4733-89a1-bcef6e268351"],
      aliases=["robot", "RobotVideo"], comp="RobotVideo", code=["src/robot"], job_prefixes=["robot_", "import_robot_video"],
      versions=[(f"{F}/robot-video-v2.mp4", 2, None), (f"{S}/robot/robot-video-v3.mp4", 3, None), (f"{F}/robot-video-v3.mp4", 3, None)],
      assets=[(f"{F}/robot_voice.mp3", "voice")]),
    V("why-ai-has-neurons", 'Why AI has "neurons": the brain cell behind it', EG, apps=["8399f6af-bed6-41a5-be91-b10fbd21688e"],
      aliases=["neuron", "NeuronVideo"], comp="NeuronVideo", public=["neuron"], code=["src/neuron"],
      jobs=["a_neuron_voice", "b_neuron_real", "d_neuron_words", "import_neuron_v1"],
      versions=[(f"{S}/neuron/neuron-video-v1.mp4", 1, None), (f"{F}/neuron-video-v1.mp4", 1, None)],
      assets=[(f"{F}/neuron_voice.mp3", "voice")]),
    V("self-driving-car-mistakes", "What happens when a self-driving car makes a mistake?", EG, apps=["dd203869-163e-4cc1-bdc1-7aff396ff3fc"],
      aliases=["selfdriving", "SelfDrivingVideo"], comp="SelfDrivingVideo", public=["selfdriving"], code=["src/selfdriving"],
      job_prefixes=["sd_"], versions=[(f"{S}/selfdriving/selfdriving-video-v1.mp4", 1, None), (f"{F}/selfdriving-video-v1.mp4", 1, None)]),
    V("types-of-computers-chip-to-quantum", "Types of computers: from a tiny chip to a quantum machine", EG,
      apps=["225dcf98-b895-4444-b011-f73ce7c0df50", "1b76baa4-11fa-417e-a7e4-7c162cbabf14"], aliases=["computers", "ComputersVideo"],
      comp="ComputersVideo", public=["computers"], code=["src/computers"], job_prefixes=["cp_", "comp_"],
      versions=[(f"{F}/computers-video-v1.mp4", 1, None), (f"{S}/computers/computers-video-v2.mp4", 2, None), (f"{F}/computers-video-v2.mp4", 2, None)]),
    V("how-farm-drones-spray-a-field", "How farm drones spray a whole field", EG, apps=["97b9474b-868b-49fd-9c67-a5b705c2c430"],
      aliases=["drone", "DroneVideo"], comp="DroneVideo", public=["drone"], code=["src/drone"], job_prefixes=["dr_"],
      versions=[(f"{S}/drone/drone-video-v1.mp4", 1, None), (f"{F}/drone-video-v1.mp4", 1, None)]),
    V("solar-weed-spraying-robot-concept", "Concept: A Solar Robot That Aims Tiny Sprays at Weeds", EG, apps=["c8eba8ae-4a05-41a4-822e-9da7c3f068c2"],
      aliases=["weedbot", "WeedBotVideo"], comp="WeedBotVideo", code=["src/weedbot"], job_prefixes=["wb_"],
      versions=[(f"{S}/weedbot/weedbot_final.mp4", 1, None), (f"{F}/weedbot-video-v1.mp4", 1, None)],
      related=[(f"{S}/weedbot/thumbnail_MAIN.png", 1, "thumbnail")],
      assets=[(f"{S}/weedbot/script.txt", ""), (f"{S}/weedbot/thumbnail_A_best.png", "thumbnails"), (f"{S}/weedbot/thumbnail_BACKUP.png", "thumbnails"),
              (f"{F}/wb_voice.mp3", "voice")],
      notes="Remotion assets stay in studio/public/weedbot because studio/public/weedbot/sfx is the shared sound library."),
    V("supervised-vs-unsupervised-learning", "Supervised vs Unsupervised Learning in 30 Seconds", EG, apps=["9a203dad-e802-4d34-8974-549742738ec1"],
      aliases=["supunsup", "SupUnsupVideo"], comp="SupUnsupVideo", public=["supunsup"], code=["src/supunsup"], job_prefixes=["su_"],
      versions=[(f"{S}/supunsup/supunsup_reel.mp4", 1, None), (f"{F}/supunsup-reel-v1.mp4", 1, None)],
      related=[(f"{S}/supunsup/supunsup_thumbnail.png", 1, "thumbnail")], assets=[(f"{F}/su_voice.mp3", "voice")],
      work=[f"{S}/supunsup/_to_delete"]),
    V("which-microcontroller-should-you-choose", "Which Microcontroller Should You Choose? Arduino vs ESP32 vs Pico 2 vs STM32", EG,
      apps=["3ae82f21-90e6-43a3-9be6-8529866b4405"], aliases=["mcu", "McuVideo"], comp="McuVideo", public=["mcu"], code=["src/mcu"],
      job_prefixes=["mcu_"], versions=[(f"{S}/mcu/mcu_final.mp4", 1, None), (f"{F}/mcu-video-v1.mp4", 1, None)],
      related=[(f"{S}/mcu/mcu_thumbnail.png", 1, "thumbnail"), (f"{S}/mcu/mcu_captions.srt", 1, "captions"), (f"{S}/mcu/script.txt", 1, "script")],
      assets=[(f"{S}/mcu/mcu_thumbnail_1080.png", "thumbnails"), (f"{S}/mcu/mcu_voice_job.json", ""), (f"{F}/mcu_voice.mp3", "voice"),
              (f"{F}/mcu_voice2.mp3", "voice")],
      work=[f"{S}/mcu/qa_sheet.jpg", f"{S}/mcu/align.py", f"{S}/mcu/build_voice.py"]),
    V("pubg-ai-teammate-game-developers-not-sure", "PUBG Now Has an AI Teammate. Game Developers Aren't Sure.", EG,
      apps=["0ebcd8d5-05d9-4ca1-9a05-7fa72074d79e"], aliases=["gameai", "GameAiVideo"], comp="GameAiVideo", public=["gameai"], code=["src/gameai"],
      job_prefixes=["gameai_"], versions=[(f"{S}/gameai/gameai_final.mp4", 1, None), (f"{F}/gameai-video-v1.mp4", 1, None)],
      related=[(f"{S}/gameai/gameai_captions.srt", 1, "captions"), (f"{S}/gameai/script.txt", 1, "script")],
      assets=[(f"{S}/gameai/gameai_images_job.json", ""), (f"{S}/gameai/gameai_voice_job.json", ""), (f"{F}/gameai_voice.mp3", "voice")],
      work=[f"{S}/gameai/qa_sheet.jpg", f"{S}/gameai/align.py", f"{S}/gameai/build_voice.py"]),
    V("pubg-ai-teammate-future-of-gaming", "What If Your Game Teammate Was AI? PUBG's AI Ally and the Future of Gaming", EG,
      apps=["da1b7c4b-093a-47b4-9719-b711e8de42ea"], aliases=["gameai2", "GameAi2Video"], comp="GameAi2Video", public=["gameai2"], code=["src/gameai2"],
      job_prefixes=["gameai2_"], versions=[(f"{S}/gameai2/gameai2_final.mp4", 1, None), (f"{F}/gameai2-video-v1.mp4", 1, None)],
      related=[(f"{S}/gameai2/gameai2_thumbnail.png", 1, "thumbnail"), (f"{S}/gameai2/gameai2_captions.srt", 1, "captions"),
               (f"{S}/gameai2/script.txt", 1, "script")],
      assets=[(f"{S}/gameai2/images_job.json", ""), (f"{S}/gameai2/images_job_m.json", ""), (f"{S}/gameai2/voice_job.json", ""),
              (f"{F}/gameai2_voice.mp3", "voice")],
      work=[f"{S}/gameai2/qa_sheet.jpg", f"{S}/gameai2/img_sheet.jpg", f"{S}/gameai2/align.py", f"{S}/gameai2/build_voice.py"]),
    V("fde-the-ai-job-up-1000-percent", "FDE: The AI Job Up Over 1,000% This Year", EG, apps=["f4fd4cfb-e586-441e-b387-f632464c3d83"],
      aliases=["fde", "Fde"], comp="Fde", public=["fde"], code=["src/fde"], job_prefixes=["fde_", "easygo_fde_test_"],
      versions=[(f"{O}/fde.mp4", 1, None), (f"{S}/fde/fde_final.mp4", 1, "publish"), (f"{F}/fde_final.mp4", 1, "publish")],
      related=[(f"{S}/fde/fde_captions.srt", 1, "captions"), (f"{S}/fde/script.txt", 1, "script")],
      assets=[(f"{S}/fde/images_job.json", ""), (f"{S}/fde/voice_job.json", ""), (f"{S}/fde/timing.json", ""), (f"{S}/fde/words.json", ""),
              (f"{F}/fde_voice.mp3", "voice")], work=[f"{S}/fde/_transfer"]),
    V("cpu-vs-gpu", "CPU vs GPU: A Few Geniuses vs a Huge Team", EG, apps=["d6de4212-7798-495a-b6ff-41b2de652e74"],
      aliases=["cpugpu", "CpuGpu"], comp="CpuGpu", public=["cpugpu"], code=["src/cpugpu"], job_prefixes=["cpugpu_"],
      versions=[(f"{O}/cpugpu.mp4", 1, None), (f"{S}/cpugpu/cpugpu_final.mp4", 1, "publish"), (f"{F}/cpugpu_final.mp4", 1, "publish")],
      related=[(f"{S}/cpugpu/cpugpu_captions.srt", 1, "captions"), (f"{S}/cpugpu/script.txt", 1, "script")],
      assets=[(f"{S}/cpugpu/images_job.json", ""), (f"{S}/cpugpu/voice_job.json", ""), (f"{S}/cpugpu/timing.json", ""),
              (f"{S}/cpugpu/words.json", ""), (f"{F}/cpugpu_voice.mp3", "voice")], work=[f"{S}/cpugpu/_transfer"]),
    V("fiber-optic-drones-beat-jamming", "Fiber-Optic Drones: Why a Hair-Thin Cable Beats Jamming", EG, apps=["63f6cd95-2cea-4906-a6d7-5744b68e886d"],
      aliases=["fiberdrone", "FiberDrone"], entry="src/fiberdrone_entry.ts", comp="FiberDrone", public=["fiberdrone"],
      code=["src/fiberdrone", "src/fiberdrone_entry.ts"], job_prefixes=["fiberdrone_"],
      versions=[(f"{O}/fiberdrone.mp4", 1, None), (f"{S}/fiberdrone/fiberdrone_final.mp4", 1, "publish"), (f"{F}/fiberdrone_final.mp4", 1, "publish")],
      work=[f"{O}/fd_r.wav", f"{S}/fiberdrone_pack.tgz"]),
    V("how-electricity-is-made-faradays-law", "How Is Electricity Made? Faraday's Law Explained Simply", EG,
      apps=["57d8fc80-d160-48f4-b6f4-aa2ef410c914"], aliases=["induction", "Induction"], entry="src/induction_entry.ts", comp="Induction",
      public=["induction"], code=["src/induction", "src/induction_entry.ts"], job_prefixes=["induction_"],
      versions=[(f"{O}/induction_final.mp4", 1, "publish")], related=[(f"{S}/induction/script.txt", 1, "script")],
      assets=[(f"{S}/induction/FACT_CHECK.md", ""), (f"{S}/induction/script_draft.txt", ""), (f"{S}/induction/voice_job.json", "")]),
    V("how-a-transformer-works-step-up-step-down", "How Does a Transformer Work? Step-Up and Step-Down Explained", EG,
      apps=["ec5d2e99-4d25-402c-8cf8-2fdfe3d1e486"], aliases=["xfmr", "Xfmr"], entry="src/xfmr_entry.ts", comp="Xfmr", public=["xfmr"],
      code=["src/xfmr", "src/xfmr_entry.ts"], job_prefixes=["xfmr_"], versions=[(f"{O}/xfmr.mp4", 1, None)],
      related=[(f"{S}/xfmr/script_v3.txt", 1, "script")],
      assets=[(f"{S}/xfmr/FACT_CHECK.md", ""), (f"{S}/xfmr/script.txt", ""), (f"{S}/xfmr/script_draft.txt", ""), (f"{S}/xfmr/script_v2.txt", ""),
              (f"{S}/xfmr/voice_job.json", "")]),
    V("inverter-why-cheap-inverters-fake-the-sine-wave", "Inverter: Why Cheap Inverters Fake the Sine Wave", EG, status="ready",
      aliases=["inverter", "Inverter", "invtest"], entry="src/inverter_entry.ts", comp="Inverter", public=["inverter"],
      code=["src/inverter", "src/inverter_entry.ts"], job_prefixes=["inverter_", "invtest_"],
      versions=[(f"{O}/inverter.mp4", 1, None), (f"{O}/inverter_final.mp4", 1, "publish")],
      related=[(f"{S}/inverter/script_v5.txt", 1, "script")],
      assets=[(f"{S}/inverter/{n}", "") for n in ("build_voice.py", "captions_lines.json", "timing.json", "voice.wav", "voice_job.json",
                                                  "voice_preview.mp3", "words.json")]
             + [(f"{S}/inverter/voice_charlie_old", ""), (f"{S}/inverter/vtest", ""), (f"{F}/inverter_voice.mp3", "voice")],
      work=[f"{O}/_inv_qa.jpg", f"{S}/_transfer/inverter_code.tgz"],
      notes="Title for YouTube chosen by Saud: Your Inverter Is Faking Wall Power"),
    V("what-is-a-relay", "What Is a Relay?", EG, status="ready", aliases=["relay", "Relay"], entry="src/relay_entry.ts", comp="Relay",
      public=["relay"], code=["src/relay", "src/relay_entry.ts"], job_prefixes=["relay_"], versions=[(f"{O}/relay.mp4", 1, None)],
      related=[(f"{S}/relay/script_v1.txt", 1, "script")],
      assets=[(f"{S}/relay/{n}", "") for n in ("FACT_CHECK.md", "build_voice.py", "captions_lines.json", "pics_job.json", "pics_test_job.json",
                                               "timing.json", "voice.wav", "voice24.wav", "voice_job.json")],
      work=[f"{S}/_transfer/relay_code.tgz", f"{S}/_transfer/relay_small"]),
    V("brain-vs-ai", "Brain vs AI", EG, status="draft", aliases=["brain", "brain-vs-ai"], comp=None, public=["brain-vs-ai"],
      code=["src/brain"], jobs=["brain-voice", "brainpics", "brainvoice", "import-brain-video"],
      notes="Early test video (assets only; no render was found)."),
    # ---------------- Saud Ahmad
    V("what-ai-engineers-actually-do", "What AI Engineers Actually Do (Beyond ChatGPT)", SA, apps=["6fea616b-85c4-42dd-ba46-95ef0c2ef54f"],
      aliases=["dt_ai-engineer", "ai-engineer", "DtAiEngineer"], comp="DtAiEngineer", public=["dt_ai-engineer"], code=["src/dt_ai-engineer"],
      job_prefixes=["dt_ai-engineer_"],
      versions=[(f"{O}/dt_ai-engineer.mp4", 1, None), (f"{S}/dt/ai-engineer/dt_ai-engineer_final.mp4", 1, "publish"),
                (f"{F}/dt_ai-engineer_final.mp4", 1, "publish")],
      related=[(f"{S}/dt/ai-engineer/dt_ai-engineer_thumbnail.png", 1, "thumbnail"), (f"{S}/dt/ai-engineer/dt_ai-engineer_captions.srt", 1, "captions")],
      assets=[(f"{S}/dt/ai-engineer", "")] + [(f"{F}/dt_ai-engineer_voice{s}.mp3", "voice") for s in ("", "2", "3", "4")]),
    V("prompting-vs-fine-tuning", "Prompting vs Fine-Tuning in 40 Seconds", SA, apps=["9136c027-a170-4dee-b998-056c00a7f697"],
      aliases=["dt_prompt-finetune", "prompt-finetune", "DtPromptFinetune"], comp="DtPromptFinetune", public=["dt_prompt-finetune"],
      code=["src/dt_prompt-finetune"], job_prefixes=["dt_prompt-finetune_"],
      versions=[(f"{O}/dt_prompt-finetune.mp4", 1, None), (f"{S}/dt/prompt-finetune/dt_prompt-finetune_final.mp4", 1, "publish"),
                (f"{F}/dt_prompt-finetune_final.mp4", 1, "publish")],
      related=[(f"{S}/dt/prompt-finetune/dt_prompt-finetune_thumbnail.png", 1, "thumbnail"),
               (f"{S}/dt/prompt-finetune/dt_prompt-finetune_captions.srt", 1, "captions"), (f"{S}/dt/prompt-finetune/script.txt", 1, "script")],
      assets=[(f"{S}/dt/prompt-finetune", ""), (f"{F}/dt_prompt-finetune_voice.mp3", "voice")]),
    V("four-ways-to-fine-tune-an-llm", "4 Ways to Fine-Tune an LLM in 40 Seconds", SA,
      apps=["31ad206e-e0ee-43c2-b3fb-6d3109d60d01", "4c743de7-b583-4964-8443-01cb2f3463a3"],
      aliases=["dt_llm-finetuning", "llm-finetuning", "DtLlmFinetuning"], comp="DtLlmFinetuning", public=["dt_llm-finetuning"],
      code=["src/dt_llm-finetuning"], job_prefixes=["dt_llm-finetuning_"],
      versions=[(f"{S}/dt/llm-finetuning/dt_llm-finetuning_final.mp4", 1, None), (f"{F}/dt_llm-finetuning_final.mp4", 1, None),
                (f"{O}/dt_llm-finetuning_v2.mp4", 2, None), (f"{S}/dt/llm-finetuning/dt_llm-finetuning_final_v2.mp4", 2, None),
                (f"{F}/dt_llm-finetuning_v2.mp4", 2, None)],
      related=[(f"{S}/dt/llm-finetuning/_captions.srt", 2, "captions"), (f"{S}/dt/llm-finetuning/script.txt", 2, "script")],
      assets=[(f"{S}/dt/llm-finetuning", ""), (f"{F}/dt_llm-finetuning_voice.mp3", "voice")]),
    V("what-is-an-ai-agent", "What Is an AI Agent? (Explained Simply)", SA, apps=["aff106f5-1cdc-42ed-acdc-3db51e0b220e"],
      aliases=["dt_agent1", "agent1", "DtAgent1"], comp="DtAgent1", public=["dt_agent1"], code=["src/dt_agent1"], job_prefixes=["dt_agent1_"],
      versions=[(f"{O}/dt_agent1.mp4", 1, None), (f"{O}/dt_agent1_final.mp4", 1, "publish"), (f"{F}/dt_agent1_final.mp4", 1, "publish")],
      related=[(f"{O}/dt_agent1.srt", 1, "captions"), (f"{S}/dt/agent1/script.txt", 1, "script")],
      assets=[(f"{S}/dt/agent1", ""), (f"{F}/dt_agent1_voice.mp3", "voice"), (f"{F}/dt_agent1_voice2.mp3", "voice")],
      work=[f"{O}/dt_agent1_qa_sheet.png"]),
    V("types-of-rag-explained", "Types of RAG Explained: From Basic to Agentic AI", SA, apps=["b5ce5117-728d-4931-9dec-ab5873160b2f"],
      aliases=["dt_rag", "rag", "DtRag"], comp="DtRag", public=["dt_rag"], code=["src/dt_rag"], job_prefixes=["dt_rag_"],
      versions=[(f"{O}/dt_rag.mp4", 1, None), (f"{S}/dt/rag/dt_rag_final.mp4", 1, "publish"), (f"{F}/dt_rag_final.mp4", 1, "publish")],
      related=[(f"{S}/dt/rag/_captions.srt", 1, "captions"), (f"{S}/dt/rag/script.txt", 1, "script")],
      assets=[(f"{S}/dt/rag", ""), (f"{F}/dt_rag_voice.mp3", "voice")]),
    V("what-is-a-vector-database", "What Is a Vector Database? (Explained in 45 Seconds)", SA, apps=["e4dd01ee-e76b-454c-a084-6ac7b09cc712"],
      aliases=["dt_vectordb", "vectordb", "DtVectorDb"], comp="DtVectorDb", public=["dt_vectordb"], code=["src/dt_vectordb"],
      job_prefixes=["dt_vectordb_"],
      versions=[(f"{O}/dt_vectordb.mp4", 1, None), (f"{S}/dt/vectordb/dt_vectordb_final.mp4", 1, "publish"), (f"{F}/dt_vectordb_final.mp4", 1, "publish")],
      related=[(f"{S}/dt/vectordb/_captions.srt", 1, "captions"), (f"{S}/dt/vectordb/script.txt", 1, "script")],
      assets=[(f"{S}/dt/vectordb", "")]),
    V("what-is-a-transformer-how-it-leads-to-llms", "What Is a Transformer? (how it leads to LLMs)", SA, status="ready",
      aliases=["dt_transformer", "transformer", "DtTransformer"], entry="src/dt_transformer_entry.ts", comp="DtTransformer",
      public=["dt_transformer"], code=["src/dt_transformer", "src/dt_transformer_entry.ts"], job_prefixes=["dt_transformer_"],
      versions=[(f"{O}/dt_transformer.mp4", 1, None), (f"{O}/dt_transformer_final.mp4", 1, "publish")],
      related=[(f"{O}/dt_transformer.srt", 1, "captions"), (f"{S}/dt/transformer/script.txt", 1, "script")],
      assets=[(f"{S}/dt/transformer", ""), (f"{F}/dt_transformer_check.mp3", "voice")]),
    V("do-you-really-need-math-for-ai", "Do You Really Need Math for AI?", SA, apps=["d8ab0e96-2b6d-4956-b8e8-09d25e7793db"],
      aliases=["dt_math", "math", "DtMath"], entry="src/dt_math_entry.ts", comp="DtMath", public=["dt_math"],
      code=["src/dt_math", "src/dt_math_entry.ts"], job_prefixes=["dt_math_"], versions=[(f"{O}/dt_math_final.mp4", 1, "publish")],
      related=[(f"{S}/dt/math/script.txt", 1, "script")], assets=[(f"{S}/dt/math", "")]),
    V("can-ai-give-you-a-truly-unique-idea", "Can AI Give You a Truly Unique Idea?", SA, status="ready",
      aliases=["dt_ideas", "ideas", "DtIdeas"], entry="src/dt_ideas_entry.ts", comp="DtIdeas", public=["dt_ideas"],
      code=["src/dt_ideas", "src/dt_ideas_entry.ts"], job_prefixes=["dt_ideas_"],
      versions=[(f"{O}/dt_ideas_v1_raw.mp4", 1, None), (f"{O}/dt_ideas_v1_final.mp4", 1, "publish"), (f"{O}/dt_ideas.mp4", 2, None),
                (f"{O}/dt_ideas_final.mp4", 2, "publish")],
      assets=[(f"{S}/dt/ideas", ""), (f"{F}/dt_ideas_voice.mp3", "voice"), (f"{F}/dt_ideas_voice2.mp3", "voice")]),
    V("how-ai-draws-a-picture-diffusion", "How AI Draws a Picture: Diffusion Explained", SA, status="ready",
      aliases=["dt_diffusion", "diffusion", "DtDiffusion"], entry="src/dt_diffusion_entry.ts", comp="DtDiffusion", public=["dt_diffusion"],
      code=["src/dt_diffusion", "src/dt_diffusion_entry.ts"], job_prefixes=["dt_diffusion_"],
      versions=[(f"{O}/dt_diffusion.mp4", 1, None), (f"{O}/dt_diffusion_final.mp4", 1, "publish"), (f"{O}/dt_diffusion_v2.mp4", 2, None)],
      related=[(f"{S}/dt/diffusion/script_v1.txt", 1, "script"), (f"{S}/dt/diffusion/script_v2.txt", 2, "script")],
      assets=[(f"{S}/dt/diffusion", ""), (f"{F}/dt_diffusion_voice.mp3", "voice")],
      work=[f"{S}/_transfer/diff_code.tgz", f"{S}/_transfer/diff_code2.tgz"],
      notes="v1 (190.8 s) was posted as a normal video; v2 (176.6 s) is the Shorts version. YouTube title: How AI Turns a Sentence Into a Picture"),
    V("build-an-llm-from-scratch", "Build an LLM From Scratch in Under 3 Minutes", SA, status="draft",
      aliases=["dt_llm", "llm", "DtLlm"], entry="src/dt_llm_entry.ts", comp="DtLlm", public=["dt_llm"], code=["src/dt_llm", "src/dt_llm_entry.ts"],
      job_prefixes=["dt_llm_"], assets=[(f"{S}/dt/llm", "")]),
    V("ai-engineer-skills", "What Skills Does an AI Engineer Need?", SA, status="abandoned", aliases=["dt_skills", "skills"],
      job_prefixes=["dt_skills_"], assets=[(f"{S}/dt/skills", "")], notes="Abandoned topic (17 Oct 2026)."),
]

ARDUINO = dict(title="Arduino in the AI Era", channel=SA, description="Arduino course for the Saud Ahmad channel (LearnDigit brand).",
               assets=[("Arduino Boards", "board-photos"), ("board photos", "board-screenshots"), ("datasheets", "datasheets"),
                       ("ABX00162-datasheet.pdf", "datasheets"), (f"{S}/dt/ds_txt", "datasheets-text"),
                       (f"{S}/dt/ard_basics_script_v1.json", "scripts")]
               + [(f"{S}/dt/{n}", "docs") for n in ("ARDUINO_PART1_PLAN.md", "ARDUINO_BOARDS_FACTS.md", "ARDUINO_DATA.md", "CHIPS_COURSE_MAP.md",
                                                     "MCU_COURSE_GAPS.md", "RESEARCH_GAPS.md", "ARDUINO_P1V4_SCRIPT.md", "ARDUINO_P1V4_FACT_CHECK.md")]
               + [(f"{F}/dt_ard_basics_voice_v1.mp3", "voice")],
               work=[f"{O}/qa_ard", f"{O}/qa_ard2"],
               jobs=["dt_ard_basics_imgs_p1", "dt_ard_basics_imgs_p1.tar", "dt_ard_basics_imgs_p2", "dt_ard_basics_imgs_p2.tar",
                     "dt_ard_basics_imgs_p3", "dt_ard_basics_imgs_p3.tar", "dt_ard_basics_parts_v1", "dt_ard_basics_transcribe_v1",
                     "dt_ard_basics_voice_v1", "dt_ard_basics_voice_v1.tar", "dt_ard2_music_a", "dt_ard2_music_b", "dt_ard2_music_c",
                     "dt_ard_fm1", "dt_ard_fm2", "dt_ard_inv", "dt_ard_inv2", "dt_ard_sounds"])


def EP(n, slug, title, src, comp, **kw):
    kw["aliases"] = [src, f"dt_ard_{src}", comp] + list(kw.get("aliases", []))
    kw["job_prefixes"] = [f"dt_ard_{src}_"] + list(kw.get("job_prefixes", []))
    return V(f"ep{n:02d}-{slug}" if n else slug, title, SA, playlist=PL, episode=n or None, comp=comp, public=[f"dt_ard_{src}"],
             code=[f"src/dt_ard_{src}"], **kw)


VIDEOS_MAP += [
    EP(1, "what-is-arduino", "What Is Arduino? History and the Qualcomm Deal Explained", "p1v1b", "DtArdP1V1B",
       apps=["97a3a386-e681-47f2-9c08-5ded390c65fe", "a0a1fe4f-ffd2-4b6e-b23a-e18d8ecc51ab"], aliases=["p1v1", "dt_ard_p1v1"],
       job_prefixes=["dt_ard_p1v1_"],
       versions=[(f"{F}/dt_ard_p1v1_final.mp4", 1, "publish"), (f"{O}/dt_ard_p1v1b_norm.mp4", 2, "publish"), (f"{AS}/Video 1.mp4", 2, "publish")],
       related=[(f"{AS}/Thumbnails/EP1 thumbnail.png", 2, "thumbnail"), (f"{S}/dt/ARDUINO_P1V1_SCRIPT.md", 1, "script")],
       assets=[(f"{S}/dt/ard_p1v1", "v1"), (f"{S}/dt/ard_p1v1_v2", "v2"), (f"{S}/dt/ARDUINO_P1V1_FACT_CHECK.md", "docs"),
               (f"{S}/dt/ARDUINO_P1V1_OPENING_DRAFT.md", "docs")]
              + [(f"{F}/dt_ard_p1v1_voice{s}.mp3", "voice") for s in ("", "_v4", "_v5")],
       work=[f"{O}/qa_p1v1b_sheet.png", f"{S}/p1v1b_src.tgz", f"{S}/p1v1b_src2.tgz"]),
    EP(2, "inside-the-chip", "Inside the Chip: Speed, Bits and Memory (Arduino Basics 1)", "b1", "DtArdB1", aliases=["basics_p1", "dt_ard_basics_p1"],
       job_prefixes=["dt_ard_basics_p1_"],
       versions=[(f"{O}/dt_ard_b1.mp4", 1, None), (f"{AS}/Basics Part 1.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP2 thumbnail.png", 1, "thumbnail")], assets=[(f"{F}/dt_ard_basics_p1_voice_v1.mp3", "voice")],
       work=[f"{O}/qa_b1_sheet.png"]),
    EP(3, "pins-decoded", "Pins Decoded: PWM, ADC, I2C and Power (Arduino Basics 2)", "b2", "DtArdB2", aliases=["basics_p2", "dt_ard_basics_p2"],
       job_prefixes=["dt_ard_basics_p2_"],
       versions=[(f"{O}/dt_ard_b2.mp4", 1, None), (f"{AS}/Basics Part 2.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP3 thumbnail.png", 1, "thumbnail")], assets=[(f"{F}/dt_ard_basics_p2_voice_v1.mp3", "voice")],
       work=[f"{O}/qa_b2_sheet.png"]),
    EP(4, "ai-on-a-board", "AI on a Board? TinyML and How to Choose Yours (Arduino Basics 3)", "b3", "DtArdB3",
       aliases=["basics_p3", "dt_ard_basics_p3"], job_prefixes=["dt_ard_basics_p3_"],
       versions=[(f"{O}/dt_ard_b3.mp4", 1, None), (f"{AS}/Basics Part 3.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP4 thumbnail.png", 1, "thumbnail")], assets=[(f"{F}/dt_ard_basics_p3_voice_v1.mp3", "voice")],
       work=[f"{O}/qa_b3_sheet.png"]),
    EP(5, "every-arduino-board-compared", "17 Arduino Boards: One Simple Guide (Every Board Compared)", "p1v2b", "DtArdP1V2B",
       aliases=["p1v2", "dt_ard_p1v2"], job_prefixes=["dt_ard_p1v2_"],
       versions=[(f"{O}/dt_ard_p1v2b.mp4", 1, None), (f"{O}/dt_ard_p1v2b_norm.mp4", 1, "publish"), (f"{AS}/Video 2.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP5 thumbnail.png", 1, "thumbnail"), (f"{S}/dt/ARDUINO_P1V2_SCRIPT.md", 1, "script")],
       assets=[(f"{S}/dt/ard_p1v2", "v1"), (f"{S}/dt/ard_p1v2_v3", "v3"), (f"{S}/dt/ard_p1v2_script_lines_v3.json", "scripts")]
              + [(f"{S}/dt/{n}", "docs") for n in ("ARDUINO_P1V2_FACT_CHECK.md", "ARDUINO_P1V2_OVERVIEW_SCRIPT_V1.md", "ARDUINO_P1V2_SCRIPT_V1_2_CHANGES.md")]
              + [(f"{F}/dt_ard_p1v2_{s}.mp3", "voice") for s in ("p28_check", "voice", "voice_v3", "voice_v4", "voice_v5", "voice_v6")],
       work=[f"{O}/qa_p1v2b_sheet.png", f"{S}/p1v2b_src.tgz", f"{S}/p1v2b_src2.tgz", f"{S}/p1v2b_src3.tgz"]),
    EP(6, "arduino-uno-r3", "Start Here: Arduino UNO R3", "p1v3", "DtArdP1V3",
       versions=[(f"{O}/dt_ard_p1v3.mp4", 1, None), (f"{O}/dt_ard_p1v3_norm.mp4", 1, "publish"), (f"{O}/dt_ard_p1v3b.mp4", 2, None),
                 (f"{AS}/Video 3 - UNO R3.mp4", 2, "publish")],
       related=[(f"{AS}/Thumbnails/EP6 thumbnail.png", 2, "thumbnail")],
       assets=[(f"{S}/dt/ard_p1v3_unor3_script_v1.json", "scripts")] + [(f"{F}/dt_ard_p1v3_voice_v{i}.mp3", "voice") for i in (1, 2, 3)],
       work=[f"{O}/qa_p1v3_sheet.png"]),
    EP(7, "arduino-nano", "Tiny but Mighty: Arduino Nano", "p1v4", "DtArdP1V4",
       versions=[(f"{O}/dt_ard_p1v4.mp4", 1, None), (f"{AS}/Video 4 - Nano.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP7 thumbnail.png", 1, "thumbnail")],
       assets=[(f"{S}/dt/ard_p1v4_nano_script_v1.json", "scripts"), (f"{S}/dt/ard_p1v4_nano_script_v2.json", "scripts")]
              + [(f"{F}/dt_ard_p1v4_voice_v{i}.mp3", "voice") for i in (1, 2, 3)]),
    EP(8, "arduino-mega-2560", "54 Pins! Arduino Mega 2560", "p1v5", "DtArdP1V5",
       versions=[(f"{O}/dt_ard_p1v5.mp4", 1, None), (f"{AS}/Video 5 - Mega.mp4", 1, "publish")],
       related=[(f"{AS}/Thumbnails/EP8 thumbnail.png", 1, "thumbnail")],
       assets=[(f"{S}/dt/ard_p1v5_mega_script_v1.json", "scripts"), (f"{F}/dt_ard_p1v5_voice_v1.mp3", "voice")]),
    EP(0, "reel-clock-speed", "Reel: Clock Speed", "reel_clock", "DtArdReelClock",
       versions=[(f"{O}/dt_ard_reel_clock.mp4", 1, None), (f"{AS}/Reels/Reel - Clock Speed.mp4", 1, "publish")],
       assets=[(f"{F}/dt_ard_reel_clock_voice_v1.mp3", "voice")]),
    EP(0, "reel-pwm", "Reel: PWM", "reel_pwm", "DtArdReelPwm",
       versions=[(f"{O}/dt_ard_reel_pwm.mp4", 1, None), (f"{AS}/Reels/Reel - PWM.mp4", 1, "publish")],
       assets=[(f"{F}/dt_ard_reel_pwm_voice_v3.mp3", "voice")]),
    EP(0, "reel-adc", "Reel: ADC", "reel_adc", "DtArdReelAdc", status="ready", versions=[(f"{O}/dt_ard_reel_adc.mp4", 1, None)],
       assets=[(f"{F}/dt_ard_reel_adc_voice_v1.mp3", "voice")]),
]

# channel-level files (not one video) -> studio/channels/<channel>/
CHANNEL_FILES = [(f"{S}/dt/{n}", "studio/channels/saud-ahmad/") for n in ("NOTES.md", "INSTRUCTIONS.md", "STYLE.md", "TOPIC_MAP.md", "voice_test")]
CHANNEL_JOBS = {"studio/channels/saud-ahmad/jobs": ["dt_voice_test", "dt_voice_test2", "eleven_test", "eleven_test2", "eleven_test3", "eleven_test4",
                                                     "eleven_test5", "eleven_test_WRONG_openai", "eleven_test_failed_key", "eleven_test_failed_key2"]}


# ------------------------------------------------------------------ helpers
def rel(p: Path) -> str:
    try:
        return p.relative_to(ROOT).as_posix()
    except ValueError:
        return str(p)


def sha(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(4 << 20), b""):
            h.update(b)
    return h.hexdigest()


def same(a: Path, b: Path) -> bool:
    if a.is_dir() or b.is_dir():
        return False
    if a.stat().st_size != b.stat().st_size:
        return False
    return os.path.samefile(a, b) or sha(a) == sha(b)


def log(op: str, src: Path | None, dst: Path | None, **kw) -> None:
    row = {"at": time.strftime("%Y-%m-%d %H:%M:%S"), "op": op, "src": rel(src) if src else None, "dst": rel(dst) if dst else None, **kw}
    moves.append(row)
    print(f"  {op:9} {row['src'] or ''}  ->  {row['dst'] or ''}" + (f"  ({kw})" if kw else ""))
    if APPLY:
        MIG.mkdir(parents=True, exist_ok=True)
        with open(MIG / "log.jsonl", "a", encoding="utf-8") as fh:
            fh.write(json.dumps(row) + "\n")


def resolve_src(s: str) -> Path:
    p = ROOT / s
    if not p.exists() and not p.is_symlink() and s.startswith("studio/") and (FLAG / s[7:]).exists():
        p = FLAG / s[7:]            # dry run before the rename
    return p


def drop_duplicate(src: Path, kept: Path) -> None:
    if DELETE_DUPS:
        log("dedupe", src, kept, note="identical copy deleted")
        if APPLY:
            src.unlink()
    else:
        dst = MIG / "duplicates" / rel(src)
        log("dup-park", src, dst)
        if APPLY:
            dst.parent.mkdir(parents=True, exist_ok=True)
            os.rename(src, dst)


def move(src: Path, dst: Path, *, dedupe: bool = True) -> Path | None:
    """rename src -> dst (same disk). If dst exists: identical -> drop src; different -> dst gets -2, -3..."""
    if not src.exists() and not src.is_symlink():
        return None
    if dst.exists():
        if dedupe and same(src, dst):
            drop_duplicate(src, dst)
            return dst
        stem, ext = (dst.stem, dst.suffix) if dst.is_file() or src.is_file() else (dst.name, "")
        i = 2
        while (dst.parent / f"{stem}-{i}{ext}").exists():
            i += 1
        dst = dst.parent / f"{stem}-{i}{ext}"
    log("move", src, dst)
    if APPLY:
        dst.parent.mkdir(parents=True, exist_ok=True)
        os.rename(src, dst)
    return dst


def link_back(link: Path, target: Path) -> None:
    """link (old place) -> target (new place), as a relative symlink."""
    r = os.path.relpath(target, link.parent)
    log("symlink", link, target)
    if APPLY:
        link.symlink_to(r, target_is_directory=target.is_dir())


def mtime_iso(p: Path) -> str:
    return datetime.fromtimestamp(p.stat().st_mtime, timezone.utc).replace(microsecond=0).isoformat()


# ------------------------------------------------------------------ steps
def step_rename_studio() -> None:
    print("\n== studio")
    if FLAG.is_dir() and not FLAG.is_symlink() and not STUDIO.exists():
        log("rename", FLAG, STUDIO)
        if APPLY:
            os.rename(FLAG, STUDIO)
            FLAG.symlink_to("studio", target_is_directory=True)
            log("symlink", FLAG, STUDIO)
    else:
        print("  (already done)")


def all_jobs() -> list[str]:
    return sorted(p.name for p in JOBS_OUT.iterdir()) if JOBS_OUT.exists() else []


def migrate_video(spec: dict) -> None:
    pl = spec["playlist"]
    print(f"\n== {pl + '/' if pl else ''}{spec['slug']}")
    folder = (VIDEOS / pl / spec["slug"]) if pl else (VIDEOS / spec["slug"])
    vf = lib.VideoFolder(folder)
    remotion = {"entry": spec["entry"], "composition": spec["comp"]} if spec["comp"] else None
    if APPLY:
        v = lib.ensure_video(spec["title"], slug=spec["slug"], playlist=pl, channel=spec["channel"], status=spec["status"],
                             aliases=spec["aliases"], app_video_ids=spec["apps"], remotion=remotion,
                             code=[f"studio/{c}" for c in spec["code"]], episode=spec["episode"], notes=spec["notes"])
        vf = v
    entries = []
    for src_s, ver, kind in spec["versions"]:
        src = resolve_src(src_s)
        if not src.exists():
            done = folder / vf.file_name(ver, kind, Path(src_s).suffix or ".mp4")
            if done.exists():          # moved by an earlier (interrupted) run: still record it
                if not any(e["file"] == done.name for e in entries):
                    entries.append({"version": ver, "file": done.name, "kind": kind or "render", "source": "migrated",
                                    "original_path": src_s, "created": mtime_iso(done)})
            elif not any(e["original_path"] == src_s for e in entries):
                problems.append(f"{spec['slug']}: missing {src_s}")
            continue
        dst = folder / vf.file_name(ver, kind, src.suffix or ".mp4")
        if dst.exists() and not same(src, dst) and kind is None:
            # a different file already holds this number: keep both (the new one becomes the next free version)
            n = max(lib.VideoFolder(folder).versions().keys() | {ver}) + 1
            dst = folder / vf.file_name(n, kind, src.suffix or ".mp4")
            problems.append(f"{spec['slug']}: {src_s} differs from v{ver:02d}, filed as v{n:02d}")
        elif dst.exists() and not same(src, dst):
            n = ver + 1
            while (folder / vf.file_name(n, kind, src.suffix or ".mp4")).exists():
                n += 1
            dst = folder / vf.file_name(n, kind, src.suffix or ".mp4")
            problems.append(f"{spec['slug']}: {src_s} differs from the v{ver:02d} {kind} file, filed as v{n:02d}")
        mt = mtime_iso(src)
        out = move(src, dst)
        if out and out == dst and not any(e["file"] == dst.name for e in entries):
            parsed = lib.parse_versioned(dst.name)
            entries.append({"version": parsed[1], "file": dst.name, "kind": kind or "render", "source": "migrated",
                            "original_path": src_s, "created": mt})
    for src_s, ver, kind in spec["related"]:
        src = resolve_src(src_s)
        if not src.exists():
            problems.append(f"{spec['slug']}: missing {src_s}")
            continue
        move(src, folder / vf.file_name(ver, kind, src.suffix))
    for src_s, sub in spec["assets"]:
        src = resolve_src(src_s)
        if not src.exists():
            problems.append(f"{spec['slug']}: missing asset {src_s}")
            continue
        dest_dir = folder / "assets" / sub if sub else folder / "assets"
        if src.is_dir() and not sub:
            # a whole per-video folder (e.g. studio/dt/rag): its contents go into assets/
            for child in sorted(src.iterdir()):
                move(child, dest_dir / child.name)
            if APPLY:
                try:
                    src.rmdir()
                except OSError:
                    pass
        else:
            move(src, dest_dir / src.name)
    for src_s in spec["work"]:
        src = resolve_src(src_s)
        if src.exists():
            move(src, folder / "work" / src.name)
    # Remotion assets: studio/public/<x> -> assets/remotion/<x>, link back
    for name in spec["public"]:
        src = resolve_src(f"studio/public/{name}")
        if src.is_symlink() or not src.exists():
            continue
        dst = folder / "assets" / "remotion" / name
        if move(src, dst, dedupe=False) == dst:
            link_back(ROOT / "studio/public" / name, dst)
    # app job results
    jobs = set(spec["jobs"])
    for j in all_jobs():
        if any(j.startswith(px) for px in spec["job_prefixes"]):
            jobs.add(j)
    for j in sorted(jobs):
        src = JOBS_OUT / j
        if src.is_symlink() or not src.exists():
            continue
        dst = folder / "jobs" / j
        if move(src, dst, dedupe=False) == dst:
            link_back(src, dst)
    if APPLY and entries:
        data = vf.manifest()
        have = {(e.get("file")) for e in data.get("versions", [])}
        data.setdefault("versions", []).extend(e for e in entries if e["file"] not in have)
        data["versions"].sort(key=lambda e: (e["version"], e["kind"] != "render"))
        vf.save(data)


def migrate_playlist() -> None:
    print(f"\n== playlist {PL}")
    folder = VIDEOS / PL
    if APPLY:
        lib.ensure_playlist(ARDUINO["title"], slug=PL, channel=ARDUINO["channel"], description=ARDUINO["description"])
    for src_s, sub in ARDUINO["assets"]:
        src = resolve_src(src_s)
        if src.exists():
            move(src, folder / "assets" / sub / src.name if src.is_file() else folder / "assets" / sub)
    for src_s in ARDUINO["work"]:
        src = resolve_src(src_s)
        if src.exists():
            move(src, folder / "work" / src.name)
    for j in ARDUINO["jobs"]:
        src = JOBS_OUT / j
        if src.exists() and not src.is_symlink():
            dst = folder / "jobs" / j
            if move(src, dst, dedupe=False) == dst:
                link_back(src, dst)
    if APPLY:
        order = [s["slug"] for s in VIDEOS_MAP if s["playlist"] == PL]
        pm = folder / lib.PLAYLIST_MANIFEST
        data = json.loads(pm.read_text())
        data["videos"] = order
        pm.write_text(json.dumps(data, indent=2) + "\n")


def migrate_channels() -> None:
    print("\n== channel files")
    for src_s, dest in CHANNEL_FILES:
        src = resolve_src(src_s)
        if src.exists():
            move(src, ROOT / dest / src.name)
    for dest, names in CHANNEL_JOBS.items():
        for j in names:
            src = JOBS_OUT / j
            if src.exists() and not src.is_symlink():
                dst = ROOT / dest / j
                if move(src, dst, dedupe=False) == dst:
                    link_back(src, dst)


def migrate_app_made() -> None:
    """Videos the app assembled itself (files in backend/storage/local): a folder each, as hard links."""
    print("\n== app-made videos (hard links, no copy)")
    db = ROOT / "backend/local_dev.db"
    if not db.exists():
        return
    con = sqlite3.connect(db)
    rows = con.execute("select id,title,file_key,thumbnail_key,created_at,duration_seconds from videos "
                       "where source_type='assembled' and status='ready' order by created_at").fetchall()
    known = {a for s in VIDEOS_MAP for a in s["apps"]}
    for vid, title, fkey, tkey, created, dur in rows:
        if vid in known or not fkey:
            continue
        src = ROOT / "backend/storage" / fkey
        if not src.exists():
            problems.append(f"app video {title!r}: file not on this computer ({fkey})")
            continue
        slug = lib.slugify(title)
        folder = VIDEOS / slug
        existing = lib.find_by_app_id(vid) if APPLY else None
        if existing:
            continue
        if APPLY:
            v = lib.ensure_video(title, slug=slug, channel=EG, status="published", app_video_ids=[vid], source="app")
        else:
            v = lib.VideoFolder(folder)
        n = (max(v.versions(), default=0) + 1) if folder.exists() else 1
        dst = folder / v.file_name(n, None, src.suffix)
        log("hardlink", src, dst)
        if APPLY:
            os.link(src, dst)
            if tkey and (ROOT / "backend/storage" / tkey).exists():
                os.link(ROOT / "backend/storage" / tkey, folder / v.file_name(n, "poster", ".jpg"))
            data = v.manifest()
            data.setdefault("versions", []).append({"version": n, "file": dst.name, "kind": "render", "source": "app (migrated)",
                                                    "app_video_id": vid, "created": created, "duration_seconds": dur})
            v.save(data)


UNSORTED = [f"{O}/chk_a.png", f"{O}/chk_b.png", f"{S}/_transfer/timing.json", f"{S}/_transfer/voice.wav"]


def migrate_unsorted() -> None:
    print("\n== files whose video is not known -> videos/_unsorted/")
    for src_s in UNSORTED:
        src = resolve_src(src_s)
        if src.exists():
            move(src, VIDEOS / "_unsorted" / src_s.replace("/", "__"))


def remove_empty_dirs() -> None:
    """Old per-video folders that are now empty (needs delete permission; silently skipped without it)."""
    print("\n== empty old folders")
    cands = [ROOT / "Arduino Series"] + [STUDIO / d for d in ("dt", "_transfer", "robot", "neuron", "selfdriving", "computers", "drone",
             "weedbot", "supunsup", "mcu", "gameai", "gameai2", "fde", "cpugpu", "fiberdrone", "induction", "xfmr", "inverter", "relay")]
    for d in cands:
        if not d.is_dir() or d.is_symlink():
            continue
        for sub in sorted((p for p in d.rglob("*") if p.is_dir()), key=lambda p: len(p.parts), reverse=True) + [d]:
            junk = [c for c in sub.iterdir() if c.name == ".DS_Store"] if sub.exists() else []
            if sub.exists() and all(c.name == ".DS_Store" for c in sub.iterdir()):
                log("rmdir", sub, None)
                if APPLY:
                    try:
                        for j in junk:
                            j.unlink()
                        sub.rmdir()
                    except OSError as e:
                        problems.append(f"could not remove empty folder {rel(sub)}: {e.strerror}")


def leftovers() -> None:
    print("\n== left in the old places (check these)")
    for d in ["studio/out", "studio/dt", "studio/_transfer", "backend/claude_jobs/files", "Arduino Series"]:
        p = resolve_src(d)
        if p.exists():
            items = [c for c in p.rglob("*") if c.is_file() and c.name != ".DS_Store"]
            print(f"  {d}: {len(items)} files" + (": " + ", ".join(rel(c) for c in items[:12]) if items else ""))


def main() -> None:
    global APPLY, DELETE_DUPS
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--delete-duplicates", action="store_true", help="delete byte-identical copies instead of parking them")
    ap.add_argument("--only", help="only this video slug (testing)")
    ap.add_argument("--max-seconds", type=float, default=0, help="stop between videos after this long (run again to continue)")
    a = ap.parse_args()
    APPLY, DELETE_DUPS = a.apply, a.delete_duplicates
    print("APPLY" if APPLY else "DRY RUN (nothing is changed)")
    if APPLY:
        VIDEOS.mkdir(parents=True, exist_ok=True)
    step_rename_studio()
    if APPLY:
        migrate_playlist()
    t0 = time.time()
    state = MIG / "done.json"
    finished = set(json.loads(state.read_text())) if APPLY and state.exists() else set()
    for spec in VIDEOS_MAP:
        if a.only and spec["slug"] != a.only:
            continue
        key = f"{spec['playlist'] or ''}/{spec['slug']}"
        if key in finished:
            continue
        if a.max_seconds and time.time() - t0 > a.max_seconds:
            print(f"\nPARTIAL: stopped after {a.max_seconds} s, run again to continue")
            return
        migrate_video(spec)
        if APPLY:
            finished.add(key)
            state.write_text(json.dumps(sorted(finished)))
    if not a.only:
        if not APPLY:
            migrate_playlist()
        migrate_channels()
        migrate_app_made()
        migrate_unsorted()
        remove_empty_dirs()
    leftovers()
    print(f"\n{len(moves)} operations." + (" Logged to videos/_migration/log.jsonl" if APPLY else ""))
    if problems:
        print("\nNOTES:")
        for p in problems:
            print("  -", p)


if __name__ == "__main__":
    main()
