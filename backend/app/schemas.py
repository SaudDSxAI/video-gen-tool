"""All request/response shapes in one place -- small app, easier to scan."""
from datetime import datetime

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
    estimated_cost_total: float
    estimated_cost_images: float
    estimated_cost_voice: float
    by_client: list[dict]
