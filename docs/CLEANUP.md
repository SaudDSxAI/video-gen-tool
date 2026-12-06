# Cleanup list (7 Dec 2026)

Rule: nothing is deleted by Claude. This file lists what is no longer used, so Saud can decide.
Untracking these from git (`git rm --cached`) would DELETE them on the Mac at the next `git pull`,
so they stay tracked until Saud removes them by hand.

## Hidden, not deleted
- Backend APIs of the old pages: `backend/app/routers/images.py`, `voice.py`, `media.py`, `videos.py`, `usage.py`.
  Nothing calls them (frontend, studio_mcp, tools, site checked). They are no longer registered in `main.py`.
  To bring them back: add `LEGACY_ROUTES=1` to `backend/.env` and restart the app.
  Their services (`claude_jobs`, `video_jobs`, `remotion_render`, storage) still run: Claude's job queue uses them.

## Not used, safe to remove when you want
| What | Why it is dead |
|---|---|
| `studio/_check/`, `studio/_check_*.sh`, `studio/_bundle_check.mjs`, `studio/_dt_regression*_gen.py`, `studio/_rescale_plans*.py`, `studio/_stills.mjs` | one-off checks from old videos |
| `upwork/` (about 13 MB of PNG) | not part of the app |
| `To Post/` (30 MB reel) | a finished video, belongs in `videos/` or outside the repo |
| `site/home-control`, root `package.json` / `package-lock.json` | not used by the app or start.sh |
| `website-motion/` | points at `src/` but its files are at the top level; cannot run as is |
| `backend/evals/` | imports modules that were removed |
| YouTube / Meta / TikTok / WhatsApp settings and models | the social-posting pages are gone |
| 20 per-video `studio/tsconfig.*.json` | old per-video type-check configs |

New files matching the first rows are now ignored by `.gitignore`, so no new junk gets committed.

## Bigger restructure (not done, needs a plan with Saud)
- `studio/src` has about 110 copy-pasted per-video composition folders and 75 `*_entry.ts`. The rule says these
  folders must not be moved or renamed, so this stays as is. A future shape: `src/shared/` + `src/videos/<slug>/`,
  with archived compositions taken out of `Root.tsx`.
- `backend/requirements.txt`: unused google-* and python-dotenv; `python-jose 3.3.0` has known CVEs (only matters
  if the app is ever exposed beyond this Mac).
