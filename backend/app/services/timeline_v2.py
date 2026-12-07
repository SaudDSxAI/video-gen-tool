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
import threading
import time
import uuid
import wave
from pathlib import Path

AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".aiff", ".aif"}
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
_ENV = {**os.environ, "PATH": os.pathsep.join([os.environ.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin"])}


class TimelineReadError(Exception):
    """edit/timeline.json exists but could not be read. The file is kept as it is (never replaced by an empty one)."""


# one lock per timeline file: the rev check + write of a save, and a first-time migration, never interleave
_LOCKS: dict[str, threading.Lock] = {}
_LOCKS_GUARD = threading.Lock()


def lock_for(f: Path) -> threading.Lock:
    key = str(f.resolve())
    with _LOCKS_GUARD:
        return _LOCKS.setdefault(key, threading.Lock())


def write_json_atomic(p: Path, data) -> None:
    """Write JSON through a unique temp file in the same folder + os.replace, so a reader never sees half a file."""
    tmp = p.with_name(f".{p.name}.{uuid.uuid4().hex[:8]}.tmp")
    try:
        tmp.write_text(json.dumps(data, indent=1), encoding="utf-8")
        os.replace(tmp, p)
    finally:
        tmp.unlink(missing_ok=True)


def read_timeline_file(f: Path, tries: int = 5, delay: float = 0.1):
    """The parsed timeline.json, or None when there is no file (or it stays empty). A file that exists but cannot be
    read/parsed (e.g. caught half-written) is retried briefly; if it still fails, it is backed up once as
    timeline.json.corrupt-<mtime> and TimelineReadError is raised -- the file itself is left untouched."""
    last: Exception | None = None
    for n in range(tries):
        try:
            txt = f.read_text(encoding="utf-8-sig")
        except FileNotFoundError:
            return None
        except (OSError, UnicodeDecodeError) as exc:
            last = exc
        else:
            if not txt.strip():
                last = None          # empty: maybe being written right now
            else:
                try:
                    return json.loads(txt)
                except ValueError as exc:
                    last = exc
        if n + 1 < tries:
            time.sleep(delay)
    if last is None:
        return None                  # stayed empty: nothing to lose, treat as no timeline
    try:
        bak = f.with_name(f"{f.name}.corrupt-{int(f.stat().st_mtime)}")
        if not bak.exists():
            shutil.copyfile(f, bak)
    except OSError:
        pass
    raise TimelineReadError(f"edit/timeline.json could not be read ({type(last).__name__}: {last}). "
                            "The file was kept (a copy is next to it as timeline.json.corrupt-*); fix it or try again.")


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
                piece = {"id": f"{c['id']}_{len(pieces)}", "media": "audio", "src": src.relative_to(d).as_posix(),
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


def _blank(tl: dict) -> bool:
    """A timeline with no clip on any track (what a page opened before Claude made any scenes used to save)."""
    return not any((t.get("clips") or []) for t in tl.get("tracks") or [])


def follow_base(f: Path, total: float) -> dict | None:
    """A video with no scenes plays a registered finished file (video_library.studio_base). When that file is replaced
    by a new cut with another length, the "@render" clips must follow it: srcDur is the new length, a clip that
    played the whole old file plays the whole new one, and nothing plays past the new end. Saves (rev + 1, under the
    file's lock) only when something changed; returns the saved timeline, else None."""
    if total <= 0:
        return None
    with lock_for(f):
        cur = read_timeline_file(f)
        if not (isinstance(cur, dict) and cur.get("v") == 2):
            return None
        changed = False
        for tr in cur.get("tracks") or []:
            rc = [c for c in tr.get("clips") or [] if c.get("src") == "@render"]
            for c in rc:
                old = c.get("srcDur")
                if isinstance(old, (int, float)) and abs(old - r3(total)) < 0.0015:     # same length (to the ms)
                    continue
                sp = float(c.get("speed") or 1) or 1.0
                whole = (tr.get("main") and len(rc) == 1 and float(c.get("in") or 0) < 0.01 and isinstance(old, (int, float))
                         and abs(float(c.get("dur") or 0) * sp - old) < 0.05)
                c["srcDur"] = r3(total)
                if whole:
                    c["dur"] = r3(total / sp)
                elif float(c.get("in") or 0) + float(c.get("dur") or 0) * sp > total:
                    c["dur"] = r3(max(0.04, (total - float(c.get("in") or 0)) / sp))
                changed = True
        if not changed:
            return None
        cur["rev"] = int(cur.get("rev") or 0) + 1
        write_json_atomic(f, cur)
        return cur


def load(d: Path, cfg: dict, total: float, studio_public: Path, size_from_cfg: bool = False) -> dict:
    """edit/timeline.json as v2 (migrating and saving once if needed).
    6 Dec 2026: a video with no render yet (no scenes) is NOT saved as an empty timeline any more -- that empty file
    used to stop Claude's scenes from ever showing in the Studio. A timeline that is completely blank while the video
    has scenes is rebuilt from them (the same as a first open), so videos stuck that way show their scenes again."""
    f = d / "edit" / "timeline.json"
    cur = read_timeline_file(f)   # raises TimelineReadError (file kept) if it exists but can't be read
    if isinstance(cur, dict) and cur.get("v") == 2 and not (total > 0 and _blank(cur)):
        return cur
    if cur is None and total <= 0:
        return empty(cfg)                    # nothing to show yet: keep it in memory, write no file
    with lock_for(f):
        cur = read_timeline_file(f)          # again under the lock: a save may have just written it
        if isinstance(cur, dict) and cur.get("v") == 2:
            if not (total > 0 and _blank(cur)):
                return cur
            tl = migrate(d, None, cfg, total, studio_public)
            for c in tl["tracks"][0]["clips"]:
                c["mute"] = False            # no separate sound tracks yet: the render's own sound plays
            # size_from_cfg: the base is a finished file whose real size is in cfg (a blank file only had defaults)
            tl.update({k: cur[k] for k in ("width", "height", "fps", "magnet")
                       if k in cur and not (size_from_cfg and k != "magnet")})
            tl["rev"] = int(cur.get("rev") or 0) + 1   # an open Studio tab sees the change and reloads
            write_json_atomic(f, tl)
            return tl
        if cur is None and total <= 0:
            return empty(cfg)
        if cur is not None and not (isinstance(cur, dict) and cur.get("v") in (None, 1)):
            raise TimelineReadError(f"edit/timeline.json is not a timeline this app knows (v={cur.get('v') if isinstance(cur, dict) else type(cur).__name__}); it was kept as it is.")
        tl = migrate(d, cur, cfg, total, studio_public)
        if not cur and total > 0:
            # a video that never had a timeline: its render already holds all its sound
            for c in tl["tracks"][0]["clips"]:
                c["mute"] = False
        f.parent.mkdir(parents=True, exist_ok=True)
        if cur:
            write_json_atomic(d / "edit" / "timeline_v1.json", cur)
        write_json_atomic(f, tl)
    return tl


def save_checked(f: Path, timeline: dict, rev: int) -> int | None:
    """Save a v2 timeline if `rev` matches the saved one (checked and written under the file's lock).
    Returns the new rev, or None on a rev conflict. Raises TimelineReadError if the saved file can't be read."""
    with lock_for(f):
        cur = read_timeline_file(f)
        cur_rev = int((cur or {}).get("rev") or 0) if isinstance(cur, dict) or cur is None else None
        if cur_rev is None:
            raise TimelineReadError("edit/timeline.json is not a timeline this app knows; it was kept as it is.")
        if rev != cur_rev:
            return None
        tl = {**timeline, "v": 2, "rev": cur_rev + 1}
        f.parent.mkdir(parents=True, exist_ok=True)
        write_json_atomic(f, tl)
        return tl["rev"]
