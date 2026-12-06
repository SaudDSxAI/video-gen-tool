"""
Animated video engine (Remotion).

Remotion draws the pictures with slow motion, smooth transitions and animated word-by-word captions
(see the `remotion/` folder at the project root) and writes a SILENT video. video_render then adds the
voice and music with ffmpeg. If Remotion is not installed, or a render fails, the classic ffmpeg render
is used instead, so a video is always made.
"""
import json
import logging
import os
import re
import shutil
import subprocess
import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

log = logging.getLogger("remotion_render")

PROJECT_ROOT = Path(__file__).resolve().parents[3]
REMOTION_DIR = Path(os.environ.get("REMOTION_DIR") or PROJECT_ROOT / "remotion")
RENDER_TIME_LIMIT = 20 * 60          # seconds; a render that takes longer is stopped
ACCENT = "#ffd400"                    # colour of the word being spoken
TRANSITION_FRAMES = 14                # about half a second of soft overlap between two pictures
SIGNATURE = os.environ.get("SIGNATURE_COLOR", "#ffb300")   # the channel colour (progress bar); empty = no bar


class RemotionError(Exception):
    """The animated render failed. The caller falls back to the classic render."""


@dataclass
class AnimationSpec:
    words: list = field(default_factory=list)     # captions.Word objects (word, start, end); empty = no captions
    captions: bool = False
    accent: str = ACCENT
    transition: str = "fade"                      # "fade" (calm, default) or "mix" (fades and slides)
    bar: str = field(default_factory=lambda: SIGNATURE)   # progress-bar colour; empty = none
    drawing: bool = False                         # draw each picture with a pen first (strokes from sketch.py)


@dataclass
class SceneFiles:
    image: Path                  # the picture, as a .jpg inside the public folder
    bg: Path | None              # blurred background (None for tall pictures)
    seconds: float
    ratio: float
    draw: Path | None = None     # pen strokes (JSON) for the drawing effect
    clip: Path | None = None     # AI video clip for this moment (plays instead of the picture)
    clip_seconds: float | None = None
    motion: dict | None = None   # depth + life: layer files (names in the public folder), colours, particles (see motion.py)


_LIVE: set = set()   # renders running right now (render_silent runs in a worker thread, which a task cancel can't stop)


def stop_all() -> None:
    """Called when the app shuts down (e.g. uvicorn --reload): stop every running render instead of orphaning it."""
    for p in list(_LIVE):
        _kill_tree(p)


def _kill_tree(proc: subprocess.Popen, grace: float = 5.0) -> None:
    """Stop the render and its children (headless Chrome, ffmpeg): on macOS/Linux the render runs in its own process
    group (start_new_session), so SIGTERM the group, then SIGKILL whatever is left. Elsewhere: plain kill."""
    if os.name != "posix":
        if proc.poll() is None:
            proc.kill()
        return
    import signal
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError):
        pass
    try:
        proc.wait(timeout=grace)
    except subprocess.TimeoutExpired:
        pass
    try:
        os.killpg(proc.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def _binary() -> Path:
    return REMOTION_DIR / "node_modules" / ".bin" / ("remotion.cmd" if os.name == "nt" else "remotion")


def available() -> bool:
    """True when node is installed and `npm install` was done in the remotion folder."""
    if os.environ.get("EASYGO_ANIMATED", "1") == "0":
        return False
    return bool(shutil.which("node")) and _binary().exists() and (REMOTION_DIR / "src" / "index.ts").exists()


def status() -> dict:
    ok = available()
    if ok:
        why = "Ready"
    elif os.environ.get("EASYGO_ANIMATED", "1") == "0":
        why = "Switched off (EASYGO_ANIMATED=0)"
    elif not shutil.which("node"):
        why = "Node.js is not installed"
    else:
        why = "Not installed yet: run ./start.sh once (it runs npm install in the remotion folder)"
    return {"available": ok, "detail": why}


def props_for(scenes: list[SceneFiles], animation: AnimationSpec, total: float) -> dict:
    words = []
    if animation.captions:
        for w in animation.words:
            text = str(getattr(w, "word", "")).strip()
            if text:
                words.append({"text": text, "start": round(float(w.start), 3), "end": round(float(w.end), 3)})
    return {
        "scenes": [{"src": s.image.name, "seconds": round(s.seconds, 3), "ratio": round(s.ratio, 4),
                    **({"bg": s.bg.name} if s.bg else {}), **({"draw": s.draw.name} if s.draw else {}),
                    **({"clip": s.clip.name, "clipSeconds": round(s.clip_seconds or 5, 3)} if s.clip else {}),
                    **({"motion": s.motion} if s.motion else {})} for s in scenes],
        "words": words, "captions": bool(animation.captions and words), "totalSeconds": round(total, 3),
        "accent": animation.accent, "transition": animation.transition if animation.transition in ("mix", "fade") else "fade",
        "bar": animation.bar or "",
        "transitionFrames": TRANSITION_FRAMES,
    }


def render_silent(
    scenes: list[SceneFiles], animation: AnimationSpec, total: float, public_dir: Path, out_path: Path,
    progress: Callable[[int, str], None] | None = None,
) -> Path:
    """Renders the animated picture track (no sound) to out_path. `public_dir` holds the scene files."""
    if not available():
        raise RemotionError("The animated engine is not installed.")
    props_path = public_dir / "props.json"
    props_path.write_text(json.dumps(props_for(scenes, animation, total)), encoding="utf-8")
    cmd = [str(_binary()), "render", "src/index.ts", "Main", str(out_path), f"--props={props_path}",
           f"--public-dir={public_dir}", "--muted", "--jpeg-quality=88", "--log=warn"]
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    if os.environ.get("REMOTION_CONCURRENCY"):
        cmd.append(f"--concurrency={os.environ['REMOTION_CONCURRENCY']}")
    env = {**os.environ, "REMOTION_TELEMETRY": "0", "NO_COLOR": "1", "CI": "1"}
    proc = subprocess.Popen(cmd, cwd=str(REMOTION_DIR), stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, env=env,
                            **({"start_new_session": True} if os.name == "posix" else {}))
    _LIVE.add(proc)
    watchdog = threading.Timer(RENDER_TIME_LIMIT, lambda: _kill_tree(proc))
    watchdog.daemon = True
    watchdog.start()
    tail: list[str] = []
    best = 10
    try:
        assert proc.stdout is not None
        buffer = b""
        while True:
            chunk = proc.stdout.read1(4096) if hasattr(proc.stdout, "read1") else proc.stdout.read(4096)
            if not chunk:
                break
            buffer += chunk
            *lines, buffer = re.split(rb"[\r\n]+", buffer)
            for raw in lines:
                line = raw.decode(errors="ignore").strip()
                if not line:
                    continue
                m = re.search(r"Rendered (\d+)/(\d+)", line) or re.search(r"Encoded (\d+)/(\d+)", line)
                if m and progress:
                    done, count = int(m.group(1)), max(int(m.group(2)), 1)
                    # drawing the frames is 10-75%, encoding them 75-85%; the bar only ever moves forward
                    base, span = (10, 65) if line.startswith("Rendered") or "Rendered" in line else (75, 10)
                    best = max(best, base + int(span * min(done / count, 1.0)))
                    progress(best, "Animating the video")
                else:
                    tail = (tail + [line])[-8:]
        code = proc.wait()
    finally:
        watchdog.cancel()
        _LIVE.discard(proc)
        if proc.poll() is None:
            _kill_tree(proc)
    if code != 0 or not out_path.exists():
        raise RemotionError("The animated render failed: " + " | ".join(tail[-4:]))
    return out_path
