"""
Music labels made by LISTENING to each song (the file name is never used).

Measured on this computer with ffmpeg + numpy (free, a few seconds per song):
  tempo (beats per minute), energy, brightness, major / minor key, how steady it is.
From those, plain mood words are chosen (calm, upbeat, energetic, dramatic, mysterious, inspiring, playful,
focused) plus which content styles the song suits. Vocals are checked by listening for words with Whisper
(about $0.002 per song); songs with singing clash with the voice-over, so the agent avoids them.

Every song gets one short summary line, written so the agent can choose quickly, for example:
  "calm, slow (72 BPM), low energy, warm/dark, minor key, instrumental -> good for: calm, story, simple"
"""
import asyncio
import io
import logging
import random
import subprocess
import tempfile
from pathlib import Path

import numpy as np

log = logging.getLogger("music_tags")

VERSION = 1
SR = 22050
HOP = 512
FRAME = 2048
CLIP_SECONDS = 60          # the middle 60 seconds are measured (intros are often quiet)

MOODS = ["calm", "upbeat", "energetic", "dramatic", "mysterious", "inspiring", "playful", "focused"]

# Which content styles (services/styles.py ids) each mood suits.
MOOD_STYLES = {
    "calm": ["calm", "simple", "teacher", "story"],
    "upbeat": ["friendly", "funny", "howto", "kid", "punchy"],
    "energetic": ["punchy", "wow", "motivation"],
    "dramatic": ["dramatic", "myth", "wow", "story"],
    "mysterious": ["story", "myth", "dramatic"],
    "inspiring": ["motivation", "teacher", "formal", "story"],
    "playful": ["funny", "kid", "friendly"],
    "focused": ["formal", "news", "howto", "simple", "teacher"],
}

_MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
_MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


class MusicAnalysisError(Exception):
    pass


# ------------------------------------------------------------------ measuring
def decode(data: bytes, extension: str, duration: float | None) -> np.ndarray:
    """Mono float samples of the middle part of the song."""
    start = max(((duration or 0) - CLIP_SECONDS) / 2, 0)
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / f"song.{extension.lstrip('.') or 'mp3'}"
        src.write_bytes(data)
        proc = subprocess.run(
            ["ffmpeg", "-nostdin", "-loglevel", "error", "-ss", f"{start:.2f}", "-t", str(CLIP_SECONDS), "-i", str(src),
             "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
            capture_output=True, timeout=120,
        )
    samples = np.frombuffer(proc.stdout, dtype=np.float32)
    if proc.returncode != 0 or samples.size < SR * 3:
        raise MusicAnalysisError("The song couldn't be read (too short or damaged).")
    return samples


def measure(y: np.ndarray) -> dict:
    """Raw numbers: tempo, beat strength, loudness, busyness, brightness, key, steadiness."""
    n_frames = 1 + (len(y) - FRAME) // HOP
    idx = np.arange(FRAME)[None, :] + HOP * np.arange(n_frames)[:, None]
    frames = y[idx] * np.hanning(FRAME)[None, :]
    mag = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(FRAME, 1 / SR)

    rms = np.sqrt(np.mean(frames ** 2, axis=1)) + 1e-9
    rms_db_frames = 20 * np.log10(rms)
    loud = rms_db_frames > (rms_db_frames.max() - 40)          # ignore silent gaps
    rms_db = float(20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-9))
    dynamics = float(np.percentile(rms_db_frames[loud], 95) - np.percentile(rms_db_frames[loud], 10)) if loud.any() else 0.0

    power = mag ** 2
    centroid_frames = (power * freqs[None, :]).sum(axis=1) / (power.sum(axis=1) + 1e-12)
    weights = rms ** 2
    centroid = float((centroid_frames * weights).sum() / weights.sum())

    # onsets: how much the spectrum jumps up from one frame to the next
    logmag = np.log1p(mag * 10)
    flux = np.maximum(np.diff(logmag, axis=0), 0).sum(axis=1)
    novelty = float(flux.mean() / (logmag.sum(axis=1).mean() + 1e-9))   # ~0 for a steady pad, 0.1+ for real hits
    flux = flux - np.convolve(flux, np.ones(16) / 16, mode="same")       # remove slow changes
    flux = np.maximum(flux, 0)
    env = flux / (flux.std() + 1e-9)
    fps = SR / HOP
    peaks = (env[1:-1] > env[:-2]) & (env[1:-1] >= env[2:]) & (env[1:-1] > 1.5)
    onset_rate = float(peaks.sum() / (len(env) / fps))

    # tempo: the repeat period of the onset pattern, 60 to 190 BPM, gently preferring common tempos
    e = env - env.mean()
    ac = np.correlate(e, e, mode="full")[len(e) - 1:]
    ac = ac / (ac[0] + 1e-9)
    best_bpm, best_score = 0.0, -1.0
    for bpm in np.arange(60, 190.5, 0.5):
        lag = fps * 60 / bpm
        lo = int(np.floor(lag))
        if lo + 1 >= len(ac):
            continue
        val = ac[lo] + (ac[lo + 1] - ac[lo]) * (lag - lo)
        double = int(round(lag * 2))
        if double < len(ac):
            val = val + 0.5 * ac[double]                 # a real beat also repeats at twice the period
        prior = np.exp(-0.5 * (np.log2(bpm / 110) / 0.9) ** 2)
        score = val * (0.7 + 0.3 * prior)
        if score > best_score:
            best_bpm, best_score = float(bpm), float(score)
    beat_strength = float(max(best_score, 0.0))
    if novelty < 0.05:            # nothing really "hits": no beat, whatever the maths found
        beat_strength, onset_rate = 0.0, 0.0

    # key and major/minor from the notes that sound the most
    band = (freqs > 55) & (freqs < 4200)
    pcs = (np.round(12 * np.log2(freqs[band] / 440.0)) + 69).astype(int) % 12
    chroma = np.bincount(pcs, weights=power[:, band].sum(axis=0), minlength=12)
    chroma = chroma / (chroma.sum() + 1e-12)
    scores = []
    for tonic in range(12):
        for mode, profile in (("major", _MAJOR), ("minor", _MINOR)):
            scores.append((float(np.corrcoef(chroma, np.roll(profile, tonic))[0, 1]), tonic, mode))
    scores.sort(reverse=True)
    (key_score, tonic, mode) = scores[0]
    other = next(s for s in scores if s[2] != mode)
    mode_confidence = float(max(key_score - other[0], 0.0))

    return {
        "bpm": round(best_bpm), "beat_strength": round(beat_strength, 3), "rms_db": round(rms_db, 1),
        "onset_rate": round(onset_rate, 2), "novelty": round(novelty, 3), "centroid_hz": round(centroid), "dynamics_db": round(dynamics, 1),
        "key": f"{_NOTES[tonic]} {mode}", "mode": mode, "mode_confidence": round(mode_confidence, 3),
    }


