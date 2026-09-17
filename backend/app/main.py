from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.routers import auth, clients, images, library, settings as settings_router, usage, voice

settings = get_settings()

app = FastAPI(title="Video Gen Playground API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(settings_router.router)
app.include_router(clients.router)
app.include_router(images.router)
app.include_router(voice.router)
app.include_router(library.router)
app.include_router(usage.router)

# Local-dev-only static file serving for the fallback local storage folder.
# When S3 env vars are set, files are served from the bucket instead and
# this route is unused.
if not settings.uses_s3:
    storage_root = Path(__file__).resolve().parent.parent / "storage"
    storage_root.mkdir(parents=True, exist_ok=True)
    app.mount("/files", StaticFiles(directory=str(storage_root)), name="files")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/")
async def root():
    return {"name": "Video Gen Playground API", "status": "ok"}
