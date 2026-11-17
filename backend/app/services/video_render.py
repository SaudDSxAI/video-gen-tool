"""
Turns images + one audio track into a finished vertical (9:16) video with
ffmpeg. No AI video generation is involved, which is what keeps the cost
per video near zero:

  * every image gets a slow, smooth camera move (alternating down / up, so
    the picture is never frozen),
  * clips are joined with short crossfades,
  * the audio is laid over the top,
  * optional captions (an ASS subtitle file, see captions.py) are burned in.

Scene lengths are chosen so all scenes together are exactly as long as the
audio (plus a short tail), so the picture never ends before the voice.
"""
import logging
import subprocess
import tempfile
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

WIDTH = 1080
HEIGHT = 1920
FPS = 30
# Each picture is placed on a canvas a little taller than the video (room for the slow up/down camera move).
# The canvas is as wide as the video, so the sides of a picture are NEVER cut off.
BIG_W = WIDTH
BIG_H = 2050
FIT_H = 1620           # a picture that is not already tall (like the 2:3 AI pictures) is shown whole, 1080 x 1620
FADE_SECONDS = 0.35    # crossfade between scenes
RENDER_TIME_LIMIT = 15 * 60   # seconds; a render that takes longer is stopped
TAIL_SECONDS = 0.4     # short quiet hold after the voice ends

from app.services import motion_layers, remotion_render, sketch
from app.services.remotion_render import AnimationSpec, RemotionError, SceneFiles

log = logging.getLogger("video_render")

ProgressCallback = Callable[[int, str], None]


class RenderError(Exception):
    """Rendering failed. The message is safe to show to the user."""


@dataclass
class Scene:
    image_bytes: bytes
    duration: float  # seconds
    clip_bytes: bytes | None = None   # an AI video clip made from this picture (animated style only)
    fx: str | None = None             # particles for the "depth and life" effect (dust, bubbles, ...); None = no motion layers


@dataclass
class MusicTrack:
    data: bytes
    extension: str
    start: float = 0.0
    end: float | None = None     # None = to the end of the file
    volume: float = 0.02


MUSIC_FADE_IN = 0.6
MUSIC_FADE_OUT = 1.5


@dataclass
class RenderResult:
    video_bytes: bytes
    thumbnail_bytes: bytes
    duration_seconds: float
    width: int
    height: int


def sniff_image_extension(data: bytes) -> str:
    if data.startswith(b"\x89PNG"):
        return "png"
    if data.startswith(b"\xff\xd8"):
        return "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return "img"


def split_durations(total: float, count: int, weights: list[float] | None = None) -> list[float]:
    """Divide `total` seconds between `count` scenes: evenly, or in proportion to `weights`."""
    if count <= 0:
        return []
    if weights and len(weights) == count and all(w and w > 0 for w in weights):
        scale = total / sum(weights)
        return [round(w * scale, 3) for w in weights]
    return [round(total / count, 3)] * count


def _run(cmd: list[str], cwd: Path, what: str) -> None:
    try:
        result = subprocess.run(cmd, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                stderr=subprocess.PIPE, timeout=180)
    except subprocess.TimeoutExpired as exc:
        raise RenderError(f"{what} took too long and was stopped. Please try again.") from exc
    if result.returncode != 0:
        tail = result.stderr.decode(errors="ignore").strip().splitlines()[-6:]
        raise RenderError(f"{what} failed. Details: {' | '.join(tail)}")


def _picture_ratio(src: Path, workdir: Path) -> float:
    """width / height of a picture (1.0 if it can't be read)."""
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
             "-of", "csv=p=0", src.name], cwd=workdir, capture_output=True, text=True, timeout=30,
        ).stdout.strip().split(",")
        w, h = int(out[0]), int(out[1])
        return w / h if h else 1.0
    except Exception:  # noqa: BLE001
        return 1.0


