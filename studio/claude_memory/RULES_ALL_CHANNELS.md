# RULES FOR ALL CHANNELS (Easy Go, Saud Ahmad, LearnDigit)
Current rules only. One version of each rule. When Saud changes a rule, edit the line here in place (see START_HERE.md section 3). Channel files can override a rule for their channel. Dates show when Saud set or last changed a rule.

## 1. Talking with Saud
- He writes Hindi, Urdu, English or a mix. ALWAYS answer in English, every reply, every channel: simple, short, plain words, no jargon (10 Nov 2026; he has repeated this many times). Check before sending: is it English?
- One question at a time. Use the question tool for decisions that are really his. If he rejects the tool, follow his typed words.
- When he says "tell me before doing anything": answer in a few short points and wait.
- Be honest: say what you did not watch or listen to (stills only, no sound). No excuses: use the app first (see CAPABILITIES).
- EASE FIRST (Saud, 15 Nov 2026): everything is built to make video making easy for him. In the Studio app he gives a change in plain words; Claude finds where it belongs, makes it, renders that scene, and replies in ONE short line ("Done: sensors are bigger, soft click added at 0:15"). No internal details (sizes, files, code, render settings) unless he asks. He may describe things loosely: work out what he means from the video itself. Input comes ONLY from the chat; the Studio page is the visual map he points at (labels S/V/T/FX/M/A), see studio_mcp/SESSION_PROMPT.md. Every video gets edit/scenes.json + edit/map.json so the page shows it.
- When he reports a problem: look for ALL causes (compare with a channel or video that works), tell him the causes in a few words, write the lesson the same turn (START_HERE section 3), then fix. When he says a word or moment is wrong, ask WHERE (time) first.

