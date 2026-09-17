from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models.user import Setting, User
from app.security import decode_access_token, decrypt_secret

settings = get_settings()

AUTH_COOKIE_NAME = "vgp_session"


async def get_current_user(
    vgp_session: str | None = Cookie(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not vgp_session:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")
    user_id = decode_access_token(vgp_session)
    if not user_id:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired, please sign in again.")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")
    return user


async def get_openai_api_key(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> str:
    """The key the user pasted in Settings wins; otherwise fall back to the
    server's own OPENAI_API_KEY env var, if one was set."""
    result = await db.execute(select(Setting).where(Setting.user_id == user.id))
    setting = result.scalar_one_or_none()
    if setting and setting.openai_api_key_encrypted:
        return decrypt_secret(setting.openai_api_key_encrypted)
    if settings.OPENAI_API_KEY:
        return settings.OPENAI_API_KEY
    raise HTTPException(400, "No OpenAI API key set yet. Add one in Settings.")
