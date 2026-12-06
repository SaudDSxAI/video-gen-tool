"""
Videos: make one from images + audio (the tool's own or the user's uploads),
or upload a finished video. Rendering runs in the background; the page
checks `status` until it is `ready`.
"""
import asyncio
import io
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models.client import Client
from app.models.user import User
from app.models.video import Video
from app.routers.media import store_checked_upload
from app.schemas import PostedIn, VideoCreate, VideoOut, VideoSceneOut, VideoUpdate
from app.services import storage, video_library
from app.services.music import copy_music, resolve_music
from app.services.video_inputs import read_audio, read_scene_image
from app.services.video_jobs import MAX_AUDIO_SECONDS, audio_seconds_of, make_thumbnail, start_render

router = APIRouter(prefix="/videos", tags=["videos"])
settings = get_settings()


# ---------- helpers ----------
def scene_outs(video: Video) -> list[VideoSceneOut]:
    scenes = list(video.scenes or [])
    covered: dict[int, int] = {}
    for i, s in enumerate(scenes):
        if s.get("clip_key"):
            for j in range(i + 1, min(int(s.get("clip_to", i)), len(scenes) - 1) + 1):
                covered[j] = i + 1
    return [
        VideoSceneOut(
            image_url=storage.url_for_key(s.get("image_key")), duration=s.get("duration"),
            clip_url=storage.url_for_key(s.get("clip_key")) if s.get("clip_key") else None,
            clip_to=(int(s.get("clip_to", i)) + 1) if s.get("clip_key") else None, covered_by=covered.get(i),
        )
        for i, s in enumerate(scenes)
    ]


def video_out(video: Video) -> VideoOut:
    warnings: list[str] = []
    if video.status == "ready" and video.width and video.height:
        if video.width >= video.height:
            warnings.append("This video isn't vertical, so YouTube won't show it as a Short.")
        if (video.duration_seconds or 0) > MAX_AUDIO_SECONDS:
            warnings.append("This video is longer than 3 minutes, so YouTube won't show it as a Short.")
    try:
        channel = video_library.channel_index().get(video.id)
    except Exception:  # noqa: BLE001
        channel = None
    return VideoOut(
        channel=channel,
        id=video.id, title=video.title, client_id=video.client_id, source_type=video.source_type,
        topic=video.topic, script_text=video.script_text, status=video.status,
        progress_percent=video.progress_percent or 0, progress_text=video.progress_text,
        error_message=video.error_message, file_url=storage.url_for_key(video.file_key),
        thumbnail_url=storage.url_for_key(video.thumbnail_key), audio_url=storage.url_for_key(video.audio_key),
        duration_seconds=video.duration_seconds, width=video.width, height=video.height,
        size_bytes=video.size_bytes, cost_estimate=video.cost_estimate or 0.0,
        captions_enabled=video.captions_enabled, animated=bool(video.animated), drawing=bool(getattr(video, "drawing", False)), social_posts=video.social_posts, posted=video.posted, reels_caption=video.reels_caption, stats=video.stats, stats_updated_at=video.stats_updated_at, writing_notes=video.writing_notes, music_url=storage.url_for_key(video.music_key),
        music_start=video.music_start or 0.0, music_end=video.music_end, music_volume=video.music_volume or 0.02,
        scenes=scene_outs(video),
        meta_title=video.meta_title, meta_description=video.meta_description, meta_tags=video.meta_tags,
        youtube_privacy=video.youtube_privacy, youtube_status=video.youtube_status,
        youtube_video_id=video.youtube_video_id, youtube_url=video.youtube_url,
        youtube_error=video.youtube_error, warnings=warnings,
        youtube_uploaded_at=video.youtube_uploaded_at, youtube_upload_count=video.youtube_upload_count or 0,
        only_on_this_computer=storage.is_local_key(video.file_key), created_at=video.created_at,
        folder=video_library.app_id_index().get(video.id),
    )


def _warm_indexes() -> None:
    """channel_index()/app_id_index() rescan the whole videos/ folder when their few-second cache is stale."""
    try:
        video_library.channel_index()
        video_library.app_id_index()
    except Exception:  # noqa: BLE001 -- video_out copes on its own
        pass


async def _video_out(video: Video) -> VideoOut:
    """video_out, with the library scan it may trigger done in a thread instead of on the event loop."""
    await asyncio.to_thread(_warm_indexes)
    return video_out(video)


