"""
Files the user brings in from outside the tool: their own images, audio
tracks, and finished videos. Every upload is checked with ffprobe so a
renamed or broken file is rejected with a plain message instead of failing
later during rendering.
"""
import asyncio
import mimetypes
import tempfile
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models.client import Client
from app.models.media import MediaAsset
from app.models.user import User
from app.schemas import MediaAssetOut
from app.services import music_tags, storage
from app.services.media_probe import MediaInfo as MediaInfoLike
from app.services.media_probe import UnreadableMedia, probe_file

router = APIRouter(prefix="/media", tags=["media"])

MB = 1024 * 1024
ALLOWED_EXTENSIONS = {
    "image": {"png", "jpg", "jpeg", "webp"},
    "audio": {"mp3", "wav", "m4a", "aac", "ogg", "flac"},
    "video": {"mp4", "mov", "webm", "mkv", "m4v"},
}
MAX_BYTES = {"image": 25 * MB, "audio": 60 * MB, "video": 250 * MB}
CHUNK = 1 * MB


def asset_out(row: MediaAsset) -> MediaAssetOut:
    return MediaAssetOut(
        id=row.id, kind=row.kind, filename=row.filename, url=storage.url_for_key(row.storage_key),
        mime_type=row.mime_type, size_bytes=row.size_bytes, duration_seconds=row.duration_seconds,
        width=row.width, height=row.height, client_id=row.client_id, created_at=row.created_at,
        music_tags=row.music_tags, analysis_status=row.analysis_status, credit=row.credit,
    )


def _extension_of(filename: str) -> str:
    return Path(filename).suffix.lower().lstrip(".")


def _kind_for_extension(ext: str) -> str | None:
    for kind, exts in ALLOWED_EXTENSIONS.items():
        if ext in exts:
            return kind
    return None


async def read_upload_limited(upload: UploadFile, max_bytes: int) -> bytes:
    """Reads an upload in pieces and stops as soon as it is too big, so a
    huge file can't fill the server's memory before we notice."""
    chunks: list[bytes] = []
    total = 0
    while True:
        piece = await upload.read(CHUNK)
        if not piece:
            break
        total += len(piece)
        if total > max_bytes:
            raise HTTPException(413, f"That file is too large. The limit is {max_bytes // MB} MB.")
        chunks.append(piece)
    if total == 0:
        raise HTTPException(400, "That file is empty.")
    return b"".join(chunks)


async def store_checked_upload(
    upload: UploadFile, expected_kind: str | None
) -> tuple[str, bytes, str, MediaInfoLike]:
    """Validates an upload and returns (kind, bytes, extension, info).
    `expected_kind` forces the type (e.g. the 'upload a finished video' form
    only accepts videos); None means work it out from the file."""
    filename = upload.filename or "upload"
    ext = _extension_of(filename)
    ext_kind = _kind_for_extension(ext)
    if ext_kind is None:
        raise HTTPException(
            400, "This file type isn't supported. Use PNG/JPG/WEBP images, MP3/WAV/M4A audio, or MP4/MOV/WEBM video."
        )
    if expected_kind and ext_kind != expected_kind:
        wanted = {"image": "an image", "audio": "an audio", "video": "a video"}[expected_kind]
        raise HTTPException(400, f"Please choose {wanted} file here (this one looks like {ext_kind}).")

    data = await read_upload_limited(upload, MAX_BYTES[ext_kind])

    def _probe() -> MediaInfoLike:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / f"upload.{ext}"
            path.write_bytes(data)
            return probe_file(path)

    try:
        info = await asyncio.to_thread(_probe)
    except UnreadableMedia as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(400, "This file couldn't be read. It may be damaged.") from exc

    if info.kind != ext_kind:
        raise HTTPException(400, f"The file name says {ext_kind}, but its contents look like {info.kind}.")
    if info.kind in ("audio", "video") and not info.duration_seconds:
        raise HTTPException(400, "Couldn't work out how long this file is. It may be damaged.")
    return info.kind, data, ext, info


async def _check_client(db: AsyncSession, user_id: str, client_id: str | None) -> None:
    if not client_id:
        return
    result = await db.execute(select(Client).where(Client.id == client_id, Client.user_id == user_id))
    if not result.scalar_one_or_none():
        raise HTTPException(404, "Client not found.")


