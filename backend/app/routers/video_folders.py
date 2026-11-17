"""
Video folders: the project's `videos/` folder, one folder per video (and per playlist).
This is where every render, script, thumbnail and asset lives (see services/video_library.py).
The files themselves are served by the /video-files mount in main.py.
"""
import asyncio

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
            return {"kind": "playlist", "slug": p.name, "path": p.name, "title": pm.get("title") or p.name,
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
    timeline is built for it the first time its Studio page is opened."""
    title = body.title.strip()
    if not title:
        raise HTTPException(400, "A title is required.")
    v = await asyncio.to_thread(lib.ensure_video, title, None, body.playlist, body.channel)
    return {"path": v.rel, "slug": v.slug, "title": title, "channel": body.channel}
