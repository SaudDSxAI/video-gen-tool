"""Renders scene clips for the Studio page, on this Mac.
Claude (in the Claude desktop app) drops a request into edit_queue/render_requests/<id>.json
({"video": "<Channel>/<NNN_slug>", "scenes": ["s03"], "scale": 0.5}); this worker runs
studio_mcp/render_runner.py for it (Remotion frame ranges, then rejoins edit/preview.mp4)."""
import asyncio
import json
import logging
import os
import sys
import time

from app.services.video_library import PROJECT_ROOT


def _history(video: str, entry: dict) -> None:
    """One line per render in videos/<video>/edit/render_history.jsonl (shown in the Studio page, read by Claude)."""
    try:
        d = (PROJECT_ROOT / "videos" / video).resolve()
        if (PROJECT_ROOT / "videos").resolve() not in d.parents:
            return
        (d / "edit").mkdir(parents=True, exist_ok=True)
        with open(d / "edit" / "render_history.jsonl", "a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry) + "\n")
    except Exception:  # noqa: BLE001
        log.warning("could not write render history", exc_info=True)

log = logging.getLogger("edit_worker")
REQ = PROJECT_ROOT / "edit_queue" / "render_requests"
RUNNER = PROJECT_ROOT / "studio_mcp" / "render_runner.py"
# Outer safety net: studio_mcp/exporter.py and render_runner.py already time out their own Remotion/ffmpeg calls, but
# this is single-job-at-a-time, so if a render ever hangs somewhere else one stuck job must not wedge every later
# request forever. Per kind, and always LONGER than the inner limits (the old flat 20 minutes killed long exports
# between filing the version and making the upload copy).
JOB_TIMEOUT_S = {"final": 3 * 3600 + 900, "export": 2 * 3600 + 3600 + 900, "scenes": 3600, "task": 1800}


def _timeout(r: dict) -> int:
    k = _kind(r)
    return JOB_TIMEOUT_S["task" if k.startswith("task:") else k]


STOPPED_MSG = "stopped because the app was closed or restarted; render again"


def _kind(r: dict) -> str:
    return "export" if r.get("export") else "final" if r.get("full") else f"task:{r['task']}" if r.get("task") else "scenes"


def _runner_args(r: dict) -> list[str]:
    if r.get("export"):
        return ["--export", r["video"]]
    if r.get("full"):
        return ["--full", r["video"]]
    if r.get("task"):        # a step Claude's machine could not run (voice assembly, resync): done here on the Mac
        return ["--task", str(r["task"]), r["video"], json.dumps({**(r.get("args") or {}), "request": r.get("id")})]
    return [r["video"], *r["scenes"], "--scale", str(r.get("scale", 0.5))]


def _mark_final_stopped(r: dict, error: str) -> None:
    """An export/final render that died without finishing leaves edit/full_render.json at "queued"/"rendering"
    (render_runner never got to write the result): record it as failed, unless another export/final for the same
    video is already waiting in the queue (then its "queued" state is the right one)."""
    if not (r.get("export") or r.get("full")) or not r.get("video"):
        return
    try:
        for other in REQ.glob("*.json"):
            try:
                o = json.loads(other.read_text(encoding="utf-8"))
            except Exception:  # noqa: BLE001
                continue
            if o.get("video") == r["video"] and (o.get("export") or o.get("full")):
                return
        d = (PROJECT_ROOT / "videos" / r["video"]).resolve()
        if (PROJECT_ROOT / "videos").resolve() not in d.parents:
            return
        st = d / "edit" / "full_render.json"
        try:
            cur = json.loads(st.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            cur = {}
        if cur.get("state") in ("queued", "rendering"):
            tmp = st.with_name(f".{st.name}.{os.getpid()}.tmp")
            tmp.write_text(json.dumps({"kind": "export" if r.get("export") else "final", "state": "failed", "error": error,
                                       "at": time.time()}, indent=1), encoding="utf-8")
            os.replace(tmp, st)
    except Exception:  # noqa: BLE001
        log.warning("could not update full_render.json", exc_info=True)


def _close_interrupted() -> None:
    """A render that was running when the app stopped can never finish: record it as stopped instead of
    leaving it "rendering" forever (runs once when the app starts)."""
    for f in REQ.glob("*.running") if REQ.exists() else []:
        try:
            r = json.loads(f.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001 -- unreadable request: closed all the same, and said so (audit G1)
            log.warning("a stopped render request could not be read (%s); it is closed without a history line", f.name,
                        exc_info=True)
            r = {}
        if r.get("video"):
            _history(r["video"], {"id": f.stem, "state": "failed", "kind": _kind(r),
                                  "scenes": r.get("scenes"), "queued": r.get("created"), "started": r.get("created"),
                                  "finished": time.time(), "error": STOPPED_MSG})
        f.replace(f.with_suffix(".done"))
        _mark_final_stopped(r, STOPPED_MSG)


def _spawn_opts() -> dict:
    """Own process group on macOS/Linux, so the whole tree (render_runner -> npx/node -> Chrome, ffmpeg) can be stopped."""
    return {"start_new_session": True} if os.name == "posix" else {}


async def _kill_tree(p: asyncio.subprocess.Process, grace: float = 5.0) -> None:
    """Stop the render and everything it started: SIGTERM to the process group, then SIGKILL to whatever is left."""
    if os.name != "posix":
        if p.returncode is None:
            # the whole tree (Git's bash.exe starts a second bash; npx starts node): taskkill /T, then kill() as backup
            try:
                tk = await asyncio.create_subprocess_exec("taskkill", "/T", "/F", "/PID", str(p.pid),
                                                          stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
                await asyncio.wait_for(tk.wait(), 15)
            except (OSError, asyncio.TimeoutError):
                pass
            try:
                p.kill()
            except ProcessLookupError:
                pass
        await p.wait()
        return
    import signal
    pgid = p.pid   # start_new_session=True: the runner leads its own group
    try:
        os.killpg(pgid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError):
        pass
    try:
        await asyncio.wait_for(p.wait(), grace)
    except asyncio.TimeoutError:
        pass
    try:
        os.killpg(pgid, signal.SIGKILL)   # grandchildren (Chrome, ffmpeg) that outlived the runner
    except (ProcessLookupError, PermissionError):
        pass
    await p.wait()


async def _run_one(f) -> None:
    job = f.with_suffix(".running")
    try:
        f.replace(job)
    except OSError:
        return
    r: dict = {}
    entry = {"id": f.stem, "started": time.time()}
    cancelled = False
    try:
        r = json.loads(job.read_text(encoding="utf-8"))
        entry.update(kind=_kind(r), scenes=r.get("scenes"), queued=r.get("created"))
        env = {**os.environ, "PATH": os.pathsep.join([os.environ.get("PATH", ""), "/usr/local/bin", "/opt/homebrew/bin"])}
        args = _runner_args({**r, "id": f.stem})
        p = await asyncio.create_subprocess_exec(
            sys.executable, str(RUNNER), *args,
            cwd=str(RUNNER.parent), env=env,
            stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE, **_spawn_opts())
        try:
            _, err = await asyncio.wait_for(p.communicate(), timeout=_timeout(r))
            entry["exit"] = p.returncode
            if p.returncode:
                entry["error"] = (err or b"").decode(errors="replace").strip()[-600:] or f"render stopped (exit {p.returncode})"
            log.info("rendered %s %s (exit %s)", r["video"], "FULL" if r.get("full") else r.get("scenes"), p.returncode)
        except asyncio.TimeoutError:
            await _kill_tree(p)
            entry["error"] = f"took longer than {_timeout(r) // 60} minutes and was stopped"
            log.warning("render request %s timed out after %ss and was killed", f.name, _timeout(r))
        except asyncio.CancelledError:
            # the app is stopping (uvicorn --reload restarts it on every code change): don't leave an orphan render
            cancelled = True
            entry["error"] = STOPPED_MSG
            await _kill_tree(p)
            raise
    except asyncio.CancelledError:
        cancelled = True
        entry.setdefault("error", STOPPED_MSG)
        raise
    except Exception as exc:  # noqa: BLE001
        entry["error"] = f"{type(exc).__name__}: {exc}"
        log.warning("render request %s failed", f.name, exc_info=True)
    finally:
        entry["finished"] = time.time(); entry["seconds"] = round(entry["finished"] - entry["started"], 1)
        entry["state"] = "failed" if entry.get("error") else "done"
        try:
            if r.get("video"):
                _history(r["video"], entry)
            job.replace(job.with_suffix(".done"))
            if entry.get("error"):
                _mark_final_stopped(r, entry["error"] if cancelled else f"render failed: {entry['error'][-300:]}")
        except Exception:  # noqa: BLE001
            log.warning("could not close render request %s", f.name, exc_info=True)


async def run() -> None:
    try:
        _close_interrupted()
    except Exception:  # noqa: BLE001
        log.warning("could not close interrupted renders", exc_info=True)
    while True:
        try:
            REQ.mkdir(parents=True, exist_ok=True)
            for f in sorted(REQ.glob("*.json")):
                await _run_one(f)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("edit worker loop error", exc_info=True)
        await asyncio.sleep(2)
