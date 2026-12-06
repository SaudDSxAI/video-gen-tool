# Lessons learned (READ before every video; add new ones the SAME TURN Saud reports a problem)

HISTORY FILE (10 Nov 2026): every rule that came out of these lessons is now in RULES_ALL_CHANNELS.md or the CHANNEL_*.md files. If an older lesson below disagrees with those files (for example one sentence per voice line, cedar voice, atempo 1.15, captions at y 1690, plans in claude_memory/plans), the RULE FILES WIN. When adding a lesson, also put the rule into the rule file (START_HERE section 3).

How to add a lesson: date | what went wrong | the fix | the CHECK I run next time. Then fix the current video too.

## A. Sound and picture must match (Saud's standing complaint class)
Rules (apply to every video):
- The sound must land WITH or just BEFORE the picture, never after. Cue time = the moment the visual hits minus 0.05 s (use the word's start time from words.json). A sound that comes after the picture is a bug.
- A picture must not appear before the word that introduces it. Animate on the spoken word: use w(line, word) times, not guessed times.
- No delay between voice and captions: caption highlight uses exact Whisper/aligned times.
- Check sync before delivering: render stills at (cue time - 0.1), (cue time), (cue time + 0.1) for 3-4 key moments and confirm the visual hit and the cue line up; list the cue times next to the word times.
- Sound quality: effects are short, clean, quiet (about -24 to -29 dB peak, sit under the voice), faded out at the end (50 ms), never clipping; music quiet and ducked; final loudness -14 LUFS, TP -1.5.
- If Saud says the delay is too much or too little, change the offset for ALL cues of that type, and write the new offset here:
  (no numeric offset complaints yet; default is -0.05 s)
- If Saud reports "visual first, sound later" or "sound is poor": log it below with the video name and fix every cue, not only the one he mentioned.

## A2. Pictures arrived AFTER the voice (Saud, 13 Oct 2026, seen in dt_prompt-finetune and earlier)
- Problem: Saud says the motion graphics come after the spoken word. Likely causes: (1) an element is placed AT the word start and then fades/scales in for 0.4-0.5 s, so it is only half visible when the word is already spoken; (2) Whisper/aligned word times can be 0.05-0.15 s late; (3) mp3 voice files can add a small decoder delay in the render.
- Fix / rules from now on: pictures LEAD the voice. Every picture/animation starts 0.15 s BEFORE its word (LEAD constant inside w() in common.ts) and its entrance lasts at most 0.3 s, so it is fully there when the word lands. Sound effects go with the picture hit (not later). Use a lossless voice (voice.wav, 48 kHz) in Remotion, not mp3. Captions keep +0.04 s.
- Check next time: after the render, cross-correlate the voice in the mp4 with voice.wav (offset must be under 0.03 s) and look at stills at (word start - 0.15), (word start), (word start + 0.1): the picture must already be visible at word start. Ask Saud again if it still feels late.

## B. Voice
- 11 Oct 2026 | voice sounded "AI-like"; stock phrases ("here's the catch") | write everyday spoken English, short sentences, a different delivery note for EVERY sentence describing how a human says it (pace, pause, which word to land on) | read the script aloud in my head; remove stock phrases; check no two lines share the same note.
- 11 Oct 2026 | words got cut in the middle | gentle trim (threshold 0.004, keep 0.05 s before / 0.12 s after, 12 ms fade) and never cut inside a word | transcribe the final voice and confirm EVERY script word is present (align.py prints unmatched words).
- If a script is too long for the time limit: shorten the SCRIPT (RULES section 5). Never trim pauses or speed the voice up beyond the channel recipe. Plan length from the channel voice's measured speed.
- When Saud gives me a script, keep his exact words; only the delivery notes are mine.

## B2. Teaching voice sounded robotic: pauses in odd places (Saud, 12 Oct 2026, dt_ai-engineer)
- Problem: Saud said the voice had unnatural pauses ("When you hear... pause... ...") and no flow, "very AI". Causes: (1) one speech line per short sentence, so no paragraph rhythm; (2) quotation marks around a phrase make the voice stop before it; (3) instructions that asked for "short pauses at commas" and "finish every last word" made it deliberate and choppy; (4) my gaps added extra silence between lines.
- Fix / rules: for teaching or lesson videos generate PARAGRAPH-sized lines (2-4 sentences, one delivery note per paragraph), not one sentence per line. Per-sentence lines stay fine for reels with characters. No quotation marks, colons or dashes in the spoken text (write quotes as plain speech). Few commas. Instructions: talk like to one friend, flow word to word, pause only at ends of sentences, vary speed, no announcer voice. Do NOT over-stress "finish every last word" (check clipped words by transcription instead).
- Check next time: generate a ~30 s test of the opening paragraph (cheap, 2-3 voices) and let Saud listen BEFORE the full voice.

## C. Pictures
- Saud rejected a female shopkeeper character and asked for a male one (11 Oct 2026). Characters in pictures: ask or follow his wording; regenerate only the changed picture.
- No text inside AI pictures (draw text in Remotion). Original scenes only: no real logos, brands or known characters. Say in the description that pictures are AI-generated illustrations.
- Hardware/board pictures (microcontroller video): AI-drawn clean boards that show the SHAPE so people recognise them, not real photos (his decision).
- Check every generated picture by eye before building scenes around it (a "world" prompt came back as a split picture, which was useful, but I only noticed because I looked).

## D. Layout and look
- Keep captions out of the platform buttons: 9:16 text out of the top 150 px and bottom 280 px; captions around y 1330-1390.
- Test stills across the WHOLE timeline (every scene, plus the last second) and fix overlaps before sending. Long words in big panels overflow: shrink the font or the panel content.
- Hidden <img> or relative url() paths break renders: always use staticFile().
- Google Fonts is blocked: use @fontsource woff2.

## E. Process and tools
- Never overwrite studio/src/Root.tsx with a cloud copy (it once pointed to a file the Mac did not have and the render failed). Edit Root.tsx IN PLACE on the Mac and only add the new composition lines. The other Cowork (Channel 2, dt_) edits the same file.
- Only copy the files I changed to the Mac (small tgz, `tar --overwrite -xzf`). Large files: parts of 3-4.5 MB and `cat` them together; a 5 MB part once timed out.
- loudnorm: use `-ar 48000` after it (aresample gave a channel-layout error).
- Whisper word times are coarse; they must go through align.py (rescale per line + refine) before captions.
- Keep facts careful: no invented numbers; label sources; say what I did not watch.
- Final check before saying "done": contact sheet looked at, loudness measured, length under the limit, cost reported.
- Do not tell Saud to cd into "Video gen playground".

## E2. Keep the shared folder clean (Saud, 11 Oct 2026)
- A second Cowork (dt_ channel) uses this same directory, so leftovers confuse it. After every video: delete my transfer files (.tgz, parts, _sync), raw renders in studio/out, and the plan file. Put test files in a clearly named temp place and remove them. Never delete anything I am unsure about without asking Saud first (use the question tool with a clear list).
- Do not leave scripts only in my cloud workspace: copy script.txt, voice_job.json, images job files, build_voice.py, align.py into studio/<topic>/ on the Mac.

## E3. Clean up only after "final" (Saud, 11 Oct 2026)
- Do not delete a video's pictures/voice/plan right after import: he often asks for fixes. Clean up when he says it is FINAL, show the list first, keep the tiny reusable files (code, scripts, prompts, cost record). Full list: SHARED_RULES.md, rule 5.

## E4. Always ask the channel first (Saud, 12 Oct 2026)
- Saud has two channels (Easy Go, Saud Ahmad). For EVERY new video idea, the first question is which channel. Never assume from the topic or from which Cowork he is talking to.

## E5. Two channels, two brands (Saud, 12 Oct 2026)
- Saud Ahmad's Remotion look, colours, sounds and music must be different from Easy Go's. Check the channel's IDENTITY file (brand + avoid list) before building; never reuse Easy Go components, palette, sound family or music on the other channel. See SHARED_RULES.md "Keep the two channels looking and sounding DIFFERENT".

## F. Log of Saud's corrections (newest first)
- 13 Oct 2026 | all reels | pictures/animations came after the voice | pictures now lead the voice by 0.15 s, entrances 0.3 s, wav voice | see A2.
- 12 Oct 2026 | dt_ai-engineer | voice pauses unnatural, robotic | paragraph lines, no quote marks, voice test first | see B2.
- 11 Oct 2026 | gaming reel v1 (gameai) | voice sounded AI-like, he liked the images and emotions | made gameai2 with his own script and per-sentence delivery notes | see B.
- 11 Oct 2026 | gameai2 | female shopkeeper -> male | regenerated n1_shop_m | see C.

## G. Folder moved (12 Oct 2026)
- The project now lives in /Users/saudahmad/Desktop/Projects/Video gen playground (shell: $HOME/mnt/Projects/Video gen playground). The old Desktop path is empty. Old job status.json files may still show the old path; ignore them.

## A3. Word times can be LATE (13 Oct 2026, llm-finetuning reel)
Whisper + difflib alignment put some words 0.2 to 0.4 s later than the real voice ("Four" 3.58 vs 3.15, "compressed" 22.28 vs 21.62). Late word times make pictures arrive after the voice. Always check key words against the voice energy (10 ms RMS, syllable peaks) before building, and fix by hand (see dt/llm-finetuning/fix_lf_words.py).


## A4. Reused the gaming theme without asking (Saud, 13 Oct 2026, Easy Go FDE reel)
- Problem: I built the FDE (Forward Deployed Engineer) reel with the PUBG reel's HUD look (cyan/amber, HUD frame) without asking. Saud did not like it. I also made almost no AI pictures in recent videos on both channels.
- Fix: for every new video, propose 2-3 style options as stills and let Saud pick. Use OpenAI pictures where a real scene helps (people, offices, machines). Ask before assuming anything.
- Check next time: the plan file has a "Style: chosen by Saud on <date>" line and a "Pictures:" list before any Remotion code is written.

## A5. Delay fix is now a standing rule (Saud, 13 Oct 2026)
- dt_llm-finetuning v1/v2: pictures 0.15 s before the word, entrances 0.3 s, wav voice, word times fixed from the voice energy. Measured offset 0.00 s. Saud said the delay is gone. Keep doing exactly this in every video (SHARED_RULES, 13 Oct, point 3).

## H. ElevenLabs v4 emotion tags can cause WHISPERING (13 Oct 2026, dt_agent1)
Tags [calm], [leaning in], [serious], [warm] made about 13 of 59 lines breathy/whispered (Saud heard it). Re-generated with NO tags: clean. Rule: do not use emotion tags for narration; stability 0.5, similarity 0.75, plain text. Quick check without listening: per-line voicing (autocorrelation) < 0.42 or energy above 3 kHz > 14% flags breathy lines (short single words give false alarms).

## A6. Better word timing without Whisper drift (13 Oct 2026, dt_rag)
- New tool studio/dt/rag/align_dp.py: splits each voice line into speech blocks from the energy, then matches words to blocks with syllable counts (dynamic programming). It put "AI" at 1.52 s where Whisper alignment said 2.05 s. Use it for every video (args: voice.wav timing.json captions_lines.json out_words.json).

## I. LearnDigit accuracy rule: 100% verified before any video (Saud, 14 Oct 2026)
The videos are shown to the public. Nothing is said in a video until it is confirmed from a source we actually opened (Arduino, the maker, the founder's own words, an official datasheet). Reviewer or model memory is NOT a source. Secondary news only for what others said (e.g. who criticised whom). If sources disagree (years, counts), either do not state the number or say how we count. Every video gets a fact-check table (claim, status, source) saved beside the script, e.g. studio/dt/ARDUINO_P1V1_FACT_CHECK.md. Do not make the video until Saud says everything is confirmed. Prices and versions: re-check the day of recording.

## J. Voices (updated 2 Dec 2026)
- The default voices are ONLY those in the CHANNEL files and channels.json (Saud listened and confirmed on 2 Dec 2026): Saud Ahmad + LearnDigit = Saud's clone TEpYN06qxmyBK2yyojHx, Easy Go = Eric cjVigY5qzO86Huf0OWal. All older clone IDs are retired.
- The app's inventory voice list shows only OpenAI voices; ElevenLabs voices work by ID and are not listed there.

## K. dt_transformer v1: script too hard, sound annoying (Saud, 15 Oct 2026)
- Problem: Saud said the script is "not understandable" and the sound is "annoying". The script had long sentences and hard words (architecture, sequentially, in parallel during training, GPUs, relevant). The sound had about 100 sound cues in 62 s (a pluck, tick or chalk tap on almost every word).
- I also built it without a plan file, without his OK on the script, and without asking about the voice. Do not do that.
- Fix: write the script first, in very simple words, and get Saud's OK BEFORE voice or Remotion. Rules: sentences under 12 words, one running example, at most 1-2 hard words and each explained in plain words, no numbers or facts that are not checked. Sound: only a few soft sounds, only where something clearly happens on screen (about 10 in a 60 s video), never one per word, no repeated sound within 1 s.
- Check next time: plan file exists with "Script approved by Saud on <date>"; count sound cues (target 12 or fewer per 60 s) before rendering.
- Log: 15 Oct 2026 | dt_transformer | script not understandable, sound annoying | rewrite script in simple words, far fewer sounds | see K.
- K2 (Saud, 15 Oct 2026, dt_transformer script v2): the "animal / street / it" example was not good, and the script did not give a real understanding of what a Transformer is. Fix: an explainer script must answer 3 things in plain words: what it is, what problem it solves, how it works (one idea at a time). Pick an example a beginner gets at once (a word with two meanings, like "bank") and use only that one all the way. Check: read the script as a beginner; could they explain it back in one sentence?

## K. Sync, music and callouts (Saud, 16 Oct 2026, after Arduino P1V2 first render)
- ALWAYS run the app's transcribe job on the final voice track ({"type":"transcribe","video":"<id>","file":"backend/claude_jobs/files/<id>_voice.mp3"}, output out/<id>_transcribe/words.json) and place EVERY animation, label, number and sound cue on the exact spoken word. Never guess offsets inside a line. A card that appears before or after the voice is a defect.
- Names in lists (boards, parts) appear exactly when spoken, in spoken order.
- Background music must stay low under the voice. P1V2 first render was too loud (music level 0.13 gap / 0.045 under); use about 0.07 / 0.025 and check by ear-metrics. Sound effects must be appropriate to the moment, not decoration.
- Whenever the voice mentions a part, pin group or port of a board, draw a boundary box on the real photo around exactly that part, with a label. Verify the position against the photo and an official pinout. Never place callouts by eye.
- Pin counts: show digital, PWM and analog as clearly separate groups; say when analog inputs share digital pins (Leonardo: 20 digital incl. 12 analog inputs, A6-A11 sit on digital pins 4,6,8,9,10,12). Check the physical board in the photo against every number.
- K3 (Saud, 15 Oct 2026, dt_transformer script v3): I opened with "Here is the problem" and again used the same worn-out pattern (define, then problem, then example). Saud wants an explainer to start from the basics: what the thing IS in AI, what it does, what the model actually is, how it works step by step. Then use that as the foundation and move on (here: to LLM). Fix: for "what is X" videos, the order is: what it is -> what it does -> how it works -> what it leads to. No "problem" opening, no stale example. Check: the first 3 sentences define the thing; no sentence starts with "Here is the problem".
- K4 (15 Oct 2026, dt_transformer): I used public/supunsup/music.mp3 (an Easy Go track) on a Saud Ahmad video. Saud Ahmad music must be a dt_ track (dt_ai-engineer music_a/music_b, used in rag/vectordb). Check: music file is not from an Easy Go folder (supunsup, computers, neuron, gameai, cpugpu, fiberdrone, selfdriving, mcu, robot).
- K5 (Saud, 15 Oct 2026): I gave the render command with "cd flagship" but his Terminal was already in flagship, and its folder had gone stale (npm error EPERM uv_cwd, the folder was briefly moved). Fix: always give the render command as ONE block with the full path so it works from anywhere: cd "$HOME/Desktop/Projects/Video gen playground/flagship" && npx remotion render src/index.ts <Id> out/<name>.mp4. If EPERM uv_cwd shows, run that cd (or open a new Terminal window).

## K6 (16 Oct) Viewer comment on Saud Ahmad Transformer video
Comment: "so they FEEL themselves like ai models now huh?" (likely a tease that the video/voice sounds AI-made, or about the topic). Saud Ahmad videos use his cloned voice, so keep delivery natural: short sentences, human wording, fewer perfect-sounding lists. Ask Saud which part felt AI-like if he wants to improve.

## 19 Oct 2026 - Saud Ahmad "How AI Draws a Picture" posted as a normal video, not a Short
- Problem: reel (9:16) was 190.8 s. YouTube only treats vertical/square videos of 3:00 or less as Shorts, so it was posted as a normal video.
- Cause: I never checked the planned length against the Shorts limit when the script (477 words) was approved.
- Fix / rule: for every vertical reel, state the Shorts limit (180 s total, video file under 3:00 including end hold) when the script is proposed. Count words first: about 2.5 words per second, so a Short script must be 430 words or fewer (about 170 s spoken) to leave room for the end hold. Check the final file duration (ffprobe) before telling Saud it is done. If it is over, say so before he uploads.

## K7 (20 Oct 2026) Saud Ahmad "Build an LLM From Scratch" script v4: parts not connected
- Problem (Saud): the script introduced parts (neuron, layers, tokens, embeddings, attention...) one after another with no reason or context, so it felt complex and viewers lose attention. Dividing into parts is fine, but each part must be linked to the one before.
- Fix: for build-up / "from scratch" videos, every part follows the chain: the problem the previous part leaves -> the part that solves it (simple words, one small everyday example) -> the new problem that leads to the next part. Use linking words ("But...", "So...", "Next problem..."). This does not break K3: the opening still states what we are doing, not "Here is the problem".
- Check before showing a script: read only the first sentence of each paragraph; together they must tell one connected story. Count words (Short limit, see 19 Oct note).

## K8 (20 Oct 2026) LearnDigit I2C reel showed under Easy Go in the app
- Problem (Saud): the LearnDigit I2C reel (render dt_ard_reel_i2c.mp4) appeared in the Easy Go tab. Cause: the render had a new name, so the library made a new folder with NO channel, and the app shows unlabelled videos under Easy Go. Also the Arduino playlist had been set to "Saud Ahmad" during the folder move, but the series is LearnDigit (ep01 was already labelled LearnDigit).
- Fix: Arduino playlist + all its videos set to LearnDigit (videos/ manifests and app labels); I2C reel moved to videos/arduino-in-the-ai-era/reel-i2c. Code: a render with an unknown name now joins the playlist/channel of the videos whose old names share its start (dt_ard_reel_... -> Arduino playlist, LearnDigit), and the app label follows the folder's channel for videos added from videos/.
- Check: every new video's folder must have a channel (video.json "channel" or its playlist's). Give renders the right name, and when unsure ask Saud which channel. After a render, check the app tab it shows in.

## K9 (20 Oct 2026) Voice choice, wireless charging
- Saud rejected an OpenAI voice for an Easy Go video after it was built. Cost: a full voice rebuild + re-alignment. Check: always use the channel's default ElevenLabs voice (Easy Go = Eric, see CHANNEL_EASY_GO.md) and send a short voice sample before building the whole video. For a General video ask Saud the voice first.

## K10 (27 Oct 2026) TinyML reel (LearnDigit) showed under Easy Go again
- Problem (Saud): reel-tinyml-ai-on-a-tiny-chip appeared in Easy Go; the LearnDigit Cowork keeps creating folders with no channel.
- Fix: video.json channel set to LearnDigit. New "CHANNEL FOLDER RULE" in SHARED_RULES.md (create the folder with --channel first, check video.json, label on import).
- Check: before any render, open the video's video.json and confirm "channel". After import, look at the app tab.

## 30 Oct 2026 (Saud Ahmad video "How AI voice agents work")
- I put the L+D (LearnDigit) logo on the end card of a Saud Ahmad video. That logo belongs to ANOTHER channel. FIX: never add any logo or brand mark to a video unless Saud has confirmed in chat that it belongs to THIS channel (the old note in IDENTITY_CHANNEL2.md about an "L + D" logo is wrong/old: do not use it). CHECK: before the end card, ask which logo to use or use plain text only.
- Two similar side cards (company documents + business API) confused the viewer. FIX: show ONE outside-data card at a time; show a small thing like document search inside the box that uses it. CHECK: every card on screen must have a different job a new viewer can name in one second.
- Each step of a flow must show INPUT -> OUTPUT inside its box (sound bars -> words; words -> numbers; found info + question -> answer text; text -> sound bars). A box with only a title is not an explanation.
- Video felt silent and piano plucks were wrong. FIX: natural soft UI sounds (pop, tick, click, confirm, ping, slide) on EVERY popup, card, chip, arrow draw and transition, no piano/musical plucks, whoosh at most twice. CHECK: list the cues; every visual entrance has one.

## 31 Oct (Saud Ahmad): creativity + thumbnail
- Saud wants more creativity in animation: text stretch/break, 3D movement, camera moves, particles, flips. Offer a lettered list (A, B, C...) of effects, then choose ones that match each scene's meaning. Do not add decoration that explains nothing.
- Saud rejected purple and pink palettes. For the reasoning video use white base + lime/blue/orange (palette A).
- Thumbnails: design them myself in code (clean, vertical 9:16, few words), not with image generators. Saud noticed views dropped after ChatGPT-made thumbnails; treat as a test, not proof.

## 31 Oct: missing sound file broke a render (dt_rs)
- Video.tsx used lock_snap_2 and success_chime_2, which were not copied into public/<video>/sfx. Render stopped at 52% with a 404.
- Fix + check: before packing, list every sound name used in Video.tsx and confirm each .wav exists in public/<video>/sfx (script check). Do this every time.

## 1 Nov 2026 - Gradient Descent video (Saud Ahmad)
- Explain the PROBLEM before the method. "The goal is downhill" followed by "how does the model know which way?" is contradictory unless the video shows WHY (the model is in fog and feels only the slope under its feet). Fix script and picture together. Check: does each question follow from what was just shown?
- Long or stretched alarm/buzz sounds feel awkward (error_buzz_1 1.9 s, power_up_2 4.8 s, whoosh_hit_3 3 s). Use short sounds (under 0.8 s) and cap sfx at about 1 s with a fade.
- Neural-network pictures: many neurons (about 30 in 5 layers), faint edges, weight labels centred on edge midpoints (not random boxes).
- Mac: re-extracting a pack over old files fails with "Permission denied" unless you run chmod -R u+w on the old folders first.

## 1 Nov 2026 - Gradient Descent video (Saud Ahmad)
- Explain the PROBLEM before the method. "The goal is downhill" followed by "how does the model know which way?" is contradictory unless the video shows WHY (the model is in fog and feels only the slope under its feet). Fix script and picture together. Check: does each question follow from what was just shown?
- Long or stretched alarm/buzz sounds feel awkward (error_buzz_1 1.9 s, power_up_2 4.8 s, whoosh_hit_3 3 s). Use short sounds (under 0.8 s) and cap sfx at about 1 s with a fade.
- Neural-network pictures: many neurons (about 30 in 5 layers), faint edges, weight labels centred on edge midpoints (not random boxes).
- Mac: re-extracting a pack over old files fails with "Permission denied" unless you run chmod -R u+w on the old folders first.

## 2 Nov 2026 - LearnDigit "How Does a Computer Work?" made two folders
- Problem (Saud): two folders for one video. I made `videos/dt-computer-one-core-to-many` with video.py (channel set), but gave a render command with output name `dt-computer-one-core-to-many-v1.mp4`. The name did not match the slug, so the app created a second folder `...-v1` (title "Many v1") for the render.
- Fix: moved thumbnail, text, script and job files into the `-v1` folder, fixed its title; the empty first folder is on the FINAL delete list.
- Check: the render output file name must be exactly `<slug>.mp4` (same as the folder made with video.py new). After the render, run `ls videos | grep <slug>` and confirm only ONE folder exists before telling Saud it is ready.

## 2 Nov 2026 - videos split by channel + numbered (Saud)
- Rule: videos/<Channel>/NNN_<slug>/. Newest = highest number. Check after making a video: it is in the right channel folder and has the next number.
- Mistake fixed: my render.sh wrote raw renders to studio/out, so the app swept them into new folders (dt-dt-raw, dt-gd-raw ...). Raw renders now go to the video's work/ folder.
- Links: studio/public and claude_jobs/out links were re-pointed (relative and absolute /Users/... ones). If a link breaks, check videos/_migration/moves_2026-11-02.json.
- 2 Nov 2026 RENDER RULE: cloud renders time out and waste his time. Never render (even previews) in the cloud. Build, check stills, pack, give Saud the render command to run on his Mac.
- 3 Nov 2026 SOUND LEVEL: A* video background sounds were too loud and confused the voice. Rule: sfx and notes at about half the usual volume (global SFX_GAIN 0.5, notes 0.05-0.09), music about 0.03. Check: voice must stay clear in every moment.
- 3 Nov 2026 A* v03: Saud wants the video mostly BLACK (black background, light-gray map, white cards, green/yellow search, blue g, orange h, white path). He dislikes piano-like notes: search sounds are now synthesized digital blips (computer style, satisfying), not piano/marimba.

## L. 3 Nov 2026 | robot-vacuum | my own bug (not Saud's report) | the trimmed voice came out SILENT (-91 dB) and Whisper returned 3 words | I used afade=t=out:st=0:d=0.001 which fades the whole clip to silence after 1 ms | compute the clip length first and fade at st=dur-0.015; ALWAYS run volumedetect on voice.wav (mean about -17 dB) before sending to transcribe.

## M. 3 Nov 2026 | robot-vacuum | Saud: wheels were not rolling, the whole wheel tumbled | I turned the wheel group around the Z axis (front-back) instead of the axle (X, left-right), mirrored the left wheel, and in room scenes the wheels spun at a fixed speed even when parked | rotate wheels around the axle, same sign for both wheels, and drive the angle from the distance the robot really moves (signed, so backing up turns them backwards; zero when parked) | for any 3D moving object: look at 2 stills 0.3 s apart and check the spin axis and that parts only move when the object moves.

## N. 3 Nov 2026 | robot-vacuum | Saud: thumbnail was made horizontal but the video is a vertical reel | I assumed the usual 16:9 YouTube thumbnail | the thumbnail takes the SAME shape as the video (reel = 1080x1920), say the size in the reply | before making a thumbnail read the video's width x height first.
- 3 Nov 2026 COTER logo scene: Saud rejected (a) navy gradient background with glows, (b) a flag shape made of thick bars, (c) particle formation and messy ribbon morphs. He wants: ONE pure background colour (black), NO flag shape, just medium-thick lines (not too thick, not too thin) in the UAE colours that cross the screen left to right, loop back, spiral smoothly and cleanly into the logo; very high resolution (render with --scale 2). Use comet lines that follow one continuous path (no polar morphs).

## COTER video: anthem too loud (Nov 2026)
Saud: anthem too strong, could not hear the voice. Rule: background music is only a bed. Duck it under the voice (about 0.035 vs voice 1.0), small lift in gaps (0.11), soft swell only after the last word. Effects (cuts/logo sfx) also low (0.4-0.45). Check: listen where voice and music overlap; voice must be clear everywhere.

## COTER video: logo transition, static flag video, slow render (3 Nov 2026)
1) Line-ring to real logo looked like "remove then suddenly appear": the coloured ring faded OUT while the white logo faded IN (dip). Fix: ring stays fully solid, white logo fades in ON TOP, ring clipped to the exact logo shape; extrusion only after the white is solid. Check: still frames at every 0.15 s across the crossfade.
2) A video clip inside a long composition played as a still: OffthreadVideo used the GLOBAL frame (past its end). Rule: wrap every clip in <Sequence from=...> so it starts at local frame 0. Check: stills at 3 different times must differ.
3) Loud noisy ending: my synthesized flag sound was hissy noise. Rule: flag/wind sound = soft low wind only, volume 0.3 or less; clip's own audio muted.
4) Slow render: smaller SVG blur regions, --concurrency=100%, x264 preset fast, jpeg quality 88.

