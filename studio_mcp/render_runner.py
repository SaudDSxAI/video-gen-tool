"""Renders scene clips of one video with Remotion (frame ranges), one after another, then joins them
into edit/preview.mp4.  Started in the background by the MCP tool render_scenes.
usage: python render_runner.py <video> <scene_id> [<scene_id> ...] [--scale 0.5]
       python render_runner.py --full <video> | --export <video> | --task <resync|voice> <video> '<json args>'"""
import json
import os
import re
import shutil
import subprocess
import sys
import time

from common import STUDIO, edit_dir, run_with_progress, scenes_cfg, set_render, video_dir, write


def _log_tail(p, n: int) -> str:
    """Last n characters of a render log (Remotion / ffmpeg logs can hold bytes that are not valid UTF-8)."""
    try:
        # strip terminal colour codes (ESC[..m) so the app shows plain text
        return re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", p.read_text(encoding="utf-8", errors="replace"))[-n:]
    except OSError:
        return ""


def _probe_duration(p) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip() or 0)
    except ValueError:
        return 0.0


def _has_audio(p) -> bool:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(p)],
                       capture_output=True, text=True)
    return bool(r.stdout.strip())


def base_video(video: str):
    """The newest full render of the COMPOSITION (used for scenes that have no clip of their own yet). Never a Studio
    export (vNN filed from edit/*_export.mp4): that is the edited timeline, and cutting scenes out of it put the
    timeline's text and sound into the preview twice. Never a _publish/_preview copy. Looks in old/ too, because
    finish moves older versions there; edit/render_full.mp4 (the exporter's cached render) counts as well."""
    import re
    from common import peek
    d = video_dir(video)
    exports = set()
    for e in (peek(d / "video.json", {}) or {}).get("versions") or []:
        if e.get("source") == "studio-export" or str(e.get("original_name") or "").endswith("_export.mp4"):
            try:
                exports.add(int(e.get("version")))
            except (TypeError, ValueError):
                pass
    cands = []
    for folder in (d, d / "old"):
        for p in folder.glob("v*.mp4") if folder.is_dir() else []:
            m = re.match(r"v(\d+)_(.+)\.mp4$", p.name)
            if p.is_file() and m and int(m.group(1)) not in exports and not m.group(2).endswith(("_publish", "_preview")):
                cands.append(p)
    cands += [p for p in (d / "work").glob("*.mp4") if p.is_file()] if (d / "work").is_dir() else []
    if (d / "edit" / "render_full.mp4").is_file():
        cands.append(d / "edit" / "render_full.mp4")
    return max(cands, key=lambda p: p.stat().st_mtime) if cands else None


def stitch(video: str) -> str | None:
    """edit/preview.mp4 = every scene in order: its own clip when it has one, else that part of the last full render.
    Everything is re-encoded to one size so the pieces always join cleanly."""
    e = edit_dir(video)
    cfg = scenes_cfg(video)
    rem = cfg.get("remotion") or {}
    fps = rem.get("fps", 30)
    # preview = half size of the real video, same shape (a 16:9 video used to be squeezed into 540x960)
    W, H = int(rem.get("width") or 1080), int(rem.get("height") or 1920)
    pw, ph = max(2, round(W / 4) * 2), max(2, round(H / 4) * 2)
    base = base_video(video)
    base_audio = _has_audio(base) if base else False
    ins, parts = [], []
    silent: dict[int, float] = {}        # part -> seconds of silence to use (that input has no sound stream)
    for s in cfg.get("scenes", []):
        clip = e / "clips" / f"{s['id']}.mp4"
        if clip.exists():
            ins += ["-i", str(clip)]
            if not _has_audio(clip):
                silent[len(parts)] = _probe_duration(clip) or (s["to"] - s["from"] + 1) / fps
        elif base:
            seg = (s["to"] - s["from"] + 1) / fps
            ins += ["-ss", f"{s['from'] / fps:.3f}", "-t", f"{seg:.3f}", "-i", str(base)]
            if not base_audio:
                silent[len(parts)] = seg
        else:
            continue
        parts.append(len(parts))
    if not parts:
        return "no clips and no full render"
    chains = "".join(
        f"[{i}:v]scale={pw}:{ph}:force_original_aspect_ratio=decrease,pad={pw}:{ph}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps={fps}[v{i}];"
        + (f"anullsrc=r=48000:cl=stereo,atrim=0:{silent[i]:.3f},aformat=sample_fmts=fltp:channel_layouts=stereo[a{i}];"
           if i in silent else f"[{i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a{i}];")
        for i in parts)
    cat = "".join(f"[v{i}][a{i}]" for i in parts) + f"concat=n={len(parts)}:v=1:a=1[v][a]"
    tmp = e / "preview.tmp.mp4"
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", chains + cat, "-map", "[v]", "-map", "[a]",
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-c:a", "aac", "-b:a", "128k",
                        "-movflags", "+faststart", str(tmp)], capture_output=True, text=True)
    if r.returncode != 0:
        return r.stderr[-800:]
    tmp.replace(e / "preview.mp4")
    make_visuals(video)
    # one picture per scene (middle frame) for the Studio page
    (e / "thumbs").mkdir(exist_ok=True)
    for s in cfg.get("scenes", []):
        mid = ((s["from"] + s["to"]) / 2) / fps
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{mid:.2f}", "-i", str(e / "preview.mp4"), "-frames:v", "1",
                        "-vf", "scale=270:-2", "-q:v", "4", str(e / "thumbs" / f"{s['id']}.jpg")], capture_output=True)
    return None


