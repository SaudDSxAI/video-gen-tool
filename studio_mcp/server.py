"""
Studio MCP server (rewritten 2 Dec 2026): the same project tools as cli.py, as MCP tools, for chats that run in the
Claude desktop app on this Mac (Settings > Developer > claude_desktop_config.json, server "studio").
Every tool runs cli.py, so chats with and without this server behave exactly the same. Results are cli.py's JSON.
The old "wait_for_command" loop is retired (Saud gives all instructions in the chat since 15 Nov 2026);
the old file is in _to_delete/2026-12-02_old_packages/server_old_wait_loop.py.
"""
import json
import subprocess
import sys
from pathlib import Path

from mcp.server.fastmcp import FastMCP

CLI = Path(__file__).resolve().parent / "cli.py"
mcp = FastMCP("studio")


def _cli(*args: str) -> dict:
    r = subprocess.run([sys.executable, str(CLI), *args], capture_output=True, text=True, timeout=120)
    out = r.stdout.strip()
    try:
        return json.loads(out)
    except ValueError:
        return {"ok": r.returncode == 0, "output": out[-2000:], "error": r.stderr.strip()[-1000:] or None}


@mcp.tool()
def doctor() -> dict:
    """STEP 0 before any video work: is the app running, do keys/tools/disk work? Gives the start command if the app is off."""
    return _cli("doctor")


@mcp.tool()
def list_videos(channel: str = "") -> dict:
    """All video projects (path, channel, stage). channel: Easy Go | Saud Ahmad | LearnDigit | General, or empty for all."""
    return _cli("list", *([channel] if channel else []))


@mcp.tool()
def video_info(video: str) -> dict:
    """One project: stage, approvals, settings, files, Saud's uploads, renders, undo points. video = path inside videos/."""
    return _cli("info", video)


@mcp.tool()
def new_video(title: str, channel: str) -> dict:
    """Make a new video project. Ask Saud the channel first (Easy Go, Saud Ahmad, LearnDigit or General)."""
    return _cli("new", title, "--channel", channel)


@mcp.tool()
def set_stage(video: str, stage: str) -> dict:
    """topic | research | script | visuals | voice | build | review | final | done"""
    return _cli("stage", video, stage)


@mcp.tool()
def save_script(video: str, file: str) -> dict:
    """Save a script file as the next version (script/vNN.md)."""
    return _cli("script", video, file)


@mcp.tool()
def approve(video: str, what: str, note: str = "") -> dict:
    """Record Saud's OK: script | visuals | voice | final. Only after he clearly said yes."""
    return _cli("approve", video, what, *([note] if note else []))


@mcp.tool()
def snapshot(video: str, note: str = "") -> dict:
    """Make an undo point."""
    return _cli("snapshot", video, *([note] if note else []))


@mcp.tool()
def history(video: str) -> dict:
    """List undo points."""
    return _cli("history", video)


@mcp.tool()
def restore(video: str, snapshot_id: str) -> dict:
    """Go back to an undo point (an undo point of the current state is made first)."""
    return _cli("restore", video, snapshot_id)


@mcp.tool()
def checkout(video: str) -> dict:
    """Copies of scenes/map/timeline.json to edit. Never edit the live edit/*.json files."""
    return _cli("checkout", video)


@mcp.tool()
def commit(video: str, note: str) -> dict:
    """Save the edited copies (refuses if Saud changed the same file; keeps his clips with their scenes)."""
    return _cli("commit", video, note)


@mcp.tool()
def render_scenes(video: str, scene_ids: list[str]) -> dict:
    """Render these scenes on the Mac through the app and rebuild the preview."""
    return _cli("render", video, *scene_ids)


@mcp.tool()
def final_render(video: str) -> dict:
    """Full-quality final render on the Mac through the app."""
    return _cli("final", video)


@mcp.tool()
def render_status(video: str) -> dict:
    """State of scene renders, preview and final render."""
    return _cli("status", video)


@mcp.tool()
def add_change_note(video: str, text: str) -> dict:
    """One line under "Latest changes" on the Studio page."""
    return _cli("change", video, text)


if __name__ == "__main__":
    mcp.run()
