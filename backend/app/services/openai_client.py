"""
Thin wrapper around the OpenAI SDK. Keeps model names in one place so
they're easy to bump later, and turns the tuning controls from the UI into
the `instructions` text sent to the TTS model.
"""
import base64

from openai import AsyncOpenAI

IMAGE_MODEL = "gpt-image-2.5-sunburst"  # OpenAI's most capable image model as of Sep 2026.
# Swap to "gpt-image-2.5-flare" for faster/cheaper generation if quality this good isn't needed.
TTS_MODEL = "gpt-4o-mini-tts"

# Every voice OpenAI currently ships for TTS. If OpenAI adds more later,
# add the name here and it shows up in the picker automatically.
AVAILABLE_VOICES = [
    "alloy", "ash", "ballad", "coral", "echo", "fable",
    "nova", "onyx", "sage", "shimmer", "verse", "marin", "cedar",
]


def build_tts_instructions(tuning: dict, free_text: str | None) -> str | None:
    """Turn the simple tone/pace/emotion/style controls into one natural
    language instruction string the model understands."""
    parts = []
    tone = tuning.get("tone")
    pace = tuning.get("pace")
    emotion = tuning.get("emotion")
    style = tuning.get("style")
    if tone:
        parts.append(f"Tone: {tone}.")
    if pace:
        parts.append(f"Pace: {pace}.")
    if emotion:
        parts.append(f"Emotion: {emotion}.")
    if style:
        parts.append(f"Delivery style: {style}.")
    if free_text:
        parts.append(free_text.strip())
    return " ".join(parts) if parts else None


async def generate_images(
    api_key: str,
    prompt: str,
    size: str,
    quality: str,
    background: str,
    output_format: str,
    count: int,
) -> list[bytes]:
    client = AsyncOpenAI(api_key=api_key)
    response = await client.images.generate(
        model=IMAGE_MODEL,
        prompt=prompt,
        size=size,
        quality=quality,
        background=background,
        output_format=output_format,
        n=count,
    )
    return [base64.b64decode(item.b64_json) for item in response.data]


async def generate_speech(
    api_key: str,
    text: str,
    voice: str,
    instructions: str | None,
) -> bytes:
    client = AsyncOpenAI(api_key=api_key)
    kwargs = dict(model=TTS_MODEL, voice=voice, input=text, response_format="wav")
    if instructions:
        kwargs["instructions"] = instructions
    async with client.audio.speech.with_streaming_response.create(**kwargs) as response:
        return await response.read()
