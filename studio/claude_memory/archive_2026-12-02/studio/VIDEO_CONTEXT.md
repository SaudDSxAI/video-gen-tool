# Claude's video-making context (Easy Go flagship videos)

READ THIS FIRST every time Saud asks for a video. It lists what I have, what I can do, and what Saud has already decided,
so I don't ask him questions that are answered here. Update it whenever something changes (new sounds, new tools, new decisions).
Last updated: 7 Oct 2026.

> UPDATE 11 Oct 2026: ONE shared rulebook now covers both channels (Easy Go and Channel 2). READ `flagship/claude_memory/README.md` FIRST (SHARED_RULES, identities, access list, LESSONS_LEARNED, video log, temporary plans). This Cowork is named "Easy Go Manager". Always answer Saud in English, even when he writes Hindi/Urdu.

## 1. How I work with Saud
- Saud tells me a topic; I make the whole video (script, voice, pictures, animation, sound, captions) like the robot video.
- Talk to him in simple, short English. He may write in Hindi/Urdu; always answer in English.
- Before real work, say the plan in a few lines and wait for "yes" when he asks to confirm first. Don't do things he didn't ask for.
- Checkpoints he approves: 1) script, 2) voice, 3) pictures, 4) finished video. Small fixes after that: just do them.
- Ask before downloading anything from the internet (say file, source, size). Never delete his files without asking.
- When something costs money (OpenAI, Seedance), say the rough cost first. Report the cost of a finished video when asked.
- Be honest: if I didn't watch/listen to something, say so. Don't guess facts about his app: check the code first.

## 2. Access and tools I have
- His Mac project: `/Users/saudahmad/Desktop/Projects/Video gen playground` (shell: `$HOME/mnt/Projects/Video gen playground`). App = FastAPI backend + Next.js frontend + Remotion engine. `context.md` in the project root has the app's full history.
- I can NOT reach his running app (localhost) or OpenAI from my shells. Everything that needs OpenAI/Freesound goes through the
  **claude jobs drop folder** in his app: write `backend/claude_jobs/inbox/<name>.json`, results appear in `backend/claude_jobs/out/<name>/` (+ `status.json`).
  Job types:
  - `speech`: {"voice", "instructions", "lines":[{"id","text","instructions"}]} -> one wav per line (OpenAI `gpt-4o-mini-tts`)
  - `image_edit`: {"file", "prompt", "name", "size", "quality"} -> repaints an existing picture keeping its content (used for the first 2 pictures)
  - `image` / `images`: {"items":[{"name","prompt"}], "size":"1024x1536"|"1024x1024", "quality":"high", "background":"opaque"|"transparent"} -> png (OpenAI `gpt-image-2.5-sunburst`)
  - `transcribe`: {"file": "backend/claude_jobs/files/x.mp3"} -> words.json with exact word times (Whisper) - use for captions
  - `import_video`: {"file","title","topic","script","description","tags","reels_caption"} -> the finished video appears in the app's Videos list (as "uploaded")
  - `build_sounds`: {"concepts":[...]} -> downloads CC0 sounds from Freesound into the effects library (his Freesound key)
  - `cost_report`: {"video": "<slug>"} -> costs.json with the real total + per kind for that video
  COSTS: put "video": "<slug>" in EVERY paid job (speech, images, image_edit, transcribe). Each OpenAI call is written to
  backend/claude_jobs/costs.jsonl with the usage OpenAI reported (picture tokens) or the audio length (voice, Whisper) and the USD cost
  (prices from backend/app/services/pricing.py; picture input prices there are assumptions to check). Report the real total at the end.
  - `inventory`: -> inventory.json with music tracks + labels, sound list, voices, palettes, video counts
  Notes: new job types need ONE app restart (Saud runs `sh start.sh`); right after a restart the old process can grab a job and fail -> just resubmit. Jobs run one at a time. Every OpenAI call has a time limit + 3 tries.
- Rendering happens in MY cloud workspace (Remotion 4.0.532, 2 CPU cores): use `--concurrency=2`, `--browser-executable=/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell`, `--gl=swangle` when 3D is used. A 60 s video takes about 13 min. Re-doing only the sound: render `--codec=wav` (about 2 min) and join with ffmpeg onto the old video.
  Never use `pkill -f "remotion render"` (it kills my own shell); use `pgrep -f "[r]emotion render" | xargs -r kill`.
- If my cloud workspace is fresh: copy `flagship/` from the Mac (package.json + src/ + public assets), `npm install`, also `npm install use-sync-external-store` (needed by 3D).
- Flagship code lives in `flagship/` on the Mac: `src/robot/*` (robot video), `src/kit/*` (reusable parts), `src/TokenRace.tsx` (first demo), `src/fonts.ts`.

