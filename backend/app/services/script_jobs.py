"""Script jobs: "run this script on the Mac" through the app's own job queue (audit H, 7 Dec 2026).

Before this, 3D / parts renders (Remotion + three.js shell scripts) ran through a separate helper outside the app
(~/Desktop/Projects/blender_helper: a bash loop over its own queue/*.job files). It ran whether the app was up or not,
was not in the repo, and the app could not see it. Now the same work is one more job type of the app's one queue:

  backend/claude_jobs/inbox/<name>.json
  {"type": "script", "script": "videos/LearnDigit/004_bird-feeder/3d/render_p3_stills.sh", "args": ["--fast"],
   "video": "LearnDigit/004_bird-feeder", "label": "3D stills, part 3", "timeout": 3600,
   "expect": ["studio/public/ld_p004/p3_still_01.png"], "cwd": "studio"}

Rules (so the queue can only run the project's own scripts, never a command line):
- "script" is a .sh FILE inside the project folder, run with bash; never inside backend/ (the app and its keys),
  .git, node_modules or a hidden folder. "args" are passed as separate words (no shell string, nothing evaluated).
- "cwd" (inside the project) defaults to the script's own folder. "timeout" seconds: default 1 h, at most 6 h.
- "expect": files the script must write. The job fails if one is missing, empty or older than the run (proof,
  not trust: audit rule).
- Keys and tokens from the app's environment are NOT passed to the script.
- Script jobs run in their own lane, one at a time, so a long render never holds up voice or picture jobs.
- Live state: status.json in the job folder (state, seconds, last log lines), log.txt (everything the script
  printed), and for a video-tagged job edit/script_job.json (the Home page and the Studio show it) plus one line in
  edit/render_history.jsonl when it ends. Every finished job is one line in backend/claude_jobs/jobs.jsonl.
- Stop: create inbox/<name>.cancel (cli.py job-stop). The whole process group is stopped.
- The app closing stops a running script; it is recorded as stopped and is NOT started again by itself.
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import shutil
import tempfile
import time
from pathlib import Path

from app.services.video_library import PROJECT_ROOT

log = logging.getLogger("script_jobs")
ROOT = PROJECT_ROOT / "backend" / "claude_jobs"
INBOX = ROOT / "inbox"
HISTORY = ROOT / "jobs.jsonl"
RUNNING = ROOT / "_running_script.json"
DEFAULT_TIMEOUT, MAX_TIMEOUT = 3600, 6 * 3600
BLOCKED = {"backend", ".git", "node_modules"}
SECRET_ENV = re.compile(r"(?i)(KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL)")
STOPPED_MSG = "stopped because the app was closed or restarted while it ran; run it again"


class Refused(ValueError):
    """The job asks for something a script job may not do (plain words, shown to Claude)."""


def _atomic_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=1, ensure_ascii=False)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def inside_project(p: str, what: str) -> Path:
    """A path the job names -> the real path, only if it is inside the project and not in a blocked folder."""
    if not isinstance(p, str) or not p.strip() or "\x00" in p:
        raise Refused(f"{what} must be a path inside the project")
    root = PROJECT_ROOT.resolve()
    q = Path(p)
    q = (q if q.is_absolute() else root / q).resolve()
    if q != root and root not in q.parents:
        raise Refused(f"{what} {p!r} is outside the project folder")
    parts = q.relative_to(root).parts
    if parts and parts[0] in BLOCKED or any(x in BLOCKED for x in parts) or any(x.startswith(".") for x in parts):
        raise Refused(f"{what} {p!r} is in a folder script jobs may not use (backend/, .git, node_modules, hidden folders)")
    return q


def parse(job: dict) -> dict:
    """Check a script job and return what to run. Raises Refused with the reason."""
    script = inside_project(job.get("script"), "script")
    if script.suffix.lower() not in (".sh", ".bash"):
        raise Refused(f"script must be a .sh file (got {script.name})")
    if not script.is_file():
        raise Refused(f"script {job.get('script')!r} does not exist on this computer")
    args = job.get("args") or []
    if not isinstance(args, list) or not all(isinstance(a, (str, int, float)) for a in args):
        raise Refused("args must be a list of words")
    args = [str(a) for a in args]
    if any(len(a) > 1000 or "\x00" in a for a in args):
        raise Refused("an arg is too long or holds a NUL character")
    cwd = inside_project(job["cwd"], "cwd") if job.get("cwd") else script.parent
    if not cwd.is_dir():
        raise Refused(f"cwd {job.get('cwd')!r} is not a folder")
    try:
        timeout = float(job.get("timeout") or DEFAULT_TIMEOUT)
    except (TypeError, ValueError):
        raise Refused("timeout must be a number of seconds") from None
    timeout = max(10.0, min(timeout, MAX_TIMEOUT))
    expect = [inside_project(e, "expect") for e in (job.get("expect") or [])]
    label = str(job.get("label") or script.stem)[:80]
    return {"script": script, "args": args, "cwd": cwd, "timeout": timeout, "expect": expect, "label": label}


def _rel(p: Path) -> str:
    try:
        return p.resolve().relative_to(PROJECT_ROOT.resolve()).as_posix()
    except ValueError:
        return str(p)


def _tail(f: Path, n: int = 1500, start: int = 0) -> str:
    """The last n bytes of the log, never before `start` (the header the app wrote itself)."""
    try:
        with open(f, "rb") as fh:
            fh.seek(0, 2)
            size = fh.tell()
            fh.seek(max(start, size - n))
            return fh.read().decode("utf-8", errors="replace")
    except OSError:
        return ""


def _env(name: str, video_dir: Path | None) -> dict:
    env = {k: v for k, v in os.environ.items() if not SECRET_ENV.search(k)}
    env["PATH"] = os.pathsep.join([os.environ.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin"])
    env["VGP_PROJECT"] = str(PROJECT_ROOT)
    env["VGP_JOB"] = name
    if video_dir is not None:
        env["VGP_VIDEO_DIR"] = str(video_dir)
    return env


def video_dir_of(tag: str | None) -> Path | None:
    if not tag:
        return None
    from app.services import video_library as lib
    try:
        p = lib.safe_path(str(tag))
        if (p / lib.MANIFEST).exists():
            return p
    except (PermissionError, OSError):
        pass
    try:
        return lib.find_video(str(tag)).path
    except LookupError:
        return None


def _video_state(vdir: Path | None, data: dict) -> None:
    """edit/script_job.json: what the Home page and the Studio show for this video's script job."""
    if vdir is None:
        return
    try:
        _atomic_json(vdir / "edit" / "script_job.json", {**data, "at": time.time()})
    except OSError:
        log.warning("could not write %s/edit/script_job.json", vdir, exc_info=True)


