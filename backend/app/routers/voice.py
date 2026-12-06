import asyncio
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user, get_openai_api_key
from app.models.user import User
from app.models.voice import Voiceover, VoicePart, VoicePreset
from app.schemas import (
    PartsReorderRequest, VoicePartCreate, VoicePartGenerateRequest, VoicePartOut, VoicePartUpdate,
    VoicePresetCreate, VoicePresetOut, VoiceoverCreate, VoiceoverOut, VoiceoverUpdate,
)
from app.services import storage
from app.services import styles, voice_energy
from app.services.audio_merge import change_speed, merge_parts, wav_to_mp3
from app.services.openai_client import AVAILABLE_VOICES, build_tts_instructions, generate_speech
from app.services.pricing import estimate_tts_cost

router = APIRouter(prefix="/voice", tags=["voice"])


class VoiceSampleRequest(BaseModel):
    voice: str = "alloy"
    energy: Literal["calm", "normal", "energetic", "hyper"] | None = None
    speed: float | None = Field(default=None, ge=0.8, le=1.5)
    style: str | None = None
    custom: str | None = Field(default=None, max_length=500)


SAMPLE_TEXT = ("Did you know your phone guesses the next word before you type it? "
               "It is not magic. It is just patterns, and it is simpler than you think.")


@router.post("/sample")
async def voice_sample(payload: VoiceSampleRequest, api_key: str = Depends(get_openai_api_key), user: User = Depends(get_current_user)):
    """A few seconds of sample speech with the chosen voice, energy and speed, so you can hear it before making a video."""
    if payload.voice not in AVAILABLE_VOICES:
        raise HTTPException(400, "Unknown voice.")
    energy = voice_energy.resolve_energy(payload.style, payload.energy)
    speed = voice_energy.resolve_speed(payload.style, payload.speed)
    instructions = voice_energy.compose_instructions(styles.style_voice(payload.style), payload.custom, energy)
    try:
        wav = await generate_speech(api_key, SAMPLE_TEXT, payload.voice, instructions)
        audio = await asyncio.to_thread(lambda: wav_to_mp3(change_speed(wav, speed)))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(502, "The sample couldn't be made. Please try again.") from exc
    return Response(content=audio, media_type="audio/mpeg")


@router.get("/voices")
async def list_voices():
    return {"voices": AVAILABLE_VOICES}


def _part_out(part: VoicePart) -> VoicePartOut:
    return VoicePartOut(
        id=part.id, voiceover_id=part.voiceover_id, order_index=part.order_index, text=part.text,
        voice=part.voice, tuning=part.tuning, instructions=part.instructions,
        file_url=storage.url_for_key(part.file_url), duration_seconds=part.duration_seconds,
        cost_estimate=part.cost_estimate, status=part.status, error_message=part.error_message,
    )


async def _voiceover_out(db: AsyncSession, row: Voiceover) -> VoiceoverOut:
    result = await db.execute(
        select(VoicePart).where(VoicePart.voiceover_id == row.id).order_by(VoicePart.order_index)
    )
    parts = result.scalars().all()
    return VoiceoverOut(
        id=row.id, title=row.title, client_id=row.client_id, gap_ms=row.gap_ms,
        merged_file_url=storage.url_for_key(row.merged_file_url),
        merged_duration_seconds=row.merged_duration_seconds, status=row.status,
        created_at=row.created_at, parts=[_part_out(p) for p in parts],
    )


async def _get_owned_voiceover(db: AsyncSession, user_id: str, voiceover_id: str) -> Voiceover:
    result = await db.execute(
        select(Voiceover).where(Voiceover.id == voiceover_id, Voiceover.user_id == user_id)
    )
    row = result.scalar_one_or_none()
    if not row:
        raise HTTPException(404, "Voiceover not found.")
    return row


async def _get_owned_part(db: AsyncSession, user_id: str, part_id: str) -> VoicePart:
    result = await db.execute(select(VoicePart).where(VoicePart.id == part_id))
    part = result.scalar_one_or_none()
    if not part:
        raise HTTPException(404, "Voice part not found.")
    await _get_owned_voiceover(db, user_id, part.voiceover_id)  # ownership check
    return part


