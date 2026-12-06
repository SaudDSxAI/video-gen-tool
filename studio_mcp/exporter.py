"""Export = the Studio page's timeline (edit/timeline.json, v2) -> one finished video, with ffmpeg.

Same rules as the browser preview (frontend .../studio/model.ts + engine.ts):
- visual tracks are stacked bottom-up (main track first, then the tracks above it); each clip is fitted inside the
  canvas, then scaled / moved / rotated / mirrored / faded by its "tf"; text clips are drawn with drawtext;
- every sound (audio-track clips, and the own sound of video clips that are not muted) is placed at its start,
  with speed, volume (gain or points, in source seconds), fade in / out; muted or hidden tracks are left out;
- "@render" = this video's Remotion composition, rendered in full quality first (cached in edit/render_full.mp4
  until the scenes change).
Then the file is filed as the next version with tools/video.py file + finish (-14 LUFS upload copy, old ones to old/).
usage: python render_runner.py --export <video>
"""
import json
import math
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

from common import PROJECT, STUDIO, edit_dir, read, scenes_cfg, video_dir, write

# A stuck Remotion/ffmpeg render (bad GPU driver, an infinite loop in a composition) used to hang forever
# and, because the worker that calls export() processes one job at a time, wedge every export behind it.
# Kill the render instead of waiting forever.
DECLICK = 0.006        # seconds of fade at every audio cut edge (no click when a sound is cut mid-wave)
RENDER_TIMEOUT_S = 900  # 15 minutes -- generous for these short-form videos; raise if a real render ever needs more.

FONTS = ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial Bold.ttf",
         "/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]


def _font() -> str | None:
    for f in FONTS:
        if Path(f).exists():
            return f
    return None


def _has_audio(p: Path) -> bool:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True)
    return bool(r.stdout.strip())


def _num(x) -> str:
    return f"{float(x):.4f}".rstrip("0").rstrip(".") or "0"


def _even(x: float) -> int:
    return max(2, int(round(x / 2)) * 2)


def _color(c: str | None, default: str = "white") -> str:
    if not c:
        return default
    c = c.strip()
    return "0x" + c[1:] if c.startswith("#") else c


def _volume_filter(c: dict) -> str:
    """volume as a function of local time t (seconds since the clip starts)."""
    pts = sorted(c.get("points") or [], key=lambda p: p["t"])
    if not pts:
        return f"volume={_num(c.get('gain', 1))}"
    S = f"({_num(c.get('in', 0))}+t*{_num(c.get('speed', 1))})"
    expr = _num(pts[-1]["v"])
    for i in range(len(pts) - 1, 0, -1):
        a, b = pts[i - 1], pts[i]
        seg = f"{_num(a['v'])}+({_num(b['v'] - a['v'])})*({S}-{_num(a['t'])})/{_num(max(1e-6, b['t'] - a['t']))}"
        expr = f"if(lt({S},{_num(b['t'])}),{seg},{expr})"
    expr = f"if(lt({S},{_num(pts[0]['t'])}),{_num(pts[0]['v'])},{expr})"
    return f"volume='{expr}':eval=frame"


def _atempo(speed: float) -> str:
    out, s = [], speed
    while s > 2.0:
        out.append("atempo=2.0"); s /= 2.0
    while s < 0.5:
        out.append("atempo=0.5"); s /= 0.5
    if abs(s - 1.0) > 1e-3:
        out.append(f"atempo={_num(s)}")
    return ",".join(out)


def missing_sources(tl: dict, folder: Path, render_src: Path | None) -> list[str]:
    """Clip sources that don't resolve to a real file -- the export silently skips these (both the
    Remotion path and the ffmpeg fallback), so the caller should warn the user rather than let the
    export look like it fully succeeded."""
    missing: list[str] = []
    seen: set[str] = set()
    for tr in tl.get("tracks") or []:
        for c in tr.get("clips") or []:
            src = c.get("src")
            if not src or src in seen or c.get("media") == "text":
                continue
            seen.add(src)
            ok = bool(render_src and render_src.exists()) if src == "@render" else (folder / src).resolve().exists()
            if not ok:
                missing.append(src)
    return missing


