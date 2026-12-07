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
PROJECT = CLI.parents[1]
mcp = FastMCP("studio")


def _cli(*args: str, timeout: int = 180) -> dict:
    """Run cli.py from the project folder (relative paths mean the same as in a chat without MCP). stdin is closed so
    a stray prompt can never hang the MCP server; stderr comes back on failure."""
    try:
        r = subprocess.run([sys.executable, str(CLI), *args], capture_output=True, text=True, encoding="utf-8",
                           errors="replace", cwd=str(PROJECT), stdin=subprocess.DEVNULL, timeout=timeout)
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": f"cli.py {args[0] if args else ''} did not finish within {timeout} s (stopped)."}
    out = r.stdout.strip()
    err = r.stderr.strip()[-1500:] or None
    try:
        res = json.loads(out)
    except ValueError:
        return {"ok": r.returncode == 0, "output": out[-2000:], "error": err if r.returncode else None,
                **({"stderr": err} if err and not r.returncode else {})}
    if r.returncode and isinstance(res, dict) and err:
        res.setdefault("stderr", err)
    return res if isinstance(res, dict) else {"ok": r.returncode == 0, "result": res}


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
def commit(video: str, note: str, no_render: bool = False) -> dict:
    """Save the edited copies (refuses if Saud changed the same file; keeps his clips with their scenes). Then, by
    itself: the video goes on the Studio's main track, remotion.audio becomes separate Voice / Music / Effects tracks,
    scenes follow the voice, and the changed scenes are rendered (no_render=True skips the render)."""
    return _cli("commit", video, note, *(["--no-render"] if no_render else []))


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


@mcp.tool()
def init_project(video: str) -> dict:
    """Add the project fields/files (stage, approvals, settings, research.md, visual_plan.md) to an older video. Never overwrites."""
    return _cli("init", video)


@mcp.tool()
def build_tracks(video: str) -> dict:
    """Studio timeline the editable way: live render (frame strip) + separate Voice / Music / Effects tracks
    (needs scenes.json remotion.audio). Run after every new build. Refused if your open checkout has uncommitted
    timeline.json edits (commit first)."""
    return _cli("tracks", video, timeout=600)


@mcp.tool()
def sync_sfx(video: str) -> dict:
    """Refresh scenes.json's sfx entries from the composition's own exported CUES/SFX (if it has them). Run before
    build_tracks; a final render does this by itself."""
    return _cli("syncsfx", video, timeout=300)


@mcp.tool()
def make_voice(video: str, public: str = "", script: str = "", words: bool = True) -> dict:
    """THE voice step (RULES section 5): one chained ElevenLabs line per sentence, edge-silence trim, channel atempo,
    fixed gaps -> studio/public/<public>/voice.wav + plan.json (TOTAL, voice_end, clips, tokens), then resync.
    Safe to call again (finished parts are reused). If it says waiting, call it again."""
    return _cli("voice", video, *(["--public", public] if public else []), *(["--script", script] if script else []),
                *([] if words else ["--no-words"]), "--wait", "420", timeout=1000)


@mcp.tool()
def resync(video: str) -> dict:
    """Scenes (voice_from), last scene end (= plan.json TOTAL), sfx cues and Studio tracks follow the current voice."""
    return _cli("resync", video, timeout=900)


@mcp.tool()
def check_render(video: str, final: bool = False) -> dict:
    """What would stop a render, in plain words (plan.json TOTAL/voice_end, voice longer than video, scenes, files)."""
    return _cli("check", video, *(["--final"] if final else []))


@mcp.tool()
def check_all_videos() -> dict:
    """Every video: what it has on disk (render.sh, scenes, timeline, finished files), whether a final render and the
    Studio can work, stage marked vs what the files show, and each gap with the ONE command that fixes it."""
    return _cli("check", "--all", timeout=600)


@mcp.tool()
def make_render_sh(video: str, entry: str = "", comp: str = "") -> dict:
    """Make the video's render.sh from tools/render_template.sh (never replaces one). commit and final do it by themselves."""
    return _cli("render-sh", video, *(["--entry", entry] if entry else []), *(["--comp", comp] if comp else []))


@mcp.tool()
def progress_steps(video: str) -> dict:
    """Start the live progress list on the Studio page (idea, facts, script, style, voice, scenes, sound, final)."""
    return _cli("steps", video)


@mcp.tool()
def progress_step(video: str, step_id: str, state: str, note: str = "", files: list[str] | None = None) -> dict:
    """Update one progress step. state: waiting | working | done | needs_you | failed. files: paths (inside the project
    or absolute) of what you made -- stills, samples, script -- shown on the Studio page at once."""
    return _cli("step", video, step_id, state, *([note] if note else []), *(["--file", *files] if files else []))


@mcp.tool()
def sound_waves(video: str) -> dict:
    """Sound waves of the audio clips in edit/timeline.json, written to edit/layers.json for the Studio page."""
    return _cli("waves", video, timeout=300)


@mcp.tool()
def run_script(video: str, script: str, args: list[str] | None = None, expect: list[str] | None = None,
               label: str = "", timeout: int = 0, cwd: str = "", wait: int = 540) -> dict:
    """Run a shell script (.sh inside the project, e.g. a video's 3d/render_*.sh) on the Mac THROUGH THE APP's job
    queue (audit H: never blender_helper, never a loose nohup). video = path inside videos/ or "none".
    expect = files the script must make (checked: exist, not empty, newer than the start). Waits up to `wait` s;
    if still running, call job_status(video, name) later. Saud sees it on Home / Studio while it runs."""
    a = ["run-script", video, script]
    for f in expect or []:
        a += ["--expect", f]
    if label:
        a += ["--label", label]
    if timeout:
        a += ["--timeout", str(timeout)]
    if cwd:
        a += ["--cwd", cwd]
    a += ["--wait", str(max(0, min(wait, 900)))]
    if args:
        a += ["--", *args]
    return _cli(*a, timeout=max(60, min(wait, 900)) + 60)


@mcp.tool()
def job_status(video: str, name: str) -> dict:
    """One job of the app's queue (script, voice, image, 3D): waiting / running (seconds, log tail) / done / failed."""
    return _cli("job", video, name)


@mcp.tool()
def list_jobs() -> dict:
    """The app's whole job queue: waiting, running, failed in the last day, and the last 10 finished."""
    return _cli("jobs")


@mcp.tool()
def stop_job(name: str) -> dict:
    """Stop a waiting or running script job of the app's queue (the app kills it within a few seconds)."""
    return _cli("job-stop", name)


if __name__ == "__main__":
    mcp.run()
