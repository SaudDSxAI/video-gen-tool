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

from common import PROJECT, STUDIO, edit_dir, read, run_with_progress, scenes_cfg, video_dir, write

# A stuck Remotion/ffmpeg render (bad GPU driver, an infinite loop in a composition) used to hang forever
# and, because the worker that calls export() processes one job at a time, wedge every export behind it.
# Kill the render instead of waiting forever.
DECLICK = 0.006        # seconds of fade at every audio cut edge (no click when a sound is cut mid-wave)
RENDER_TIMEOUT_S = 3600  # 1 hour per Remotion step (a long video at full quality can need more than 15 minutes)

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
    cfg = scenes_cfg(video)
    if not [s for s in cfg.get("scenes") or [] if isinstance(s, dict) and s.get("id")]:
        # no scenes (built in parts, joined by hand, copied in): "@render" is the finished file the Studio registered
        # and plays (video_library.studio_base, audit A1) -- export that, never refuse
        from common import library
        lib = library()
        src, why = lib.studio_base(lib.VideoFolder(video_dir(video)))
        if src is None:
            raise RuntimeError(why)
        return src
    rf, prev = e / "render_full.mp4", e / "preview.mp4"
    if rf.exists() and (not prev.exists() or rf.stat().st_mtime >= prev.stat().st_mtime):
        return rf
    rem = cfg.get("remotion") or {}
    if not rem.get("entry") or not rem.get("comp"):
        raise RuntimeError("edit/scenes.json has scenes but no remotion entry/comp, so the animation cannot be rendered "
                           "(add them via cli.py checkout / commit)")
    write(st, {"kind": "export", "state": "rendering", "step": "Rendering the animation in full quality", "progress": 0, "at": time.time()})
    tmp = e / "render_full.rendering.mp4"
    npx = shutil.which("npx") or "npx"
    (e / "logs").mkdir(exist_ok=True)
    code = run_with_progress([npx, "remotion", "render", rem["entry"], rem["comp"], str(tmp), "--codec", "h264", "--crf", "18",
                              "--gl=angle", "--concurrency", "4"], STUDIO, e / "logs" / "render_full.log", st,
                             "Step 1 of 2: rendering the animation", RENDER_TIMEOUT_S, extra={"kind": "export"})
    if code == -9:
        raise RuntimeError(f"animation render timed out after {RENDER_TIMEOUT_S}s and was stopped")
    if code != 0 or not tmp.exists():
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
                    # the real place of the file (edit/render_full.mp4, or a finished file at the top of the folder / in old/)
                    try:
                        inside = render_src.resolve().relative_to((PROJECT / "videos").resolve()).as_posix()
                    except ValueError:
                        inside = f"{rel}/edit/{render_src.name}"
                    out[src] = f"{base}/video-files/{quote(inside)}"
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
    st = e / "full_render.json"
    code = run_with_progress([npx, "remotion", "render", "src/studio_timeline_entry.ts", "StudioTimeline", str(tmp), f"--props={pf}",
                              "--codec", "h264", "--crf", crf, "--gl=angle", "--concurrency", "4"],
                             STUDIO, e / "logs" / "export_render.log", st,
                             # "Step 2 of 2" only after the animation render (step 1); a finished file needs no step 1
                             "Step 2 of 2: rendering the final video" if render_src and render_src.name == "render_full.mp4"
                             else "Rendering the final video",
                             RENDER_TIMEOUT_S, extra={"kind": "export"})
    if code == -9:
        raise RuntimeError(f"export render timed out after {RENDER_TIMEOUT_S}s and was stopped")
    if code != 0 or not tmp.exists():
        raise RuntimeError("render failed: " + (e / "logs" / "export_render.log").read_text(encoding="utf-8", errors="replace")[-500:])
    tmp.replace(out)


def _expected(tl: dict, opts: dict) -> dict:
    """What the export must look like: the timeline's length; the size and fps the export renders at (Remotion path:
    the chosen height / fps; the basic ffmpeg path: the timeline's own)."""
    W, H = int(tl.get("width") or 1080), int(tl.get("height") or 1920)
    vis = [t for t in tl.get("tracks") or [] if not t.get("hidden")]
    D = max([float(c.get("start") or 0) + float(c.get("dur") or 0) for t in vis for c in t.get("clips") or []] or [0])
    scale = int(opts["height"]) / H if opts.get("height") else 1.0
    return {"seconds": D or None, "width": _even(W * scale), "height": _even(H * scale),
            "fps": float(opts.get("fps") or tl.get("fps") or 30)}


def check_filed(video: str, file_log: str, expect: dict) -> dict:
    """Check the version tools/video.py just filed (its number is in the "saved: ... (version N)" line) and its upload
    copy. Never raises: a failed check is reported as a problem, the export itself stays done."""
    import re
    from common import library
    try:
        lib = library()
        m = re.search(r"\(version (\d+)\)", file_log or "")
        chk = lib.verify_version(lib.VideoFolder(video_dir(video)), int(m.group(1)) if m else None, **expect)
        chk["summary"] = lib.check_summary(chk)
        chk["expected"] = expect
        return chk
    except Exception as ex:  # noqa: BLE001
        return {"ok": False, "problems": [f"the finished file could not be checked ({type(ex).__name__}: {ex})"],
                "summary": "not checked"}


