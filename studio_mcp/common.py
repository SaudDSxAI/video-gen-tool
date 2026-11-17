"""Shared helpers for the studio MCP server and its render runner (standard library only)."""
import json
import time
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
VIDEOS = PROJECT / "videos"
STUDIO = PROJECT / "studio"            # the Remotion project
QUEUE = PROJECT / "edit_queue"         # commands typed in the app (one JSON file each)
MEMORY = STUDIO / "claude_memory"


def read(p: Path, default=None):
    try:
        return json.loads(Path(p).read_text())
    except Exception:  # noqa: BLE001
        return default


def write(p: Path, data) -> None:
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_name(p.name + ".tmp")
    tmp.write_text(json.dumps(data, indent=2))
    tmp.replace(p)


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
    return read(edit_dir(video) / "renders.json", {}) or {}


def set_render(video: str, scene_id: str, **data) -> None:
    f = edit_dir(video) / "renders.json"
    r = read(f, {}) or {}
    r[scene_id] = {**r.get(scene_id, {}), **data, "at": time.time()}
    write(f, r)


def heartbeat(video: str | None, state: str) -> None:
    write(QUEUE / "_listening.json", {"at": time.time(), "video": video, "state": state})