# ------------------------------------------------------------------ plain labels
def _clip(x: float) -> float:
    return float(min(max(x, 0.0), 1.0))


def label(m: dict) -> dict:
    """Turn the numbers into words the agent and you can use."""
    has_beat = m["beat_strength"] >= 0.12 and m["onset_rate"] >= 0.5
    bpm = m["bpm"] if has_beat else None
    tempo = "slow" if not has_beat or m["bpm"] < 90 else ("medium" if m["bpm"] <= 125 else "fast")

    loudness = _clip((m["rms_db"] + 32) / 20)            # about -32 dB (very soft) .. -12 dB (loud)
    busy = _clip(m["onset_rate"] / 4)
    energy_score = 0.55 * loudness + 0.45 * busy
    energy = "low" if energy_score < 0.4 else ("medium" if energy_score < 0.65 else "high")

    c = m["centroid_hz"]
    brightness = "warm/dark" if c < 1400 else ("balanced" if c < 2600 else "bright")
    major = m["mode"] == "major"
    steady = m["dynamics_db"] < 12

    t = {"slow": 0.0, "medium": 0.5, "fast": 1.0}[tempo]
    b = {"warm/dark": 0.0, "balanced": 0.5, "bright": 1.0}[brightness]
    maj = 1.0 if major else 0.0
    scores = {
        "calm": (1 - energy_score) * (1 - t * 0.8) * (0.8 + 0.2 * (1 - b)),
        "upbeat": energy_score * (0.4 + 0.6 * t) * (0.5 + 0.5 * maj) * (0.6 + 0.4 * b),
        "energetic": energy_score ** 1.5 * (0.5 + 0.5 * t) * (0.7 + 0.3 * busy),
        "dramatic": (1 - maj) * (1 - b * 0.7) * (0.5 + 0.5 * energy_score) * (0.7 + 0.3 * _clip(m["dynamics_db"] / 20)),
        "mysterious": (1 - maj) * (1 - b * 0.6) * (1 - energy_score * 0.7) * (1 - t * 0.5),
        "inspiring": maj * (1 - abs(t - 0.5)) * (1 - abs(energy_score - 0.55)) * (0.6 + 0.4 * b),
        "playful": maj * b * (0.4 + 0.6 * t) * (0.5 + 0.5 * busy),
        "focused": (1 - abs(energy_score - 0.4)) * (0.8 if steady else 0.5) * (1 - abs(t - 0.5)) * 0.8,
    }
    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    moods = [ranked[0][0]] + [k for k, v in ranked[1:2] if v >= 0.6 * ranked[0][1]]
    return {"tempo": tempo, "bpm": bpm, "energy": energy, "brightness": brightness, "key": m["key"], "moods": moods}


