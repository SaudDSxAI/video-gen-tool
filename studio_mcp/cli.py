"""Studio session helper used by Claude from the desktop app (no MCP needed). Standard library only.
  python3 studio_mcp/cli.py start  <video>              -> where the rules / plan / scenes are
  python3 studio_mcp/cli.py wait   <video|any> [seconds] -> waits for the next command from the Studio page (prints it as JSON);
                                                          "any" = a command for any video (e.g. a new video idea)
  python3 studio_mcp/cli.py reply  <id> <status> <text> -> message under the command (status: working|done|failed|question)
  python3 studio_mcp/cli.py render <video> <scene> [...] -> asks the app's backend (on the Mac) to render those scenes + rejoin the preview
  python3 studio_mcp/cli.py status <video>              -> render states
  python3 studio_mcp/cli.py stop   <video>              -> marks the session as not listening
  python3 studio_mcp/cli.py final  <video>              -> final full-quality render on the Mac (the video's render.sh)
  python3 studio_mcp/cli.py waves  <video>              -> sound waves of the audio clips in edit/timeline.json -> edit/layers.json
  python3 studio_mcp/cli.py steps  <video>              -> start the progress list (idea, facts, script, style, voice, scenes, final)
  python3 studio_mcp/cli.py step   <video> <id> <state> [note] [--file f ...]
        state: waiting | working | done | needs_you | failed. Files (stills, samples, script...) show on the Studio page at once.
  python3 studio_mcp/cli.py change <video> <text>       -> adds a line to "Latest changes" on the Studio page

PROJECT (2 Dec 2026; every command prints JSON with "ok" and a clear "error"):
  doctor                               -> STEP 0 before any video work: app running? keys, tools, disk OK? (start_command if off)
  new "<Title>" --channel "<Easy Go|Saud Ahmad|LearnDigit|General>"  -> new video folder + project files, stage "topic"
  init     <video>                     -> add project fields/files to an older video (never overwrites)
  list     [channel]                   -> all videos with channel and stage
  info     <video>                     -> stage, approvals, settings, files, uploads, renders, snapshots
  stage    <video> <stage>             -> topic|research|script|visuals|voice|build|review|final|done
  script   <video> <file.md>           -> saves the next script version script/vNN.md
  approve  <video> script|visuals|voice|final [note]  -> records Saud's OK (script -> script/approved.md), moves the stage on
  snapshot <video> [note]              -> undo point (edit files, script, research, plans)
  history  <video>                     -> list undo points
  restore  <video> <snapshot>          -> go back (takes an undo point of the current state first)
  checkout <video>                     -> copies of scenes/map/timeline.json in edit/.claude_work/ to edit
  tracks   <video>                     -> Studio timeline the editable way: live render (frame strip) + separate Voice /
                                          Music / Effects tracks (needs scenes.json remotion.audio). Run after every new build.
  syncsfx  <video>                     -> reads a composition's own baked-in CUES/SFX (if it exports them) and refreshes
                                          scenes.json's sfx entries from them -- run before tracks; final render does this for you
  commit   <video> "<what changed>" [--no-render]
                                       -> saves them: refuses if Saud changed the same file in the app meanwhile,
                                          takes an undo point first. NEVER write edit/*.json directly. Then by itself:
                                          video on the Studio's main track, remotion.audio -> Voice / Music / Effects
                                          tracks, scenes follow the voice, changed scenes rendered (unless --no-render).

VOICE, SYNC, CHECKS (7 Dec 2026; see studio_mcp/voice.py and validate.py):
  voice    <video> [--script script/approved.md] [--public <slug>] [--wait 540] [--no-words]
                                       -> THE voice step for every video: one ElevenLabs line per sentence (chained),
                                          edge-silence trim from the waveform, channel speed (atempo), fixed gaps,
                                          studio/public/<slug>/voice.wav + plan.json (TOTAL, voice_end, clips, tokens),
                                          word times, then resync. Safe to run again (nothing paid twice).
  resync   <video>                     -> scenes (voice_from), last scene end (= TOTAL), sfx cues and Studio tracks/stems
                                          follow the current voice. voice / final do this for you.
  check    <video> [--final] [scene ...] -> what would stop a render, in plain words (render / final run it first),
                                          plus what the video has on disk and each gap with the command that fixes it.
  check    --all                       -> the same for EVERY video: a table (render.sh, scenes, timeline, finished files,
                                          can it final-render, can the Studio show it, stage marked vs what the files show)
  render-sh <video> [--entry src/x_entry.ts --comp Id]
                                       -> makes the video's render.sh from tools/render_template.sh (never replaces one).
                                          commit and final make it by themselves once the composition is known.

SCRIPT JOBS: the app's ONE queue runs scripts on the Mac too (7 Dec 2026; replaces ~/Desktop/Projects/blender_helper):
  run-script <video|none> <script.sh> [--expect FILE ...] [--label TEXT] [--timeout S] [--cwd DIR] [--wait S] [-- ARGS]
                                       -> the app runs a project .sh (3D stills, parts renders, any build step) with bash,
                                          own lane, one at a time; waits up to --wait (540 s) and reports state, log tail,
                                          files. --expect = files it must write (the job fails without them). Scripts must
                                          be inside the project, never in backend/. Shows live on Home and in the Studio.
  job      <video|none> <name>         -> state / seconds / last log lines of one job
  jobs                                 -> the whole queue: waiting, running, failed recently, last finished
  job-stop <name>                      -> stop a running (or waiting) script job"""
import json
import secrets
import sys
import time
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import project as P  # noqa: E402
from common import (MEMORY, QUEUE, UnreadableFile, edit_dir, heartbeat, peek, queue_scenes, read, renders,  # noqa: E402
                    scenes_cfg, set_render, video_dir, write)


def _request_id() -> str:
    """Render request file name: unique even for two requests in the same second (same format as the backend)."""
    return datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(3)

CH = {"Easy Go": "CHANNEL_EASY_GO.md", "Saud Ahmad": "CHANNEL_SAUD_AHMAD.md", "LearnDigit": "CHANNEL_LEARNDIGIT.md",
      "General": "CHANNEL_GENERAL.md"}