## COTER mix order (3 Nov 2026, Saud)
Loudness order: 1) voice-over (always clear), 2) anthem (a bit louder than before, still ducked under voice: 0.115 gaps / 0.043 under voice), 3) flag sound (very low, 0.05). Flag sound was too loud at the opening.

## COTER: speed and glow (3 Nov 2026)
1) Opening was sped up (voice x1.2, logo x1.3): Saud did not like it. Rule: keep NORMAL speed; every word and movement must be clear. Time limit goals never justify speeding up (opening voice 1.0, logo 1.0, rest of voice 1.1 was fine). Flag clip: play once in slow motion instead of looping.
2) End glow: the WHOLE logo glows evenly, soft light on the page, then returns to its original colours. No rays, no hot spot/centre, no dots, no spreading lines. Check: no radial hot spot inside the ring at any frame.

## A* video (4 Nov 2026)
- Problem: v03 said "Dijkstra checked ALL 1,952 points". Wrong: Dijkstra also stops at the goal (it checked 1,901). Fix: every comparison number is computed from the real data in code; never write "all" without proof. Check: run both algorithms on the exact map and print the counts before writing the line.
- Problem: heuristic (h) values never visible during the search, so viewers did not see A* decide by numbers. Fix: small worked example with g, h, f on every point, then the big map. Check: every concept said in the voice is also shown on screen.
- Problem: search sound boring, map too plain, two-colour search. Fix: soft pentatonic plucks that follow search speed and position, real-city map (districts, blocks, buildings, river, bridges, parks), one glowing search colour that lights up the map.
- (A* 4 Nov) Length estimate was wrong: I guessed 2:50 from word count; real voice was 3:22. Fix: always make the voice first and measure it before promising a length (about 165 words per minute at atempo 1.08). Check: ffprobe the assembled voice.mp3 before telling Saud the duration.
- (A* 4 Nov) Captions sat on top of the START pin near the bottom; labels and pins hidden by the bottom scrim. Fix: captions at y 1765, scrim lighter. Check: look at a wide-camera still for pin/caption overlap.
- (A* 4 Nov) Small-map labels cut off at screen edges (chip positions were offsets from node x, not screen x). Fix: compute node screen positions first, then place chips. Check: contact sheet of every step before sending.

