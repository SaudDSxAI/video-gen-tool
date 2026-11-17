"""
Thin wrapper around the OpenAI SDK. Keeps model names in one place so
they're easy to bump later, and turns the tuning controls from the UI into
the `instructions` text sent to the TTS model.
"""
import base64

from openai import AsyncOpenAI

from app.services.pricing import TEXT_MODEL

IMAGE_MODEL = "gpt-image-2.5-sunburst"  # OpenAI's most capable image model as of Sep 2026.
# Swap to "gpt-image-2.5-flare" for faster/cheaper generation if quality this good isn't needed.
TTS_MODEL = "gpt-4o-mini-tts"
ENHANCE_MODEL = TEXT_MODEL  # the same single text model as all other writing (see services/pricing.py)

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


PROMPT_ENHANCER_INSTRUCTIONS = (
    "You turn short, casual image requests into detailed prompts for an AI image "
    "generator. Expand the user's request into one rich paragraph: add concrete "
    "detail on subject, composition, lighting, camera/lens feel, color palette, "
    "mood, and background -- like a professional photographer or designer briefing "
    "a shoot. Keep every specific detail the user already gave (product, brand, "
    "text, colors, people, setting) exactly as they stated it -- never change or "
    "invent facts about their subject, only add craft and atmosphere around it. "
    "Default to photorealistic, professional quality unless the user's request "
    "implies another style (illustration, cartoon, painting, etc.), in which case "
    "lean into that style instead. Reply with only the rewritten prompt -- no "
    "preamble, no quotes, no explanation."
)


async def enhance_prompt(api_key: str, prompt: str) -> str:
    """Expands a short/basic prompt into a detailed one, the way ChatGPT quietly
    rewrites your request before generating an image. Best-effort: callers should
    fall back to the original prompt if this raises."""
    client = AsyncOpenAI(api_key=api_key)
    response = await client.chat.completions.create(
        model=ENHANCE_MODEL,
        messages=[
            {"role": "system", "content": PROMPT_ENHANCER_INSTRUCTIONS},
            {"role": "user", "content": prompt},
        ],
        reasoning_effort="low",   # reasoning models don't accept a temperature
    )
    expanded = (response.choices[0].message.content or "").strip()
    return expanded or prompt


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
