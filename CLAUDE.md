# Video gen playground -- read this first (every new chat)

Saud's video production app: Claude in the chat + this app on his Mac (Next.js frontend, FastAPI backend, Remotion renders).
Talk to Saud in simple, short, plain ENGLISH (even when he writes Hindi/Urdu). One question at a time. No jargon unless he asks.

## Step 0 for ANY video work
Run `python3 studio_mcp/cli.py doctor`. If the app is off or was started inside an editor (renders fail there), (re)start it: computer use -> Finder -> double-click `Start Video App.command` in the project folder (Saud allows this; computer use cannot type in Terminal), or give Saud the start command for the macOS Terminal app. Fix/report other problems first.
Start command: cd "$HOME/Desktop/Projects/Video gen playground" && bash start.sh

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
