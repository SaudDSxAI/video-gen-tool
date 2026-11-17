# Shared memory for both channels (Easy Go and Channel 2)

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


READ THIS FIRST at the start of every session, before any video work. Last updated: 11 Oct 2026.
Saud's decision: one rulebook for everything; only the channel label (and each channel's visual style) differs. Either Cowork can work on either channel.
The Cowork named "Easy Go Manager" = Easy Go (this memory was started there). The other Cowork = the Saud Ahmad channel by default. Saud runs two channels: Easy Go and Saud Ahmad. ALWAYS ask him first which channel a new video idea is for.

Files here:
- SHARED_RULES.md            ALL rules: language, workflow, label, close-out, voice, cleanliness (read fully)
- IDENTITY_EASYGO.md         label, prefix, folders, style of the Easy Go channel
- IDENTITY_CHANNEL2.md       same for the Saud Ahmad channel (his own channel: AI engineering, AI, data science)
- CAPABILITIES_AND_ACCESS.md everything we can use (app jobs, OpenAI images/voice, sounds, music, Mac, render)
- LESSONS_LEARNED.md         mistakes Saud pointed out + the fix + the check to run next time (READ before every video; add to it the SAME turn he reports a problem)
- VIDEO_LOG.md               one line per finished video (channel, title, date, cost, folder)
- plans/                     TEMPORARY plan for the video being made now (name it <prefix><slug>.md; deleted when Saud says FINAL)
- ../VIDEO_CONTEXT.md        older, detailed notes (job types, assets, costs, Easy Go house style). Still valid.
- ../dt/NOTES.md             Channel 2 decisions and history.

## Folder map (cleaned 11 Oct 2026)
- studio/<topic>/        final video + captions + scripts of ONE finished Easy Go video
- studio/dt/             Saud Ahmad channel files (notes + one folder per video)
- studio/out/            empty scratch folder: raw renders go here, delete after the final is made
- studio/src, public     Remotion code and assets, one subfolder per video; src/Root.tsx is SHARED: edit in place on the Mac, add lines only, never overwrite from a cloud copy
- studio/claude_memory/  this folder
- backend/claude_jobs/     the app's job drop folder (inbox -> out). Jobs run one at a time and both Coworks use it: wait for your job's status.json before the next one.

Habit: when Saud reports a problem or gives a new rule, write it into LESSONS_LEARNED.md (or SHARED_RULES.md) the same turn, then fix the video.

- Real tool logos rule: see SHARED_RULES.md "Real tool logos" (library: flagship/assets/logos).

- VIDEO_MODEL_SEEDANCE.md: the video model (Seedance on WaveSpeed): prices, settings, lessons, key location (key itself never written).

- `HANDOFF.md` : master copy of the Video Studio Handbook (shared page). Update it whenever the page changes.

- `HANDOFF.md` : master copy of the Video Studio Handbook (shared page). Update it whenever the page changes.

- `STUDIO_MASTER.md` : READ FIRST. One-page master of all three channels (colors, voices, sounds, numbers, videos made). Keep updated.
