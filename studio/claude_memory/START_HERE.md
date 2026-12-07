# START HERE (every new conversation, every channel)
Saud runs three YouTube channels: **Easy Go**, **Saud Ahmad**, **LearnDigit**. A new chat has no history. Everything it needs is in the files below. Read them in this order before doing any video work. Last rebuilt: 10 Nov 2026.

## 0. The app is the editor (15 Nov 2026, most important)
Saud watches and checks every video in the app (Videos -> the video = Studio view). He gives instructions only in the chat.
So for EVERY video: write `edit/scenes.json` + `edit/map.json` (only via `cli.py checkout` -> `commit`, section 0b); commit renders the changed scenes through the app and builds the Studio tracks by itself (6 Dec 2026),
final through the app (`cli.py final ...`). Never ask him to run render commands. Never make or render the video only in your cloud workspace: the app is where Saud sees it (CLAUDE.md "The app is where the video lives"). Full steps: `studio_mcp/SESSION_PROMPT.md`.

## 0a. STEP 0: check the app first (Saud, 2 Dec 2026)
STEP 0 (Saud, 2 Dec 2026): before ANY video work, run `python3 studio_mcp/cli.py doctor` (app running? website, keys, ffmpeg/node, Remotion, disk). If the app is off OR doctor says it was started inside an editor (Antigravity / VS Code terminal: renders fail there): Saud ALLOWS Claude to (re)start it: with computer use open Finder at the project folder and double-click `Start Video App.command` (computer use cannot type in Terminal), wait about 30 s, run doctor again. If that is not possible, give Saud the start_command to paste into the macOS Terminal app (never an editor's terminal). Fix or report every other problem doctor lists BEFORE starting the video (one short line each, what Saud must do if anything).
Since 7 Dec 2026 doctor also reports the WORK ("work": broken videos, failed renders, stuck queue, background failures, composition files not in git). For a video's gaps run `python3 studio_mcp/cli.py check "<video>"` (or `check --all`): every gap comes with the one command that fixes it. After an export or final render, its "check" says whether the file is really good (length, sound, size, black frames, fast start); never tell Saud a video is done while the check lists problems. A finished file in a video folder plays in the Studio by itself (no scenes.json needed). `python3 tools/e2e_test.py` proves the whole pipeline works (about 5 min).

## 0b. Channel or General + project tools (2 Dec 2026)
- First question for a new video (unless Saud already said): "For which channel: Easy Go, Saud Ahmad, LearnDigit, or a General video?"
  For the 3 channels do NOT ask size, shape, length, language or voice: the defaults apply (ENGLISH, vertical YouTube Short / reel 1080x1920, under 3:00, channel voice, voice + music); just say them in one line. Ask those only for a General video or when Saud wants to change them.
- Continuing an older video that `info` shows without a stage: run `cli.py init <video>`, then set its real stage with `cli.py stage` before working.
  General = not for a channel; Saud gives all instructions himself (read `CHANNEL_GENERAL.md`). Defaults per channel: `channels.json`.
- Every video is a project. Use `python3 studio_mcp/cli.py` (all print JSON with "ok"/"error"):
  `new "<Title>" --channel "<name>"`, `list`, `info <video>` (stage, approvals, settings, uploads, renders, undo points),
  `stage`, `script <video> <file>` (saves script/vNN.md), `approve <video> script|visuals|voice|final`,
  `snapshot`, `history`, `restore`, `checkout`, `commit`. Old video without project fields: `init <video>`.
- Stages: topic -> research -> script -> visuals -> voice -> build -> review -> final -> done. Continuing a video in a new chat: run `info` first.
- Facts and their source links go in the video's `research.md`; the look plan in `visual_plan.md`; scripts in `script/`.
- NEVER write edit/scenes.json, edit/map.json or edit/timeline.json directly: `checkout` -> edit the copies in edit/.claude_work/ -> `commit "<what>"`.
  commit takes an undo point first and refuses if Saud changed the same file in the app; then checkout again and redo.
  commit also moves Saud's uploads/text/sounds with their scene when scene lengths change ("clips_moved_with_scenes"),
  and lists "scenes_to_render" (render only those + scenes whose Remotion code you changed).
- STUDIO TIMELINE (Saud, 2 Dec 2026): every video must open in the Studio as an EDITABLE project, never as one flat file. Put the voice / music / effects files the composition plays into edit/scenes.json `remotion.audio` (via checkout/commit); since 6 Dec 2026 the commit itself builds: main track = the live render (frame strip, S1..S9), separate Voice / Music / Effects tracks (`cli.py tracks` only resets the main track). NEVER put a finished mp4 on the main track (that hides the frames and bakes the sound in).
- Render: `render` / `final` / `status` say "app_running"; if the app looks off, ask Saud to open it (never render another way).
  Every render (time, scenes, errors) is in edit/render_history.jsonl and on the Studio page (Renders button). `status` shows the last 5.
- Voice: a speech job with no "provider" = ElevenLabs with the channel's voice (channels.json). Same text + voice + settings
  = the saved clip is reused for free (backend/claude_jobs/voice_cache). On an ElevenLabs error: tell Saud the reason, ask before OpenAI.
- Saud can edit each channel's size/length/voice in the app (Channels page) = channels.json. The written rules stay in CHANNEL_*.md.
- Desktop-app chats may also have the "studio" MCP tools (list_videos, video_info, new_video, checkout, commit, render_scenes...):
  they run the same cli.py, so use either.

## 1. Read order (do not skip)
1. `START_HERE.md` (this file)
2. `RULES_ALL_CHANNELS.md`: every rule that applies to all three channels (talking, workflow, facts, script, voice, sync, sound, layout, files, render, app, close-out).
3. The ONE channel file for the video's channel (ask Saud which channel first, unless he said it):
   - `CHANNEL_EASY_GO.md`
   - `CHANNEL_SAUD_AHMAD.md`
   - `CHANNEL_LEARNDIGIT.md`
4. `CAPABILITIES_AND_ACCESS.md`: tools, app jobs, paths, Mac access.
4b. `../../studio_mcp/SESSION_PROMPT.md`: how the Studio app works (scenes, map labels S/V/T/FX/M, rendering through the app).
5. `LESSONS_LEARNED.md`: history of mistakes and the checks that stop them (read before building voice, sound or layout).
6. If you continue an existing video: its `plan.md` inside the video's folder `videos/<Channel>/NNN_<slug>/plan.md`.
Reference only when needed: `VIDEO_LOG.md` (finished videos), `VIDEO_MODEL_SEEDANCE.md` (allowed, cost first), `ANALYTICS_SAUD_AHMAD.md`, `ROADMAP.md`, `videos/README.md` (library details), `studio/channels/saud-ahmad/TOPIC_MAP.md` (topic ideas).

## 2. Which file wins
- A channel file wins over RULES_ALL_CHANNELS for that channel.
- Inside one file, there is only ONE current version of each rule (old versions are removed, see section 3).
- `LESSONS_LEARNED.md` is history. If an old lesson disagrees with a rule file, the rule file wins.
- `archive_2026-11-10/` and `archive_2026-12-02/` hold old files (STUDIO_MASTER, SHARED_RULES, IDENTITY_*, README, HANDOFF, plans/, VIDEO_CONTEXT, instruction.md, old CAPABILITIES and SESSION_PROMPT, the full app history). Never follow them; they are kept only so nothing is lost.
- If two current rules still disagree, do NOT pick one silently: ask Saud.

## 3. When Saud gives a rule ("from now on...", "always...", "never...", "store this", "remember this")
Rules stay exactly as written until Saud changes them himself. Never drop, soften or "improve" a rule on your own.
1. Decide where it belongs:
   - for all channels -> `RULES_ALL_CHANNELS.md`, in the matching section
   - for one channel -> that channel's `CHANNEL_*.md`
   - only for the video we are making -> that video's `plan.md`
   - a mistake he pointed out -> `LESSONS_LEARNED.md` (what went wrong, fix, check) AND the rule itself into the rule file above
   - not clear if it is for all channels or one -> ask Saud (one short question)
2. If it changes an existing rule, EDIT that line in place (write the new rule and the date). Do not add a second, contradicting line at the bottom. That is how the old files became confusing.
3. Add one line to `CHANGELOG.md` (date, file, what changed).
4. Tell Saud in one line where it was saved.
Do it in the SAME turn, before continuing the video.

## 4. File map
- Project on Saud's Mac: `/Users/saudahmad/Desktop/Projects/Video gen playground` (device shell: `$HOME/mnt/Projects/Video gen playground`).
- Entry for every chat: `CLAUDE.md` (project root). App summary: `context.md` (project root, short).
- Memory (this folder): `studio/claude_memory/` (`flagship` is an old link to `studio`). Channel defaults: `channels.json`.
- Videos: `videos/<Channel>/NNN_<slug>/` = ONE folder per video with everything in it (plan.md, versions, upload file, thumbnail, script, text, assets/, jobs/, work/, old/).
- Remotion code: `studio/src/<prefix>_<slug>/` + entry file `studio/src/<prefix>_<slug>_entry.ts`; assets `studio/public/<name>/`.
- Tools: `tools/video.py` (new, render, finish, tidy, check, latest), `tools/render_template.sh`.
