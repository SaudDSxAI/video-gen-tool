# What I can use (so Saud never has to remind me)

## Folders and render
See RULES_ALL_CHANNELS.md section 10 and START_HERE.md section 4 (one folder per video in videos/<Channel>/NNN_<slug>/, tools/video.py render/finish/check). Remotion assets of older videos may live in `videos/<...>/assets/remotion/<name>/` with `studio/public/<name>` linking there; shared libraries (studio/public/sfx, studio/public/weedbot/sfx) stay in studio/public.

## Where things live
- Mac project: /Users/saudahmad/Desktop/Projects/Video gen playground (device shell: $HOME/mnt/Projects/Video gen playground). I work on files THERE with device_bash; I only move files to my cloud workspace when a step needs it (look at an image, a tool only the cloud has).
- Remotion code: studio/ (Remotion 4.0.532; keep all @remotion/* on this exact version). Compositions are registered in studio/src/Root.tsx.
- Deliverables: the video's own folder videos/<Channel>/NNN_<slug>/.
- Older detailed notes: studio/VIDEO_CONTEXT.md. App history: context.md. Rules for talking: instruction.md.

## The app's "claude jobs" drop folder (my bridge to OpenAI and the app)
Write backend/claude_jobs/inbox/<name>.json -> results in backend/claude_jobs/out/<name>/ (status.json: running/done/failed, files, cost_usd). Jobs run one at a time. Put "video":"<slug>" in every paid job.
- speech: voice "cedar", global `instructions` + per-line `instructions` -> one wav per line (gpt-4o-mini-tts, about $0.015/min)
- images: size 1024x1536 (or 1024x1024), quality high, png, items [{name,prompt}] -> gpt-image-2.5-sunburst (about $0.042 each). image_edit repaints an existing picture.
- transcribe: mp3 in backend/claude_jobs/files/ -> words.json (Whisper, about $0.006/min)
- fetch_storage: copy a library music file (storage_key) into studio/public/<video>/
- inventory: lists music tracks (with mood labels + storage keys), sounds, voices, palettes
- build_sounds: add CC0 Freesound sounds (needs his OK)
- import_video: puts the finished mp4 into the app's Videos list (title, topic, script, description, tags, reels_caption) -> video_id.txt
- cost_report: real total per video from costs.jsonl
- deploy_site: publish a folder on Cloudflare Pages
OpenAI and Freesound are NOT reachable from my shells; only through these jobs.

## Sound effects
- Library: backend/app/assets/sounds/library.json (414 sounds, 137 concepts, each with gain_db).
- Ready-to-use short files in studio/public/weedbot/sfx/*.wav (95, all peak -3 dBFS; gain = 10^((db+3+2)/20)) and studio/public/sfx/*.wav.
- Used names: impact_soft_1, lock_snap_1/2/3, glitch_3, scan_beep_2, ui_pop_1-4, ui_confirm_2/3/4, ui_slide_in_1/3, switch_click_1, swish_fast_1/3, whoosh_fast, whoosh_hit_3, reveal_shimmer_1, magic_sparkle_2, error_buzz_1, scifi_interface_1, radar_ping_1, tick.

## Music
- The app's Music library (uploaded tracks, mood labels). Run an inventory job to see labels, then fetch_storage the chosen track. Licences not checked yet (say so if asked).

## Voice and pictures
- Voice: ElevenLabs per channel (voice IDs in the CHANNEL_*.md files). OpenAI voices (cedar etc.) exist in the app but are NOT used for new videos.
- Pictures: OpenAI image model; palettes in backend/app/services/image_styles.py. Easy Go styles so far: Ink illustration (older videos), HUD/game-engine look (gaming reels), clean AI boards (microcontroller video).

## Making and rendering
- Stills for checking: my cloud workspace, chromium headless_shell (/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell, --gl=swangle), script studio/_stills.mjs. NEVER render in the cloud; Saud runs the video's render.sh on his Mac (template: tools/render_template.sh).
- After the render: `python3 tools/video.py finish <slug>` makes the -14 LUFS upload file (ffmpeg on the Mac). QA contact sheet with ffmpeg tile; SRT from words.json; import_video; cost_report.
- Voice tooling: studio/gameai2/build_voice.py (gentle trim + pause compression), studio/gameai2/align.py (Whisper -> words.json), studio/refine_words.py.
- Sending files: device_commit_files (stagedPath under /mnt/user-data/outputs/), parts under about 5 MB; device_stage_files to pull Mac files up.
- Mac rm is blocked: use device_request_delete_permission once when a delete is really needed.
- Fonts: Google Fonts blocked; use npm @fontsource woff2.
- Other tools: Artifact (publish pages), scheduled tasks, Claude in Chrome (his real Chrome), the built-in browser.

## ElevenLabs cloned voice (added 12 Oct 2026)
- Saud cloned his own voice in ElevenLabs. The app can now use it: speech job with `"provider": "elevenlabs"`, `"voice_id": "<id>"`, optional `model` (default eleven_multilingual_v2), `stability` (0.5), `similarity` (0.8), `style` (0), `speed` (1.0). Same output as OpenAI jobs: one wav per line (24 kHz mono), so build_voice.py / align.py work unchanged.
- Key: `ELEVENLABS_API_KEY` in `backend/.env`. SAUD adds it himself. NEVER paste, write or print a key in chat, files or jobs. (A key was pasted in chat on 12 Oct 2026; Saud was told to revoke it and make a new one.)
- Cost is in ElevenLabs credits (characters), not USD: costs.jsonl logs kind `voice_eleven` with cost 0 and the character count.
- Needs the app restarted (`sh start.sh`) after the change. Code: backend/app/services/claude_jobs.py `_speech_eleven`.
- Same voice rules as LESSONS B2 apply: paragraph-sized lines, no quote marks/colons, test a 30 s sample first.

## App auto-start (added 23 Oct 2026)
- The app starts by itself ~20 s after Saud logs in (macOS LaunchAgent com.saud.videoapp -> runs start.sh). Installed by Saud with: bash tools/autostart/install.sh
- Check: bash tools/app_status.sh (backend/frontend up, jobs waiting, auto-start on/off, last log lines). FROM THE CLOUD OR THE DEVICE SHELL IT ALWAYS SAYS NOT RUNNING (it cannot see the Mac's localhost): do not trust it; test with a real job (15 Nov 2026). Log: ~/Library/Logs/videoapp-autostart.log
- Turn off: bash tools/autostart/uninstall.sh. start.sh by hand still works any time (clean restart).

## ElevenLabs voice search (added 26 Oct 2026)
Job `{"type":"eleven_voices","gender":"male","search":"soft","descriptives":["calm"],"use_cases":["narrative_story"],"language":"en","limit":20}` -> out/<job>/voices.json (library + Saud's own voices) and a preview mp3 per library voice. Needs app restart. To use a library voice in a speech job it may first have to be added to Saud's ElevenLabs account (Voice Library > Add to my voices); test with a 2-line sample first.

## Reminder (3 Nov 2026)
Speech via ElevenLabs works through the app with any voice_id (key already in backend/.env). Images via OpenAI image jobs work. The ElevenLabs voice SEARCH job needs voices_read permission, so skip it and test voice_ids directly. Never say the key is missing for speech.

## Studio page (15 Nov 2026, final shape)
- App: Videos (search, channel filter) -> click a video -> Studio page = visual MAP: player, "at this moment" panel, timeline rows
  Scenes S#, Voice V#, Text T#, Sounds FX#, Music/background M#/A#, scene cards with pictures, latest changes.
- Saud gives every instruction in the chat (no command box, no waiting loop, no Claude Code CLI). Workflow: studio_mcp/SESSION_PROMPT.md.
- Files per video: edit/scenes.json (remotion entry/comp/fps + scenes with frame ranges + voice text), edit/map.json (tracks + changes),
  edit/clips/<id>.mp4, edit/preview.mp4 (always the whole video: new clips + rest of the newest full render), edit/thumbs/<id>.jpg.
- Render scenes: `python3 studio_mcp/cli.py render <video> <ids>` -> backend services/edit_worker.py renders on the Mac (render_runner.py).
- Studio v4 (16 Nov 2026): VIDEO track cuts too. Click a piece = select (red box), Delete = delete video piece (hatched,
  skipped while playing; the final render cuts it out of the newest _publish file, uncut copy kept in old/ as *_uncut.mp4,
  render_runner.remove_deleted_pieces) or mute an audio piece. CUT TOOL (C / button): hover shows where the cut lands and the
  two pieces as boxes; it SNAPS to scene starts, text in/out, voice line starts/ends, pauses between words, music beats,
  effect starts. Edits key "video": {cuts, segs (0 = deleted)}; video-only changes do not trigger a scene render.
- Studio v3 (16 Nov 2026): CUTS (S key / Cut button on the selected track) with volume per piece (drag the line inside a piece,
  Delete mutes / unmutes the piece, right-click a cut removes it); EACH SOUND EFFECT its own clip with its own volume (drag the FX
  block up / down, right-click resets). Edits keys: cuts, segs, items (see studio/src/studio_edit/audio.ts). For per-effect volume a
  composition must play every effect as its own <Audio> (031: public/dt_tokens/fx.json) and map.json needs one sfx layer per effect
  with "item": "<FX id>" and "base" = track gain x effect gain.
- Studio sound editing v2 (15 Nov 2026): drag a track's red line up/down (whole track), double-click = point, drag points,
  right-click deletes, Cmd+Z undo, Space play, +/- or Cmd+scroll zoom. INSTANT: the video plays muted and the browser mixes
  the stems (edit/stems/, made by `cli.py waves`) with the edits live (frontend live-mix.ts). Edits autosave; changed scenes
  re-render in the background. map.json layers need: file, start, base (number or points = the composition's own level),
  edit_key (voice/sfx/music), loop, follows_span (music start/end). Remotion render passes volumes > 1 to ffmpeg (works).
- CapCut-style editing in the Studio (15 Nov 2026): timeline zoom (buttons, Cmd+scroll), volume points + overall volume per row
  (Voice / Sound effects / Music), music start/end handles. "Apply changes" saves edit/audio.json, copies it to the composition's
  audio_edits.json and re-renders only the scenes in the changed time range. Composition side: studio/src/studio_edit/audio.ts.
  Works for 031 tokens; older videos (e.g. 018) need their code switched to the helper first.
- Map data from Remotion code: export MAP_DATA() (sounds + titles with video times) from the composition, bundle with esbuild (externals react/remotion/three), run in node.

## Update 2 Dec 2026
- Project tools: see START_HERE section 0b (cli.py new/list/info/stage/script/approve/snapshot/history/restore/checkout/commit).
- Speech jobs default to ElevenLabs with the channel voice; OpenAI only with "provider": "openai" after Saud's yes. Repeated identical lines are reused from backend/claude_jobs/voice_cache (no charge).
- studio_mcp/server.py now wraps cli.py (old wait loop retired). Old transfer packages moved to _to_delete/2026-12-02_old_packages/.
