"""
Prices of the OpenAI models this tool uses (checked October 2026; update here if OpenAI changes them).
Everything that shows or records a cost reads from this one file.

  Writing (facts, script, editor, agent, WhatsApp, YouTube text): gpt-6.1-sol   $2 in / $0.10 cached in / $10 out per 1M tokens
  Pictures: gpt-image-2.5-sunburst (output tokens $30 per 1M; per picture below)
  Voice:    gpt-4o-mini-tts   about $0.015 per minute of speech ($0.60 per 1M text tokens + $12 per 1M audio tokens)
  Listening (captions + picture timing, WhatsApp voice notes): whisper-1   $0.006 per minute
"""

TEXT_MODEL = "gpt-6.1-sol"
TEXT_PRICE_IN = 2.00 / 1_000_000
TEXT_PRICE_CACHED_IN = 0.10 / 1_000_000
TEXT_PRICE_OUT = 10.00 / 1_000_000

# USD per picture: image output tokens x $30/1M (OpenAI's own token counts per size and quality).
# A portrait 1024x1536 picture uses FEWER tokens than a square one.
IMAGE_OUTPUT_PRICE: dict[tuple[str, str], float] = {
    ("1024x1536", "low"): 0.0047, ("1024x1536", "medium"): 0.0103, ("1024x1536", "high"): 0.0412,
    ("1536x1024", "low"): 0.0047, ("1536x1024", "medium"): 0.0103, ("1536x1024", "high"): 0.0412,
    ("1024x1024", "low"): 0.0059, ("1024x1024", "medium"): 0.0132, ("1024x1024", "high"): 0.0527,
}
IMAGE_PROMPT_COST = 0.002      # the picture description itself: about 400 text tokens x $5/1M
DEFAULT_IMAGE_SIZE = "1024x1536"

# Per-token prices of the picture model, used to cost a picture from the token counts OpenAI returns with it.
# Output matches IMAGE_OUTPUT_PRICE above ($30/1M). The input prices are assumptions (gpt-image family pattern): check them
# on OpenAI's pricing page and update here if they differ. The raw token counts are always recorded, so costs can be recomputed.
IMAGE_TEXT_IN_PER_TOKEN = 5.00 / 1_000_000
IMAGE_IMAGE_IN_PER_TOKEN = 10.00 / 1_000_000
IMAGE_OUT_PER_TOKEN = 30.00 / 1_000_000

TTS_PER_MINUTE = 0.015
WHISPER_PER_MINUTE = 0.006
WORDS_PER_SECOND = 2.3

# Typical tokens of one call (input, output incl. thinking), used only for estimates BEFORE a video is made.
# After a call, the real token counts from OpenAI are used instead (see ai_writer._chat_json).
TYPICAL_CALLS = {
    "facts": (1_200, 2_500),     # fact sheet (careful thinking)
    "script": (3_800, 2_500),    # script + picture ideas
    "editor": (4_500, 3_000),    # editor / fact check (careful thinking)
    "audit": (4_500, 2_500),     # final consistency check of the whole script
    "youtube": (1_000, 600),     # title, description, hashtags
    "agent": (2_200, 1_200),     # the agent's plan (Ask the agent / WhatsApp)
    "chat": (2_000, 400),        # one WhatsApp planning message
}


def text_cost(prompt_tokens: int, completion_tokens: int, cached_tokens: int = 0) -> float:
    fresh = max(prompt_tokens - cached_tokens, 0)
    return fresh * TEXT_PRICE_IN + cached_tokens * TEXT_PRICE_CACHED_IN + completion_tokens * TEXT_PRICE_OUT


def typical_cost(*calls: str) -> float:
    return sum(text_cost(*TYPICAL_CALLS[c]) for c in calls)


def image_price(size: str, quality: str) -> float:
    out = IMAGE_OUTPUT_PRICE.get((size, quality)) or IMAGE_OUTPUT_PRICE[(DEFAULT_IMAGE_SIZE, "medium")]
    return out + IMAGE_PROMPT_COST


def estimate_image_cost(size: str, quality: str, count: int) -> float:
    return round(image_price(size, quality) * count, 5)


def estimate_tts_cost(text: str) -> float:
    seconds = len((text or "").split()) / WORDS_PER_SECOND
    return round(seconds / 60 * TTS_PER_MINUTE, 5)


def estimate_video_cost(
    pictures: int, quality: str, seconds: int, captions: bool = True, youtube_text: bool = True,
    ai_pictures: bool = True, ai_voice: bool = True, ai_script: bool = True, facts_ready: bool = False,
    size: str = DEFAULT_IMAGE_SIZE,
) -> dict:
    """Cost of ONE video, step by step (USD)."""
    writing = typical_cost("script", "editor", "audit") + (0 if facts_ready else typical_cost("facts")) if ai_script else 0.0
    parts = {
        "pictures": image_price(size, quality) * pictures if ai_pictures else 0.0,
        "writing": writing,
        "voice": seconds / 60 * TTS_PER_MINUTE if ai_voice else 0.0,
        # the voice is listened to for picture timing when there are 2+ pictures, and for captions
        "listening": seconds / 60 * WHISPER_PER_MINUTE if (captions or (ai_voice and pictures > 1)) else 0.0,
        "youtube_text": typical_cost("youtube") if youtube_text else 0.0,
    }
    out = {k: round(v, 4) for k, v in parts.items()}
    out["total"] = round(sum(parts.values()), 4)
    return out


def public_prices() -> dict:
    """What the browser needs to show live estimates (same numbers as the server)."""
    return {
        "text_model": TEXT_MODEL,
        "image_model": "gpt-image-2.5-sunburst",
        "image": {q: round(image_price(DEFAULT_IMAGE_SIZE, q), 5) for q in ("low", "medium", "high")},
        "writing_with_facts": round(typical_cost("facts", "script", "editor", "audit"), 5),
        "writing_facts_ready": round(typical_cost("script", "editor", "audit"), 5),
        "youtube_text": round(typical_cost("youtube"), 5),
        "agent_plan": round(typical_cost("agent", "facts"), 5),
        "tts_per_minute": TTS_PER_MINUTE,
        "whisper_per_minute": WHISPER_PER_MINUTE,
    }
