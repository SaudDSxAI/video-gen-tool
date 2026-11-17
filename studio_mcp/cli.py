"""Studio session helper used by Claude from the desktop app (no MCP needed). Standard library only.
  python3 studio_mcp/cli.py start  <video>              -> where the rules / plan / scenes are
  python3 studio_mcp/cli.py wait   <video|any> [seconds] -> waits for the next command from the Studio page (prints it as JSON);
                                                          "any" = a command for any video (e.g. a new video idea)
  python3 studio_mcp/cli.py reply  <id> <status> <text> -> message under the command (status: working|done|failed|question)
  python3 studio_mcp/cli.py render <video> <scene> [...] -> asks the app's backend (on the Mac) to render those scenes + rejoin the preview
  python3 studio_mcp/cli.py status <video>              -> render states
  python3 studio_mcp/cli.py stop   <video>              -> marks the session as not listening
  python3 studio_mcp/cli.py final  <video>              -> final full-quality render on the Mac (the video's render.sh)
  python3 studio_mcp/cli.py waves  <video>              -> sound waves of map.json "layers" (voice / sfx / music files) for the Studio page
  python3 studio_mcp/cli.py steps  <video>              -> start the progress list (idea, facts, script, style, voice, scenes, final)
  python3 studio_mcp/cli.py step   <video> <id> <state> [note] [--file f ...]
        state: waiting | working | done | needs_you | failed. Files (stills, samples, script...) show on the Studio page at once.
  python3 studio_mcp/cli.py change <video> <text>       -> adds a line to "Latest changes" on the Studio page"""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import MEMORY, QUEUE, edit_dir, heartbeat, read, renders, scenes_cfg, set_render, video_dir, write  # noqa: E402

CH = {"Easy Go": "CHANNEL_EASY_GO.md", "Saud Ahmad": "CHANNEL_SAUD_AHMAD.md", "LearnDigit": "CHANNEL_LEARNDIGIT.md"}


def pending(video):
    out = []
    for f in sorted(QUEUE.glob("*.json")) if QUEUE.exists() else []:
        if f.name.startswith("_"):
            continue
        c = read(f)
        if c and c.get("id") and c.get("status") == "pending" and (video == "any" or c.get("video") == video):
            out.append(f)
    return out