def pending(video):
    out = []
    for f in sorted(QUEUE.glob("*.json")) if QUEUE.exists() else []:
        if f.name.startswith("_"):
            continue
        c = peek(f)
        if c and c.get("id") and c.get("status") == "pending" and (video == "any" or c.get("video") == video):
            out.append(f)
    return out


def app_check():
    """The app (backend on the Mac) picks up requests within seconds. Requests still waiting after 60 s = app is off."""
    from common import PROJECT
    now = time.time(); stuck = []
    for folder in (QUEUE / "render_requests", PROJECT / "backend" / "claude_jobs" / "inbox"):
        if folder.exists():
            stuck += [f.name for f in folder.glob("*.json") if now - f.stat().st_mtime > 60]
    return {"app_running": not stuck, **({"warning": "The app looks OFF: requests waiting over 1 minute (" + ", ".join(stuck[:5])
            + "). Ask Saud to open the app or run ./start.sh. Do not render any other way."} if stuck else {})}


def history_tail(v, n=5):
    f = edit_dir(v) / "render_history.jsonl"
    out = []
    for line in (f.read_text(encoding="utf-8", errors="replace").splitlines()[-n:] if f.exists() else []):
        try:
            out.append(json.loads(line))
        except ValueError:
            pass
    # plus what is still waiting or running for this video (newest first, like the Studio's Renders list)
    from common import VIDEOS
    rel = video_dir(v).relative_to(VIDEOS.resolve()).as_posix()
    rq = QUEUE / "render_requests"
    live = []
    for r in list(rq.glob("*.json")) + list(rq.glob("*.running")) if rq.exists() else []:
        j = peek(r, {}) or {}
        if str(j.get("video") or "").strip("/") in (v.strip("/"), rel):
            live.append({"id": r.stem, "state": "rendering" if r.suffix == ".running" else "waiting",
                         "kind": "export" if j.get("export") else "final" if j.get("full") else f"task:{j['task']}" if j.get("task") else "scenes",
                         "scenes": j.get("scenes"), "queued": j.get("created")})
    return sorted(live, key=lambda x: x.get("queued") or 0, reverse=True) + out[::-1]


START_CMD = 'cd "$HOME/Desktop/Projects/Video gen playground" && bash start.sh'


def this_machine() -> dict:
    """Which tools work where cli.py runs right now (the Mac itself, or Claude's sandbox that sees the Mac's folder).
    Steps whose tool is missing here are handed to the app on the Mac automatically, so nothing must be swapped."""
    import platform
    import shutil
    import subprocess

    def runs(cmd):
        exe = shutil.which(cmd[0])
        if not exe:
            return False
        try:
            return subprocess.run([exe, *cmd[1:]], capture_output=True, timeout=20).returncode == 0
        except (OSError, subprocess.SubprocessError):
            return False
    tools = {t: runs([t, "-version" if t.startswith("ff") else "--version"]) for t in ("ffmpeg", "ffprobe", "node")}
    esb = P.esbuild_problem()
    tools["esbuild (studio)"] = esb is None
    via_app = [s for s, need in (("voice assembly", tools["ffmpeg"]), ("resync / tracks", tools["ffmpeg"] and tools["ffprobe"]),
                                 ("sfx cue sync", not esb and tools["node"])) if not need]
    return {"system": f"{platform.system()} {platform.machine()}, Python {platform.python_version()}", "tools": tools,
            **({"done_by_the_app": via_app, "esbuild": esb} if via_app else {})}


def doctor(_args=None):
    """Step 0 before any video work (Saud, 2 Dec 2026): is the app running and does everything it needs work?"""
    out = _doctor()
    try:
        out["this_machine"] = this_machine()
    except Exception as ex:  # noqa: BLE001
        out["this_machine"] = {"error": str(ex)}
    try:
        from common import MEMORY
        read(MEMORY / "channels.json", {})
    except UnreadableFile as ex:
        out.setdefault("problems", []).append(f"channels.json cannot be read: {ex}")
        out["ok"] = False
    try:
        out["work"] = work_report()
    except Exception as ex:  # noqa: BLE001 -- the machine report above still stands
        out["work"] = {"error": f"{type(ex).__name__}: {ex}"}
    return out


def _leftover_renders() -> list[str]:
    """Audit D5: Remotion / headless Chrome processes still running while the app renders nothing (a killed render
    whose children lived on). macOS / Linux only."""
    import os
    import subprocess
    if os.name != "posix":
        return []
    try:
        ps = subprocess.run(["ps", "-axo", "pid=,etime=,command="], capture_output=True, text=True, timeout=10).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    hits = []
    for line in ps.splitlines():
        low = line.lower()
        if ("remotion" in low and ("render" in low or "compositor" in low)) or "chrome-headless-shell" in low:
            parts = line.split(None, 2)
            if len(parts) == 3 and "ps -axo" not in low:
                hits.append(f"pid {parts[0]} (running {parts[1]}): {parts[2][:90]}")
    return hits


