# Project Context (Claude's memory file)

Keep this short and current. Update it whenever meaningful progress or decisions happen. Read it (and `instruction.md`) at the start of every new session.

_Last updated: 2026-09-18_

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
- Models (verify at build time): image `gpt-image-2`, TTS `gpt-4o-mini-tts`.

## Current status -- first full build complete (2026-09-16)
Both services are built, tested, and pushed into the project folder (not yet deployed to Railway -- that's the next step, whenever the user is ready).

**Backend** (`backend/`, FastAPI): auth (signup/login/cookie sessions), one shared OpenAI key read from the server's `OPENAI_API_KEY` environment variable, clients CRUD, image generation (gpt-image-2: size/quality/background/format/count, history, regenerate via prompt reuse, zip download, delete), voice (all OpenAI TTS voices, per-part tuning -> `instructions`, generate/preview per part, drag-reorder, ffmpeg merge with adjustable gap into one mp3, presets), library (prompts/scripts), usage/cost summary (rough price table, by client). Verified end to end with a live local server (signup -> client -> library -> usage all returned correct data). Alembic migration for the full schema is written and tested against a throwaway DB.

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

## Image download, preview, and auto-enhanced prompts (2026-09-17)
Three issues from real use of the Images studio:

1. **Download still didn't work** after the earlier naming fix. Root cause: the download button was a plain `<a href download>` pointing at the backend (a different origin, :8000 vs the site's :3000). Browsers don't reliably honor the `download` attribute across origins, so nothing happened. Fixed by having the button fetch the file itself and save it as a blob (`triggerDownload` in `frontend/src/lib/api.ts`) instead of relying on a link -- same trick used for both the single-image and "download all" zip buttons. Voice's merged-audio download (`frontend/src/hooks/use-voice.ts`, `mergedDownloadUrl`) has this exact same weakness and hasn't been fixed -- likely the next thing to hit if not addressed first.
2. **Half the preview card was empty** for a single generated image. Cause: the image was forced to `width: 100%` while its height was separately capped, so `object-fit: contain` letterboxed it -- very visible on portrait/poster-shaped images, exactly what a "poster" usually is. Fixed by letting the image size itself naturally (capped by max-width/max-height, not stretched), centered in the card.
3. **Prompts are often short/basic** ("a poster for my sale") and the user wants the same behavior ChatGPT has: quietly expanding a basic ask into a detailed, professional prompt before generating. Added a real prompt-enhancement step: a small/cheap text model (`gpt-5.6-luna`, confirmed against OpenAI's current docs) rewrites the prompt into a detailed one (composition, lighting, mood, etc.) while preserving every concrete detail the user gave, right before the image call. On by default, with a toggle in the UI ("Auto-enhance prompt") to turn it off. The original prompt is still what's shown/used for filenames/regenerate; the expanded version is stored separately (`enhanced_prompt`) and viewable per-image via a "View expanded prompt" toggle. Enhancement is best-effort -- if that call fails for any reason, generation still proceeds on the original prompt rather than failing the whole request.

New Alembic migration (`f6e9d222cbb6`) adds the `enhanced_prompt` column -- written as a proper incremental migration and tested against a copy of the user's actual local_dev.db (which already had real signup/image data) to confirm no data loss, since a from-scratch migration like last time would have wiped their account.

Not yet seen working live -- same sandbox limits as before (no direct OpenAI/browser access from here). Next: user restarts start.sh and tries generating with a basic prompt to confirm the download, layout, and enhancement all work as expected.

## Voice studio redesign and fixes (2026-09-18)
The user didn't like the Voice editor's UI and said it wasn't working right. Redesigned the per-voiceover editor page to match exactly what they asked for, and fixed the real bugs behind "not working":

**What changed, per block:**
- Every text block now shows exactly three things: its text, a voice dropdown, and a voice instructions box -- nothing else competes for attention. The old tone/pace/emotion dropdowns are gone from the main view (the data fields still exist in the database for backward compatibility with old presets, just not shown as separate controls anymore).
- Less-used actions (save as preset, apply a saved preset, delete) moved into a small menu button so the main card stays clean.
- Deleting a block now asks "are you sure" first -- it didn't before.
- Voice preview is a normal audio player now instead of a custom play button that could get out of sync.

**Real bugs fixed:**
1. **Adding a new block was silently broken.** The backend rejected an empty block with an error the moment it was created, because the app tries to create it with blank text first (you type into it after). Relaxed that rule so blocks can start empty.
2. **Generate could use stale text.** Typing into a block only saved to the server when you clicked away from the field, so clicking "Generate" right after typing could generate the *old* text. Now clicking Generate always sends whatever is on screen at that moment directly with the request, so this can't happen anymore regardless of timing.
3. **Downloading the merged file was unreliable**, same root cause as the earlier Images download bug (a plain link across origins that some browsers silently ignore). Fixed the same way: fetch the file and save it directly instead of relying on a link.
4. **Every click was refetching the whole voiceover**, including fresh (different) signed links for every already-generated part -- same performance bug already fixed on Images. Fixed the same way: update only what changed in the app's local cache instead of asking the server for everything again.
5. **Dragging to reorder parts flickered** while waiting on the server. Now it reorders instantly on screen and only rolls back if the save actually fails.
6. **The "gap between parts" slider saved to the server on every pixel of dragging.** Now it only saves once you let go.

No database changes were needed -- the existing columns just aren't all shown as separate controls anymore.

Verified on a disposable copy of the real database (never the live one): confirmed a block can now be created empty, confirmed generating with no text gives a clear error instead of doing nothing, and confirmed that clicking Generate right after typing saves the new text/voice/instructions even when the actual voice generation step fails (proving the stale-text race is really fixed). Frontend `next build` and `eslint` both pass clean. Could not test an actual successful voice generation here (no OpenAI network access in this sandboxed environment, same limitation as before) -- next real test happens when the user tries it live.

## Next step
The user needs to set a real `OPENAI_API_KEY` in `backend/.env` (local) and, later, in Railway's Variables tab (deploy) -- there's no other way to configure it now. After that, waiting on the user to try `start.sh` again on their Mac (first run will reinstall frontend deps fresh, which is expected and can take a few minutes). Likely next asks: try out the redesigned Voice editor for real, push the new commit to GitHub, walk through `deploy_guide.md` together, or refine specific pages/features.
