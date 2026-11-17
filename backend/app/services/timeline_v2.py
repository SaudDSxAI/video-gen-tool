"""Studio timeline, version 2 (CapCut style): tracks of independent clips. See frontend .../studio/model.ts.

edit/timeline.json = {"v": 2, "rev": n, "width", "height", "fps", "magnet": true,
  "tracks": [{"id", "kind": "video"|"audio", "main"?: true, "mute"?, "hidden"?, "locked"?,
              "clips": [{"id", "media": "video"|"image"|"audio"|"text", "src", "start", "dur", "in", "speed",
                         "gain", "fadeIn", "fadeOut", "mute", "loop", "points", "tf", "text", ...}]}]}
clip.src is a path inside the video folder ("edit/imports/x.mp3"), or "@render" = this video's own Remotion render.
Older files (v1: {"clips": {"video": [...], "voice": [...], ...}}, with the video track rippling everything) are
migrated once, keeping exactly what Saud heard; the old file is kept as edit/timeline_v1.json.
"""
import json
import os
import shutil
import subprocess
import wave
from pathlib import Path

AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".aiff", ".aif"}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
_ENV = {**os.environ, "PATH": os.environ.get("PATH", "") + ":/opt/homebrew/bin:/usr/local/bin"}


def media_of(name: str) -> str | None:
    s = Path(name).suffix.lower()
    return "audio" if s in AUDIO_EXT else "video" if s in VIDEO_EXT else "image" if s in IMAGE_EXT else None


def probe_dur(p: Path) -> float | None:
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                             capture_output=True, text=True, env=_ENV, timeout=20).stdout.strip()
        if out and out != "N/A":
            return round(float(out), 3)
    except Exception:  # noqa: BLE001
        pass
    if p.suffix.lower() == ".wav":
        try:
            with wave.open(str(p)) as w:
                return round(w.getnframes() / float(w.getframerate()), 3)
        except Exception:  # noqa: BLE001
            pass
    return None


def r3(x: float) -> float:
    return round(float(x), 3)


def empty(cfg: dict) -> dict:
    rem = cfg.get("remotion") or {}
    return {"v": 2, "rev": 0, "width": rem.get("width", 1080), "height": rem.get("height", 1920), "fps": rem.get("fps", 30),
            "magnet": True, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": []}]}


def migrate(d: Path, old: dict | None, cfg: dict, total: float, studio_public: Path) -> dict:
    """old v1 timeline (or None) -> v2. `total` = length of the composition render in seconds (0 if none)."""
    e = d / "edit"
    tl = empty(cfg)
    main = tl["tracks"][0]
    clips = (old or {}).get("clips") or {}
    has_sound = any(clips.get(k) for k in ("voice", "music", "sfx"))

    # the kept pieces of the composition render, in order (v1: clips.video; older: "cuts" with deleted ranges)
    if total > 0:
        vids = sorted(clips.get("video") or [], key=lambda c: c["start"])
        if not vids:
            gone = sorted([(c["start"], c["end"]) for c in (old or {}).get("cuts") or [] if c.get("deleted")])
            cur, vids = 0.0, []
            for a, b in gone:
                if a > cur:
                    vids.append({"start": cur, "end": a})
                cur = max(cur, b)
            if cur < total:
                vids.append({"start": cur, "end": total})
        cur = 0.0
        for i, v in enumerate(vids):
            dur = v["end"] - v["start"]
            main["clips"].append({"id": f"v{i}", "media": "video", "src": "@render", "name": "Video", "start": r3(cur),
                                  "dur": r3(dur), "in": r3(v["start"]), "srcDur": r3(total), "mute": has_sound})
            cur += dur
        kept = [(v["start"], v["end"]) for v in vids]
    else:
        kept = []

    # v1 rippled every track by the removed video pieces; keep that result exactly (each audio piece lands where it played)
    gaps, cur = [], 0.0
    for a, b in kept:
        if a > cur + 1e-6:
            gaps.append((cur, a))
        cur = max(cur, b)
    if total and cur < total - 1e-6:
        gaps.append((cur, total))

    def to_disp(t: float) -> float:
        return t - sum(max(0.0, min(b, t) - a) for a, b in gaps if a < t)

    def segments(a: float, b: float):
        out, cur = [], a
        for x, y in gaps:
            if y <= a or x >= b:
                continue
            if x > cur:
                out.append((cur, x))
            cur = max(cur, y)
        if cur < b:
            out.append((cur, b))
        return out

    stems = e / "stems"
    names = {"voice": "Voice", "music": "Music", "sfx": "Effects"}
    for key in ("voice", "music", "sfx"):
        pieces = []
        for c in clips.get(key) or []:
            f = c.get("file")
            if not f:
                continue
            src = stems / f"{c['id']}{Path(f).suffix}"
            if not src.exists():
                orig = studio_public / f
                if not orig.exists():
                    continue
                stems.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(orig, src)
            fd = probe_dur(src)
            a, b = float(c["start"]), float(c["end"])
            s0 = float(c.get("srcStart", 0.0))   # seconds into the file where the clip starts (Remotion plays a clip from 0)
            if fd and not c.get("loop"):
                b = min(b, a + fd - s0)          # never past the end of the sound file
            pts = [{"t": r3(p["t"] - a + s0), "v": p["v"]} for p in c.get("points") or []]
            for x, y in segments(a, b):
                if y - x < 0.02:
                    continue
                piece = {"id": f"{c['id']}_{len(pieces)}", "media": "audio", "src": str(src.relative_to(d)),
                         "name": c.get("name") or c["id"], "start": r3(to_disp(x)), "dur": r3(y - x), "in": r3(s0 + (x - a)),
                         "gain": c.get("gain", 1), "fadeIn": c.get("fadeIn", 0), "fadeOut": c.get("fadeOut", 0),
                         "mute": bool(c.get("mute")), "loop": bool(c.get("loop"))}
                if fd:
                    piece["srcDur"] = fd
                if pts:
                    piece["points"] = pts
                pieces.append(piece)
        # no overlaps inside one track: spread overlapping pieces over as few tracks as needed
        lanes: list[list[dict]] = []
        for p in sorted(pieces, key=lambda p: p["start"]):
            for lane in lanes:
                if lane[-1]["start"] + lane[-1]["dur"] <= p["start"] + 1e-6:
                    lane.append(p)
                    break
            else:
                lanes.append([p])
        for i, lane in enumerate(lanes):
            tl["tracks"].append({"id": f"{key}{i + 1}", "kind": "audio", "name": names[key] + (f" {i + 1}" if i else ""), "clips": lane})
    return tl


def load(d: Path, cfg: dict, total: float, studio_public: Path) -> dict:
    """edit/timeline.json as v2 (migrating and saving once if needed)."""
    f = d / "edit" / "timeline.json"
    try:
        cur = json.loads(f.read_text())
    except Exception:  # noqa: BLE001
        cur = None
    if isinstance(cur, dict) and cur.get("v") == 2:
        return cur
    tl = migrate(d, cur, cfg, total, studio_public)
    if not cur and total > 0:
        # a video that never had a timeline: its render already holds all its sound
        for c in tl["tracks"][0]["clips"]:
            c["mute"] = False
    f.parent.mkdir(parents=True, exist_ok=True)
    if cur:
        (d / "edit" / "timeline_v1.json").write_text(json.dumps(cur, indent=1))
    tmp = f.with_name(f.name + ".tmp")
    tmp.write_text(json.dumps(tl, indent=1))
    tmp.replace(f)
    return tl