def work_report() -> dict:
    """Audit G4: doctor reports the WORK, not only the machine -- videos in a broken state, anything stuck in a queue,
    renders that failed and were not looked at, background failures, leftover render processes. Reads only."""
    now = time.time()
    problems: list[str] = []
    rq = QUEUE / "render_requests"
    for f in sorted(rq.glob("*.json")) if rq.exists() else []:
        age = now - f.stat().st_mtime
        if age > 600:
            problems.append(f"render request {f.name} has waited {int(age // 60)} min without starting (is the app running?)")
    running = sorted(rq.glob("*.running")) if rq.exists() else []
    for f in running:
        age = now - f.stat().st_mtime
        if age > 3 * 3600:
            problems.append(f"render {f.stem} has been running for {age / 3600:.1f} h: probably stuck "
                            "(stop it in the Studio, or restart the app)")
    lib = _lib()
    # the app's one job queue (audit H): voice / pictures / 3D / script jobs -- nothing runs on the Mac unseen
    jq = lib.job_queue(now)
    run_s = jq["running"]
    for w in jq["waiting"]:
        # a script job waits its turn behind a running one: that is normal, only an idle wait is news
        if w["waiting_s"] > 900 and not (w.get("type") == "script" and run_s):
            problems.append(f"job {w['name']} ({w.get('label') or w.get('type') or 'job'}) has waited "
                            f"{w['waiting_s'] // 60} min without starting (is the app running?)")
    if run_s and run_s.get("running_s", 0) > float(run_s.get("timeout") or 3600) + 600:
        problems.append(f"script job {run_s.get('name')} ({run_s.get('label')}) has run {run_s['running_s'] // 60} min, "
                        f"past its time limit: probably stuck (cli.py job-stop {run_s.get('name')})")
    if not running and not run_s:
        for p in _leftover_renders():
            problems.append(f"a render process is still running although nothing is rendering (D5): {p}")
    failed = [f"job {j.get('id')} ({j.get('label') or j.get('script')})" + (f" for {j['video']}" if j.get("video") else "")
              + f" failed: {str(j.get('error') or '?')[:140]}" for j in jq["failed"]]
    for v in lib.iter_videos():
        if any(part.startswith("_") for part in Path(v.rel).parts):
            continue
        fr = peek(v.path / "edit" / "full_render.json", {}) or {}
        if isinstance(fr, dict) and fr.get("state") == "failed" and now - (fr.get("at") or 0) < 14 * 86400:
            failed.append(f"{v.rel}: the last {fr.get('kind') or 'final'} render failed: {str(fr.get('error') or '?')[:140]}")
        rr = peek(v.path / "edit" / "renders.json", {}) or {}
        bad = sorted(k for k, s in rr.items() if isinstance(s, dict) and s.get("state") == "failed") if isinstance(rr, dict) else []
        if bad:
            failed.append(f"{v.rel}: scene renders failed: {', '.join(bad[:8])}")
    try:
        bg = json.loads((QUEUE / "_app_problems.json").read_text(encoding="utf-8"))
        bg = [b for b in bg if isinstance(b, dict) and now - (b.get("last") or 0) < 12 * 3600]
    except (OSError, ValueError):
        bg = []
    background = [f"{b.get('where')}: {b.get('text')}" + (f" ({b['count']} times)" if (b.get("count") or 1) > 1 else "")
                  for b in sorted(bg, key=lambda x: x.get("last") or 0, reverse=True)[:8]]
    chk = check_all()
    broken = [f"{r['video']}: " + "; ".join(g["what"] for g in r["gaps"] if g["level"] == "FAIL")[:300]
              for r in chk["rows"] if not r["ok"]]
    return {"ok": not (problems or failed or broken or background), "videos": chk["videos"],
            "broken_videos": broken, "failed_renders": failed, "stuck": problems, "background_failures": background,
            "job_queue": {"waiting": len(jq["waiting"]), "running": (f"{run_s.get('name')} ({run_s.get('label')}, "
                                                                     f"{run_s.get('running_s')} s)") if run_s else None,
                          "failed": len(jq["failed"]), "see": "python3 studio_mcp/cli.py jobs"},
            "compositions_not_in_git": compositions_not_in_git(),
            "next": "python3 studio_mcp/cli.py check --all  (the fix command for every gap)" if broken else None}


def compositions_not_in_git() -> list[str]:
    """Audit F1: composition files changed or new under studio/src that are not committed -- the other computer (and
    the other Claude) can never see them. Empty when git is not available."""
    import shutil
    import subprocess
    from common import PROJECT
    git = shutil.which("git")
    if not git:
        return []
    try:
        r = subprocess.run([git, "status", "--porcelain", "--untracked-files=all", "--", "studio/src"], cwd=PROJECT,
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=20)
    except (OSError, subprocess.SubprocessError):
        return []
    out = []
    for ln in r.stdout.splitlines():
        code, path = ln[:2], ln[3:].strip().strip('"')
        out.append(("new, not in git: " if "?" in code else "changed, not committed: ") + path)
    return out[:40]


def _doctor():
    from common import PROJECT
    problems, ok = [], []
    for f in ("CLAUDE.md", "studio/claude_memory/START_HERE.md", "studio/claude_memory/RULES_ALL_CHANNELS.md",
              "studio/claude_memory/channels.json", "backend/.env"):
        if not (PROJECT / f).exists():
            problems.append(f"{f} is missing")
    h = peek(QUEUE / "_app_health.json")
    age = time.time() - h["at"] if h and h.get("at") else None
    running = age is not None and age < 60
    out = {"ok": False, "app_running": running}
    if not running:
        out.update(problems=problems + ["The app is NOT running" + (f" (last sign of life {int(age // 60)} min ago)" if age else "")],
                   start_command=START_CMD,
                   how_to_start="Saud allowed Claude to start it (2 Dec 2026). Computer use can only CLICK in Terminal (no typing), so: "
                                "open Finder at the project folder and double-click 'Start Video App.command', wait about 30 s, run "
                                "`cli.py doctor` again. If that is not possible, give Saud start_command to paste into the macOS Terminal "
                                "app (NOT a terminal inside an editor like Antigravity or VS Code: renders fail there).")
        return out
    ok.append("app (backend) running")
    sb = h.get("started_by") or ""
    if sb.startswith("editor:"):
        problems.append(f"The app was started inside an editor ({sb[7:]}). Renders FAIL from there (the hidden Chrome cannot start). "
                        "Restart it outside the editor: double-click 'Start Video App.command' in the project folder (Claude may do this "
                        "with computer use in Finder), or paste start_command into the macOS Terminal app.")
        out["start_command"] = START_CMD
    if h.get("frontend"):
        ok.append(f"website running (http://localhost:{h.get('frontend_port', 3010)})")
    else:
        problems.append(f"the website (port {h.get('frontend_port', 3010)}) is not answering: restart the app with start_command")
        out["start_command"] = START_CMD
    kp, kc = h.get("keys_present", {}), h.get("keys_checked", {})
    for k, label in (("elevenlabs", "ElevenLabs (voice)"), ("openai", "OpenAI (pictures, captions timing)")):
        if not kp.get(k):
            problems.append(f"{label} key is missing in backend/.env (Saud adds it himself)")
        elif (kc.get(k) or {}).get("ok") is False:
            problems.append(f"{label} key was refused: {(kc[k] or {}).get('error')}")
        elif (kc.get(k) or {}).get("ok") is None and kc.get(k):
            ok.append(f"{label} key present (could not test it: {(kc[k] or {}).get('error')})")
        else:
            extra = (kc.get(k) or {}).get("characters_left")
            ok.append(f"{label} key OK" + (f" ({extra} characters left)" if extra is not None else ""))
            if extra is not None and extra < 5000:
                problems.append(f"ElevenLabs has only {extra} characters left (about {extra // 900} min of voice)")
    if not kp.get("wavespeed"):
        ok.append("Seedance (WaveSpeed) key not set: only needed for Seedance clips")
    for t_ in ("ffmpeg", "ffprobe", "node", "npx"):
        if not (h.get("tools") or {}).get(t_):
            problems.append(f"{t_} is not installed on the Mac (needed for voice joining / rendering)")
    if not h.get("remotion_installed"):
        problems.append("Remotion is not installed in studio/ (run `cd studio && npm install` on the Mac)")
    if (h.get("disk_free_gb") or 99) < 10:
        problems.append(f"only {h.get('disk_free_gb')} GB free on the Mac (renders need space)")
    stuck = app_check()
    if not stuck["app_running"]:
        problems.append(stuck["warning"])
    out.update(ok=not problems, problems=problems, working=ok,
               queue={k: h.get(k) for k in ("jobs_waiting", "renders_waiting", "rendering")})
    return out


