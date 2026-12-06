# Project Context (Claude's memory file)

Keep this short and current. Update it whenever meaningful progress or decisions happen. Read it (and `instruction.md`) at the start of every new session.

_Last updated: 2026-09-18_

## What this project is
The user makes videos for businesses and already has a setup for that. We are building a private web platform around it, with OpenAI image generation and OpenAI text-to-speech, organized per client. UI must be minimal, sophisticated and attractive.

## Where things live
- Project folder: `Video gen playground` (on the user's Mac Desktop).
- Detailed plan: `plan.md`. Communication rules: `instruction.md`.

## Decisions so far
- Approved: image generation, text-to-speech with voice tuning, login + client folders / library / brand kit, usage & cost tracking, dashboard / export center / dark mode.
- Added by user: multi-part voiceover — unlimited parts, each with its own voice and tuning, merged into one audio file for download.
- Not approved yet: linking to the user's existing video setup (future idea only).
- Hosting: **Railway**. Frontend: **Next.js**. Backend: **FastAPI** (user's choices).
- Rest of stack (Claude's choice): Tailwind + shadcn/ui, PostgreSQL on Railway, S3-compatible file storage (Railway wipes files on redeploy), ffmpeg in the backend Docker image for merging audio. Two Railway services: "web" and "api". Details in `plan.md` section 4.
- Models (verify at build time): image `gpt-image-2`, TTS `gpt-4o-mini-tts`.

## Current status -- first full build complete (2026-09-16)
Both services are built, tested, and pushed into the project folder (not yet deployed to Railway -- that's the next step, whenever the user is ready).

**Backend** (`backend/`, FastAPI): auth (signup/login/cookie sessions), one shared OpenAI key read from the server's `OPENAI_API_KEY` environment variable, clients CRUD, image generation (gpt-image-2: size/quality/background/format/count, history, regenerate via prompt reuse, zip download, delete), voice (all OpenAI TTS voices, per-part tuning -> `instructions`, generate/preview per part, drag-reorder, ffmpeg merge with adjustable gap into one mp3, presets), library (prompts/scripts), usage/cost summary (rough price table, by client). Verified end to end with a live local server (signup -> client -> library -> usage all returned correct data). Alembic migration for the full schema is written and tested against a throwaway DB.

**Frontend** (`frontend/`, Next.js 16 + Tailwind v4 + shadcn-style components): minimal dark/light design system (warm neutrals + one accent color), sidebar + mobile nav, login/signup, Dashboard, Images studio, Voice studio (drag-and-drop multi-part editor, per-part voice/tuning/preview, merge & download, presets), Clients (list + per-client detail showing their images/voiceovers/library), Library, Usage, Settings (read-only status: shows whether the server has an OpenAI key configured). `npm run build` and `npm run lint` both pass clean.

**Railway**: Dockerfiles + `railway.json` written for both services (backend image includes ffmpeg; frontend uses Next's standalone output). `deploy_guide.md` has the full plain-language walkthrough (GitHub push -> Railway project -> Postgres -> object storage -> both services -> env vars -> first deploy).

**Not done / not asked for yet:** nothing pushed to GitHub or deployed to Railway; no automated tests; OpenAI pricing numbers in `backend/app/services/pricing.py` are rough estimates and should be sanity-checked against OpenAI's current pricing page before relying on the cost totals.

## start.sh (added 2026-09-16)
A script at the project root the user runs locally to start everything: `./start.sh` (or `bash start.sh` / `sh start.sh` -- all work). Every run stops whatever it started last time (by saved PID, and as a backup, by whatever is using ports 8000/3000) and starts fresh. First run installs backend deps into `backend/.venv` and frontend deps into `frontend/node_modules` (one-time, a few minutes); later runs skip straight to restart (fast). Logs go to `logs/backend.log` and `logs/frontend.log`; PIDs are tracked in `.run/` (both gitignored).

Shipped once already and the user hit a real bug on first use: a broken `.venv` (missing `bin/activate`) had been left behind from earlier testing in this same folder, and running the script with `sh start.sh` made that failure silently kill the whole script (POSIX-mode `source` of a missing file is fatal, with no error explaining why). Fixed both the immediate cause (deleted the broken `.venv`) and the class of bug: the script now re-execs itself under bash no matter how it's invoked, and it detects and rebuilds an incomplete `.venv` instead of trying to reuse it. Tested the fix for real (fresh install, start, verified both servers respond and a signup works, then re-ran to confirm it cleanly kills and restarts with new PIDs) on a fast local copy -- the mounted project folder itself is slow for installs (many small files over the remote bridge), so first-run installs may take a few minutes when the user runs it themselves too, which is normal.

## start.sh, round 2 (same day)
Second real bug from the user's own Mac: their default `python3` is Homebrew's **3.14** (very new -- released ~11 months before this date). Two of our pinned backend packages (`asyncpg==0.30.0`, `pydantic==2.10.3`, which pulls in an old `pydantic-core`) predate 3.14 and have no prebuilt wheel for it, so pip tried to compile them from source and failed (asyncpg: deprecated CPython C-API; pydantic-core: needs Rust/maturin, and the pinned pyo3 doesn't support 3.14 yet).

Fixed two ways:
1. `backend/requirements.txt` -- relaxed the pins on the compiled packages to floors instead of exact versions (`pydantic>=2.12.0`, `asyncpg>=0.31.0` -- confirmed via their release notes both added real Python 3.14 support/wheels at those versions), and dropped `psycopg2-binary`, which was never actually used (we run everything through the async `asyncpg` engine).
2. `start.sh` -- now picks the Python to build the virtual environment with, preferring 3.12 > 3.11 > 3.13 > 3.10 over whatever plain `python3` resolves to, falling back to `python3` only if none of those exist. This also keeps local dev on the same Python line as production (`backend/Dockerfile` uses `python:3.12-slim`), not just today's newest release.

Deleted the user's stale `backend/.venv` again so the next run rebuilds clean with the fixed dependency list. Verified the updated script still works end to end on a fast local copy (this session's own Python 3.10) -- couldn't reproduce their exact Python 3.14 setup directly since Claude's own environment doesn't have it, so this fix is backed by package-release research rather than a byte-for-byte repro. If it still fails on their machine, the next thing to check is a *different* transitive dependency lacking a 3.14 wheel (argon2-cffi, cryptography, websockets, etc.) -- same fix pattern: relax that pin or point `start.sh` at an older installed Python.

## Removed the per-user API key feature (2026-09-17)
The user said this was over-complicated for a single-person tool: no need to encrypt and store an OpenAI key per user in the database. Simplified to one shared key, always read from the `OPENAI_API_KEY` environment variable on the backend.

Changed:
- Removed the `Setting` database table and model entirely, and the Fernet encryption code (`encrypt_secret`/`decrypt_secret`) that protected it.
- The backend now reads `OPENAI_API_KEY` straight from its environment for every image and voice generation. If it's not set, generation requests fail with a clear message telling whoever manages the server to set it.
- Settings page in the app is now read-only: it just shows "connected" or "not configured" for the server's key. No more paste-a-key box, no save/remove buttons.
- Regenerated the database migration from scratch (safe to do -- nothing was ever deployed live, so no real data to preserve). It no longer creates a `settings` table.
- Removed `ENCRYPTION_KEY` everywhere (`.env.example`, `deploy_guide.md`, `plan.md`) -- it's no longer used.
- Also dropped the unused `theme` field that was sitting on the same settings record with no actual save wired up to it -- this wasn't literally asked for, just cleanup in the same spirit, worth flagging.

Verified: fresh install + migration + a live signup/settings check on a throwaway copy of the backend all worked; `npm run build` and `npm run lint` both pass clean on the updated Settings page.

**Side fix, found while testing:** `frontend/node_modules` (and a `.next` build folder) had been installed directly inside the real project folder using Claude's own Linux test environment, not the user's Mac. Left in place, the user's next `start.sh` run would have silently reused those Linux files and failed on their Mac (wrong-platform native binaries). Deleted both from the project folder and hardened `start.sh` to detect an install done on a different machine and reinstall automatically -- same fix pattern as the earlier broken-`.venv` bug.

## Image download, preview, and auto-enhanced prompts (2026-09-17)
Three issues from real use of the Images studio:

1. **Download still didn't work** after the earlier naming fix. Root cause: the download button was a plain `<a href download>` pointing at the backend (a different origin, :8000 vs the site's :3000). Browsers don't reliably honor the `download` attribute across origins, so nothing happened. Fixed by having the button fetch the file itself and save it as a blob (`triggerDownload` in `frontend/src/lib/api.ts`) instead of relying on a link -- same trick used for both the single-image and "download all" zip buttons. Voice's merged-audio download (`frontend/src/hooks/use-voice.ts`, `mergedDownloadUrl`) has this exact same weakness and hasn't been fixed -- likely the next thing to hit if not addressed first.
2. **Half the preview card was empty** for a single generated image. Cause: the image was forced to `width: 100%` while its height was separately capped, so `object-fit: contain` letterboxed it -- very visible on portrait/poster-shaped images, exactly what a "poster" usually is. Fixed by letting the image size itself naturally (capped by max-width/max-height, not stretched), centered in the card.
3. **Prompts are often short/basic** ("a poster for my sale") and the user wants the same behavior ChatGPT has: quietly expanding a basic ask into a detailed, professional prompt before generating. Added a real prompt-enhancement step: a small/cheap text model (`gpt-5.6-luna`, confirmed against OpenAI's current docs) rewrites the prompt into a detailed one (composition, lighting, mood, etc.) while preserving every concrete detail the user gave, right before the image call. On by default, with a toggle in the UI ("Auto-enhance prompt") to turn it off. The original prompt is still what's shown/used for filenames/regenerate; the expanded version is stored separately (`enhanced_prompt`) and viewable per-image via a "View expanded prompt" toggle. Enhancement is best-effort -- if that call fails for any reason, generation still proceeds on the original prompt rather than failing the whole request.

New Alembic migration (`f6e9d222cbb6`) adds the `enhanced_prompt` column -- written as a proper incremental migration and tested against a copy of the user's actual local_dev.db (which already had real signup/image data) to confirm no data loss, since a from-scratch migration like last time would have wiped their account.

Not yet seen working live -- same sandbox limits as before (no direct OpenAI/browser access from here). Next: user restarts start.sh and tries generating with a basic prompt to confirm the download, layout, and enhancement all work as expected.

## Voice studio redesign and fixes (2026-09-18)
The user didn't like the Voice editor's UI and said it wasn't working right. Redesigned the per-voiceover editor page to match exactly what they asked for, and fixed the real bugs behind "not working":

**What changed, per block:**
- Every text block now shows exactly three things: its text, a voice dropdown, and a voice instructions box -- nothing else competes for attention. The old tone/pace/emotion dropdowns are gone from the main view (the data fields still exist in the database for backward compatibility with old presets, just not shown as separate controls anymore).
- Less-used actions (save as preset, apply a saved preset, delete) moved into a small menu button so the main card stays clean.
- Deleting a block now asks "are you sure" first -- it didn't before.
- Voice preview is a normal audio player now instead of a custom play button that could get out of sync.

**Real bugs fixed:**
1. **Adding a new block was silently broken.** The backend rejected an empty block with an error the moment it was created, because the app tries to create it with blank text first (you type into it after). Relaxed that rule so blocks can start empty.
2. **Generate could use stale text.** Typing into a block only saved to the server when you clicked away from the field, so clicking "Generate" right after typing could generate the *old* text. Now clicking Generate always sends whatever is on screen at that moment directly with the request, so this can't happen anymore regardless of timing.
3. **Downloading the merged file was unreliable**, same root cause as the earlier Images download bug (a plain link across origins that some browsers silently ignore). Fixed the same way: fetch the file and save it directly instead of relying on a link.
4. **Every click was refetching the whole voiceover**, including fresh (different) signed links for every already-generated part -- same performance bug already fixed on Images. Fixed the same way: update only what changed in the app's local cache instead of asking the server for everything again.
5. **Dragging to reorder parts flickered** while waiting on the server. Now it reorders instantly on screen and only rolls back if the save actually fails.
6. **The "gap between parts" slider saved to the server on every pixel of dragging.** Now it only saves once you let go.

No database changes were needed -- the existing columns just aren't all shown as separate controls anymore.

Verified on a disposable copy of the real database (never the live one): confirmed a block can now be created empty, confirmed generating with no text gives a clear error instead of doing nothing, and confirmed that clicking Generate right after typing saves the new text/voice/instructions even when the actual voice generation step fails (proving the stale-text race is really fixed). Frontend `next build` and `eslint` both pass clean. Could not test an actual successful voice generation here (no OpenAI network access in this sandboxed environment, same limitation as before) -- next real test happens when the user tries it live.

## Next step
The user needs to set a real `OPENAI_API_KEY` in `backend/.env` (local) and, later, in Railway's Variables tab (deploy) -- there's no other way to configure it now. After that, waiting on the user to try `start.sh` again on their Mac (first run will reinstall frontend deps fresh, which is expected and can take a few minutes). Likely next asks: try out the redesigned Voice editor for real, push the new commit to GitHub, walk through `deploy_guide.md` together, or refine specific pages/features.

## Video maker + YouTube (added Sept 2026)
One-click flow: topic -> AI script + image prompts -> images -> voice -> ffmpeg 9:16 video (Ken Burns + word captions via Whisper) -> AI title/description/tags -> optional YouTube upload. Every input can be internal (generated) or external (uploaded images/audio, or a fully finished video).
- Backend: `models/{media,video,youtube}.py`, migration `15c0c87b055e`, routers `media, videos, pipeline, ai, youtube`, services `video_render, captions, video_jobs, video_inputs, ai_writer, pipeline, youtube, youtube_publish, media_probe, errors`.
- Frontend: pages `/videos`, `/videos/new` (3 tabs), `/videos/[id]`; YouTube card in Settings; Videos in Usage + Dashboard.
- Step-by-step wizard (`components/videos/video-wizard.tsx`): Idea, Pictures, Voice, Music, Finish, Create. Each step: make with AI or use own files. Background music = an uploaded audio file, cropped (start/end slider), volume slider, looped if short, fades in/out (`services/music.py`, `MusicTrack` in `video_render.py`, migration `a1b2c3d4e5f6`). Volume/remove music can be changed on the video page, then Make again.
- Verified: backend tests with mocks (render, captions, videos, media, ai, pipeline, youtube, usage) all pass; frontend `npm run build` + lint clean.
- NOT live-tested: real OpenAI calls (images/TTS/Whisper/writer model names) and real Google OAuth/upload.
- To run: set GOOGLE_* vars (see deploy_guide.md section 10), `alembic upgrade head`, restart with `start.sh` (reinstalls dependencies). Unaudited YouTube apps upload as private only. Check the cross-site cookie note in deploy_guide.md before going live on Railway.

## Speed + accuracy pass (Sept 2026)
- Pipeline (`services/pipeline.py`) now runs pictures and voice at the same time (each also parallel inside), starts Whisper caption timing as soon as the voice is ready, and writes the YouTube title/description while everything else runs. `_run_together` cancels the others if one fails. DB writes go through one lock (SQLite). Render builds the per-image clips in a thread pool (max 3). Cost unchanged.
- Writer prompts (`services/ai_writer.py`): ACCURACY RULES (no invented numbers/dates/names, no "AI thinks", no model names unless in the topic), model lists `claims` with sure true/false; any unsure claim triggers one rewrite. Pictures show true structure and no readable text. Metadata uses only facts from the script.
- Pictures: anime look by default, topic meaning decides content (Random Forest = decision-tree diagrams), person optional (male anime character when present).
- Tests in the scratch copy: test_speed.py (slow fake APIs prove parallelism), test_facts.py.

## Render speed fix (Sept 29, 2026)
- Old render: zoompan per picture (very slow per frame) + each clip encoded, then everything encoded again; 3 clips in parallel fought for CPU. 30s video took ~31s on the test VM.
- New render (`services/video_render.py`): pictures prepared 16% bigger once, then ONE ffmpeg run: slow vertical camera move via crop (1px/frame max, alternating down/up), xfade, captions, voice+music, single encode. Uses Mac hardware encoder (h264_videotoolbox) when available, falls back to libx264 veryfast automatically. Same video ~10s on the test VM.
- Writer: removed the extra "unsure claims" rewrite call; sends reasoning_effort="low" (auto-disabled if the model rejects it). Pipeline waits max 45s for the YouTube text after the video is done.

## S3 speed fix (Sept 29, 2026, from real log timings)
Real log: images ~40s (OpenAI), then ~2 min uploading to AWS S3 us-east-1 one file at a time (each picture uploaded twice), "Getting files ready" 71s downloading the same files back, render only 11s (videotoolbox works), then upload + waiting for YouTube text.
Fixes: storage.py keeps a local copy of every S3 file (`backend/storage_cache`, pruned after 3 days) so nothing is re-downloaded; one shared S3 client (was a new one per call, also slowed every page load); `copy_key` copies inside S3; `save_many` uploads in parallel. Pipeline uploads pictures once in parallel, voice files in parallel, no DB lock during uploads, all pictures generated at once (PARALLEL_CALLS 8). Video is marked ready right after upload; YouTube text fills in afterwards (unless auto-publish). ffmpeg calls: stdin=DEVNULL/-nostdin + timeouts; start.sh gives background processes </dev/null. Timings logged: "pictures + voice ready", "files ready", "video built", "uploaded".

## Style buttons + "keep only on this computer" (2026-09-30)
- New `backend/app/services/styles.py`: 13 content styles (Punchy, Formal, Friendly teacher, Funny, Storytelling, Mind-blowing facts, Myth buster, Explain like I'm 10, Motivational, News, Calm, Dramatic, Quick how-to). Each has a long writing `prompt` (given to the script writer as a CONTENT STYLE block; accuracy rules still come first) and a `voice` delivery text (used for the AI voice unless the user typed their own voice style). Edit the prompts in this one file.
- `GET /videos/styles` lists buttons (id, label, blurb only). `POST /videos/pipeline` takes `style` (id) and `keep_local`.
- Wizard: Idea step has the style buttons (click again to turn off); Finish step has the "Keep files only on this computer" switch; the summary shows both.
- Storage: keys starting with `local/` are never sent to S3 (`storage.LOCAL_PREFIX`); `keep_local_var` makes `new_key` add the prefix for a whole video; re-render of a local video stays local (decided from its picture keys). Local files live in `backend/storage` and are served by `/files`. Not backed up; lost on hosts that reset their disk (Railway).
- Tests: `test_styles.py` (fake S3 proves 0 uploads when local). Other suites still pass.
- Fix (same day): `/files` is now ALWAYS served (before, it was only mounted when S3 was off, so "keep local" videos gave 404 and would not play).
- New: `POST /videos/{id}/save-to-cloud` moves a local video (video, thumbnail, pictures, voice, music) to S3 and removes the local copies; `VideoOut.only_on_this_computer`; "Save to cloud (S3)" button on the video page. Tests added to `test_styles.py`.

## Viral rules built in (2026-09-30)
- Every script now MUST end with a loop line that echoes the opening line (in `PLAN_SYSTEM` and kept when a style is chosen); no "thanks for watching/follow" endings.
- YouTube description now always ends with 5-7 hashtags, one is #Shorts (`_with_hashtags` in ai_writer.py fixes it in code even if the AI writes too few/many).

## Upload tracking + topic list (2026-09-30)
- Videos remember `youtube_uploaded_at` and `youtube_upload_count` (migration `b2c3d4e5f6a7`; old uploaded videos count once). Video page shows "Uploaded to YouTube on <date>", the videos list shows an "On YouTube" badge, and the YouTube card shows "Uploaded today: N of about 6" (`/youtube/status` -> `uploads_today`, `daily_upload_limit`; Google's day = midnight Pacific).
- Uploading a video that is already on YouTube: the button becomes "Upload again", asks for confirmation, and the backend returns 409 unless `upload_again: true` (both `/videos/{id}/publish` and `/finish`).
- Topics: new `services/topics.py` (matching: same words, contained words, close spelling), `GET /videos/topics`, `GET /videos/topics/check?topic=`, new "Topics" page (sidebar), and a warning under the Topic box in the wizard when the topic was already made. Tests: `test_upload_topics.py`. `tzdata` added to requirements.

## Video agent (2026-09-30)
- New "Ask the agent" tab on New video (default). The user writes a plain request; `POST /videos/agent-plan` (`services/agent.py`) returns a full plan: topic/angle, length, scenes, style, picture quality, voice, music (from the user's own music list), captions, YouTube text, reasons, and repeat-topic warnings. Values are checked/fixed in code (`clean_plan`). Planning creates nothing and costs ~$0.003.
- "Approve and create video" calls the normal pipeline (never auto-uploads to YouTube); "Change something" opens the step-by-step wizard pre-filled (`VideoWizard initial`); "Plan again" / "New request". Tests: `test_agent.py`.

## Defaults changed (2026-09-30)
- Background music default volume is now 6% everywhere (music picker, agent, API/model defaults, render fallback). Existing videos keep their own volume.
- "Keep files only on this computer" is ON by default in the step-by-step wizard and for agent-approved videos (the agent plan shows a "Files are kept" row). The API default stays off for other callers.

## WhatsApp control (2026-09-30)
- `services/whatsapp.py` (+ `routers/whatsapp.py` status) merges the old `whatsapp-agent-test` idea into the tool: long-polls the WhatsApp Agent Platform (`WHATSAPP_API_BASE`, default https://api.whatsapp.com/agent/v1), starts automatically with the backend when `WHATSAPP_TOKEN` and `WHATSAPP_ALLOWED_NUMBER` are in `backend/.env` (already added; token copied from the old folder, never print it).
- Flow: text or voice note (Whisper, Urdu/Hindi/English/Roman) -> a small AI "router" understands intent (new idea / yes / change / cancel / publish yes-no / status / help) -> the same agent plan as the screen is sent to WhatsApp -> YES starts the normal pipeline (files kept on this computer, no auto-upload) -> when ready the bot sends a smaller copy (<=15 MB, 720p) or a note if it can't -> asks "Publish?" -> YES / YES PUBLIC / NO -> uploads and sends the YouTube link. Only the allowed number is answered; state is in memory.
- Agent plan now has `language` (default English; other language only if asked). Captions are forced OFF for non-English (caption font can't draw Urdu/Hindi yet).
- IMPORTANT: only ONE program may poll WhatsApp with the token (a second gets HTTP 409). The old Node agent in `whatsapp-agent-test` must be stopped. Real WhatsApp endpoints for media download/upload (`GET /media/<id>`, `POST /media`) were built from public docs of the platform and are NOT live-tested yet; failures are logged with `whatsapp` logger and the bot falls back to a text note.
- Tests: `test_whatsapp.py` (full conversation with fake WhatsApp), `test_whatsapp_poll.py` (polling loop, 409/401 handling).
- WhatsApp fix: the platform identifies you by an opaque id (like "us...000", 20 characters), NOT by phone number, so the number check never matched. Now the chat is connected once by sending `PAIR <code>` (code = `WHATSAPP_PAIR_CODE` in backend/.env); the id is saved in `backend/whatsapp_owner.json` (git-ignored, delete it to pair again). Phone-number matching still works if WhatsApp ever sends a number. Test: `test_whatsapp_pair.py`.

## Voice energy + speed (2026-09-30)
- `services/voice_energy.py`: 4 energy levels (Calm, Normal, Energetic, Hyper), each a structured delivery brief for gpt-4o-mini-tts; per-style default energy/speed; speed is applied to the audio itself with ffmpeg `atempo` (pitch unchanged; OpenAI's own speed setting is unreliable). Default with no choice = Energetic at 1.1x (the voice was "boring").
- Wizard Voice step: Energy, Speed (both default "Auto: follow the style") and a "Listen to a sample" button (`POST /voice/sample`, ~$0.001). The agent and WhatsApp plan pick energy and speed too. `GET /videos/voice-energy` lists levels. Tests: `test_voice.py` (proves duration shrinks by the speed factor, pitch stays, briefs reach the voice model).

## Music page
- `/music` page (sidebar + mobile nav): upload many songs at once, search, play, delete. Uses existing `/media` (kind=audio). The video wizard Music step lists the same songs (default volume 6 percent).

## Image style (picture look)
- `services/image_styles.py`: looks `anime` (default, unchanged) and `ink` (flat editorial ink illustration, thick outlines, flat fills, minimal faces, one idea per picture, no text in pictures). 5 colour palettes (coral_navy default, mustard_teal, forest_peach, berry_lime, ocean_sun). Optional `story_arc` (problem, idea steps in, key moment, calm result, same character) and `grain` (ffmpeg noise on each picture, on by default for ink).
- `ai_writer.write_short_plan(image_note=...)` tells the picture-idea writer about the look; `build_image_prompt(..., look=)` uses the ink look + palette instead of anime + model colour tuning.
- API: `GET /videos/image-styles`; pipeline request has `image_style`, `palette`, `story_arc`, `grain`. Wizard Pictures step has "Picture look", "Colours", "Tell one small story", "Paper grain". Test: `test_image_styles.py`. The slow pan already exists in the renderer.

## More pictures + picture fit (Oct 1)
- Pictures: one per idea. Agent/wizard default is now "Auto" = about one picture every 5 seconds (3 to 12; 30s -> 6). API `parts` allows up to 14. The writer is told each part is ONE concept and its picture changes with each idea. More pictures cost more (medium = about $0.11 each).
- Fit: `video_render._prepare_image` no longer centre-crops the 2:3 AI pictures (that cut about 27 percent of the sides). Canvas is 1080 x 2050 (room for the slow up/down move). Tall (about 9:16) pictures fill it; every other picture is shown WHOLE at 1080 x 1620 over a blurred copy of itself. Verified: red edge markers on a test picture stay visible in the video frames.
- `IMAGE_RULES`: important parts stay in the central 70 percent, 10 percent away from every edge; top 12 and bottom 20 percent calm (captions and Shorts buttons).

## Natural voice, flow, fact-check, Simple style (Oct 1)
- Voice: the WHOLE script is now spoken in ONE text-to-speech call (`pipeline.tts_chunks`; only a script over 3500 characters is cut, and only at sentence ends). Before, each part was recorded separately and joined with 350 ms gaps, which restarted the tone and paused mid-thought. Every voice brief ends with `voice_energy.FLOW_BRIEF` (one continuous talk, pause only at full stops and real commas).
- Picture timing: Whisper word timing of the one voice (always requested when there are 2+ parts; also reused for captions) finds where each part starts (`pipeline.part_durations`, snaps to the part's first word); stored as `scenes[i].duration`. Without timing it estimates from the text.
- Writer (`ai_writer.PLAN_SYSTEM`): FLOW, SPLITTING (parts only between complete sentences) and `VOICE_FRIENDLY_RULES` (6 to 18 word sentences, punctuation only where a speaker pauses, no symbols, brackets, dashes, emojis, numbers as spoken). Styles cannot override these.
- Editor pass (`ai_writer.review_plan`, one extra text call, about $0.003): checks accuracy, logic and flow, fixes split sentences, voice-friendliness, style match, and picture-to-line match. Same number of parts; if its answer is unusable the draft is kept. `tts_clean` is a last code clean-up of AI text before the voice (%, &, e.g., dashes, brackets, emojis, markdown). Your own script is never rewritten.
- Styles: new "Simple & clear" (first button) and "Friendly chat". Every style now has a `visual` picture brief (`styles.VISUALS`), sent to the writer, the editor and added to every image prompt. Simple = one main subject, plain background, at most 3 objects, no complex diagrams.
- Tests: `test_flow.py` (new), and `test_pipeline`, `test_voice`, `test_speed`, `test_facts` updated for one voice call + editor call.

## Fact sheet first (Oct 1) - fixes wrong content like "AI needs only arithmetic"
- Cause: Simple style allowed only one technical term, so the writer dropped real concepts; writer and editor both thought only lightly.
- `ai_writer.write_fact_sheet` (medium thinking, about $0.006): correct expert core answer, 4 to 6 key facts in teaching order, wrong ideas to avoid, must-keep points, uncertain points. Written BEFORE the script; the writer must build from it and state the core answer. The editor (`review_plan`, now medium thinking) checks the script against it and rewrites if the core answer is missing or wrong. If the fact step fails, the video is still made (editor check only).
- Rule everywhere: "simplify the words, never the facts" (name real concepts like calculus, explain them plainly). Simple and Kid styles changed to keep real concept names.
- Agent plan and WhatsApp plan show the facts ("The facts the video will be built on"); the approved facts are passed as `facts` in the pipeline request and reused (no second fact call). A correction in the request is given to the fact step. Wizard reuses agent facts only if the topic was not changed.
- Thinking level per call: contextvar `ai_writer._EFFORT` (low for writing, medium for facts + editor).
- Tests: `test_flow.py` (facts before script, reach writer and editor, approved facts reused, failure fallback, thinking levels), `test_agent.py` (plan has facts). Others updated for the extra call.

## One model, real prices, more colours, no anime, WhatsApp discussion (Oct 1)
- Text model: ONE model everywhere, `pricing.TEXT_MODEL = "gpt-6.1-sol"` ($2 in / $0.10 cached / $10 out per 1M tokens), used by the writer, fact sheet, editor, agent, WhatsApp and the image-prompt enhancer (`openai_client.ENHANCE_MODEL`, temperature removed because reasoning models refuse it). Other models: gpt-image-2.5-sunburst (pictures), gpt-4o-mini-tts (voice, about $0.015/min), whisper-1 ($0.006/min).
- `services/pricing.py` is the single price list (checked Oct 2026): picture prices per quality for portrait 1024x1536 (low $0.0067, medium $0.0123, high $0.0432 incl. the prompt; the old $0.11 was far too high), typical tokens per call, `estimate_video_cost` breakdown, `public_prices()` -> `GET /videos/prices`. The browser (`lib/cost.ts`) uses the same numbers; the wizard shows a step-by-step cost box, the agent plan and WhatsApp plan show the same total.
- Real costs: every writing call records its real token cost (`ai_writer._record_spend`, `start_spend_tracking`); the pipeline adds them to the video's cost.
- Anime look removed. One look: the flat ink illustration (`image_styles.STYLES = [ink]`). 24 palettes in 5 mood groups (Warm & bold, Cool & techy, Earthy & natural, Soft & friendly, Dark & dramatic), each with "good for" hints. Default palette "auto": the writer picks the palette that fits the topic (JSON key "palette"); if it gives none, a stable palette from the topic is used. Agent can choose a palette when the user asks for colours or a mood.
- WhatsApp: a new idea now starts a DISCUSSION (state "discussing", `whatsapp.discuss`): the assistant suggests hooks, angle, points, style, length, and keeps an English "brief" of everything agreed. Saying FINAL (or "bana do", "go ahead") makes the full plan from the brief + conversation (with facts and cost); then YES makes it. "stop"/"cancel" ends the discussion. A "just make it" first message goes straight to the plan.
- Tests: `test_image_styles.py` rewritten (one look, 24 palettes, auto colours, chosen colours, grain, prices, real spend), `test_whatsapp.py` (discussion flow), others updated.
- WhatsApp replies: ALWAYS in English, whatever language the owner writes or speaks (rule in `whatsapp._discuss_system`). Precise and informative, formatted for WhatsApp: short first line, "• " bullets, *bold* key words, "→" for results, A)/B) options, about 10 lines max. The plan, facts and help messages use the same bullet format. The VIDEO language is separate (still set by "video in Urdu" etc.).

## Music labels by listening (Oct 1)
- `services/music_tags.py`: every song is labelled from its SOUND, never its file name. ffmpeg + numpy (new requirement `numpy>=1.26`) measure the middle 60 s: tempo (BPM, via onset autocorrelation; "no clear beat" for steady pads), energy (loudness + busyness), brightness (spectral centre), major/minor key, steadiness. Rules turn these into moods (calm, upbeat, energetic, dramatic, mysterious, inspiring, playful, focused) and `good_for` content-style ids. Singing: Whisper listens to a 25 s piece (about $0.002); real lyrics -> "vocals" (songs with singing are good for nothing and never picked).
- Each song gets an agent-friendly `summary` line, e.g. "energetic + upbeat, fast (129 BPM), high energy, ..., instrumental -> good for: punchy, wow, ...".
- DB: `media_assets.music_tags` (JSON), `analysis_status` (pending/running/done/failed), `credit` (migration c3d4e5f6a7b8).
- Background worker (started in main.py lifespan): labels each upload, and at start-up catches up on every song without labels (songs uploaded before this feature). `GET /media/music/status`, `PATCH /media/{id}/music` (fix moods/tempo/energy/singing, set credit; your edits win and are kept), `POST /media/{id}/analyse` (listen again; replaces edits).
- Agent: sees every song's labels (not just names) with clear rules (never singing, prefer "good for" = chosen style, match mood + voice energy, long enough); plan shows `music_labels`. Wizard Music step: "Auto: pick a song that fits" (`music_auto`, `music_tags.pick_track`, random among the best few for variety). Credit line is added to the YouTube description automatically when that song is used.
- Music page: progress banner, label chips, "good for", filters (mood, tempo, energy, singing), edit dialog (+ credit), listen-again button. Test: `test_music_tags.py`.

## WhatsApp discussion v2 + focus rule (Oct 2026)
- WhatsApp flow: a decisions list kept by the code (`whatsapp.KEYS`: topic, hook, points, style, length, language, voice, music, colours, extra). The agent returns `reply` + `ops` (set/remove); it listens first, never teaches the topic itself, and writes only the owner's own words. LIST shows the list; only a short clear FINAL/"make the plan" ends the talk ("ok" never does).
- After FINAL: "Final decisions" list, then the planner gets only the owner's words (never the assistant's replies). `apply_locks` forces the owner's topic, length, style, language, voice, colours, "no music" onto the plan; locked fields show ✅ in the plan. After the plan, questions get answers (no new plan); a clear change edits the list and re-plans.
- `tidy()` adds clean blank lines to every WhatsApp message.
- Focus rule (problem: side examples like weather forecasting took over the video): fact sheet = 3 to 5 facts that answer the topic only, uses go into a separate `examples` list (0-2); script prompt says the topic is the only subject, one short example after the answer, hook built from the topic's own question; editor checks FOCUS. `agent.plan_for_user(..., topic=)` keeps the owner's topic exactly.
- Tests: test_whatsapp (37 checks), test_facts, test_agent, test_flow pass with fake AI. Real replies unverified.

## New defaults (Oct 2026)
- Captions OFF by default (wizard, API, agent). Background music volume 4% (was 6%). Audio speed 1x (was 1.1 or per style); `voice_energy.resolve_speed(None)` is always 1.0, the agent only changes speed if asked. With captions off and no need for timing, Whisper is not called (cheaper).

## Animated video engine (Remotion), Oct 2026
- New `remotion/` project (React): draws the pictures (whole picture over a pre-blurred copy, slow vertical drift, never cut at the sides), transitions (fade / slide-from-bottom), animated word-by-word captions (Montserrat 800, accent colour on the spoken word). It renders a SILENT video; `video_render._render_animated` then adds voice + music with ffmpeg (`_audio_graph`, shared with the classic render) and copies the video stream.
- Backend: `services/remotion_render.py` (`available()`, `status()`, `render_silent()`, props), `Video.animated` (migration d4e5f6a7b8c9; old videos stay classic), `PipelineRequest.animated` (default True), `GET /videos/engine`, wizard switch "Animated style". If Remotion is missing or crashes, the classic ffmpeg render is used automatically, so a video is always made. `EASYGO_ANIMATED=0` switches it off; `REMOTION_BROWSER_EXECUTABLE` / `REMOTION_CONCURRENCY` optional.
- `start.sh` runs `npm install` + `npx remotion browser ensure` in `remotion/` on first run (needs Node 20+; failure is not fatal).
- Speed (2-core test box, 8.4 s video: 30 s; 30 s video: about 90 s). Pre-blurring the background with ffmpeg made it 2.5x faster than CSS blur.
- Tests: `test_animated.py` (fake engine) passes; real Remotion render tested in a separate run (frames checked by eye). Remotion licence: free for individuals and for-profit companies up to 3 employees.
- Not built yet: animated hook text / diagrams, Urdu-Hindi captions (needs a Noto font), Remotion Studio previews.

## Script faithfulness fixes (Oct 2026) - RAG video problem
Problem: the RAG video said "the answer can still be wrong. That is why LLMs use RAG when they cannot reliably answer alone" (the forced loop ending copied sentence 1 after a limit); the owner's chat decisions never reached the script writer. Causes found and fixed (numbers = the list given to the owner):
- 1 + 2: removed the "ALWAYS END WITH A LOOP" rule (script prompt, editor prompt, punchy style). New rules: ENDING must follow from the lines before and be new wording; NO REPEATS; LIMITS only when needed, never second-to-last, and the ending must stay consistent with a limit.
- 3: `PipelineRequest.brief` -> `PipelineOptions.brief` -> `write_short_plan(brief=)`: the owner's decisions (topic, hook, main points, facts, other; `Assistant.brief_text()`) go to the script writer, editor and final check as "OWNER'S DECISIONS - follow exactly". The planner/WhatsApp plan stores `plan["brief"]`.
- 4: owner points (`Assistant.owner_points()`: hook, points, facts, other) are given to the fact step and then written into `FactSheet.owner_points` BY THE CODE (the AI cannot drop them); shown in the plan ("You decided"). New decisions key "facts" for the owner's fact corrections, kept across re-plans.
- 7: `ai_writer.audit_plan` (after the editor): program checks `script_problems` (repeated sentence, "that is why" ending right after a limit) + one AI audit that lists claims, finds contradictions / unsupported / ending / repeats / owner decisions missing / meaning changes and fixes only those sentences. Falls back to keeping the script if it fails. One extra call per video (about $0.02; included in the estimates).
- 11: `Video.writing_notes` (migration e5f6a7b8c9d0) keeps brief, fact sheet, editor fixes, final-check notes; `GET /videos/{id}` returns it; the video page has "How this script was made".
- Tests: `test_script_checks.py` (uses the real RAG script), test_facts, test_pipeline, test_whatsapp updated and passing with fake AI. Not verified with the real model.
- Not done (on purpose): fixed part/word counts (padding), style prompts, effort levels.
- Default background music volume is now 3% (was 4%); the slider still goes from 2% up.

## Settings never leak into the video (fix for "Captions are on, so let us take it step by step.")
- WhatsApp decisions are now two kinds. CONTENT keys (topic, hook, points, facts) = what the video says; only these go to the script writer (`brief_text`, `owner_points`). SETTING keys (style, length, language, voice, music, colours, `captions`, `music_volume`, `speed`) = how it is made; `apply_locks` applies them. The old catch-all "Other" key is gone.
- `whatsapp.route_settings()`: if the AI puts a setting in hook/points/facts (captions on, music at 5%, speed 1.2x, no music), code moves it to the right setting key or drops it.
- Script defence: PLAN/REVIEW/AUDIT prompts forbid tool-talk; `ai_writer.script_problems` flags it; `scrub_meta_parts` removes any sentence about captions, subtitles, music, voice over, "this video", subscribe etc. (words in the topic are allowed). Notes go to `audit_notes`.
- Fact step now gets the content-only brief, not the whole chat. Test: `backend/test_leak.py`.

## Writing quality loop (backend/evals)
- `evals/cases.py` (27 digital-tech topics: 22 one-line requests + 5 WhatsApp chats with settings mixed in), `evals/scorecard.py` (code checks: filler, tool-talk, repeats, length vs budget, uneven parts, long sentences, settings; plus an AI judge scoring hook, clarity, accuracy, focus, flow, ending, owner, density from 1 to 5), `evals/run_eval.py` + `evals/run.sh <run> [--only a,b] [--budget 160]`.
- Text only (no images, voice or video), about $0.09 per topic. Each call moves every case one or more steps and saves `evals/results/<run>/<case>.json`; call again until done; then `report.md` + `summary.json`. Runs on the linked computer (OpenAI is allowed there); key read from backend/.env, never printed.
- Results: baseline `base` 3.93/5 with 24 code issues (almost every script 20-50% too long, weak hooks 2.8, filler). After the craft fix `v2` 4.34/5 with 0 code issues (hook 3.63, clarity 4.0, ending 3.93, density 4.59).
- Craft fix (ai_writer.py, styles.py, pricing.py): WORDS_PER_SECOND 2.5 -> 2.3 (measured on real videos); `word_budget()` hard word limit + per-part words given to writer, editor and final check (they may never make it longer); `CRAFT_RULES` (hook, no filler, plain words, ending, length) that no style can override; `trim_parts` cut pass when still >12% over; style prompts no longer ask for filler ("let us", "here is the simple version", "Here is how to...").
- `v3` (sharper hook + ending rules) stopped: the OpenAI account ran out of credits. Re-run with `bash evals/run.sh v3 --budget 160` after adding credits.
- Music volume default is now set by code (0.03); the planner AI can change it only when the request talks about volume/louder/quieter/percent (the ML vs DL video got 2% from the AI).
- Round v3 (sharper hook/ending wording) scored WORSE: 4.13 vs 4.34 (hook 3.3, accuracy 4.22): 'surprising statement' hooks became abstract and overclaimed. Reverted hook and ending rules to the v2 wording.
- OWNER RULE (2 Oct): every video starts DIRECTLY by saying what the topic is ("Machine learning is ..."). No question, teaser, scene or warm-up at the start, no questions in the script. ONE THREAD: teach, never confuse; no jumps to side ideas; order = what it is, how it works, one everyday example, takeaway (comparison: X, then Y, then the difference). In CRAFT_RULES (OPENING / ONE THREAD / COMPACT), all style prompts' openings changed to match, and the final check now KEEPS a true everyday example instead of deleting it for not being in the fact sheet. Eval judge rubric + code check ("Opening is a question") updated; judge effort now medium (cheaper).
- OWNER RULES (2 Oct, after the quantum video): (1) MAIN IDEAS LIMIT = 2 for videos up to 30 s, 3 for longer (`ai_writer.ideas_limit`); the fact step gets the limit and code cuts key_facts to it (must_keep to 2); the limit is in `word_budget()` so writer, editor, final check and trim all see it. (2) Opening must be a plain "X is a ..." definition (question topics: answer directly; owner hook overrides). (3) LINKED EXAMPLES: an example comes right after the idea it explains with a link ("It works like..."), never a sudden sentence or before the idea; the final check re-checks links when it moves a sentence. (4) NO VAGUE PHRASES. Not tested with the real AI by request; the owner tests with real videos. Backups: ~/ai_writer.py.bak8, ~/agent.py.bak8 on the device.

## Drawing effect (whiteboard style), 3 Oct
- Each picture is drawn line by line with a marker pen on paper, then its colours fade in and the pen lines melt away; then the normal slow drift. Animated style only (Remotion). Default ON in the wizard ("Drawing effect" switch under Animated style) and in WhatsApp plans (setting key `drawing` on/off, plan row "Drawing effect").
- `backend/app/services/sketch.py`: OpenCV Canny edges (thresholds tuned to 2-7% edge density) -> traced into lines -> simplified -> nearest-neighbour drawing order from the top left -> `draw{i}.json` next to the scene in the Remotion public folder. ~0.2-1 s per picture. Needs `opencv-python-headless` (added to requirements.txt; start.sh installs it). If OpenCV is missing or a picture gives no lines, that picture just uses the normal animation. Tried centre-line tracing (thinning) too: it broke outlines into dashes, so plain edges are used.
- `remotion/src/DrawScene.tsx`: draws ~60% of the picture's time (1 to 3.5 s), pen travels between lines, colours in over 0.5 s. `Scene.tsx` uses it when a scene has `draw`.
- Plumbing: `Video.drawing` (migration f7a8b9c0d1e2), `PipelineRequest.drawing`, `VideoUpdate/VideoOut.drawing`, `AnimationSpec.drawing`, `SceneFiles.draw`, video_jobs, whatsapp approve. Render test in the cloud: 9.5 s video in ~46 s.
- Mix (3 Oct): not every picture is drawn. `sketch.pick_scenes`: the 1st picture and every 3rd after it (1st, 4th, 7th...); busy photo-like pictures (over 2x MAX_STROKES lines) are skipped automatically.
- Pen sound: tried (shaped-noise pen-on-paper sound) and REMOVED on 3 Oct, the owner did not like it. Videos have no drawing sound.
- YouTube text (3 Oct): titles max ~50 chars (code cuts at a word past 60), main keyword first; description's first sentence uses the keyword; 3-5 hashtags (#Shorts first, 1-2 topic, 1 broad like #TechExplained); 5-8 hidden tags.

## Owner's own material (3 Oct)
- WhatsApp: a message starting with MATERIAL: / RESEARCH: / NOTES: / FACTS: / SCRIPT: ... or any message of 60+ words is saved BY CODE word for word in decisions["material"] ("Your material", max 8000 chars, several messages are joined). The AI can never write that key; the chat keeps only a short pointer. LIST shows a preview.
- The material goes into the brief under the marker "OWNER'S MATERIAL" (PipelineRequest.brief now up to 9000 chars) and to the fact step (`write_fact_sheet(material=...)` + MATERIAL_FACT_NOTE): facts are taken ONLY from the material, never "corrected" with the AI's knowledge, even if new or different. FactSheet.from_owner = True (kept in as_dict).
- Writer, editor and final check get MATERIAL_RULES when the brief has the marker or the facts are from_owner: every fact must come from the material, nothing added from the AI's knowledge. Plan shows "(taken only from your material)". Test: backend/test_material.py.

## Drawing position + AI video clips (3 Oct)
- Drawing effect now only in the MIDDLE: `sketch.pick_scenes` = middle picture for up to 6 pictures; for 7+ one at ~1/3 and one at ~2/3. Never the first or last picture.
- AI video clips through OmniRoute (`services/ai_clips.py`): the first picture (hook) and the second-to-last become real 5 s image-to-video clips (POST {OMNIROUTE_URL}/videos/generations, model OMNIROUTE_VIDEO_MODEL, image as data URI, 9:16). Off unless OMNIROUTE_VIDEO_MODEL is set in backend/.env. Any failure (OmniRoute not running, provider error, timeout 7 min) = that moment stays an animated picture (old version). Clips are saved (scene "clip_key") and reused on re-render. Animated style only. Remotion `ClipScene.tsx` plays the clip full screen; if the moment is longer, it slows to min 0.6x then holds the last frame with a slow zoom. Drawn scenes never get clips.
- start.sh starts OmniRoute (`omniroute`, port 20128, logs/omniroute.log) when OMNIROUTE_VIDEO_MODEL is set. Suggested model: runwayml/gen4_turbo (or kie/kling-3.0/video, kie/wan/2-7-image-to-video). Tests: test_clips.py. Real OmniRoute + provider not tested (needs the owner's provider key; costs money per clip).
- Owner's examples (3 Oct): in material mode the fact step copies the owner's OWN concrete examples (exact values, up to 3, 'For <idea>: <example>' + outcome); the writer must use them instead of inventing, put each right after the idea it explains, and may end on the example's outcome. General ENDING rule: an example's clear outcome can be the payoff line.

## Instagram + Facebook Reels (3 Oct)
- Owner set up: Instagram Business account @easy.go2311, a Facebook Page linked to it, Meta developer app (use cases: manage Page + Instagram content, Development mode), redirect URI http://localhost:8000/meta/callback, META_APP_ID / META_APP_SECRET in backend/.env (leading spaces were removed from those lines).
- Backend: `models/meta.py` MetaAccount (encrypted long-lived user token, never-expiring Page token, page_id/name, ig_user_id/username); migration a8b9c0d1e2f3 (meta_accounts + videos.social_posts JSON {"instagram": {status,url,error,at,media_id}, "facebook": {...}}). `services/meta.py`: login URL (scope list, or META_LOGIN_CONFIG_ID if Meta wants a Facebook Login for Business configuration), code -> long-lived token -> /me/accounts (picks the Page with Instagram linked), caption (title + description, #Shorts -> #Reels), Instagram Reel via resumable upload (container -> rupload -> wait FINISHED -> media_publish -> permalink), Facebook Reel via video_reels start -> rupload -> finish PUBLISHED -> wait ready. `services/social_publish.py` runs both in parallel and saves each result. `routers/meta.py`: GET /meta/status, POST /meta/connect, GET /meta/callback, DELETE /meta/disconnect, POST /videos/{id}/social {platforms}. META_GRAPH_VERSION default v23.0.
- Frontend: Settings card "Instagram & Facebook" (connect / reconnect / disconnect, shows Page + @username); video page card "Instagram & Facebook Reels" (Post to Instagram / Facebook / both, links, errors, polling while posting).
- WhatsApp: when a video is ready and Meta is connected: YES (YouTube private), YES ALL (YouTube + Instagram + Facebook), YES INSTA / YES FACEBOOK (combinable), PUBLIC for public YouTube, NO. `platforms_in()`; the bot reports each link or error.
- Tests: test_meta.py (fake Graph server), test_whatsapp updated. Real posting not tested yet (needs the owner to press Connect).
- Fix (3 Oct): first real Instagram/Facebook posts failed with httpx WriteTimeout (38 MB file, 60 s write limit). Now: upload timeout 15 min (meta.UPLOAD_TIMEOUT), a lighter Reels copy (~5 Mbit/s, 1080x1920, 38 MB -> 26 MB, social_publish.reels_copy), clear error text for timeouts. httpx/httpcore logging set to WARNING in main.py because request URLs with the Meta app secret/tokens were written to logs/backend.log (owner told to reset the app secret).

## WhatsApp agent v2 (3 Oct) - "best version"
- Topic is ONE short line (max 14 words): a long topic keeps its first sentence/part before a colon, the rest is saved as material (`short_topic`, in apply_ops).
- Plan card is short (`plan_text`): topic, length/style/language, what it will teach (key facts, owner points ✅, owner examples 💡), settings with ✅ marks, cost. *DETAILS* shows every setting (`plan_details`, no "Why" section, no AI-instruction text).
- Script approval: YES -> `pipeline.prepare_script()` writes facts+script+picture ideas (state writing_script -> awaiting_script) and sends the numbered script with a free quick check (direct start / no filler / fits length / no repeats). OK -> video starts with that exact script (PipelineRequest script_parts + image_prompts + title + writing_notes + prepaid_cost). Any other reply = feedback -> the script is rewritten with the feedback and the last draft. NO -> cancel (only the script was paid).
- Progress messages while making: pictures+voice, AI clips, putting the video together, YouTube text (`progress_stage`).
- Ready message: one title (YouTube title also as the WhatsApp video caption), YouTube/Reels text block (title, description, hashtags); edit with TITLE: / DESCRIPTION: / HASHTAGS: / TAGS:.
- Publishing: *YES* = everywhere allowed: YouTube (private) + Instagram + Facebook when Meta is connected; *YES PUBLIC*; *ONLY YOUTUBE / ONLY INSTA / ONLY FACEBOOK*; *NO*. One summary at the end with all links, the REAL YouTube privacy (checked via API, warns only if it differs) and the real cost.
- *STATS*: views, likes, comments of the latest 5 YouTube uploads (youtube.fetch_videos, uses the existing readonly scope).
- pipeline refactor: `prepare_script(opts, voice_texts, prompts)` shared by the pipeline and WhatsApp. Tests: test_whatsapp (updated flow), test_whatsapp_v2.
- Fix (3 Oct): restarting start.sh during an Instagram post left it stuck on 'uploading' (Instagram processes the video for minutes after Facebook is done). Now the Instagram container id / Facebook video id are saved as soon as Meta has the file; at server start `social_publish.resume_after_restart()` finishes such Instagram posts (waits + publishes), marks such Facebook posts uploaded, and marks the rest failed with a clear message. Instagram processing wait raised to 15 min. Test: test_resume.py.

## Reels caption + Stats (3 Oct)
- Separate Reels caption: write_metadata also returns `reels_caption` (hook line max 10 words, 1-2 lines, 3-5 hashtags, never #Shorts; `ai_writer.reels_caption_from` cleans it). Saved in videos.reels_caption (migration b9c0d1e2f3a4, also adds videos.stats JSON + stats_updated_at). Instagram/Facebook posts use it (fallback: title + description). Editable on the video page (Reels caption box) and in WhatsApp (REELS: …); shown in the ready message.
- Stats: `services/stats.py` refresh(user) fetches YouTube (views/likes/comments/privacy, readonly scope), Instagram (likes/comments; views/reach/saves/shares/avg watch with insights), Facebook (reactions/comments; plays/reach/avg watch with insights) and saves them on each video; totals(). GET /stats?refresh=true. Frontend page /stats ("Stats" in the sidebar): totals per platform + per-video rows with links. WhatsApp: STATS (latest 5 + totals), STATS <words> (matching titles), refreshed if older than 10 min.
- Insights permissions are optional: META_INSIGHTS=true adds instagram_manage_insights + read_insights to the login (only after adding them to the Meta app, else Facebook login fails with invalid scopes). Without them views show "–" with a note. Tests: test_stats.py.
- Fix (3 Oct): Facebook views empty: the video_insights call asked several metrics at once (one unknown metric fails the whole call). Now one metric per call with fallbacks (blue_reels_play_count, fb_reels_total_plays, post_video_views, total_video_views); Meta's error text is kept in views_note and shown on the Stats page.

## Post remaining (bulk Reels)
- `POST /social/post-remaining` (routers/meta.py): every ready video not yet on Instagram/Facebook is marked "uploading" and posted one video at a time, oldest first, in one background queue.
- Videos page: "Post remaining (N)" button (with a confirm) and per-video labels: On / Posting… / Failed / Not posted for Instagram and Facebook.
- Not tested with real posting (it would publish for real). A restart during the queue fails the pending posts (resume_after_restart); press the button again.

## Loop ending: removed
- The owner did not like a script that ends by repeating its opening line (it feels like repetition). The loop-ending code was removed; the normal rule stays: the ending is new wording and never repeats an earlier sentence.

## Instagram auto-retry
- Instagram's upload server sometimes returns a vague "ProcessingFailedError: Request processing failed" (HTTP 400). Retrying later works. `social_publish.py`: one automatic retry after 60 s, only for that vague error (not permission, limit or login errors), Instagram only (Facebook is never retried automatically, to avoid double posts). `meta._rupload` now logs the HTTP status + body and puts them in the error text.

## Engagement plan (decided with the owner, not built yet)
- Owner chose to build first: (1) a stronger first 3 seconds (bold claim / surprising fact / visual shock instead of a plain definition) and (2) keyword pop-ups on screen as the word is spoken.
- Owner dislikes loop endings that repeat the opening line (feels like repetition). Do not repeat sentences.
- Research (Oct 2026, third-party blogs, not official YouTube): first 2 s decide it ("immediate hook retains ~19% more"); a new beat/visual change every 2-3 s; text overlays on the hook (60%+ watch muted); target 70-90% "viewed" in Studio; Shorts of ~13 s or up to 60 s do best; loop-friendly endings feed back into the start; 100+% retention is possible through replays.
- Owner's own data: quantum video 196% average watched (replays), search 25% of views, 58% swipe away overall.
- Owner asked for an interesting START IMAGE too (idea: first picture = one striking close-up subject, high contrast, a big number or object, plus the hook words popping on top; first shot starts zoomed in and pulls back fast). Not built yet. Remember all research points above when building.

## Engagement build (done Oct 2026): strong opening, first picture, pop-ups, pace
- Writer (`ai_writer.py` CRAFT_RULES OPENING): first sentence = the most surprising TRUE fact (max 14 words, never a question or teaser, never invented), second sentence = the "X is a ..." definition. An owner hook still wins. Old definition-first rule replaced.
- First picture: `FIRST_IMAGE_RULES` + `build_image_prompt(..., first=True)` (pipeline passes first=(i==0)): one bold close-up subject, high contrast, saturated, no text.
- Keyword pop-ups: `services/popups.py` (no AI): 1 key word per sentence of 6+ words, up to 3 in the first sentence, min gap 1.4 s (0.9 s in the hook), never the same word twice. Words timing from Whisper (also fetched when captions are off but the video is animated) or the script estimate. Off with env `KEYWORD_POPUPS=0` (no per-video switch yet). `AnimationSpec.popups` -> props `popups` -> `remotion/src/Popups.tsx` (big yellow word, upper-middle of the frame, fits the width, spring in, fades out). Captions stay a separate switch (off by default).
- Pace (`remotion/src/Scene.tsx`): first picture starts at 1.22x and pulls back in 1.8 s; every normal picture gets a small zoom punch every 2.5 s.
- Tested: popup picking on a sample script; one 12 s Remotion render checked by eye; backend tests pass (script_checks, facts, whatsapp_v2, animated, videos). Real AI behaviour of the new opening rule is NOT tested.

## OmniRoute: REMOVED (Oct 2026)
- The owner decided not to use OmniRoute. Everything about it is gone: `ai_clips.py` and `test_clips.py` (moved to `_to_delete/`), the AI-clip step in `video_jobs.py`, the OMNIROUTE_* and AI_CLIPS_PER_VIDEO settings (config, .env, .env.example) and the OmniRoute start block in `start.sh`. Earlier sections of this file that mention OmniRoute or AI video clips are history only.
- Left in place on purpose (works without OmniRoute, nothing calls it now): the generic clip support in `video_render.py` (`Scene.clip_bytes`) and in Remotion (`ClipScene.tsx`, `clip` props).
- Free-options research (Oct 2026): voice is the cheapest part (~$0.01/video); pictures (~$0.10) and writing (~$0.08) are where free options could save money. Ideas: Cloudflare Workers AI FLUX-schnell for pictures, Groq/Cerebras for writing, Kokoro (local, Apache 2.0) for voice. Not built; would be tested side by side first.

## Sound and script fixes (Oct 4, 2026)
- Quiet voice: videos were -27 to -33 LUFS (normal for Shorts is about -14) because nothing set the final level. `video_render.py`: `VOICE_LOUDNESS` (ffmpeg loudnorm I=-13, TP=-1.5) on the voice in `_audio_graph`; music gets `MUSIC_GAIN = 5` so the 2-3% music setting keeps the same balance. Tested: voice+music mix measured -14.8 LUFS, peak -3.6 dBFS. Videos already made keep the old quiet sound until they are re-rendered (Render button).
- Cut word ("computers"): the clip is already in the voice model output (not the render). Not fully fixable in code. Mitigation: `voice_energy.FLOW_BRIEF` now asks to say every word completely and slow down on long words. If a word is clipped again, record the voice again. (Whisper word timings are too noisy to detect clipped words automatically; tried, dropped.)
- Long pauses: `audio_merge.tighten_pauses` shortens every pause over 0.5 s to 0.38 s, applied to each voice chunk right after recording (before speed and merge). Sample: 48.6 s -> 43.8 s. Videos come out about 8-10% shorter than the planned length.
- Keyword pop-ups REMOVED (popups.py and Popups.tsx moved to `_to_delete/`; props and spec cleaned). Opening zoom pull-back and 2.5 s punch zoom stay.
- Writer: new CRAFT_RULES line FACT STRENGTH and audit check b0) STRENGTHENED (never turn "can" into "does", "not returned" into "never returns").
- Instagram auto-retry tested with fakes (`test_social_retry.py`): one retry for the vague error only; permission/limit errors are never retried; stops after one retry.
- The "63 s video" was not a bug: the script was 138 words, which matches a 60 s plan (2.3 words/s).

## Music volume default is now 2% (Oct 4, 2026)
- Every default changed from 0.03 to 0.02 (agent, WhatsApp text, API schemas, video model, render, music picker, video page). 0.02 is also the lowest the slider allows. The eval scorecard now expects 0.02. Remember `MUSIC_GAIN = 5` in video_render.py lifts the music together with the voice loudness fix.

## Pause tightening (pure Python)
`tighten_pauses` in `services/audio_merge.py` no longer uses ffmpeg (it silently failed on the Mac). It reads the wav with Python, shortens any silence over 0.5 s to 0.38 s. Tested on a real voice file: 67.5 s -> 62.6 s. Falls back to the raw audio with a log warning on any error.

## Punch zoom removed
The small zoom jump every 2.5 s (`PUNCH_FRAMES` in `remotion/src/Scene.tsx`) was removed; it looked sudden. Only the smooth slow drift and the first picture's pull-back (1.22x to 1x) remain.

## Attention upgrade (colour + motion), built October 2026
- Colour (backend): first picture = darkest palette colour as background + brightest accent as the subject (`FIRST_IMAGE_RULES`); middle pictures = calm, accent only on the one key object (`MIDDLE_COLOUR_RULES`); last picture = warmest, brightest colour fills the subject (`LAST_COLOUR_RULES`). All in `ai_writer.build_image_prompt(..., first, last)`; `pipeline.py` passes `last`.
- Size contrast: `SIZE_CONTRAST` rule in `image_styles.LOOK_NOTE` (tiny vs huge drawn side by side, no numbers).
- Signature colour: `SIGNATURE_COLOR` (env, default `#ffb300`) = colour of the progress bar (`remotion_render.SIGNATURE`; empty value = no bar).
- Video engine (Remotion): default transition is now a soft fade of 14 frames (`TRANSITION_FRAMES`, `transition="fade"`); four slow camera moves in turn (push in, pull out, drift up + in, drift down + out) in `Scene.tsx`; thin progress bar at the top (`Main.tsx`, prop `bar`). Tested with a real render in the cloud workspace (frames checked). Works only for the animated renderer; the classic ffmpeg renderer is unchanged.
- Colour steps could not be seen yet: they need new pictures, and the OpenAI account was out of credits.
- Backups: `$HOME/*.bak` (ai_writer.bak13, image_styles.bak1, remotion_render.bak2, pipeline.bak7, Main.bak2, types.bak2, Scene.bak3).

## TikTok (built October 2026): "Send to TikTok drafts"
- Backend: `services/tiktok.py` (login URL, token renewal, upload to the owner's drafts via `/v2/post/publish/inbox/video/init/`, status check), `routers/tiktok.py` (`/tiktok/status|connect|callback|disconnect`), `models/tiktok.py` + migration `c0d1e2f3a4b5`, `social_publish.py` now has a third platform "tiktok" (`connected_platforms`, `one_tiktok`). Posting goes through the same `POST /videos/{id}/social` and `/social/post-remaining` (only connected platforms are used).
- Scope `video.upload` only (no TikTok audit needed). Saved status: `uploaded` + `stage: drafts`; the owner presses Post in the TikTok app. Direct posting (`video.publish`) needs TikTok's app review first: NOT built yet.
- Settings: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REDIRECT_URI` (must be https, for example a free Cloudflare Tunnel address + `/tiktok/callback`).
- Frontend: Settings card, TikTok card on each video, TikTok badges and "Post remaining" count on the Videos page.
- Tested with a fake TikTok server (`backend/test_tiktok.py`); NOT yet tested with a real TikTok app.
- Backups in `$HOME`: config.bak6, social_publish.bak2, routers_meta.bak1, main.bak1, models_init.bak1, settings_page.bak1, videos_list.bak2, videos_id.bak1, use_videos.bak3, types_index.bak1.

## Quick share to TikTok (no developer login)
`frontend/src/lib/tiktok-share.ts` (`shareToTikTok`): one click opens `tiktok.com/tiktokstudio/upload` in a new tab, copies the caption (Reels caption, else title + description) and saves the video file. The person drops the file on TikTok and pastes the caption. Buttons: "Share to TikTok" in the TikTok card on a video, and a small "TikTok" button on each ready video in the Videos list. Works without the TikTok developer app; the automatic "send to drafts" is separate and needs the developer keys.

## Public stats page (Cloudflare Pages), October 2026
- `services/stats_page.py` + `services/stats_page.html`: one mobile-first page (dark/light, big numbers, per-platform colours, per-video bars, table view) built from the saved stats and published to Cloudflare Pages with `npx wrangler@4 pages deploy` (needs Node). The page address is `https://<project>.pages.dev/s/<secret code>/`; the code is `STATS_SHARE_CODE` or made from `JWT_SECRET`. Marked noindex (robots + header). The page is a snapshot and shows when it was updated.
- Settings in `backend/.env`: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` (Account > Cloudflare Pages > Edit; never print it), `CLOUDFLARE_PAGES_PROJECT` (default `easygo-stats`; created automatically).
- WhatsApp: after the STATS text the agent publishes the page and sends the link (`Assistant.send_stats_link`). Website: "Share page" button on the Stats page (`POST /stats/page`) publishes, copies and opens the link.
- Tested with a fake Cloudflare and a fake `npx` (`backend/test_stats_page.py`) and by rendering the page with real data. The real upload could NOT be tested from the sandbox (its network blocks api.cloudflare.com): first real test = press "Share page" on the Stats page while the backend runs on the Mac.
- Backups in `$HOME`: config.bak7, whatsapp.bak8, routers_stats.bak1, stats_page_tsx.bak1.
- Hourly auto-update: `stats_page.auto_worker` (started in `main.py` lifespan) wakes every hour, refreshes the numbers and puts the page online again only if they changed, or at least every 6 hours. Never crashes on an error. Tested with fakes (`backend/test_stats_auto.py`). Backups: main.bak2, stats_page_py.bak1.
- WhatsApp STATS now sends ONLY the stats page link when the page is set up (`Assistant.send_stats_link` returns True). If the page cannot be published, the agent says why and sends the numbers as text instead. Backup: whatsapp.bak9.

## Exact script mode (fix for the weak script writer)
- Problem: the owner's finished script was treated as "material", squeezed into 2 key facts, then rewritten (70 words for a 127-word script).
- Now: a WhatsApp message starting with `SCRIPT:` / `EXACT:` / "use this exact script" (or a long text saying "word for word") is saved as `decisions["script"]`. The AI cannot set it.
- With an exact script: no fact sheet, no writer, no editor, no final check. The code cuts the text at sentence ends into scenes (about 11 words each, 3-12 scenes), the words stay identical (only `tts_clean` for voice). One AI call makes the title, the look and the picture ideas (`ai_writer.plan_exact_script`).
- Length follows the script (words / 2.3 s) and is locked. Feedback on an exact script is refused (send a new `SCRIPT:` instead).
- Code: `ai_writer.split_exact_script / exact_seconds / plan_exact_script`, `PipelineOptions.exact_script`, `agent.plan_for_user(exact_script=)`, `whatsapp.is_exact_script / save_script / apply_locks`. Test: `backend/test_exact_script.py`.
- Not done yet: plainer words for the fact sheet and the simple writer (`WRITER_MODE=simple`) as default.

## Writer v2 (default since 4 Oct 2026) — why the scripts were dumb, and the fix
Causes found in the old chain (fact sheet -> writer -> editor -> final check -> trim):
- One fixed template for every topic ("X is a ...", how it works, an analogy, a takeaway), also pushed by the content styles.
- Rules that fought: the opening had to be a surprising fact, but the final check demanded a plain "X is a ..." definition opening
  (that is where lines like "Artificial intelligence is technology running on computers" came from).
- "Linked examples / think of it like" rule -> forced filler analogies.
- The owner's material was squeezed into 2-3 "main ideas" by the fact sheet, and the planner's default 30 s cut it further.
- Up to 4 AI passes rewrote the script; each pass drifted further. Writing used "low" effort with ~2,500 words of rules.
Fix (ai_writer.write_plan_v2): ONE writer at medium effort reads everything the owner gave (decisions + full material, not a fact
sheet), decides what it is (finished script -> keep it; research -> find the story; topic -> known facts), picks the shape that fits,
writes scenes. ONE light check fixes only wrong/strengthened facts, repeats, tool-talk (cannot restyle). One call makes the pictures.
Length: if the owner never chose one, the writer fits it to the content (max 60 s); the plan card says "fits the script, max 60 s".
Measured on 3 real inputs (evals/compare_writer.py, results in evals/results/compare_old.json vs compare_v2b.json):
old 69-70 words, ~2 min, ~$0.06 each, owner's script rewritten; v2 119-121 words, ~50 s, ~$0.025 each, owner's script kept word for word.
Old chain is still there: WRITER_MODE=old in backend/.env. Tests: backend/test_writer_v2.py, backend/test_exact_script.py.

## Picture colours: no more "everything one colour" (4 Oct 2026)
- Problem: the first picture of the water video had water, chip and everything in the same accent colour (the rule said "bright subject in the accent colour", and the model painted every object with it).
- Fix: first picture = dark background, ONLY the key object gets the bright accent, every other object gets a different palette colour that suits what it is. Middle and last pictures got the same "each object its own colour" rule. `image_styles.look_prompt` now says to use the palette as a family (closest palette colour to each object's real colour).

## Retry failed uploads from the stats page (4 Oct 2026)
- The stats page shows a red "Upload failed: Instagram" box under any video whose upload failed (YouTube, Instagram, Facebook, TikTok), with a "Retry on WhatsApp" button.
- The page is static (Cloudflare) and the backend has no public address, so the button opens WhatsApp with the message `RETRY <first 8 letters of the video id>` ready to send. The agent then posts again to the failed platforms and sends the links.
- WhatsApp commands: `RETRY` = list failed uploads; `RETRY 926698d1` = retry what failed; `RETRY 926698d1 insta` = post there again anyway.
- Optional `WHATSAPP_BOT_NUMBER` in backend/.env (the bot's number, digits): the button then opens the bot chat directly; without it WhatsApp asks which chat to send to.
- Code: `stats_page.failed_uploads`, `snapshot()["wa"]`, template `failBox`, `whatsapp.RETRY_RE` / `Assistant.retry_uploads`.
- Update: `RETRY` now sends a lettered list (A, B, C...) of ready videos from the last 14 days that FAILED or were NEVER posted to a connected platform (YouTube, Instagram, Facebook, TikTok). Reply `A`, `A and C` or `ALL` (within 15 min) and the agent uploads each to what was missing. Code: `Assistant.missing_uploads`, `retry_picked`, `PICK_RE`.
- RETRY list: `SKIP A` / `SKIP A and B` (also `DONE A`) removes a video from the list for good (ids saved in `backend/retry_skipped.json` on this computer). Reason: a video can be uploaded outside what the tool recorded, so the list can show it by mistake. The "From Machine Controls to Conversation" video (aa52d5d7) has no upload record in the database (no YouTube, Instagram or Facebook entry), so it showed in the list.

## Instagram "Request processing failed" (HTTP 400) — 4 Oct 2026
- Seen on the AI water video and the RAG video, twice each (the automatic retry after 60 s failed too; `retriable: false`). Facebook accepted the same files. The sent file was normal (H.264 High, 1080x1920, 30 fps, AAC 48 kHz, yuv420p, ~34 MB after `reels_copy`), so the file itself is not the cause. Earlier videos uploaded fine, some only after hours/another try.
- The upload takes ~2 minutes and the error comes at the end, so a slow or cut upload is a suspect (Instagram and Facebook upload at the same time over the same home connection).
- Changes: (1) on a failed upload the container's own status is read and added to the error and log ("Instagram says: ..." — usually a numbered reason); (2) a lighter second try was added and REMOVED again at the owner's request (it would lower quality): the retry sends the same file as the first try.
- Next step if it still fails: read the new "Instagram says:" text in the failure message / backend log.

## Sound effects (added Oct 2026)
- Free, licence-free sounds made by code: `backend/tools/make_sfx.py` (needs scipy) -> 27 wavs in `backend/app/assets/sfx/`.
- `backend/app/services/sfx.py`: `tags_for` (AI word per scene or keyword fallback + rhythm rules), `plan_cues` (whoosh on every cut, scene sound, payoff chime), `render_track` (one stereo 48 kHz wav, same length as the video).
- The script step (`plan_exact_script`, so also writer v2) now returns a `sounds` word per scene (`ShortPart.sound`). Pipeline stores `"sound"` in each `video.scenes` item (a missing key = old video, no sounds). `video_jobs._do_render` builds the track and `video_render` mixes it under voice + music (`_audio_graph(..., sfx_index)`, limiter at 0.97).
- Turn off: env `SFX=0`, or request field `sfx=false`. Volume: default SFX_DB=0 (scene sounds about 30% of the voice, loops about 5-10%); change with env `SFX_DB=`.
- Sound failure never fails a video (logged and skipped). Test: `backend/test_sfx.py`. Sample: `_samples/ai-water-with-sounds.mp4`.
- Next: motion tricks (parallax, ripple, particles), tested on the lightning-rod video.

## Motion: depth and life (added Oct 2026)
- No AI model, no cost (the free depth model could not be downloaded). Pictures are flat art on a plain background, so `backend/app/services/motion_layers.py` cuts the subject out (everything unlike the border colour), makes a plain background plate, and finds water (cyan area bigger than 3.3% of the picture).
- Remotion `MotionScene.tsx`: subject floats in front (bigger push-in, bob, tiny tilt, soft shadow), water ripples (SVG displacement, only on the water mask), `Particles.tsx` drifts dust / bubbles / steam / sparks / rain over it. Particle kind comes from the scene's sound word (`motion_layers.FX_FOR_SOUND`), default dust.
- Used for animated renders only; scenes with a pen drawing or an AI clip keep their own effect. Off with env `MOTION=0`. Never fails a video (`write_motion` returns None on any error).
- Cost: render is slower (cloud 2-CPU test: about 3x the static render). Test: `backend/test_motion.py`. Samples: `_samples/motion_compare.mp4`, `motion_only.mp4`.
- Not done: parallax from a real depth map (needs a model download), heat shimmer, overlay clips.

## Stories (added Oct 2026)
- After each Reel posts OK, `social_publish.story()` posts the same video as an Instagram Story (`meta.post_instagram_story`, media_type=STORIES) and a Facebook Page video story (`meta.post_facebook_story`, video_stories start/rupload/finish). Result saved as `story` ("posted"/"failed") and `story_error` inside the platform entry of `video.social_posts`; a failed story never changes the Reel's status.
- Off with env `STORIES=0`. Test: `test_social_retry.py` (story part). NOT tested against real Meta yet. Needs the same login permissions; if Meta refuses, the reason is in `story_error`.
- Links: Meta's API has no link sticker for stories (not in the docs), so a clickable link/thumbnail story is not possible automatically; do it by hand (share the Reel to your story) if wanted.

## To do (owner's list, Oct 2026)
1. DONE (needs owner review of picks): Own sound library: free Freesound key in .env, download CC0 sounds (+ hand-picked Pixabay/Mixkit), a "card" per sound (what it is, mood, length, hit or loop), volume evened out. The AI picks a sound per scene from the cards, or none if nothing fits. Test on ~20 past scripts, owner marks picks good/bad.
2. DONE: no whoosh on picture changes by default (SFX_CUTS=1 brings them back). Volume back to full (SFX_DB default 0, owner choice). Video 21cea4b4 re-mixed without whooshes (old copy in _samples).
   Freesound: key in backend/.env (FREESOUND_API_KEY); freesound.org + cdn.freesound.org allowed for both of my shells (tested OK). API terms: commercial use to be agreed with UPF.
3. DONE (needs owner OK on the look): Richer pictures: each picture shows the subject in rich, correct detail (e.g. a quantum computer with its real parts: gold chandelier stages, cables, cooling), with more relevant things that add information, never random clutter, no text. Change the picture rules (ai_writer EXACT_PICTURES_SYSTEM, FIRST_IMAGE_RULES, image_styles.look_prompt), then compare old vs new pictures.
4. Motion: check render time on the Mac; try on the lightning-rod video.
5. Stories: check the first real story upload (story / story_error in social_posts).
6. Instagram "Request processing failed": wait for the next "Instagram says:" text.
7. Lightning-rod live-clips video (Gemini Flow): owner will make it.

## Richer pictures (added Oct 2026)
- Cause of plain pictures: the rules said "one bold, simple subject", "only a few objects", "no small details". Replaced with: one main subject drawn rich and accurate (its real parts) + 3-5 small supporting details that carry true information about the scene, never filler; subject fully inside the frame with empty space on all four sides (detail must not mean bigger/cropped). Changed in `ai_writer.py` (EXACT_PICTURES_SYSTEM, FIRST_IMAGE_RULES, IMAGE_RULES), `image_styles.py` (INK_PROMPT, LOOK_NOTE).
- Test (quantum computer, 3 scenes, old vs new, about 10 cents): `_samples/rich/compare.png`, `compare2.png`. New pictures show real parts (gold plates, cables, cooling shells, chip) and are clearly richer.

## Recorded sound library (added Oct 2026)
- Built from Freesound, CC0 only: `backend/tools/build_sound_library.py` (needs FREESOUND_API_KEY + OPENAI_API_KEY in backend/.env; resumable; run `python3 tools/build_sound_library.py [concept ...]`; BUILD_SECONDS / PARALLEL env knobs; previews are free, no login). 87 concepts, 311 wavs in `backend/app/assets/sounds/` (about 170 MB) + `library.json` (cards: what it is, kind hit/loop, seconds, gain_db, title, Freesound id, author, licence).
- Each file is trimmed, peak -3 dBFS; `gain_db` evens loudness (hits about -30 dBFS average, loops -40, peaks under -14 / -27) so no sound blasts.
- Picking (`sfx.py` + `ai_writer.py`): the script step (`plan_exact_script`) sends the library list (`sfx.catalogue_text()`) and the AI proposes one concept per scene or "" ; `check_sounds()` = (1) plain-code gate `sfx.has_evidence` (EVIDENCE regex per concept: the scene words or picture idea must literally mention the sound's source) then (2) a strict AI second opinion. An empty answer is trusted (scene stays silent, no forced sounds). Old words (zap, drip...) map to recorded twins via `LEGACY_TO_CONCEPT`; old videos still render. Without the library everything falls back to the synthesized sounds.
- Test on 10 past scripts (`_samples/sound_picks5.json`): 17 of 100 scenes got a sound, roughly 6 in 10 clearly right; the rest plausible or weak (generic ones like gears/switch on abstract scenes). Owner to mark good/bad; then tune EVIDENCE.
- Licence note: Freesound API terms say commercial API use is agreed with UPF case by case; the sounds are CC0. Email them if the channel earns money.
- Not done: cut sounds (11 new ones in `backend/tools/make_sfx_cuts.py`-style sampler) were NOT added: the owner chose no transition sound.

## AI clips from pictures (Oct 2026) -- WaveSpeed
- `backend/app/services/seedance.py` makes a clip from a scene's picture via WaveSpeed (default model Seedance 1.0 Pro Fast: 480p $0.012/s, 720p $0.024/s; 2-12 s, we use 3-12 and the scene's own length). BytePlus was dropped: Seedance 2.0 needs a $30+ balance/plan; its Mini model id was dreamina-seedance-2-0-mini-260615.
- Off until `WAVESPEED_API_KEY` is set and `CLIP_SCENES>0` (first N scenes, animated renders only). Env: `CLIP_MODEL`, `CLIP_RESOLUTION` (480p), `CLIP_PRICE` ($/s for the cost shown when using another model).
- `video_jobs._do_render` makes the clips in parallel, sets `Scene.clip_bytes` (Remotion already plays clips; motion layers skip those scenes) and adds the cost. A failed clip keeps the picture.
- Verified with the real API: a 3 s 480p clip cost $0.036. The clips are stored on a CloudFront host (this cloud workspace cannot download them; the Mac can).
- Other WaveSpeed models seen (image-to-video, $/s): Pruna p-video-2 720p 0.025 (1-20 s), PixVerse v6 720p 0.045 (1-15 s), Grok Imagine 1.5 480p 0.08, Seedance 2.0 Mini 480p 0.06 (4-15 s). Test script: `backend/test_wavespeed_clips.py`; unit test `test_seedance.py`.
- Same session: water ripple off (`MOTION_WATER=1` brings it back); image quality default "low" (about 45% cheaper per picture, same look in a 4-picture test).
- Clip fix (Oct 2026, after the battery video: a clip showed a hand inserting then removing a battery and new objects appearing): the clip prompt now only allows tiny motion of what is already in the picture (no new actions/objects/people, still camera); `camera_fixed` for Seedance, `prompt_upsampling=false` for Pruna; clips capped at `CLIP_MAX_SECONDS` (default 4, was the scene length) and the video holds the last frame. Per-model extra fields live in `MODEL_EXTRAS` (models reject unknown fields).
- Second model to compare: `CLIP_MODEL=pruna-ai/p-video-2/image-to-video`, `CLIP_RESOLUTION=720p` ($0.025/s).
- Clip prompt v3 (Oct 2026): the "smoke from the phone" came from the previous prompt listing "drifting dust or steam / glow" (the model draws the words it is given). Now the prompt is `seedance.motion_prompt(idea)`: "The picture shows: <that scene's picture description> + simple rules" (fire flickers, water flows, vehicles drive slowly, wind moves leaves/cloth, people breathe/blink; everything else still; add nothing new). The picture description is saved per scene as `scene["idea"]` in `pipeline._run` (text after "Scene:", first paragraph). Old videos without `idea` get the rules alone. Words smoke/steam/dust/glow are kept out of the prompt on purpose (test_seedance.py checks).

## AI video clips REMOVED (Oct 2026)
- The owner removed the video model completely ("simple things were good"): clips from Seedance/Pruna (WaveSpeed) showed odd things (a hand inserting/removing a battery, smoke from a phone). `video_jobs` no longer makes clips, `pipeline` no longer saves `scene["idea"]`, and the WaveSpeed key + CLIP_* lines are gone from `backend/.env`.
- The code is parked in `backend/_removed/` (seedance.py, its test, the WaveSpeed test scripts) in case it is ever wanted again. `ClipScene.tsx` / `Scene.clip_bytes` still exist but nothing sets them. Videos use pictures + pen-draw + the motion layers (dust/bubbles/sparks/rain) as before.
- Facts learned, if clips are ever revisited: WaveSpeed Seedance 1.0 Pro Fast 480p $0.012/s; Pruna p-video-2 720p $0.025/s; models invent actions/effects when given example effect words (steam, glow) in the prompt.

## Option 2: "I make the clips myself" (Oct 2026)
- Agent plan card has a switch: 1 = app makes everything (as before), 2 = own clips. The agent also sets `own_video` itself when the user says they will make the video part themselves.
- `own_video=True` (PipelineRequest/PipelineOptions): pipeline makes pictures + voice + sounds + YouTube text, then stops with status `awaiting_clips` (no render, no auto-publish).
- Clips live in `video.scenes[i]`: `clip_key`, `clip_to` (0-based, inclusive). One clip may cover several scenes.
- Routes (routers/videos.py): `GET /videos/{id}/frames.zip` (pictures, voice, scene_times.txt), `POST /videos/{id}/clips` (file, from_scene, to_scene; 1-based), `DELETE /videos/{id}/clips/{from_scene}`. "Make the video" = existing `POST /videos/{id}/render`.
- `_do_render` (video_jobs.py) merges the scenes a clip covers into ONE Scene (summed duration, clip_bytes); sound-effect cues still use the per-scene durations. Needs the animated style + Remotion, otherwise a clear RenderError.
- UI: `components/videos/clips-panel.tsx` on the video page. Test: `backend/test_own_video.py`.

## WhatsApp: 1 Automatic / 2 Manual + clips (Oct 2026)
- Any new idea in idle (no AI call) -> menu "1 Automatic / 2 Manual" (state `choosing`, `ask_mode`/`choose`). `AUTO:` / `MANUAL:` at the start skips it.
- Automatic: `auto_add` -> `split_auto_items` (numbered/bulleted list = many ideas, `---` line = many scripts) -> queue file `backend/whatsapp_queue.json` -> `auto_worker` (one at a time, item removed when taken, resumes after restart in `run()`) -> `auto_make` (plan_for_user + apply_locks + prepare_script + `start_from`) -> `deliver(auto=True)`. An Automatic video never takes over a Manual chat (then: "send RETRY later"). `AUTO PUBLISH ON/OFF` in `backend/whatsapp_settings.json`. `QUEUE`, `CLEAR QUEUE`.
- Manual simplified: no "Final decisions" message, no progress-stage messages, YES/OK/NO/CLIPS answered by code (no AI call), script writing runs in the background, `understand()` never crashes.
- Manual + CLIPS (reply CLIPS instead of YES on the plan): video made with own_video -> `awaiting_clips` -> bot sends pictures of scenes 1-3 (`own_clips.SUGGESTED`) as JPEG (`client.send_image`) -> owner sends clips (WhatsApp video/document, caption = scene number or range, none = next suggested scene) -> `own_clips.attach_clip` -> `DONE` -> `own_clips.make_final` (forces animated, start_render) -> video sent -> publish. Also SCENES, PIC n, REMOVE n.
- `services/own_clips.py` holds the clip logic for both web and WhatsApp. Tests: `backend/test_whatsapp_modes.py` (all pass). Old `test_whatsapp.py` was already failing before this change and expects the old flow (no menu).

## Clip-ready pictures (Oct 2026)
- Owner's problem: pictures were still lifes (a battery on a table), useless for making short clips.
- `ai_writer.CLIP_READY_RULE` (general, not topic-specific): every picture catches a moment in progress taken from the scene's own words, with one clear natural motion a 3-5 s clip can continue; the kind of action varies (people, machines, vehicles, nature, light...); never people (or one action type) in every picture; abstract ideas shown as a real situation. Added to EXACT_PICTURES_SYSTEM (default writer v2 + exact scripts), PLAN_SYSTEM and SIMPLE_SYSTEM. PLAN_SYSTEM's old line "Many pictures should be only the subject itself" removed.
- IMAGE_RULES (image model): "CAPTURE THE MOMENT" sentence; "real people" -> "real recognisable people (invented people are fine)" so workers etc. may appear.
- Not tested with the real AI from the VM (no OpenAI access there). Backup: ~/bak_modes/ai_writer.v2.py on the VM.

## Upload fixes (6 Oct, Tesla video: 126 MB, YouTube "Broken pipe", Instagram "Request processing failed")
- youtube.upload_video: next_chunk(num_retries=5) + up to 4 resumes on ConnectionError/OSError (dropped connection), logs "connection dropped".
- meta.post_instagram: if rupload answers an error but the container status is IN_PROGRESS (Instagram has the file), wait in finish_instagram instead of failing.
- video_render Mac encoder (h264_videotoolbox): 10M/14M -> 6M/9M (about 40% smaller files, ~45 MB per minute).

## Captions default, closing line, opening (Oct 6)
- Captions are ON by default (agent plan, PipelineRequest, PipelineOptions, web wizard). Non-English stays off (font cannot draw those scripts).
- Written scripts (V2_SYSTEM, SIMPLE_SYSTEM, PLAN_SYSTEM) end with one short closing line: like it / send it to a friend / comment a question. Never "this video" (META_RE would remove the sentence). V2 checker keeps it. Owner's exact scripts are NOT changed: add the line yourself.
- Opening rule: a striking true fact, "wait, what?" claim or short question, 14 words or fewer, never a definition. Drawing effect never starts on scene 1 (pick_scenes already skips it).

## Claude jobs (drop folder)
- `backend/app/services/claude_jobs.py`, started in `main.py` lifespan. Watches `backend/claude_jobs/inbox/*.json`, runs them with the app's own `generate_speech` / `generate_images` (OpenAI key from the app), writes results to `backend/claude_jobs/out/<job>/` (+ `status.json`), moves the job file to `done/`.
- Job types: `speech` (voice, instructions, lines[id,text,instructions,voice]), `image`, `images` (items[name,prompt], size, quality, background, format, count). Needs an app restart once. Used by Claude (which cannot reach OpenAI or localhost itself) for flagship videos.

## Flagship toolset (locked Oct 7)
- Flagship videos live in `flagship/` (own Remotion project, not the main app). Ink style + palette (robot video used Cobalt & lemon), code-drawn graphics, cedar voice, Montserrat 800 captions.
- Locked extras for new videos: **LottieFiles** (free animated icons/ratings via `@remotion/lottie` + `lottie-web`) and **Three.js** (3D objects/camera via `@remotion/three`, `three`, `@react-three/fiber`). Not used: Rive, Motion Canvas, Manim (only if Remotion can't do it).
- Flagship package.json updated with these; run `npm install` in `flagship/` on the Mac before rendering there.

## Locked task 2 (Oct 7): highlight-word captions
- Caption style: whole phrase (5-7 words) visible; the word being spoken is bright, slightly bigger, with a sliding box/glow behind it; other words dimmer/smaller; spoken words fade a little; next phrase pops in. Like the TokenRace demo (active chip orange+glow, others plain).
- Needs exact word timing from Whisper (word-level timestamps via the app's OpenAI key; run through the claude_jobs drop folder). Robot video currently spreads words evenly across each line (RobotVideo.tsx WORDS).
- Build for: flagship videos first; optionally also as a caption option in the main app (remotion/src/Captions.tsx). Not started yet.

## Locked task 3 (Oct 7): one sound-effects library
Goal: combine the two effect sets into ONE library and make it better. Not started yet.
- Combine: the 311 recorded Freesound CC0 sounds (`backend/app/assets/sounds/`, tagged by concept in `library.json`, placed automatically on scenes by matching script words) AND the 27 code-made sounds (`backend/app/assets/sfx/`, made by `backend/tools/make_sfx.py`, used for transitions, pops, ticks). Both are SHORT SOUND EFFECTS ONLY. They are NOT music. Background music is separate (the Music page / uploaded tracks, labelled by `music_tags`).
- Add a note in the code/docs of the merged library: "short sound effects only, not music" so there is no confusion later.
- Add a free UI and motion pack: CC0 interface sounds (e.g. Kenney) plus more CC0 transitions and risers from Freesound, about 100-150 sounds. Record id, link and licence (CC0 only) for each, like `library.json`.
- Normalise loudness once: match all effects to the same level so they sit evenly under the voice (e.g. ffmpeg loudnorm per file).


## Claude from WhatsApp (Oct 7)
- `backend/app/services/claude_agent.py`: WhatsApp "CLAUDE: <idea>" starts Claude Code on the Mac (`claude -p ... --output-format json --permission-mode acceptEdits`,
  allowed tools Read/Write/Edit/Glob/Grep/Bash/WebSearch/WebFetch, blocked rm/rmdir/sudo/git push). It reads flagship/VIDEO_CONTEXT.md and makes a flagship video.
- Checkpoints: Claude writes flagship/jobs/<job>/stage.json {stage, message, files}; the app sends it on WhatsApp (text, images, mp3, mp4 < 15 MB);
  the owner's next reply resumes the session (`--resume <session_id>`). "CLAUDE AUTO:" skips checkpoints. "CLAUDE STATUS", "CLAUDE STOP".
- State: backend/claude_agent_state.json (a job "running" during a restart becomes "waiting"; the next reply resumes it). ANTHROPIC_API_KEY is removed from Claude's env so it uses the owner's Claude login.
- WhatsApp client gained send_audio. Wired in Assistant.process (explicit CLAUDE commands first; while a Claude job waits, other text goes to Claude except HELP/STATUS and the global commands above it).

- (Oct 7, later) claude_agent.py rewritten as a CHAT: "Claude" = Claude mode on (all messages to Claude, live streamed replies via
  --output-format stream-json, max one WhatsApp message per 40 s, typing indicator), "Claude off/new/status/stop", files via "SEND: <path>" lines,
  "VIDEO_DONE" closes the conversation (notes stay in flagship/jobs/<slug>/NOTES.md). Optional CLAUDE_MODEL=... in backend/.env picks the model.

- (Oct 7, later) WhatsApp -> Claude REMOVED at the owner's request (plan usage too high). Hook taken out of Assistant.process and HELP;
  claude_agent.py + state moved to backend/_removed/claude_whatsapp/. send_audio and last_msg_id stay (harmless). Flagship videos are made in Cowork only.
- (Oct 7) YouTube stats stopped updating: the refresh token died exactly 7 days after connecting (29 Sep -> 6 Oct, "invalid_grant").
  That is Google's 7-day limit for OAuth apps in "Testing" mode. Fix for the owner: reconnect YouTube in Settings, and set the OAuth
  consent screen to "In production" in Google Cloud so it stops expiring. Code: stats.PROBLEMS/warnings() -> the Stats page shows a red
  warning and WhatsApp STATS adds a line when a platform fails, so old numbers are not shown as fresh.

- (Oct 7) Real cost tracking for Claude's jobs: claude_jobs records every OpenAI call (picture/repaint token usage from OpenAI's reply,
  voice and Whisper by audio length) to backend/claude_jobs/costs.jsonl, tagged with the job's "video"; status.json shows cost_usd;
  job "cost_report" totals a video. pricing.py gained IMAGE_TEXT_IN/IMAGE_IMAGE_IN/IMAGE_OUT per-token prices (input ones are assumptions).

## Digital Technology channel (started 2026-10-11)
Second channel, separate from Easy Go. Files with prefix dt_ ; notes in flagship/dt/NOTES.md and rules in flagship/dt/INSTRUCTIONS.md (read both first). Name, style and first long-video topic not decided yet.

## Upgrade, steps 1-2 done (2026-12-02)
Full check + plan in `UPGRADE_PLAN.md`. Done now:
- "General" video option (besides the 3 channels): folder videos/General/, rules `studio/claude_memory/CHANNEL_GENERAL.md` (Saud gives all instructions). Added to backend (video_library CHANNEL_DIRS, library_sync CHANNELS) and frontend (`lib/video-nav.ts` CHANNELS).
- `studio/claude_memory/channels.json`: default settings per channel (1080x1920, 30 fps, max 180 s, ElevenLabs voice id/model). Copied into video.json `settings` when a video is made.
- `studio_mcp/project.py` + new `cli.py` commands: new, init, list, info, stage, script, approve, snapshot, history, restore, checkout, commit. video.json gets `stage`, `approvals`, `settings`; each video gets research.md, visual_plan.md, script/, edit/history/ (undo points).
- Safe save: Claude edits copies (edit/.claude_work) and commits; commit refuses if the app changed the same file, snapshots first, bumps timeline rev so open tabs reload.
- Tested on a throwaway copy (new General video, script save + approve, commit, conflict refusal, history, restore). Real videos untouched; old videos get the fields only when `cli.py init` is run on them.
- Next: step 3 (channel settings + ElevenLabs default in the app), step 4 (uploads move with their scene), step 5 (render list, voice reuse), step 6 (clean-up, needs Saud's OK).

## Upgrade, steps 3-6 done (2026-12-02)
- Step 3: app "Channels" page (sidebar) = view/edit channels.json per channel (GET/PUT /settings/channels); rules text shown read-only. New videos (any creator: app, cli, video.py) get stage/approvals/settings in video.json (video_library.ensure_video + channel_defaults). Speech jobs default to ElevenLabs with the channel voice; clear ElevenLabs error reasons; never auto-switch to OpenAI. (The old Voice/Images pages are no longer in the frontend, so there was no Voice page to change.)
- Step 4: cli.py commit realigns timeline clips when scene lengths change (each clip anchored to scene + offset via the @render pieces of the main track). Tested: longer scene, shorter scene, cut main track.
- Step 5: edit_worker writes edit/render_history.jsonl (kind, scenes, time, seconds, error tail; stderr now captured); /edit state returns render_history + project; Studio top bar shows Stage + Renders list. ElevenLabs voice cache (backend/claude_jobs/voice_cache, key = voice+model+settings+text). commit returns scenes_to_render. cli render/final/status report app_running.
- Step 6: 30 old .tgz/.tar packages + unused py3.15 venv moved to _to_delete/2026-12-02_old_packages/ (117 MB; also holds a backup copy of backend/.env WITH KEYS and the old server.py). Duplicate OPENAI_API_KEY in backend/.env commented out (the later one was the one in use). studio_mcp/server.py rewritten as a thin MCP wrapper over cli.py.
- Checks: py_compile on all changed Python; tsc --noEmit passes; eslint clean on new files (page.tsx has 10 older react-hooks errors, unchanged). Seen live on the Mac (app on port 3010): Channels page loads real values, save works, bad value rejected; Studio top bar Renders list opens. Video 032 has no project fields yet (run `cli.py init` + set its real stage when continuing it).
