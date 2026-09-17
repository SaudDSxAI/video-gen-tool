# Project Context (Claude's memory file)

Keep this short and current. Update it whenever meaningful progress or decisions happen. Read it (and `instruction.md`) at the start of every new session.

_Last updated: 2026-09-16_

## What this project is
The user makes videos for businesses and already has a setup for that. We are building a private web platform around it, with OpenAI image generation and OpenAI text-to-speech, organized per client. UI must be minimal, sophisticated and attractive.

## Where things live
- Project folder: `Video gen playground` (on the user's Mac Desktop).
- Detailed plan: `plan.md`. Communication rules: `instruction.md`.

## Decisions so far
- Approved: image generation, text-to-speech with voice tuning, login + secure API key, client folders / library / brand kit, usage & cost tracking, dashboard / export center / dark mode.
- Added by user: multi-part voiceover — unlimited parts, each with its own voice and tuning, merged into one audio file for download.
- Not approved yet: linking to the user's existing video setup (future idea only).
- Hosting: **Railway**. Frontend: **Next.js**. Backend: **FastAPI** (user's choices).
- Rest of stack (Claude's choice): Tailwind + shadcn/ui, PostgreSQL on Railway, S3-compatible file storage (Railway wipes files on redeploy), ffmpeg in the backend Docker image for merging audio. Two Railway services: "web" and "api". Details in `plan.md` section 4.
- Models (verify at build time): image `gpt-image-2`, TTS `gpt-4o-mini-tts`.

## Current status -- first full build complete (2026-09-16)
Both services are built, tested, and pushed into the project folder (not yet deployed to Railway -- that's the next step, whenever the user is ready).

**Backend** (`backend/`, FastAPI): auth (signup/login/cookie sessions), encrypted OpenAI key storage in Settings, clients CRUD, image generation (gpt-image-2: size/quality/background/format/count, history, regenerate via prompt reuse, zip download, delete), voice (all OpenAI TTS voices, per-part tuning -> `instructions`, generate/preview per part, drag-reorder, ffmpeg merge with adjustable gap into one mp3, presets), library (prompts/scripts), usage/cost summary (rough price table, by client). Verified end to end with a live local server (signup -> client -> library -> usage all returned correct data). Alembic migration for the full schema is written and tested against a throwaway DB.

**Frontend** (`frontend/`, Next.js 16 + Tailwind v4 + shadcn-style components): minimal dark/light design system (warm neutrals + one accent color), sidebar + mobile nav, login/signup, Dashboard, Images studio, Voice studio (drag-and-drop multi-part editor, per-part voice/tuning/preview, merge & download, presets), Clients (list + per-client detail showing their images/voiceovers/library), Library, Usage, Settings (API key). `npm run build` and `npm run lint` both pass clean.

**Railway**: Dockerfiles + `railway.json` written for both services (backend image includes ffmpeg; frontend uses Next's standalone output). `deploy_guide.md` has the full plain-language walkthrough (GitHub push -> Railway project -> Postgres -> object storage -> both services -> env vars -> first deploy).

**Not done / not asked for yet:** nothing pushed to GitHub or deployed to Railway; no automated tests; OpenAI pricing numbers in `backend/app/services/pricing.py` are rough estimates and should be sanity-checked against OpenAI's current pricing page before relying on the cost totals.

## start.sh (added 2026-09-16)
A script at the project root the user runs locally to start everything: `./start.sh` (or `bash start.sh` / `sh start.sh` -- all work). Every run stops whatever it started last time (by saved PID, and as a backup, by whatever is using ports 8000/3000) and starts fresh. First run installs backend deps into `backend/.venv` and frontend deps into `frontend/node_modules` (one-time, a few minutes); later runs skip straight to restart (fast). Logs go to `logs/backend.log` and `logs/frontend.log`; PIDs are tracked in `.run/` (both gitignored).

Shipped once already and the user hit a real bug on first use: a broken `.venv` (missing `bin/activate`) had been left behind from earlier testing in this same folder, and running the script with `sh start.sh` made that failure silently kill the whole script (POSIX-mode `source` of a missing file is fatal, with no error explaining why). Fixed both the immediate cause (deleted the broken `.venv`) and the class of bug: the script now re-execs itself under bash no matter how it's invoked, and it detects and rebuilds an incomplete `.venv` instead of trying to reuse it. Tested the fix for real (fresh install, start, verified both servers respond and a signup works, then re-ran to confirm it cleanly kills and restarts with new PIDs) on a fast local copy -- the mounted project folder itself is slow for installs (many small files over the remote bridge), so first-run installs may take a few minutes when the user runs it themselves too, which is normal.

## Next step
Waiting on the user to confirm `start.sh` now works for them. After that, likely next asks: push to GitHub, walk through `deploy_guide.md` together, or refine specific pages/features.
