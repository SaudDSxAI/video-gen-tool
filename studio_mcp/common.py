"""Shared helpers for the studio MCP server and its render runner (standard library only)."""
import json
import os
import stat
import tempfile
import time
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
VIDEOS = PROJECT / "videos"
STUDIO = PROJECT / "studio"            # the Remotion project
QUEUE = PROJECT / "edit_queue"         # commands typed in the app (one JSON file each)
MEMORY = STUDIO / "claude_memory"


class UnreadableFile(RuntimeError):
    """A JSON file exists but cannot be read/parsed. Callers must NOT write over it (that is how video.json etc.
    used to be wiped): stop and report instead."""


def read(p: Path, default=None, retries: int = 4):
    """JSON file -> data. Missing file -> `default`. A file that exists but can't be read or parsed (e.g. caught
    half-written by another program) is retried briefly, then raises UnreadableFile -- never returns `default`
    for it, so a read-modify-write caller can't replace a real file with almost nothing."""
    p = Path(p)
    last: Exception | None = None
    for i in range(max(1, retries)):
        try:
            text = p.read_text(encoding="utf-8-sig")
        except FileNotFoundError:
            return default
        except OSError as ex:
            last = ex
        else:
            try:
                return json.loads(text)
            except ValueError as ex:
                last = ex
        if i < retries - 1:
            time.sleep(0.25)
    raise UnreadableFile(f"{p} exists but could not be read as JSON ({last}). Nothing was changed; fix the file or "
                         f"restore it from edit/history (cli.py history / restore) before trying again.")


def peek(p: Path, default=None):
    """Display-only read (status, lists, health): any problem -> `default`. Never use its result to write a file."""
    try:
        return read(p, default, retries=2)
    except UnreadableFile:
        return default


def write(p: Path, data) -> None:
    """Atomic JSON write: unique temp file in the same folder, then os.replace (readers never see half a file)."""
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=p.parent, prefix=f".{p.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(data, indent=2))
            fh.flush()
            os.fsync(fh.fileno())
        try:
            if p.exists():
                os.chmod(tmp, stat.S_IMODE(p.stat().st_mode))   # mkstemp makes 0600; keep the old file's mode
            else:
                os.chmod(tmp, 0o644)
        except OSError:
            pass
        os.replace(tmp, p)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def video_dir(video: str) -> Path:
    """`video` is the path inside videos/, e.g. 'LearnDigit/018_how-interrupts-work'."""
    root = VIDEOS.resolve()
    p = (root / video).resolve()
    if root not in p.parents or not (p / "video.json").exists():
        raise ValueError(f"No video folder at videos/{video}")
    return p


def edit_dir(video: str) -> Path:
    return video_dir(video) / "edit"


def scenes_cfg(video: str) -> dict:
    return read(edit_dir(video) / "scenes.json", {}) or {}


def renders(video: str) -> dict:
    return peek(edit_dir(video) / "renders.json", {}) or {}


def set_render(video: str, scene_id: str, **data) -> None:
    f = edit_dir(video) / "renders.json"
    r = read(f, {}) or {}
    r[scene_id] = {**r.get(scene_id, {}), **data, "at": time.time()}
    write(f, r)


_LIB = None


def library():
    """backend/app/services/video_library.py (standard library only; shared with the app and tools/video.py)."""
    global _LIB
    if _LIB is None:
        import importlib.util
        import sys
        if "video_library" in sys.modules:
            _LIB = sys.modules["video_library"]
        else:
            spec = importlib.util.spec_from_file_location("video_library", PROJECT / "backend" / "app" / "services" / "video_library.py")
            _LIB = importlib.util.module_from_spec(spec)
            sys.modules["video_library"] = _LIB
            spec.loader.exec_module(_LIB)
    return _LIB


def request_id() -> str:
    """Render request file name: unique even for two requests in the same second (same format as the backend)."""
    import secrets
    from datetime import datetime
    return datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(3)


def queue_scenes(video: str, ids: list[str]) -> dict:
    """Ask the app to render these scenes (+ rejoin the preview). Checked first (validate.check); scenes already
    WAITING in the queue for this video are not queued twice (the render reads scenes.json when it starts, so the
    waiting request already renders the newest version). Used by `render`, by `commit` and by the app's resync step."""
    from validate import check
    rel = video_dir(video).relative_to(VIDEOS.resolve()).as_posix()
    ids = list(dict.fromkeys(i for i in ids if i))
    if not ids:
        return {"ok": True, "queued": []}
    chk = check(rel, scene_ids=ids)
    if not chk["ok"]:
        return {"ok": False, "queued": [], "error": "not rendered -- fix these first", **chk}
    rq = QUEUE / "render_requests"
    rq.mkdir(parents=True, exist_ok=True)
    waiting: set[str] = set()
    for f in rq.glob("*.json"):
        j = peek(f, {}) or {}
        if j.get("scenes") and str(j.get("video") or "").strip("/") == rel:
            waiting.update(j["scenes"])
    todo = [i for i in ids if i not in waiting]
    for sid in todo:
        set_render(rel, sid, state="queued", error=None)
    if todo:
        write(rq / f"{request_id()}.json", {"video": rel, "scenes": todo, "scale": 0.5, "created": time.time()})
    out = {"ok": True, "queued": todo}
    if len(todo) < len(ids):
        out["already_waiting"] = [i for i in ids if i in waiting]
    return out


def run_with_progress(cmd: list[str], cwd, log_path: Path, status_file: Path, label: str, timeout: float,
                      extra: dict | None = None) -> int:
    """Run a Remotion render (directly or through render.sh) and keep `status_file` showing REAL progress: Remotion's
    "Rendered N/M" / "Encoded N/M" lines become "<label> 42%" with "progress" 0..1, at most once a second. Every other
    line goes to log_path. Stops the whole run after `timeout` seconds. Returns the exit code (-9 on timeout)."""
    import re
    import subprocess
    import threading
    timed_out = threading.Event()
    last = 0.0

    def kill_tree(p) -> None:
        """npx starts node, node starts Chrome: killing only npx left them running with stdout open, so the read loop
        below never ended and the timeout did nothing. Stop the whole group."""
        timed_out.set()
        try:
            if os.name == "posix":
                import signal
                os.killpg(p.pid, signal.SIGKILL)
            else:
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], capture_output=True)
        except (OSError, ProcessLookupError):
            pass
        try:
            p.kill()
        except OSError:
            pass

    with open(log_path, "w", encoding="utf-8") as log:
        p = subprocess.Popen(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
                             encoding="utf-8", errors="replace", **({"start_new_session": True} if os.name == "posix" else {}))
        dog = threading.Timer(timeout, lambda: kill_tree(p))
        dog.daemon = True
        dog.start()
        try:
            for line in p.stdout or []:
                m = re.search(r"(Rendered|Encoded) (\d+)/(\d+)", line)
                if m:
                    frac = int(m.group(2)) / max(1, int(m.group(3)))
                    prog = frac * 0.9 if m.group(1) == "Rendered" else 0.9 + frac * 0.1
                    if time.time() - last > 1.0:
                        last = time.time()
                        write(status_file, {**(extra or {}), "state": "rendering", "step": f"{label} {int(prog * 100)}%",
                                            "progress": round(prog, 3), "at": time.time()})
                    continue
                log.write(line)
            p.wait()
        finally:
            dog.cancel()
    return -9 if timed_out.is_set() else p.returncode


def heartbeat(video: str | None, state: str) -> None:
    write(QUEUE / "_listening.json", {"at": time.time(), "video": video, "state": state})
