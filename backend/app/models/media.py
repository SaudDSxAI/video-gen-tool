import uuid

from sqlalchemy import JSON, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class MediaAsset(Base, TimestampMixin):
    """A file the user brought in from outside the tool (an image, an audio
    track, or a finished video). Generated images/voiceovers already live in
    their own tables, so they are not duplicated here."""

    __tablename__ = "media_assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    client_id: Mapped[str | None] = mapped_column(String(36), index=True, nullable=True)

    kind: Mapped[str] = mapped_column(String(10), index=True)  # image | audio | video
    filename: Mapped[str] = mapped_column(String(255))
    storage_key: Mapped[str] = mapped_column(String(1024))
    mime_type: Mapped[str] = mapped_column(String(100), default="application/octet-stream")
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # music only: labels made by listening to the song (see services/music_tags.py)
    music_tags: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    analysis_status: Mapped[str | None] = mapped_column(String(12), nullable=True)   # pending | done | failed
    credit: Mapped[str | None] = mapped_column(String(500), nullable=True)            # e.g. "Music: Song by Artist"
