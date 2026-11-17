from fastapi import APIRouter, Depends

from app.config import get_settings
from app.deps import get_current_user
from app.models.user import User
from app.schemas import SettingsOut

router = APIRouter(prefix="/settings", tags=["settings"])
settings = get_settings()


@router.get("", response_model=SettingsOut)
async def get_settings_(user: User = Depends(get_current_user)):
    """Reports whether the server has an OpenAI key configured. There's
    nothing to update here -- the key itself lives only in the backend's
    OPENAI_API_KEY environment variable."""
    return SettingsOut(
        has_api_key=bool(settings.OPENAI_API_KEY),
        has_elevenlabs_key=bool(settings.ELEVENLABS_API_KEY),
        storage="s3" if settings.uses_s3 else "local",
    )