def good_for(moods: list[str], vocals: str) -> list[str]:
    out: list[str] = []
    for mood in moods:
        for style in MOOD_STYLES.get(mood, []):
            if style not in out:
                out.append(style)
    return [] if vocals == "vocals" else out[:6]


def summary(tags: dict) -> str:
    tempo = f"{tags['tempo']} ({tags['bpm']} BPM)" if tags.get("bpm") else f"{tags['tempo']}, no clear beat"
    vocals = {"vocals": "HAS SINGING (avoid under a voice-over)", "instrumental": "instrumental"}.get(tags.get("vocals"), "vocals unknown")
    fits = ", ".join(tags.get("good_for") or []) or "nothing (has singing)"
    return (f"{' + '.join(tags['moods'])}, {tempo}, {tags['energy']} energy, {tags['brightness']}, "
            f"{tags['key']}, {vocals} -> good for: {fits}")


def build_tags(m: dict, vocals: str) -> dict:
    tags = label(m)
    tags["vocals"] = vocals
    tags["good_for"] = good_for(tags["moods"], vocals)
    tags["summary"] = summary(tags)
    tags["measured"] = m
    tags["version"] = VERSION
    tags["edited"] = False
    return tags


def apply_edits(tags: dict, moods: list[str] | None = None, vocals: str | None = None, energy: str | None = None,
                tempo: str | None = None) -> dict:
    """Your corrections win; summary and 'good for' are rebuilt from them."""
    tags = dict(tags or {})
    if moods is not None:
        tags["moods"] = [m for m in moods if m in MOODS][:3] or tags.get("moods") or ["focused"]
    if vocals in ("vocals", "instrumental"):
        tags["vocals"] = vocals
    if energy in ("low", "medium", "high"):
        tags["energy"] = energy
    if tempo in ("slow", "medium", "fast"):
        tags["tempo"] = tempo
    tags.setdefault("tempo", "medium"); tags.setdefault("energy", "medium"); tags.setdefault("brightness", "balanced")
    tags.setdefault("key", "unknown key"); tags.setdefault("moods", ["focused"]); tags.setdefault("bpm", None)
    tags["good_for"] = good_for(tags["moods"], tags.get("vocals", "unknown"))
    tags["summary"] = summary(tags)
    tags["edited"] = True
    return tags


# ------------------------------------------------------------------ vocals (listening for words)
_FAKE_WORDS = {"you", "thank", "thanks", "watching", "music", "bye", "subscribe", "the", "a", "oh", "uh", "la", "na", "mm", "hmm"}


async def heard_words(api_key: str, data: bytes) -> str:
    """Whisper transcript of a 25-second piece from the middle of the song ('' if nothing)."""
    from openai import AsyncOpenAI

    def cut() -> bytes:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "in"
            src.write_bytes(data)
            proc = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(src), "-ss", "30", "-t", "25",
                                   "-ac", "1", "-ar", "16000", "-f", "mp3", "pipe:1"], capture_output=True, timeout=60)
            if proc.returncode != 0 or len(proc.stdout) < 2000:
                proc = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(src), "-t", "25",
                                       "-ac", "1", "-ar", "16000", "-f", "mp3", "pipe:1"], capture_output=True, timeout=60)
            return proc.stdout

    clip = await asyncio.to_thread(cut)
    client = AsyncOpenAI(api_key=api_key, timeout=40, max_retries=1)
    buf = io.BytesIO(clip)
    buf.name = "clip.mp3"
    result = await client.audio.transcriptions.create(model="whisper-1", file=buf)
    return (result.text or "").strip()


def words_mean_singing(text: str) -> bool:
    words = [w.strip(".,!?♪'\"-").lower() for w in text.split()]
    real = [w for w in words if w and w not in _FAKE_WORDS and w.isalpha()]
    return len(real) >= 6 and len(set(real)) >= 4


async def detect_vocals(api_key: str | None, data: bytes) -> str:
    if not api_key:
        return "unknown"
    try:
        text = await heard_words(api_key, data)
    except Exception as exc:  # noqa: BLE001
        log.info("vocal check skipped: %s", exc)
        return "unknown"
    return "vocals" if words_mean_singing(text) else "instrumental"


