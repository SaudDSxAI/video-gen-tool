# SHARED RULES (one rulebook for BOTH channels and BOTH Coworks)

## FOLDER STRUCTURE (changed 20 Oct 2026, Saud's request) -- read this first
- `flagship/` was renamed to `studio/` (the Remotion code project: src/, public/, node_modules, claude_memory/). A `flagship` link
  still points to it so old commands keep working; use `studio/` in everything new.
- ALL video files now live in `videos/` (project root): one folder per video, playlists hold one sub-folder per episode.
  Full layout and commands: `videos/README.md`. Renders are `<slug>_vNN.mp4` (never overwritten), upload copy `<slug>_vNN_publish.mp4`,
  thumbnail `<slug>_vNN_thumbnail.png`, script `<slug>_vNN_script.md`. Inputs in `assets/`, job results in `jobs/`, QA/tests in `work/`.
- Per-video plan: `videos/<slug>/plan.md` (the old claude_memory/plans/ folder is gone). New video: `python3 tools/video.py new "<Title>" --channel ...`.
- Render command for Saud: `cd "$HOME/Desktop/Projects/Video gen playground" && python3 tools/video.py render <slug>` (files the render as the
  next version). Loudness: `python3 tools/video.py publish <slug>`. Import jobs point at `videos/<slug>/<slug>_vNN_publish.mp4`.
- Remotion assets of a video live in `videos/<slug>/assets/remotion/<name>/`; `studio/public/<name>` is a link to it (code unchanged).
  Shared libraries (studio/public/sfx, studio/public/weedbot/sfx, lottie) stay in studio/public.
- App jobs: add `"video": "<slug or old alias>"` and the results land in `videos/<slug>/jobs/<job>` (out/<job> links there).
- Old paths in older notes (flagship/out/..., flagship/dt/<x>/, claude_jobs/files/...) are history; where a file went is in
  `videos/_migration/log.jsonl`. Channel-level docs from flagship/dt/ (NOTES, INSTRUCTIONS, STYLE, TOPIC_MAP) are in studio/channels/saud-ahmad/.
- CLOSE-OUT now: delete inside the video folder only (plan.md, raw `_vNN.mp4` renders that have a publish copy, work/, jobs/, heavy assets);
  keep `_publish.mp4`, thumbnail, script, captions, video.json, timing/words json and the Remotion code.


Last updated: 11 Oct 2026. Saud's decision: everything is the same for both channels, and either Cowork can work on either channel however he wants.
The ONLY differences are (1) the channel label shown in the app and (2) each channel's own visual style. Those live in IDENTITY_EASYGO.md and IDENTITY_CHANNEL2.md.
Either Cowork may edit these shared files: ADD or fix lines carefully (read first, change only what is needed, never wipe a file).

## Which channel is this video for? (ASK FIRST, every time)
- Saud runs TWO channels: **Easy Go** (tech/science reels and videos) and **Saud Ahmad** (his own channel, made about a year ago: AI engineering, AI, data science and similar general videos). Both Coworks manage both channels.
- Whenever Saud gives a video idea or topic, the FIRST thing to do is ask: "Which channel is this video for: Easy Go or Saud Ahmad?" (use the question tool, two options). Do this before discussing the script, even if a Cowork's default seems obvious. Do not guess. Skip the question only if he already named the channel in the same message.
- Then read the matching IDENTITY file (label, file prefix, folders, visual style) and follow it.

## The label (the only thing that differs in the app)
- Every video imported into the app shows its channel: (a) the FIRST tag in `tags` is the channel name ("Easy Go" or "Saud Ahmad"), (b) the `topic` field starts with "[Channel name] ", (c) the video's line in VIDEO_LOG.md names the channel.
- The app has no separate label field. If Saud wants a real one later, that is an app change: ask him first.

## Talking with Saud
- Saud writes Hindi, Urdu, English or a mix. ALWAYS answer in English: simple, short, plain words, no jargon. Progress messages short. One question at a time. Use the question tool only for decisions that are really his.

