# Project Context (Claude's memory file)

Keep this short and current. Update it whenever meaningful progress or decisions happen. Read it (and `instruction.md`) at the start of every new session.

_Last updated: 2026-09-17_

## What this project is
The user makes videos for businesses and already has a setup for that. We are building a private web platform around it, with OpenAI image generation and OpenAI text-to-speech, organized per client. UI must be minimal, sophisticated and attractive.

## Where things live
- Project folder: `Video gen playground` (on the user's Mac Desktop).
- Detailed plan: `plan.md`. Communication rules: `instruction.md`.

## Decisions so far
- Approved: image generation, text-to-speech with voice tuning, login + client folders / library / brand kit, usage & cost tracking, dashboard / export center / dark mode.
- Added by user: multi-part voiceover — unlimited parts, each with its own voice and tuning, merged into one audio file for download.
- Not approved yet: linking to the user's existing video setup (future idea only).
- Hosting: **Railway**. Frontend: **Next.js**. Backend: **FastAPI** (user's choices).
- Rest of stack (Claude's choice): Tailwind + shadcn/ui, PostgreSQL on Railway, S3-compatible file storage (Railway wipes files on redeploy), ffmpeg in the backend Docker image for merging audio. Two Railway services: "web" and "api". Details in `plan.md` section 4.
- Models: image `gpt-image-2.5-sunburst`, TTS `gpt-4o-mini-tts` (confirmed against OpenAI's docs 2026-09-17).

## Current status -- first full build complete (2026-09-16)
Both services are built, tested, and pushed into the project folder (not yet deployed to Railway -- that's the next step, whenever the user is ready).

**Backend** (`backend/`, FastAPI): auth (signup/login/cookie sessions), one shared OpenAI key read from the server's `OPENAI_API_KEY` environment variable, clients CRUD, image generation (gpt-image-2.5-sunburst: size/quality/background/format/count, history, regenerate via prompt reuse, zip download, delete), voice (all OpenAI TTS voices, per-part tuning -> `instructions`, generate/preview per part, drag-reorder, ffmpeg merge with adjustable gap into one mp3, presets), library (prompts/scripts), usage/cost summary (rough price table, by client). Verified end to end with a live local server (signup -> client -> library -> usage all returned correct data). Alembic migration for the full schema is written and tested against a throwaway DB.

**Frontend** (`frontend/`, Next.js 16 + Tailwind v4 + shadcn-style components): minimal dark/light design system (warm neutrals + one accent color), sidebar + mobile nav, login/signup, Dashboard, Images studio, Voice studio (drag-and-drop multi-part editor, per-part voice/tuning/preview, merge & download, presets), Clients (list + per-client detail showing their images/voiceovers/library), Library, Usage, Settings (read-only status: shows whether the server has an OpenAI key configured). `npm run build` and `npm run lint` both pass clean.

**Railway**: Dockerfiles + `railway.json` written for both services (backend image includes ffmpeg; frontend uses Next's standalone output). `deploy_guide.md` has the full plain-language walkthrough (GitHub push -> Railway project -> Postgres -> object storage -> both services -> env vars -> first deploy).

**Not done / not asked for yet:** nothing pushed to GitHub or deployed to Railway; no automated tests; OpenAI pricing numbers in `backend/app/services/pricing.py` are rough estimates and should be sanity-checked against OpenAI's current pricing page before relying on the cost totals.

## start.sh (added 2026-09-16)
A script at the project root the user runs locally to start everything: `./start.sh` (or `bash start.sh` / `sh start.sh` -- all work). Every run stops whatever it started last time (by saved PID, and as a backup, by whatever is using ports 8000/3000) and starts fresh. First run installs backend deps into `backend/.venv` and frontend deps into `frontend/node_modules` (one-time, a few minutes); later runs skip straight to restart (fast). Logs go to `logs/backend.log` and `logs/frontend.log`; PIDs are tracked in `.run/` (both gitignored).

Shipped once already and the user hit a real bug on first use: a broken `.venv` (missing `bin/activate`) had been left behind from earlier testing in this same folder, and running the script with `sh start.sh` made that failure silently kill the whole script (POSIX-mode `source` of a missing file is fatal, with no error explaining why). Fixed both the immediate cause (deleted the broken `.venv`) and the class of bug: the script now re-execs itself under bash no matter how it's invoked, and it detects and rebuilds an incomplete `.venv` instead of trying to reuse it. Tested the fix for real (fresh install, start, verified both servers respond and a signup works, then re-ran to confirm it cleanly kills and restarts with new PIDs) on a fast local copy -- the mounted project folder itself is slow for installs (many small files over the remote bridge), so first-run installs may take a few minutes when the user runs it themselves too, which is normal.

## start.sh, round 2 (same day)
Second real bug from the user's own Mac: their default `python3` is Homebrew's **3.14** (very new -- released ~11 months before this date). Two of our pinned backend packages (`asyncpg==0.30.0`, `pydantic==2.10.3`, which pulls in an old `pydantic-core`) predate 3.14 and have no prebuilt wheel for it, so pip tried to compile them from source and failed (asyncpg: deprecated CPython C-API; pydantic-core: needs Rust/maturin, and the pinned pyo3 doesn't support 3.14 yet).

Fixed two ways:
1. `backend/requirements.txt` -- relaxed the pins on the compiled packages to floors instead of exact versions (`pydantic>=2.12.0`, `asyncpg>=0.31.0` -- confirmed via their release notes both added real Python 3.14 support/wheels at those versions), and dropped `psycopg2-binary`, which was never actually used (we run everything through the async `asyncpg` engine).
2. `start.sh` -- now picks the Python to build the virtual environment with, preferring 3.12 > 3.11 > 3.13 > 3.10 over whatever plain `python3` resolves to, falling back to `python3` only if none of those exist. This also keeps local dev on the same Python line as production (`backend/Dockerfile` uses `python:3.12-slim`), not just today's newest release.

Deleted the user's stale `backend/.venv` again so the next run rebuilds clean with the fixed dependency list. Verified the updated script still works end to end on a fast local copy (this session's own Python 3.10) -- couldn't reproduce their exact Python 3.14 setup directly since Claude's own environment doesn't have it, so this fix is backed by package-release research rather than a byte-for-byte repro. If it still fails on their machine, the next thing to check is a *different* transitive dependency lacking a 3.14 wheel (argon2-cffi, cryptography, websockets, etc.) -- same fix pattern: relax that pin or point `start.sh` at an older installed Python.

## Removed the per-user API key feature (2026-09-17)
The user said this was over-complicated for a single-person tool: no need to encrypt and store an OpenAI key per user in the database. Simplified to one shared key, always read from the `OPENAI_API_KEY` environment variable on the backend.

Changed:
- Removed the `Setting` database table and model entirely, and the Fernet encryption code (`encrypt_secret`/`decrypt_secret`) that protected it.
- The backend now reads `OPENAI_API_KEY` straight from its environment for every image and voice generation. If it's not set, generation requests fail with a clear message telling whoever manages the server to set it.
- Settings page in the app is now read-only: it just shows "connected" or "not configured" for the server's key. No more paste-a-key box, no save/remove buttons.
- Regenerated the database migration from scratch (safe to do -- nothing was ever deployed live, so no real data to preserve). It no longer creates a `settings` table.
- Removed `ENCRYPTION_KEY` everywhere (`.env.example`, `deploy_guide.md`, `plan.md`) -- it's no longer used.
- Also dropped the unused `theme` field that was sitting on the same settings record with no actual save wired up to it -- this wasn't literally asked for, just cleanup in the same spirit, worth flagging.

Verified: fresh install + migration + a live signup/settings check on a throwaway copy of the backend all worked; `npm run build` and `npm run lint` both pass clean on the updated Settings page.

**Side fix, found while testing:** `frontend/node_modules` (and a `.next` build folder) had been installed directly inside the real project folder using Claude's own Linux test environment, not the user's Mac. Left in place, the user's next `start.sh` run would have silently reused those Linux files and failed on their Mac (wrong-platform native binaries). Deleted both from the project folder and hardened `start.sh` to detect an install done on a different machine and reinstall automatically -- same fix pattern as the earlier broken-`.venv` bug.

## First real image generation test failed, fixed (2026-09-17)
User set up the S3 bucket (AWS, private, with a scoped access key -- not made public, the app uses signed links) and tried generating an image. It failed: `AsyncImages.generate() got an unexpected keyword argument 'background'`, followed by 502s (backend had crashed on that error).

Cause: the pinned `openai` Python package (1.58.1) was too old for the `background` parameter, which is part of the newer image API shape. Also, while checking this, found the image model name itself was stale -- OpenAI has since replaced `gpt-image-2` with `gpt-image-2.5` (two versions: `sunburst`, the most capable, and `flare`, faster/cheaper). Confirmed both against OpenAI's own docs.

Fixed:
- `backend/requirements.txt`: `openai` bumped to `1.109.1` (tested that exact version has `background` and every other param this app uses, and kept it on the 1.x line rather than jumping to the newer 2.x/3.x major to avoid unrelated breaking changes).
- `backend/app/services/openai_client.py`: `IMAGE_MODEL` updated to `gpt-image-2.5-sunburst`.
- `plan.md` / `context.md` updated to match.

Not yet verified live (this environment can't reach OpenAI's API to test directly -- same sandbox limit as the AWS test earlier). Next thing the user should do: run `start.sh` again (it'll pick up the new `openai` version automatically since `requirements.txt` changed) and try generating one image for real.

## Next step
The user needs to set a real `OPENAI_API_KEY` in `backend/.env` (local) and, later, in Railway's Variables tab (deploy) -- there's no other way to configure it now. After that, waiting on the user to try `start.sh` again on their Mac (first run will reinstall frontend deps fresh, which is expected and can take a few minutes). Likely next asks: push the new commit to GitHub, walk through `deploy_guide.md` together, or refine specific pages/features.
