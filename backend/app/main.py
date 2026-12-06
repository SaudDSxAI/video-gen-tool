import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import auth, edit, images, media, settings as settings_router, usage, videos, voice, video_folders
from app.services.video_jobs import fail_interrupted_jobs

settings = get_settings()

@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Anything left "in progress" from before a restart was cut off -- mark it failed.
    try:
        await fail_interrupted_jobs()
        from app.services.storage import prune_cache
        await asyncio.to_thread(prune_cache)
    except Exception:  # noqa: BLE001 -- e.g. the tables don't exist yet before the first migration
        pass
    # songs are labelled by listening to them, in the background (new uploads + any not labelled yet)
    from app.services import music_tags
    music_task = asyncio.create_task(music_tags.worker())
    try:
        await music_tags.catch_up()
    except Exception:  # noqa: BLE001 -- e.g. before the first migration
        pass
    from app.services import claude_jobs
    claude_jobs_task = asyncio.create_task(claude_jobs.run())
    render_sweep_task = asyncio.create_task(_file_loose_renders())
    from app.services import library_sync
    library_task = asyncio.create_task(library_sync.run())   # every video in videos/ shows up in the app, and plays locally
    from app.services import edit_worker
    edit_task = asyncio.create_task(edit_worker.run())   # Studio page: renders scene clips asked for by Claude
    from app.services import app_health
    health_task = asyncio.create_task(app_health.run())   # edit_queue/_app_health.json for Claude (cli.py doctor)
    yield
    health_task.cancel()
    library_task.cancel()
    edit_task.cancel()
    render_sweep_task.cancel()
    claude_jobs_task.cancel()
    music_task.cancel()


async def _file_loose_renders() -> None:
    """A render saved straight into studio/out (e.g. `npx remotion render ... out/x.mp4`) is moved into its
    video's folder in videos/ with the next version number, as soon as the file is finished."""
    from app.services import video_library
    log = logging.getLogger("video_library")
    while True:
        try:
            for dest, n in await asyncio.to_thread(video_library.sweep, video_library.studio_root() / "out"):
                log.info("filed render %s (version %d)", dest, n)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("could not file renders from studio/out", exc_info=True)
        await asyncio.sleep(10)


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
# httpx logs every request URL at INFO, and some URLs carry keys or tokens (Meta login): keep those out of the log.
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

app = FastAPI(title="Video Gen Playground API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(settings_router.router)
app.include_router(images.router)
app.include_router(voice.router)
app.include_router(media.router)
app.include_router(videos.router)
app.include_router(usage.router)
app.include_router(video_folders.router)
app.include_router(edit.router)

# Serves the files kept on this computer: everything when S3 is not set up, and the
# "local/..." files of videos made with "keep only on this computer" when it is.
storage_root = Path(__file__).resolve().parent.parent / "storage"
storage_root.mkdir(parents=True, exist_ok=True)
class NoCacheStatic(StaticFiles):
    """StaticFiles that always makes the browser re-check the file (ETag) before using its saved copy.
    Fix (5 Dec 2026): a re-made voice/sound stem keeps the same file name, and the browser kept playing its
    old saved copy, so the Studio played the OLD voice and sounds. no-cache = always up to date."""
    async def get_response(self, path, scope):
        resp = await super().get_response(path, scope)
        resp.headers["Cache-Control"] = "no-cache"
        return resp

app.mount("/files", StaticFiles(directory=str(storage_root)), name="files")

# Local copies of files that live in S3 (videos are kept for good), so they play from this computer.
from app.services.storage import CACHE_ROOT  # noqa: E402
CACHE_ROOT.mkdir(parents=True, exist_ok=True)
app.mount("/cache-files", NoCacheStatic(directory=str(CACHE_ROOT)), name="cache-files")

# The video library (videos/ in the project folder): every video's renders, thumbnails, scripts and assets.
from app.services.video_library import videos_root  # noqa: E402
videos_root().mkdir(parents=True, exist_ok=True)
app.mount("/video-files", NoCacheStatic(directory=str(videos_root())), name="video-files")
# the sound library of the Studio page's Audio tab (every sound used in any video's Remotion composition)
_studio_public = videos_root().parent / "studio" / "public"
if _studio_public.is_dir():
    app.mount("/studio-files", NoCacheStatic(directory=str(_studio_public)), name="studio-files")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/")
async def root():
    return {"name": "Video Gen Playground API", "status": "ok"}