# ------------------------------------------------------------------ choosing music for a video
def score_track(tags: dict | None, style: str | None, mood_hint: list[str] | None = None) -> float:
    if not tags or tags.get("vocals") == "vocals":
        return -1.0
    score = 0.0
    if style and style in (tags.get("good_for") or []):
        score += 2.0
    for mood in mood_hint or []:
        if mood in (tags.get("moods") or []):
            score += 1.5
    if tags.get("vocals") == "instrumental":
        score += 0.5
    return score


def pick_track(tracks: list[dict], style: str | None, mood_hint: list[str] | None = None, rng: random.Random | None = None) -> dict | None:
    """Best-fitting song (no singing), chosen at random among the top few so videos don't all sound the same.
    tracks: [{"id", "tags"}]."""
    scored = [(score_track(t.get("tags"), style, mood_hint), t) for t in tracks]
    scored = [(s, t) for s, t in scored if s >= 0]
    if not scored:
        return None
    best = max(s for s, _ in scored)
    top = [t for s, t in scored if s >= best - 0.5][:4]
    return (rng or random).choice(top)


def short_label(tags: dict | None) -> str | None:
    """A few words for people, e.g. "calm + inspiring, slow, instrumental"."""
    if not tags:
        return None
    vocals = {"vocals": "has singing", "instrumental": "instrumental"}.get(tags.get("vocals"), "")
    return ", ".join(x for x in (" + ".join(tags.get("moods") or []), tags.get("tempo"), vocals) if x)


def agent_line(track_id: str, name: str, duration: float | None, tags: dict | None) -> dict:
    """What the agent sees for one song."""
    return {
        "id": track_id,
        "length_seconds": round(duration or 0),
        "labels": tags.get("summary") if tags else "not analysed yet (avoid unless nothing else fits)",
        "file_name": name,
    }


# ------------------------------------------------------------------ background worker
# Songs are analysed one at a time in the background: right after upload, and at start-up for any
# song that has no labels yet (so songs uploaded before this feature get labelled too).
_queue: asyncio.Queue | None = None
STATE = {"current": None}


def _get_queue() -> asyncio.Queue:
    global _queue
    if _queue is None:
        _queue = asyncio.Queue()
    return _queue


def enqueue(media_id: str) -> None:
    _get_queue().put_nowait(media_id)


async def analyse_one(media_id: str) -> None:
    from app.config import get_settings
    from app.database import AsyncSessionLocal
    from app.models.media import MediaAsset
    from app.services import storage

    async with AsyncSessionLocal() as db:
        row = await db.get(MediaAsset, media_id)
        if not row or row.kind != "audio":
            return
        key, duration, filename = row.storage_key, row.duration_seconds, row.filename
        row.analysis_status = "running"
        await db.commit()
    STATE["current"] = filename
    try:
        data = await asyncio.to_thread(storage.read_bytes, key)
        ext = Path(key).suffix.lstrip(".") or Path(filename).suffix.lstrip(".") or "mp3"
        y = await asyncio.to_thread(decode, data, ext, duration)
        measured = await asyncio.to_thread(measure, y)
        vocals = await detect_vocals(get_settings().OPENAI_API_KEY, data)
        tags = build_tags(measured, vocals)
        status = "done"
    except Exception as exc:  # noqa: BLE001
        log.warning("Could not analyse %s: %s", filename, exc)
        tags, status = None, "failed"
    finally:
        STATE["current"] = None
    async with AsyncSessionLocal() as db:
        row = await db.get(MediaAsset, media_id)
        if row:
            if tags is not None:
                row.music_tags = tags
            row.analysis_status = status
            await db.commit()
    if tags:
        log.info("music labelled: %s -> %s", filename, tags["summary"])


async def worker() -> None:
    queue = _get_queue()
    while True:
        media_id = await queue.get()
        try:
            await analyse_one(media_id)
        except Exception:  # noqa: BLE001
            log.exception("music analysis crashed for %s", media_id)
        finally:
            queue.task_done()


async def catch_up() -> int:
    """Queue every song that has no (current) labels yet. Returns how many were queued."""
    from sqlalchemy import select

    from app.database import AsyncSessionLocal
    from app.models.media import MediaAsset

    async with AsyncSessionLocal() as db:
        rows = (await db.execute(select(MediaAsset).where(MediaAsset.kind == "audio"))).scalars().all()
        todo = [r for r in rows if r.analysis_status != "done" or not r.music_tags
                or (r.music_tags.get("version", 0) < VERSION and not r.music_tags.get("edited"))]
        for r in todo:
            r.analysis_status = "pending"
        await db.commit()
    for r in todo:
        enqueue(r.id)
    if todo:
        log.info("music: %d song(s) queued for labelling", len(todo))
    return len(todo)