def _opt(args, name, default=None):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else default


def in_app(video: str, task: str, args: dict, wait: float = 900) -> dict:
    """Ask the app on the Mac to run a step this machine cannot (no ffmpeg, esbuild for another OS) and wait for it."""
    rq = QUEUE / "render_requests"; rq.mkdir(parents=True, exist_ok=True)
    rid = _request_id() + f"-{task}"
    write(rq / f"{rid}.json", {"video": video, "task": task, "args": args, "created": time.time()})
    out = edit_dir(video) / "tasks" / f"{task}.json"
    end = time.time() + wait
    while time.time() < end:
        r = peek(out, {}) or {}
        if r.get("request") == rid and r.get("state") in ("done", "failed"):
            return {**(r.get("result") or {}), "ran_in": "the app on the Mac"}
        time.sleep(2)
    return {"ok": False, "waiting": True, "error": f"the app has not finished the {task} step yet (request {rid}). "
            "If cli.py doctor says the app is running, run the same command again in a minute.", **app_check()}


def ask_app(video: str, task: str, args: dict) -> str:
    """Like in_app, but does not wait: the app on the Mac runs the step soon (requests run in order)."""
    rq = QUEUE / "render_requests"; rq.mkdir(parents=True, exist_ok=True)
    rid = _request_id() + f"-{task}"
    write(rq / f"{rid}.json", {"video": video, "task": task, "args": args, "created": time.time()})
    return rid


def _commit(args):
    """commit + everything the app needs to SHOW the change at once (6 Dec 2026), so no chat can forget a step:
    1. save (conflict check, undo point, Saud's clips move with their scenes, the main track follows the scenes);
    2. scenes changed -> resync: scene times follow the voice, Effects cues, separate Voice / Music / Effects tracks
       (the app does it when this machine lacks ffmpeg/esbuild);
    3. render the scenes that changed (skip with --no-render, e.g. several commits in a row; render later)."""
    no_render = "--no-render" in args
    rest = [x for x in args if x != "--no-render"]
    video, note = rest[0], " ".join(rest[1:])
    before = {s.get("id"): s for s in (scenes_cfg(video).get("scenes") or []) if isinstance(s, dict)}
    res = P.commit(video, note)
    if not res.get("ok") or not res.get("changed"):
        return res
    made = _ensure_render_sh(video)                      # audit B1: render.sh exists from the first composition on
    if made.get("made"):
        res["render_sh"] = f"made {made['made']} (final render runs it)"
    to_render = list(res.get("scenes_to_render") or [])
    if "scenes.json" in res["changed"]:
        rs = P.resync(video, "after commit")
        if rs.get("ok") and not rs.get("needs_app"):
            # render what really differs from before the commit, after the voice re-timing (Claude's draft frames
            # that the re-timing put back exactly as they were need no new render)
            final = [s for s in (scenes_cfg(video).get("scenes") or []) if isinstance(s, dict)]
            to_render = [s.get("id") for s in final if before.get(s.get("id")) != s]
            res["scenes_to_render"] = to_render
        if rs.get("needs_app"):
            # the app runs the resync first and THEN queues these scenes plus any it re-timed (right order)
            rid = ask_app(video, "resync", {"note": "after commit", "render": not no_render,
                                            "render_scenes": [] if no_render else to_render, "before": before})
            res["studio_tracks"] = f"the app on the Mac is refreshing the Voice / Music / Effects tracks (request {rid})"
            if not no_render:
                res["render"] = {"ok": True, "queued_by_the_app_after_the_refresh": to_render, **app_check()}
                res["next"] = "the app refreshes the tracks, then renders the changed scenes; check with cli.py status"
                return res
        elif rs.get("changed"):
            res["studio_tracks"] = "refreshed: " + ", ".join(rs["changed"])
        if rs.get("notes"):
            res["studio_tracks_notes"] = rs["notes"]
    if no_render:
        res["next"] = f"render later: cli.py render \"{res['video']}\" " + " ".join(dict.fromkeys(to_render)) if to_render else "done"
    elif to_render:
        res["render"] = {**queue_scenes(video, to_render), **app_check()}
        res["next"] = ("the app is rendering the changed scenes; check with cli.py status. Render again only scenes whose "
                       "Remotion code you changed (cli.py render)") if res["render"].get("ok") else "fix the render problems above, then cli.py render"
    else:
        res["next"] = "nothing to render. If you changed Remotion code, render those scenes (cli.py render)"
    return res


