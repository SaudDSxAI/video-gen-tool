# Upgrade plan: Claude + Video app (2 Dec 2026)

Check of the app against Saud's 15-point request. Status 2 Dec 2026: ALL steps (1-6) + General option DONE (see context.md).

## 1. What already works (keep it)
| Need | Status | Where |
|---|---|---|
| New chat knows the app | Mostly works | Skill "orbit-easygo-video-maker" -> `studio/claude_memory/START_HERE.md` -> rules + channel files |
| Separate context per channel | Works (as text files) | `CHANNEL_EASY_GO.md`, `CHANNEL_SAUD_AHMAD.md`, `CHANNEL_LEARNDIGIT.md` |
| Defaults: vertical 1080x1920, under 3 min | Works (in rules) | RULES section 8 + channel files |
| ElevenLabs key | Present, hidden | `backend/.env` (never shown in app or logs; errors hide the key) |
| ElevenLabs voices | Set | Saud Ahmad + LearnDigit: clone `TEpYN06qxmyBK2yyojHx`. Easy Go: "Eric" `cjVigY5qzO86Huf0OWal` |
| Approval steps (script, style, voice, video) | Works (in rules) | RULES section 2 |
| Progress shown in the app | Works | `cli.py steps / step` |
| CapCut-style editor | Works | Studio v2, `edit/timeline.json` |
| Timestamp edits (S3, V5, FX12, "at 0:15") | Works | `edit/map.json` + `edit/scenes.json` |
| Render on the Mac through the app | Works | `cli.py render` (scenes) / `cli.py final` |
| Old browser tab can't overwrite newer edits | Works for the app | `rev` check in `backend/app/routers/edit.py` |
| Cost tracking | Works | `cost_report` job |

## 2. What is missing or half done
1. **Project stage is not saved.** `video.json` has no "stage" field (topic / research / script / visuals / voice / build / edit / final). A new chat must guess where a video stands.
2. **Research and sources are not saved in a fixed place.** Rules say "verify every fact", but there is no `research.md` with sources in each video folder.
3. **Script versions are not kept.** No `script/v01.md, v02.md, approved.md`.
4. **No "undo" for the project.** `video.json` keeps old rendered videos, but not the editable project (scenes, timeline, map). If an AI change goes wrong, there is no restore.
5. **Channel settings only live in text files.** They can't be seen or changed in the app, and the app's own Voice page still uses OpenAI by default.
6. **No written "ElevenLabs failed -> ask first" rule.** The code doesn't switch by itself (good), but the rule should be written down and the error should be clear.
7. **Render history** exists as files (`edit_queue/*.done`, `versions` in video.json) but there is no clear list with errors in the app.

## 3. Conflicts (things that can break the new workflow)
1. **Claude can overwrite your manual edits.** The app checks `rev` before saving, but Claude writes `timeline.json` / `scenes.json` straight to disk, with no check. If you edit in the Studio while Claude edits, one side's work can be lost. *Fix:* every Claude change goes through one tool that checks `rev`, takes a snapshot first, and stops if the file changed.
2. **Your uploads sit on top of the AI video at fixed times.** In the editor, the AI video is one main track and your uploads are overlay clips. If Claude changes a scene's length, your overlays can end up at the wrong moment. *Fix:* tie each overlay to its scene (scene id + offset), so it moves with the scene.
3. **Two "Claude tool" systems.** `studio_mcp/server.py` (old "wait for command" loop) and `studio_mcp/cli.py` (current). The old one no longer matches the 15 Nov rules. Also: a custom tool server only shows up in chats running in the desktop app on the Mac, not in cloud chats like this one. *Fix:* make `cli.py` the single tool (works in every chat through the Mac link); retire the old server.
4. **The app must be running.** All voice, image and render jobs run through the backend on the Mac. If it is off, jobs wait forever. *Fix:* each tool checks the app first and says "app is off" clearly (autostart already exists in `tools/autostart`).
5. **Messy files slow things down.** `studio/` holds ~30 old `.tgz/.tar` packages, test scripts, 3-line stub memory files (README, SHARED_RULES, STUDIO_MASTER...), and two unused Python environments. The Mac link is slow with many files.

## 4. Safety notes
- `backend/.env` has `OPENAI_API_KEY` twice (different values). Only the last one is used. Remove one.
- Root `.env` has an empty `ELEVENLABS_API_KEY` line. Harmless but confusing; remove.
- `client_secret_...json` (Google) sits in the project root. It is excluded from git (good). Better moved into `backend/` with the other secrets.

## 5. Plan (in order, each step small and tested)
**Step 1 - Safety first**
- Snapshot before every AI change: `edit/history/<time>/` (scenes, map, timeline, script). Add `cli.py snapshot / restore / history`.
- Claude edits go through `cli.py` with the `rev` check. No direct file writes.

**Step 2 - Project file**
- Add to `video.json`: `stage`, `approvals` (script / visuals / voice, with date), `settings` (size, length, voice) copied from the channel.
- Fixed folders: `research.md` (facts + source links), `script/v01.md... approved.md`, `visual_plan.md`.
- `cli.py new / list / info / stage` return clear JSON (id, stage, files, last render, errors).

**Step 3 - Channel profiles**
- One `channel.json` per channel (voice id, model, speed, size, length limit, palette, fonts), next to the text rules.
- App Settings page: view and edit each channel. Changing one doesn't touch the others.
- App Voice page: ElevenLabs by default, channel voice pre-selected. On error: show the reason, offer OpenAI only after you say yes.

**Step 4 - Editor and timing**
- Uploads tied to scenes, so they move when a scene changes.
- "Replace this picture with my upload" works from chat (Claude finds the upload in `edit/imports/`).

**Step 5 - Render and cost**
- Render list in the app: time, scenes, progress, errors, result link.
- Reuse voice clips when the text didn't change (no paid repeats). Re-render only changed scenes (already partly done).

**Step 6 - Clean up**
- Move old packages and stubs into `_to_delete/` (nothing deleted without asking). Retire `studio_mcp/server.py`.
- Update START_HERE, the skill and context.md so a new chat follows the new flow.

## 5b. Added by Saud (2 Dec 2026)
- Claude first asks: one of the 3 channels, or a General video. General = Saud gives all instructions himself. DONE.

## 6. Questions for Saud
1. Easy Go voice: keep **Eric** (`cjVigY5qzO86Huf0OWal`)?
2. Start with Step 1 + 2 (safety + project file) first?
3. OK to move the old packages and stub files into `_to_delete/` (Step 6)?
