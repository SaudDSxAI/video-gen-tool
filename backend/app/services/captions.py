"""
Word-by-word captions.

1. Whisper (OpenAI speech-to-text) listens to the finished voiceover and
   tells us exactly when every word is spoken.
2. We group the words into short chunks (2-3 words) and write an ASS
   subtitle file where the word being spoken lights up in yellow.
3. video_render burns that file into the video.

If Whisper is unavailable, `estimate_words_from_script` spreads the script's
words across the audio length instead, so captions still work (less exact).
"""
import io
import re
from dataclasses import dataclass

from openai import AsyncOpenAI

WHISPER_MODEL = "whisper-1"
from app.services.pricing import WHISPER_PER_MINUTE as WHISPER_PRICE_PER_MINUTE  # USD per minute

MAX_WORDS_PER_CHUNK = 3
MAX_CHARS_PER_CHUNK = 20
SENTENCE_END = (".", "?", "!", "…")
SOFT_BREAK = (",", ";", ":", "—")


@dataclass
class Word:
    word: str
    start: float
    end: float

    def as_dict(self) -> dict:
        return {"word": self.word, "start": self.start, "end": self.end}


def words_from_dicts(items: list[dict]) -> list[Word]:
    return [Word(str(i["word"]), float(i["start"]), float(i["end"])) for i in items if str(i.get("word", "")).strip()]


def estimate_whisper_cost(duration_seconds: float) -> float:
    return round(duration_seconds / 60 * WHISPER_PRICE_PER_MINUTE, 5)


async def transcribe_words(api_key: str, audio_bytes: bytes, extension: str = "mp3") -> list[Word]:
    """Ask Whisper for the exact start/end time of every spoken word."""
    client = AsyncOpenAI(api_key=api_key)
    buffer = io.BytesIO(audio_bytes)
    buffer.name = f"voice.{extension.lstrip('.') or 'mp3'}"
    response = await client.audio.transcriptions.create(
        model=WHISPER_MODEL,
        file=buffer,
        response_format="verbose_json",
        timestamp_granularities=["word"],
    )
    raw_words = getattr(response, "words", None) or []
    words = []
    for item in raw_words:
        text = item.get("word") if isinstance(item, dict) else getattr(item, "word", "")
        start = item.get("start") if isinstance(item, dict) else getattr(item, "start", 0.0)
        end = item.get("end") if isinstance(item, dict) else getattr(item, "end", 0.0)
        if str(text).strip():
            words.append(Word(str(text).strip(), float(start), float(end)))
    return words


def estimate_words_from_script(script: str, duration_seconds: float) -> list[Word]:
    """Fallback: spread the script's words over the audio, giving longer
    words a bit more time. Not exact, but close enough to read along."""
    tokens = [t for t in re.split(r"\s+", script.strip()) if t]
    if not tokens or duration_seconds <= 0:
        return []
    weights = [max(len(t), 2) + (4 if t.endswith(SENTENCE_END) else 2 if t.endswith(SOFT_BREAK) else 0) for t in tokens]
    unit = duration_seconds / sum(weights)
    words, cursor = [], 0.0
    for token, weight in zip(tokens, weights):
        length = weight * unit
        words.append(Word(token, round(cursor, 3), round(cursor + length, 3)))
        cursor += length
    return words


def _chunk(words: list[Word]) -> list[list[Word]]:
    chunks: list[list[Word]] = []
    current: list[Word] = []
    for w in words:
        projected = sum(len(x.word) + 1 for x in current) + len(w.word)
        if current and (len(current) >= MAX_WORDS_PER_CHUNK or projected > MAX_CHARS_PER_CHUNK):
            chunks.append(current)
            current = []
        current.append(w)
        if w.word.endswith(SENTENCE_END + SOFT_BREAK):
            chunks.append(current)
            current = []
    if current:
        chunks.append(current)
    return chunks


def _clean(text: str, uppercase: bool) -> str:
    # ASS uses { } and \ for formatting codes -- never let spoken text inject them.
    text = text.replace("\\", "").replace("{", "(").replace("}", ")").replace("\n", " ")
    return text.upper() if uppercase else text


def _ass_time(seconds: float) -> str:
    seconds = max(seconds, 0.0)
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = seconds % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def build_ass(
    words: list[Word],
    width: int = 1080,
    height: int = 1920,
    font_name: str = "DejaVu Sans",
    font_size: int = 84,
    bottom_margin: int = 400,
    uppercase: bool = True,
    highlight_bgr: str = "00D4FF",   # yellow (ASS colours are written blue-green-red)
    text_bgr: str = "FFFFFF",
) -> str:
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{font_name},{font_size},&H00{text_bgr}&,&H00{text_bgr}&,&H00000000&,&H80000000&,-1,0,0,0,100,100,0,0,1,7,2,2,80,80,{bottom_margin},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    words = sorted((w for w in words if w.end >= w.start), key=lambda w: w.start)
    lines = []
    chunks = _chunk(words)
    for ci, chunk in enumerate(chunks):
        next_chunk_start = chunks[ci + 1][0].start if ci + 1 < len(chunks) else None
        chunk_end = chunk[-1].end + 0.15
        if next_chunk_start is not None:
            chunk_end = min(chunk_end, next_chunk_start)
        for wi, active in enumerate(chunk):
            start = active.start
            end = chunk[wi + 1].start if wi + 1 < len(chunk) else chunk_end
            if end <= start:
                end = start + 0.05
            pieces = []
            for wj, w in enumerate(chunk):
                text = _clean(w.word, uppercase)
                if wj == wi:
                    pieces.append(f"{{\\c&H{highlight_bgr}&\\fscx112\\fscy112}}{text}{{\\c&H{text_bgr}&\\fscx100\\fscy100}}")
                else:
                    pieces.append(text)
            lines.append(f"Dialogue: 0,{_ass_time(start)},{_ass_time(end)},Default,,0,0,0,,{' '.join(pieces)}")
    return header + "\n".join(lines) + "\n"