def _voice(args):
    import voice as V
    video = args[0]
    kw = {"script": _opt(args, "--script"), "slug": _opt(args, "--public"), "wait": float(_opt(args, "--wait", 540)),
          "words": "--no-words" not in args}
    try:
        res = V.build(video, **kw)
    except V.ToolMissing as ex:
        res = in_app(video, "voice", {"script": kw["script"], "public": kw["slug"], "wait": kw["wait"], "words": kw["words"]},
                     wait=kw["wait"] * 2 + 300)
        res.setdefault("note", f"ran in the app because {ex}")
        return res
    if (res.get("resync") or {}).get("needs_app"):
        res["resync"] = in_app(video, "resync", {"note": "new voice"})
    return res


def _resync(args):
    res = P.resync(args[0])
    if res.get("needs_app"):
        res = in_app(args[0], "resync", {"note": "resync"})
    return res


def _lib():
    from common import library
    return library()


def _ensure_render_sh(video: str, entry: str | None = None, comp: str | None = None) -> dict:
    """Make the video's render.sh from tools/render_template.sh when it has none (audit B1). Uses --entry/--comp, else
    edit/scenes.json remotion.entry/comp, else video.json remotion.entry/composition. Never replaces one."""
    lib = _lib()
    v = lib.VideoFolder(video_dir(video))
    if (v.path / "render.sh").exists():
        return {"ok": True, "made": None, "render_sh": f"videos/{v.rel}/render.sh (already there, left as it is)"}
    rem = scenes_cfg(video).get("remotion") or {}
    mrem = (read(v.path / "video.json", {}) or {}).get("remotion") or {}
    entry = entry or rem.get("entry") or mrem.get("entry")
    comp = comp or rem.get("comp") or mrem.get("composition")
    if not entry or not comp:
        return {"ok": False, "made": None, "error": "no composition known yet: give --entry src/<x>_entry.ts --comp <Id>, "
                "or set remotion.entry and remotion.comp in edit/scenes.json (checkout / commit)"}
    from common import STUDIO
    if not (STUDIO / entry).is_file():
        return {"ok": False, "made": None, "error": f"studio/{entry} does not exist on this computer; render.sh was not made"}
    try:
        f = lib.write_render_sh(v, entry, comp)
    except (ValueError, RuntimeError, FileExistsError) as ex:
        return {"ok": False, "made": None, "error": str(ex)}
    return {"ok": True, "made": f"videos/{v.rel}/render.sh" if f else None, "entry": entry, "comp": comp}


def check_all() -> dict:
    """Audit item 1: every video, what it has, what is missing, and the one command that fixes each gap. Adds the render
    checks (validate.check) for videos that have scenes. Reads only."""
    from validate import check
    lib = _lib()
    rows = []
    for v in lib.iter_videos():
        if any(part.startswith("_") for part in Path(v.rel).parts):
            continue
        try:
            r = lib.reality(v)
        except Exception as ex:  # noqa: BLE001 -- one broken folder must not hide the rest; it is reported, not skipped
            rows.append({"video": v.rel, "title": v.path.name, "render_sh": False, "scenes": 0, "timeline": "?",
                         "finished_files": 0, "can_final_render": False, "studio": "?", "stage": None, "looks": "?",
                         "ok": False, "gaps": [{"level": "FAIL", "what": f"could not be checked ({type(ex).__name__}: {ex})", "fix": None}]})
            continue
        if r["scenes"]:
            chk = check(v.rel, final=r["render_sh"])
            for msg in chk["errors"]:
                r["gaps"].append({"level": "FAIL", "what": "render check: " + msg, "fix": f'python3 studio_mcp/cli.py check "{v.rel}"'})
            r["ok"] = r["ok"] and chk["ok"]
        rows.append(r)
    bad = [r["video"] for r in rows if not r["ok"]]
    return {"ok": not bad, "videos": len(rows), "broken": bad, "table": lib.reality_table(rows), "rows": rows,
            "studio_src": studio_src_notes(lib), "job_queue": lib.job_queue()}


def studio_src_notes(lib) -> dict:
    """Audit D4: entry files in studio/src that no video uses, and backup / scratch copies lying next to the real
    compositions (they compile and can be picked by mistake). A note only: nothing is moved or deleted. Convention:
    put scratch and backup files in studio/src/_scratch/."""
    import re
    from common import STUDIO
    src = STUDIO / "src"
    used: set[str] = set()
    for v in lib.iter_videos():
        for f in (v.path / "edit" / "scenes.json", v.path / "video.json"):
            data = peek(f, {})
            rem = data.get("remotion") if isinstance(data, dict) else None
            if isinstance(rem, dict) and rem.get("entry"):
                used.add(str(rem["entry"]).replace("\\", "/"))
        try:
            m = re.search(r'ENTRY="([^"]+)"', (v.path / "render.sh").read_text(encoding="utf-8"))
            if m:
                used.add(m.group(1))
        except OSError:
            pass
    entries = sorted(p.relative_to(STUDIO).as_posix() for p in src.glob("*_entry.ts*")) if src.exists() else []
    unused = [e for e in entries if e not in used]
    backups = sorted(p.relative_to(STUDIO).as_posix() for p in src.rglob("*.ts*")
                     if "_scratch" not in p.parts and "node_modules" not in p.parts
                     and re.search(r"(?i)(backup|_old\b|_old_|\bcopy\b| copy|_bak|\.orig)", p.stem))
    return {"entries": len(entries), "entries_no_video_uses": unused, "backup_like_files": backups,
            "note": "Only a note (a video on another machine may use an entry). Keep scratch / backup files in "
                    "studio/src/_scratch/ so they can never be picked by mistake."}


def _check(args):
    if args and args[0] == "--all":
        return check_all()
    from validate import check
    ids = [x for x in args[1:] if not x.startswith("--")]
    out = check(args[0], final="--final" in args, scene_ids=ids or None)
    try:
        lib = _lib()
        r = lib.reality(lib.VideoFolder(video_dir(args[0])))
        out["has"] = {k: r[k] for k in ("render_sh", "scenes", "timeline", "finished_files", "can_final_render", "studio", "stage", "looks")}
        out["gaps"] = r["gaps"]
    except Exception as ex:  # noqa: BLE001 -- the render check above still stands
        out["gaps_error"] = f"{type(ex).__name__}: {ex}"
    return out


