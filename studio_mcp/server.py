"""
Studio MCP server: connects ONE Claude session to the app's scene editor.

The session starts with start_session(video), then loops:
    wait_for_command()  -> do the change -> render_scenes([...]) -> reply(id, ...) -> wait_for_command() ...
While wait_for_command is waiting, Claude is not working, so nothing is spent.
Run by the Claude desktop app (Settings > Developer > claude_desktop_config.json, server "studio").
"""
import json
import subprocess
import sys
import time
from pathlib import Path

from mcp.server.fastmcp import FastMCP

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import MEMORY, PROJECT, QUEUE, edit_dir, heartbeat, read, renders, scenes_cfg, video_dir, write  # noqa: E402

mcp = FastMCP("studio")
STATE = {"video": None}


def _cmd_file(cid: str) -> Path:
    return QUEUE / f"{Path(cid).name}.json"


def _rel(p: Path) -> str:
    return str(p.relative_to((PROJECT / "videos").resolve()))


@mcp.tool()
def start_session(video: str) -> dict:
    """Start editing one video. `video` is its path inside videos/, e.g. "LearnDigit/018_how-interrupts-work".
    Returns where the rules, plan and scenes are. Read the rules files ONCE now, then call wait_for_command."""
    d = video_dir(video)
    STATE["video"] = video
    heartbeat(video, "starting")
    m = read(d / "video.json", {}) or {}
    channel = m.get("channel") or d.parent.name
    ch_file = {"Easy Go": "CHANNEL_EASY_GO.md", "Saud Ahmad": "CHANNEL_SAUD_AHMAD.md", "LearnDigit": "CHANNEL_LEARNDIGIT.md"}.get(channel)
    cfg = scenes_cfg(video)
    return {
        "video": video, "title": m.get("title"), "channel": channel,
        "read_once": [str(MEMORY / "RULES_ALL_CHANNELS.md"), str(MEMORY / ch_file) if ch_file else None,
                      str(MEMORY / "LESSONS_LEARNED.md"), str(d / "plan.md")],
        "scenes_file": str(edit_dir(video) / "scenes.json"),
        "remotion": cfg.get("remotion"),
        "scenes": [{k: s.get(k) for k in ("id", "title", "from", "to", "voice")} for s in cfg.get("scenes", [])],
        "pending_commands": len(_pending(video)),
    }


def _pending(video: str | None) -> list[Path]:
    if not QUEUE.exists():
        return []
    out = []
    for f in sorted(QUEUE.glob("*.json")):
        if f.name.startswith("_"):
            continue
        c = read(f)
        if c and c.get("status") == "pending" and (video is None or c.get("video") == video):
            out.append(f)
    return out


@mcp.tool()
def wait_for_command(timeout_s: int = 240) -> dict:
    """Wait (without using tokens) until Saud types a command in the app for this video.
    Returns {"command": {...}} or {"command": null} after timeout_s; then simply call it again."""
    video = STATE["video"]
    end = time.time() + max(5, min(timeout_s, 3000))
    last_hb = 0.0
    while time.time() < end:
        if time.time() - last_hb > 5:
            heartbeat(video, "listening"); last_hb = time.time()
        p = _pending(video)
        if p:
            c = read(p[0])
            c["status"] = "working"
            c.setdefault("updates", []).append({"at": time.time(), "text": "Claude picked this up."})
            write(p[0], c)
            heartbeat(video, "working")
            sc = next((s for s in scenes_cfg(c["video"]).get("scenes", []) if s["id"] == c.get("scene")), None)
            return {"command": c, "scene": sc}
        time.sleep(1)
    return {"command": None}


@mcp.tool()
def reply(command_id: str, message: str, status: str = "done") -> dict:
    """Show a message to Saud under his command. status: "working" (progress note), "done", "failed",
    or "question" (you need his answer; he replies with a new command)."""
    f = _cmd_file(command_id)
    c = read(f)
    if not c:
        return {"error": "no such command"}
    c.setdefault("updates", []).append({"at": time.time(), "text": message})
    c["status"] = status
    write(f, c)
    heartbeat(STATE["video"], "working" if status == "working" else "listening")
    return {"ok": True, "status": status}


@mcp.tool()
def set_scenes(video: str, scenes: list[dict], remotion: dict | None = None) -> dict:
    """Write edit/scenes.json. Each scene: {"id": "s01", "title": "...", "from": <first frame>, "to": <last frame>,
    "voice": "spoken text", "notes": "..."}. remotion: {"entry","comp","fps","width","height"} (kept if omitted)."""
    f = edit_dir(video) / "scenes.json"
    cfg = read(f, {}) or {}
    if remotion:
        cfg["remotion"] = remotion
    cfg["scenes"] = scenes
    write(f, cfg)
    return {"ok": True, "scenes": len(scenes)}


@mcp.tool()
def render_scenes(video: str, scene_ids: list[str], scale: float = 0.5) -> dict:
    """Render only these scenes on this Mac (Remotion frame ranges, preview size by default),
    then join all clips into edit/preview.mp4 so the app shows the change. Runs in the background;
    check with render_status."""
    cfg = scenes_cfg(video)
    if not cfg.get("remotion"):
        return {"error": "edit/scenes.json has no remotion settings"}
    from common import set_render
    for sid in scene_ids:
        set_render(video, sid, state="queued")
    log = edit_dir(video) / "logs"
    log.mkdir(parents=True, exist_ok=True)
    subprocess.Popen([sys.executable, str(Path(__file__).with_name("render_runner.py")), video, *scene_ids, "--scale", str(scale)],
                     cwd=str(Path(__file__).parent), stdout=open(log / "runner.log", "a"), stderr=subprocess.STDOUT,
                     start_new_session=True)
    return {"started": scene_ids}


@mcp.tool()
def render_status(video: str) -> dict:
    """State of every scene render (queued / rendering / done / failed) and of the joined preview."""
    return {"scenes": renders(video), "preview": read(edit_dir(video) / "preview_status.json")}


if __name__ == "__main__":
    mcp.run()