# ---------- Voiceovers ----------
@router.get("", response_model=list[VoiceoverOut])
async def list_voiceovers(
    client_id: str | None = None, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    query = select(Voiceover).where(Voiceover.user_id == user.id)
    if client_id:
        query = query.where(Voiceover.client_id == client_id)
    result = await db.execute(query.order_by(Voiceover.created_at.desc()))
    return [await _voiceover_out(db, row) for row in result.scalars().all()]


@router.post("", response_model=VoiceoverOut)
async def create_voiceover(
    payload: VoiceoverCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = Voiceover(user_id=user.id, **payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return await _voiceover_out(db, row)


@router.get("/{voiceover_id}", response_model=VoiceoverOut)
async def get_voiceover(
    voiceover_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = await _get_owned_voiceover(db, user.id, voiceover_id)
    return await _voiceover_out(db, row)


@router.patch("/{voiceover_id}", response_model=VoiceoverOut)
async def update_voiceover(
    voiceover_id: str, payload: VoiceoverUpdate,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    row = await _get_owned_voiceover(db, user.id, voiceover_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    await db.commit()
    await db.refresh(row)
    return await _voiceover_out(db, row)


@router.delete("/{voiceover_id}")
async def delete_voiceover(
    voiceover_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    row = await _get_owned_voiceover(db, user.id, voiceover_id)
    result = await db.execute(select(VoicePart).where(VoicePart.voiceover_id == row.id))
    for part in result.scalars().all():
        if part.file_url:
            storage.delete_key(part.file_url)
    if row.merged_file_url:
        storage.delete_key(row.merged_file_url)
    await db.delete(row)
    await db.commit()
    return {"ok": True}


# ---------- Parts ----------
@router.post("/{voiceover_id}/parts", response_model=VoicePartOut)
async def add_part(
    voiceover_id: str, payload: VoicePartCreate,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    voiceover = await _get_owned_voiceover(db, user.id, voiceover_id)
    result = await db.execute(select(VoicePart).where(VoicePart.voiceover_id == voiceover.id))
    next_index = len(result.scalars().all())
    part = VoicePart(
        voiceover_id=voiceover.id, order_index=next_index, text=payload.text, voice=payload.voice,
        tuning=payload.tuning.model_dump(exclude_none=True), instructions=payload.instructions,
    )
    db.add(part)
    await db.commit()
    await db.refresh(part)
    return _part_out(part)


@router.patch("/parts/{part_id}", response_model=VoicePartOut)
async def update_part(
    part_id: str, payload: VoicePartUpdate,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    part = await _get_owned_part(db, user.id, part_id)
    data = payload.model_dump(exclude_unset=True)
    if "tuning" in data and data["tuning"] is not None:
        data["tuning"] = {k: v for k, v in data["tuning"].items() if v is not None}
    for key, value in data.items():
        setattr(part, key, value)
    await db.commit()
    await db.refresh(part)
    return _part_out(part)


@router.delete("/parts/{part_id}")
async def delete_part(
    part_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    part = await _get_owned_part(db, user.id, part_id)
    if part.file_url:
        storage.delete_key(part.file_url)
    await db.delete(part)
    await db.commit()
    return {"ok": True}


@router.post("/{voiceover_id}/parts/reorder")
async def reorder_parts(
    voiceover_id: str, payload: PartsReorderRequest,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    await _get_owned_voiceover(db, user.id, voiceover_id)
    result = await db.execute(select(VoicePart).where(VoicePart.voiceover_id == voiceover_id))
    parts_by_id = {p.id: p for p in result.scalars().all()}
    for index, part_id in enumerate(payload.ordered_part_ids):
        if part_id in parts_by_id:
            parts_by_id[part_id].order_index = index
    await db.commit()
    return {"ok": True}


@router.post("/parts/{part_id}/generate", response_model=VoicePartOut)
async def generate_part_audio(
    part_id: str, payload: VoicePartGenerateRequest | None = None,
    user: User = Depends(get_current_user),
    api_key: str = Depends(get_openai_api_key), db: AsyncSession = Depends(get_db),
):
    part = await _get_owned_part(db, user.id, part_id)

    # Apply the editor's current values first, atomically with generation.
    # Previously the frontend only saved text/instructions on blur, so
    # clicking Generate right after typing could send stale (or empty)
    # text if the field hadn't lost focus yet. Sending the live values
    # with the generate request itself removes that race entirely.
    if payload is not None:
        if payload.text is not None:
            part.text = payload.text
        if payload.voice is not None:
            part.voice = payload.voice
        if payload.instructions is not None:
            part.instructions = payload.instructions or None

    if not part.text.strip():
        raise HTTPException(400, "Add some text to this part before generating.")

    instructions = build_tts_instructions(part.tuning or {}, part.instructions)
    try:
        audio_bytes = await generate_speech(api_key=api_key, text=part.text, voice=part.voice, instructions=instructions)
    except Exception as exc:  # noqa: BLE001
        part.status = "failed"
        part.error_message = str(exc)
        await db.commit()
        await db.refresh(part)
        raise HTTPException(502, f"Voice generation failed: {exc}") from exc

    old_key = part.file_url
    key = storage.new_key("voice_parts", "wav")

    def store() -> float | None:   # file + ffprobe work: in a thread, not on the event loop
        from app.services.audio_merge import get_duration_seconds
        import tempfile
        from pathlib import Path
        if old_key:
            storage.delete_key(old_key)
        storage.save_bytes(key, audio_bytes)
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "part.wav"
            p.write_bytes(audio_bytes)
            return get_duration_seconds(p)
    duration = await asyncio.to_thread(store)

    part.file_url = key
    part.duration_seconds = duration
    part.cost_estimate = estimate_tts_cost(part.text)
    part.status = "generated"
    part.error_message = None
    await db.commit()
    await db.refresh(part)
    return _part_out(part)


@router.post("/{voiceover_id}/merge", response_model=VoiceoverOut)
async def merge_voiceover(
    voiceover_id: str, output_format: str = "mp3",
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    voiceover = await _get_owned_voiceover(db, user.id, voiceover_id)
    result = await db.execute(
        select(VoicePart).where(VoicePart.voiceover_id == voiceover.id).order_by(VoicePart.order_index)
    )
    parts = result.scalars().all()
    if not parts:
        raise HTTPException(400, "Add at least one part before merging.")
    missing = [p for p in parts if p.status != "generated" or not p.file_url]
    if missing:
        raise HTTPException(400, "Every part needs to be generated before merging.")

    audio_blobs = [await asyncio.to_thread(storage.read_bytes, p.file_url) for p in parts]
    merged_bytes, duration = await asyncio.to_thread(merge_parts, audio_blobs, voiceover.gap_ms, output_format)

    if voiceover.merged_file_url:
        await asyncio.to_thread(storage.delete_key, voiceover.merged_file_url)
    key = storage.new_key("voiceovers", output_format)
    await asyncio.to_thread(storage.save_bytes, key, merged_bytes)

    voiceover.merged_file_url = key
    voiceover.merged_duration_seconds = duration
    voiceover.status = "merged"
    await db.commit()
    await db.refresh(voiceover)
    return await _voiceover_out(db, voiceover)


# ---------- Presets ----------
@router.get("/presets/all", response_model=list[VoicePresetOut])
async def list_presets(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(VoicePreset).where(VoicePreset.user_id == user.id))
    return result.scalars().all()


@router.post("/presets", response_model=VoicePresetOut)
async def create_preset(
    payload: VoicePresetCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    preset = VoicePreset(
        user_id=user.id, name=payload.name, voice=payload.voice,
        tuning=payload.tuning.model_dump(exclude_none=True), instructions=payload.instructions,
    )
    db.add(preset)
    await db.commit()
    await db.refresh(preset)
    return preset


@router.delete("/presets/{preset_id}")
async def delete_preset(
    preset_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(VoicePreset).where(VoicePreset.id == preset_id, VoicePreset.user_id == user.id))
    preset = result.scalar_one_or_none()
    if not preset:
        raise HTTPException(404, "Preset not found.")
    await db.delete(preset)
    await db.commit()
    return {"ok": True}