def build_command(tl: dict, folder: Path, render_src: Path | None, out: Path, tmp: Path) -> list[str]:
    W, H, FPS = int(tl.get("width") or 1080), int(tl.get("height") or 1920), int(tl.get("fps") or 30)
    tracks = tl.get("tracks") or []
    D = max([c["start"] + c["dur"] for t in tracks for c in t.get("clips") or []] or [0])
    if D <= 0:
        raise ValueError("The timeline is empty.")
    args = ["ffmpeg", "-v", "error", "-y"]
    graph = [f"color=c=black:s={W}x{H}:r={FPS}:d={_num(D)}[base]"]
    last, n = "base", 0
    sounds: list[tuple[int, dict]] = []
    font = _font()

    def path_of(src: str) -> Path | None:
        if src == "@render":
            return render_src
        p = (folder / src).resolve()
        return p if p.exists() else None

    visual = [t for t in tracks if t.get("kind") == "video"]
    for tr in reversed(visual):                       # main track first, then the tracks above it
        if tr.get("hidden"):
            continue
        for c in tr.get("clips") or []:
            s, d = float(c["start"]), float(c["dur"])
            tf = c.get("tf") or {}
            x, y = _num(tf.get("x", 0)), _num(tf.get("y", 0))
            enable = f"enable='between(t,{_num(s)},{_num(s + d)})'"
            if c.get("media") == "text":
                txt = (c.get("text") or {})
                if not font or not txt.get("text"):
                    continue
                tfile = tmp / f"{c['id']}.txt"
                tfile.write_text(txt["text"], encoding="utf-8")
                size = int((txt.get("size") or 72) * (tf.get("scale") or 1))
                box = f":box=1:boxcolor={_color(txt.get('bg'))}:boxborderw={max(8, size // 4)}" if txt.get("bg") else ""
                alpha = f":alpha={_num(tf.get('opacity', 1))}" if tf.get("opacity", 1) < 1 else ""
                graph.append(f"[{last}]drawtext=fontfile='{font}':textfile='{tfile}':fontsize={size}:fontcolor={_color(txt.get('color'))}"
                             f"{box}{alpha}:expansion=none:line_spacing={size // 5}:x=(w-text_w)/2+{x}:y=(h-text_h)/2+{y}:{enable}[o{c['id']}]")
                last = f"o{c['id']}"
                continue
            f = path_of(c.get("src") or "")
            if not f:
                continue
            sp, inn = float(c.get("speed") or 1), float(c.get("in") or 0)
            if c.get("media") == "image":
                args += ["-loop", "1", "-framerate", str(FPS), "-t", _num(d), "-i", str(f)]
                chain = f"[{n}:v]setpts=PTS-STARTPTS"
            else:
                args += ["-ss", _num(inn), "-t", _num(d * sp), "-i", str(f)]
                chain = f"[{n}:v]setpts=(PTS-STARTPTS)/{_num(sp)}"
            sc = float(tf.get("scale") or 1)
            chain += f",fps={FPS},scale={_even(W * sc)}:{_even(H * sc)}:force_original_aspect_ratio=decrease,setsar=1"
            if tf.get("flip"):
                chain += ",hflip"
            rot = float(tf.get("rotate") or 0)
            op = float(tf.get("opacity", 1))
            if rot or op < 1:
                chain += ",format=rgba"
            if rot:
                a = _num(rot * math.pi / 180)
                chain += f",rotate={a}:c=none:ow=rotw({a}):oh=roth({a})"
            if op < 1:
                chain += f",colorchannelmixer=aa={_num(op)}"
            chain += f",setpts=PTS+{_num(s)}/TB[c{n}]"
            graph.append(chain)
            graph.append(f"[{last}][c{n}]overlay=x=(W-w)/2+{x}:y=(H-h)/2+{y}:eof_action=pass:{enable}[o{n}]")
            last = f"o{n}"
            if c.get("media") == "video" and not tr.get("mute") and not c.get("mute") and _has_audio(f):
                sounds.append((n, c))
            n += 1
    graph.append(f"[{last}]format=yuv420p[vout]")

    for tr in tracks:
        if tr.get("kind") != "audio" or tr.get("mute"):
            continue
        for c in tr.get("clips") or []:
            if c.get("mute"):
                continue
            f = path_of(c.get("src") or "")
            if not f:
                continue
            sp, inn, d = float(c.get("speed") or 1), float(c.get("in") or 0), float(c["dur"])
            if c.get("loop"):
                args += ["-stream_loop", "-1"]
            args += ["-ss", _num(inn), "-t", _num(d * sp), "-i", str(f)]
            sounds.append((n, c))
            n += 1

    labels = []
    for k, c in sounds:
        d, s = float(c["dur"]), float(c["start"])
        parts = [p for p in [_atempo(float(c.get("speed") or 1)), "aresample=48000",
                             "aformat=sample_fmts=fltp:channel_layouts=stereo", "asetpts=PTS-STARTPTS", _volume_filter(c)] if p]
        fi, fo = float(c.get("fadeIn") or 0), float(c.get("fadeOut") or 0)
        # every cut edge gets at least a 6 ms fade (7 Dec 2026): a split/trim in the middle of a sound used to start or
        # stop the wave mid-swing, which clicks. 6 ms is far too short to hear as a fade.
        fi, fo = max(fi, DECLICK), max(fo, DECLICK)
        if d > 2 * DECLICK:
            parts.append(f"afade=t=in:st=0:d={_num(min(fi, d / 2))}")
            parts.append(f"afade=t=out:st={_num(max(0, d - min(fo, d / 2)))}:d={_num(min(fo, d / 2))}")
        ms = int(round(s * 1000))
        parts.append(f"adelay={ms}|{ms}")
        graph.append(f"[{k}:a]" + ",".join(parts) + f"[a{k}]")
        labels.append(f"[a{k}]")
    if labels:
        graph.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:dropout_transition=0,apad,atrim=0:{_num(D)}[aout]")
    else:
        graph.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{_num(D)}[aout]")

    return args + ["-filter_complex", ";".join(graph), "-map", "[vout]", "-map", "[aout]",
                   "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                   "-c:a", "aac", "-b:a", "192k", "-t", _num(D), "-movflags", "+faststart", str(out)]


def _render_full(video: str, st: Path) -> Path:
    """Full-quality render of the Remotion composition (cached until the scenes change)."""
    e = edit_dir(video)
    rf, prev = e / "render_full.mp4", e / "preview.mp4"
    if rf.exists() and (not prev.exists() or rf.stat().st_mtime >= prev.stat().st_mtime):
        return rf
    rem = scenes_cfg(video).get("remotion") or {}
    if not rem.get("entry") or not rem.get("comp"):
        raise RuntimeError("this video has no Remotion composition to render")
    write(st, {"state": "rendering", "step": "Rendering the animation in full quality", "at": time.time()})
    tmp = e / "render_full.rendering.mp4"
    npx = shutil.which("npx") or "npx"
    (e / "logs").mkdir(exist_ok=True)
    with open(e / "logs" / "render_full.log", "w") as log:
        try:
            r = subprocess.run([npx, "remotion", "render", rem["entry"], rem["comp"], str(tmp), "--codec", "h264", "--crf", "18",
                                "--gl=angle", "--concurrency", "4", "--log=error"], cwd=STUDIO, stdout=log, stderr=subprocess.STDOUT,
                               timeout=RENDER_TIMEOUT_S)
        except subprocess.TimeoutExpired:
            raise RuntimeError(f"animation render timed out after {RENDER_TIMEOUT_S}s and was stopped")
    if r.returncode != 0 or not tmp.exists():
        raise RuntimeError("animation render failed: " + (e / "logs" / "render_full.log").read_text(encoding="utf-8", errors="replace")[-400:])
    tmp.replace(rf)
    return rf


SHARED = ["model.ts", "look.ts", "fonts.ts"]
FRONT_STUDIO = PROJECT / "frontend" / "src" / "app" / "(app)" / "folders" / "studio"


def _urls(tl: dict, rel: str, render_src: Path | None, base: str) -> dict:
    from urllib.parse import quote
    out = {}
    for tr in tl.get("tracks") or []:
        for c in tr.get("clips") or []:
            src = c.get("src")
            if not src or src in out:
                continue
            if src == "@render":
                if render_src:
                    out[src] = f"{base}/video-files/{quote(rel)}/edit/{quote(render_src.name)}"
            else:
                out[src] = f"{base}/video-files/{quote(rel)}/{quote(src)}"
    return out


def _audio_urls(video: str, tl: dict, render_src: Path | None, rel: str, base: str) -> dict:
    """The sound of every video file a clip plays with sound, extracted once to edit/export_audio/ (an <Audio> can't
    read it from the video file reliably)."""
    from urllib.parse import quote
    e = edit_dir(video)
    d = video_dir(video)
    folder = e / "export_audio"
    out = {}
    for tr in tl.get("tracks") or []:
        if tr.get("mute") or tr.get("hidden"):
            continue
        for c in tr.get("clips") or []:
            src = c.get("src")
            if c.get("media") != "video" or c.get("mute") or not src or src in out:
                continue
            f = render_src if src == "@render" else (d / src)
            if not f or not f.exists() or not _has_audio(f):
                continue
            folder.mkdir(exist_ok=True)
            name = ("render" if src == "@render" else src.replace("/", "_")) + ".m4a"
            dest = folder / name
            if not dest.exists() or dest.stat().st_mtime < f.stat().st_mtime:
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-vn", "-c:a", "aac", "-b:a", "192k", str(dest)], capture_output=True)
            if dest.exists():
                out[src] = f"{base}/video-files/{quote(rel)}/edit/export_audio/{quote(name)}"
    return out


def _remotion(video: str, tl: dict, render_src: Path | None, out: Path, opts: dict) -> None:
    """Render the timeline with the StudioTimeline composition (same look code as the Studio page)."""
    import os
    e = edit_dir(video)
    shared = STUDIO / "src" / "studio_timeline" / "shared"
    shared.mkdir(parents=True, exist_ok=True)
    for f in SHARED:                                     # tracked in git too; only rewrite when the page's copy changed
        if not (shared / f).exists() or (shared / f).read_bytes() != (FRONT_STUDIO / f).read_bytes():
            shutil.copyfile(FRONT_STUDIO / f, shared / f)
    rel = video_dir(video).relative_to((PROJECT / "videos").resolve()).as_posix()
    base = os.environ.get("STUDIO_BACKEND_URL", "http://127.0.0.1:8010").rstrip("/")
    H = int(tl.get("height") or 1920)
    fps = int(opts.get("fps") or tl.get("fps") or 30)
    scale = (int(opts["height"]) / H) if opts.get("height") else 1.0
    props = {"tl": tl, "urls": _urls(tl, rel, render_src, base), "audioUrls": _audio_urls(video, tl, render_src, rel, base), "scale": scale, "fps": fps}
    pf = e / "export_props.json"
    pf.write_text(json.dumps(props), encoding="utf-8")
    npx = shutil.which("npx") or "npx"
    crf = "14" if opts.get("quality") == "high" else "18"
    tmp = out.with_name(out.stem + ".rendering.mp4")
    import re
    st = e / "full_render.json"
    last = 0.0
    timed_out = threading.Event()
    with open(e / "logs" / "export_render.log", "w", encoding="utf-8") as log:
        p = subprocess.Popen([npx, "remotion", "render", "src/studio_timeline_entry.ts", "StudioTimeline", str(tmp), f"--props={pf}",
                              "--codec", "h264", "--crf", crf, "--gl=angle", "--concurrency", "4"],
                             cwd=STUDIO, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
                             encoding="utf-8", errors="replace")
        # Watchdog: a hang with no output (the per-line loop below never times out on its own) still gets killed.
        watchdog = threading.Timer(RENDER_TIMEOUT_S, lambda: (timed_out.set(), p.kill()))
        watchdog.daemon = True
        watchdog.start()
        try:
            for line in p.stdout or []:
                m = re.search(r"(Rendered|Encoded) (\d+)/(\d+)", line)
                if m:
                    frac = int(m.group(2)) / max(1, int(m.group(3)))
                    prog = frac * 0.9 if m.group(1) == "Rendered" else 0.9 + frac * 0.1
                    if time.time() - last > 1.0:
                        last = time.time()
                        write(st, {"state": "rendering", "step": f"Rendering the final video {int(prog * 100)}%", "progress": round(prog, 3), "at": time.time()})
                    continue
                log.write(line)
            r = p
            r.wait()
        finally:
            watchdog.cancel()
    if timed_out.is_set():
        raise RuntimeError(f"export render timed out after {RENDER_TIMEOUT_S}s and was stopped")
    if r.returncode != 0 or not tmp.exists():
        raise RuntimeError("render failed: " + (e / "logs" / "export_render.log").read_text(encoding="utf-8", errors="replace")[-500:])
    tmp.replace(out)


def export(video: str) -> None:
    e = edit_dir(video)
    d = video_dir(video)
    st = e / "full_render.json"
    t0 = time.time()
    try:
        tl = read(e / "timeline.json", {}) or {}
        if tl.get("v") != 2:
            raise RuntimeError("open this video's Studio page once (it upgrades the timeline), then export again")
        opts = read(e / "export_options.json", {}) or {}
        (e / "logs").mkdir(exist_ok=True)
        uses_render = any(c.get("src") == "@render" for t in tl.get("tracks") or [] if not t.get("hidden") for c in t.get("clips") or [])
        render_src = _render_full(video, st) if uses_render else None
        write(st, {"state": "rendering", "step": "Rendering the final video", "at": time.time()})
        out = e / f"{d.name}_export.mp4"
        missing = missing_sources(tl, d, render_src)
        note = f"{len(missing)} clip(s) reference a missing file and were left out of the export: {', '.join(missing[:5])}" if missing else None
        try:
            _remotion(video, tl, render_src, out, opts)
        except Exception as ex:  # noqa: BLE001  -- fall back to the plain ffmpeg builder (no effects / animations)
            note = (note + "; " if note else "") + f"used the basic exporter ({str(ex)[:160]})"
            write(st, {"state": "rendering", "step": "Building the final video (basic)", "at": time.time()})
            tmp = e / "export_tmp"
            shutil.rmtree(tmp, ignore_errors=True)
            tmp.mkdir(exist_ok=True)                         # the Mac folder blocks deletes: rmtree may leave it there
            cmd = build_command(tl, d, render_src, out, tmp)
            (e / "logs" / "export_cmd.json").write_text(json.dumps(cmd, indent=1), encoding="utf-8")
            r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode != 0 or not out.exists():
                raise RuntimeError("ffmpeg: " + r.stderr[-600:])
        write(st, {"state": "rendering", "step": "Filing the new version", "at": time.time()})
        tool = PROJECT / "tools" / "video.py"
        f1 = subprocess.run([sys.executable, str(tool), "file", d.name, str(out)], capture_output=True, text=True, cwd=PROJECT)
        if f1.returncode != 0:
            raise RuntimeError("video.py file: " + (f1.stderr or f1.stdout)[-400:])
        f2 = subprocess.run([sys.executable, str(tool), "finish", d.name], capture_output=True, text=True, cwd=PROJECT)
        saved = [ln for ln in (f1.stdout + f2.stdout).splitlines() if ln.startswith(("saved:", "UPLOAD THIS"))]
        write(st, {"state": "done", "seconds": round(time.time() - t0), "file": saved[-1] if saved else None, "note": note,
                   "missing": missing or None, "log": (f1.stdout + f2.stdout)[-600:], "at": time.time()})
    except Exception as ex:  # noqa: BLE001
        write(st, {"state": "failed", "error": str(ex)[-800:], "seconds": round(time.time() - t0), "at": time.time()})
