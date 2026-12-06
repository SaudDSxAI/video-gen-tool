# CHANNEL: LEARNDIGIT
Learning / explainer channel: Digital Technology and AI education (Arduino, microcontrollers, computers, AI agents, TinyML). Plan prefix in old notes: `ld_` (some old LearnDigit files also used `dt_`). Rules here override RULES_ALL_CHANNELS.md for this channel. Edit lines in place when Saud changes something.

## Identity
- App label: first tag "LearnDigit", topic "[LearnDigit] ...". Folder `videos/LearnDigit/NNN_<slug>/`; the Arduino series is the playlist `videos/LearnDigit/002_arduino-in-the-ai-era/` (one sub-folder per episode).
- NEVER in the Easy Go tab: make the folder with `--channel "LearnDigit"` first, check video.json "channel" before Saud renders, check the app tab after import (this went wrong 3 times: I2C reel, TinyML reel, computer video).
- Format: default reel rule (RULES section 8). Other sizes only when Saud asks and gives the dimensions.

## 100% verified facts (14 Oct 2026, strongest rule of this channel)
- Nothing is said until it is confirmed from a source we actually opened (maker, official datasheet, founder's own words). Model or reviewer memory is not a source. Secondary news only for what others said.
- If sources disagree, do not state the number or say how we count. Prices and versions: re-check on the day of recording.
- Every video gets a fact-check table (claim, status, source) saved in the video folder. Do not build until Saud says everything is confirmed.
- Boards: when the voice names a part, pin group or port, draw a box with a label on the real photo around exactly that part, checked against the photo and the official pinout. Show digital, PWM and analog pins as separate groups and say when analog inputs share digital pins.
- Label made-up examples "EXAMPLE (ILLUSTRATION)".

## Voice
- DEFAULT VOICE (confirmed by Saud after a 20 s sample, 2 Dec 2026): Saud's own ElevenLabs clone `TEpYN06qxmyBK2yyojHx` for EVERY LearnDigit video (same voice as Saud Ahmad). No other voice unless Saud asks.
- Recipe: RULES_ALL_CHANNELS section 5 = `cli.py voice` (eleven_v4, 0.5 / 0.75, one chained line per sentence, atempo 1.08 from channels.json, 0.25 s / 0.5 s gaps, no tags; 7 Dec 2026). The atempo 1.08 rule was decided in the CPU vs GPU video (10 Nov).
- Speech job: `{"type":"speech","provider":"elevenlabs","voice_id":"TEpYN06qxmyBK2yyojHx","model":"eleven_v4","stability":0.5,"similarity":0.75,"video":"<slug>","lines":[...]}`

## Look
- Brand: navy #0C161F, off-white #F0EFED, light grey #D6D6D5, mint #6DD6CB / #79E1D2. L+D logo (off-white L + D, mint circuit line, pixel squares top right) ONLY on LearnDigit.
- House style "Marker Sketch" (Saud, 13 Oct 2026): navy background with a very faint 60 px grid, off-white hand-drawn wobbly lines (SVG turbulence displacement), mint for the active step, amber #F2B544 only for warnings; fonts Caveat Brush (titles, captions), Caveat 700 (notes), JetBrains Mono (labels); lines draw on, cards pop with slight overshoot, no glow/3D; small logo bottom-right, full logo first and last second. Other looks used: PCB green and copper. For a new video still offer 2-3 options as stills (RULES section 9).
- AI pictures (if used): marker-sketch style, off-white lines + mint, no text, no logos.
- Seedance (WaveSpeed) clips are atmosphere only, never facts; not for flat diagrams. Details: VIDEO_MODEL_SEEDANCE.md.
- Music low under the voice (about 0.07 in gaps, 0.025 under speech); effects must fit the moment.

## Open items
- CPU vs GPU vs NPU vs TPU (014): plan in its folder; voice speed rule decided there.