# ---------------------------------------------------------------- script jobs: the app's one queue (audit H, 7 Dec 2026)
def _jobs_root() -> Path:
    from common import PROJECT
    return PROJECT / "backend" / "claude_jobs"


def _job_folder(video: str | None, name: str) -> Path:
    from common import VIDEOS
    if video and video != "none":
        real = VIDEOS / video / "jobs" / name
        if real.exists():
            return real
    return _jobs_root() / "out" / name


def _job_state(video: str | None, name: str) -> dict:
    root = _jobs_root()
    st = peek(_job_folder(video, name) / "status.json", {}) or {}
    if not st and (root / "inbox" / f"{name}.json").exists():
        st = {"state": "waiting"}
    elif not st and not (root / "done" / f"{name}.json").exists():
        st = {"state": "not found", "error": f"no job {name} (cli.py jobs lists the waiting, running and recent ones)"}
    return st


def _script_check(script: str) -> tuple[str | None, str | None]:
    """(path inside the project, error) -- the same rules the app applies (services/script_jobs.py)."""
    from common import PROJECT
    p = Path(script)
    p = (p if p.is_absolute() else PROJECT / p).resolve()
    root = PROJECT.resolve()
    if root not in p.parents:
        return None, f"{script} is outside the project folder: put the script in the video's folder (e.g. 3d/) or studio/"
    rel = p.relative_to(root)
    if rel.parts[0] in ("backend", ".git", "node_modules") or any(x.startswith(".") for x in rel.parts):
        return None, f"{script}: script jobs may not run files in backend/, .git, node_modules or hidden folders"
    if p.suffix.lower() not in (".sh", ".bash"):
        return None, f"{script} must be a .sh script (run it with bash)"
    if not p.is_file():
        return None, f"{rel.as_posix()} does not exist on the Mac's project folder"
    return rel.as_posix(), None


def _run_script(args):
    """run-script <video|none> <script.sh> [--expect FILE ...] [--label TEXT] [--timeout S] [--cwd DIR] [--wait S]
    [-- script args ...]: the Mac runs the script through the app's one job queue (3D / parts renders)."""
    if len(args) < 2:
        return {"ok": False, "error": "usage: run-script <video|none> <script.sh> [--expect f] [--label t] [--timeout s] "
                                      "[--cwd dir] [--wait s] [-- args]"}
    script_args = args[args.index("--") + 1:] if "--" in args else []
    opts = args[:args.index("--")] if "--" in args else args
    video, script = opts[0], opts[1]
    rel, err = _script_check(script)
    if err:
        return {"ok": False, "error": err}
    if video != "none":
        try:
            video_dir(video)
        except ValueError as ex:
            return {"ok": False, "error": str(ex)}
    expect = [opts[i + 1] for i, x in enumerate(opts) if x == "--expect" and i + 1 < len(opts)]
    label = _opt(opts, "--label") or Path(rel).stem
    job = {"type": "script", "script": rel, "args": script_args, "label": label, "expect": expect,
           "timeout": float(_opt(opts, "--timeout", 3600)), "created": time.time()}
    if _opt(opts, "--cwd"):
        job["cwd"] = _opt(opts, "--cwd")
    if video != "none":
        job["video"] = video
    import re as _re
    name = _re.sub(r"[^A-Za-z0-9_-]", "_", f"{Path(video).name if video != 'none' else 'project'}_script_"
                   f"{datetime.now().strftime('%Y%m%d-%H%M%S')}_{secrets.token_hex(2)}")[:80]
    inbox = _jobs_root() / "inbox"
    inbox.mkdir(parents=True, exist_ok=True)
    write(inbox / f"{name}.json", job)
    wait = float(_opt(opts, "--wait", 540))
    end = time.time() + wait
    st: dict = {}
    while time.time() < end:
        st = _job_state(video, name)
        if st.get("state") == "not found":       # picked up, its folder not made yet: still starting
            st = {"state": "waiting"}
        if st.get("state") in ("done", "failed"):
            break
        time.sleep(3)
    return _job_report(video, name, st, started_here=True)


def _job_report(video: str | None, name: str, st: dict, started_here: bool = False) -> dict:
    f = _job_folder(video, name)
    log_tail = ""
    try:
        txt = (f / "log.txt").read_text(encoding="utf-8", errors="replace")
        log_tail = txt[-1500:]
    except OSError:
        pass
    state = st.get("state") or "waiting"
    out = {"ok": state == "done", "job": name, "state": state, "video": None if video == "none" else video,
           "seconds": st.get("seconds"), "files": st.get("files"), "error": st.get("error"),
           "log": (f / "log.txt").as_posix() if (f / "log.txt").exists() else None, "log_tail": log_tail or st.get("log_tail")}
    if state in ("waiting", "running"):
        out["ok"] = False
        out["waiting"] = True
        out["next"] = (f"still {state}: check with `python3 studio_mcp/cli.py job \"{video}\" {name}`; stop it with "
                       f"`cli.py job-stop {name}`")
        if state == "waiting" and started_here:
            out.update(app_check())
    return out


def _job(args):
    """job <video|none> <name>: state, seconds, files, the last lines it printed."""
    if len(args) < 2:
        return {"ok": False, "error": "usage: job <video|none> <job name>"}
    return _job_report(args[0], args[1], _job_state(args[0], args[1]))


def _jobs(_args=None):
    """jobs: the app's one queue -- waiting, running, failed recently, and the last finished ones."""
    lib = _lib()
    q = lib.job_queue()
    recent = []
    try:
        for ln in (_jobs_root() / "jobs.jsonl").read_text(encoding="utf-8").splitlines()[-10:]:
            try:
                h = json.loads(ln)
                recent.append({k: h.get(k) for k in ("id", "kind", "label", "video", "state", "seconds", "error")})
            except ValueError:
                pass
    except OSError:
        pass
    return {"ok": not q["failed"], **q, "last_finished": recent[::-1]}