async def get_owned_video(db: AsyncSession, user_id: str, video_id: str) -> Video:
    result = await db.execute(select(Video).where(Video.id == video_id, Video.user_id == user_id))
    video = result.scalar_one_or_none()
    if not video:
        raise HTTPException(404, "Video not found.")
    return video


async def check_client(db: AsyncSession, user_id: str, client_id: str | None) -> None:
    if not client_id:
        return
    result = await db.execute(select(Client).where(Client.id == client_id, Client.user_id == user_id))
    if not result.scalar_one_or_none():
        raise HTTPException(404, "Client not found.")


async def create_assembled_video(
    db: AsyncSession, user: User, payload: VideoCreate, source_note: str | None = None
) -> Video:
    """Validates the chosen images/audio, copies them into this video's own
    files, saves the row and (optionally) starts rendering."""
    await check_client(db, user.id, payload.client_id)
    if payload.captions and not settings.OPENAI_API_KEY and not (payload.script_text or "").strip():
        raise HTTPException(
            400, "Captions need the OpenAI key on the server (or the script text). Turn captions off, or set OPENAI_API_KEY."
        )

    music = await resolve_music(db, user.id, payload.music) if payload.music else None
    video_id = str(uuid.uuid4())
    audio_bytes, audio_ext, voiceover_id = await read_audio(db, user.id, payload.audio)
    seconds = await asyncio.to_thread(audio_seconds_of, audio_bytes, audio_ext)
    if not seconds:
        raise HTTPException(400, "The audio file couldn't be read.")
    if seconds > MAX_AUDIO_SECONDS:
        raise HTTPException(400, "The audio is longer than 3 minutes, which is the limit for a YouTube Short.")

    scene_rows = []
    saved_keys: list[str] = []
    try:
        for scene in payload.scenes:
            data, ext = await read_scene_image(db, user.id, scene)
            key = storage.new_key("video_inputs", ext, name_hint=f"{video_id}-scene")
            await asyncio.to_thread(storage.save_bytes, key, data)
            saved_keys.append(key)
            scene_rows.append({"image_key": key, "duration": scene.duration})
        audio_key = storage.new_key("video_inputs", audio_ext, name_hint=f"{video_id}-audio")
        await asyncio.to_thread(storage.save_bytes, audio_key, audio_bytes)
        saved_keys.append(audio_key)
        music_key = None
        if music:
            music_key = await copy_music(music, video_id)
            saved_keys.append(music_key)
    except Exception:
        for key in saved_keys:  # don't leave orphan files behind if something was wrong
            await asyncio.to_thread(storage.delete_key, key)
        raise

    video = Video(
        id=video_id, user_id=user.id, client_id=payload.client_id, title=payload.title.strip() or "Untitled video",
        source_type="assembled", topic=payload.topic, script_text=payload.script_text, scenes=scene_rows,
        audio_key=audio_key, voiceover_id=voiceover_id, captions_enabled=payload.captions,
        music_key=music_key, music_start=music.start if music else 0.0, music_end=music.end if music else None,
        music_volume=music.volume if music else 0.02,
        status="queued" if payload.render else "draft", progress_percent=0,
        progress_text="Waiting to start" if payload.render else None,
    )
    db.add(video)
    await db.commit()
    await db.refresh(video)
    if payload.render:
        start_render(video.id)
    return video


async def delete_video_files(video: Video) -> None:
    keys = [video.file_key, video.thumbnail_key, video.audio_key, video.music_key] + [s.get("image_key") for s in (video.scenes or [])] + [s.get("clip_key") for s in (video.scenes or [])]
    for key in keys:
        if key:
            await asyncio.to_thread(storage.delete_key, key)


