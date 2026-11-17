import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class TikTokAccount(Base, TimestampMixin):
    """The connected TikTok account. Tokens are stored encrypted, like the YouTube and Meta ones."""

    __tablename__ = "tiktok_accounts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), unique=True, index=True)
    open_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    display_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    access_token_encrypted: Mapped[str] = mapped_column(Text)          # lasts about 24 hours
    refresh_token_encrypted: Mapped[str | None] = mapped_column(Text, nullable=True)   # lasts about a year
    access_expiry: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    refresh_expiry: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
