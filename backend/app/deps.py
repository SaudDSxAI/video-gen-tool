from fastapi import Cookie, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.security import decode_access_token

settings = get_settings()

AUTH_COOKIE_NAME = "vgp_session"


LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost"}


async def get_current_user(
    request: Request,
    vgp_session: str | None = Cookie(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    """No login screen any more (Saud, 14 Nov 2026: the app runs only on his Mac).
    A request from this computer itself is signed in as the owner (the first user in the database).
    A request from any other machine on the network still needs a valid session cookie."""
    if vgp_session:
        user_id = decode_access_token(vgp_session)
        if user_id:
            user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
            if user:
                return user
    host = request.client.host if request.client else ""
    if host in LOCAL_HOSTS:
        owner = (await db.execute(select(User).order_by(User.created_at).limit(1))).scalar_one_or_none()
        if owner:
            return owner
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "No user in the database yet.")
    raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")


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
