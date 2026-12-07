# Every way this app can go wrong — audit, 6 Dec 2026

Written on Saud's Mac after a real check of the running app, the code and all 5 video folders.
This is the task list for the next pass. Fix the **causes**, not the examples.

## The one rule behind all of it

Today the app trusts that each step was done. Nothing proves it. So a video can sit in a half-finished
state for days and every screen says "fine". The app must instead **check reality on disk** and say, in
plain words, what is missing and what to run.

**What I found on this Mac:** of 5 videos, only ONE has the full set of files it needs.

| Video | render.sh | edit/scenes.json | timeline | mp4s | can it do a final render? | can the Studio edit it? |
|---|---|---|---|---|---|---|
| LearnDigit/001_test | – | – | yes | 0 | no | no |
| LearnDigit/003_burning-ai-into-chips | – | – | – | 0 | no | no |
| LearnDigit/004_bird-feeder | – | – | yes | 2 | no | **no — this is the bug Saud hit** |
| Saud Ahmad/031_what-are-tokens | – | yes | yes | 2 | **no** | yes |
| Saud Ahmad/032_regression | yes | yes | yes | 2 | yes | yes |

Nothing anywhere told us this. `tools/video.py check` says "OK (with warnings)" for all of them.

---

## A. Registration and the library

**A1. A video built outside the normal path is invisible to the Studio.** (confirmed, this is the bird feeder)
The bird feeder was rendered in parts from its own entry files, joined by hand, and the finished
mp4s were put in the folder. The library picked the files up, so it shows in All videos with
"Exported v02" — but there is no `edit/scenes.json`, no base render registered, so the Studio
opens an empty player and says nothing. The user sees "it's there but I can't play it."
**Needed:** when a video folder has a finished render but no scenes and no Studio base, the app
registers that file as the Studio's base layer by itself, so it opens and plays. If it cannot,
the Studio must say why in one sentence, not show a blank player.

**A2. Files appear up to 30 seconds late.** `library_sync` polls every 30 s (`INTERVAL = 30`). That
is the "it wasn't showing instantly" part. **Needed:** when the app itself files a version, refresh
at once instead of waiting for the next poll; keep the poll only as a safety net.

**A3. A newer version with no poster shows the older version's picture.** The bird feeder's v02 has
no poster, so the app shows v01's. **Needed:** make the poster whenever a version is filed, for
every path, not only the Remotion one.

**A4. The library health check passes videos that cannot be rendered or edited.** `check_library`
never looks for `render.sh`, `scenes.json`, or a Studio base. One of its rules only runs when you
check a single video, never for the whole library (`if slug and "publish" not in ...`).
**Needed:** one check that covers the whole library and reports the table above.

## B. The shape of a video — nothing enforces it

**B1. `render.sh` is never created by any tool.** No code writes it. It exists for 032 because it was
written by hand. 031 has scenes but no `render.sh`, so `cli.py final` on it fails at the last step,
after all the work. **Needed:** create `render.sh` from `tools/render_template.sh` the first time a
composition is set, or make `final` able to run without it.