def main():
    a = sys.argv[1:]
    cmd = a[0] if a else ""
    if cmd == "start":
        v = a[1]; d = video_dir(v); m = read(d / "video.json", {}) or {}
        ch = m.get("channel") or d.parent.name
        heartbeat(v, "listening")
        cfg = scenes_cfg(v)
        print(json.dumps({"video": v, "title": m.get("title"), "channel": ch,
                          "read_once": [str(MEMORY / "RULES_ALL_CHANNELS.md"), str(MEMORY / CH[ch]) if ch in CH else None,
                                        str(MEMORY / "LESSONS_LEARNED.md"), str(d / "plan.md")],
                          "remotion": cfg.get("remotion"),
                          "scenes": [{k: s.get(k) for k in ("id", "title", "from", "to")} for s in cfg.get("scenes", [])],
                          "pending": len(pending(v))}, indent=1))
    elif cmd == "wait":
        v = a[1]; secs = float(a[2]) if len(a) > 2 else 165
        end = time.time() + secs; hb = 0
        while time.time() < end:
            if time.time() - hb > 5:
                heartbeat(None if v == "any" else v, "listening"); hb = time.time()
            p = pending(v)
            if p:
                c = read(p[0]); c["status"] = "working"
                c.setdefault("updates", []).append({"at": time.time(), "text": "Claude picked this up."})
                write(p[0], c); heartbeat(v, "working")
                sc = next((s for s in scenes_cfg(c["video"]).get("scenes", []) if s["id"] == c.get("scene")), None)
                print(json.dumps({"command": c, "scene": sc}, indent=1)); return
            time.sleep(1)
        print(json.dumps({"command": None}))
    elif cmd == "reply":
        cid, status, text = a[1], a[2], " ".join(a[3:])
        f = QUEUE / f"{Path(cid).name}.json"; c = read(f)
        if not c:
            print("no such command"); sys.exit(1)
        c.setdefault("updates", []).append({"at": time.time(), "text": text}); c["status"] = status
        write(f, c); heartbeat(c.get("video"), "working" if status == "working" else "listening")
        print("ok")
    elif cmd == "render":
        v, ids = a[1], a[2:]
        for sid in ids:
            set_render(v, sid, state="queued")
        rq = QUEUE / "render_requests"; rq.mkdir(parents=True, exist_ok=True)
        rid = time.strftime("%Y%m%d-%H%M%S")
        write(rq / f"{rid}.json", {"video": v, "scenes": ids, "scale": 0.5, "created": time.time()})
        print(json.dumps({"queued": ids}))
    elif cmd == "final":
        v = a[1]
        rq = QUEUE / "render_requests"; rq.mkdir(parents=True, exist_ok=True)
        write(edit_dir(v) / "full_render.json", {"state": "queued", "at": time.time()})
        write(rq / f"{time.strftime('%Y%m%d-%H%M%S')}-final.json", {"video": v, "full": True, "created": time.time()})
        print(json.dumps({"queued": "final render"}))
    elif cmd == "status":
        print(json.dumps({"scenes": renders(a[1]), "preview": read(edit_dir(a[1]) / "preview_status.json"),
                          "final": read(edit_dir(a[1]) / "full_render.json")}, indent=1))
    elif cmd == "waves":
        # Sound waves + browser stems for every clip in edit/timeline.json (voice / music / sfx).
        import shutil, subprocess, struct
        from common import PROJECT, STUDIO
        v = a[1]; e = edit_dir(v)
        tl = read(e / "timeline.json", {}) or {}
        studio_rel = (scenes_cfg(v).get("remotion") or {}).get("timeline_file")
        base_dir = STUDIO / "public" if studio_rel else PROJECT
        out = []
        stems = e / "stems"; stems.mkdir(exist_ok=True)
        for track, clips in (tl.get("clips") or {}).items():
            for c in clips or []:
                if not c.get("file"):
                    continue
                f = base_dir / c["file"]
                if not f.exists():
                    f = PROJECT / c["file"]
                if not f.exists():
                    continue
                r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", "1000", "-f", "s16le", "-"], capture_output=True)
                n = len(r.stdout) // 2
                if not n:
                    continue
                vals = struct.unpack(f"<{n}h", r.stdout[: n * 2])
                step = 50                                   # 20 points per second
                peaks = [round(max(abs(x) for x in vals[i:i + step]) / 32768, 3) for i in range(0, len(vals), step)]
                mx = max(peaks) or 1
                stem = stems / f"{c['id']}{f.suffix}"
                shutil.copyfile(f, stem)
                out.append({"id": c["id"], "kind": track, "name": c.get("name", ""), "start": c["start"], "end": c["end"],
                            "peaks": [round(p / mx, 3) for p in peaks], "file_dur": round(n / 1000, 2),
                            "url": str(stem.relative_to(PROJECT / "videos")),
                            "gain": c.get("gain", 1), "fadeIn": c.get("fadeIn", 0), "fadeOut": c.get("fadeOut", 0),
                            "mute": bool(c.get("mute")), "loop": bool(c.get("loop"))})
        write(e / "layers.json", out); print(json.dumps([(o["kind"], o["name"], o["end"] - o["start"]) for o in out]))
    elif cmd == "steps":
        v = a[1]
        names = [("idea", "Idea"), ("facts", "Facts checked"), ("script", "Script"), ("style", "Look and style"),
                 ("voice", "Voice"), ("scenes", "Scenes built"), ("sound", "Sound and music"), ("final", "Final video")]
        f = edit_dir(v) / "progress.json"; old = {x["id"]: x for x in (read(f, {}) or {}).get("steps", [])}
        write(f, {"steps": [old.get(i, {"id": i, "name": n, "state": "waiting"}) for i, n in names]}); print("ok")
    elif cmd == "step":
        import shutil
        from common import PROJECT
        v, sid_, state = a[1], a[2], a[3]
        rest = a[4:]
        files = []
        if "--file" in rest:
            k = rest.index("--file"); files = rest[k + 1:]; rest = rest[:k]
        note = " ".join(rest)
        e = edit_dir(v); f = e / "progress.json"; prog = read(f, {"steps": []}) or {"steps": []}
        st = next((x for x in prog["steps"] if x["id"] == sid_), None)
        if not st:
            st = {"id": sid_, "name": sid_.replace("_", " ").capitalize(), "state": "waiting"}; prog["steps"].append(st)
        st["state"] = state; st["at"] = time.time()
        if note:
            st["note"] = note
        vroot = (PROJECT / "videos").resolve()
        for fp in files:
            src = Path(fp) if Path(fp).is_absolute() else (PROJECT / fp)
            if not src.exists():
                print("missing file", fp); continue
            src = src.resolve()
            if vroot in src.parents:
                rel = str(src.relative_to(vroot))
            else:
                dst = e / "progress" / sid_ / src.name; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)
                rel = str(dst.resolve().relative_to(vroot))
            fl = st.setdefault("files", [])
            if not any(x["path"] == rel for x in fl):
                fl.append({"path": rel, "label": src.stem})
        write(f, prog); print("ok")
    elif cmd == "change":
        v, text = a[1], " ".join(a[2:])
        f = edit_dir(v) / "map.json"; m = read(f, {}) or {}
        m.setdefault("changes", []).append({"at": time.strftime("%Y-%m-%d %H:%M"), "text": text}); write(f, m); print("ok")
    elif cmd == "stop":
        write(QUEUE / "_listening.json", {"at": 0, "video": None, "state": "stopped"}); print("stopped")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