## How we make a video (Saud's workflow)
1. Saud gives a topic. FIRST ask which channel it is for (rule above). Then we DISCUSS it.
2. Together we design: script -> visuals -> colours -> duration -> voice style -> music/sound feel. Nothing is final until he says yes.
3. When the plan is agreed, I write it to `claude_memory/plans/<prefix><slug>.md` (Saud Ahmad channel videos start with dt_) (script, scene list, colours, duration, voice notes, sound notes, status). This is TEMPORARY memory so the plan survives a long chat. I update it as decisions change.
4. I build the video from that plan file (re-read it before each step).
5. CLOSE-OUT RULE (agreed with Saud, 11 Oct 2026). While a video is being made, keep everything (plan, pictures, voice files, music copy, renders, transfer files).
   a. When the video is finished and pushed to the app (import_video done, cost_report done): add the entry to VIDEO_LOG.md. Do NOT delete yet. Ask nothing; Saud often asks for small fixes after he sees it.
   b. When Saud says the video is FINAL (not only imported), show him the delete list and then delete it (ask first if anything is unclear):
      DELETE: the plan file in claude_memory/plans/, raw render in studio/out/, transfer files (.tgz, parts, _sync), studio/public/<video>/ pictures + voice.wav + music copy + other heavy assets, per-line voice wavs and pictures in backend/claude_jobs/out/<video job folders>, the mp3 and mp4 copies for that video in backend/claude_jobs/files/.
      KEEP (tiny or needed): final mp4, captions .srt, thumbnail, script.txt, voice/picture job .json files (the prompts), build_voice.py / align.py copies, the video's Remotion code in studio/src/<video>/ (reused as a pattern; if it is ever deleted, also remove its lines from Root.tsx), timing.json and words.json (small), backend/claude_jobs/costs.jsonl and the done/ job files, and the app's own copy (Videos list).
      Mac rm is blocked: call device_request_delete_permission once per session.
   c. If Saud asks for a fix after the clean-up, say plainly that the pictures/voice must be regenerated (give the rough cost) before redoing.
6. Checkpoints he approves: script, voice, pictures, finished video. Small fixes after that: just do them.

## Standing preferences (from Saud)
- Music quiet and ducked under the voice. Whoosh sounds at most 1-2 per video. Pops/clicks/ticks only when they match an action.
- Report the real cost (cost_report job) at the end of every video.
- Be honest about what I did not watch or listen to. Verify facts; do not invent numbers.
- Ask before downloading anything from the internet (file, source, size). Never delete his files without asking.
- No Higgsfield.
- Never tell him to cd into "Video gen playground" (he is usually already in it); render command starts from the flagship folder.

## Voice rules (always apply)
- Every sentence is its own speech line with its own delivery note, matched to that sentence and to the video's mood. A different voice per line is allowed (characters). House voice: cedar.
- Joining lines: never overlap or cut. Each sentence must fully finish before the next starts. Trim gently (threshold about 0.004, keep 0.05 s before and 0.12 s after), 12 ms fades, about 0.2 s gap. If time is short, compress long pauses INSIDE sentences, do not speed the voice up.
- Always check after joining: transcribe and confirm EVERY script word is present, no clipped ends, no overlaps (compare line starts/ends in timing.json). Fix before showing Saud.
- Everyday spoken English, no stock phrases. Voice style fits the video type: Short = quick and clear; lesson = calm and patient; reels = natural, not dramatic.