# ---------- routes ----------
@router.post("", response_model=VideoOut)
async def create_video(
    payload: VideoCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    video = await create_assembled_video(db, user, payload)
    return await _video_out(video)


@router.post("/upload", response_model=VideoOut)
async def upload_finished_video(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    client_id: str | None = Form(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Use a video that was made somewhere else. It is checked and stored as is."""
    await check_client(db, user.id, client_id)
    _, data, ext, info = await store_checked_upload(file, "video")
    display = Path(file.filename or "video").stem[:120] or "video"
    key = storage.new_key("videos", ext, name_hint=display)
    await asyncio.to_thread(storage.save_bytes, key, data)
    thumbnail = await asyncio.to_thread(make_thumbnail, data)
    thumb_key = None
    if thumbnail:
        thumb_key = storage.new_key("videos", "jpg", name_hint=f"{display}-preview")
        await asyncio.to_thread(storage.save_bytes, thumb_key, thumbnail)

    video = Video(
        user_id=user.id, client_id=client_id, title=(title or display).strip()[:255] or "Uploaded video",
        source_type="uploaded", scenes=[], captions_enabled=False, status="ready", progress_percent=100,
        progress_text="Ready", file_key=key, thumbnail_key=thumb_key, duration_seconds=info.duration_seconds,
        width=info.width, height=info.height, size_bytes=len(data),
    )
    db.add(video)
    await db.commit()
    await db.refresh(video)
    try:   # the finished video also gets its own folder in videos/ (next version if it already has one)
        await asyncio.to_thread(video_library.file_app_video, video.id, video.title, data, thumbnail, source="upload")
    except Exception:  # noqa: BLE001
        pass
    return await _video_out(video)


@router.get("", response_model=list[VideoOut])
async def list_videos(
    client_id: str | None = None, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    query = select(Video).where(Video.user_id == user.id)
    if client_id:
        query = query.where(Video.client_id == client_id)
    result = await db.execute(query.order_by(Video.created_at.desc()))
    await asyncio.to_thread(_warm_indexes)
    return [video_out(v) for v in result.scalars().all()]


@router.get("/{video_id}", response_model=VideoOut)
async def get_video(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return await _video_out(await get_owned_video(db, user.id, video_id))


@router.patch("/{video_id}", response_model=VideoOut)
async def update_video(
    video_id: str, payload: VideoUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    video = await get_owned_video(db, user.id, video_id)
    data = payload.model_dump(exclude_unset=True)
    if data.pop("remove_music", None) and video.music_key:
        await asyncio.to_thread(storage.delete_key, video.music_key)
        video.music_key = None
    if data.get("music_volume") is None:
        data.pop("music_volume", None)
    if "meta_tags" in data and data["meta_tags"] is not None:
        data["meta_tags"] = [t.strip().lstrip("#") for t in data["meta_tags"] if t.strip()][:30]
    if "captions_enabled" in data and data["captions_enabled"] != video.captions_enabled:
        data["caption_words"] = None  # captions change with the setting -> re-listen next render
    for key, value in data.items():
        setattr(video, key, value)
    await db.commit()
    await db.refresh(video)
    return await _video_out(video)


POST_PLATFORMS = ("youtube", "instagram", "facebook", "tiktok")


@router.put("/{video_id}/posted", response_model=VideoOut)
async def set_posted(video_id: str, payload: PostedIn, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Saud posts by hand: he ticks each platform once the video is up there (and can untick it)."""
    if payload.platform not in POST_PLATFORMS:
        raise HTTPException(400, "Unknown platform.")
    video = await get_owned_video(db, user.id, video_id)
    marks = dict(video.posted or {})
    marks[payload.platform] = bool(payload.posted)
    video.posted = marks
    await db.commit()
    await db.refresh(video)
    return await _video_out(video)


@router.post("/{video_id}/render", response_model=VideoOut)
async def render_again(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    video = await get_owned_video(db, user.id, video_id)
    if video.source_type != "assembled":
        raise HTTPException(400, "Only videos made in this tool can be rendered again.")
    if video.status in ("queued", "rendering"):
        raise HTTPException(409, "This video is already being made.")
    if video.status == "awaiting_clips" and not video.animated:
        video.animated = True  # own clips are only played by the animated renderer
    video.status = "queued"
    video.progress_percent = 0
    video.progress_text = "Waiting to start"
    video.error_message = None
    await db.commit()
    await db.refresh(video)
    start_render(video.id)
    return await _video_out(video)


@router.delete("/{video_id}")
async def delete_video(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    video = await get_owned_video(db, user.id, video_id)
    await delete_video_files(video)
    await db.delete(video)
    await db.commit()
    return {"ok": True}


@router.post("/{video_id}/save-to-cloud", response_model=VideoOut)
async def save_to_cloud(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Send a video that was kept only on this computer (and its pictures, voice, music) to S3."""
    if not settings.uses_s3:
        raise HTTPException(400, "Cloud storage (S3) isn't set up yet. Add the S3 settings to backend/.env and restart.")
    video = await get_owned_video(db, user.id, video_id)
    if video.status != "ready" or not video.file_key:
        raise HTTPException(400, "This video isn't ready yet.")
    if not storage.is_local_key(video.file_key):
        raise HTTPException(400, "This video is already in cloud storage.")

    async def move(key):
        return await asyncio.to_thread(storage.move_to_cloud, key) if key else key

    try:
        video.file_key = await move(video.file_key)
        video.thumbnail_key = await move(video.thumbnail_key)
        video.audio_key = await move(video.audio_key)
        video.music_key = await move(video.music_key)
        video.scenes = [
            {**s, "image_key": await move(s.get("image_key")), **({"clip_key": await move(s["clip_key"])} if s.get("clip_key") else {})}
            for s in (video.scenes or [])
        ]
    except Exception as exc:  # noqa: BLE001 -- files already moved are saved below, the rest stay on this computer
        await db.commit()
        raise HTTPException(502, "Some files couldn't be sent to cloud storage. Please try again.") from exc
    await db.commit()
    await db.refresh(video)
    return await _video_out(video)


@router.get("/{video_id}/download")
async def download_video(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    video = await get_owned_video(db, user.id, video_id)
    if not video.file_key:
        raise HTTPException(404, "This video isn't ready yet.")
    data = await asyncio.to_thread(storage.read_bytes, video.file_key)
    name = storage.slugify(video.title) + Path(video.file_key).suffix
    return StreamingResponse(
        io.BytesIO(data), media_type="video/mp4",
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


# ---------- own clips (Option 2: "I'll make the video myself"), logic in services/own_clips.py ----------


@router.get("/{video_id}/frames.zip")
async def download_frames(video_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """All pictures (numbered like the scenes) + the voice + a times list, in one zip, to make clips elsewhere."""
    video = await get_owned_video(db, user.id, video_id)
    scenes = list(video.scenes or [])
    if not scenes:
        raise HTTPException(400, "This video has no pictures.")
    keys = [s["image_key"] for s in scenes] + ([video.audio_key] if video.audio_key else [])
    blobs = await asyncio.gather(*(asyncio.to_thread(storage.read_bytes, k) for k in keys))
    lines, t = [], 0.0
    buf = io.BytesIO()
    import zipfile

    with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as zf:
        for i, s in enumerate(scenes):
            d = float(s.get("duration") or 0)
            ext = Path(s["image_key"]).suffix or ".png"
            zf.writestr(f"scene_{i + 1:02d}{ext}", blobs[i])
            lines.append(f"scene {i + 1}: {t:.1f}s - {t + d:.1f}s  ({d:.1f}s)")
            t += d
        if video.audio_key:
            zf.writestr("voice" + (Path(video.audio_key).suffix or ".mp3"), blobs[-1])
        zf.writestr("scene_times.txt", "\n".join(lines) + "\n")
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/zip",
                             headers={"Content-Disposition": 'attachment; filename="frames.zip"'})


@router.post("/{video_id}/clips", response_model=VideoOut)
async def add_clip(
    video_id: str,
    file: UploadFile = File(...),
    from_scene: int = Form(...),
    to_scene: int | None = Form(default=None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Attach your own clip. It plays from scene `from_scene` to `to_scene` (1-based, both included)."""
    from app.services import own_clips

    video = await get_owned_video(db, user.id, video_id)
    if video.status not in own_clips.CLIP_STATUSES:
        raise HTTPException(409, "Wait until the video stops working, then add the clip.")
    _, data, ext, _info = await store_checked_upload(file, "video")
    try:
        await own_clips.attach_clip(db, video, data, ext, from_scene - 1, (to_scene if to_scene is not None else from_scene) - 1)
    except own_clips.ClipError as exc:
        raise HTTPException(400, str(exc)) from exc
    return await _video_out(video)


@router.delete("/{video_id}/clips/{from_scene}", response_model=VideoOut)
async def remove_clip(video_id: str, from_scene: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    from app.services import own_clips

    video = await get_owned_video(db, user.id, video_id)
    try:
        await own_clips.remove_clip(db, video, from_scene - 1)
    except own_clips.ClipError as exc:
        raise HTTPException(404 if "No clip" in str(exc) else 409, str(exc)) from exc
    return await _video_out(video)
