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
    tasks = [asyncio.create_task(_supervised("music_tags", music_tags.worker))]
    try:
        await music_tags.catch_up()
    except Exception:  # noqa: BLE001 -- e.g. before the first migration
        pass
    from app.services import claude_jobs, library_sync, edit_worker, app_health
    tasks += [
        asyncio.create_task(_supervised("claude_jobs", claude_jobs.run)),
        asyncio.create_task(_supervised("script_jobs", claude_jobs.run_scripts)),   # same queue, script lane (audit H)
        asyncio.create_task(_supervised("render_sweep", _file_loose_renders)),
        asyncio.create_task(_supervised("library_sync", library_sync.run)),   # every video in videos/ shows up in the app, and plays locally
        asyncio.create_task(_supervised("edit_worker", edit_worker.run)),     # Studio page: renders scene clips asked for by Claude
        asyncio.create_task(_supervised("app_health", app_health.run)),       # edit_queue/_app_health.json for Claude (cli.py doctor)
    ]
    yield
    for t in tasks:
        t.cancel()
    # wait for them to finish cleaning up (edit_worker stops its running render instead of orphaning it)
    await asyncio.gather(*tasks, return_exceptions=True)
    try:
        from app.services import remotion_render
        await asyncio.to_thread(remotion_render.stop_all)
    except Exception:  # noqa: BLE001
        pass


async def _supervised(name: str, make) -> None:
    """Runs one background loop forever: if it ever crashes (or returns), log it and start it again."""
    log = logging.getLogger("background")
    while True:
        try:
            await make()
            log.warning("background task %s stopped by itself; starting it again", name)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.exception("background task %s crashed; starting it again in 10s", name)
        await asyncio.sleep(10)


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
# every warning/error of the background loops is also kept where Saud sees it (Home page, cli.py doctor): audit G1
from app.services import problems as _problems  # noqa: E402
_problems.install()

app = FastAPI(title="Video Gen Playground API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys([settings.FRONTEND_URL, "http://localhost:3010", "http://127.0.0.1:3010"])),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(settings_router.router)
app.include_router(video_folders.router)
app.include_router(edit.router)
# The old image / voice / media / video-generator / usage pages were removed from the app; nothing calls these APIs
# any more (frontend, studio_mcp, tools checked 7 Dec 2026). Hidden, not deleted: set LEGACY_ROUTES=1 in backend/.env
# to bring them back. See docs/CLEANUP.md.
import os as _os  # noqa: E402


def _legacy_routes() -> bool:
    if _os.environ.get("LEGACY_ROUTES") == "1":
        return True
    try:
        env = (Path(__file__).resolve().parent.parent / ".env").read_text(encoding="utf-8", errors="replace")
    except OSError:
        return False
    return any(ln.strip().replace(" ", "") == "LEGACY_ROUTES=1" for ln in env.splitlines())


if _legacy_routes():
    for _r in (images, voice, media, videos, usage):
        app.include_router(_r.router)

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
