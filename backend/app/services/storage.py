"""
File storage. Uses an S3-compatible bucket when S3_* env vars are set
(the recommended, Railway-safe path -- Railway's own disk is wiped on every
deploy). Falls back to a local ./storage folder for development.

Every function returns/accepts a "storage key" (a relative path like
"images/2026/09/abc.png"). `url_for_key` turns that into something the
frontend can fetch: a public bucket URL, or a local static path.
"""
import contextvars
import mimetypes
import os
import re
import shutil
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import boto3
from botocore.client import Config

from app.config import get_settings

settings = get_settings()
LOCAL_STORAGE_ROOT = Path(__file__).resolve().parent.parent.parent / "storage"
# When files live in S3, a copy is also kept on this computer, so a file that was just
# made is never downloaded again (S3 can be far away and slow).
CACHE_ROOT = Path(__file__).resolve().parent.parent.parent / "storage_cache"
CACHE_DAYS = 3

# Files whose key starts with this are kept ONLY on this computer (never sent to S3).
LOCAL_PREFIX = "local/"
# Set to True while a video is being made with "keep only on this computer" switched on.
keep_local_var: contextvars.ContextVar[bool] = contextvars.ContextVar("keep_local", default=False)


# Files whose key starts with this live in the video library (videos/ in the project folder):
# "lib/<folder>/<file>". They are never copied to S3 and the app never deletes them.
LIB_PREFIX = "lib/"
# File types that are kept in the local cache for good (so they always play from this computer).
KEEP_CACHED = {".mp4", ".mov", ".m4v", ".webm"}


def _videos_root() -> Path:
    from app.services.video_library import videos_root
    return videos_root()


def _on_s3(key: str) -> bool:
    return settings.uses_s3 and not key.startswith(LOCAL_PREFIX) and not key.startswith(LIB_PREFIX)


def _local_path(key: str) -> Path:
    """Where a key that is NOT on S3 lives on this computer."""
    if key.startswith(LIB_PREFIX):
        p = _videos_root() / key[len(LIB_PREFIX):]
        if not p.exists():
            from app.services.video_library import remap_rel
            p = _videos_root() / remap_rel(key[len(LIB_PREFIX):])
        return p
    return LOCAL_STORAGE_ROOT / key


def lib_key(path: Path) -> str | None:
    """The storage key for a file inside videos/ (None if the file is somewhere else)."""
    try:
        rel = Path(path).resolve().relative_to(_videos_root().resolve())
    except (ValueError, OSError):
        return None
    return LIB_PREFIX + rel.as_posix()


def local_copy(key: str | None) -> Path | None:
    """A copy of this file on this computer, if there is one (the file itself, or the S3 cache copy)."""
    if not key:
        return None
    p = _cache_path(key) if _on_s3(key) else _local_path(key)
    try:
        return p if p.is_file() else None
    except OSError:
        return None


def is_local_key(key: str | None) -> bool:
    return bool(key) and key.startswith(LOCAL_PREFIX)


@lru_cache(maxsize=1)
def _s3_client():
    # A blank string in .env (S3_ENDPOINT_URL=) reaches here as "", not None --
    # boto3 treats "" as an invalid endpoint instead of "use the AWS default",
    # so we normalize it. Blank/unset means real AWS S3; only set this to an
    # actual URL for an S3-compatible service like Cloudflare R2.
    endpoint_url = settings.S3_ENDPOINT_URL or None
    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        region_name=settings.S3_REGION,
        aws_access_key_id=settings.S3_ACCESS_KEY_ID,
        aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4", max_pool_connections=20),  # one shared, reused connection pool
    )


def slugify(text: str, max_len: int = 50) -> str:
    """Turn free text (like a prompt) into a short, filename-safe slug:
    lowercase, letters/numbers/hyphens only, no repeated or trailing
    hyphens. Falls back to "file" if there's nothing usable left."""
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    slug = slug[:max_len].strip("-")
    return slug or "file"


def new_key(folder: str, extension: str, name_hint: str | None = None) -> str:
    """Build a storage key. With a name_hint (e.g. the prompt that produced
    this file), the filename is a readable slug plus a short unique suffix
    (so two files from the same prompt never collide) instead of a bare
    UUID -- makes both the bucket and any downloaded file easy to recognize."""
    from datetime import datetime

    stamp = datetime.utcnow().strftime("%Y/%m")
    unique = uuid.uuid4().hex[:8]
    if name_hint:
        base = f"{slugify(name_hint)}-{unique}"
    else:
        base = uuid.uuid4().hex
    prefix = LOCAL_PREFIX if keep_local_var.get() else ""
    return f"{prefix}{folder}/{stamp}/{base}.{extension.lstrip('.')}"


