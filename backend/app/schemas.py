"""All request/response shapes in one place -- small app, easier to scan."""
from datetime import datetime

from typing import Literal

from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    name: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str | None = None

    class Config:
        from_attributes = True


# ---------- Settings ----------
class SettingsOut(BaseModel):
    has_api_key: bool
    has_elevenlabs_key: bool = False
    storage: str = "local"


# ---------- Clients ----------
class ClientCreate(BaseModel):
    name: str
    brand_colors: list[str] | None = None
    notes: str | None = None


class ClientUpdate(BaseModel):
    name: str | None = None
    logo_url: str | None = None
    brand_colors: list[str] | None = None
    notes: str | None = None


class ClientOut(BaseModel):
    id: str
    name: str
    logo_url: str | None = None
    brand_colors: list[str] | None = None
    notes: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Images ----------
class ImageGenerateRequest(BaseModel):
    prompt: str = Field(min_length=1)
    size: str = "1024x1024"
    quality: str = "medium"
    background: str = "opaque"
    output_format: str = "png"
    count: int = Field(default=1, ge=1, le=4)
    client_id: str | None = None
    enhance: bool = True  # Auto-expand the prompt into a detailed one before generating.


class ImageGenerationOut(BaseModel):
    id: str
    prompt: str
    enhanced_prompt: str | None = None
    size: str
    quality: str
    background: str
    output_format: str
    count: int
    file_urls: list[str]
    cost_estimate: float
    status: str
    client_id: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Voice ----------
class VoiceTuning(BaseModel):
    tone: str | None = None
    pace: str | None = None
    emotion: str | None = None
    style: str | None = None


class VoiceoverCreate(BaseModel):
    title: str = "Untitled voiceover"
    client_id: str | None = None
    gap_ms: int = 350


class VoiceoverUpdate(BaseModel):
    title: str | None = None
    gap_ms: int | None = None


class VoicePartCreate(BaseModel):
    # No min_length: a block can be created empty and filled in afterwards --
    # the editor adds a block first, then the user types into it.
    text: str = ""
    voice: str = "alloy"
    tuning: VoiceTuning = VoiceTuning()
    instructions: str | None = None


class VoicePartUpdate(BaseModel):
    text: str | None = None
    voice: str | None = None
    tuning: VoiceTuning | None = None
    instructions: str | None = None
    order_index: int | None = None


class VoicePartGenerateRequest(BaseModel):
    """Optional overrides sent together with a generate request, so the
    editor's current on-screen text/voice/instructions are always what
    gets used -- even if they hadn't been saved yet (previously only
    saved on blur, which could race with clicking Generate)."""
    text: str | None = None
    voice: str | None = None
    instructions: str | None = None


class VoicePartOut(BaseModel):
    id: str
    voiceover_id: str
    order_index: int
    text: str
    voice: str
    tuning: dict
    instructions: str | None = None
    file_url: str | None = None
    duration_seconds: float | None = None
    cost_estimate: float
    status: str
    error_message: str | None = None

    class Config:
        from_attributes = True


class VoiceoverOut(BaseModel):
    id: str
    title: str
    client_id: str | None = None
    gap_ms: int
    merged_file_url: str | None = None
    merged_duration_seconds: float | None = None
    status: str
    created_at: datetime
    parts: list[VoicePartOut] = []

    class Config:
        from_attributes = True


class VoicePresetCreate(BaseModel):
    name: str
    voice: str
    tuning: VoiceTuning = VoiceTuning()
    instructions: str | None = None


class VoicePresetOut(BaseModel):
    id: str
    name: str
    voice: str
    tuning: dict
    instructions: str | None = None

    class Config:
        from_attributes = True


class PartsReorderRequest(BaseModel):
    ordered_part_ids: list[str]


# ---------- Library ----------
class LibraryItemCreate(BaseModel):
    kind: str = "prompt"
    title: str
    content: str
    client_id: str | None = None


class LibraryItemOut(BaseModel):
    id: str
    kind: str
    title: str
    content: str
    client_id: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Usage ----------
class UsageSummary(BaseModel):
    total_images: int
    total_voice_parts: int
    total_voiceovers: int
    total_videos: int = 0
    estimated_cost_total: float
    estimated_cost_images: float
    estimated_cost_voice: float
    estimated_cost_videos: float = 0.0   # captions (Whisper) + AI writing for videos
    by_client: list[dict]


