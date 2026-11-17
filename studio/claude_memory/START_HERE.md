# START HERE (every new conversation, every channel)
Saud runs three YouTube channels: **Easy Go**, **Saud Ahmad**, **LearnDigit**. A new chat has no history. Everything it needs is in the files below. Read them in this order before doing any video work. Last rebuilt: 10 Nov 2026.

## 0. The app is the editor (15 Nov 2026, most important)
Saud watches and checks every video in the app (Videos -> the video = Studio view). He gives instructions only in the chat.
So for EVERY video: write `edit/scenes.json` + `edit/map.json`, render scenes through the app (`python3 studio_mcp/cli.py render ...`),
final through the app (`cli.py final ...`). Never ask him to run render commands. Full steps: `studio_mcp/SESSION_PROMPT.md`.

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
Reference only when needed: `VIDEO_LOG.md` (finished videos), `VIDEO_MODEL_SEEDANCE.md`, `ANALYTICS_SAUD_AHMAD.md`, `ROADMAP.md`, `videos/README.md` (library details), `studio/channels/saud-ahmad/TOPIC_MAP.md` (topic ideas).

## 2. Which file wins
- A channel file wins over RULES_ALL_CHANNELS for that channel.
- Inside one file, there is only ONE current version of each rule (old versions are removed, see section 3).
- `LESSONS_LEARNED.md` is history. If an old lesson disagrees with a rule file, the rule file wins.
- `archive_2026-11-10/` holds the old files (STUDIO_MASTER, SHARED_RULES, IDENTITY_*, README, HANDOFF). Never follow them; they are kept only so nothing is lost.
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
- Memory (this folder): `studio/claude_memory/` (`flagship` is an old link to `studio`).
- Videos: `videos/<Channel>/NNN_<slug>/` = ONE folder per video with everything in it (plan.md, versions, upload file, thumbnail, script, text, assets/, jobs/, work/, old/).
- Remotion code: `studio/src/<prefix>_<slug>/` + entry file `studio/src/<prefix>_<slug>_entry.ts`; assets `studio/public/<name>/`.
- Tools: `tools/video.py` (new, render, finish, tidy, check, latest), `tools/render_template.sh`.