def _job_stop(args):
    """job-stop <name>: the app stops that script job (its whole process group), or drops it if it has not started."""
    if not args:
        return {"ok": False, "error": "usage: job-stop <job name>"}
    inbox = _jobs_root() / "inbox"
    if not (inbox / f"{args[0]}.json").exists():
        return {"ok": False, "error": f"no job {args[0]} is waiting or running (cli.py jobs lists them)"}
    (inbox / f"{args[0]}.cancel").write_text(str(time.time()), encoding="utf-8")
    return {"ok": True, "job": args[0], "note": "the app stops it within a few seconds; cli.py job shows the result"}


def _new(args):
    title = args[0]; channel = args[args.index("--channel") + 1] if "--channel" in args else None
    if channel not in CH:
        return {"ok": False, "error": f"--channel must be one of {list(CH)}. Ask Saud which one."}
    lib = _lib()
    v = lib.ensure_video(title, channel=channel)
    m = P.init_project(v.path, channel)
    return {"ok": True, "video": P.rel(v.path.resolve()), "channel": channel, "stage": m["stage"], "settings": m["settings"],
            "rules": [str(MEMORY / "RULES_ALL_CHANNELS.md"), str(MEMORY / CH[channel])]}


PROJECT_CMDS = {
    "doctor": doctor,
    "new": _new,
    "init": lambda a: {"ok": True, "video": a[0], "stage": P.init_project(P._vdir(a[0]), None).get("stage")},
    "list": lambda a: P.list_projects(a[0] if a else None),
    "info": lambda a: P.info(a[0]),
    "stage": lambda a: P.set_stage(a[0], a[1]),
    "script": lambda a: P.save_script(a[0], a[1]),
    "approve": lambda a: P.approve(a[0], a[1], " ".join(a[2:])),
    "snapshot": lambda a: P.snapshot(a[0], " ".join(a[1:])),
    "history": lambda a: P.history(a[0]),
    "restore": lambda a: P.restore(a[0], a[1]),
    "checkout": lambda a: P.checkout(a[0]),
    "commit": _commit,
    "tracks": lambda a: _tracks(a[0]),
    "syncsfx": lambda a: _syncsfx(a[0]),
    "voice": _voice,
    "resync": _resync,
    "check": _check,
    "render-sh": lambda a: _ensure_render_sh(a[0], _opt(a, "--entry"), _opt(a, "--comp")),
    "run-script": _run_script,
    "job": _job,
    "jobs": _jobs,
    "job-stop": _job_stop,
}


def _tracks(video):
    res = P.build_tracks(video)
    return in_app(video, "resync", {"note": "tracks"}) if res.get("needs_app") else res


def _syncsfx(video):
    res = P.sync_sfx_cues(video)
    return in_app(video, "resync", {"note": "sfx cues"}) if res.get("needs_app") else res


def main():
    try:
        _main()
    except UnreadableFile as ex:                         # a broken JSON file: report it, never write over it
        print(json.dumps({"ok": False, "error": str(ex)}, indent=1))
        sys.exit(1)