**B2. There is no "what stage is this video really at" answer.** `video.json` has a `stage` field that
Claude sets by hand. It is a label, not a fact. The bird feeder still says `"stage": "build"` with two
finished exports. **Needed:** work the stage out from the files on disk, and show both ("marked build,
looks exported").

**B3. Nothing blocks a stage whose inputs are missing.** Voice can run with no approved script; scenes
can be written with no voice; export can run with no scenes. **Needed:** each step states what it needs
and refuses with a plain reason, the way `check` now does for renders.

## C. Voice

**C1. A half-made voice can still be assembled.** If ElevenLabs fails on sentence 14 of 32, the run must
stop and say which sentence failed, never quietly build a voice with a gap. (Check the new `voice.py`
does this; add a test for it.)

**C2. The ElevenLabs key currently answers 401 on the account check.** `doctor` reports it as working
"could not test it". Voice generation itself may still work, but we do not know until a real run.
**Needed:** `doctor` must be able to say yes or no, and the key's permissions should be fixed.

**C3. No Whisper key, or Whisper fails → no word timings → captions are wrong but the render still
succeeds.** **Needed:** refuse, or render without captions and say so.

**C4. Voice longer than the channel's `max_seconds` (180 s) is not caught.** **Needed:** warn at voice
time, not after the render.

**C5. Three copies of the voice exist** — `studio/public/<slug>/voice.wav`, `edit/stems/*.mp3`, and
whatever the composition points at. `resync` now keeps them together; it must be impossible to update
one without the others, and `check` should compare their lengths.

## D. Rendering

**D1. A successful render could still show the previous failure.** (found and fixed today in
`studio_mcp/render_runner.py` — the error from an earlier attempt was never cleared.) **Needed:** a test
that a scene which failed and then succeeded reports success with no error text.

**D2. `check` wrongly read the import path as a required key.** (found and fixed today in
`studio_mcp/validate.py` — it treated `plan.json` in `import plan from ".../plan.json"` as a key named
"json".) **Needed:** a test with a real composition file.

**D3. Missing assets are found only when the render runs.** A composition importing a font, sound or
image that is not there fails minutes in. **Needed:** `check` follows the composition's imports and
reports every missing file before starting.

**D4. Backup and scratch files sit next to real compositions** — `Part3_3D_v4_backup.tsx`,
`Part6_v1_backup.tsx`, and three extra entry files in `studio/src`. They compile and can be picked by
mistake. **Needed:** a convention (a `_scratch/` folder) and a warning when an entry file is not
referenced by any video.

**D5. Chrome and ffmpeg children can outlive a killed render.** The kill now takes the whole process
group — keep it, and have `doctor` report leftover Remotion processes.

## E. Export and the finished file

**E1. Nothing checks the finished file is actually good.** Only its duration is read, for metadata.
A file can be black, silent, the wrong length, the wrong size or badly levelled and the app still says
"Exported". **Needed:** after every export and final render, check and report: duration within a second
of TOTAL, a real audio track with sane loudness, frame size and fps as set, no long black stretch at
the start or end. Show it as "Exported — checked" or "Exported — 2 problems".

**E2. Big files start slowly because the index is at the end.** Both bird feeder files have `moov` after
`mdat` (93 MB and 130 MB). The browser must fetch the tail before it can play, which reads as broken.
**Needed:** `-movflags +faststart` on every published file.

**E3. The upload copy and the render can drift.** `_publish` is made by a separate loudness pass; if it
fails halfway there is a short or missing file with the right name. **Needed:** write to a temp name and
rename only on success (already the pattern elsewhere — apply it here).

## F. Two computers, two Claudes

**F1. Work on the Mac is not in git and the other computer never sees it.** Right now the Mac has 2
modified and 11 untracked files under `studio/src` (`ld_p004/*`, three entry files, four `_backup`
files). The other AI's pass could not see any of them. **Needed:** decide what belongs in git; `doctor`
should warn when composition source files are untracked.

**F2. `videos/` and `studio/public/` are gitignored**, so no video work ever moves between machines.
That is right for size, but it means the other computer can never test with a real video.
**Needed:** one small real video committed as a test fixture, so any machine can run a true end-to-end test.

**F3. Two Claude sessions on one project can both write.** `checkout`/`commit` protects the edit files.
Nothing protects `video.json`, `plan.json` or `studio/public`. **Needed:** same safe-save treatment,
or a lock with a clear message.

## G. The app itself

**G1. 355 places swallow an error silently** (`except: pass` and friends across backend and studio_mcp).
Each one is a place where something fails and the screen still looks fine. **Needed:** go through them;
display-only reads may stay silent, anything that changes a file must record the failure where the user
can see it.

**G2. There is no end-to-end test on a Mac.** The other AI's 37 tests are unit tests, run on Windows with
no API keys and no real composition. Nothing has ever proved "new video → voice → scenes → render →
export → playable file" works start to finish. **Needed:** one command that does exactly that with the
committed test video and fails loudly.

**G3. Disk space is never checked before a render.** A 130 MB export plus frames needs room; running out
mid-render gives a confusing error. **Needed:** check before starting.

**G4. `doctor` reports the machine, not the work.** It should also answer: are any videos in a broken
state, is anything stuck in a queue, did any render fail and not get looked at.

---

## What to build, in order

1. **`cli.py check --all`** — the table at the top of this file, for every video: what it has, what it
   is missing, the one command that fixes each gap. This alone would have caught the bird feeder.
2. **Self-registration** — a finished video file in a folder always becomes playable in the Studio,
   whatever path made it.
3. **Finished-file verification** — every export and final render is checked and the result shown.
4. **`faststart`, posters, instant library refresh** — the three small ones above.
5. **A real end-to-end test on the Mac** with a committed test video.
6. **The silent-failure sweep** (G1) and the missing-asset check (D3).

Rules from the last pass still hold: do not move or rename compositions, `videos/`, `studio/public`,
the studio_mcp command names or the job-queue formats; do not change the voice settings; keep
`./start.sh` and ports 8010/3010; small commits, pushed per part; run real tests; write
`docs/CHANGES_<date>.md` at the end.

---

## H. One app, one job queue — the workflow Saud confirmed (7 Dec 2026)

**The goal, in Saud's words:** the app is the single place that can reach his Mac. Everything needed to
make a video goes **through the app**, nothing beside it.

- **Voice** → through the app
- **Images** → through the app
- **3D shapes / scenes** (Remotion + three.js) → through the app
- **Rendering** (3D parts and the full video) → through the app
- **No second system.** One job queue handles every kind of job.

**H1. There are TWO job systems today, and that is the bug.**
- The app's own queue, `backend/claude_jobs/inbox/<name>.json`, understands only a fixed set of job
  types (speech, transcribe, image, …). It cannot "run this script".
- So when the bird feeder needed 3D renders, a **separate** tool was built outside the app:
  `~/Desktop/Projects/blender_helper/` — a bash loop watching its own `queue/*.job` files, each a line
  like `sh .../3d/render_p3_stills.sh`. It is not in the app, not in the repo, runs whether the app is
  up or not, and Claude only finds it by luck. (Despite the name, Blender is **not installed**; every
  job it has run is a shell script rendering Remotion/three.js — the name is just old.)
- This is the same pattern as F1/F2: Mac work that never goes through the app or into git.

**H2. What to build:** add a **"run script" (shell) job type** to the app's own `claude_jobs` queue —
one more handler beside speech/transcribe/image — so Claude can ask the Mac to run a render or build
script through the app. Then:
- route the 3D / parts renders (what `blender_helper` does now) through this job type;
- retire `blender_helper/` once nothing uses it (do not delete Saud's files; leave the folder, just
  stop depending on it, and note it in `docs/CLEANUP.md`);
- `doctor` and `check --all` report this queue too (waiting / running / failed), so there is nothing
  running on the Mac that the app cannot see.

**Result Saud wants:** open a new Claude chat → "make a video about X" → voice, images, 3D, rendering
and the full render all happen **through the app's one queue** → he watches and edits in the app →
export. No helper to start by hand, no second queue, nothing outside the app.

**Build order:** do this as **item 7**, after the six above. It is the structural finish: once every
job type lives in the app's queue, the app really is the one door to the Mac.