## A* video v04 (4 Nov 2026, Saud: "nothing is good, you wasted 2 hours") - MY MISTAKES, no excuses
- 1. I wrote "Ay star" in the voice text. The rule saved on 3 Nov (STUDIO_MASTER line 93) says plain "A star" sounds right and "Ay star" is NOT needed. I followed an old header in the plan file and did not read STUDIO_MASTER or LESSONS_LEARNED before rebuilding. FIX: before ANY rebuild of an existing video, read STUDIO_MASTER.md, LESSONS_LEARNED.md and the video's plan file completely; then list the rules that apply and obey them.
- 2. Music and sounds too loud, voice not clear. Rule (3 Nov, A* video): music about 0.03, sfx and notes at about half volume. I used music 0.09 and loud musical plucks, swells and bass notes on every step. Rule (line 149): soft natural UI sounds (pop, tick, click, ping) only, NO piano/musical plucks, whoosh at most twice. I broke both. CHECK NEXT TIME: measure the FINAL MIX, not the parts: voice must be at least 15 dB above everything else; render a short mix and check loudness of voice vs background before delivering.
- 3. Voice sounded fake/mixed (AI). I made no 30 s voice test first (rule B2), I spelled letters as sounds (Ess, Bee, See, Dee, Jee), and I sped the voice up with atempo 1.12. FIX: test sample first with plain letters, no speed-up above 1.08, Saud approves the sample BEFORE the full voice and BEFORE any build.
- 4. I promised "under 3 minutes" and cut words instead of telling him natural speed makes it longer. FIX: say the real trade-off (natural voice = longer) and let him choose BEFORE building.

