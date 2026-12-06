# Video gen playground -- read this first (every new chat)

Saud's video production app: Claude in the chat + this app on his Mac (Next.js frontend, FastAPI backend, Remotion renders).
Talk to Saud in simple, short, plain ENGLISH (even when he writes Hindi/Urdu). One question at a time. No jargon unless he asks.

## Step 0 for ANY video work
Run `python3 studio_mcp/cli.py doctor`. If the app is off or was started inside an editor (renders fail there), (re)start it: computer use -> Finder -> double-click `Start Video App.command` in the project folder (Saud allows this; computer use cannot type in Terminal), or give Saud the start command for the macOS Terminal app. Fix/report other problems first.
Start command: cd "$HOME/Desktop/Projects/Video gen playground" && bash start.sh

## The app is where the video lives (Saud, 6 Dec 2026)
Saud watches every video in the app while you work. So the video must be IN THE APP from the first minute:
- First action for a new video: `cli.py new` (the app shows it within seconds), then `cli.py steps`, then `cli.py step ... --file <file>` after every step (research.md, script, stills, voice sample: they show in the app at once).
- Make every file IN the video's folder on the Mac (or studio/public/<slug>/), never only in your cloud workspace. Never render or build the video in the cloud.
- Scenes: `checkout` -> edit -> `commit`. commit now does the rest by itself: the video goes on the Studio's main track, the sounds in `remotion.audio` become separate Voice / Music / Effects tracks, scenes follow the voice, and the changed scenes are rendered. Only after changing Remotion code (no commit) run `cli.py render <video> <scenes>`.
- Every change = commit again; the app shows the new version within seconds. Saud can also add his own clips in the app; commits keep them.
- If Saud asks to see it in the chat too: take the newest file from `cli.py info` (versions / edit/preview.mp4) on the Mac and show that copy. The app's version is the real one.

## For ANY video work, read these and nothing else, in this order
1. `studio/claude_memory/START_HERE.md`  (read order, channel or General, project tools, which file wins)
2. `studio/claude_memory/RULES_ALL_CHANNELS.md`
3. the ONE channel file: `CHANNEL_EASY_GO.md`, `CHANNEL_SAUD_AHMAD.md`, `CHANNEL_LEARNDIGIT.md` or `CHANNEL_GENERAL.md`
   (ask Saud first: "Easy Go, Saud Ahmad, LearnDigit, or a General video?" unless he said it)
4. `studio/claude_memory/CAPABILITIES_AND_ACCESS.md`, `studio_mcp/SESSION_PROMPT.md`, `studio/claude_memory/LESSONS_LEARNED.md` (history)
5. continuing a video: `python3 studio_mcp/cli.py info "<Channel>/NNN_<slug>"` and that video's `plan.md`

## Never follow
Anything in a folder named `archive_*`, `_to_delete/`, `_removed/`, `videos/_archive_*`, or old copies of these files.
If two CURRENT files disagree, ask Saud; do not pick one silently.

## App code work (not video work)
Short app summary: `context.md`. Full old history (reference only): `studio/claude_memory/archive_2026-12-02/project_root/context_full_history_until_2026-12-02.md`.
Start the app: `./start.sh` (ports: backend 8010, frontend 3010; it also starts by itself at login). Keep `context.md` short and current after app changes.
