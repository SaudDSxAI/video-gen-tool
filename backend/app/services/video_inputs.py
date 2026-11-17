"""
Finding the pictures and audio a video is built from. Used by both the
"make a video from my files" route and the one-click pipeline, so both accept
the same kinds of sources:

  * pictures: an image made in the Images page ("generated") or an uploaded file ("media")
  * audio:    a merged voiceover from the Voice page ("voiceover") or an uploaded file ("media")

Every lookup also checks that the file belongs to the signed-in user.
"""
import asyncio
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.image import ImageGeneration
from app.models.media import MediaAsset
from app.models.voice import Voiceover
from app.schemas import AudioInput, SceneInput
from app.services import storage


async def resolve_scene_key(db: AsyncSession, user_id: str, scene: SceneInput) -> str:
    """The storage key of the chosen picture (checks it exists and is the user's)."""
    if scene.source == "generated":
        if not scene.image_id:
            raise HTTPException(400, "A generated image is missing its id.")
        result = await db.execute(
            select(ImageGeneration).where(ImageGeneration.id == scene.image_id, ImageGeneration.user_id == user_id)
        )
        row = result.scalar_one_or_none()
        if not row or scene.index < 0 or scene.index >= len(row.file_urls or []):
            raise HTTPException(404, "One of the chosen generated images wasn't found.")
        return row.file_urls[scene.index]
    if not scene.media_id:
        raise HTTPException(400, "An uploaded image is missing its id.")
    result = await db.execute(
        select(MediaAsset).where(MediaAsset.id == scene.media_id, MediaAsset.user_id == user_id, MediaAsset.kind == "image")
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(404, "One of the chosen uploaded images wasn't found.")
    return asset.storage_key


async def read_scene_image(db: AsyncSession, user_id: str, scene: SceneInput) -> tuple[bytes, str]:
    key = await resolve_scene_key(db, user_id, scene)
    data = await asyncio.to_thread(storage.read_bytes, key)
    return data, Path(key).suffix.lstrip(".") or "png"


async def resolve_audio(db: AsyncSession, user_id: str, audio: AudioInput) -> tuple[str, str | None, float | None]:
    """Returns (storage key, voiceover id or None, known length in seconds or None)."""
    if audio.source == "voiceover":
        if not audio.voiceover_id:
            raise HTTPException(400, "Choose a voiceover.")
        result = await db.execute(
            select(Voiceover).where(Voiceover.id == audio.voiceover_id, Voiceover.user_id == user_id)
        )
        voiceover = result.scalar_one_or_none()
        if not voiceover:
            raise HTTPException(404, "That voiceover wasn't found.")
        if not voiceover.merged_file_url:
            raise HTTPException(400, "Merge this voiceover on the Voice page first, then use it here.")
        return voiceover.merged_file_url, voiceover.id, voiceover.merged_duration_seconds
    if not audio.media_id:
        raise HTTPException(400, "Choose an audio file.")
    result = await db.execute(
        select(MediaAsset).where(MediaAsset.id == audio.media_id, MediaAsset.user_id == user_id, MediaAsset.kind == "audio")
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(404, "The chosen audio file wasn't found.")
    return asset.storage_key, None, asset.duration_seconds


async def read_audio(db: AsyncSession, user_id: str, audio: AudioInput) -> tuple[bytes, str, str | None]:
    """Returns (bytes, extension, voiceover id or None)."""
    key, voiceover_id, _ = await resolve_audio(db, user_id, audio)
    data = await asyncio.to_thread(storage.read_bytes, key)
    return data, Path(key).suffix.lstrip(".") or "mp3", voiceover_id