## Keep the two channels looking and sounding DIFFERENT (Saud, 12 Oct 2026)
The Saud Ahmad channel must NOT look or sound like Easy Go. Each channel has its own brand: Remotion look, colours, fonts, caption style, motion, sound effects and music. Before building, check the channel's IDENTITY file for its brand and its "avoid" list.
- Remotion: separate code folders per channel (Easy Go: src/<topic>/, Saud Ahmad: src/dt_<video>/). Write NEW components for the Saud Ahmad channel; copy only the mechanics (word timing, caption timing, ducking), never the Easy Go look (HUD frames, cyan/amber glow, glitch slices, chapter bar).
- Colours: each channel has its own palette and fonts, written in its IDENTITY file. Never use one channel's palette on the other.
- Sound effects: each channel has its own SFX family (a small set of sounds it always uses), so a listener can tell the channels apart. Do not reuse the other channel's sounds for the same jobs (hits, pops, transitions).
- Music: each channel uses different tracks. Record the track used per video in VIDEO_LOG.md (notes column) and do not use a track the other channel already uses.
- Voice: house voice is cedar for both unless Saud says otherwise; delivery style can differ per channel (see IDENTITY files).
- If a brand item is still "not chosen" in an IDENTITY file, propose 2-3 options as stills/samples and let Saud pick before building, then write the choice into the IDENTITY file.

## Cleanliness (shared folder)
- Temporary things (transfer .tgz/parts, sync folders, raw renders, plan files) are deleted at the close-out. Do not leave scripts only in a cloud workspace: copy script, job json files, build_voice.py and align.py into the channel's video folder on the Mac.
- Unsure about deleting something: ASK Saud first with a clear list.


## Saud's instructions of 13 Oct 2026 (MUST follow)
1. NEVER reuse another video's look without asking. The gaming HUD theme (cyan + amber, HUD frame) is for gaming videos only. For every new video, propose 2-3 style options (colours, fonts, look) as stills and let Saud pick BEFORE building. If anything is unclear, ASK first; do not assume.
2. AI pictures: use OpenAI images (gpt-image, about $0.04 each at 1024x1536 high) on BOTH channels wherever a picture makes the video more attractive (real people, places, objects, scenes). Not needed for pure diagrams or charts. In the plan, list which scenes get a picture, the prompt idea and the cost. Look at every picture before using it.
3. Sync (no delay between voice and pictures). Saud confirmed it is fixed in dt_llm-finetuning; do this in EVERY video: every picture starts 0.15 s BEFORE its word (LEAD in w()), entrances last at most 0.3 s, voice is voice.wav (48 kHz) not mp3, word times are checked against the voice energy and fixed by hand (Whisper can be 0.2-0.4 s late, see LESSONS A3), sound cues go with the picture, and after the render cross-correlate the voice (offset must be under 0.03 s) and check stills at word start.
4. Voices: Easy Go = OpenAI voice (cedar). Saud did not like ElevenLabs stock voices (Adam, Josh, Antoni) for Easy Go. Saud Ahmad channel = his ElevenLabs clone (UZuU1NeQ0A4uZ9kyaTTc, eleven_v4).
5. Loudness: give Saud the -14 LUFS file to upload. (He uploaded the raw dt_llm-finetuning v2 render at -18.6 LUFS.) When he says it is rendered, normalise first and send the final file.
6. When Saud says a video is uploaded, push that same file to the app (import_video). import_video always makes a NEW entry; tell him an older entry of the same video is still in the Videos list so he can delete it there.

