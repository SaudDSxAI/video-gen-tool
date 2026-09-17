from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.security import decode_access_token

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


async def get_openai_api_key(user: User = Depends(get_current_user)) -> str:
    """The one OpenAI key for the whole app, set as an environment variable
    (OPENAI_API_KEY) on the backend. `user` is required here only to make
    sure the caller is signed in -- the key itself doesn't vary per user."""
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            500,
            "No OpenAI API key is configured on the server. Set OPENAI_API_KEY in the "
            "backend's environment variables and restart the backend.",
        )
    return settings.OPENAI_API_KEY