def _prepare_image(raw: bytes, index: int, workdir: Path) -> Path:
    """Place a picture on a WIDTH x BIG_H canvas (a little taller than the video, for the camera move).

    - A picture that is already tall (about 9:16) fills the canvas.
    - Any other picture (the 2:3 AI pictures, square or wide images) is shown WHOLE, as wide as the
      video, and the space around it is filled with a soft blurred copy of itself. Nothing is cut off
      at the sides, so everything the picture shows stays on screen.
    Converted to the video's colour format once here, so nothing heavy happens for every frame later."""
    src = workdir / f"src{index}.{sniff_image_extension(raw)}"
    dst = workdir / f"scene{index}.png"
    src.write_bytes(raw)
    if _picture_ratio(src, workdir) <= 0.6:
        vf = ["-vf", f"scale={BIG_W}:{BIG_H}:force_original_aspect_ratio=increase,crop={BIG_W}:{BIG_H}"]
    else:
        vf = ["-filter_complex",
              f"[0:v]split[a][b];"
              f"[a]scale={BIG_W}:{BIG_H}:force_original_aspect_ratio=increase,crop={BIG_W}:{BIG_H},boxblur=40:4[bg];"
              f"[b]scale={BIG_W}:{FIT_H}:force_original_aspect_ratio=decrease[fg];"
              f"[bg][fg]overlay=(W-w)/2:(H-h)/2"]
    _run(
        ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", src.name, *vf,
         "-compression_level", "0", "-frames:v", "1", dst.name],   # no compression: temp file, much faster
        workdir, f"Preparing image {index + 1}",
    )
    return dst


def _scene_filter(index: int, frames: int) -> str:
    """One still picture -> `frames` video frames with a slow vertical camera move.
    The move is at most 1 pixel per frame and always a whole pixel, so it stays smooth.
    Even scenes move down, odd scenes move up, so cuts don't feel repetitive."""
    slack = BIG_H - HEIGHT
    travel = max(min(slack, frames - 1), 0)
    start = (slack - travel) // 2
    x = (BIG_W - WIDTH) // 2
    step = f"floor(n*{travel}/{max(frames - 1, 1)})"
    y = f"{start}+{step}" if index % 2 == 0 else f"{start + travel}-{step}"
    return (
        f"[{index}:v]format=yuv420p,loop=loop={frames - 1}:size=1:start=0,setpts=N/{FPS}/TB,fps={FPS},"
        f"crop={WIDTH}:{HEIGHT}:{x}:'{y}',setsar=1[v{index}]"
    )


_ENCODER_CACHE: dict[str, bool] = {}


def _has_hardware_encoder() -> bool:
    """True on Macs whose ffmpeg can use the built-in video chip (much faster)."""
    if "vt" not in _ENCODER_CACHE:
        try:
            out = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=10).stdout
            _ENCODER_CACHE["vt"] = "h264_videotoolbox" in out
        except Exception:  # noqa: BLE001
            _ENCODER_CACHE["vt"] = False
    return _ENCODER_CACHE["vt"]


def _video_codec_args(hardware: bool) -> list[str]:
    if hardware:
        return ["-c:v", "h264_videotoolbox", "-b:v", "6M", "-maxrate", "9M", "-bufsize", "12M",
                "-profile:v", "high", "-pix_fmt", "yuv420p"]
    return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p"]


# Every voice is raised to one standard loudness, because the AI voice model's own level changes a lot between voices and
# styles (some videos were 17-19 dB too quiet). About -14 LUFS is what phones and YouTube expect for Shorts.
# The music setting (2%, 3%...) was chosen against the old quiet voice, so the music gets the same lift to keep the same balance.
VOICE_LOUDNESS = "loudnorm=I=-13:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo"
MUSIC_GAIN = 5.0


