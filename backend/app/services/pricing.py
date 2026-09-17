"""
Rough cost estimates only -- OpenAI's prices change and vary by size/quality
tier. These numbers are a reasonable starting point as of late 2026; treat
them as approximate and update here whenever OpenAI's pricing page changes.
Nothing in the app depends on these being exact -- they only drive the
"estimated cost" numbers shown on the Usage page.
"""

# USD per generated image, by (size, quality). Falls back to DEFAULT_IMAGE_PRICE.
IMAGE_PRICE_TABLE: dict[tuple[str, str], float] = {
    ("1024x1024", "low"): 0.02,
    ("1024x1024", "medium"): 0.07,
    ("1024x1024", "high"): 0.19,
    ("1024x1536", "low"): 0.03,
    ("1024x1536", "medium"): 0.11,
    ("1024x1536", "high"): 0.29,
    ("1536x1024", "low"): 0.03,
    ("1536x1024", "medium"): 0.11,
    ("1536x1024", "high"): 0.29,
}
DEFAULT_IMAGE_PRICE = 0.07

# USD per 1M characters of input text for the TTS model (rough estimate).
TTS_PRICE_PER_1M_CHARS = 15.0


def estimate_image_cost(size: str, quality: str, count: int) -> float:
    price = IMAGE_PRICE_TABLE.get((size, quality), DEFAULT_IMAGE_PRICE)
    return round(price * count, 4)


def estimate_tts_cost(text: str) -> float:
    return round((len(text) / 1_000_000) * TTS_PRICE_PER_1M_CHARS, 5)