# Started from the Claude desktop app, PATH can be short: add the usual places of node/npx and ffmpeg.
os.environ["PATH"] = os.pathsep.join([os.environ.get("PATH", ""), "/usr/local/bin", "/opt/homebrew/bin",
                                      os.path.expanduser("~/.npm-global/bin")])


def full_render(video: str) -> None:
    """Final full-quality render with the video's own render.sh (same as running it in Terminal)."""
    e = edit_dir(video)
    sh = video_dir(video) / "render.sh"
    st = e / "full_render.json"
    from validate import check
    chk = check(video, final=True)
    if not chk["ok"]:                     # plain-words reasons BEFORE Remotion starts (e.g. plan.json without TOTAL)
        msg = "Not rendered: " + " | ".join(chk["errors"])
        write(st, {"kind": "final", "state": "failed", "error": msg, "errors": chk["errors"], "at": time.time()})
        sys.stderr.write(msg + "\n")
        sys.exit(1)
    started = time.time()
    write(st, {"kind": "final", "state": "rendering", "step": "Starting the final render", "progress": 0, "started": started, "at": time.time()})
    t0 = time.time()
    (e / "logs").mkdir(parents=True, exist_ok=True)
    code = run_with_progress(["bash", str(sh)], video_dir(video), e / "logs" / "full_render.log", st,
                             "Final render", 3 * 3600, extra={"kind": "final", "started": started})
    tail = _log_tail(e / "logs" / "full_render.log", 600)
    if code == -9:
        tail = "stopped after 3 hours with no end\n" + tail
    note = None
    tracks_note = None
    if code == 0:
        note = remove_deleted_pieces(video)
        # Self-heal (4 Dec 2026): a final render can come from a new voice.wav / rebuilt scenes.json
        # that something upstream changed directly instead of through checkout/commit (which is what
        # used to rebuild the Studio timeline automatically). Without this, the published video is new
        # but the editor Saud actually opens still shows the old cut/voice/duration -- that is exactly
        # what looked like "the app won't show my updated video". Rebuilding the tracks here means a
        # finished render and what Saud sees in Studio can never drift apart, whatever changed it.
        # (6 Dec 2026) refresh_after_render saves through the same path as commit but never touches
        # edit/.claude_work, makes at most ONE undo point (none if nothing changed), and is skipped when
        # Claude's open checkout has uncommitted edits to scenes/timeline (reported in tracks_error).
        try:
            from project import refresh_after_render
            res = refresh_after_render(video)
            if res.get("notes"):
                tracks_note = "render is done, but: " + "; ".join(res["notes"])
        except (Exception, SystemExit) as exc:  # noqa: BLE001 -- the render itself still succeeded either way
            tracks_note = f"render is done, but the Studio timeline could not be refreshed: {exc}"
    chk = None
    if code == 0:
        # audit E1: look at the finished file before saying "done" (length vs the scenes, sound, size, fps, black,
        # upload copy). A failed check does not undo the render; it is shown as "Final render — N problems".
        write(st, {"kind": "final", "state": "rendering", "step": "Checking the finished file", "progress": 1,
                   "started": started, "at": time.time()})
        try:
            from common import library
            lib = library()
            vf = lib.VideoFolder(video_dir(video))
            chk = lib.verify_version(vf, None, **lib.expect_final(vf))
            chk["summary"] = lib.check_summary(chk)
        except Exception as exc:  # noqa: BLE001
            chk = {"ok": False, "problems": [f"the finished file could not be checked ({type(exc).__name__}: {exc})"],
                   "summary": "not checked"}
    write(st, {"kind": "final", "state": "done" if code == 0 else "failed", "seconds": round(time.time() - t0), "log": tail,
               **({} if code == 0 else {"error": _reason(tail)}),
               "cut": note, "tracks_error": tracks_note, "check": chk, "at": time.time()})
    if code != 0:              # so the app's render list shows "failed" with the reason, not "done"
        sys.stderr.write(_reason(tail) + "\n" + tail[-400:])
        sys.exit(1)