def _audio_graph(voice_index: int, music_index: int | None, music: "MusicTrack | None", total: float,
                 sfx_index: int | None = None) -> list[str]:
    """ffmpeg filter pieces that make the sound track [aout]: the voice, plus the music (cropped, looped, faded)
    and the sound effects track (already mixed, same length as the video) if any."""
    use_music = bool(music) and music_index is not None
    if not use_music and sfx_index is None:
        return [f"[{voice_index}:a]{VOICE_LOUDNESS},apad[aout]"]
    parts = [f"[{voice_index}:a]{VOICE_LOUDNESS},apad[voice]"]
    mix = ["[voice]"]
    if use_music:
        window = f"start={music.start}" + (f":end={music.end}" if music.end else "")
        fade_out = max(total - MUSIC_FADE_OUT, 0)
        # crop the music, repeat it if it is shorter than the video, set the volume, fade at both ends
        parts.append(
            f"[{music_index}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={window},asetpts=PTS-STARTPTS,"
            f"aloop=loop=-1:size=2147483647,atrim=0:{total},volume={round(music.volume * MUSIC_GAIN, 4)},"
            f"afade=t=in:st=0:d={MUSIC_FADE_IN},afade=t=out:st={round(fade_out, 3)}:d={MUSIC_FADE_OUT}[bgm]")
        mix.append("[bgm]")
    if sfx_index is not None:
        parts.append(f"[{sfx_index}:a]aresample=48000,aformat=channel_layouts=stereo[fx]")
        mix.append("[fx]")
    if sfx_index is None:
        parts.append("".join(mix) + f"amix=inputs={len(mix)}:duration=first:normalize=0:dropout_transition=0[aout]")
    else:
        parts.append("".join(mix) + f"amix=inputs={len(mix)}:duration=first:normalize=0:dropout_transition=0,"
                     "alimiter=limit=0.97[aout]")
    return parts


def _media_seconds(path: Path) -> float | None:
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                             stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=30).stdout.strip()
        value = float(out)
        return value if value > 0.5 else None
    except Exception:  # noqa: BLE001
        return None


def _animated_visuals(scenes: list["Scene"], animation: AnimationSpec, total: float, workdir: Path, report) -> Path:
    """The silent animated picture track, made by Remotion. Raises RemotionError if it can't."""
    public = workdir / "remo_public"
    public.mkdir(exist_ok=True)
    files: list[SceneFiles] = []
    to_draw = set(sketch.pick_scenes(len(scenes))) if animation.drawing else set()
    for i, scene in enumerate(scenes):
        report(2 + int(6 * i / len(scenes)), f"Preparing scene {i + 1} of {len(scenes)}")
        raw = workdir / f"raw{i}.{sniff_image_extension(scene.image_bytes)}"
        raw.write_bytes(scene.image_bytes)
        ratio = _picture_ratio(raw, workdir)
        image, bg = public / f"scene{i}.jpg", public / f"bg{i}.jpg"
        try:
            _run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", raw.name, "-vf", "scale=w='min(iw,1620)':h=-2",
                  "-q:v", "2", str(image)], workdir, f"Preparing image {i + 1}")
            if ratio > 0.6:
                _run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", raw.name, "-vf",
                      f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,crop={WIDTH}:{HEIGHT},boxblur=40:4",
                      "-q:v", "4", str(bg)], workdir, f"Preparing background {i + 1}")
        except RenderError as exc:
            raise RemotionError(str(exc)) from exc
        clip, clip_seconds = None, None
        if scene.clip_bytes:
            clip = public / f"clip{i}.mp4"
            clip.write_bytes(scene.clip_bytes)
            clip_seconds = _media_seconds(clip)
            if not clip_seconds:
                clip = None
        draw = None
        if i in to_draw and clip is None:
            report(2 + int(6 * i / len(scenes)), f"Turning picture {i + 1} into pen lines")
            target = public / f"draw{i}.json"
            if sketch.write_strokes(image, target):
                draw = target
        motion = None
        if scene.fx and clip is None and draw is None:
            motion = motion_layers.write_motion(scene.image_bytes, public, i, scene.fx)
        files.append(SceneFiles(image, bg if ratio > 0.6 else None, scene.duration, ratio, draw, clip, clip_seconds, motion))
    # the last picture fills the quiet tail, like the classic render
    files[-1].seconds = scenes[-1].duration + TAIL_SECONDS
    report(10, "Animating the video")
    return remotion_render.render_silent(files, animation, total, public, workdir / "visuals.mp4", report)


