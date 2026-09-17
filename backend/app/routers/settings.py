from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models.user import Setting, User
from app.schemas import SettingsOut, SettingsUpdate
from app.security import encrypt_secret

router = APIRouter(prefix="/settings", tags=["settings"])


async def _get_or_create_setting(db: AsyncSession, user_id: str) -> Setting:
    result = await db.execute(select(Setting).where(Setting.user_id == user_id))
    setting = result.scalar_one_or_none()
    if not setting:
        setting = Setting(user_id=user_id)
        db.add(setting)
        await db.commit()
        await db.refresh(setting)
    return setting


@router.get("", response_model=SettingsOut)
async def get_settings_(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    setting = await _get_or_create_setting(db, user.id)
    return SettingsOut(has_api_key=bool(setting.openai_api_key_encrypted), theme=setting.theme)


@router.put("", response_model=SettingsOut)
async def update_settings(
    payload: SettingsUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    setting = await _get_or_create_setting(db, user.id)
    if payload.openai_api_key is not None:
        # An empty string clears the stored key.
        setting.openai_api_key_encrypted = encrypt_secret(payload.openai_api_key) if payload.openai_api_key else None
    if payload.theme is not None:
        setting.theme = payload.theme
    await db.commit()
    await db.refresh(setting)
    return SettingsOut(has_api_key=bool(setting.openai_api_key_encrypted), theme=setting.theme)
