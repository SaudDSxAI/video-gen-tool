# What I can use (so Saud never has to remind me)
Rewritten 2 Dec 2026 (one current version; the old file with earlier Studio editors is in archive_2026-12-02/). Rules win over this file.

## Where things live
- Mac project: /Users/saudahmad/Desktop/Projects/Video gen playground (device shell: $HOME/mnt/Projects/Video gen playground). I work on files THERE with device_bash; I only move files to my cloud workspace when a step needs it (look at an image, a tool only the cloud has).
- One folder per video: videos/<Channel>/NNN_<slug>/ (RULES section 10, START_HERE section 0b). Channels: Easy Go, Saud Ahmad, LearnDigit, General.
- Remotion code: studio/ (Remotion 4.0.532; keep all @remotion/* on this exact version). Compositions are registered in studio/src/Root.tsx. Older videos may keep Remotion assets in videos/<...>/assets/remotion/<name>/ with studio/public/<name> linking there; shared libraries (studio/public/sfx, studio/public/weedbot/sfx) stay in studio/public.
- Channel defaults (size, length, voice): channels.json (Saud edits them on the app's Channels page).
- App summary: context.md in the project root. Entry for every chat: CLAUDE.md in the project root.

## Project tools: studio_mcp/cli.py (JSON results with "ok" / "error")
- new / init / list / info / stage / script / approve / snapshot / history / restore / checkout / commit (START_HERE 0b).
- render <video> <scenes> / final <video> / status <video> (app_running, recent_renders) / change / steps / step / waves.
- Desktop-app chats may also have the same tools as MCP ("studio" server = studio_mcp/server.py, runs cli.py).

## The app's job drop folder (my bridge to OpenAI, ElevenLabs and Freesound)
Write backend/claude_jobs/inbox/<name>.json -> results in backend/claude_jobs/out/<name>/ (status.json: running/done/failed, files, cost_usd, error). Jobs run one at a time. Put "video":"<slug>" in every paid job. Full list: top of backend/app/services/claude_jobs.py.
- speech: ElevenLabs by default with the channel voice (no "provider" needed; or give "voice_id", "model": "eleven_v4", "stability": 0.5, "similarity": 0.75). One wav per line (24 kHz mono). Identical lines are reused from backend/claude_jobs/voice_cache (no charge). On error: status.json says why; tell Saud and ask before OpenAI ("provider": "openai", only after his yes). If one line came out wrong (stuck-sounding, odd pause on a word, bad take) and you resend the SAME text with the SAME job id, you get the SAME audio back -- the cache key is the text+settings, not the time. Add `"force": true` to the job (or to one line) to skip the cache and the already-made-this-file check and record that line again.
- images: size 1024x1536 (or 1024x1024), quality high, png, items [{name,prompt}] -> OpenAI image model (about $0.042 each). image_edit repaints an existing picture.
- transcribe: mp3 in backend/claude_jobs/files/ -> words.json (Whisper, about $0.006/min).
- eleven_sfx (sound effects), eleven_music (instrumental beds): ElevenLabs.
- eleven_voices: voice search; needs voices_read permission on the key, so usually skip it and test a voice_id with a 2-line sample.
- fetch_storage: copy a library music file (storage_key) into studio/public/<video>/. inventory: music tracks (mood labels + storage keys), sounds, voices, palettes.
- build_sounds: add CC0 Freesound sounds. import_video: finished mp4 into the app's Videos list. cost_report: real total per video. deploy_site: publish a folder on Cloudflare Pages.
- OpenAI, ElevenLabs and Freesound are NOT reachable from my shells; only through these jobs. Keys are in backend/.env: never print, paste or write them.
- ElevenLabs cost is in credits (characters): costs.jsonl logs voice_eleven with the character count (voice_eleven_reused = 0).

## Sound effects and music
- Library: backend/app/assets/sounds/library.json (414 sounds, 137 concepts, each with gain_db).
- Ready-to-use short files: studio/public/weedbot/sfx/*.wav (95, all peak -3 dBFS; gain = 10^((db+3+2)/20)) and studio/public/sfx/*.wav.
- Used names: impact_soft_1, lock_snap_1/2/3, glitch_3, scan_beep_2, ui_pop_1-4, ui_confirm_2/3/4, ui_slide_in_1/3, switch_click_1, swish_fast_1/3, whoosh_fast, whoosh_hit_3, reveal_shimmer_1, magic_sparkle_2, error_buzz_1, scifi_interface_1, radar_ping_1, tick.
- Music: the app's Music library (run inventory, then fetch_storage), or ElevenLabs music jobs. Licences of uploaded tracks not checked (say so if asked).

## Voice and pictures
- Voice: ElevenLabs per channel (channels.json + CHANNEL_*.md). Recipe: RULES section 5 = `python3 studio_mcp/cli.py voice <video>` (one chained line per sentence, edge-silence trim, channel atempo, fixed gaps, voice.wav + plan.json + word times, then resync). Code: studio_mcp/voice.py.
- Old per-video helpers (studio/gameai2/align.py, build_voice.py, studio/refine_words.py, per-video align scripts) are history only: do not use them for new videos.
- `cli.py check <video> [--final]`: what would stop a render. `cli.py resync <video>`: scenes / sfx cues / Studio tracks follow the voice. Steps that need ffmpeg or esbuild run in the app on the Mac by themselves when Claude's machine cannot run them (doctor shows "done_by_the_app").
- Pictures: OpenAI image jobs; palettes in backend/app/services/image_styles.py. Easy Go styles so far: ink illustration, HUD/game-engine look, clean AI boards.

## Making, checking, rendering
- Stills for checking in my cloud workspace: chromium headless_shell (/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell, --gl=swangle), script studio/_stills.mjs (+ studio/_check_all.sh). Stills only; NEVER render video in the cloud.
- Renders: only on the Mac THROUGH THE APP: `cli.py render` (scenes -> edit/preview.mp4), `cli.py final` (full render via the video's render.sh, made from tools/render_template.sh), Export button in the Studio. Saud never types render commands. Then `python3 tools/video.py finish <slug>` (-14 LUFS upload file) and `video.py check`.
- After the render: QA contact sheet with ffmpeg tile; SRT from words.json; import_video; cost_report.
- Map data from Remotion code: export MAP_DATA() (sounds + titles with video times) from the composition, bundle with esbuild (externals react/remotion/three), run in node.
- Sending files to the Mac: device_commit_files (stagedPath under /mnt/user-data/outputs/); device_stage_files to pull Mac files up. Usually just edit in place with device_bash.
- Mac rm is blocked: use device_request_delete_permission once when a delete is really needed (and Saud agreed).
- Fonts: Google Fonts blocked; use npm @fontsource woff2.
- Other tools: Artifact (publish pages), scheduled tasks, Claude in Chrome (his real Chrome), the built-in browser (the app is at http://localhost:3010).

## Studio page (the editor; current since 16 Nov 2026)
- App: Home / All projects -> a video -> Studio page (CapCut style): player, timeline with independent tracks (one main video track with the "@render" clip = the video's own Remotion render, overlay video/image/text tracks, audio tracks), inspector, Renders list, stage.
- Labels Saud uses: S1.. (scenes), V1.. (voice), T1.. (text), FX1.. (sounds), M1/A1.. (music/background) -> edit/map.json + edit/scenes.json. Details: studio_mcp/SESSION_PROMPT.md and frontend/src/app/(app)/folders/studio/PLAN.md, model.ts.
- edit/timeline.json is saved by the app with a "rev" check. I change edit/*.json ONLY via cli.py checkout -> commit.

## Running scripts on the Mac (one queue; audit H, 7 Dec 2026)
- Voice, pictures, 3D / parts renders, any project .sh: ALL through the app's job queue (backend/claude_jobs/inbox). Scripts: `cli.py run-script <video> <script.sh> --expect <file> [-- args]` (MCP run_script), then `cli.py job` / `jobs` / `job-stop`. `doctor` and `check --all` list what waits, runs and failed.
- ~/Desktop/Projects/blender_helper is RETIRED (its folder is left as it was; nothing uses it). Never queue work there.

## App auto-start
- The app starts by itself about 20 s after Saud logs in (LaunchAgent com.saud.videoapp -> start.sh). Turn off: bash tools/autostart/uninstall.sh. start.sh by hand still works any time.
- Is the app running? `cli.py doctor` (reads edit_queue/_app_health.json, written every 15 s by the backend; also key checks every 10 min, tools, disk). tools/app_status.sh run from the cloud or device shell ALWAYS says not running (it cannot see the Mac's localhost): do not use it.
- Start it: computer use -> Terminal -> `cd "$HOME/Desktop/Projects/Video gen playground" && bash start.sh` (Saud allows this), or give Saud that command.