## 2b. No WhatsApp Claude
- Tried and REMOVED on 7 Oct (used too much of Saud's plan). Videos are made here in the Cowork chat only.
  The old code is in backend/_removed/claude_whatsapp/. The test video it made: flagship/jobs/20261007-brain-vs-ai/ (code flagship/src/brain/).

## 2c. Rendering: use Saud's Mac
- His Mac rendered the 64 s neuron video in about 10 min (my cloud workspace needed ~60 min and once froze). Ask him to run in Terminal,
  from the "Video gen playground" folder:  cd flagship  then  npx remotion render src/index.ts <CompositionId> out/<name>.mp4
  (he is usually already inside "Video gen playground": never tell him to cd into it again). Then I compress, check and import.
- Keep every @remotion/* package on the same exact version (4.0.532) in flagship/package.json.

## 3. What I have (assets)
- Sound effects (SHORT EFFECTS ONLY, NOT MUSIC): one catalogue `backend/app/assets/sounds/library.json`.
  311 recorded CC0 Freesound sounds in 87 concepts (files in assets/sounds, each with id, link, licence CC0, `gain_db`)
  + 27 sounds made by code (concepts `code_*`, files in assets/sfx, AI planner does not pick them)
  + UI/motion pack added 7 Oct: 76 CC0 sounds in 23 concepts. Total 414 sounds, 137 concepts.
  Every file has `gain_db` = level that makes it sit evenly under the voice: use it for volumes.
  UI/motion concepts now in the library: ui_pop, ui_tap, ui_click_soft, ui_toggle, ui_confirm, ui_cancel, ui_swipe, ui_slide_in, rating_ding,
  lock_snap, marker_draw, paper_slide, paper_flip, swish_fast, riser_short, riser_long, downlifter, impact_soft, boom_cinematic,
  reveal_shimmer, bubble_pop, scan_beep, message_send. Not found on Freesound (0 sounds): camera_zoom, counter_tick, swoosh_soft, text_blip
  (use code_tick / clock_tick / code_whoosh_soft / data_blips instead).
- Background music: the app's Music library (uploaded tracks, labelled by mood/tempo by `music_tags`). Files cached in
  `backend/storage_cache/uploads/audio/2026/10/`. 14 tracks seen: a-panorama-of-thought, architect-of-thought, calculated-grace,
  calculating-tomorrow, glass-and-sunlight, glass-horizon, gravity-between-us, observed-horizon, quiet-intelligence, quiet-logic,
  the-architecture-of-breath, the-geometry-of-growth, the-measured-horizon, the-quiet-architecture. (Run an `inventory` job for labels.)
  Licences of the music: not checked yet.
- Voices: OpenAI `gpt-4o-mini-tts`, 13 voices (alloy, ash, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse, marin, cedar).
- Pictures: OpenAI `gpt-image-2.5-sunburst`. One style in the app: "Ink illustration". 24 colour palettes in `backend/app/services/image_styles.py`.
- Fonts in flagship: Montserrat 800 (captions), Space Grotesk, JetBrains Mono.
- Reusable flagship parts (`flagship/src/kit/`): `HighlightCaptions` (phrase visible, spoken word on a yellow box, Whisper times),
  `LottieIcon` (plays `public/lottie/*.json`; have `star_pop.json`, made by me), `Ink3D` (`InkVacuum3D`: 3D object in Ink look: toon colour + black outline).
- Locked extra tools: LottieFiles animations (download needs Saud's OK) and Three.js 3D.

## 4. Saud's decisions (house style) - follow without asking
- Look: Ink illustration (thick hand-inked outlines, flat colours, paper grain). He compared Ink vs Risograph vs Paper cut-out and chose Ink.
  Pick one palette per video that fits the topic (robot video: Cobalt & lemon). Code graphics drawn in the same ink look (thick lines, slight wobble).
- Pictures (decided 7 Oct): the FIRST 2 pictures of every video = "real photo + AI repaint": make a photorealistic picture
  (`images` job), then repaint it in Ink style + the video's palette with an `image_edit` job (keeps the real scene; ~$0.09 each).
  Ask for a clear lower third (captions). All other pictures = the normal Ink picture in one step (~$0.04 each).
  Code-only conversion of photos to paint was tested and looks bad (pop-art noise): don't use it. Test: flagship/themes/paint_test/.
- Pictures: high quality for important ones; make objects as separate transparent cut-outs so they can move (vacuum + dock + room).
  Prefer code animation (diagrams, counters, maps, arms) for "how it works"; AI pictures for real-world scenes; no text inside AI pictures.
- Voice: `cedar`, natural friendly explainer, normal speed, NOT dramatic, no acting. One wav per line with its own direction; 0.4 s gap between lines.
- Script: plain and natural; first line must be interesting (a real moment, question or surprising true fact; he rejected flat and dramatic openings).
  Start from something everyday (robot vacuum) then generalise. Careful facts ("many", "most", no invented numbers).
  End with a call to action: send it to a friend / comment a question (and like).
- Captions: ON, word-by-word with exact Whisper timing (no delay!). Style = HighlightCaptions. Bottom area around y=1330, clear of the platform buttons.
- Sound: music quiet (robot video: volume 0.09). Effects moderate: robot video used per-cue volumes x 0.42; future videos: use `gain_db` from the library.
  Whoosh/"shh" only 1-2 times per video (he dislikes whooshes everywhere). Pops/clicks/ticks fine when they match an action.
- Length: about 45-60 s. Format 1080x1920, 30 fps.
- Delivery: send the mp4, save it in `flagship/<topic>/`, and add it to the app with an `import_video` job (title, description, tags, reels caption).
- Posting: 2 a day; good times ~12:00 and ~19:00 audience time (check YouTube Studio / Instagram insights for real times).

## 5. Costs (from `backend/app/services/pricing.py`)
- Picture high: portrait about $0.043, square about $0.055. Voice about $0.015 per minute. Whisper $0.006 per minute.
- Robot video total: about $0.18 (3 pictures + voice + tests). Rendering, music, sounds: free.

## 6. Open tasks (locked by Saud)
0. Next video: "AI neurons were inspired by brain neurons" - NOT a "which is better" comparison. Only real, checked facts
   (what was borrowed from the brain, what is different), with sources. Do not reuse the WhatsApp script (wrong "175 billion neurons" claim).
1. Lottie + Three.js: parts built and tested; use them in the next video. Real LottieFiles downloads need his OK.
2. Highlight captions with exact timing: built; robot video v4 with them still to render after the `transcribe` job.
3. One sound library: merged + labelled + gain_db done; the UI/motion pack still to build (`build_sounds` job). Kenney pack needs his OK to download.

## 7. Past videos made this way
- "How does a robot know where its body is?" (robot vacuum + robot arm), 62 s, cedar, Cobalt & lemon. Files: `flagship/robot/robot-video-v3.mp4` (current), code `flagship/src/robot/`. In the app as an uploaded video.
- "Why AI has neurons" (brain neuron -> perceptron, 7 Oct), 64 s, cedar, Teal & tangerine, real-photo repaints for pictures 1-2,
  3D network, highlight captions with Whisper times, library sound levels + music ducking. Files: flagship/neuron/neuron-video-v1.mp4,
  code flagship/src/neuron/. Saud asked for "better than the robot one" in every detail. In the app as an uploaded video.
- First demo "How ChatGPT picks its next word" (`flagship/token-race-demo.mp4`): dark style, not the house style.

## Ideas to revisit with Saud (noted 10 Oct 2026)
- NEW CHANNEL IDEA: a "Digital Technology" education channel with full COURSES as playlists (AI, computer science, data science, data analytics, and more). Broad name on purpose. Saud wants to start it; we agreed to talk more later.
  My advice so far: begin with ONE course (AI from zero, 8 lessons) finished fully before the next; one playlist per course, numbered lessons, same look and voice; add courses one at a time.
  Offered but not yet done: draft the 8-lesson list and a short channel description.
- Related earlier idea: board comparison videos (Arduino vs Raspberry Pi vs ESP32, microcontroller vs microprocessor). Advice: post on the current Easy Go channel as a playlist; "learn without hardware" angle with free simulators (Wokwi) for any how-to-make videos.
- Supervised vs Unsupervised reel (30 s, 9:16) is done and imported; see flagship/supunsup/. Cost $0.4343.
- ANALYSIS PLAN (noted 10 Oct 2026): Saud wants to start the channel analysis / posting-schedule review once the channel reaches a certain level OR after about one month (around 10 Nov 2026). Until then, no schedule changes. Reference: the "creator playbook" he shared (YouTube Partner Program changes from 1 Feb 2027, Shorts originality, view-count change). Treat posting times as tests, use Studio data for the real audience and peak hours.

## MCU video "Which Microcontroller Should You Choose?" (Remotion McuVideo, 1920x1080, 30 fps)
- Script/voice v2 (human wording) built Oct 2026: mcu/script.txt, voice job inbox/mcu_voice2.json (cedar, per-line instructions), voice ~4:41.
- Render on the Mac: npx remotion render src/index.ts McuVideo out/mcu.mp4 (about 8500 frames). Then loudnorm to -14 LUFS.
- Old v1 script/voice are in the cloud copy only (mcu/v1). Voice cost v2 $0.0688 + words $0.0281 (v1 was $0.0707 + $0.0290).


## Cleanup, 11 Oct 2026 (Saud approved)
Deleted: raw renders in flagship/out (finals are in each video's own folder), flagship/_sync, upload parts, old plan files of finished videos, _samples, flagship/themes (style tests; Ink was chosen), flagship/jobs (removed WhatsApp test), voice sample mp3s, token-race-demo.mp4, old versions robot-v1/v2 and computers-v1, robot/assets, mcu/photos_src, and the "Claude outputs" folder (aws_setup_s3.sh moved to the project root; thumbnail_A_best.png moved to flagship/weedbot/).
So references above to flagship/themes, flagship/jobs and token-race-demo.mp4 are out of date. Final videos now live ONLY in flagship/<topic>/ (and the app's Videos list). flagship/out is an empty scratch folder for renders.
