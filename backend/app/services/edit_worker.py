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
# Outer safety net: studio_mcp/exporter.py already times out its own Remotion/ffmpeg subprocess calls, but this
# is single-job-at-a-time, so if a render ever hangs somewhere else (a Python-level deadlock in render_runner.py
# itself) one stuck job must not wedge every later request forever.
JOB_TIMEOUT_S = 1200  # 20 minutes


def _close_interrupted() -> None:
    """A render that was running when the app stopped can never finish: record it as stopped instead of
    leaving it "rendering" forever (runs once when the app starts)."""
    for f in REQ.glob("*.running") if REQ.exists() else []:
        try:
            r = json.loads(f.read_text())
        except Exception:  # noqa: BLE001
            r = {}
        if r.get("video"):
            _history(r["video"], {"id": f.stem, "state": "failed", "kind": "export" if r.get("export") else "final" if r.get("full") else "scenes",
                                  "scenes": r.get("scenes"), "queued": r.get("created"), "started": r.get("created"),
                                  "finished": time.time(), "error": "stopped because the app was closed or restarted; render again"})
        f.replace(f.with_suffix(".done"))


async def run() -> None:
    try:
        _close_interrupted()
    except Exception:  # noqa: BLE001
        log.warning("could not close interrupted renders", exc_info=True)
    while True:
        try:
            REQ.mkdir(parents=True, exist_ok=True)
            for f in sorted(REQ.glob("*.json")):
                job = f.with_suffix(".running")
                try:
                    f.replace(job)
                except OSError:
                    continue
                r: dict = {}
                entry = {"id": f.stem, "started": time.time()}
                try:
                    r = json.loads(job.read_text())
                    entry.update(kind="export" if r.get("export") else "final" if r.get("full") else "scenes",
                                 scenes=r.get("scenes"), queued=r.get("created"))
                    env = {**os.environ, "PATH": os.environ.get("PATH", "") + ":/usr/local/bin:/opt/homebrew/bin"}
                    args = ["--export", r["video"]] if r.get("export") else ["--full", r["video"]] if r.get("full") else [r["video"], *r["scenes"], "--scale", str(r.get("scale", 0.5))]
                    p = await asyncio.create_subprocess_exec(
                        sys.executable, str(RUNNER), *args,
                        cwd=str(RUNNER.parent), env=env,
                        stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
                    try:
                        _, err = await asyncio.wait_for(p.communicate(), timeout=JOB_TIMEOUT_S)
                        entry["exit"] = p.returncode
                        if p.returncode:
                            entry["error"] = (err or b"").decode(errors="replace").strip()[-600:] or f"render stopped (exit {p.returncode})"
                        log.info("rendered %s %s (exit %s)", r["video"], "FULL" if r.get("full") else r.get("scenes"), p.returncode)
                    except asyncio.TimeoutError:
                        p.kill()
                        await p.wait()
                        entry["error"] = f"took longer than {JOB_TIMEOUT_S // 60} minutes and was stopped"
                        log.warning("render request %s timed out after %ss and was killed", f.name, JOB_TIMEOUT_S)
                except Exception as exc:  # noqa: BLE001
                    entry["error"] = f"{type(exc).__name__}: {exc}"
                    log.warning("render request %s failed", f.name, exc_info=True)
                entry["finished"] = time.time(); entry["seconds"] = round(entry["finished"] - entry["started"], 1)
                entry["state"] = "failed" if entry.get("error") else "done"
                if r.get("video"):
                    _history(r["video"], entry)
                job.replace(job.with_suffix(".done"))
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("edit worker loop error", exc_info=True)
        await asyncio.sleep(2)