@router.post("/upload", response_model=MediaAssetOut)
async def upload_media(
    file: UploadFile = File(...),
    client_id: str | None = Form(default=None),
    kind: str | None = Form(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if kind and kind not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, "kind must be image, audio or video.")
    await _check_client(db, user.id, client_id)
    found_kind, data, ext, info = await store_checked_upload(file, kind)

    display_name = Path(file.filename or f"upload.{ext}").name[:200]
    key = storage.new_key(f"uploads/{found_kind}", ext, name_hint=Path(display_name).stem)
    await asyncio.to_thread(storage.save_bytes, key, data)

    row = MediaAsset(
        user_id=user.id, client_id=client_id, kind=found_kind, filename=display_name, storage_key=key,
        mime_type=mimetypes.guess_type(display_name)[0] or "application/octet-stream",
        size_bytes=len(data), duration_seconds=info.duration_seconds, width=info.width, height=info.height,
        analysis_status="pending" if found_kind == "audio" else None,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    if found_kind == "audio":
        music_tags.enqueue(row.id)     # labelled in the background by listening to it
    return asset_out(row)


class MusicEdit(BaseModel):
    moods: list[str] | None = None
    vocals: Literal["vocals", "instrumental"] | None = None
    energy: Literal["low", "medium", "high"] | None = None
    tempo: Literal["slow", "medium", "fast"] | None = None
    credit: str | None = Field(default=None, max_length=500)


@router.get("/music/status")
async def music_status(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """How the labelling of your songs is going."""
    rows = (await db.execute(select(MediaAsset.analysis_status).where(
        MediaAsset.user_id == user.id, MediaAsset.kind == "audio"))).scalars().all()
    count = lambda *s: sum(1 for r in rows if r in s)  # noqa: E731
    return {"total": len(rows), "done": count("done"), "waiting": count("pending", "running", None),
            "failed": count("failed"), "moods": music_tags.MOODS, "now": music_tags.STATE["current"]}


async def _own_audio(db: AsyncSession, user_id: str, media_id: str) -> MediaAsset:
    row = (await db.execute(select(MediaAsset).where(MediaAsset.id == media_id, MediaAsset.user_id == user_id))).scalar_one_or_none()
    if not row or row.kind != "audio":
        raise HTTPException(404, "Song not found.")
    return row


@router.patch("/{media_id}/music", response_model=MediaAssetOut)
async def edit_music(media_id: str, payload: MusicEdit, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Fix the labels by hand (your choice always wins) and/or set the credit line for the YouTube description."""
    row = await _own_audio(db, user.id, media_id)
    if any(v is not None for v in (payload.moods, payload.vocals, payload.energy, payload.tempo)):
        bad = [m for m in (payload.moods or []) if m not in music_tags.MOODS]
        if bad:
            raise HTTPException(400, f"Unknown mood: {', '.join(bad)}. Use: {', '.join(music_tags.MOODS)}.")
        row.music_tags = music_tags.apply_edits(row.music_tags or {}, payload.moods, payload.vocals, payload.energy, payload.tempo)
        row.analysis_status = "done"
    if payload.credit is not None:
        row.credit = payload.credit.strip() or None
    await db.commit()
    await db.refresh(row)
    return asset_out(row)


@router.post("/{media_id}/analyse", response_model=MediaAssetOut)
async def analyse_again(media_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    row = await _own_audio(db, user.id, media_id)
    row.analysis_status = "pending"
    await db.commit()
    await db.refresh(row)
    music_tags.enqueue(row.id)
    return asset_out(row)


@router.get("", response_model=list[MediaAssetOut])
async def list_media(
    kind: str | None = None,
    client_id: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(MediaAsset).where(MediaAsset.user_id == user.id)
    if kind:
        query = query.where(MediaAsset.kind == kind)
    if client_id:
        query = query.where(MediaAsset.client_id == client_id)
    result = await db.execute(query.order_by(MediaAsset.created_at.desc()))
    return [asset_out(row) for row in result.scalars().all()]


@router.delete("/{media_id}")
async def delete_media(media_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(MediaAsset).where(MediaAsset.id == media_id, MediaAsset.user_id == user.id))
    row = result.scalar_one_or_none()
    if not row:
        raise HTTPException(404, "File not found.")
    await asyncio.to_thread(storage.delete_key, row.storage_key)
    await db.delete(row)
    await db.commit()
    return {"ok": True}
