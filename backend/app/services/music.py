"""
Background music for a video: an uploaded audio file, cropped to a start..end
window. The video gets its own copy of the file, like its pictures and voice.
"""
import asyncio
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.media import MediaAsset
from app.schemas import MusicInput
from app.services import storage

MIN_CLIP_SECONDS = 1.0


@dataclass
class ResolvedMusic:
    key: str            # storage key of the source file (not yet copied)
    start: float
    end: float | None
    volume: float


async def resolve_music(db: AsyncSession, user_id: str, music: MusicInput) -> ResolvedMusic:
    result = await db.execute(
        select(MediaAsset).where(MediaAsset.id == music.media_id, MediaAsset.user_id == user_id, MediaAsset.kind == "audio")
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(404, "The chosen music file wasn't found.")
    length = asset.duration_seconds or 0
    start = music.start
    end = music.end
    if length:
        if start >= length - MIN_CLIP_SECONDS:
            raise HTTPException(400, "The music start is too close to the end of the file.")
        if end is not None and end >= length:
            end = None  # same as "to the end"
    if end is not None and end - start < MIN_CLIP_SECONDS:
        raise HTTPException(400, "The music crop is too short. Choose at least 1 second.")
    return ResolvedMusic(key=asset.storage_key, start=round(start, 2), end=round(end, 2) if end else None, volume=music.volume)


async def copy_music(resolved: ResolvedMusic, video_id: str) -> str:
    """Give the video its own copy of the music file; returns the new key."""
    data = await asyncio.to_thread(storage.read_bytes, resolved.key)
    ext = Path(resolved.key).suffix.lstrip(".") or "mp3"
    key = storage.new_key("video_inputs", ext, name_hint=f"{video_id}-music")
    await asyncio.to_thread(storage.save_bytes, key, data)
    return key
