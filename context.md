# App state (short). Keep this page short and current. Last updated: 2026-12-07

Full history until 2 Dec 2026 (reference only, never rules): studio/claude_memory/archive_2026-12-02/project_root/context_full_history_until_2026-12-02.md

## What runs
- Frontend Next.js 16 (port 3010): Home (`/folders`: system problems, Needs attention, Continue, Channels), All videos (`/folders/open`), Channels (`/channels`), Studio editor (`/folders/studio?path=...`).
- Backend FastAPI (port 8010, uvicorn --reload): auth, edit (Studio state, timeline save with rev check, imports, export), video_folders (+ GET /video-folders/system), settings (+ channels). Old image/voice/media/videos/usage APIs are off unless LEGACY_ROUTES=1 in backend/.env.
- edit/full_render.json is shared by Studio Export and Claude's final render; "kind" says which ("export" / "final"). Exports are filed with source "studio-export" and never used as the Studio's base render.
- Tests: `python3 -m unittest discover -s tests -t tests -v` (stdlib only; ffmpeg tests skip without ffmpeg).
- The Studio main track follows scenes.json on every save (project.follow_scenes); `cli.py commit` also builds the
  Voice/Music/Effects tracks, re-times scenes to the voice and renders changed scenes. Home polls /video-folders/stamp (2 s).
- Background loops in the backend: claude_jobs (job drop folder: speech/images/transcribe/sfx/music/import/cost), script_jobs (same inbox, "type": "script": runs a project .sh one at a time = 3D / parts renders; services/script_jobs.py; replaces blender_helper, audit H), edit_worker (renders from edit_queue/render_requests, writes edit/render_history.jsonl), library_sync.
- Autostart: macOS LaunchAgent com.saud.videoapp runs start.sh at login (tools/autostart).
- Secrets only in backend/.env (OPENAI_API_KEY, ELEVENLABS_API_KEY, ...). Never print them.

## Project model (since 2 Dec 2026)
- One folder per video: videos/<Channel>/NNN_<slug>/ with video.json (stage, approvals, settings, versions), research.md, script/, visual_plan.md, plan.md, edit/ (scenes.json, map.json, timeline.json v2, history/ undo points, render_history.jsonl, imports/).
- Channels: Easy Go, Saud Ahmad, LearnDigit, General. Defaults in studio/claude_memory/channels.json (editable on the Channels page).
- Claude's tools: studio_mcp/cli.py (and studio_mcp/server.py = same tools as MCP for desktop-app chats).
- Voice: ElevenLabs by default (channel voice), cached per identical line; never auto-switch to OpenAI. Since 6 Dec: one shared tool, `cli.py voice <video>` (studio_mcp/voice.py), then `project.resync` moves scenes with "voice_from"; `cli.py check` validates before renders.

## Reality checks (7 Dec 2026, audit pass: docs/CHANGES_2026-12-07.md)
- `video_library.reality(v)` = what a video really has + each gap with its fix command; `cli.py check --all` (table), `cli.py doctor` (+ work: broken videos, failed renders, stuck queue, background failures, compositions not in git).
- A finished file always plays in the Studio without scenes.json (`studio_base`, pinned in edit/studio_base.json).
- Every export / final render is checked (`verify_version`, stored in full_render.json "check"); `tools/video.py verify|faststart|posters`.
- Background failures: edit_queue/_app_problems.json (services/problems.py), shown on Home.
- `check` follows the composition's imports (missing fonts/images/sounds/packages) and refuses renders under 3 GB free.
- One job queue (audit H): `cli.py run-script` / `job` / `jobs` / `job-stop`; finished jobs in backend/claude_jobs/jobs.jsonl; `video_library.job_queue()` = waiting / running / failed for doctor, check --all, Home (+ "Running for Claude" line) and the Studio's Renders list.
- End-to-end test: `python3 tools/e2e_test.py` (fixture in tests/e2e + studio/src/e2e_test; no keys needed; `--real-voice`).

## Known loose ends
- Video 032 (regression) was started before the project fields: run `cli.py init` and set its real stage when continuing.
- Audit items not done yet: B3 (general "inputs missing" refusal per step), C2/C3 (ElevenLabs 401 on the account check; no Whisper -> captions), C5 (compare voice copies), F3 (lock for video.json / plan.json between two Claude sessions).
- frontend has older react-hooks (React Compiler) lint errors for the intentional "latest ref" pattern; build and tsc are clean.
- 6 Dec 2026 second pass (A-D): docs/CHANGES_2026-12-06.md.
- _to_delete/ holds old packages and a backup of backend/.env (has keys): Saud deletes it when happy.
- 2 Dec 2026: backend/app/services/app_health.py writes edit_queue/_app_health.json every 15 s; `cli.py doctor` = STEP 0 for every video chat. edit_worker closes stuck .running renders at app start. 33 asset-only folders in videos/ carry ASSETS_ONLY.json (check accepts them). WAVESPEED_API_KEY is NOT in backend/.env (needed before any Seedance clip).
- 6 Dec 2026 bug-fix pass (details: docs/AUDIT_2026-12-06.md): JSON reads never turn a broken file into `{}` and overwrite it (studio_mcp/common.py read/peek, backend timeline_v2.read_timeline_file, video_library strict reads); timeline saves = rev check + atomic write under a lock; Studio autosave retries, flushes before Export and on leave, 409 keeps your edit one Undo away; playhead time lives in studio/clock.ts (editor no longer re-renders every frame); final render refreshes tracks via project.refresh_after_render (never touches .claude_work; deferred if a checkout is dirty); v2 cuts are applied only by Export (render_runner.deleted_ranges returns [] for v2); render request ids = `YYYYmmdd-HHMMSS-<6hex>`; background loops auto-restart; renders run in their own process group and are stopped cleanly on app restart.
- 2 Dec 2026: `cli.py tracks` builds the editable timeline (@render + Voice/Music/Effects stems). Studio full screen = whole player area (keeps 9:16, Exit button). checkout/commit never delete (Mac folder blocks deletes).