def display_filename(name_hint: str, index: int, count: int, extension: str) -> str:
    """A meaningful filename for a downloaded file -- distinct per item when
    a generation produced more than one (e.g. "a-cat-in-a-hat-2.png")."""
    slug = slugify(name_hint)
    suffix = f"-{index + 1}" if count > 1 else ""
    return f"{slug}{suffix}.{extension.lstrip('.')}"


def _cache_path(key: str) -> Path:
    return CACHE_ROOT / key


def _cache_write(key: str, data: bytes) -> None:
    try:
        path = _cache_path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    except OSError:
        pass  # the cache is only a speed-up


def prune_cache() -> None:
    """Remove cached copies older than a few days (the real files stay in S3)."""
    if not CACHE_ROOT.exists():
        return
    cutoff = time.time() - CACHE_DAYS * 86400
    for path in CACHE_ROOT.rglob("*"):
        try:
            if path.is_file() and path.suffix.lower() not in KEEP_CACHED and path.stat().st_mtime < cutoff:
                path.unlink()
        except OSError:
            pass


def save_bytes(key: str, data: bytes) -> str:
    content_type = mimetypes.guess_type(key)[0] or "application/octet-stream"
    if _on_s3(key):
        _s3_client().put_object(Bucket=settings.S3_BUCKET, Key=key, Body=data, ContentType=content_type)
        _cache_write(key, data)
    else:
        path = _local_path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return key


def read_bytes(key: str) -> bytes:
    if _on_s3(key):
        cached = _cache_path(key)
        if cached.exists():
            return cached.read_bytes()
        obj = _s3_client().get_object(Bucket=settings.S3_BUCKET, Key=key)
        data = obj["Body"].read()
        _cache_write(key, data)
        return data
    return _local_path(key).read_bytes()


def copy_key(src: str, dst: str) -> str:
    """Copy a stored file. In S3 the copy happens inside S3 itself (nothing is uploaded again)."""
    if _on_s3(src) and _on_s3(dst):
        content_type = mimetypes.guess_type(dst)[0] or "application/octet-stream"
        _s3_client().copy_object(
            Bucket=settings.S3_BUCKET, Key=dst, CopySource={"Bucket": settings.S3_BUCKET, "Key": src},
            ContentType=content_type, MetadataDirective="REPLACE",
        )
        if _cache_path(src).exists():
            try:
                _cache_path(dst).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(_cache_path(src), _cache_path(dst))
            except OSError:
                pass
    elif not _on_s3(src) and not _on_s3(dst):
        dst_path = _local_path(dst)
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(_local_path(src), dst_path)
    else:  # between this computer and S3: read and save (rare)
        save_bytes(dst, read_bytes(src))
    return dst


_pool = ThreadPoolExecutor(max_workers=8)


def save_many(items: list[tuple[str, bytes]]) -> None:
    """Save several files at the same time (much faster than one by one when S3 is far away)."""
    list(_pool.map(lambda kv: save_bytes(*kv), items))


def delete_key(key: str) -> None:
    if _on_s3(key):
        _s3_client().delete_object(Bucket=settings.S3_BUCKET, Key=key)
        try:
            _cache_path(key).unlink(missing_ok=True)
        except OSError:
            pass
    elif key.startswith(LIB_PREFIX):
        return  # files in the video library belong to the library: the app never deletes them
    else:
        path = LOCAL_STORAGE_ROOT / key
        if path.exists():
            os.remove(path)


def move_to_cloud(key: str) -> str:
    """Send a file that lives only on this computer to S3 and remove the local copy.
    Returns the new key (the same path without the local/ prefix)."""
    if not settings.uses_s3:
        raise RuntimeError("Cloud storage (S3) is not set up.")
    if not is_local_key(key):
        return key
    new = key[len(LOCAL_PREFIX):]
    save_bytes(new, read_bytes(key))
    delete_key(key)
    return new


def _quote(key: str) -> str:
    from urllib.parse import quote
    return quote(key, safe="/")


def url_for_key(key: str | None) -> str | None:
    if not key:
        return None
    if key.startswith(LIB_PREFIX):
        # Served by the /video-files route (main.py) straight from videos/ on this computer.
        return f"/video-files/{_quote(key[len(LIB_PREFIX):])}"
    if _on_s3(key) and _cache_path(key).is_file():
        # A copy is on this computer: play it from here (instant, no download from S3).
        return f"/cache-files/{_quote(key)}"
    if _on_s3(key):
        if settings.S3_PUBLIC_URL_BASE:
            return f"{settings.S3_PUBLIC_URL_BASE.rstrip('/')}/{key}"
        # Signed URL, valid for an hour -- used when the bucket isn't public.
        return _s3_client().generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.S3_BUCKET, "Key": key},
            ExpiresIn=3600,
        )
    # Served by the /files route defined in main.py during local dev.
    return f"/files/{key}"
