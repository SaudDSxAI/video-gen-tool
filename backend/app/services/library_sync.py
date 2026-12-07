"""
Keeps the app's Videos list in step with the video library (videos/ in the project folder).

- Every video folder that has a finished render shows up in the app by itself (no import step).
- When a newer version of a video is rendered (or loudness-fixed), the app shows the newest one.
- Every video in the app has a copy on this computer, so it plays at once (no streaming from S3):
  library videos play straight from videos/, older S3 videos get a local copy (a hard link to the
  same file in videos/ when there is one, else a one-time download).
"""
from __future__ import annotations

import asyncio
import logging
import os
import re
import shutil
from pathlib import Path

from sqlalchemy import select

from app.services import storage
from app.services import video_library as lib

log = logging.getLogger("library_sync")
INTERVAL = 30  # seconds between checks


def best_file(v: lib.VideoFolder) -> tuple[int, Path] | None:
    """The file the app should show for a video folder: the newest version that has a full render;
    its loudness-fixed copy (_publish) if there is one, else the render itself. Previews are skipped."""
    for n, files in sorted(v.versions().items(), reverse=True):
        f = files.get("publish") or files.get("video")
        if f is not None:
            return n, f
    return None


def _norm_title(s: str | None) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def _poster_for(v: lib.VideoFolder, n: int) -> Path | None:
    files = v.versions().get(n, {})
    p = files.get("poster") or files.get("thumbnail")
    if p is None:
        try:
            p = lib.make_poster(v, n)
        except Exception:  # noqa: BLE001
            p = None
    return p


def _probe(path: Path):
    from app.services.media_probe import probe_file
    try:
        return probe_file(path)
    except Exception:  # noqa: BLE001
        return None


CHANNELS = ("Easy Go", "Saud Ahmad", "LearnDigit", "General")


def _label(r) -> str | None:
    """The channel label the app shows for a video: the first tag, else the "[Channel] " start of the topic."""
    first = (r.meta_tags or [None])[0]
    for c in CHANNELS:
        if (first or "").strip().lower() == c.lower() or (r.topic or "").lower().startswith(f"[{c.lower()}]"):
            return c
    return None


def _set_label(r, channel: str) -> None:
    topic = r.topic or r.title
    for c in CHANNELS:
        if topic.lower().startswith(f"[{c.lower()}] "):
            topic = topic[len(c) + 3:]
    r.topic = f"[{channel}] {topic}"
    r.meta_tags = [channel] + [t for t in (r.meta_tags or []) if t.strip().lower() not in {c.lower() for c in CHANNELS}]


async def sync_once() -> dict:
    """One pass. Returns counts (added / linked / updated) for the log and the tests."""
    from app.database import AsyncSessionLocal
    from app.models.video import Video

    added = linked = updated = 0
    folders = await asyncio.to_thread(lib.iter_videos)
    async with AsyncSessionLocal() as db:
        rows = (await db.execute(select(Video))).scalars().all()
        by_id = {r.id: r for r in rows}
        owner = max(rows, key=lambda r: r.created_at).user_id if rows else None
        for v in folders:
            pick = await asyncio.to_thread(best_file, v)
            if pick is None:
                continue
            n, f = pick
            key = storage.lib_key(f)
            if key is None:
                continue
            m = v.manifest()
            ids = [i for i in (m.get("app_video_ids") or []) if i in by_id]
            if not ids:
                # already in the app under another record? (same file size, or same title)
                sizes = set()
                for files in v.versions().values():
                    for kind in ("video", "publish"):
                        if kind in files:
                            try:
                                sizes.add(files[kind].stat().st_size)
                            except OSError:
                                pass
                titles = {_norm_title(m.get("title")), _norm_title(m.get("youtube_title"))} - {""}
                match = next((r for r in rows if (r.size_bytes and r.size_bytes in sizes)
                              or _norm_title(r.title) in titles or _norm_title(r.meta_title) in titles), None)
                if match is not None:
                    try:
                        await asyncio.to_thread(lib.link_app_video, v, match.id)
                    except lib.UnreadableManifest as exc:   # one broken video.json must not stop the whole pass
                        log.warning("could not link %s: %s", v.rel, exc)
                        continue
                    linked += 1
                    continue
                if owner is None:
                    continue
                info = await asyncio.to_thread(_probe, f)
                poster = await asyncio.to_thread(_poster_for, v, n)
                channel = m.get("channel") or lib.playlist_channel(v)
                title = (m.get("title") or v.slug)[:255]
                video = Video(
                    user_id=owner, title=title, source_type="uploaded", scenes=[], captions_enabled=False,
                    status="ready", progress_percent=100, progress_text="Ready", file_key=key,
                    thumbnail_key=storage.lib_key(poster) if poster else None,
                    duration_seconds=getattr(info, "duration_seconds", None), width=getattr(info, "width", None),
                    height=getattr(info, "height", None), size_bytes=f.stat().st_size,
                    topic=f"[{channel}] {title}" if channel else title, meta_tags=[channel] if channel else None,
                )
                db.add(video)
                # commit right away (short write transaction): a flush here used to open a write transaction that
                # stayed open across the slow ffprobe / poster awaits of every later folder -> "database is locked"
                await db.commit()
                try:
                    await asyncio.to_thread(lib.link_app_video, v, video.id)
                except lib.UnreadableManifest as exc:   # the next pass links it (it matches by file size)
                    log.warning("could not link %s: %s", v.rel, exc)
                rows.append(video)
                by_id[video.id] = video
                added += 1
                log.info("added %s to the app (version %d)", v.rel, n)
                continue
            # linked: a library-managed video follows the newest version (and the folder's channel label)
            channel = m.get("channel") or lib.playlist_channel(v)
            for i in ids:
                r = by_id[i]
                if channel and (r.file_key or "").startswith(storage.LIB_PREFIX) and _label(r) != channel:
                    _set_label(r, channel)
                    updated += 1
                    log.info("%s is labelled %s", v.rel, channel)
                    await db.commit()   # short write transaction, before any slow await below
                if not (r.file_key or "").startswith(storage.LIB_PREFIX) or r.file_key == key:
                    continue
                # slow work (ffprobe, poster) first, with no write transaction open; then one short commit
                info = await asyncio.to_thread(_probe, f)
                poster = await asyncio.to_thread(_poster_for, v, n)
                r.file_key = key
                r.size_bytes = f.stat().st_size
                if info is not None:
                    r.duration_seconds, r.width, r.height = info.duration_seconds, info.width, info.height
                if poster:
                    r.thumbnail_key = storage.lib_key(poster)
                await db.commit()
                updated += 1
                log.info("%s now shows version %d", v.rel, n)
        await db.commit()
    return {"added": added, "linked": linked, "updated": updated}


