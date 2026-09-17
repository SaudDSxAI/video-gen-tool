"""
Joins the audio for each voiceover part into one file, using ffmpeg
(installed in the backend's Docker image -- see Dockerfile). Every part is
first normalized to the same format (24kHz mono 16-bit wav) so the parts
can be safely concatenated even if OpenAI ever changes exact encoding
details between calls.
"""
import subprocess
import tempfile
from pathlib import Path

SAMPLE_RATE = 24000


def _run(cmd: list[str]) -> None:
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg command failed: {' '.join(cmd)}\n{result.stderr.decode(errors='ignore')}")


def get_duration_seconds(path: Path) -> float:
    result = subprocess.run(
        ["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        return round(float(result.stdout.decode().strip()), 2)
    except ValueError:
        return 0.0


def normalize_wav_bytes(raw: bytes, workdir: Path, name: str) -> Path:
    src = workdir / f"{name}_src.wav"
    dst = workdir / f"{name}.wav"
    src.write_bytes(raw)
    _run(["ffmpeg", "-y", "-i", str(src), "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(dst)])
    return dst


def make_silence(workdir: Path, seconds: float) -> Path:
    dst = workdir / f"silence_{seconds}.wav"
    _run([
        "ffmpeg", "-y", "-f", "lavfi", "-i", f"anullsrc=r={SAMPLE_RATE}:cl=mono",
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
        ]

        list_path = workdir / "list.txt"
        lines = []
        gap_seconds = max(gap_ms, 0) / 1000
        silence_path = make_silence(workdir, gap_seconds) if gap_seconds > 0 and len(normalized) > 1 else None

        for i, wav_path in enumerate(normalized):
            lines.append(f"file '{wav_path.as_posix()}'")
            if silence_path is not None and i < len(normalized) - 1:
                lines.append(f"file '{silence_path.as_posix()}'")
        list_path.write_text("\n".join(lines))

        merged_wav = workdir / "merged.wav"
        _run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(list_path), "-c", "copy", str(merged_wav)])

        duration = get_duration_seconds(merged_wav)

        if output_format == "wav":
            return merged_wav.read_bytes(), duration

        merged_out = workdir / f"merged.{output_format}"
        codec = "libmp3lame" if output_format == "mp3" else "aac"
        _run(["ffmpeg", "-y", "-i", str(merged_wav), "-c:a", codec, "-q:a", "2", str(merged_out)])
        return merged_out.read_bytes(), duration