## A* video, 4 Nov (round 3) - Saud's feedback
- Opening map sound: he liked the OLD intro sound; I replaced it with "digital blips" without being asked. Keep what he approved; use it ONLY for the map. Other sounds must be a different, softer sound.
- Voice said "A star" wrongly sometimes: write "A-star" (dash) in the spoken text, captions show A*.
- Never say "f of eleven": write "f eleven" / "f is eleven".
- Picture and voice did not match: made the voice per SENTENCE (one line each) so real sentence times are known; do not use character-count guesses.
- Explain h with the straight-line formula (across and up, square, add, square root) and show it per point.
- Ending: "h is always smaller than, or equal to, the real distance left".

## ALL CHANNELS - sentences/captions running into each other (Saud, 5 Nov 2026)
Problem: the next sentence's first word shows (or is heard) at the end of the previous sentence; sentences feel merged.
Cause: sentence and caption times were ESTIMATED (character counts inside one long voice line), so they drift by up to half a second; short pauses (0.12 s) and caption chunks cut by character count made it worse.
RULES for every video, both channels:
1. Voice = one line per SENTENCE (never one line for a whole section); keep a pause of at least 0.25 s between sentences (0.5 s between sections).
2. Captions and picture cues use REAL times: sentence starts from the per-sentence voice files, and word times from a transcribe job on the final voice. Never use character-count estimates.
3. A caption chunk must never cross a sentence boundary, and a caption must change exactly when the first word of the next chunk starts (not before).
4. Before delivering: take stills 0.1 s before and after 3 sentence boundaries and check no word of the next sentence is on screen or heard in the old one.

