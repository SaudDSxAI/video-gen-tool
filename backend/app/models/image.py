import uuid

from sqlalchemy import JSON, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class ImageGeneration(Base, TimestampMixin):
    __tablename__ = "image_generations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    client_id: Mapped[str | None] = mapped_column(String(36), index=True, nullable=True)

    prompt: Mapped[str] = mapped_column(Text)
    enhanced_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    size: Mapped[str] = mapped_column(String(20), default="1024x1024")
    quality: Mapped[str] = mapped_column(String(20), default="standard")
    background: Mapped[str] = mapped_column(String(20), default="opaque")
    output_format: Mapped[str] = mapped_column(String(10), default="png")
    count: Mapped[int] = mapped_column(Integer, default=1)

    file_urls: Mapped[list] = mapped_column(JSON, default=list)  # storage keys/urls
    cost_estimate: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(20), default="completed")  # completed | failed
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
