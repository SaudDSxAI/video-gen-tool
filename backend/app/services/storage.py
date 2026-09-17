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


def new_key(folder: str, extension: str) -> str:
    from datetime import datetime

    stamp = datetime.utcnow().strftime("%Y/%m")
    return f"{folder}/{stamp}/{uuid.uuid4().hex}.{extension.lstrip('.')}"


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