## Reels/Shorts bottom safe zone (all channels, user rule, Nov 2026)
YouTube Shorts/Reels UI (channel name, description, buttons) covers the bottom and right edge. For EVERY vertical video on every channel: keep captions, text, panels and key visuals inside y <= 1480 of 1920 (bottom ~23% empty) and x <= 970 (right edge clear). Captions sit at top ~1345, 54 px; panels at ~1130; top cards at ~140. Check a still before delivering that the bottom is empty. Applied to K-means v02; A* to be updated.

## VOICE MUST SOUND NATURAL (Saud, 8 Nov 2026) - ALL CHANNELS
Problem: Saud Ahmad videos sounded AI-made (pauses in odd places, no flow, new idea not clear), while LearnDigit sounded fine. Causes found: (1) ONE SENTENCE PER CLIP: ElevenLabs v4 gets no neighbour text in our job code, so each sentence is read alone, same tone start and end, no flow. LearnDigit uses 2-4 sentences per clip. (2) Stability 0.7-0.85 (flat/odd); LearnDigit uses 0.5. (3) Fixed same-length gaps + atempo speed-up + hard silence trimming = mechanical rhythm. (4) Script written for reading: many commas, colons, tiny sentences ("First, G."), lists of letters. (5) No spoken connector between ideas. (6) Spelling letters out ("gee", "aitch", "eff") made the voice drag them: NEVER do tricks like that; write plain letters F G H. FIXED (4 Dec 2026): cause (1) was a real bug, not just a style choice -- the job code had a wrong note saying "v3/v4 have no neighbour-text hint" and skipped sending previous_text/next_text for eleven_v4. ElevenLabs DOES support it on eleven_v4 (confirmed from their docs). Fixed in claude_jobs.py: previous_text/next_text are now sent for every model, and previous_request_ids/next_request_ids (ElevenLabs' stronger version of the same idea) are chained automatically whenever a neighbouring line's request id is known -- including when "force" re-records just one line later, so it still blends with the lines around it. Causes (2)-(6) are still worth checking per video: keep stability at 0.5, keep gaps/speed natural (not a fixed atempo on top), avoid colons and letter-spelling tricks.
RULES for every voice generation: record by PARAGRAPH (2-4 sentences, ONE idea per clip), never one sentence per clip. Stability 0.5, similarity 0.75, no atempo (at most 1.04). Write like a person talking: few commas (only where a speaker really pauses), no colons, no tiny one-word sentences, short connectors between ideas ("Now", "So", "Next", "Let's"). Gap between ideas 0.4-0.6 s, inside a clip leave the natural voice pauses alone. To get sentence times for captions and visuals: transcribe each clip (Whisper) and take sentence starts from the words; keep the caption rule (never cross a sentence). Always send Saud the voice to listen to before building the video.

(8 Nov 2026) More rules decided in the A* and K-means videos are in SHARED_RULES.md, section "RULES DECIDED IN THE A* AND K-MEANS VIDEOS". Read it before every video.

## LAYOUT: titles and content must sit centered inside safe margins (Saud, 9 Nov 2026) - ALL CHANNELS
Problem: a one-line title "CPU vs GPU vs NPU vs TPU" ran almost edge to edge on a 1080 px wide frame, and panels sat close to the screen edges.
RULES: keep a side margin of at least 90 px on every vertical frame (content x 90..990) and keep everything centered. Long titles go on 2 centered lines. Keep rows of items evenly spaced (not touching labels/pins of the next row). Content stays inside y 160..1480. Check a still before delivering: nothing near the left or right edge, nothing overlapping.

## ALWAYS ANSWER IN ENGLISH (Saud, 10 Nov 2026) - ALL CHANNELS, EVERY REPLY
Saud writes Hindi, Urdu or English. He has told me about 10 times: reply ONLY in simple English, never Hindi/Urdu, even when his message is in Hindi. I broke this on 10 Nov (replied in Hindi about voice speed). CHECK before sending every reply: is it English? Keep the words simple and short.

## VOICE SPEED (Saud, 10 Nov 2026, LearnDigit CPU vs GPU video)
Problem: the v4 voice felt slow. ElevenLabs `speed` did nothing on eleven_v4 (1.15 gave 21.84 s vs 22.0 s). Trimming long pauses (silenceremove, leave 0.28 s) plus ffmpeg atempo 1.06 was liked for speed, BUT some words were not pronounced clearly. Fix to try: do not stretch the final audio hard; use a better time-stretch (rubberband) or re-record the weak words, keep atempo at or below about 1.04, and ask Saud which words sound unclear before changing anything.

## 10 Nov 2026 - Many folders / unclear upload file (root cause analysis)
Causes found: (1) the filer made a NEW folder from any unfamiliar file name (x-raw, x-v2, x-final), (2) renders were named by hand, so versions were not numbered, (3) nothing moved old versions away, (4) no check caught problems. Fixes: base_stem() strips -raw/-v2/-final tails; unknown names go to videos/_unsorted instead of a new folder; render + finish number versions, create the _publish file and move older versions to old/; `video.py check` lists stray folders, duplicates, un-numbered files. Run `check` after every render. Answer Saud in English always.

## Genetic Algorithm video: the first opening was boring (user deleted the uploaded video)
- Problem: a 7 s silent, soft, explanatory intro. People left before the voice started.
- Fix: 6 s voiced cinematic hook with one surprising number, strong sound (heartbeat, riser, boom), screen flip dark->cream. See SHARED_RULES.md "GENETIC ALGORITHM" section.
- Check next time: watch the first 5 seconds as a stranger. Is there a surprise in the first second? Is there a voice? Is there one clear idea? If not, redo the hook before anything else.

## Genetic Algorithm video: a number in the hook was made up
- Problem: the hook said "62 tries, not half a million". 456,976 (26x26x26x26) was real, but "62 tries" was an invented example, and generations are not guesses. Saud caught it by asking where the number came from.
- Fix: ran a real simulation (2000 runs). 20 words per generation: median about 25 generations = about 500 guesses. Random guessing: about 228,000 on average. Hook now says "five hundred tries, not two hundred thousand".
- Rule: every number shown or spoken must be real or measured. Run a quick simulation or calculation before using it, and say in the script notes where it came from. Never show an invented figure as a fact.

## VOICE SPEED: FINAL RULE (Saud, 10 Nov 2026) - APPLY TO ALL VIDEOS
- Saud approved sample A: take the ORIGINAL ElevenLabs clips (same voice, v4, stability 0.5, similarity 0.75) and apply ONLY `ffmpeg -af atempo=1.08` to each clip. This is the old setup from earlier videos (HANDOFF section 6).
- NO silenceremove / pause trimming, NO rubberband, NO other filter, NO other model (multilingual v2 changed his voice and he hated it).
- Keep the 0.5 s gap between clips and the natural pauses inside clips.
- NEVER generate new ElevenLabs voices (extra takes, models, settings) without asking Saud first and stating the cost. On 10 Nov I made 16 takes and 5 tests without asking and he was angry. The original voice was fine; the bad words came from my hard stretch.
- Whisper zero-length words after "of"/"to" are a timing glitch, NOT a pronunciation error. Do not treat them as proof of bad audio.
- When Saud says a word is wrong, ask WHERE (time) before doing anything.

## NUMBERING AND "WHICH FILE IS LATEST" (Saud, 10 Nov 2026) - APPLY TO ALL VIDEOS
- Every video folder starts with its number (LearnDigit/014_..., Easy Go/053_..., Saud Ahmad/028_...). New video = next number in its channel (use `python3 tools/video.py new ... --channel`). Newest = highest number = bottom of the list.
- Every render gets the next version number (_v01, _v02, _v03). After EVERY render run `python3 tools/video.py tidy <slug>` (or `finish`) so ONLY the newest version stays at the top and older ones go to old/ (nothing deleted). Saud was confused because v01, v02, v03 were all visible.
- Scripts, text, thumbnails and posters must carry the newest version number too (tidy does this).
- After a render always tell Saud the ONE file to upload (`python3 tools/video.py latest <slug>`).

## FILE NAMES START WITH THE VERSION (Saud, 10 Nov 2026) - APPLY TO ALL VIDEOS
- Format: `v03_<slug>.mp4`, `v03_<slug>_thumbnail.png`, `v03_<slug>_script.md`. The version is at the START, never at the end or in the middle (not `slug_v03`). Folder keeps its number (014_...). Library code and tools/video.py understand this (`rename-files` converts old names). Older versions go to old/.

## Check the code folder name before unpacking a pack (12 Nov 2026)
My RAG pack for video 029 was first unpacked into studio/src/dt_rag, which already held the older RAG video (Video.tsx, Scenes.tsx and others). Nothing was lost (the old video uses Video.tsx, and its assets are backed up in 004 assets), but it was too close. Fix: every new video gets a unique code folder (dt_ragvdb). Check next time: ls studio/src and studio/public for the name BEFORE unpacking.

- 13 Nov 2026 (019 home automation): sounds were not aligned (relay click and lamp glow apart, lights turned on while the camera was still elsewhere, different thud sounds for the same action). Fix: one sound per kind of action, shift each sound by its onset, effect happens when the camera arrives. Check: step through the action frames in a still/preview before handing over.

- 2026-11-14 (018 v03): Wheel was attached with its axis perpendicular to the motor shaft. Always check 3D part orientation with a side view (and that nothing pierces the table) before showing it.

- 2026-11-14 (018 v03): I synthesized motor hums with code and Saud said they sound industrial, not like a small servo/gear motor. Rule 7 already says real good-quality sounds, not weak synthetic ones. For motor sounds use real recordings (Freesound CC0 via build_sounds, with his OK). Saud approved tick sound T4 (sharp encoder click, 16/s) for 018.

- Re-timing a video: TOTAL_S in common.ts must equal the new real total, else the end (voice) is cut off. Never show text on the ESP32 shield; on-screen priority examples must use levels 1-3 (C-usable).

- Motor sound rule (Saud): one smooth bed, never an audible loop (use random phase-matched grains + long crossfades, not a repeated 1 s piece); loud only when zoomed in on the motor, much quieter when zoomed out.

## 15 Nov 2026 | tokens video | Saud: 'the app is running, why do you say it is not?' | I trusted tools/app_status.sh, which runs in the Linux VM and cannot see the Mac's localhost (8010/3010), so it always says NOT running | the REAL check is a job: write a small job to backend/claude_jobs/inbox and see it leave the inbox and a status.json appear in the video's jobs/<name>/ folder | never tell Saud the app is down because of app_status.sh; ask him only if a job stays in the inbox for 60 s. Also: speech job lines must be objects {"id","text"}, plain strings fail at once with AttributeError (cost 0).

- 15 Nov 2026 (031 tokens): a new chat built the video but did not set up the Studio (no edit/scenes.json, map.json) and asked Saud to run render.sh, so he saw nothing in the app. Fix: START_HERE section 0 + RULES section 2 step 4 + render rule. Check before saying "done": the video opens in the app with scenes, and the scenes were rendered through the app.
- 2026-11-16 (tooling): device_commit_files reuses the FIRST content uploaded from a given stagedPath. Committing a changed file from the same stagedPath again silently writes the OLD content. Always commit each revision from a NEW file name (e.g. outputs/sync3/page_v3.tsx) and grep the result on the Mac afterwards.

## New voice ID failed, then fixed (1-2 Dec 2026) -- RESOLVED
What went wrong: a new clone ID failed with voice_not_found because the app's ElevenLabs key belonged to an older (suspended) account.
Lesson / check: a voice ID only works with a key from the SAME ElevenLabs account. Test any new voice ID with one real speech job before making it a default.
Resolved: backend/.env has the new account's key; Saud's clone TEpYN06qxmyBK2yyojHx and Eric cjVigY5qzO86Huf0OWal both work (samples approved by Saud, 2 Dec 2026).

## 2 Dec 2026 | first test of the new workflow (032 regression) | final render failed 4 times in 2-5 s
What went wrong: (1) the app had been started from the terminal INSIDE the Antigravity editor; there the hidden Chrome that Remotion uses crashes at launch (SIGTRAP, "Failed to launch the browser process"), so every render through the app failed. (2) The app's render list showed those failures as "done" (render_runner exited 0). (3) render_runner crashed when edit/logs did not exist. (4) Claude tried to restart the app by typing in Terminal, but computer use can only click there. (5) The new chat asked size/length/voice although the channel defaults answer them.
Fix: doctor reports where the app was started and flags an editor start; `Start Video App.command` (double-click in Finder) restarts it outside any editor; render_runner exits 1 with a plain reason and makes edit/logs; START_HERE 0b: never ask defaults for the 3 channels.
Check: run doctor first; if it flags an editor start or the app is off, restart via the .command file before any render.

## 2 Dec 2026 | 032 regression | Studio showed one flat video, no frame strip, no separate sound tracks; full screen broke the picture
What went wrong: the test chat put the finished v03 mp4 on the main track, so the timeline lost the frame strip and voice/music were baked in. Separately, the Studio full-screen button stretched only the picture box (it turned wide) and had no exit button. Also: cli.py checkout/commit tried to delete its temp copies, which the Mac folder blocks (tests had run in /tmp only), and a mis-indented line skipped the undo point for timeline-only commits.
Fix: `cli.py tracks` (scenes.json remotion.audio -> @render main + Voice / Music / Effects tracks); full screen now enlarges the whole player area (shape kept, Exit button, play/pause); checkout/commit never delete; undo point always taken.
Check: open the video in the Studio after building: frame strip with S labels + separate audio tracks. Test tools in the REAL Mac folder too, not only in /tmp.
- 3 Dec 2026 (LearnDigit 004): I built 3D electronics that only copied shapes: no pin labels and no check that parts work together. Saud wants real, verified, labelled components before anything else. Verify electrical compatibility first, show pins on every module.

## 3 Dec 2026 | a chat refused "create a paper background with ChatGPT"
What went wrong: it read "no outside paid services" as banning OpenAI pictures. The app's own image job IS OpenAI's image model (what ChatGPT uses) and is allowed.
Check: ChatGPT / GPT / OpenAI picture requests -> app `images` job, say the cost, make it.

## 4 Dec 2026 | 032 regression | sound effects baked into the composition had no Effects track in Studio
What went wrong: a composition can bake its own sound-effect cues straight into the Remotion code (a `CUES`/`SFX` pattern -- a list of {time, sfx-key} cues plus a key->[file,volume,offset] dict), but `edit/scenes.json`'s `remotion.audio` (what `cli.py tracks` turns into Voice/Music/Effects tracks) never listed them, so Saud had no way to see or adjust individual sound effects in Studio even though they really were in the render.
Fix: `project.py::sync_sfx_cues(video)` -- generic, not specific to this video: it looks up the video's composition in `src/Root.tsx`, and if (only if) that composition's own source file exports `CUES` and `SFX`, it actually bundles and runs that file (never re-implements its timing logic separately -- a second copy of the same timing math is exactly the kind of thing that drifts out of sync) to read the real current cue times, and writes them into scenes.json as `kind: "sfx"` audio entries via the normal checkout/commit. `render_runner.py::full_render()` now calls this automatically before `build_tracks()` on every final render, so this never needs a manual step again -- for this video or any future one.
Check: if a new composition bakes in its own sound effects the same way, just add `export { CUES, SFX };` once near where they're built (see `dt_reg6/Main.tsx`) -- the next final render picks it up with nothing else to do. `cli.py syncsfx <video>` runs it by hand any time.
- Also found while testing this: `claude_jobs.py::_channel_voice()` silently failed to auto-load a channel's voice settings for the normal "Channel Name/video-slug" job tag (it only matched the "playlist/slug" shape), so a speech job without an explicit voice_id got "no channel voice for this video" even though the channel was known. Fixed with a fallback that also tries the bare slug and checks its manifest channel.

- 5 Dec 2026 (video 032): Saud found sounds not matching visuals and voice not matching properly, and the draw sound too rough. Rule added to RULES_ALL_CHANNELS (SYNC RULE). Smooth every effect (lowpass + fades); let Saud pick between options when a sound sounds bad.

- 5 Dec 2026 (video 032): Studio kept playing the OLD voice and sounds after a re-make, because stems (edit/stems/voice01.mp3, sfxNN.mp3) keep the same file names and the browser used its saved copy. Fixed for ALL videos: backend/app/main.py now serves /video-files, /studio-files and /cache-files with Cache-Control: no-cache (class NoCacheStatic). After `cli.py tracks` + `cli.py change`, tell Saud to hard refresh the Studio page once (Cmd+Shift+R). Always check edit/timeline.json clips point to the new stems before saying the app is updated.

- 2026-12-06 (app): videos sometimes showed in the chat but not in the app. Causes: (1) opening the Studio before the first scenes saved an EMPTY timeline, and later scenes never appeared on it; (2) the app view needed tracks / render / resync steps a chat could forget. Fix: the main track follows scenes.json on every save (project.follow_scenes), blank timelines are rebuilt, commit does tracks + render itself. Check before saying done: the video opens in the app with the frame strip and separate sound tracks.