def _link_or_copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_name(dst.name + ".part")
    try:
        os.link(src, tmp)
    except OSError:
        shutil.copyfile(src, tmp)
    os.replace(tmp, dst)


async def warm_cache_once(limit: int = 3) -> int:
    """Give S3 videos a copy on this computer (a few per pass, so the app stays quick)."""
    from app.database import AsyncSessionLocal
    from app.models.video import Video

    if not storage.settings.uses_s3:
        return 0
    async with AsyncSessionLocal() as db:
        rows = (await db.execute(select(Video).where(Video.status == "ready"))).scalars().all()
    index = await asyncio.to_thread(lib.app_id_index)
    done = 0
    for r in rows:
        for key in (r.file_key, r.thumbnail_key):
            if not key or not storage._on_s3(key) or storage.local_copy(key) is not None:
                continue
            dst = storage._cache_path(key)
            src = None
            folder = index.get(r.id)
            if folder and key == r.file_key and r.size_bytes:
                v = lib.VideoFolder(lib.videos_root() / folder)
                for files in v.versions().values():
                    for kind in ("video", "publish"):
                        p = files.get(kind)
                        if p is not None and p.stat().st_size == r.size_bytes:
                            src = p
            try:
                if src is not None:
                    await asyncio.to_thread(_link_or_copy, src, dst)
                else:
                    await asyncio.to_thread(storage.read_bytes, key)  # downloads once and keeps the copy
                done += 1
            except Exception:  # noqa: BLE001
                log.warning("could not keep a local copy of %s", key, exc_info=True)
            if done >= limit:
                return done
    return done


CHECK_EVERY = 2  # seconds between cheap "did anything change?" looks (lib.library_stamp)


def _posters_all() -> int:
    """A picture for every version of every video, whatever filed it (audit A3). Cheap when nothing is missing."""
    made = 0
    for v in lib.iter_videos():
        try:
            made += len(lib.ensure_posters(v))
        except Exception:  # noqa: BLE001 -- one bad folder must not stop the others; logged, retried on its next change
            log.warning("could not make a poster for %s", v.rel, exc_info=True)
    return made


async def run() -> None:
    """Audit A2 (6 Dec 2026): files used to appear up to 30 s late. Now the library is looked at every 2 s (one stat
    per folder) and synced the moment anything changed -- a version filed by the app, a render, a file Saud copied in by
    hand. The full pass still runs every INTERVAL seconds as a safety net."""
    last_stamp, last_full = None, 0.0
    loop = asyncio.get_running_loop()
    while True:
        stamp = last_stamp
        try:
            stamp = await asyncio.to_thread(lib.library_stamp)
            if stamp != last_stamp or loop.time() - last_full >= INTERVAL:
                made = await asyncio.to_thread(_posters_all)
                res = await sync_once()
                if made:
                    res["posters"] = made
                if any(res.values()):
                    log.info("library sync: %s", res)
                await warm_cache_once()
                # posters change the folder's time: take the stamp AFTER the work, so it does not run twice
                last_stamp, last_full = await asyncio.to_thread(lib.library_stamp), loop.time()
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("library sync failed", exc_info=True)
            last_stamp, last_full = stamp, loop.time()   # a failing pass waits for the next change or INTERVAL, never spins
        await asyncio.sleep(CHECK_EVERY)
