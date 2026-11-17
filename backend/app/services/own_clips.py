"""The owner's own short clips (made in any outside tool from a few of the pictures).

A clip belongs to a scene range: video.scenes[first]["clip_key"] + ["clip_to"] (0-based, inclusive). video_jobs._do_render
plays the clip over that range; every other scene keeps its picture. Used by the web page (routers/videos.py) and WhatsApp.
"""
import asyncio
import subprocess
import tempfile
from pathlib import Path

from app.models.video import Video
from app.services import storage
from app.services.video_render import _media_seconds

CLIP_STATUSES = ("awaiting_clips", "ready", "failed")
SUGGESTED = 3            # clips are suggested for the first scenes: the start decides if people keep watching


class ClipError(ValueError):
    """A clip can't be used. The message is safe to show."""


def suggested_scenes(count: int) -> list[int]:
    return list(range(min(SUGGESTED, count)))


def scene_times(scenes: list[dict]) -> list[tuple[float, float]]:
    """(start, length) in seconds for every scene."""
    out, t = [], 0.0
    for s in scenes:
        d = float(s.get("duration") or 0)
        out.append((t, d))
        t += d
    return out


def clip_seconds(data: bytes, ext: str) -> float | None:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / f"clip.{ext or 'mp4'}"
        path.write_bytes(data)
        return _media_seconds(path)


def to_jpeg(data: bytes) -> bytes:
    """A phone-friendly JPEG copy of a picture (WhatsApp limits images to 5 MB). The original is returned if it fails."""
    try:
        proc = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", "pipe:0", "-vf", "scale='min(1080,iw)':-2",
                               "-q:v", "3", "-frames:v", "1", "-f", "image2", "-c:v", "mjpeg", "pipe:1"],
                              input=data, capture_output=True, timeout=60)
        return proc.stdout if proc.returncode == 0 and proc.stdout else data
    except Exception:  # noqa: BLE001
        return data


async def attach_clip(db, video: Video, data: bytes, ext: str, first: int, last: int) -> dict:
    """Save a clip for scenes first..last (0-based, inclusive). Replaces a clip that starts at the same scene."""
    if video.source_type != "assembled":
        raise ClipError("Only videos made in this tool can get clips.")
    if video.status not in CLIP_STATUSES:
        raise ClipError("Wait until the video stops working, then add the clip.")
    scenes = [dict(s) for s in (video.scenes or [])]
    n = len(scenes)
    if not (0 <= first < n) or not (0 <= last < n) or last < first:
        raise ClipError(f"Choose scenes between 1 and {n} (the first scene cannot be after the last).")
    for i, s in enumerate(scenes):
        if s.get("clip_key") and i != first:
            end = min(int(s.get("clip_to", i)), n - 1)
            if not (end < first or i > last):
                raise ClipError(f"Scenes {i + 1}-{end + 1} already use another clip. Remove it first.")
    seconds = await asyncio.to_thread(clip_seconds, data, ext)
    if not seconds:
        raise ClipError("I couldn't play this file. Please send an MP4 video.")
    token = storage.keep_local_var.set(storage.is_local_key(scenes[0].get("image_key")))
    try:
        key = storage.new_key("clips", ext or "mp4", name_hint=f"{video.title}-scenes-{first + 1}-{last + 1}")
    finally:
        storage.keep_local_var.reset(token)
    await asyncio.to_thread(storage.save_bytes, key, data)
    old = scenes[first].get("clip_key")
    scenes[first]["clip_key"], scenes[first]["clip_to"] = key, last
    video.scenes = scenes
    await db.commit()
    await db.refresh(video)
    if old:
        await asyncio.to_thread(storage.delete_key, old)
    return {"seconds": seconds, "scene_seconds": sum(float(s.get("duration") or 0) for s in scenes[first:last + 1])}


async def remove_clip(db, video: Video, first: int) -> None:
    if video.status not in CLIP_STATUSES:
        raise ClipError("Wait until the video stops working, then remove the clip.")
    scenes = [dict(s) for s in (video.scenes or [])]
    if not (0 <= first < len(scenes)) or not scenes[first].get("clip_key"):
        raise ClipError("No clip starts at that scene.")
    old = scenes[first].pop("clip_key")
    scenes[first].pop("clip_to", None)
    video.scenes = scenes
    await db.commit()
    await db.refresh(video)
    await asyncio.to_thread(storage.delete_key, old)


async def make_final(db, video: Video) -> None:
    """Build the final video (clips where given, pictures elsewhere)."""
    from app.services.video_jobs import start_render

    if video.status in ("queued", "rendering"):
        raise ClipError("This video is already being made.")
    video.animated = True            # clips are only played by the animated renderer
    video.status, video.progress_percent, video.progress_text, video.error_message = "queued", 0, "Waiting to start", None
    await db.commit()
    start_render(video.id)
