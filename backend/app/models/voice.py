import uuid

from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class Voiceover(Base, TimestampMixin):
    __tablename__ = "voiceovers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    client_id: Mapped[str | None] = mapped_column(String(36), index=True, nullable=True)

    title: Mapped[str] = mapped_column(String(255), default="Untitled voiceover")
    gap_ms: Mapped[int] = mapped_column(Integer, default=350)  # silence between parts when merged

    merged_file_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    merged_duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft | merged


class VoicePart(Base, TimestampMixin):
    __tablename__ = "voice_parts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    voiceover_id: Mapped[str] = mapped_column(String(36), ForeignKey("voiceovers.id", ondelete="CASCADE"), index=True)
    order_index: Mapped[int] = mapped_column(Integer, default=0)

    text: Mapped[str] = mapped_column(Text)
    voice: Mapped[str] = mapped_column(String(50), default="alloy")
    # Tuning knobs shown as simple controls in the UI; combined server-side
    # into the natural-language `instructions` sent to the TTS model.
    tuning: Mapped[dict] = mapped_column(JSON, default=dict)  # {tone, pace, emotion, style}
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)  # free-text "how it should speak"

    file_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    cost_estimate: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending | generated | failed
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)


class VoicePreset(Base, TimestampMixin):
    __tablename__ = "voice_presets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    name: Mapped[str] = mapped_column(String(255))
    voice: Mapped[str] = mapped_column(String(50))
    tuning: Mapped[dict] = mapped_column(JSON, default=dict)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
