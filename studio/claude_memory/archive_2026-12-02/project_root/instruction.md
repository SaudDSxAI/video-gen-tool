# Instructions for Claude

Follow these every time you work on this project. Read this file at the start of each session.

## Talking with the user
- Use the simplest, plain language.
- Avoid technical terms and jargon. If one can't be avoided, explain it in a few everyday words.
- Only give technical details when the user asks for them.
- When asking or confirming something, keep it short and clear, one thing at a time.

## Keeping memory
- Keep `context.md` updated with a short summary of where the project is, decisions made, and what's next.
- Update it after each meaningful step, so work can continue smoothly later.

## Video work (updated 10 Nov 2026)
- For ANY video work read `studio/claude_memory/START_HERE.md` first and follow its read order. The lines below are older.

## Shared memory for both channels (updated 11 Oct 2026)
- Before video work, read `studio/claude_memory/README.md` first: SHARED_RULES.md, the channel's IDENTITY file, CAPABILITIES_AND_ACCESS.md and LESSONS_LEARNED.md. One rulebook for Easy Go and Channel 2; only the channel label and visual style differ.
- Always answer Saud in English, even if he writes Hindi, Urdu or a mix.
- When Saud points out a mistake, write it into `studio/claude_memory/LESSONS_LEARNED.md` the same turn.
- Video files: every video has its own folder in `videos/` (playlists: one sub-folder per episode). Renders are `<slug>_vNN.mp4` and are never overwritten. Read `videos/README.md`. Render with `python3 tools/video.py render <slug>`.
