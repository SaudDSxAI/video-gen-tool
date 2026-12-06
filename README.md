# Video gen playground (Studio)

Saud's private video production app for his channels (Easy Go, Saud Ahmad, LearnDigit) and General videos.
Claude does the work from the chat; this app on the Mac holds the projects, makes voice/pictures (ElevenLabs, OpenAI),
renders with Remotion and is the editor (Studio page, CapCut style).

- `frontend/` Next.js app (port 3010): Home, All projects, Channels, Studio page per video.
- `backend/` FastAPI (port 8010): projects, editor saves, job drop folder (`backend/claude_jobs/`), render worker.
- `studio/` Remotion code + `studio/claude_memory/` (all rules for Claude; start at START_HERE.md).
- `studio_mcp/cli.py` Claude's project tools (new, info, checkout/commit, render, status...).
- `videos/<Channel>/NNN_<slug>/` one folder per video.

Start: `./start.sh`. Claude: read `CLAUDE.md` first.