# ---------- Media (files brought in from outside the tool) ----------
class MediaAssetOut(BaseModel):
    id: str
    kind: str
    filename: str
    url: str | None = None
    mime_type: str
    size_bytes: int
    duration_seconds: float | None = None
    width: int | None = None
    height: int | None = None
    client_id: str | None = None
    created_at: datetime
    # music only
    music_tags: dict | None = None
    analysis_status: str | None = None
    credit: str | None = None

    class Config:
        from_attributes = True


# ---------- Videos ----------
class SceneInput(BaseModel):
    """One picture in the video: either one of the tool's generated images,
    or a file the user uploaded."""
    source: Literal["generated", "media"]
    image_id: str | None = None   # generated: the ImageGeneration id
    index: int = 0                # generated: which of that generation's images
    media_id: str | None = None   # media: the uploaded file's id
    duration: float | None = Field(default=None, gt=0, le=180)  # optional weight; scenes are scaled to fit the audio


class AudioInput(BaseModel):
    source: Literal["voiceover", "media"]
    voiceover_id: str | None = None  # voiceover: a merged voiceover from the Voice studio
    media_id: str | None = None      # media: an uploaded audio file


class MusicInput(BaseModel):
    """Background music: an uploaded audio file, cropped to start..end seconds."""
    media_id: str
    start: float = Field(default=0.0, ge=0)
    end: float | None = Field(default=None, gt=0)   # None = to the end of the file
    volume: float = Field(default=0.02, ge=0.02, le=1.0)


class VideoCreate(BaseModel):
    title: str = Field(default="Untitled video", max_length=255)
    client_id: str | None = None
    scenes: list[SceneInput] = Field(min_length=1, max_length=12)
    audio: AudioInput
    music: MusicInput | None = None
    captions: bool = False
    script_text: str | None = None
    topic: str | None = None
    render: bool = True


class VideoUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=255)
    script_text: str | None = None
    captions_enabled: bool | None = None
    animated: bool | None = None
    drawing: bool | None = None
    music_volume: float | None = Field(default=None, ge=0.02, le=1.0)
    remove_music: bool | None = None
    meta_title: str | None = Field(default=None, max_length=100)
    meta_description: str | None = Field(default=None, max_length=5000)
    reels_caption: str | None = Field(default=None, max_length=2200)
    meta_tags: list[str] | None = None
    youtube_privacy: Literal["private", "unlisted", "public"] | None = None


class VideoSceneOut(BaseModel):
    image_url: str | None = None
    duration: float | None = None
    clip_url: str | None = None      # the owner's own clip that starts at this scene (own-video mode)
    clip_to: int | None = None       # 1-based last scene that clip covers
    covered_by: int | None = None    # 1-based first scene of the clip that covers this scene (not the first one)


class VideoOut(BaseModel):
    id: str
    title: str
    channel: str | None = None            # from the video's own folder (video.json); the app falls back to the first tag
    client_id: str | None = None
    source_type: str
    topic: str | None = None
    script_text: str | None = None
    status: str
    progress_percent: int
    progress_text: str | None = None
    error_message: str | None = None
    file_url: str | None = None
    thumbnail_url: str | None = None
    audio_url: str | None = None
    duration_seconds: float | None = None
    width: int | None = None
    height: int | None = None
    size_bytes: int | None = None
    cost_estimate: float
    captions_enabled: bool
    animated: bool = False
    drawing: bool = False
    social_posts: dict | None = None
    posted: dict | None = None            # hand-set "posted" marks per platform (youtube, instagram, facebook, tiktok)
    reels_caption: str | None = None
    stats: dict | None = None
    stats_updated_at: datetime | None = None
    writing_notes: dict | None = None
    music_url: str | None = None
    music_start: float = 0.0
    music_end: float | None = None
    music_volume: float = 0.02
    scenes: list[VideoSceneOut] = []
    meta_title: str | None = None
    meta_description: str | None = None
    meta_tags: list[str] | None = None
    youtube_privacy: str
    youtube_status: str
    youtube_video_id: str | None = None
    youtube_url: str | None = None
    youtube_error: str | None = None
    youtube_uploaded_at: datetime | None = None
    youtube_upload_count: int = 0
    only_on_this_computer: bool = False   # files are not in cloud storage (S3)
    folder: str | None = None             # this video's folder inside videos/ (renders, scripts, thumbnails, assets)
    warnings: list[str] = []
    created_at: datetime


class PostedIn(BaseModel):
    platform: str
    posted: bool
