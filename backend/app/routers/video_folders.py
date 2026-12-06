"""
Video folders: the project's `videos/` folder, one folder per video (and per playlist).
This is where every render, script, thumbnail and asset lives (see services/video_library.py).
The files themselves are served by the /video-files mount in main.py.
"""
import asyncio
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
    v = await asyncio.to_thread(lib.ensure_video, title, None, body.playlist, body.channel)
    return {"path": v.rel, "slug": v.slug, "title": title, "channel": body.channel}
