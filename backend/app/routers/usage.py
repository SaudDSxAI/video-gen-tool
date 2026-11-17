from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models.client import Client
from app.models.image import ImageGeneration
from app.models.user import User
from app.models.video import Video
from app.models.voice import VoicePart, Voiceover
from app.schemas import UsageSummary

router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("/summary", response_model=UsageSummary)
async def summary(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    images_result = await db.execute(select(ImageGeneration).where(ImageGeneration.user_id == user.id))
    images = images_result.scalars().all()

    voiceovers_result = await db.execute(select(Voiceover).where(Voiceover.user_id == user.id))
    voiceovers = voiceovers_result.scalars().all()
    voiceover_ids = [v.id for v in voiceovers]

    parts: list[VoicePart] = []
    if voiceover_ids:
        parts_result = await db.execute(select(VoicePart).where(VoicePart.voiceover_id.in_(voiceover_ids)))
        parts = parts_result.scalars().all()

    clients_result = await db.execute(select(Client).where(Client.user_id == user.id))
    clients_by_id = {c.id: c.name for c in clients_result.scalars().all()}

    videos_result = await db.execute(select(Video).where(Video.user_id == user.id))
    videos = videos_result.scalars().all()

    cost_images = round(sum(i.cost_estimate for i in images), 4)
    cost_videos = round(sum(v.cost_estimate or 0.0 for v in videos), 4)
    cost_voice = round(sum(p.cost_estimate for p in parts), 4)

    by_client: dict[str, dict] = defaultdict(lambda: {"images": 0, "voice_parts": 0, "videos": 0, "cost": 0.0})
    for img in images:
        label = clients_by_id.get(img.client_id, "No client") if img.client_id else "No client"
        by_client[label]["images"] += 1
        by_client[label]["cost"] += img.cost_estimate

    voiceover_client = {v.id: v.client_id for v in voiceovers}
    for part in parts:
        client_id = voiceover_client.get(part.voiceover_id)
        label = clients_by_id.get(client_id, "No client") if client_id else "No client"
        by_client[label]["voice_parts"] += 1
        by_client[label]["cost"] += part.cost_estimate

    for video in videos:
        label = clients_by_id.get(video.client_id, "No client") if video.client_id else "No client"
        by_client[label]["videos"] += 1
        by_client[label]["cost"] += video.cost_estimate or 0.0

    return UsageSummary(
        total_images=len(images),
        total_voice_parts=len(parts),
        total_voiceovers=len(voiceovers),
        total_videos=len(videos),
        estimated_cost_total=round(cost_images + cost_voice + cost_videos, 4),
        estimated_cost_images=cost_images,
        estimated_cost_voice=cost_voice,
        estimated_cost_videos=cost_videos,
        by_client=[{"client": k, **v} for k, v in by_client.items()],
    )