def _render_animated(scenes, audio_path: Path, animation: AnimationSpec, music: "MusicTrack | None", total: float,
                     workdir: Path, report, t_start: float, sfx_wav: bytes | None = None) -> "RenderResult":
    visuals = _animated_visuals(scenes, animation, total, workdir, report)
    log.info("render: animated pictures made in %.1fs", time.monotonic() - t_start)
    report(88, "Adding voice and music")
    inputs = ["-i", visuals.name, "-i", audio_path.name]
    if music:
        music_path = workdir / f"music.{music.extension.lstrip('.') or 'mp3'}"
        music_path.write_bytes(music.data)
        inputs += ["-i", music_path.name]
    sfx_index = None
    if sfx_wav:
        (workdir / "sfx.wav").write_bytes(sfx_wav)
        inputs += ["-i", "sfx.wav"]
        sfx_index = 3 if music else 2
    video_out = workdir / "final.mp4"
    _run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(_audio_graph(1, 2 if music else None, music, total, sfx_index)),
          "-map", "0:v", "-map", "[aout]", "-t", str(total), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
          "-movflags", "+faststart", video_out.name], workdir, "Adding the sound")
    report(97, "Making preview picture")
    thumb = workdir / "thumb.jpg"
    _run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", "0.8", "-i", video_out.name, "-frames:v", "1",
          "-vf", "scale=540:-2", "-q:v", "3", thumb.name], workdir, "Making the preview picture")
    report(100, "Done")
    return RenderResult(video_bytes=video_out.read_bytes(), thumbnail_bytes=thumb.read_bytes(), duration_seconds=total,
                        width=WIDTH, height=HEIGHT)