def _reason(log: str) -> str:
    """Plain-words cause of a failed render, for Saud and Claude."""
    if "Failed to launch the browser process" in log:
        return ("The hidden Chrome that draws the frames could not start. Usual cause: the app was started inside an "
                "editor (e.g. Antigravity / VS Code terminal). Restart it from macOS Terminal or 'Start Video App.command'.")
    if "Could not find composition" in log or "No composition with the ID" in log:
        return "Remotion could not find the composition id given in edit/scenes.json / render.sh (check the comp name and entry file)."
    if "ENOENT" in log or ("404" in log and "staticFile" in log):
        return "A file the composition loads is missing (see the log for its name). Run cli.py check."
    if "Cannot find module" in log or "Could not resolve" in log:
        return "The composition's code imports a file that does not exist (see the log). Fix the import, then render again."
    if "ENOSPC" in log or "No space left" in log:
        return "The Mac's disk is full: free some space, then render again."
    if "stopped after 3 hours" in log or "timed out after" in log:
        return "The render ran too long without finishing and was stopped."
    if "could not determine executable to run" in log or "remotion: not found" in log or "'remotion' is not recognized" in log:
        return "Remotion is not installed in the studio folder: run `npm install` inside studio/, then render again."
    return "The render stopped with an error (the last lines of the log are below)."


def deleted_ranges(video: str):
    """Parts of the composition render (source seconds) that Saud cut out on the Studio page.
    v2 timeline (6 Dec 2026): NOTHING is cut here. Saud's Studio cuts are applied by the Export button (exporter.py
    renders the whole timeline). Cutting the fresh full render with the @render clips' in/dur would use source times
    of the PREVIOUS render -- after a rebuild (new voice, new scenes) that chops the wrong parts out of the new
    upload file. (This step never ran on v2 timelines before either: it only understood v1.)
    v1 (old projects): gaps between clips.video pieces, up to "duration"."""
    from common import read
    tl = read(edit_dir(video) / "timeline.json", {}) or {}
    if tl.get("v") == 2 or "tracks" in tl:
        return []
    else:
        total = tl.get("duration") or 0
        spans = [(float(c["start"]), float(c["end"])) for c in (tl.get("clips") or {}).get("video") or []]
    gaps, cur = [], 0.0
    for a, b in sorted(spans):
        if a > cur + 1e-6:
            gaps.append((cur, a))
        cur = max(cur, b)
    if total and cur < total - 1e-6:
        gaps.append((cur, total))
    return [(a, b) for a, b in gaps if b - a > 0.02]