## ElevenLabs cloned voice (Saud, 13 Oct 2026)
- Saud cloned a voice in ElevenLabs. Voice ID: ZArgKWntz2vg177HYxl5 (LearnDigit channel). ELEVENLABS_API_KEY is already set in backend/.env.
- Job type: speech with "provider":"elevenlabs", "voice_id":"ZArgKWntz2vg177HYxl5" (see header of backend/app/services/claude_jobs.py). Billed in ElevenLabs credits (characters), not dollars; cost shows as 0 in cost_report, so report characters used.
- EVERY TIME voice is needed, ASK Saud which voice: the cloned ElevenLabs voice or the OpenAI voice (cedar etc.). Do not assume. He decides each time.
- All voice rules above (per-line notes, no overlaps, transcript check) still apply. v3/v4 models take emotion as [tags] in the text; older models use stability/similarity/style/speed settings.
- UPDATE 13 Oct 2026: LearnDigit ElevenLabs voice changed to voice_id c6SfcYrb2t09NHXiT80T (replaces ZArgKWntz2vg177HYxl5; the screenshot showed that old ID's voice name as "Jarnathan - Confident and Versatile"). Saud's ElevenLabs configuration from his screenshot: model Eleven v4, stability about 0.50, similarity about 0.75 (read from slider positions, not exact numbers), language Auto. v4 takes emotion as [tags] in the text, e.g. [confident], [chuckles], [leaning in]. Job: model "eleven_v4", stability 0.5, similarity 0.75.

## Channel + voice check (Saud, 13 Oct 2026, RAG video)
- The RAG long video ("Types of RAG Explained") is for **Saud Ahmad** and is made by Easy Go Manager. Saud cancelled the other Cowork's LearnDigit RAG build; its files were deleted on his request (13 Oct). The other Cowork's notes about "LearnDigit" (name, voice c6SfcYrb2t09NHXiT80T) are separate: do not mix them. If a video's channel is unclear, ask.
- Saud Ahmad voice = the clone used in the fine-tuning reels: UZuU1NeQ0A4uZ9kyaTTc (eleven_v4, stability 0.5, similarity 0.75).

## Three channels (Saud, 15 Oct 2026) - MUST follow
- Saud has THREE channels: **Easy Go**, **Saud Ahmad**, **LearnDigit**. Always ask which one for every new idea (the old "two channels" idea was wrong).
- App tabs (frontend/src/app/(app)/videos/page.tsx): Easy Go, Saud Ahmad, LearnDigit. The old "Other" tab is gone: a video with no label now shows in Easy Go.
- The tab comes from the label: topic starts with "[Easy Go] " / "[Saud Ahmad] " / "[LearnDigit] ", or the FIRST tag is the channel name. Always set both on import_video.
- LearnDigit voice: ElevenLabs c6SfcYrb2t09NHXiT80T, eleven_v4, stability 0.5, similarity 0.75 (the Arduino and AI Agent videos). Saud Ahmad voice = Saud's clone UZuU1NeQ0A4uZ9kyaTTc. Easy Go voice = OpenAI cedar.
- LearnDigit videos today: What Is an AI Agent? (aff106f5), What Is Arduino? (97a3a386, a0a1fe4f). Saud Ahmad: the dt_ reels and RAG.
- UPDATE 15 Oct 2026: Saud cloned a NEW LearnDigit voice: ElevenLabs **QH7aWzMUvUy1UiA5ZZV1**. Use it for all NEW LearnDigit videos (eleven_v4, stability 0.5, similarity 0.75 until he says otherwise). The older LearnDigit voice c6SfcYrb2t09NHXiT80T was used for the AI Agent and Arduino videos only.

## NEVER use Higgsfield or any outside paid service (Saud, 16 Oct 2026) - MUST follow, ALWAYS
- Saud stopped me when I tried Higgsfield. His reason: it is an outside service that is not part of his app. Use ONLY the app's own tools (claude jobs: image, images, image_edit, speech, transcribe).
- Never call mcp__higgsfield__* tools, and never use any other outside or paid service for pictures, voice or video, even for a cost check. If a task seems to need one, ask Saud first.
- All AI pictures (project ideas, sensors, motors, drivers, any part with no real photo) go through the app's image job. Show the cost, look at every picture before use.

## Title + description file (added 26 Oct 2026)
Every NEW video: save the final title and description as `<slug>_vNN_text.txt` in the video's folder (format: TITLE / DESCRIPTION / TAGS). The app's "Open YouTube Studio" button puts it into the "To Post" folder with the video and thumbnail (only that one video stays in To Post). Do not put unrelated hashtags in the title.

## Real tool logos (Saud, 26 Oct 2026; applies to Easy Go, Saud Ahmad AND LearnDigit)
When a video, thumbnail or any picture talks about an existing tool or company (Claude, Notion, Google, GitHub, Canva, ElevenLabs, n8n, Arduino, ...), show that tool's ORIGINAL official logo, not a letter or a made-up icon. Example: a video "How to do X with Claude" gets the real Claude logo in the thumbnail and in the scenes.
How to do it:
- Keep one logo library: `flagship/assets/logos/<tool>.svg` (or .png). Check it first; reuse what is there.
- Get a logo only from the brand's own press / brand-assets page (or its official site). Ask Saud before downloading (state file name, source, size). Save the source link in `flagship/assets/logos/SOURCES.md`.
- Place the real file unchanged (no redrawing, no recolouring, no distortion, enough clear space). Never draw a logo by hand in code or ask an image model to paint one.
- If no official file can be found, tell Saud and ask; do not invent a substitute and call it the logo.
- Write the logo list into the video's plan.md (which tools, which files) and check it in the final stills.

## CHANNEL FOLDER RULE (Saud, 27 Oct 2026) — for every Cowork, especially LearnDigit
The app shows a video under the channel written in its OWN folder (`videos/<slug>/video.json` -> "channel"). A video with no channel shows under Easy Go. So for EVERY new video:
1. Make the folder first with the channel: `python3 tools/video.py new "<Title>" --slug <slug> --channel "LearnDigit"` (or "Easy Go" / "Saud Ahmad"). Never let a render create its own folder without a channel.
2. Check `videos/<slug>/video.json` shows the right "channel" before you tell Saud to render.
3. On import_video set topic "[LearnDigit] ..." AND first tag "LearnDigit".
4. After import, confirm the video appears in the right tab in the app. If it is in Easy Go by mistake, set "channel" in its video.json (the app follows the folder within about 10 seconds).
Never put LearnDigit or Saud Ahmad videos in the Easy Go tab.

- BOTTOM SAFE ZONE (all channels): no captions/text/key visuals below y=1480 of 1920 or right of x=970; Shorts UI covers it. See LESSONS_LEARNED.md.

- NATURAL VOICE (all channels, Saud 8 Nov 2026): record in paragraph clips (2-4 sentences, one idea), stability 0.5, few commas, spoken-style script, no letter-spelling tricks, no speed-up. Details in LESSONS_LEARNED.md.

## RULES DECIDED IN THE A* AND K-MEANS VIDEOS (Saud, Nov 2026) - ALL CHANNELS
Structure
- Start with the opening (A*: the map filling). The voice-over starts ONLY after the opening animation AND its music/sound have fully finished (A*: after the white line is drawn, about 9.4 s). Never let the voice overlap the opening sound.
- Keep the opening/demo separate from the explanation. Define the idea (what it is, what it is for) on the opening backdrop, then switch to a NEW clean background with a clear context line ("Let's start with an example").
- Do not mention example values before the example ("K is two" only as "in this example").
- Explain each term one by one in a good order BEFORE solving. Then solve ONE problem from start to end. Do not repeat rules or explain the same thing twice. Keep everything as easy as possible; remove hard things.
- Do not name every place/item in the voice. Say "this place". Names only for start, goal and the final answer. Names can show on screen.
- Show formulas VISUALLY for one example (draw the legs/steps and the numbers), do not only say them.
- Use "Step one / two / three", never "Move one".
- Explain how a parameter is chosen (e.g. K is our choice, start centers are random points, a different start can give different groups).
- Length: under 3 minutes for these explainers.
Voice and sound
- Natural-voice rules in LESSONS_LEARNED.md apply (paragraph clips, stability 0.5, few commas, no letter-spelling tricks, no speed-up). Always send Saud the voice to listen BEFORE building the picture.
- Sentence/caption rule stays: a caption never crosses into the next sentence.
- Each video gets its own sound family; voice at least 15 dB above music/sfx. A* keeps the old map-opening sound.
Layout and platforms
- Bottom safe zone (see LESSONS_LEARNED.md): nothing below y=1480 or right of x=970. Instagram Reels grid shows only the middle 3:4 (y 240-1680); Meta's own safe zone is looser-than-ours at the bottom (about 670 px). Saud has not yet decided on a tighter layout: ask before changing.
- Vertical 1080x1920 (9:16) is right for Shorts and Reels. Thumbnails: a vertical still (opening picture + big title + one-line tag in the MIDDLE) and a 1280x720 version.
- Posting: each channel gets its OWN Instagram account (Creator type), not Saud's personal one. Saud Ahmad page created Nov 2026. Descriptions: YouTube = title + short text + 5 hashtags; Instagram = hook question + one line + "Follow for more" + 5 hashtags.
Working style
- When Saud reports a problem, look for ALL the causes (compare with a channel that works, e.g. LearnDigit), not only the one he guessed, and tell him in a few words before changing anything.
- When he says "tell me before doing anything", answer in a few short points and wait.

## VIDEO FILES: ONE FOLDER, NUMBERED VERSIONS, NOTHING DELETED (Saud, 10 Nov 2026) - ALL CHANNELS
Why: Saud could not tell which file to upload, and one video sometimes got two folders (LearnDigit). Root causes fixed in code (video_library.py, tools/video.py), not by patches.
1. ONE folder per video: `videos/<Channel>/NNN_<slug>/`. Video, thumbnail, script, text, captions, assets, jobs all live inside it. Never create a second folder for a new version or a "-v2", "-raw", "-final" name. A new version is a new NUMBER inside the same folder.
2. Versions are numbered: `<slug>_v01.mp4`, `_v02.mp4`... The HIGHEST number is the latest. The file Saud uploads is `<slug>_vNN_publish.mp4` of the highest number.
3. Older versions go to `old/` inside the same folder. NOTHING is deleted until Saud says FINAL; then show the delete list first and wait for approval.
4. Always render through the tool, never by hand-naming files: `python3 tools/video.py render <slug> --entry ... --comp ... -- <remotion args>` then `python3 tools/video.py finish <slug>` (makes the -14 LUFS upload file, tidies old versions, checks, prints "UPLOAD THIS: <path>"). Use `tools/render_template.sh` as every video's render.sh.
5. Before telling Saud to render: folder exists with the right channel (`video.py new ... --channel`). After he renders: run `python3 tools/video.py check`; it must say OK. Tell him the exact UPLOAD THIS path.
6. Files with unknown names are never given a new folder: they are moved to `videos/_unsorted/` and logged.
7. Existing duplicate folders are merged or removed ONLY after Saud approves a list.
8. LANGUAGE: always answer Saud in English in every channel, whatever language he writes in (Hindi, Urdu or English).

## RULES DECIDED IN THE GENETIC ALGORITHM VIDEO (Saud Ahmad, 028)
- THE OPENING IS A HOOK, NOT AN INTRO. Maximum about 6 seconds. It must be entertaining by itself: a surprise or a curiosity gap in the first second (example: "62 tries, not 456,976").
- Put ONE spoken line in the user's voice over the hook (about 4-6 s). A silent opening is the weakest hook. Impacts land in the voice pauses so they never cover words.
- Hook style: cinematic. Dark start, heartbeat/drone, ticking that speeds up, a riser, a short near-silence just before the big hit, then a boom + flash + colour flip, camera push-in and a small shake. Only ONE whoosh. Then title slam, then the explanation.
- Do not explain inside the hook (no parents/crossover etc.). The explanation comes after. Hook = one idea and one number.
- Before building the opening, propose 2-3 ideas, ask which one. The user rejected "same dots / same look as the last videos" three times: each new video needs a NEW visual world (not dots, not the same colours as the last two videos).
- Colours: ask with a palette sheet (render real stills in 5-6 palettes) instead of guessing. Avoid dark navy + neon (looks "AI"), blue backgrounds and grid backgrounds. Chosen for Genetic Algorithm: cream paper + ink black + orange.
- Layout idea that worked: a 3D rotating object on one side, the algorithm running on the other side.
- Script writing: when the user pastes his own script, check the concept and then only fix voice problems (no letter spelling like "C O", no colons, no tiny fragment lines, no exclamation marks).
- Thumbnail: build both vertical (1080x1920) and wide (1280x720), same style as the video, one big claim ("62 TRIES"), safe zones respected.