def _history(vdir: Path | None, entry: dict) -> None:
    """One line per finished job in claude_jobs/jobs.jsonl (doctor reads it) and, for a video, in the Studio's history."""
    for f in [HISTORY] + ([vdir / "edit" / "render_history.jsonl"] if vdir is not None else []):
        try:
            f.parent.mkdir(parents=True, exist_ok=True)
            with open(f, "a", encoding="utf-8") as fh:
                fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
        except OSError:
            log.warning("could not write %s", f, exc_info=True)


async def run(job: dict, folder: Path, name: str) -> list[str]:
    """Run one script job. Returns the files to list in status.json; raises with a plain reason when it fails."""
    from app.services.edit_worker import _kill_tree, _spawn_opts
    spec = parse(job)
    vdir = video_dir_of(job.get("video"))
    started = time.time()
    bash = shutil.which("bash") or "/bin/bash"
    cancel = INBOX / f"{name}.cancel"
    base = {"name": name, "label": spec["label"], "script": _rel(spec["script"]), "started": started}
    entry = {"id": name, "kind": "script", "label": spec["label"], "script": base["script"], "video": job.get("video"),
             "queued": job.get("created"), "started": started}
    folder.mkdir(parents=True, exist_ok=True)
    logf = folder / "log.txt"
    error = None
    try:
        with open(logf, "wb") as out:
            out.write(f"$ bash {base['script']} {' '.join(spec['args'])}\n(in {_rel(spec['cwd'])}, started "
                      f"{time.strftime('%Y-%m-%d %H:%M:%S')})\n\n".encode())
            out.flush()
            head = out.tell()
            p = await asyncio.create_subprocess_exec(
                bash, str(spec["script"]), *spec["args"], cwd=str(spec["cwd"]), env=_env(name, vdir),
                stdin=asyncio.subprocess.DEVNULL, stdout=out, stderr=asyncio.subprocess.STDOUT, **_spawn_opts())
            _atomic_json(RUNNING, {**base, "video": job.get("video"), "pid": p.pid, "timeout": spec["timeout"]})
            try:
                while True:
                    try:
                        await asyncio.wait_for(p.wait(), 3)
                        break
                    except asyncio.TimeoutError:
                        pass
                    secs = time.time() - started
                    state = {**base, "state": "running", "seconds": round(secs), "log_tail": _tail(logf, 600)}
                    _atomic_json(folder / "status.json", {**state, "files": []})
                    _video_state(vdir, state)
                    if cancel.exists():
                        error = "stopped by request (cli.py job-stop)"
                        await _kill_tree(p)
                        break
                    if secs > spec["timeout"]:
                        error = f"took longer than {spec['timeout'] / 60:.0f} min and was stopped (raise \"timeout\" if it needs more)"
                        await _kill_tree(p)
                        break
            except asyncio.CancelledError:
                error = STOPPED_MSG
                await _kill_tree(p)
                raise
        if error is None and p.returncode != 0:
            last = _tail(logf, 800, head).strip()
            error = f"the script stopped with exit code {p.returncode}" + (f". Last lines:\n{last}" if last else " (it printed nothing)")
        if error is None:
            bad = []
            for e in spec["expect"]:
                try:
                    st = e.stat()
                    if st.st_size == 0:
                        bad.append(f"{_rel(e)} is empty")
                    elif st.st_mtime < started - 2:
                        bad.append(f"{_rel(e)} was not written by this run (it is older)")
                except OSError:
                    bad.append(f"{_rel(e)} was not made")
            if bad:
                error = "the script finished, but: " + "; ".join(bad[:8])
        if error:
            raise RuntimeError(error)
        return ["log.txt"] + [_rel(e) for e in spec["expect"]]
    except asyncio.CancelledError:
        error = error or STOPPED_MSG
        _atomic_json(folder / "status.json", {**base, "state": "failed", "error": error, "files": ["log.txt"]})
        raise
    except Exception as ex:  # noqa: BLE001 -- recorded below, then re-raised for claude_jobs' own failed status
        error = error or f"{type(ex).__name__}: {ex}"
        raise
    finally:
        fin = time.time()
        entry.update(finished=fin, seconds=round(fin - started, 1), state="failed" if error else "done",
                     **({"error": error[-600:]} if error else {}))
        _history(vdir, entry)
        _video_state(vdir, {**base, "state": entry["state"], "seconds": entry["seconds"],
                            "error": error[-400:] if error else None, "log_tail": _tail(logf, 600)})
        for f in (RUNNING, cancel):
            try:
                f.unlink()
            except FileNotFoundError:
                pass
            except OSError:
                log.warning("could not remove %s", f, exc_info=True)


def record_interrupted(job_file: Path, name: str) -> None:
    """History + video state for a script job the app was killed in the middle of (found at the next start)."""
    try:
        job = json.loads(job_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        job = {}
    vdir = video_dir_of(job.get("video"))
    now = time.time()
    _history(vdir, {"id": name, "kind": "script", "label": str(job.get("label") or Path(str(job.get("script"))).stem)[:80],
                    "script": job.get("script"), "video": job.get("video"), "queued": job.get("created"),
                    "started": job.get("created"), "finished": now, "state": "failed", "error": STOPPED_MSG})
    _video_state(vdir, {"name": name, "label": job.get("label"), "state": "failed", "error": STOPPED_MSG})
    try:
        RUNNING.unlink()
    except OSError:
        pass


def interrupted(folder: Path) -> bool:
    """A script job still in the inbox whose status says "running": the app stopped while it ran (never restarted)."""
    try:
        return json.loads((folder / "status.json").read_text(encoding="utf-8")).get("state") == "running"
    except (OSError, ValueError):
        return False
