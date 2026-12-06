"""
Joins the audio for each voiceover part into one file, using ffmpeg
(installed in the backend's Docker image -- see Dockerfile). Every part is
first normalized to the same format (24kHz mono 16-bit wav) so the parts
can be safely concatenated even if OpenAI ever changes exact encoding
details between calls.
"""
import io
import logging
import subprocess
import sys
import tempfile
import wave
from array import array
from pathlib import Path

SAMPLE_RATE = 24000


def _run(cmd: list[str]) -> None:
    result = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=300)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg command failed: {' '.join(cmd)}\n{result.stderr.decode(errors='ignore')}")


def get_duration_seconds(path: Path) -> float:
    result = subprocess.run(
        ["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        timeout=60,
    )
    try:
        return round(float(result.stdout.decode().strip()), 2)
    except ValueError:
        return 0.0


def normalize_wav_bytes(raw: bytes, workdir: Path, name: str, fade_ms: float = 6.0) -> Path:
    """Normalize to 24kHz mono wav, and fade the first/last few ms to silence (fade_ms) so joining
    this clip to silence or to another clip never jumps straight from mid-wave to zero -- that jump
    is what makes an audible click/pop at every line boundary when parts are concatenated."""
    src = workdir / f"{name}_src.wav"
    dst = workdir / f"{name}.wav"
    src.write_bytes(raw)
    fade_s = max(fade_ms, 0) / 1000
    af = f"afade=t=in:st=0:d={fade_s:.4f},areverse,afade=t=in:st=0:d={fade_s:.4f},areverse" if fade_s > 0 else None
    cmd = ["ffmpeg", "-nostdin", "-y", "-i", str(src)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(dst)]
    _run(cmd)
    return dst


def make_silence(workdir: Path, seconds: float) -> Path:
    dst = workdir / f"silence_{seconds}.wav"
    _run([
        "ffmpeg", "-nostdin", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SAMPLE_RATE}:cl=mono",
        "-t", str(max(seconds, 0.01)), "-c:a", "pcm_s16le", str(dst),
    ])
    return dst


def merge_parts(part_files_in_order: list[bytes], gap_ms: int, output_format: str = "mp3") -> tuple[bytes, float]:
    """Returns (merged file bytes, total duration in seconds)."""
    if not part_files_in_order:
        raise ValueError("No parts to merge.")

    with tempfile.TemporaryDirectory() as tmp:
        workdir = Path(tmp)
        normalized = [
            normalize_wav_bytes(raw, workdir, f"part{i}") for i, raw in enumerate(part_files_in_order)
        ]  # each part now fades to silence at both ends, so the concat below never clicks

        list_path = workdir / "list.txt"
        lines = []
        gap_seconds = max(gap_ms, 0) / 1000
        silence_path = make_silence(workdir, gap_seconds) if gap_seconds > 0 and len(normalized) > 1 else None

        for i, wav_path in enumerate(normalized):
            lines.append(f"file '{wav_path.as_posix()}'")
            if silence_path is not None and i < len(normalized) - 1:
                lines.append(f"file '{silence_path.as_posix()}'")
        list_path.write_text("\n".join(lines), encoding="utf-8")

        merged_wav = workdir / "merged.wav"
        # NOTE: every input is already 24kHz mono pcm_s16le from normalize_wav_bytes, and each one
        # now fades to silence at its edges, so "-c copy" (no re-encode) is still click-free here.
        _run(["ffmpeg", "-nostdin", "-y", "-f", "concat", "-safe", "0", "-i", str(list_path), "-c", "copy", str(merged_wav)])

        duration = get_duration_seconds(merged_wav)

        if output_format == "wav":
            return merged_wav.read_bytes(), duration

        merged_out = workdir / f"merged.{output_format}"
        codec = "libmp3lame" if output_format == "mp3" else "aac"
        _run(["ffmpeg", "-nostdin", "-y", "-i", str(merged_wav), "-c:a", codec, "-q:a", "2", str(merged_out)])
        return merged_out.read_bytes(), duration


def change_speed(raw: bytes, speed: float) -> bytes:
    """Play a wav faster or slower WITHOUT changing the pitch (ffmpeg atempo). Returns a 24 kHz mono wav."""
    if abs(speed - 1.0) < 0.01:
        return raw
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.wav", Path(tmp) / "out.wav"
        src.write_bytes(raw)
        _run(["ffmpeg", "-nostdin", "-y", "-i", str(src), "-filter:a", f"atempo={speed:.3f}", "-ar", str(SAMPLE_RATE), "-ac", "1",
              "-c:a", "pcm_s16le", str(dst)])
        return dst.read_bytes()


def wav_to_mp3(raw: bytes) -> bytes:
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.wav", Path(tmp) / "out.mp3"
        src.write_bytes(raw)
        _run(["ffmpeg", "-nostdin", "-y", "-i", str(src), "-codec:a", "libmp3lame", "-b:a", "128k", str(dst)])
        return dst.read_bytes()


# Pauses longer than this are shortened (the AI voice leaves about a second of silence after some sentences,
# which makes a short video feel slow). Shorter pauses, like commas, are left alone.
LONG_PAUSE_SECONDS = 0.5
KEPT_PAUSE_SECONDS = 0.38
QUIET_RMS = 260            # about -42 dB: below this a 10 ms stretch counts as silence (speech is far louder)

log = logging.getLogger(__name__)


def tighten_pauses(raw: bytes) -> bytes:
    """Shorten every pause longer than 0.5 s to 0.38 s. Words are never touched: only stretches of near-silence are cut.
    Written in plain Python (not an ffmpeg filter) so it behaves the same on every computer.
    Returns a 24 kHz mono wav; if anything goes wrong the original audio is returned."""
    try:
        with wave.open(io.BytesIO(raw)) as w:
            channels, width, rate, count = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
            frames = w.readframes(count)
        if channels != 1 or width != 2:
            return raw
        samples = array("h")
        samples.frombytes(frames)
        if sys.byteorder == "big":
            samples.byteswap()
        win = max(rate // 100, 1)                       # 10 ms windows
        limit = QUIET_RMS * QUIET_RMS * win
        quiet = []
        for i in range(0, len(samples) - win + 1, win):
            chunk = samples[i:i + win]
            quiet.append(sum(x * x for x in chunk) < limit)
        min_run, keep = int(LONG_PAUSE_SECONDS * 100), int(KEPT_PAUSE_SECONDS * 100)
        out = array("h")
        pos, i, n = 0, 0, len(quiet)                    # pos = next sample not yet copied
        while i < n:
            if not quiet[i]:
                i += 1
                continue
            j = i
            while j < n and quiet[j]:
                j += 1
            if j - i >= min_run:
                head = i + keep // 2                    # keep half of the shortened pause on each side
                tail = j - (keep - keep // 2)
                out.extend(samples[pos:head * win])
                pos = tail * win
            i = j
        out.extend(samples[pos:])
        if len(out) >= len(samples):
            return raw
        if sys.byteorder == "big":
            out.byteswap()
        buf = io.BytesIO()
        with wave.open(buf, "wb") as o:
            o.setnchannels(1)
            o.setsampwidth(2)
            o.setframerate(rate)
            o.writeframes(out.tobytes())
        return buf.getvalue()
    except Exception:  # noqa: BLE001 -- a shorter pause is a bonus, never a reason to fail
        log.warning("Could not shorten the pauses, using the voice as recorded", exc_info=True)
        return raw
