"""
Everything that happens in the background when a video is made: reading the
inputs, working out scene lengths, getting caption timings, rendering, and
saving the result. Runs as an asyncio task so the web request returns
straight away and the page just checks the video's status.

If the server restarts in the middle of a render, the video is marked as
failed on the next start (see main.py) and can simply be rendered again.
"""
import asyncio
import time
import logging
import subprocess
import tempfile
from pathlib import Path

from sqlalchemy import select

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.video import Video
from app.models.voice import VoicePart, Voiceover
from app.services import storage
from app.services.audio_merge import get_duration_seconds
from app.services.captions import (
    build_ass, estimate_whisper_cost, estimate_words_from_script, transcribe_words, words_from_dicts,
)
from app.services import remotion_render, sketch
from app.services.remotion_render import AnimationSpec
from app.services import motion_layers, sfx, video_library, video_render
from app.services.video_render import MusicTrack, RenderError, Scene, render_video, split_durations

log = logging.getLogger("videos")
settings = get_settings()

MAX_AUDIO_SECONDS = 180  # YouTube Shorts can be up to 3 minutes
FONT_DIRS = ["/usr/share/fonts/truetype/dejavu", "/usr/share/fonts/dejavu"]

_render_slots = asyncio.Semaphore(2)  # at most two renders at once, so a small server isn't overloaded
_running: set[asyncio.Task] = set()   # keeps a reference so tasks aren't garbage collected mid-run


def find_fonts_dir() -> str | None:
    for path in FONT_DIRS:
        if Path(path).is_dir():
            return path
    return None


def audio_seconds_of(data: bytes, extension: str) -> float:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / f"a.{extension or 'mp3'}"
        path.write_bytes(data)
        return get_duration_seconds(path)


def make_thumbnail(video_bytes: bytes) -> bytes | None:
    """One preview picture from a finished video (used for uploaded videos)."""
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "v.mp4"
        out = Path(tmp) / "t.jpg"
        src.write_bytes(video_bytes)
        for seek in ("0.8", "0"):
            result = subprocess.run(
                ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", seek, "-i", str(src), "-frames:v", "1",
                 "-vf", "scale=540:-2", "-q:v", "3", str(out)],
                stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60,
            )
            if result.returncode == 0 and out.exists():
                return out.read_bytes()
    return None


async def _update(video_id: str, **fields) -> None:
    async with AsyncSessionLocal() as db:
        video = await db.get(Video, video_id)
        if not video:
            return
        for key, value in fields.items():
            setattr(video, key, value)
        await db.commit()


async def _fail(video_id: str, message: str) -> None:
    await _update(video_id, status="failed", error_message=message, progress_text=None)


def spawn(coro) -> None:
    """Run a coroutine in the background (keeps a reference so it isn't garbage collected).
    Must be called from async code."""
    task = asyncio.create_task(coro)
    _running.add(task)
    task.add_done_callback(_running.discard)


def start_render(video_id: str) -> None:
    """Kick off rendering in the background. Must be called from async code."""
    spawn(_render_job(video_id))


async def _render_job(video_id: str, base: int = 0, span: int = 100, mark_ready: bool = True) -> None:
    """`base`/`span` squeeze the render's 0-100% into part of a bigger job (the
    one-click pipeline); `mark_ready=False` leaves the final "ready" to the caller."""
    async with _render_slots:
        try:
            await _do_render(video_id, base, span, mark_ready)
        except RenderError as exc:
            await _fail(video_id, str(exc))
        except Exception:  # noqa: BLE001
            log.exception("Rendering video %s failed", video_id)
            await _fail(video_id, "Something went wrong while making this video. Please try again.")


async def _scene_weights(voiceover_id: str | None, scene_count: int) -> list[float] | None:
    """When a voiceover was built from N parts and the video has N scenes,
    change picture exactly when each part starts."""
    if not voiceover_id:
        return None
    async with AsyncSessionLocal() as db:
        voiceover = await db.get(Voiceover, voiceover_id)
        result = await db.execute(
            select(VoicePart).where(VoicePart.voiceover_id == voiceover_id).order_by(VoicePart.order_index)
        )
        parts = result.scalars().all()
    if not voiceover or len(parts) != scene_count or not all(p.duration_seconds for p in parts):
        return None
    gap = (voiceover.gap_ms or 0) / 1000
    return [p.duration_seconds + (gap if i < len(parts) - 1 else 0) for i, p in enumerate(parts)]


