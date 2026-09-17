"""
File storage. Uses an S3-compatible bucket when S3_* env vars are set
(the recommended, Railway-safe path -- Railway's own disk is wiped on every
deploy). Falls back to a local ./storage folder for development.

Every function returns/accepts a "storage key" (a relative path like
"images/2026/09/abc.png"). `url_for_key` turns that into something the
frontend can fetch: a public bucket URL, or a local static path.
"""
import mimetypes
import os
import re
import uuid
from pathlib import Path

import boto3
from botocore.client import Config

from app.config import get_settings

settings = get_settings()
LOCAL_STORAGE_ROOT = Path(__file__).resolve().parent.parent.parent / "storage"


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
        config=Config(signature_version="s3v4"),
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
    return f"{folder}/{stamp}/{base}.{extension.lstrip('.')}"


def display_filename(name_hint: str, index: int, count: int, extension: str) -> str:
    """A meaningful filename for a downloaded file -- distinct per item when
    a generation produced more than one (e.g. "a-cat-in-a-hat-2.png")."""
    slug = slugify(name_hint)
    suffix = f"-{index + 1}" if count > 1 else ""
    return f"{slug}{suffix}.{extension.lstrip('.')}"


def save_bytes(key: str, data: bytes) -> str:
    content_type = mimetypes.guess_type(key)[0] or "application/octet-stream"
    if settings.uses_s3:
        _s3_client().put_object(Bucket=settings.S3_BUCKET, Key=key, Body=data, ContentType=content_type)
    else:
        path = LOCAL_STORAGE_ROOT / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return key


def read_bytes(key: str) -> bytes:
    if settings.uses_s3:
        obj = _s3_client().get_object(Bucket=settings.S3_BUCKET, Key=key)
        return obj["Body"].read()
    path = LOCAL_STORAGE_ROOT / key
    return path.read_bytes()


def delete_key(key: str) -> None:
    if settings.uses_s3:
        _s3_client().delete_object(Bucket=settings.S3_BUCKET, Key=key)
    else:
        path = LOCAL_STORAGE_ROOT / key
        if path.exists():
            os.remove(path)


def url_for_key(key: str | None) -> str | None:
    if not key:
        return None
    if settings.uses_s3:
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