def remove_deleted_pieces(video: str):
    """Cut the deleted pieces out of the newest upload file. The uncut file is kept in old/."""
    gone = deleted_ranges(video)
    if not gone:
        return None
    d = video_dir(video)
    pubs = sorted(d.glob("v*_publish.mp4")) or sorted(d.glob("v*.mp4"))
    if not pubs:
        return "no file to cut"
    src = pubs[-1]
    (d / "old").mkdir(exist_ok=True)
    keep_src = d / "old" / (src.stem + "_uncut.mp4")
    shutil.copyfile(src, keep_src)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)],
                               capture_output=True, text=True).stdout.strip() or 0)
    keep, cur = [], 0.0
    for a, b in gone:
        if a > cur:
            keep.append((cur, a))
        cur = max(cur, b)
    if cur < dur:
        keep.append((cur, dur))
    parts = "".join(f"[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[v{i}];[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[a{i}];" for i, (a, b) in enumerate(keep))
    cat = "".join(f"[v{i}][a{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=1:a=1[v][a]"
    tmp = src.with_suffix(".cut.mp4")
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(keep_src), "-filter_complex", parts + cat, "-map", "[v]", "-map", "[a]",
                        "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(tmp)],
                       capture_output=True, text=True)
    if r.returncode != 0:
        return "cut failed: " + r.stderr[-300:]
    tmp.replace(src)
    return f"removed {len(gone)} piece(s), {sum(b - a for a, b in gone):.1f} s"


