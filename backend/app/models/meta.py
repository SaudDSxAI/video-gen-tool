import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class MetaAccount(Base, TimestampMixin):
    """The connected Facebook Page and its Instagram Business account (for posting Reels).
    Tokens are stored encrypted, like the YouTube ones."""

    __tablename__ = "meta_accounts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), unique=True, index=True)
    user_token_encrypted: Mapped[str] = mapped_column(Text)          # long-lived (about 60 days)
    page_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    page_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    page_token_encrypted: Mapped[str | None] = mapped_column(Text, nullable=True)   # does not expire
    ig_user_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ig_username: Mapped[str | None] = mapped_column(String(255), nullable=True)
    token_expiry: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