## 2. Workflow for every video
- STEP 0 (Saud, 2 Dec 2026): before ANY video work, run `python3 studio_mcp/cli.py doctor` (app running? website, keys, ffmpeg/node, Remotion, disk). If the app is off OR doctor says it was started inside an editor (Antigravity / VS Code terminal: renders fail there): Saud ALLOWS Claude to (re)start it: with computer use open Finder at the project folder and double-click `Start Video App.command` (computer use cannot type in Terminal), wait about 30 s, run doctor again. If that is not possible, give Saud the start_command to paste into the macOS Terminal app (never an editor's terminal). Fix or report every other problem doctor lists BEFORE starting the video (one short line each, what Saud must do if anything).
1. New idea: FIRST ask which channel (Easy Go, Saud Ahmad, LearnDigit) unless he named it. Never guess from the topic or from which Cowork he is in.
2. Read START_HERE read order, including the channel file.
3. Make the folder first, with the channel: `python3 tools/video.py new "<Title>" --slug <slug> --channel "<Channel>"`. Write `plan.md` in that folder and keep it updated the same turn as every decision (script, palette, voice, sounds, effects, thumbnail, fixes). A new chat must be able to continue from plan.md alone.
4. Order: topic -> verified facts -> script (his OK) -> style options as stills (his pick) -> voice sample, then full voice (his OK) -> Remotion build -> stills check -> STUDIO: write videos/<video>/edit/scenes.json + edit/map.json and render all scenes through the app (`python3 studio_mcp/cli.py render <video> <ids>`, the Mac renders them, Saud watches in the app: Videos -> the video) -> fixes by scene -> final render through the app (`cli.py final <video>`) -> title/description/text file -> SRT -> import -> cost report -> FINAL close-out. NEVER ask Saud to run render.sh or any Terminal command for rendering (15 Nov 2026). LIVE PROGRESS (16 Nov 2026): from the first minute, every step and everything made (facts, script, stills, samples, voice, scenes) is shown in the app with `studio_mcp/cli.py steps/step` and scenes are rendered one by one as they are built; Saud must never wait for the whole video to see anything.
5. Checkpoints he approves: script, style, voice, finished video. Small fixes after that: just do them.
6. ONE video per conversation (2 Nov 2026). Do not carry other videos' details; read them from files if needed.
7. Before each new video, check the newest image / video / voice models (web search) and use them unless Saud says otherwise. Say which model was used and the cost (3 Nov 2026).

## 3. Facts and numbers
- Verify every fact from a source you actually opened. Model memory is not a source. Never invent numbers.
- Every number shown or spoken must be real or measured. Compute it in code or run a quick simulation when it comes from an example (Genetic Algorithm, A*). Write in plan.md where each number came from.
- Never write "all" or "always" without proof. Say what a source does NOT state.
- LearnDigit has an even stricter rule (fact-check table), see its channel file.

## 4. Script
- If Saud pastes his own script: keep his words; check the concept and fix only wrong facts and voice problems.
- Simple spoken English (8th-10th grade), short sentences, one running example, at most 1-2 hard words each explained in plain words.
- "What is X" videos: what it is -> what it does -> how it works -> what it leads to. Do not open with "Here is the problem".
- Teach the PROBLEM before the method, and each question must follow from what was just shown.
- The script is ONE connected story: each part solves the problem the previous part left ("But...", "So...", "Next..."). Check: the first sentences of all paragraphs read as one story.
- Explain each term one by one in a good order BEFORE solving; then solve ONE example from start to end. Do not repeat. Do not mention example values before the example. Use "Step one / two / three". Names in the voice only for the important items; say "this place" for others.
- Explain how a parameter is chosen (e.g. K is our choice). Show formulas visually for one example. Every concept said in the voice is also shown on screen.
- Spoken text: no colons, no quote marks, no exclamation marks, few commas (only where a speaker pauses), no tiny one-word sentences, no letter-spelling tricks ("gee", "aitch"); write plain letters. Write "A-star" with a dash (captions show A*).
- Opening (A* and K-means, Nov 2026): keep the opening/demo separate from the explanation; define the idea, then switch to a NEW clean background with a context line ("Let's start with an example"). The voice never overlaps the opening's own music/sound. Saud Ahmad has a stricter hook rule in its channel file.
- Length: vertical Shorts must be under 3:00 including the end hold. Count words first, then MEASURE the real voice with ffprobe before promising a length. If natural speed makes it longer, tell Saud the trade-off and let him choose. Never cut words silently.

## 5. Voice (production recipe, changed by Saud 7 Dec 2026)
- DEFAULT VOICES (Saud, 2 Dec 2026, confirmed by listening): Saud Ahmad + LearnDigit = Saud's clone `TEpYN06qxmyBK2yyojHx`; Easy Go = Eric `cjVigY5qzO86Huf0OWal`. General videos: ask Saud. Any other voice only when Saud asks.
- ElevenLabs through the app's speech job, the channel's voice (see channel file), model `eleven_v4`, stability 0.5, similarity 0.75, NO emotion tags (tags made lines breathy/whispered).
- ONE TOOL FOR EVERY VIDEO (Saud, 7 Dec 2026): make the voice ONLY with `python3 studio_mcp/cli.py voice <video> [--public <slug>]` (reads script/approved.md). Never copy or write a per-video align / build_voice / gap script again; never hand-edit voice.wav or plan.json timings.
- ONE LINE PER SENTENCE, CHAINED (Saud, 7 Dec 2026; replaces "record by paragraph"): `cli.py voice` sends one ElevenLabs call per sentence, each with previous_text / next_text and its neighbours' request ids, so the voice flows as one take. Multi-sentence lines made ElevenLabs add long pauses and "stuck" sounds inside the line.
- Speed: the channel's `atempo` in channels.json (Saud Ahmad + LearnDigit 1.08, Easy Go 1.0) is applied by `cli.py voice` to every sentence with ffmpeg atempo. Nothing else changes the sound: no silenceremove inside a sentence, no rubberband, no other filter, no other model (multilingual v2 changed his voice and he hated it). ElevenLabs `speed` does nothing on v4.
- Gaps: `cli.py voice` trims ONLY the silence before and after each sentence (found from the real waveform, with a 0.05 s / 0.12 s safety margin and short fades) and puts fixed gaps: 0.25 s between sentences, 0.5 s between paragraphs (per channel: "sentence_gap" / "paragraph_gap" in channels.json). Natural pauses inside a sentence are kept and reported if long.
- NEVER cut inside speech, and never cut or splice audio using Whisper word times (they are 0.2-0.4 s off: words got cut and clicks appeared). If a splice is ever needed, crossfade it and check it against the waveform.
- Output: studio/public/<slug>/voice.wav (48 kHz) + plan.json with TOTAL (video length), voice_end, clips [{id, start, dur, text, para}] and tokens [{clip, w, t0, t1}]. Compositions read these; set a scene's "voice_from": "<sentence id>" in scenes.json and the scene boundaries follow the voice automatically (cli.py resync, run by voice and final).
- Send Saud a short sample first, then the full voice, BEFORE building any picture.
- NEVER make extra ElevenLabs takes, tests, models or settings without asking Saud first and stating the cost (10 Nov 2026).
- After `cli.py voice`: read its report. "words_not_heard" / "check_these_lines" = listen to those sentences (a skipped or mis-read word); "notes" = long pauses inside a sentence; mean_db about -17 to -20 dB. Re-record one bad sentence by running the speech job line again with "force": true, then `cli.py voice` again (everything else is reused). Whisper zero-length words after "of"/"to" are a timing glitch, not bad audio.
- Before any render, `cli.py render` / `final` run `cli.py check` (plan.json TOTAL / voice_end, voice longer than the video, scene frames, missing files): fix what it says; never work around it.
- Cost: ElevenLabs is billed in characters; report characters used.
- If ElevenLabs fails: NEVER switch to OpenAI on your own. Tell Saud why it failed (the error) and ask if he wants OpenAI instead; use OpenAI only after his yes (2 Dec 2026).

## 6. Sync and captions
- Animate on the spoken word: word times from a transcribe job of the final voice (per clip), checked against voice energy; Whisper can be 0.2-0.4 s late. Never estimate times from character counts.
- Pictures LEAD the voice: start 0.15 s before the word, entrance at most 0.3 s. Sound cue lands EXACTLY on the frame of the visual action, never early or late; shift by the sound file's own onset so the hit is on the action (Saud, 13 Nov 2026). A sound or picture after the word is a bug.
- Captions: chunks of up to 5 words, NEVER cross a sentence end, change exactly when the next chunk's first word starts.
- Check before delivering: stills at word start -0.15 / 0 / +0.1 for key moments, and 0.1 s before/after 3 sentence boundaries.

## 7. Sound and music
- Voice must be clear everywhere: voice at least 15 dB above music and effects. Measure the FINAL mix, not the parts.
- Music is only a bed: about 0.03-0.05 under the voice, a small lift in gaps, soft swell after the last word.
- Effects: short (under about 1 s, faded out), soft and natural (pop, tick, click, confirm, ping, slide), only where something clearly happens on screen (about 12 per 60 s), never one per word, no repeat within 1 s. Whoosh at most 1-2 per video. No piano/musical plucks unless Saud asks. Avoid long sounds (error_buzz_1, power_up_2, whoosh_hit_3).
- Each video gets its own small sound family. Keep sounds Saud already approved; never replace them without being asked.
- SAME ACTION = SAME SOUND (Saud, 13 Nov 2026, all channels): every repeat of one kind of action uses the same sound (e.g. every part put on the table = one sound, every wire connection = one sound). Let Saud pick from numbered samples (5 per kind) when a new kind of sound is needed.
- CAUSE THEN EFFECT ON CAMERA (Saud, 13 Nov 2026, all channels): when the cause and its effect are in different places, show the cause, move the camera to the effect, and the effect (e.g. light turns ON, with its relay click) happens the moment the camera arrives, never while the camera is still moving or off-screen.
- A light that turns on in a dark scene must visibly light up its surroundings (Saud, 13 Nov 2026).
- Before rendering, check every sound file named in the code exists (a missing file broke a render).
- IN THE STUDIO (2 Dec 2026): list every effect in edit/scenes.json `remotion.audio` as {"kind": "sfx", "file", "start" (seconds), "gain", "name"} next to the voice and music, then `cli.py tracks <video>`: each effect becomes its own clip on the Effects track, so Saud can move, mute or change it ("FX12 softer").
- ATTENTION SOUNDS (Saud, 10 Nov 2026, all channels): every video uses the sound techniques of top reels to build curiosity and grab attention, matched to each moment's meaning: suspense (quiet drone, riser, ticking or heartbeat that speeds up) -> about 0.3 s of near-silence -> the hit (bass drop, boom, reverse cymbal, record scratch) exactly on the reveal or conclusion. Use good-quality sounds, not weak synthetic ones. Source: ElevenLabs sound effects (text to sound) or free-licence libraries (Pixabay, Mixkit, Freesound CC0). Never use copyrighted trending songs or audio in a file we upload. The app's `eleven_sfx` job makes them (see SOUND SOURCES: no need to ask, report the cost after).
- SOUND SOURCES (Saud, 15 Nov 2026, all channels): sounds and music can come from anywhere: our library first if it has the right sound, otherwise ElevenLabs (sound effects / music jobs) or any other good source. NO LIMITS for sounds and music: no need to ask before making them; just report the cost after. Famous meme / trend sounds are allowed when he asks for them.
- Final loudness: -14 LUFS, true peak -1.5 (done by `video.py finish`).

## 8. Format and layout
- DEFAULT LANGUAGE of every video: English (Saud, 2 Dec 2026). Another language only when Saud asks.
- DEFAULT FORMAT for every channel (Saud, 10 Nov 2026): a YouTube Reel/Short, vertical 1080x1920, 30 fps, under 3:00. Everything follows from that: layout, captions, thumbnail (vertical only). Make NO other sizes (no 16:9 video, no 1280x720 thumbnail) unless Saud asks for another video type and gives the dimensions.

- Safe zone: content inside x 90..990 and y 160..1480. Nothing below y 1480 or right of x 970 (Shorts/Reels buttons cover it). Captions top about 1335-1345, 46-54 px. Long titles on 2 centered lines. Everything centered, rows evenly spaced.
- Instagram grid shows only the middle 3:4 (y 240-1680).
- Check stills across the WHOLE timeline (every scene and the last second) for overlaps and edges before sending.
- Remotion: always staticFile(), fonts from @fontsource woff2 (Google Fonts blocked), caption chips without borders, set the font family on the root element. Wrap every video clip in <Sequence> so it starts at its own frame 0.

## 9. Look, pictures, logos, thumbnails
- Every video gets a NEW visual world. Never reuse another video's look without asking. Before building, show 2-3 style or palette options as REAL STILLS (not swatches) and let Saud pick; write the pick into plan.md.
- "Make it with ChatGPT / GPT / OpenAI / DALL-E" (pictures, backgrounds, textures) = the app's OpenAI image job (`images` / `image_edit` in backend/claude_jobs; same image model as ChatGPT). ALLOWED, it is the app's own job, NOT an outside service; say the rough cost first (about $0.04 per picture) and make it (Saud, 3 Dec 2026). Never answer "I can't use ChatGPT".
- AI pictures: the app's OpenAI image job where a real scene or object makes the video more attractive (not for pure diagrams). List them in plan.md with cost. Look at every picture before using it. No text inside AI pictures.
- CLEAR, CORRECT VISUALS (Saud, 12 Nov 2026, all channels): every thing the voice names must be shown clearly and look like what it is. An embedding model looks like a model (a neural-network block with input, hidden and output layers). A database looks like a database (cylinder icon plus a table with ID / vector / text / source columns). Similarity search is shown correctly (query vector, distances or scores, nearest matches lit, others dim, top-k picked). Never a vague box with a label. Check each such visual with a still before building.
- Real tool logos (26 Oct 2026): when a video talks about a real tool or company, use its ORIGINAL official logo file from the brand's own press/brand page, unchanged. Ask Saud before downloading. Library `studio/assets/logos/` with sources in `SOURCES.md`. Never draw a logo or a lookalike, never ask an image model to paint one. If no official file, tell Saud.
- Each channel's own logo only on that channel (L+D only on LearnDigit).
- Thumbnail: same shape as the video, so by default ONE vertical 1080x1920 thumbnail (no wide copy unless Saud asks). One big claim, inside the safe zones, same style as the video.

## 10. Files, versions, render (10 Nov 2026)
- ONE folder per video: `videos/<Channel>/NNN_<slug>/`. Everything for that video lives inside it. Never make a second folder for a new version, "-v2", "-raw" or "-final".
- File names start with the version number (Saud, 10 Nov 2026), never in the middle or at the end: `v01_<slug>.mp4`, `v02_<slug>.mp4`... The highest number is the newest. The file Saud uploads is `vNN_<slug>_publish.mp4` of the highest number. Other files: `vNN_<slug>_thumbnail.png`, `vNN_<slug>_script.md`, `vNN_<slug>_text.txt`, `vNN_<slug>_poster.jpg`. The tools make these names; old-style names are fixed with `python3 tools/video.py rename-files`.
- Older versions move to `old/` in the same folder. NOTHING is deleted until Saud says FINAL.
- Never hand-name renders. Every video's render.sh comes from `tools/render_template.sh`:
  `python3 tools/video.py render <slug> --entry src/<x>_entry.ts --comp <Id> -- --codec h264 --crf 18 ...` then `python3 tools/video.py finish <slug>` (makes the -14 LUFS upload file, moves old versions to old/, checks, prints UPLOAD THIS). Test or preview clips go into the video's `work/` folder.
- NEVER render in the cloud, not even a preview (2 Nov 2026). Renders happen on the Mac THROUGH THE APP: scene previews with `python3 studio_mcp/cli.py render`, the final with `cli.py final` (runs the video's render.sh in the background). Saud does not type render commands (15 Nov 2026). Workflow details: studio_mcp/SESSION_PROMPT.md.
- ONE QUEUE (audit H, 7 Dec 2026): any other script on the Mac -- 3D / parts renders (`3d/render_*.sh`), builds -- runs THROUGH THE APP too: `python3 studio_mcp/cli.py run-script "<video>" "videos/<video>/3d/<x>.sh" --expect <file it makes> [-- args]` (MCP: run_script). The app shows it on Home and in the Studio while it runs; `cli.py job` / `jobs` / `job-stop` check and stop it. NEVER use ~/Desktop/Projects/blender_helper (retired: the app could not see it), and never start a loose background render with nohup or Terminal.
- After a final render (through the app): run `python3 tools/video.py check` (must say OK) and tell him the exact UPLOAD THIS path.
- Edit files on the Mac directly with the device shell; no tgz transfer packs (2 Dec 2026). Never overwrite `studio/src/Root.tsx` from a cloud copy (edit in place, add lines only).
- Only if the app is not running: ask Saud to start it (`bash start.sh`), nothing else.

## 11. App, labels, posting
- App label: FIRST tag = channel name and topic starts with "[Channel] ". The app tab follows video.json "channel"; a folder without a channel shows under Easy Go. Check the tab after import.
- Title + description: save `vNN_<slug>_text.txt` (TITLE / DESCRIPTION / TAGS) in the video folder. YouTube description: title + short text + 5 hashtags. Instagram: hook question + one line + "Follow for more" + 5 hashtags. No hashtags in the title.
- When Saud says a video is uploaded, push the same publish file to the app with import_video (it always makes a NEW entry; tell him the older entry is still in the list).
- Each channel has its own Instagram account (Creator type).
- Report the real cost at the end (cost_report job) plus ElevenLabs characters.

## 12. Close-out (when Saud says FINAL)
- While making a video, keep everything. After import and cost report: add the entry to `VIDEO_LOG.md`, delete nothing yet.
- When Saud says FINAL: show the delete list first and wait for his OK. Delete only inside the video's folder: old/, work/, heavy jobs/ results, transfer packs, raw renders that have a publish copy, plan.md. KEEP: the upload file, thumbnail, script, text file, captions .srt, video.json, timing/words json, job prompt json files, the video's Remotion code, the cost record.
- Mac delete is blocked: call device_request_delete_permission once per session.
- If he asks for a fix after clean-up, say what must be regenerated and the rough cost first.
- SYNC RULE (Saud, 5 Dec 2026): every sound effect must match its visual (same moment, right kind of sound) and the voice-over must match the words/visuals on screen. Before delivering any video, check this at every cut and every effect (frames + cue times vs plan.json word times); fix mismatches yourself. These issues must not appear anywhere in any video.

## 13. Never
- Never use the Claude Code CLI (`claude` in Terminal) for Saud's work: it is his company's account (Saud, 15 Nov 2026). Everything runs through the Claude DESKTOP app (Cowork), including the Studio editing session (studio MCP added to the desktop app).
- Never use Higgsfield or any other outside paid service (pictures, voice, video), not even for a price check. Only the app's own jobs (these ARE allowed: OpenAI pictures = "ChatGPT images", ElevenLabs voice / sound / music, Whisper timing). EXCEPTION (Saud, 2 Dec 2026): Seedance via WaveSpeed is allowed for video clips; say the cost first and follow VIDEO_MODEL_SEEDANCE.md.
- Never print, write or paste an API key.
- Never delete his files without asking; never download anything without asking (name, source, size).
- Never render in the cloud.
- Never change or drop a rule unless Saud changes it.
