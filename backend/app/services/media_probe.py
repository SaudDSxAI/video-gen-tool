"""
Reads basic facts (type, length, size in pixels) about a media file with
ffprobe. Used to check that an uploaded file really is what it claims to be
(never trust just the file extension) and to store its length/dimensions.
"""
import json
import subprocess
from dataclasses import dataclass
from pathlib import Path


@dataclass
class MediaInfo:
    kind: str  # image | audio | video
    duration_seconds: float | None
    width: int | None
    height: int | None
    has_audio: bool
    has_video: bool


class UnreadableMedia(Exception):
    """The file isn't a media file ffmpeg can understand."""


IMAGE_CODECS = {"png", "mjpeg", "webp", "bmp", "gif", "tiff", "jpeg2000", "jpegls"}


def probe_file(path: Path) -> MediaInfo:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)],
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60,
    )
    if result.returncode != 0:
        raise UnreadableMedia("This file couldn't be read as an image, audio or video file.")
    try:
        data = json.loads(result.stdout.decode() or "{}")
    except ValueError as exc:
        raise UnreadableMedia("This file couldn't be read as an image, audio or video file.") from exc

    streams = data.get("streams", [])
    video_streams = [s for s in streams if s.get("codec_type") == "video" and not _is_cover_art(s)]
    audio_streams = [s for s in streams if s.get("codec_type") == "audio"]
    if not video_streams and not audio_streams:
        raise UnreadableMedia("This file has no picture or sound in it.")

    duration = None
    raw_duration = (data.get("format") or {}).get("duration")
    try:
        duration = round(float(raw_duration), 2) if raw_duration not in (None, "N/A") else None
    except (TypeError, ValueError):
        duration = None

    if video_streams:
        vs = video_streams[0]
        width, height = vs.get("width"), vs.get("height")
        # Plain text files can be "read" by ffprobe as a strange 0x0 picture --
        # a real image or video always has a real size.
        if not width or not height:
            raise UnreadableMedia("This file couldn't be read as an image, audio or video file.")
        # A single still frame (or a photo format with no real length) is an image.
        is_still = vs.get("codec_name") in IMAGE_CODECS and (duration is None or duration < 0.5)
        is_still = is_still or (not audio_streams and (duration is None or duration <= 0.1))
        kind = "image" if is_still else "video"
        return MediaInfo(kind, None if kind == "image" else duration, width, height, bool(audio_streams), True)

    return MediaInfo("audio", duration, None, None, True, False)
    

def _is_cover_art(stream: dict) -> bool:
    """MP3s often carry album art as a 'video' stream; it should not make
    the file count as a video."""
    return bool((stream.get("disposition") or {}).get("attached_pic"))
