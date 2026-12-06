import asyncio
import io
import mimetypes
import zipfile
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user, get_openai_api_key
from app.models.image import ImageGeneration
from app.models.user import User
from app.schemas import ImageGenerateRequest, ImageGenerationOut
from app.services import storage
from app.services.openai_client import enhance_prompt, generate_images
from app.services.pricing import estimate_image_cost

router = APIRouter(prefix="/images", tags=["images"])


def _out(row: ImageGeneration) -> ImageGenerationOut:
    return ImageGenerationOut(
        id=row.id, prompt=row.prompt, enhanced_prompt=row.enhanced_prompt,
        size=row.size, quality=row.quality,
        background=row.background, output_format=row.output_format, count=row.count,
        file_urls=[storage.url_for_key(k) for k in row.file_urls],
        cost_estimate=row.cost_estimate, status=row.status, client_id=row.client_id,
        created_at=row.created_at,
    )


@router.post("/generate", response_model=ImageGenerationOut)
async def generate(
    payload: ImageGenerateRequest,
    user: User = Depends(get_current_user),
    api_key: str = Depends(get_openai_api_key),
    db: AsyncSession = Depends(get_db),
):
    row = ImageGeneration(
        user_id=user.id, client_id=payload.client_id, prompt=payload.prompt, size=payload.size,
        quality=payload.quality, background=payload.background, output_format=payload.output_format,
        count=payload.count, status="completed",
    )

    image_prompt = payload.prompt
    if payload.enhance:
        try:
            image_prompt = await enhance_prompt(api_key, payload.prompt)
            row.enhanced_prompt = image_prompt
        except Exception:  # noqa: BLE001 -- enhancement is a nice-to-have, never block generation on it
            image_prompt = payload.prompt

    try:
        images = await generate_images(
            api_key=api_key, prompt=image_prompt, size=payload.size, quality=payload.quality,
            background=payload.background, output_format=payload.output_format, count=payload.count,
        )
    except Exception as exc:  # noqa: BLE001 -- surfaced to the user as a plain message
        row.status = "failed"
        row.error_message = str(exc)
        db.add(row)
        await db.commit()
        await db.refresh(row)
        raise HTTPException(502, f"Image generation failed: {exc}") from exc

    keys = []
    for image_bytes in images:
        key = storage.new_key("images", payload.output_format, name_hint=payload.prompt)
        await asyncio.to_thread(storage.save_bytes, key, image_bytes)
        keys.append(key)

    row.file_urls = keys
    row.cost_estimate = estimate_image_cost(payload.size, payload.quality, payload.count)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return _out(row)


@router.get("", response_model=list[ImageGenerationOut])
async def list_images(
    client_id: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(ImageGeneration).where(ImageGeneration.user_id == user.id)
    if client_id:
        query = query.where(ImageGeneration.client_id == client_id)
    query = query.order_by(ImageGeneration.created_at.desc())
    result = await db.execute(query)
    return [_out(row) for row in result.scalars().all()]


async def _get_owned(db: AsyncSession, user_id: str, image_id: str) -> ImageGeneration:
    result = await db.execute(
        select(ImageGeneration).where(ImageGeneration.id == image_id, ImageGeneration.user_id == user_id)
    )
    row = result.scalar_one_or_none()
    if not row:
        raise HTTPException(404, "Image generation not found.")
    return row


@router.delete("/{image_id}")
async def delete_image(
    image_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = await _get_owned(db, user.id, image_id)
    for key in row.file_urls:
        storage.delete_key(key)
    await db.delete(row)
    await db.commit()
    return {"ok": True}


@router.get("/{image_id}/download-zip")
async def download_zip(
    image_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = await _get_owned(db, user.id, image_id)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, key in enumerate(row.file_urls):
            data = await asyncio.to_thread(storage.read_bytes, key)
            name = storage.display_filename(row.prompt, i, len(row.file_urls), row.output_format)
            zf.writestr(name, data)
    buffer.seek(0)
    zip_name = storage.slugify(row.prompt) + ".zip"
    return StreamingResponse(
        buffer, media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{zip_name}"'},
    )


@router.get("/{image_id}/files/{index}/download")
async def download_one(
    image_id: str, index: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = await _get_owned(db, user.id, image_id)
    if index < 0 or index >= len(row.file_urls):
        raise HTTPException(404, "That image isn't part of this generation.")
    data = await asyncio.to_thread(storage.read_bytes, row.file_urls[index])
    name = storage.display_filename(row.prompt, index, len(row.file_urls), row.output_format)
    content_type = mimetypes.guess_type(name)[0] or "application/octet-stream"
    return StreamingResponse(
        io.BytesIO(data), media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(name)}"},
    )
