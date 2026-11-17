"""
How energetic the AI voice sounds, and how fast it talks.

- ENERGY levels each hide a detailed delivery brief in the structured format the OpenAI speech model follows best
  (affect, tone, pacing, emotion, pauses, emphasis).
- SPEED is applied to the finished audio (pitch stays the same), because the model's own speed setting is unreliable.
- A content style (Punchy, Calm ...) gives a default energy and speed. Anything you choose yourself wins.
"""
from dataclasses import dataclass

DEFAULT_ENERGY = "energetic"
DEFAULT_SPEED = 1.1
MIN_SPEED, MAX_SPEED = 0.8, 1.5


@dataclass(frozen=True)
class Energy:
    id: str
    label: str
    blurb: str
    brief: str


ENERGY_LEVELS: list[Energy] = [
    Energy("calm", "Calm", "Soft, slow, relaxed",
           "Voice Affect: soft, warm and reassuring. Tone: gentle and unhurried. Pacing: slow and even, with comfortable pauses "
           "between sentences. Emotion: quiet confidence, no excitement. Emphasis: light and smooth on key words. "
           "Pauses: a full breath after each idea."),
    Energy("normal", "Normal", "Clear, natural, steady",
           "Voice Affect: clear, friendly and natural, like a good presenter. Tone: warm and confident. Pacing: steady, "
           "natural conversational speed. Emotion: mild interest. Emphasis: moderate on key words. "
           "Pauses: short and natural between ideas."),
    Energy("energetic", "Energetic", "Lively, upbeat, keeps attention",
           "Voice Affect: bright, animated and full of life, like a top social-media creator telling a friend something "
           "surprising. Tone: upbeat, curious and excited. Pacing: quick and punchy, brisk delivery with no dragging; slow "
           "down only for the big reveal. Emotion: real enthusiasm and a smile in the voice; vary the pitch a lot so it "
           "never sounds flat or read out. Emphasis: strong stress on the surprising or important words. "
           "Pauses: very short beats, and one small pause right before a key point."),
    Energy("hyper", "Hyper", "Very fast and excited",
           "Voice Affect: high-energy, thrilled and dynamic, like a hype creator who cannot wait to share this. "
           "Tone: excited, playful and intense. Pacing: fast and rapid-fire, sentences land quickly one after another, "
           "still perfectly clear. Emotion: big enthusiasm, wide pitch changes, lots of expression, never monotone. "
           "Emphasis: punch the key words hard. Pauses: tiny, only to let a big moment land."),
]

ENERGY_IDS = {e.id for e in ENERGY_LEVELS}
_BY_ID = {e.id: e for e in ENERGY_LEVELS}

# default (energy, speed) for each content style
NORMAL_SPEED = 1.0

STYLE_DEFAULTS = {
    "punchy": ("energetic", 1.12), "formal": ("normal", 1.0), "teacher": ("normal", 1.03), "funny": ("energetic", 1.08),
    "story": ("normal", 1.03), "wow": ("energetic", 1.12), "myth": ("energetic", 1.08), "kid": ("energetic", 1.03),
    "motivation": ("energetic", 1.08), "news": ("normal", 1.05), "calm": ("calm", 1.0), "dramatic": ("normal", 1.03),
    "howto": ("energetic", 1.08), "simple": ("normal", 1.0), "friendly": ("normal", 1.05),
}

# Added to every voice brief: the script is read in ONE take, so it must flow like one real talk.
FLOW_BRIEF = (
    "Delivery: read the whole script as one continuous, natural talk by one person, not as separate lines. "
    "Keep each sentence flowing smoothly to its end. Pause only at full stops, question marks and real commas, "
    "never in the middle of a phrase. Keep the same voice, tone and energy from the first word to the last. "
    "Say every word completely, including its last sound: never rush, swallow or clip the end of a word, "
    "especially long words and plurals ending in s (like computers, centers, milliliters). Slow down a little on long words."
)

DEFAULT_PERSONA = (
    "Speak like an energetic, friendly social-media creator sharing something surprising. "
    "Natural conversational rhythm, clear diction."
)


def resolve_energy(style_id: str | None, energy: str | None) -> str:
    if energy in ENERGY_IDS:
        return energy
    return STYLE_DEFAULTS.get(style_id or "", (DEFAULT_ENERGY, DEFAULT_SPEED))[0]


def resolve_speed(style_id: str | None, speed: float | None) -> float:
    if speed is not None:
        return max(MIN_SPEED, min(MAX_SPEED, float(speed)))
    return NORMAL_SPEED   # audio speed is normal (1x) unless it is chosen


def compose_instructions(style_voice: str | None, custom: str | None, energy_id: str) -> str:
    """The persona (your own text, else the style's delivery, else the default) plus the energy brief."""
    persona = (custom or "").strip() or (style_voice or "").strip() or DEFAULT_PERSONA
    return f"{persona}\n\n{_BY_ID[energy_id].brief}\n\n{FLOW_BRIEF}"


def public_list() -> list[dict]:
    return [{"id": e.id, "label": e.label, "blurb": e.blurb} for e in ENERGY_LEVELS]
