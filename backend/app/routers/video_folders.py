"""
Video folders: the project's `videos/` folder, one folder per video (and per playlist).
This is where every render, script, thumbnail and asset lives (see services/video_library.py).
The files themselves are served by the /video-files mount in main.py.
"""
import asyncio
import logging
import shutil
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.deps import get_current_user
from app.models.user import User
from app.services import video_library as lib

router = APIRouter(prefix="/video-folders", tags=["video-folders"])
FILES_BASE = "/video-files"


@router.get("")
async def list_folders(user: User = Depends(get_current_user)):
    """All playlists (with their videos in order) and all standalone videos."""
    data = await asyncio.to_thread(lib.library)
    data["files_base"] = FILES_BASE
    data.pop("root", None)
    return data


def _system() -> dict:
    """Plain-words health for the Home page, from the report app_health writes every 15 s (the same one
    `cli.py doctor` reads) plus Claude's queue heartbeat. Each problem says what will not work."""
    import json
    q = lib.PROJECT_ROOT / "edit_queue"
    try:
        h = json.loads((q / "_app_health.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        h = {}
    problems: list[dict] = []

    def bad(text: str, fix: str, level: str = "error") -> None:
        problems.append({"level": level, "text": text, "fix": fix})

    if not h or time.time() - (h.get("at") or 0) > 90:
        bad("The health report is old or missing.", "Restart the app with start.sh.", "warning")
    tools = h.get("tools") or {}
    if h and not (tools.get("ffmpeg") and tools.get("ffprobe")):
        bad("ffmpeg is not installed.", "Install it (brew install ffmpeg). Voice, previews and exports need it.")
    if h and not (tools.get("node") and tools.get("npx")):
        bad("Node.js is not installed.", "Install Node (brew install node). Renders need it.")
    if h and not h.get("remotion_installed"):
        bad("Remotion is not installed in studio/.", "Run npm install inside the studio folder. Renders need it.")
    keys = h.get("keys_present") or {}
    checked = h.get("keys_checked") or {}
    if h and not keys.get("elevenlabs"):
        bad("No ElevenLabs key.", "Add ELEVENLABS_API_KEY to backend/.env. The voice can't be made without it.")
    elif (checked.get("elevenlabs") or {}).get("ok") is False:
        bad(f"ElevenLabs refused the key ({checked['elevenlabs'].get('error')}).", "Check the key in backend/.env.")
    if h and not keys.get("openai"):
        bad("No OpenAI key.", "Add OPENAI_API_KEY to backend/.env. Word timings for captions need it.", "warning")
    elif (checked.get("openai") or {}).get("ok") is False:
        bad(f"OpenAI refused the key ({checked['openai'].get('error')}).", "Check the key in backend/.env.", "warning")
    if str(h.get("started_by", "")).startswith("editor:"):
        bad("The app was started inside a code editor.", "Renders crash there. Start it from Terminal or Start Video App.command.")
    if h and (h.get("disk_free_gb") or 99) < 5:
        bad(f"Only {h.get('disk_free_gb')} GB of disk space left.", "Free some space: renders need several GB.")
    # background failures (audit G1): the loops keep going after an error, so say here that something did not work
    from app.services import problems as P
    for p in P.recent(12)[:3]:
        when = time.strftime("%H:%M", time.localtime(p.get("last") or 0))
        times = f", {p['count']} times" if (p.get("count") or 1) > 1 else ""
        bad(f"Something failed in the background ({p.get('where')}{times}, last at {when}): {p.get('text')}"
            + (f" — {p['error']}" if p.get("error") else ""),
            "Details are in logs/backend.log. If it keeps coming back, ask Claude to look at it.", "warning")
    # the app's one job queue (audit H): a failed or stuck script / voice / picture job shows here, and the script
    # running now shows under the list, so nothing runs on this computer that the app does not show
    running = None
    try:
        jq = lib.job_queue()
        for j in jq["failed"][-3:]:
            when = time.strftime("%H:%M", time.localtime(j.get("finished") or 0))
            bad(f"A job failed at {when}: {j.get('label') or j.get('script') or j.get('id')}"
                + (f" ({j['video']})" if j.get("video") else "") + f" — {str(j.get('error') or '?')[:200]}",
                "Ask Claude to look at it (cli.py jobs). Running it again clears this.", "warning")
        r = jq["running"]
        if r:
            running = {"name": r.get("name"), "label": r.get("label"), "video": r.get("video"), "seconds": r.get("running_s")}
            if r.get("running_s", 0) > float(r.get("timeout") or 3600) + 600:
                bad(f"The job \"{r.get('label')}\" has run for {r['running_s'] // 60} min, past its time limit.",
                    "It is probably stuck: ask Claude to stop it (cli.py job-stop).", "warning")
    except Exception:  # noqa: BLE001 -- the health report above still stands
        logging.getLogger("video_folders").warning("could not read the job queue", exc_info=True)
    try:
        hb = json.loads((q / "_listening.json").read_text(encoding="utf-8"))
        claude = time.time() - (hb.get("at") or 0) < 25
    except (OSError, ValueError):
        claude = False
    return {"ok": not any(p["level"] == "error" for p in problems), "problems": problems, "claude_listening": claude,
            "queue": {k: h.get(k, 0) for k in ("jobs_waiting", "renders_waiting", "rendering")}, "script_running": running}


@router.get("/system")
async def system(user: User = Depends(get_current_user)):
    return await asyncio.to_thread(_system)


def _stamp() -> str:
    """A cheap "did anything change?" mark for the video lists: newest change time of every video's video.json and of
    its status files (progress steps, render states, final render), plus how many there are. The pages ask every 2 s
    and reload the full list only when it changes -- so a video Claude starts or changes shows at once."""
    return lib.library_stamp()     # also sees files copied into a folder by hand (the folder's own change time)


@router.get("/stamp")
async def stamp(user: User = Depends(get_current_user)):
    return {"stamp": await asyncio.to_thread(_stamp)}


@router.delete("/item")
async def delete_folder(path: str, user: User = Depends(get_current_user)):
    """'Delete' a video project. Not a hard delete: the folder is moved into videos/_deleted/<Channel>/
    (same trick used for the old-projects archive) so it disappears from the app immediately, but nothing
    is actually destroyed -- Saud can recover it from there, or empty that folder himself once he's sure."""
    try:
        p = await asyncio.to_thread(lib.safe_path, path)
    except PermissionError:
        raise HTTPException(400, "That path is outside the videos folder.")
    if not p.is_dir() or not (p / lib.MANIFEST).exists():
        raise HTTPException(400, "That is not a video project folder.")

    def do_move() -> str:
        root = lib.videos_root()
        rel_parent = p.parent.relative_to(root)
        trash = root / "_deleted" / rel_parent if str(rel_parent) != "." else root / "_deleted"
        trash.mkdir(parents=True, exist_ok=True)
        dest = trash / p.name
        if dest.exists():
            dest = trash / f"{p.name}__{int(time.time())}"
        shutil.move(str(p), str(dest))
        return dest.relative_to(root).as_posix()

    moved_to = await asyncio.to_thread(do_move)
    return {"deleted": True, "movedTo": moved_to}


@router.get("/pictures")
async def all_pictures(user: User = Depends(get_current_user)):
    """All pictures that belong to videos (from videos/<video>/jobs and assets), grouped by video."""
    return {"videos": await asyncio.to_thread(lib.pictures), "files_base": FILES_BASE}


@router.get("/item")
async def folder_detail(path: str, user: User = Depends(get_current_user)):
    """One video (or playlist) folder with every file in it. `path` is relative to videos/."""
    try:
        p = lib.safe_path(path)
    except PermissionError:
        raise HTTPException(400, "That path is outside the videos folder.")
    if (p / lib.MANIFEST).exists():
        out = await asyncio.to_thread(lib.describe, lib.VideoFolder(p), True)
        out["kind"] = "video"
    elif (p / lib.PLAYLIST_MANIFEST).exists():
        def playlist():
            pm = lib._read_json(p / lib.PLAYLIST_MANIFEST)
            vids = [lib.describe(lib.VideoFolder(c)) for c in sorted(p.iterdir()) if c.is_dir() and (c / lib.MANIFEST).exists()]
            order = {s: i for i, s in enumerate(pm.get("videos", []))}
            vids.sort(key=lambda d: order.get(d["slug"], 1_000))
            files = [lib._file_info(f) for f in sorted((p / lib.ASSETS).rglob("*")) if f.is_file()] if (p / lib.ASSETS).exists() else []
            # path relative to videos/ (a playlist inside a channel folder is "<Channel>/<playlist>", not just its name)
            return {"kind": "playlist", "slug": p.name, "path": p.relative_to(lib.videos_root().resolve()).as_posix(), "title": pm.get("title") or p.name,
                    "channel": pm.get("channel"), "description": pm.get("description"), "videos": vids, "files": files}
        out = await asyncio.to_thread(playlist)
    else:
        raise HTTPException(404, "No video or playlist folder there.")
    out["files_base"] = FILES_BASE
    return out


class NewVideoIn(BaseModel):
    title: str
    channel: str | None = None
    playlist: str | None = None


@router.post("/new")
async def new_folder(body: NewVideoIn, user: User = Depends(get_current_user)):
    """Create a new, empty video project folder (the 'New Project' launcher) -- a blank Studio
    timeline is built for it the first time its Studio page is opened.

    NOTE: there is a second, older "create a video" endpoint, POST /edit/new (see edit.py::new_video),
    which takes an `idea` instead of a blank title and kicks off a Claude scene-split job. The two are
    intentionally different flows (blank project vs. AI-authored project) -- if you change validation or
    behavior on one, check whether the other should match."""
    title = body.title.strip()
    if not title:
        raise HTTPException(400, "A title is required.")
    if body.channel is not None and body.channel not in lib.CHANNEL_DIRS:
        raise HTTPException(400, "Pick a known channel.")
    v = await asyncio.to_thread(lambda: lib.ensure_video(title, None, body.playlist, body.channel, fresh=True))
    return {"path": v.rel, "slug": v.slug, "title": title, "channel": body.channel}