async def _do_render(video_id: str, base: int = 0, span: int = 100, mark_ready: bool = True) -> None:
    def pct(p: int) -> int:
        return base + int(p * span / 100)

    async with AsyncSessionLocal() as db:
        video = await db.get(Video, video_id)
        if not video:
            return
        scenes_meta = list(video.scenes or [])
        audio_key = video.audio_key
        music_key, music_start, music_end, music_volume = video.music_key, video.music_start or 0.0, video.music_end, video.music_volume or 0.02
        voiceover_id = video.voiceover_id
        want_captions = video.captions_enabled
        want_animated = bool(video.animated)
        want_drawing = bool(getattr(video, "drawing", False))
        script = video.script_text
        cached_words = video.caption_words
        title = video.title
        old_file, old_thumb = video.file_key, video.thumbnail_key
        video.status = "rendering"
        video.progress_percent = pct(2)
        video.progress_text = "Getting files ready"
        video.error_message = None
        await db.commit()

    t0 = time.monotonic()
    if not scenes_meta or not audio_key:
        raise RenderError("This video needs at least one image and an audio track.")

    try:
        # all at the same time (usually straight from this computer's copy, see storage.py)
        keys = [s["image_key"] for s in scenes_meta] + [audio_key] + ([music_key] if music_key else [])
        blobs = await asyncio.gather(*(asyncio.to_thread(storage.read_bytes, k) for k in keys))
        images = list(blobs[:len(scenes_meta)])
        audio = blobs[len(scenes_meta)]
        music_bytes = blobs[-1] if music_key else None
    except Exception as exc:  # noqa: BLE001 -- a stored file is gone (deleted or lost)
        log.warning("Missing input file for video %s: %s", video_id, exc)
        raise RenderError("One of this video's image, audio or music files is missing. Please create the video again.") from exc
    audio_ext = Path(audio_key).suffix.lstrip(".") or "mp3"
    audio_seconds = await asyncio.to_thread(audio_seconds_of, audio, audio_ext)
    if not audio_seconds:
        raise RenderError("The audio file couldn't be read.")
    if audio_seconds > MAX_AUDIO_SECONDS:
        raise RenderError("The audio is longer than 3 minutes, which is the limit for a YouTube Short.")

    weights: list[float] | None = [s.get("duration") for s in scenes_meta]
    if not all(weights):
        weights = await _scene_weights(voiceover_id, len(scenes_meta))
    durations = split_durations(audio_seconds, len(images), weights)

    extra_cost = 0.0
    subtitles = None
    words_to_save = cached_words
    words: list = []
    if want_captions:
        words = words_from_dicts(cached_words) if cached_words else []
        if not words:
            await _update(video_id, progress_percent=pct(4), progress_text="Listening to the voice for captions")
            if settings.OPENAI_API_KEY:
                try:
                    words = await transcribe_words(settings.OPENAI_API_KEY, audio, audio_ext)
                    extra_cost += estimate_whisper_cost(audio_seconds)
                except Exception:  # noqa: BLE001 -- captions are best-effort
                    log.warning("Whisper failed for video %s, using estimated timing", video_id, exc_info=True)
                    words = []
            if not words and script:
                words = estimate_words_from_script(script, audio_seconds)
            words_to_save = [w.as_dict() for w in words] if words else None
        if words:
            subtitles = build_ass(words)

    log.info("video %s: files ready in %.1fs", video_id, time.monotonic() - t0)
    loop = asyncio.get_running_loop()
    last_sent = {"percent": -10}

    def progress(percent: int, text: str) -> None:
        # Called from the render thread; only write to the database every few percent.
        if percent - last_sent["percent"] >= 4 or percent >= 100:
            last_sent["percent"] = percent
            asyncio.run_coroutine_threadsafe(
                _update(video_id, progress_percent=min(pct(percent), 99), progress_text=text), loop
            )

    scenes = [Scene(img, dur) for img, dur in zip(images, durations)]
    if want_animated and motion_layers.enabled():
        for sc, meta in zip(scenes, scenes_meta):
            sc.fx = motion_layers.fx_for(meta.get("sound"))
    # The owner's own clips: one clip may cover several scenes (first..clip_to). Those scenes become ONE scene
    # that plays the clip; `durations` (per original scene) stays as is for the sound effects.
    if any(m.get("clip_key") for m in scenes_meta):
        if not (want_animated and remotion_render.available()):
            raise RenderError("Your own clips need the animated style (Remotion). Run ./start.sh once so it is installed.")
        merged: list[Scene] = []
        i = 0
        while i < len(scenes_meta):
            meta = scenes_meta[i]
            if meta.get("clip_key"):
                end = min(int(meta.get("clip_to", i)), len(scenes_meta) - 1)
                end = max(end, i)
                try:
                    clip = await asyncio.to_thread(storage.read_bytes, meta["clip_key"])
                except Exception as exc:  # noqa: BLE001
                    raise RenderError("One of your uploaded clips is missing. Please upload it again.") from exc
                merged.append(Scene(scenes[i].image_bytes, sum(durations[i:end + 1]), clip_bytes=clip))
                i = end + 1
            else:
                merged.append(scenes[i])
                i += 1
        scenes = merged
    animation = None
    if want_animated and remotion_render.available():
        animation = AnimationSpec(words=words if want_captions else [], captions=bool(want_captions and words), drawing=want_drawing)
    sfx_wav = None
    sound_tags = [s.get("sound") for s in scenes_meta]
    if sfx.enabled() and any(s.get("sound") is not None for s in scenes_meta):
        try:
            cues = sfx.plan_cues(durations, [t or "" for t in sound_tags], video_id)
            sfx_wav = await asyncio.to_thread(sfx.render_track, cues, sum(durations) + video_render.TAIL_SECONDS)
        except Exception as exc:  # sounds are a bonus: never fail the video because of them
            log.warning("sound effects skipped: %s", exc)
    result = await asyncio.to_thread(
        render_video, scenes, audio, audio_ext, subtitles, progress, find_fonts_dir(),
        MusicTrack(music_bytes, Path(music_key).suffix.lstrip(".") or "mp3", music_start, music_end, music_volume)
        if music_bytes else None,
        animation, sfx_wav,
    )

    # A video made with "keep only on this computer" stays off S3 (its pictures carry the local/ prefix).
    stay_local = any(storage.is_local_key(s.get("image_key")) for s in scenes_meta)
    await _update(video_id, progress_percent=pct(99), progress_text="Saving the video" if stay_local else "Uploading the video")
    token = storage.keep_local_var.set(stay_local)
    try:
        file_key = storage.new_key("videos", "mp4", name_hint=title)
        thumb_key = storage.new_key("videos", "jpg", name_hint=f"{title}-preview")
    finally:
        storage.keep_local_var.reset(token)
    t_save = time.monotonic()
    await asyncio.to_thread(storage.save_many, [(file_key, result.video_bytes), (thumb_key, result.thumbnail_bytes)])
    log.info("video %s: uploaded in %.1fs (%.1f MB)", video_id, time.monotonic() - t_save, len(result.video_bytes) / 1e6)

    async with AsyncSessionLocal() as db:
        video = await db.get(Video, video_id)
        if not video:  # deleted while rendering
            await asyncio.to_thread(storage.delete_key, file_key)
            await asyncio.to_thread(storage.delete_key, thumb_key)
            return
        video.file_key = file_key
        video.thumbnail_key = thumb_key
        video.duration_seconds = result.duration_seconds
        video.width = result.width
        video.height = result.height
        video.size_bytes = len(result.video_bytes)
        video.caption_words = words_to_save
        video.cost_estimate = round((video.cost_estimate or 0.0) + extra_cost, 5)
        if mark_ready:
            video.status = "ready"
            video.progress_percent = 100
            video.progress_text = "Ready"
        video.error_message = None
        await db.commit()

    # Every render also goes into the video's own folder in videos/ as the next version (earlier versions stay there).
    try:
        dest, n = await asyncio.to_thread(video_library.file_app_video, video_id, title, result.video_bytes,
                                          result.thumbnail_bytes, source="app")
        log.info("video %s: saved as %s (version %d)", video_id, dest, n)
    except Exception:  # noqa: BLE001 -- the video itself is fine; only the folder copy failed
        log.warning("video %s: could not save the render into videos/", video_id, exc_info=True)

    for old in (old_file, old_thumb):
        if old:
            await asyncio.to_thread(storage.delete_key, old)


async def fail_interrupted_jobs() -> None:
    """Called once at server start: anything still marked as in progress was
    cut off by a restart, so mark it failed instead of leaving it spinning."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Video).where(Video.status.in_(["queued", "rendering"])))
        for video in result.scalars().all():
            video.status = "failed"
            video.progress_text = None
            video.error_message = "The server restarted while this video was being made. Press Render to try again."
        result = await db.execute(select(Video).where(Video.youtube_status == "uploading"))
        for video in result.scalars().all():
            video.youtube_status = "failed"
            video.youtube_error = "The server restarted during the upload. Please publish again."
        await db.commit()