def render_video(
    scenes: list[Scene],
    audio_bytes: bytes,
    audio_extension: str = "mp3",
    subtitles_ass: str | None = None,
    progress: ProgressCallback | None = None,
    fonts_dir: str | None = None,
    music: MusicTrack | None = None,
    animation: AnimationSpec | None = None,
    sfx_wav: bytes | None = None,
) -> RenderResult:
    if not scenes:
        raise RenderError("Add at least one image.")
    if any(s.duration <= 0.2 for s in scenes):
        raise RenderError("One of the scenes is too short. Each scene needs at least a fraction of a second.")

    def report(percent: int, text: str) -> None:
        if progress:
            progress(percent, text)

    total = round(sum(s.duration for s in scenes) + TAIL_SECONDS, 3)
    fade = min(FADE_SECONDS, min(s.duration for s in scenes) / 2)

    with tempfile.TemporaryDirectory() as tmp:
        workdir = Path(tmp)
        audio_path = workdir / f"audio.{audio_extension.lstrip('.') or 'mp3'}"
        audio_path.write_bytes(audio_bytes)
        if subtitles_ass:
            (workdir / "captions.ass").write_text(subtitles_ass, encoding="utf-8")

        t_start = time.monotonic()
        n = len(scenes)
        if animation is not None:
            try:
                return _render_animated(scenes, audio_path, animation, music, total, workdir, report, t_start, sfx_wav)
            except RemotionError as exc:   # never lose a video: fall back to the classic render
                log.warning("Animated render failed, using the classic render instead: %s", exc)
                report(5, "Using the classic style")
        # 1) prepare the pictures (fast: one small step per picture)
        prepared: list[Path] = []
        for i, scene in enumerate(scenes):
            report(3 + int(12 * i / n), f"Preparing scene {i + 1} of {n}")
            prepared.append(_prepare_image(scene.image_bytes, i, workdir))

        # 2) ONE ffmpeg run: move each picture, crossfade, captions, voice + music, encode once
        log.info("render: pictures prepared in %.1fs", time.monotonic() - t_start)
        report(15, "Rendering video")
        inputs: list[str] = []
        for path in prepared:
            inputs += ["-i", path.name]
        inputs += ["-i", audio_path.name]
        if music:
            music_path = workdir / f"music.{music.extension.lstrip('.') or 'mp3'}"
            music_path.write_bytes(music.data)
            inputs += ["-i", music_path.name]
        sfx_index = None
        if sfx_wav:
            (workdir / "sfx.wav").write_bytes(sfx_wav)
            sfx_index = n + (2 if music else 1)
            inputs += ["-i", "sfx.wav"]

        parts = []
        for i, scene in enumerate(scenes):
            # every clip except the last runs a little long, to overlap the crossfade
            length = scene.duration + (fade if i < n - 1 else TAIL_SECONDS)
            parts.append(_scene_filter(i, max(int(round(length * FPS)), 2)))
        last = "v0"
        elapsed = 0.0
        for i in range(1, n):
            elapsed += scenes[i - 1].duration
            label = f"x{i}"
            parts.append(f"[{last}][v{i}]xfade=transition=fade:duration={fade}:offset={round(elapsed, 3)}[{label}]")
            last = label
        if subtitles_ass:
            fonts = f":fontsdir={fonts_dir}" if fonts_dir else ""
            parts.append(f"[{last}]ass=captions.ass{fonts}[vout]")
        else:
            parts.append(f"[{last}]null[vout]")
        parts += _audio_graph(n, n + 1 if music else None, music, total, sfx_index)

        video_out = workdir / "final.mp4"

        def encode(hardware: bool) -> tuple[int, str]:
            cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-progress", "pipe:1", "-nostats", *inputs,
                   "-filter_complex", ";".join(parts), "-map", "[vout]", "-map", "[aout]", "-t", str(total),
                   *_video_codec_args(hardware), "-r", str(FPS),
                   "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", video_out.name]
            proc = subprocess.Popen(cmd, cwd=workdir, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                                    stderr=subprocess.PIPE, text=True)
            # safety net: never let one video block the app forever
            watchdog = threading.Timer(RENDER_TIME_LIMIT, proc.kill)
            watchdog.start()
            assert proc.stdout is not None
            for line in proc.stdout:
                if line.startswith("out_time_us="):
                    try:
                        done = int(line.split("=")[1]) / 1_000_000
                        report(15 + int(80 * min(max(done, 0) / total, 1.0)), "Rendering video")
                    except ValueError:
                        pass
            err = proc.stderr.read() if proc.stderr else ""
            code = proc.wait()
            watchdog.cancel()
            return code, err

        use_hw = _has_hardware_encoder()
        t_encode = time.monotonic()
        code, stderr_text = encode(use_hw)
        if code != 0 and use_hw:  # the video chip refused this job: do it the normal way
            _ENCODER_CACHE["vt"] = False
            code, stderr_text = encode(False)
        log.info("render: video built in %.1fs (hardware encoder: %s)", time.monotonic() - t_encode, use_hw)
        if code != 0:
            log.error("ffmpeg failed:\n%s", stderr_text[-4000:])
            lines = stderr_text.strip().splitlines()
            key = [l for l in lines if "rror" in l and "Task finished" not in l and "Terminating" not in l]
            tail = (key[:2] + lines[-2:]) if key else lines[-6:]
            raise RenderError(f"Rendering the video failed. Details: {' | '.join(tail)}")

        # 3) preview picture
        report(97, "Making preview picture")
        thumb = workdir / "thumb.jpg"
        _run(
            ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", "0.8", "-i", video_out.name,
             "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "3", thumb.name],
            workdir, "Making the preview picture",
        )
        report(100, "Done")
        return RenderResult(
            video_bytes=video_out.read_bytes(),
            thumbnail_bytes=thumb.read_bytes(),
            duration_seconds=total,
            width=WIDTH,
            height=HEIGHT,
        )