def _main():
    a = sys.argv[1:]
    cmd = a[0] if a else ""
    if cmd in PROJECT_CMDS:
        print(json.dumps(PROJECT_CMDS[cmd](a[1:]), indent=1)); return
    if cmd == "start":
        v = a[1]; d = video_dir(v); m = read(d / "video.json", {}) or {}
        ch = m.get("channel") or d.parent.name
        heartbeat(v, "listening")
        cfg = scenes_cfg(v)
        print(json.dumps({"video": v, "title": m.get("title"), "channel": ch,
                          "read_once": [str(MEMORY / "RULES_ALL_CHANNELS.md"), str(MEMORY / CH[ch]) if ch in CH else None,
                                        str(MEMORY / "LESSONS_LEARNED.md"), str(d / "plan.md")],
                          "remotion": cfg.get("remotion"),
                          "scenes": [{k: s.get(k) for k in ("id", "title", "from", "to")} for s in cfg.get("scenes", [])],
                          "pending": len(pending(v))}, indent=1))
    elif cmd == "wait":
        v = a[1]; secs = float(a[2]) if len(a) > 2 else 165
        end = time.time() + secs; hb = 0
        while time.time() < end:
            if time.time() - hb > 5:
                heartbeat(None if v == "any" else v, "listening"); hb = time.time()
            p = pending(v)
            if p:
                c = read(p[0]); c["status"] = "working"
                c.setdefault("updates", []).append({"at": time.time(), "text": "Claude picked this up."})
                write(p[0], c); heartbeat(v, "working")
                sc = next((s for s in scenes_cfg(c["video"]).get("scenes", []) if s["id"] == c.get("scene")), None)
                print(json.dumps({"command": c, "scene": sc}, indent=1)); return
            time.sleep(1)
        print(json.dumps({"command": None}))
    elif cmd == "reply":
        cid, status, text = a[1], a[2], " ".join(a[3:])
        f = QUEUE / f"{Path(cid).name}.json"; c = read(f)
        if not c:
            print("no such command"); sys.exit(1)
        c.setdefault("updates", []).append({"at": time.time(), "text": text}); c["status"] = status
        write(f, c); heartbeat(c.get("video"), "working" if status == "working" else "listening")
        print("ok")
    elif cmd == "render":
        res = queue_scenes(a[1], a[2:])
        print(json.dumps({**res, **app_check()} if res.get("ok") else res, indent=1))
    elif cmd == "final":
        v = a[1]
        from validate import check
        made = _ensure_render_sh(v)                     # audit B1: no render.sh yet -> make it from the template
        chk = check(v, final=True)
        if made.get("made"):
            chk["render_sh"] = f"made {made['made']}"
        if not chk["ok"]:
            print(json.dumps({"ok": False, "queued": None, "error": "final render not started -- fix these first", **chk}, indent=1)); return
        rq = QUEUE / "render_requests"; rq.mkdir(parents=True, exist_ok=True)
        write(edit_dir(v) / "full_render.json", {"kind": "final", "state": "queued", "at": time.time()})
        write(rq / f"{_request_id()}-final.json", {"video": v, "full": True, "created": time.time()})
        print(json.dumps({"ok": True, "queued": "final render", **app_check()}))
    elif cmd == "status":
        print(json.dumps({"scenes": renders(a[1]), "preview": peek(edit_dir(a[1]) / "preview_status.json"),
                          "final": peek(edit_dir(a[1]) / "full_render.json"), "recent_renders": history_tail(a[1]),
                          **app_check()}, indent=1))
    elif cmd == "waves":
        # Sound waves + browser stems for every clip in edit/timeline.json (voice / music / sfx).
        import shutil, subprocess, struct
        from common import PROJECT, STUDIO
        v = a[1]; e = edit_dir(v); vd = video_dir(v)
        vroot = (PROJECT / "videos").resolve()
        tl = read(e / "timeline.json", {}) or {}
        out = []
        stems = e / "stems"; stems.mkdir(exist_ok=True)
        # (track kind, clip, source file, needs a copy into stems/) -- v2 "tracks" (current), v1 "clips" (old files)
        items = []
        if tl.get("v") == 2 or "tracks" in tl:
            for tr in tl.get("tracks") or []:
                if tr.get("kind") != "audio":
                    continue
                for c in tr.get("clips") or []:
                    src = c.get("src")
                    if c.get("media") == "audio" and src and src != "@render" and "start" in c and "dur" in c:
                        items.append((tr.get("name") or tr.get("id") or "audio", c, (vd / src).resolve(), False,
                                      float(c["start"]), float(c["start"]) + float(c["dur"])))
        else:
            studio_rel = (scenes_cfg(v).get("remotion") or {}).get("timeline_file")
            base_dir = STUDIO / "public" if studio_rel else PROJECT
            for track, clips in (tl.get("clips") or {}).items():
                for c in clips or []:
                    if not c.get("file"):
                        continue
                    f = base_dir / c["file"]
                    if not f.exists():
                        f = PROJECT / c["file"]
                    items.append((track, c, f, True, c["start"], c["end"]))
        for track, c, f, copy, start, end in items:
            if not f.exists():
                continue
            r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "1000", "-f", "s16le", "-"], capture_output=True)
            n = len(r.stdout) // 2
            if not n:
                continue
            vals = struct.unpack(f"<{n}h", r.stdout[: n * 2])
            step = 50                                   # 20 points per second
            peaks = [round(max(abs(x) for x in vals[i:i + step]) / 32768, 3) for i in range(0, len(vals), step)]
            mx = max(peaks) or 1
            stem = f
            if copy or vroot not in f.parents:          # browser can only load files inside videos/
                stem = stems / f"{c['id']}{f.suffix}"
                if stem.resolve() != f.resolve():
                    shutil.copyfile(f, stem)
            out.append({"id": c["id"], "kind": track, "name": c.get("name", ""), "start": start, "end": end,
                        "peaks": [round(p / mx, 3) for p in peaks], "file_dur": round(n / 1000, 2),
                        "url": stem.resolve().relative_to(vroot).as_posix(),
                        "gain": c.get("gain", 1), "fadeIn": c.get("fadeIn", 0), "fadeOut": c.get("fadeOut", 0),
                        "mute": bool(c.get("mute")), "loop": bool(c.get("loop"))})
        write(e / "layers.json", out); print(json.dumps([(o["kind"], o["name"], round(o["end"] - o["start"], 3)) for o in out]))
    elif cmd == "steps":
        v = a[1]
        names = [("idea", "Idea"), ("facts", "Facts checked"), ("script", "Script"), ("style", "Look and style"),
                 ("voice", "Voice"), ("scenes", "Scenes built"), ("sound", "Sound and music"), ("final", "Final video")]
        f = edit_dir(v) / "progress.json"; old = {x["id"]: x for x in (read(f, {}) or {}).get("steps", [])}
        write(f, {"steps": [old.get(i, {"id": i, "name": n, "state": "waiting"}) for i, n in names]}); print("ok")
    elif cmd == "step":
        import shutil
        from common import PROJECT
        v, sid_, state = a[1], a[2], a[3]
        rest = a[4:]
        files = []
        if "--file" in rest:
            k = rest.index("--file"); files = rest[k + 1:]; rest = rest[:k]
        note = " ".join(rest)
        e = edit_dir(v); f = e / "progress.json"; prog = read(f, {"steps": []}) or {"steps": []}
        st = next((x for x in prog["steps"] if x["id"] == sid_), None)
        if not st:
            st = {"id": sid_, "name": sid_.replace("_", " ").capitalize(), "state": "waiting"}; prog["steps"].append(st)
        st["state"] = state; st["at"] = time.time()
        if note:
            st["note"] = note
        vroot = (PROJECT / "videos").resolve()
        missing = []
        for fp in files:
            # absolute, or inside the video's folder ("research.md", "assets/x.png"), or from the project folder, or here
            cands = [Path(fp)] if Path(fp).is_absolute() else [video_dir(v) / fp, PROJECT / fp, Path.cwd() / fp]
            src = next((c for c in cands if c.is_file()), None)
            if src is None:
                missing.append(fp); continue
            src = src.resolve()
            if vroot in src.parents:
                rel = src.relative_to(vroot).as_posix()
            else:
                dst = e / "progress" / sid_ / src.name; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)
                rel = dst.resolve().relative_to(vroot).as_posix()
            fl = st.setdefault("files", [])
            if not any(x["path"] == rel for x in fl):
                fl.append({"path": rel, "label": src.stem})
        write(f, prog)
        # a file that is not there is an error Claude must see (it used to print "missing file" and still say ok)
        print(json.dumps({"ok": False, "error": "step saved, but these files were not found (give a path inside the "
                          "video folder, from the project folder, or absolute): " + ", ".join(missing)}) if missing else "ok")
    elif cmd == "change":
        v, text = a[1], " ".join(a[2:])
        f = edit_dir(v) / "map.json"; m = read(f, {}) or {}
        m.setdefault("changes", []).append({"at": time.strftime("%Y-%m-%d %H:%M"), "text": text}); write(f, m); print("ok")
    elif cmd == "stop":
        write(QUEUE / "_listening.json", {"at": 0, "video": None, "state": "stopped"}); print("stopped")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