def export(video: str) -> bool:
    """True when the export was filed; False after writing "failed" + the reason into edit/full_render.json."""
    e = edit_dir(video)
    d = video_dir(video)
    st = e / "full_render.json"
    t0 = time.time()
    try:
        from validate import disk_problem
        no_room, _ = disk_problem()                   # audit G3: say it before the render, not as a crash minutes in
        if no_room:
            raise RuntimeError(no_room)
        tl = read(e / "timeline.json", {}) or {}
        if tl.get("v") != 2:
            raise RuntimeError("open this video's Studio page once (it upgrades the timeline), then export again")
        opts = read(e / "export_options.json", {}) or {}
        (e / "logs").mkdir(exist_ok=True)
        uses_render = any(c.get("src") == "@render" for t in tl.get("tracks") or [] if not t.get("hidden") for c in t.get("clips") or [])
        render_src = _render_full(video, st) if uses_render else None
        write(st, {"kind": "export", "state": "rendering", "step": "Rendering the final video", "at": time.time()})
        out = e / f"{d.name}_export.mp4"
        missing = missing_sources(tl, d, render_src)
        note = f"{len(missing)} clip(s) reference a missing file and were left out of the export: {', '.join(missing[:5])}" if missing else None
        expect = _expected(tl, opts)
        try:
            _remotion(video, tl, render_src, out, opts)
        except Exception as ex:  # noqa: BLE001  -- fall back to the plain ffmpeg builder (no effects / animations)
            expect = _expected(tl, {})                        # the basic exporter keeps the timeline's own size and fps
            from render_runner import _reason
            why = _reason(str(ex))
            why = str(ex)[:160] if why.startswith("The render stopped with an error") else why
            note = (note + "; " if note else "") + ("Used the basic exporter, so effects, animations and the chosen size / "
                                                    f"quality were not applied. Why: {why}")
            write(st, {"kind": "export", "state": "rendering", "step": "Building the final video (basic)", "at": time.time()})
            tmp = e / "export_tmp"
            shutil.rmtree(tmp, ignore_errors=True)
            tmp.mkdir(exist_ok=True)                         # the Mac folder blocks deletes: rmtree may leave it there
            cmd = build_command(tl, d, render_src, out, tmp)
            (e / "logs" / "export_cmd.json").write_text(json.dumps(cmd, indent=1), encoding="utf-8")
            r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
            if r.returncode != 0 or not out.exists():
                raise RuntimeError("ffmpeg: " + r.stderr[-600:])
        write(st, {"kind": "export", "state": "rendering", "step": "Filing the new version", "at": time.time()})
        tool = PROJECT / "tools" / "video.py"
        # the full path inside videos/ ("Channel/NNN_slug"), not just the folder name: the same folder name in two
        # channels used to file the export into the wrong video (or fail as ambiguous)
        # --source studio-export: the Studio's "@render" base and the scene preview must never use this file (it is the
        # edited timeline; its text and sound would be applied twice)
        f1 = subprocess.run([sys.executable, str(tool), "file", video, str(out), "--source", "studio-export"],
                            capture_output=True, text=True, cwd=PROJECT)
        if f1.returncode != 0:
            raise RuntimeError("video.py file: " + (f1.stderr or f1.stdout)[-400:])
        f2 = subprocess.run([sys.executable, str(tool), "finish", video], capture_output=True, text=True, cwd=PROJECT)
        if f2.returncode != 0:      # the version is filed (the export itself worked), but no upload copy / tidy
            lines = (f2.stderr + "\n" + f2.stdout).strip().splitlines()
            why = [ln for ln in lines if ln.startswith(("FAIL", "error", "Traceback")) or "Error" in ln] or lines
            note = (note + "; " if note else "") + "exported, but the finishing step (upload copy, tidy, checks) reported: " + \
                (" | ".join(why[-3:]) if why else f"exit {f2.returncode}")
        saved = [ln for ln in (f1.stdout + f2.stdout).splitlines() if ln.startswith(("saved:", "UPLOAD THIS"))]
        # audit E1: never say "Exported" without looking at the file (length, sound, size, fps, black, upload copy)
        write(st, {"kind": "export", "state": "rendering", "step": "Checking the finished file", "progress": 1, "at": time.time()})
        chk = check_filed(video, f1.stdout, expect)
        write(st, {"kind": "export", "state": "done", "seconds": round(time.time() - t0), "file": saved[-1] if saved else None, "note": note,
                   "missing": missing or None, "check": chk, "log": (f1.stdout + f2.stdout + f2.stderr)[-600:], "at": time.time()})
        return True
    except Exception as ex:  # noqa: BLE001
        write(st, {"kind": "export", "state": "failed", "error": str(ex)[-800:], "seconds": round(time.time() - t0), "at": time.time()})
        sys.stderr.write(str(ex)[-600:] + "\n")
        return False
