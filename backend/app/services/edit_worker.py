"""Renders scene clips for the Studio page, on this Mac.
Claude (in the Claude desktop app) drops a request into edit_queue/render_requests/<id>.json
({"video": "<Channel>/<NNN_slug>", "scenes": ["s03"], "scale": 0.5}); this worker runs
studio_mcp/render_runner.py for it (Remotion frame ranges, then rejoins edit/preview.mp4)."""
import asyncio
import json
import logging
import os
import sys

from app.services.video_library import PROJECT_ROOT

log = logging.getLogger("edit_worker")
REQ = PROJECT_ROOT / "edit_queue" / "render_requests"
RUNNER = PROJECT_ROOT / "studio_mcp" / "render_runner.py"


async def run() -> None:
    while True:
        try:
            REQ.mkdir(parents=True, exist_ok=True)
            for f in sorted(REQ.glob("*.json")):
                job = f.with_suffix(".running")
                try:
                    f.replace(job)
                except OSError:
                    continue
                try:
                    r = json.loads(job.read_text())
                    env = {**os.environ, "PATH": os.environ.get("PATH", "") + ":/usr/local/bin:/opt/homebrew/bin"}
                    args = ["--export", r["video"]] if r.get("export") else ["--full", r["video"]] if r.get("full") else [r["video"], *r["scenes"], "--scale", str(r.get("scale", 0.5))]
                    p = await asyncio.create_subprocess_exec(
                        sys.executable, str(RUNNER), *args,
                        cwd=str(RUNNER.parent), env=env,
                        stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL)
                    await p.wait()
                    log.info("rendered %s %s (exit %s)", r["video"], "FULL" if r.get("full") else r["scenes"], p.returncode)
                except Exception:  # noqa: BLE001
                    log.warning("render request %s failed", f.name, exc_info=True)
                job.replace(job.with_suffix(".done"))
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("edit worker loop error", exc_info=True)
        await asyncio.sleep(2)