def make_visuals(video: str) -> None:
    """For the Studio timeline: a film strip (one small frame per second, one wide picture) and the sound wave."""
    import json, struct
    e = edit_dir(video)
    prev = e / "preview.mp4"
    if not prev.exists():
        return
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(prev)],
                       capture_output=True, text=True).stdout.strip()
    n_frames = max(1, int(float(d or 1)))
    rem = scenes_cfg(video).get("remotion") or {}
    tw = max(2, round(96 * int(rem.get("width") or 1080) / int(rem.get("height") or 1920) / 2) * 2)   # keep the video's shape
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(prev), "-vf", f"fps=1,scale={tw}:96,tile={n_frames}x1",
                    "-frames:v", "1", "-q:v", "5", str(e / "strip.jpg")], capture_output=True)
    # dense frames for zooming in (CapCut style): up to 5 per second, at most 1500 frames, in a grid of 50 columns
    dur_s = float(d or 1)
    fps_hi = round(min(5.0, 1500.0 / max(1.0, dur_s)), 3)
    n_hi = max(1, int(dur_s * fps_hi))
    cols = 50
    rows = (n_hi + cols - 1) // cols
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(prev), "-vf", f"fps={fps_hi},scale={tw}:96,tile={cols}x{rows}",
                    "-frames:v", "1", "-q:v", "6", str(e / "frames.jpg")], capture_output=True)
    (e / "frames.json").write_text(json.dumps({"fps": fps_hi, "count": n_hi, "cols": cols, "rows": rows, "w": tw, "h": 96}), encoding="utf-8")
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(prev), "-ac", "1", "-ar", "2000", "-f", "s16le", "-"], capture_output=True)
    pcm = r.stdout
    n = len(pcm) // 2
    if n:
        vals = struct.unpack(f"<{n}h", pcm[: n * 2])
        buckets = 800
        size = max(1, n // buckets)
        peaks = [round(max(abs(v) for v in vals[i:i + size]) / 32768, 3) for i in range(0, size * buckets, size) if vals[i:i + size]]
        dur = n / 2000
        (e / "wave.json").write_text(json.dumps({"duration": dur, "peaks": peaks}), encoding="utf-8")


def main() -> None:
    args = sys.argv[1:]
    scale = "0.5"
    if "--scale" in args:
        i = args.index("--scale"); scale = args[i + 1]; del args[i:i + 2]
    if args and args[0] == "--full":
        return full_render(args[1])
    if args and args[0] == "--export":
        from exporter import export
        if not export(args[1]):
            sys.exit(1)          # failed: the app's render list must say failed (with the reason), not done
        return
    if args and args[0] == "--task":
        return run_task(args[1], args[2], json.loads(args[3]) if len(args) > 3 else {})
    video, ids = args[0], args[1:]
    cfg = scenes_cfg(video)
    rem = cfg.get("remotion") or {}
    by_id = {s["id"]: s for s in cfg.get("scenes", [])}
    e = edit_dir(video)
    (e / "clips").mkdir(parents=True, exist_ok=True)
    (e / "logs").mkdir(parents=True, exist_ok=True)
    npx = shutil.which("npx") or "npx"
    failed: list[str] = []
    from validate import check
    chk = check(video, scene_ids=ids)
    if not chk["ok"]:                     # plain-words reasons, before Remotion starts (used to crash mid-loop / say nothing)
        msg = "Not rendered: " + " | ".join(chk["errors"])
        for sid in ids:
            set_render(video, sid, state="failed", error=msg)
        write(e / "preview_status.json", {"at": time.time(), "error": msg})
        sys.stderr.write(msg + "\n")
        sys.exit(1)
    for sid in ids:
        s = by_id.get(sid)
        if not s:
            set_render(video, sid, state="failed", error="unknown scene"); continue
        set_render(video, sid, state="rendering", started=time.time(), error=None)
        out = e / "clips" / f"{sid}.rendering.mp4"
        cmd = [npx, "remotion", "render", rem["entry"], rem["comp"], str(out), f"--frames={s['from']}-{s['to']}",
               f"--scale={scale}", "--codec", "h264", "--crf", "20", "--gl=angle", "--concurrency", "4", "--log=error"]
        t0 = time.time()
        with open(e / "logs" / f"{sid}.log", "w") as log:
            r = subprocess.run(cmd, cwd=STUDIO, stdout=log, stderr=subprocess.STDOUT)
        if r.returncode == 0 and out.exists():
            out.replace(e / "clips" / f"{sid}.mp4")
            set_render(video, sid, state="done", error=None, seconds=round(time.time() - t0, 1))
        else:
            tail = _log_tail(e / "logs" / f"{sid}.log", 800)
            set_render(video, sid, state="failed", error=_reason(tail) + "\n" + tail)
            failed.append(sid)
    err = stitch(video)
    write(e / "preview_status.json", {"at": time.time(), "error": err})
    if failed:
        sys.stderr.write(f"scenes failed: {', '.join(failed)}\n" + _reason(_log_tail(e / "logs" / f"{failed[-1]}.log", 100000)))
        sys.exit(1)
    if err:                               # the scenes rendered but the preview could not be joined: NOT "done"
        sys.stderr.write("the scenes rendered, but the preview could not be joined: " + err[-500:])
        sys.exit(1)


def run_task(task: str, video: str, args: dict) -> None:
    """A step Claude's machine could not run itself (no ffmpeg, esbuild built for another OS): the app runs it here on
    the Mac and writes the result to edit/tasks/<task>.json, which cli.py waits for."""
    import json as _json
    e = edit_dir(video)
    out = e / "tasks" / f"{task}.json"
    write(out, {"state": "running", "at": time.time(), "request": args.get("request")})
    try:
        if task == "resync":
            from project import resync
            res = resync(video, args.get("note") or "voice timing changed")
            todo = list(args.get("render_scenes") or []) + list(res.get("scenes_to_render") or [])
            if isinstance(args.get("before"), dict) and res.get("ok"):
                # from `commit`: only scenes whose final version differs from before that commit
                from common import scenes_cfg
                todo = [s.get("id") for s in scenes_cfg(video).get("scenes") or []
                        if isinstance(s, dict) and args["before"].get(s.get("id")) != s]
            if args.get("render") and todo:
                from common import queue_scenes        # asked by `commit`: its scenes + the re-timed ones, after the refresh
                res["render"] = queue_scenes(video, todo)
        elif task == "voice":
            from voice import build
            res = build(video, args.get("script"), args.get("public"), float(args.get("wait", 540)), bool(args.get("words", True)))
        else:
            res = {"ok": False, "error": f"unknown task {task}"}
    except (Exception, SystemExit) as ex:  # noqa: BLE001
        res = {"ok": False, "error": f"{type(ex).__name__}: {ex}"}
    write(out, {"state": "done" if res.get("ok") else "failed", "at": time.time(), "request": args.get("request"), "result": res})
    if not res.get("ok"):
        sys.stderr.write((res.get("error") or "task failed")[-500:] + "\n" + _json.dumps(res.get("notes") or [])[:300])
        sys.exit(1)


if __name__ == "__main__":
    main()
