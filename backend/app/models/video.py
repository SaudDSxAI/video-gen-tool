import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, TimestampMixin


class Video(Base, TimestampMixin):
    """One finished (or in-progress) video. Either assembled by the tool from
    images + audio, or a finished video the user uploaded."""

    __tablename__ = "videos"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), index=True)
    client_id: Mapped[str | None] = mapped_column(String(36), index=True, nullable=True)

    title: Mapped[str] = mapped_column(String(255), default="Untitled video")
    source_type: Mapped[str] = mapped_column(String(20), default="assembled")  # assembled | uploaded
    topic: Mapped[str | None] = mapped_column(Text, nullable=True)
    script_text: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Inputs for an assembled video. Files are copied into this video's own
    # storage keys when it is created, so deleting a source image later
    # can never break an existing video.
    scenes: Mapped[list] = mapped_column(JSON, default=list)  # [{"image_key": str, "duration": float|None}]
    audio_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    voiceover_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    captions_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    writing_notes: Mapped[dict | None] = mapped_column(JSON, nullable=True)   # how the script was made: decisions, facts, editor + final check notes
    animated: Mapped[bool] = mapped_column(Boolean, default=True)   # animated style (Remotion) or the classic render
    drawing: Mapped[bool] = mapped_column(Boolean, default=False)   # drawing effect: each picture is drawn with a pen first (animated style only)
    # Optional background music (its own copy in storage), cropped to start..end seconds
    music_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    music_start: Mapped[float] = mapped_column(Float, default=0.0)
    music_end: Mapped[float | None] = mapped_column(Float, nullable=True)  # None = to the end of the file
    music_volume: Mapped[float] = mapped_column(Float, default=0.02)         # 0..1, relative to the voice
    caption_words: Mapped[list | None] = mapped_column(JSON, nullable=True)  # [{"word","start","end"}]

    # Render state
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft | queued | rendering | ready | failed
    progress_percent: Mapped[int] = mapped_column(Integer, default=0)
    progress_text: Mapped[str | None] = mapped_column(String(255), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Result
    file_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    thumbnail_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cost_estimate: Mapped[float] = mapped_column(Float, default=0.0)

    # Publishing text
    meta_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    meta_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    meta_tags: Mapped[list | None] = mapped_column(JSON, nullable=True)

    # YouTube
    youtube_privacy: Mapped[str] = mapped_column(String(20), default="private")  # private | unlisted | public
    youtube_status: Mapped[str] = mapped_column(String(20), default="none")  # none | uploading | uploaded | failed
    youtube_video_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    youtube_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    youtube_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    youtube_uploaded_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)   # last successful upload
    youtube_upload_count: Mapped[int] = mapped_column(Integer, default=0)                    # how many times uploaded
    # Instagram / Facebook Reels: {"instagram": {"status", "url", "error", "at", "media_id"}, "facebook": {...}}
    social_posts: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    posted: Mapped[dict | None] = mapped_column(JSON, nullable=True)          # marks Saud sets by hand: {"youtube": true, "instagram": false, ...}
    reels_caption: Mapped[str | None] = mapped_column(Text, nullable=True)     # short caption for Instagram/Facebook Reels
    stats: Mapped[dict | None] = mapped_column(JSON, nullable=True)            # last numbers per platform (see services/stats.py)
    stats_updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
