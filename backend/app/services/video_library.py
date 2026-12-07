"""
The video library: ONE folder per video, inside the project's `videos/` folder.

    videos/
      <video-slug>/                      a standalone video
        video.json                       what the video is (title, channel, versions, links)
        <slug>_v01.mp4                   every render, numbered, never overwritten
        <slug>_v01_publish.mp4           the upload-ready copy of v01 (loudness fixed)
        <slug>_v01_thumbnail.png         a designed thumbnail for v01
        <slug>_v01_poster.jpg            a still frame of v01 (made automatically)
        <slug>_v01_script.md             the script used for v01
        <slug>_v01_captions.srt          ...any related file follows the same pattern
        assets/                          inputs: voice, pictures, music, timing json, scripts in progress
        jobs/                            raw results of app jobs (voice lines, pictures) for this video
        work/                            QA sheets, tests, transfer files, old drafts
      <playlist-slug>/                   a playlist
        playlist.json                    title, channel, order of the videos
        assets/                          playlist-level files (research, photos, shared docs)
        <video-slug>/                    each video of the playlist: same layout as a standalone video

Rules
- Names are descriptive slugs (lowercase, a-z 0-9 and hyphens), plus `_vNN` (two digits, more when needed).
- Every new render gets the NEXT free version number. An existing file is never replaced (we link, then
  check, so two renders at the same moment still get different numbers).
- Files belonging to a version share its prefix: `<slug>_vNN` + `_<kind>` + extension.

Only the Python standard library is used, so the command line tool (tools/video.py) and the app share this file.
"""
from __future__ import annotations

import json
import math
import os
import re
import shutil
import subprocess
import logging
import tempfile
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]
_log = logging.getLogger("video_library")

MANIFEST = "video.json"
PLAYLIST_MANIFEST = "playlist.json"
ASSETS, JOBS, WORK = "assets", "jobs", "work"
VIDEO_EXTS = {".mp4", ".mov", ".webm", ".mkv"}
# kinds of files that belong to one version (the part after _vNN_)
VERSION_KINDS = ("publish", "preview", "thumbnail", "poster", "script", "captions", "notes", "text")
# File names (10 Nov 2026, Saud): the version number comes FIRST: v03_<slug>.mp4, v03_<slug>_publish.mp4, v03_<slug>_thumbnail.png
_VERSION_RE = re.compile(r"^v(?P<num>\d{2,})_(?P<slug>[a-z0-9][a-z0-9-]*)(?:_(?P<kind>[a-z0-9-]+))?(?P<ext>\.[A-Za-z0-9]+)$")
# older names (before 10 Nov 2026): <slug>_v03_publish.mp4 -- still understood, renamed by tools/video.py rename-files
_LEGACY_RE = re.compile(r"^(?P<slug>.+?)_v(?P<num>\d{2,})(?:_(?P<kind>[a-z0-9-]+))?(?P<ext>\.[A-Za-z0-9]+)$")
_lock = threading.Lock()


def videos_root() -> Path:
    return Path(os.environ.get("VIDEOS_ROOT") or PROJECT_ROOT / "videos")


CHANNEL_MANIFEST = "channel.json"
# channel name -> its folder inside videos/ (videos/<Channel>/NNN_<slug>/)
CHANNEL_DIRS = {"Easy Go": "Easy Go", "Saud Ahmad": "Saud Ahmad", "LearnDigit": "LearnDigit", "General": "General"}
MOVES_FILE = "_migration/moves_2026-11-02.json"
_NUM_RE = re.compile(r"^(\d{3,})_")


def channel_dir(channel: str | None) -> Path | None:
    """videos/<Channel>/ for a known channel (made when missing), else None."""
    name = CHANNEL_DIRS.get((channel or "").strip())
    if not name:
        return None
    p = videos_root() / name
    p.mkdir(parents=True, exist_ok=True)
    mf = p / CHANNEL_MANIFEST
    if not mf.exists():
        _write_json(mf, {"channel": channel.strip(), "created": now_iso()})
    return p


def channel_defaults(channel: str | None) -> dict:
    """The channel's default settings from studio/claude_memory/channels.json ({} if unknown)."""
    try:
        f = PROJECT_ROOT / "studio" / "claude_memory" / "channels.json"
        cfg = json.loads(f.read_text(encoding="utf-8")).get((channel or "").strip()) or {}
        return {k: v for k, v in cfg.items() if not k.startswith("_")}
    except Exception:  # noqa: BLE001
        return {}


def iter_channel_dirs() -> list[Path]:
    root = videos_root()
    if not root.exists():
        return []
    return sorted(p for p in root.iterdir() if p.is_dir() and (p / CHANNEL_MANIFEST).exists())


def _containers() -> list[Path]:
    """Folders that hold videos and playlists directly: videos/ itself and each channel folder."""
    root = videos_root()
    return ([root] if root.exists() else []) + iter_channel_dirs()


def numbered_name(parent: Path, slug: str) -> str:
    """Next clean number in this channel folder: 001_<slug>, 002_<slug> ... (newest sorts last)."""
    nums = [int(m.group(1)) for c in (parent.iterdir() if parent.exists() else []) if (m := _NUM_RE.match(c.name))]
    return f"{max(nums + [0]) + 1:03d}_{slug}"


_moves_cache: dict = {"at": 0.0, "map": {}}


def remap_rel(rel: str) -> str:
    """Old path inside videos/ (before the 2 Nov 2026 move into channel folders) -> its new path."""
    if time.time() - _moves_cache["at"] > 30:
        _moves_cache.update(at=time.time(), map=_read_json(videos_root() / MOVES_FILE))
    rel = rel.strip("/")
    best = ""
    for old in _moves_cache["map"]:
        if (rel == old or rel.startswith(old + "/")) and len(old) > len(best):
            best = old
    return _moves_cache["map"][best] + rel[len(best):] if best else rel


def studio_root() -> Path:
    """The Remotion code project (was called `flagship`)."""
    return Path(os.environ.get("STUDIO_ROOT") or PROJECT_ROOT / "studio")


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def slugify(text: str, max_len: int = 60) -> str:
    text = (text or "").lower().replace("&", " and ").replace("%", " percent ")
    text = re.sub(r"['’`]", "", text)
    slug = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    slug = slug[:max_len].rstrip("-")
    return slug or "untitled-video"


_NOISE_RE = re.compile(r"[_-](publish|final|norm|preview|raw|v\d+)$", re.I)


def base_stem(stem: str) -> str:
    """'cpu-gpu-npu-tpu-raw' -> 'cpu-gpu-npu-tpu'; 'reel-x-v2' -> 'reel-x'; 'x_v03_final' -> 'x'.
    A render name with such a tail is another render of the SAME video, never a new video."""
    prev = None
    while prev != stem:
        prev = stem
        stem = _NOISE_RE.sub("", stem)
        stem = re.sub(r"^v\d+[_-]", "", stem)
    return stem or prev


def version_tag(n: int) -> str:
    return f"v{n:02d}"


def parse_versioned(name: str) -> tuple[str, int, str | None, str] | None:
    """'v02_what-is-a-relay_thumbnail.png' (or old 'what-is-a-relay_v02_thumbnail.png') -> ('what-is-a-relay', 2, 'thumbnail', '.png')"""
    m = _VERSION_RE.match(name) or _LEGACY_RE.match(name)
    if not m:
        return None
    return m["slug"], int(m["num"]), m["kind"], m["ext"].lower()


# ---------------------------------------------------------------- manifests
def _read_json(p: Path) -> dict:
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


class UnreadableManifest(Exception):
    """A manifest exists but can't be read/parsed: it is left untouched (never replaced by an almost empty one)."""


def _read_json_for_update(p: Path, tries: int = 4, delay: float = 0.1) -> dict:
    """Like _read_json, for read-modify-write: {} only when the file is missing (or stays empty). A file that exists
    but can't be parsed (e.g. caught half-written by another program) is retried briefly, then UnreadableManifest is
    raised, so the caller can't overwrite a real video.json with just the one field it meant to change."""
    last: Exception | None = None
    for n in range(tries):
        try:
            txt = p.read_text(encoding="utf-8-sig")
        except FileNotFoundError:
            return {}
        except (OSError, UnicodeDecodeError) as exc:
            last = exc
        else:
            if not txt.strip():
                last = None
            else:
                try:
                    data = json.loads(txt)
                    if isinstance(data, dict):
                        return data
                    last = ValueError("not a JSON object")
                except ValueError as exc:
                    last = exc
        if n + 1 < tries:
            time.sleep(delay)
    if last is None:
        return {}
    raise UnreadableManifest(f"{p} could not be read ({type(last).__name__}: {last}); it was left unchanged")


def _write_json(p: Path, data: dict) -> None:
    """Atomic write with a UNIQUE temp name: the backend and tools/video.py (another process) can write the same
    video.json at once; a shared "video.json.tmp" made one of them fail with FileNotFoundError."""
    fd, tmp = tempfile.mkstemp(dir=p.parent, prefix=f".{p.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
        os.replace(tmp, p)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


class VideoFolder:
    """One video's folder (standalone, or inside a playlist)."""

    def __init__(self, path: Path):
        self.path = Path(path)

    def __repr__(self) -> str:
        return f"VideoFolder({self.path})"

    def __eq__(self, other) -> bool:
        return isinstance(other, VideoFolder) and other.path == self.path

    @property
    def manifest_path(self) -> Path:
        return self.path / MANIFEST

    def manifest(self) -> dict:
        return _read_json(self.manifest_path)

    def manifest_for_update(self) -> dict:
        """The manifest for a read-modify-write (raises UnreadableManifest instead of returning {} for a bad file)."""
        return _read_json_for_update(self.manifest_path)

    def save(self, data: dict) -> None:
        data["updated"] = now_iso()
        _write_json(self.manifest_path, data)

    @property
    def slug(self) -> str:
        return self.manifest().get("slug") or self.path.name

    @property
    def playlist(self) -> str | None:
        parent = self.path.parent
        if not (parent / PLAYLIST_MANIFEST).exists():
            return None
        return _read_json(parent / PLAYLIST_MANIFEST).get("slug") or parent.name

    @property
    def rel(self) -> str:
        return self.path.relative_to(videos_root()).as_posix()

    def versions(self) -> dict[int, dict[str, Path]]:
        """{version number: {kind ('video' for the render itself): path}}"""
        out: dict[int, dict[str, Path]] = {}
        slug = self.slug
        if not self.path.exists():
            return out
        for f in self.path.iterdir():
            if not f.is_file():
                continue
            p = parse_versioned(f.name)
            if not p or p[0] != slug:
                continue
            _, num, kind, ext = p
            if kind is None:
                kind = "video" if ext in VIDEO_EXTS else ext.lstrip(".")
            out.setdefault(num, {})[kind] = f
        return dict(sorted(out.items()))

    def latest_version(self) -> int:
        nums = list(self.versions())
        hist = [int(v.get("version", 0)) for v in self.manifest().get("versions", [])]
        return max(nums + hist + [0])

    def file_name(self, version: int, kind: str | None, ext: str) -> str:
        ext = ext if ext.startswith(".") else "." + ext
        return f"{version_tag(version)}_{self.slug}{'_' + kind if kind else ''}{ext.lower()}"

    def version_glob(self, version: int, kind: str) -> list[Path]:
        """Files of one version and kind, new names (v03_slug_kind.*) and old ones (slug_v03_kind.*)."""
        tag = version_tag(version)
        return sorted(set(self.path.glob(f"{tag}_{self.slug}_{kind}.*")) | set(self.path.glob(f"{self.slug}_{tag}_{kind}.*")))


# ---------------------------------------------------------------- finding and creating
def iter_playlists() -> list[Path]:
    out: list[Path] = []
    for c in _containers():
        out += sorted(p for p in c.iterdir() if p.is_dir() and (p / PLAYLIST_MANIFEST).exists())
    return out


def iter_videos() -> list[VideoFolder]:
    found: list[VideoFolder] = []
    for c in _containers():
      for p in sorted(c.iterdir()):
        if not p.is_dir() or p.name.startswith((".", "_")) or (p / CHANNEL_MANIFEST).exists():
            continue
        if (p / MANIFEST).exists():
            found.append(VideoFolder(p))
        elif (p / PLAYLIST_MANIFEST).exists():
            found += [VideoFolder(e) for e in sorted(p.iterdir()) if e.is_dir() and (e / MANIFEST).exists()]
    return found


def find_video(ref: str, playlist: str | None = None) -> VideoFolder:
    """Find a video by slug, by 'playlist/slug', by a name it was rendered under before, or by app video id."""
    ref = ref.strip().strip("/")
    if "/" in ref and not playlist:
        # the path inside videos/ that cli.py and the Studio use ("Saud Ahmad/033_slug", "Channel/playlist/slug")
        root = videos_root().resolve()
        direct = (root / ref).resolve()
        if root in direct.parents and (direct / MANIFEST).exists():
            return VideoFolder(direct)
        playlist, ref = ref.split("/", 1)
    matches = []
    for v in iter_videos():
        if playlist and v.playlist != playlist:
            continue
        m = v.manifest()
        names = {v.path.name, m.get("slug", "")} | set(m.get("aliases") or []) | set(m.get("app_video_ids") or [])
        if ref in names:
            matches.append(v)
    if not matches:
        raise LookupError(f"no video folder called {ref!r}" + (f" in playlist {playlist!r}" if playlist else ""))
    if len(matches) > 1:
        raise LookupError(f"{ref!r} matches several videos: " + ", ".join(m.rel for m in matches))
    return matches[0]


def find_by_app_id(app_video_id: str) -> VideoFolder | None:
    for v in iter_videos():
        if app_video_id in (v.manifest().get("app_video_ids") or []):
            return v
    return None


def ensure_playlist(title: str, slug: str | None = None, channel: str | None = None, **extra) -> Path:
    slug = slug or slugify(title)
    p = next((q for q in iter_playlists() if q.name == slug or _read_json(q / PLAYLIST_MANIFEST).get("slug") == slug), None)
    if p is None:
        parent = channel_dir(channel)
        p = parent / numbered_name(parent, slug) if parent else videos_root() / slug
    (p / ASSETS).mkdir(parents=True, exist_ok=True)
    mf = p / PLAYLIST_MANIFEST
    data = _read_json_for_update(mf) or {"title": title, "slug": slug, "channel": channel, "videos": [], "created": now_iso()}
    for k, v in extra.items():
        if v is not None:
            data[k] = v
    data["updated"] = now_iso()
    _write_json(mf, data)
    return p


def ensure_video(title: str, slug: str | None = None, playlist: str | None = None, channel: str | None = None,
                 fresh: bool = False, **extra) -> VideoFolder:
    """Return the folder for this video, creating it (and its manifest) when it does not exist yet.
    fresh=True (the app's New video): always a NEW folder, never an existing video that happens to have the same
    slug in some channel (that used to open an old project with its old timeline)."""
    slug = slugify(slug or title)
    existing = None
    if fresh:
        # a slug used anywhere already gets -2, -3...: a second folder with the same slug is reported as a duplicate
        # by check_library (and `finish` fails on it), and finding a video by its slug would be ambiguous
        base, n = slug, 2
        taken = set()
        for c in iter_videos():
            taken |= {c.path.name, c.slug, base_stem(c.slug), c.manifest().get("slug") or ""}
        root = videos_root()
        taken |= {p.name for p in root.iterdir()} if root.exists() else set()
        while slug in taken:
            slug, n = f"{base}-{n}", n + 1
    for cand in ([] if fresh else iter_videos()):
        if (cand.path.name == slug or cand.manifest().get("slug") == slug) and \
                (not playlist or cand.playlist == slugify(playlist)):
            existing = cand
            break
    if playlist:
        parent = existing.path.parent if existing else ensure_playlist(playlist.replace("-", " ").title(),
                                                                      slug=slugify(playlist), channel=channel)
    else:
        parent = existing.path.parent if existing else (channel_dir(channel) or videos_root())
    if existing:
        path = existing.path
    elif playlist or parent == videos_root():
        path = parent / slug
    else:
        path = parent / numbered_name(parent, slug)
    v = VideoFolder(path)
    for sub in (ASSETS, JOBS, WORK):
        (path / sub).mkdir(parents=True, exist_ok=True)
    with _lock:
        data = v.manifest_for_update()
        if not data:
            data = {"title": title, "slug": slug, "channel": channel, "playlist": slugify(playlist) if playlist else None,
                    "status": "draft", "created": now_iso(), "aliases": [], "app_video_ids": [], "versions": []}
            # project fields (2 Dec 2026): stage, Saud's approvals, and the channel's default settings
            data.update(stage="topic", approvals={}, settings=channel_defaults(channel))
        for k, val in extra.items():
            if val is None:
                continue
            if isinstance(data.get(k), list) and isinstance(val, list):
                data[k] = list(dict.fromkeys(data[k] + val))
            else:
                data[k] = val
        if channel and not data.get("channel"):
            data["channel"] = channel
        v.save(data)
        if playlist:
            pm = parent / PLAYLIST_MANIFEST
            pdata = _read_json_for_update(pm)
            if slug not in pdata.get("videos", []):
                pdata.setdefault("videos", []).append(slug)
                pdata["updated"] = now_iso()
                _write_json(pm, pdata)
    return v


def link_app_video(v: VideoFolder, app_video_id: str) -> None:
    with _lock:
        data = v.manifest_for_update()
        ids = data.setdefault("app_video_ids", [])
        if app_video_id not in ids:
            ids.append(app_video_id)
            v.save(data)


# ---------------------------------------------------------------- adding files
def _place(src: Path, dest_dir: Path, make_name, start: int, move: bool) -> tuple[Path, int]:
    """Put src at dest_dir/make_name(n) for the first free n >= start. Never replaces a file:
    os.link fails when the name is taken, then the next number is tried."""
    n = start
    while True:
        dest = dest_dir / make_name(n)
        try:
            os.link(src, dest)
        except FileExistsError:
            n += 1
            continue
        except OSError:            # no hard links here (other disk): copy with an exclusive create instead
            try:
                with open(dest, "xb") as out, open(src, "rb") as inp:
                    shutil.copyfileobj(inp, out, 1024 * 1024)
                shutil.copystat(src, dest)
            except FileExistsError:
                n += 1
                continue
        if move:
            try:
                src.unlink()
            except OSError:
                pass
        return dest, n


def add_version(v: VideoFolder, src: Path, *, kind: str | None = None, move: bool = True, source: str = "remotion",
                version: int | None = None, notes: str | None = None, **info) -> tuple[Path, int]:
    """File a new render (or other per-version file) under the next free version number.
    kind=None -> the render itself (<slug>_vNN.mp4); kind='preview' -> <slug>_vNN_preview.mp4.
    A given version= is used as is (and must be free) -- for migrated files that already had a number."""
    src = Path(src)
    if not src.is_file() or src.stat().st_size == 0:
        raise ValueError(f"render output is missing or empty: {src}")
    ext = src.suffix.lower() or ".mp4"
    with _lock:
        start = version if version is not None else v.latest_version() + 1
        if version is not None and (v.path / v.file_name(version, kind, ext)).exists():
            raise FileExistsError(f"{v.file_name(version, kind, ext)} already exists")
        dest, n = _place(src, v.path, lambda k: v.file_name(k, kind, ext), start, move)
        if mp4_faststart(dest) is False:
            faststart_copy(dest, dest)      # index to the front (audit E2); same picture and sound, lossless
        data = v.manifest_for_update()
        entry = {"version": n, "file": dest.name, "kind": kind or "render", "source": source, "created": now_iso(),
                 "size_bytes": dest.stat().st_size}
        dur = probe_duration(dest) if ext in VIDEO_EXTS else None
        if dur:
            entry["duration_seconds"] = round(dur, 2)
        if notes:
            entry["notes"] = notes
        entry.update({k: val for k, val in info.items() if val is not None})
        data.setdefault("versions", []).append(entry)
        v.save(data)
    if ext in VIDEO_EXTS and kind in (None, "preview", "publish"):
        make_poster(v, n)
    return dest, n


def add_related(v: VideoFolder, src: Path, kind: str, version: int | None = None, move: bool = False) -> Path:
    """A file that belongs to one version (thumbnail, script, captions, publish copy...).
    Default version = the latest. If that name is taken, the file is NOT replaced: an error is raised."""
    src = Path(src)
    version = version or v.latest_version() or 1
    dest = v.path / v.file_name(version, kind, src.suffix or ".bin")
    if dest.exists():
        raise FileExistsError(f"{dest.name} already exists (pick another --version or kind)")
    (shutil.move if move else shutil.copy2)(str(src), str(dest))
    return dest


def add_asset(v: VideoFolder, src: Path, sub: str = ASSETS, move: bool = False, name: str | None = None) -> Path:
    """Inputs (voice, pictures, music...) keep their own names inside assets/ (or jobs/, work/)."""
    src = Path(src)
    dest_dir = v.path / sub
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / (name or src.name)
    if dest.exists():
        stem, ext = dest.stem, dest.suffix
        i = 2
        while (dest_dir / f"{stem}-{i}{ext}").exists():
            i += 1
        dest = dest_dir / f"{stem}-{i}{ext}"
    (shutil.move if move else (shutil.copytree if src.is_dir() else shutil.copy2))(str(src), str(dest))
    return dest


# ---------------------------------------------------------------- helpers using ffmpeg (optional)
def probe_duration(path: Path) -> float | None:
    try:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                           capture_output=True, text=True, timeout=60)
        return float(r.stdout.strip())
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def make_poster(v: VideoFolder, version: int, at: float | None = None) -> Path | None:
    """A still frame (<slug>_vNN_poster.jpg) so the app can show something before a real thumbnail exists."""
    vid = v.versions().get(version, {})
    src = vid.get("video") or vid.get("publish") or vid.get("preview")
    if not src:
        return None
    dest = v.path / v.file_name(version, "poster", ".jpg")
    if dest.exists():
        return dest
    return dest if _still(src, dest, at) else None


_POSTER_FAILED: set[tuple[str, int]] = set()


def ensure_posters(v: VideoFolder) -> list[Path]:
    """A still for EVERY version that has a video but no poster or thumbnail, whatever path filed it (render, export,
    hand-copied, loudness copy) -- audit A3: the bird feeder's v02 had none, so the app showed v01's picture. A video
    with only a hand-named file gets edit/base_poster.jpg. A file ffmpeg cannot read is tried once per change."""
    made: list[Path] = []
    for n, kinds in v.versions().items():
        if "poster" in kinds or "thumbnail" in kinds:
            continue
        src = kinds.get("video") or kinds.get("publish") or kinds.get("preview")
        if src is None:
            continue
        key = (str(src), int(src.stat().st_mtime))
        if key in _POSTER_FAILED:
            continue
        p = make_poster(v, n)
        if p is not None:
            made.append(p)
        else:
            _POSTER_FAILED.add(key)
            _log.warning("no picture could be made from %s/%s: ffmpeg cannot read it (is the file complete?)", v.rel, src.name)
    if not v.versions():
        loose = loose_videos(v)
        if loose:
            src, dest = loose[-1], v.path / "edit" / "base_poster.jpg"
            key = (str(src), int(src.stat().st_mtime))
            if key not in _POSTER_FAILED and (not dest.exists() or dest.stat().st_mtime < src.stat().st_mtime):
                if _still(src, dest):
                    made.append(dest)
                else:
                    _POSTER_FAILED.add(key)
                    _log.warning("no picture could be made from %s/%s: ffmpeg cannot read it (is the file complete?)",
                                 v.rel, src.name)
    return made


def _still(src: Path, dest: Path, at: float | None = None) -> bool:
    """One frame of src -> dest (jpg, at most 720 wide), written through a temp name (never half a picture)."""
    dur = probe_duration(src) or 2.0
    t = at if at is not None else min(max(dur * 0.25, 0.5), max(dur - 0.1, 0))
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_name(f".{dest.stem}.{os.getpid()}.tmp.jpg")
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", str(src), "-frames:v", "1",
                        "-vf", "scale='min(720,iw)':-2", "-q:v", "3", str(tmp)], capture_output=True, timeout=120)
        if tmp.exists() and tmp.stat().st_size > 0:
            os.replace(tmp, dest)
            return True
    except (OSError, subprocess.SubprocessError):
        pass
    finally:
        try:
            tmp.unlink()
        except OSError:
            pass
    return False


def faststart_copy(src: Path, dest: Path) -> bool:
    """dest = src with the MP4 index (moov) moved to the front ("-movflags +faststart": the browser can start playing
    at once; audit E2). Picture and sound are copied as they are. Written to a temp name, renamed on success."""
    tmp = dest.with_name(f".{dest.stem}.{os.getpid()}.faststart{dest.suffix}")
    try:
        r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-map", "0", "-c", "copy",
                            "-movflags", "+faststart", str(tmp)], capture_output=True, timeout=3600)
        if r.returncode == 0 and tmp.exists() and tmp.stat().st_size > 0 and mp4_faststart(tmp):
            os.replace(tmp, dest)
            return True
    except (OSError, subprocess.SubprocessError):
        pass
    finally:
        try:
            tmp.unlink()
        except OSError:
            pass
    return False


def fix_faststart(v: VideoFolder) -> list[dict]:
    """Every MP4 at the top of the folder (versions, upload copies, hand-named files) whose index is at the end gets a
    fast-start copy under the same name. The original is KEPT in old/before_faststart/ (nothing is deleted; Saud may
    remove those copies himself). Returns what was done, file by file."""
    out = []
    for f in sorted(v.path.iterdir()):
        if not f.is_file() or f.name.startswith(".") or mp4_faststart(f) is not False:
            continue
        keep_dir = v.path / "old" / "before_faststart"
        keep_dir.mkdir(parents=True, exist_ok=True)
        keep = keep_dir / f.name
        if keep.exists():
            keep = keep_dir / f"{f.stem}__{time.strftime('%Y%m%d-%H%M%S')}{f.suffix}"
        tmp = v.path / f".{f.stem}.faststart{f.suffix}"
        if not faststart_copy(f, tmp):
            out.append({"file": f.name, "ok": False, "error": "ffmpeg could not rewrite it (file left as it was)"})
            continue
        shutil.move(str(f), str(keep))          # the original goes to old/before_faststart/ ...
        os.replace(tmp, f)                      # ... and the fast-start copy takes its name
        out.append({"file": f.name, "ok": True, "original_kept": keep.relative_to(v.path).as_posix()})
    return out


def loudnorm(v: VideoFolder, version: int | None = None, target: float = -14.0, tp: float = -1.5) -> Path:
    """Make <slug>_vNN_publish.mp4 from <slug>_vNN.mp4: two-pass loudness fix, picture copied as is."""
    version = version or max((n for n, k in v.versions().items() if "video" in k), default=0)
    src = v.versions().get(version, {}).get("video")
    if not src:
        raise LookupError(f"{v.slug}: no render for version {version}")
    dest = v.path / v.file_name(version, "publish", ".mp4")
    if dest.exists():
        raise FileExistsError(f"{dest.name} already exists")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(src), "-af", f"loudnorm=I={target}:TP={tp}:LRA=11:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True, timeout=1800)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    j = json.loads(m.group(0)) if m else None
    has_audio = "Stream #" in r.stderr and "Audio:" in r.stderr
    try:
        silent = j is None or not math.isfinite(float(j["input_i"]))
    except (TypeError, ValueError, KeyError):
        # a garbled measurement used to count as "silent": the upload copy was then filed WITHOUT the loudness fix and
        # nothing said so (audit G1). Only a real -inf reading (no sound at all) means silent.
        if has_audio and str((j or {}).get("input_i", "")).strip() not in ("-inf", "inf"):
            raise RuntimeError(f"loudness measurement could not be read ({str(j)[:200]})")
        silent = True
    if j is None and has_audio:
        raise RuntimeError("loudness measurement failed")
    # written in a hidden temp folder and only given its real name when complete (audit E3: a pass that failed half
    # way must never leave a short file with the upload name). Every upload copy has its index at the front
    # (-movflags +faststart, audit E2), so it starts playing at once in a browser.
    with tempfile.TemporaryDirectory(dir=v.path, prefix=".publish-") as td:
        tmp = Path(td) / "publish.mp4"
        if silent:
            # no sound at all (or all muted): loudnorm cannot work with "-inf" -- the upload copy is the render as is
            if not faststart_copy(src, tmp):
                shutil.copyfile(src, tmp)
        else:
            af = (f"loudnorm=I={target}:TP={tp}:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
                  f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", af, "-c:v", "copy", "-c:a", "aac",
                            "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(tmp)], check=True, timeout=3600)
        if not tmp.is_file() or tmp.stat().st_size == 0:
            raise RuntimeError("the upload copy came out empty; nothing was filed")
        os.link(tmp, dest)          # fails (instead of replacing) if the name was taken meanwhile
    with _lock:
        data = v.manifest_for_update()
        data.setdefault("versions", []).append({"version": version, "file": dest.name, "kind": "publish", "source": "loudnorm",
                                                "created": now_iso(), "size_bytes": dest.stat().st_size,
                                                "loudness": f"{target} LUFS, TP {tp}"})
        v.save(data)
    if version not in {n for n, k in v.versions().items() if "poster" in k or "thumbnail" in k}:
        make_poster(v, version)          # audit A3: a picture for every version, whatever filed it
    return dest


# ---------------------------------------------------------------- loose renders (studio/out and the like)
def playlist_channel(v: VideoFolder) -> str | None:
    """The channel of the playlist this video sits in (None if it is not in one)."""
    parent = v.path.parent
    if parent == videos_root():
        return None
    if (parent / CHANNEL_MANIFEST).exists():
        return _read_json(parent / CHANNEL_MANIFEST).get("channel") or None
    ch = _read_json(parent / PLAYLIST_MANIFEST).get("channel")
    if not ch and (parent.parent / CHANNEL_MANIFEST).exists():
        ch = _read_json(parent.parent / CHANNEL_MANIFEST).get("channel")
    return ch or None


def guess_home(name: str) -> tuple[str | None, str | None, str]:
    """A render with a name the library does not know yet (e.g. dt_ard_reel_i2c): find the videos whose old
    names share the longest start with it (at least two parts, e.g. dt_ard_reel_...) and use their playlist and
    channel. Returns (playlist slug or None, channel or None, the rest of the name after the shared start)."""
    parts = re.split(r"[_\-]+", name.lower())
    best, hits = 0, []
    for v in iter_videos():
        m = v.manifest()
        for alias in [v.slug] + list(m.get("aliases") or []):
            ap = re.split(r"[_\-]+", str(alias).lower())
            k = 0
            while k < min(len(ap), len(parts) - 1) and ap[k] == parts[k]:
                k += 1
            if k >= 2 and k >= best:
                if k > best:
                    best, hits = k, []
                hits.append(v)
    if not hits:
        return None, None, name
    homes = {}
    for v in hits:
        key = (v.playlist, v.manifest().get("channel") or playlist_channel(v))
        homes[key] = homes.get(key, 0) + 1
    (playlist, channel), _ = max(homes.items(), key=lambda kv: kv[1])
    return playlist, channel, "_".join(parts[best - 1:]) if best >= 3 else "_".join(parts[best:])


def file_loose_render(path: Path, *, create_missing: bool = True, source: str = "remotion") -> tuple[Path, int] | None:
    """A render that landed outside the library (e.g. `npx remotion render ... out/relay.mp4`):
    find its video by the file name (manifest 'aliases' or slug) and file it as the next version."""
    path = Path(path)
    stem = path.stem
    kind = None
    for suffix in ("_publish", "_final", "_norm", "_preview"):
        if stem.endswith(suffix):
            stem, kind = stem[: -len(suffix)], ("publish" if suffix != "_preview" else "preview")
            break
    base = base_stem(stem)           # 'x-raw', 'x-v2', 'x_v03_final' all belong to the video called 'x'
    v = None
    for cand in (stem, slugify(stem), base, slugify(base)):
        try:
            v = find_video(cand)
            break
        except LookupError:
            continue
    if v is None:
        if not create_missing:
            return None
        playlist, channel, rest = guess_home(base)
        title = (rest or base).replace("_", " ").replace("-", " ").strip().capitalize()
        v = ensure_video(title, slug=slugify(base), playlist=playlist, channel=channel,
                         aliases=[stem], status="draft")
    if kind == "publish":
        # an upload-ready copy of the newest render that has no publish copy yet; otherwise a new version
        latest = max((n for n, k in v.versions().items() if "video" in k and "publish" not in k), default=None)
        if latest is not None:
            dest = v.path / v.file_name(latest, "publish", path.suffix)
            if not dest.exists():
                _place(path, v.path, lambda k: v.file_name(k, "publish", path.suffix), latest, move=True)
                with _lock:
                    data = v.manifest_for_update()
                    data.setdefault("versions", []).append({"version": latest, "file": dest.name, "kind": "publish",
                                                            "source": source, "created": now_iso()})
                    v.save(data)
                return dest, latest
    return add_version(v, path, kind=kind if kind == "preview" else None, move=True, source=source,
                       original_name=path.name)


def _quarantine(f: Path) -> Path:
    """A finished video whose name matches no video folder goes to videos/_unsorted/ (one place, no new folder)."""
    d = videos_root() / "_unsorted"
    d.mkdir(parents=True, exist_ok=True)
    dest = d / f"{f.stem}__{time.strftime('%Y%m%d-%H%M%S')}{f.suffix}"
    shutil.move(str(f), str(dest))
    logging.getLogger("video_library").warning("render %s matches no video folder: moved to %s", f.name, dest)
    return dest


def sweep(folder: Path, min_age: float = 15.0) -> list[tuple[Path, int]]:
    """File every finished video in `folder` (unchanged for min_age seconds) into the library."""
    done = []
    if not folder.exists():
        return done
    for f in sorted(folder.iterdir()):
        if not f.is_file() or f.suffix.lower() not in VIDEO_EXTS or f.name.startswith("."):
            continue
        st = f.stat()
        if time.time() - st.st_mtime < min_age or st.st_size == 0:
            continue
        if probe_duration(f) is None and shutil.which("ffprobe"):
            continue          # still being written, or broken
        r = file_loose_render(f, create_missing=False)
        if r is None:
            _quarantine(f)          # unknown name: park it in videos/_unsorted, NEVER make a new video folder
            continue
        done.append(r)
    return done


# ---------------------------------------------------------------- one folder, numbered versions, latest on top
_CARRY_KINDS = ("thumbnail", "script", "captions", "notes", "text")


def latest_upload(v: VideoFolder) -> Path | None:
    """The file to upload: the upload-ready copy (_publish) of the highest version, else its render."""
    vers = v.versions()
    for n in sorted(vers, reverse=True):
        k = vers[n]
        if "publish" in k:
            return k["publish"]
        if "video" in k:
            return k["video"]
    return None


def export_versions(v: VideoFolder) -> set[int]:
    """Version numbers that are Studio exports (the edited timeline), not Remotion renders of the composition."""
    out = set()
    for e in v.manifest().get("versions") or []:
        if e.get("source") == "studio-export" or str(e.get("original_name") or "").endswith("_export.mp4"):
            try:
                out.add(int(e.get("version")))
            except (TypeError, ValueError):
                pass
    return out


def base_render(v: VideoFolder) -> Path | None:
    """The composition's newest full render, for the Studio's "@render" base layer. Never a Studio export: that
    already has the timeline's text and sound in it (they were applied twice). Older renders may sit in old/ after
    finish, so it looks there too; edit/render_full.mp4 (cached by the exporter) wins when it is newer."""
    skip = export_versions(v)
    best: tuple[int, Path] | None = None
    for folder in (v.path, v.path / "old"):
        if not folder.is_dir():
            continue
        for f in folder.iterdir():
            p = parse_versioned(f.name) if f.is_file() else None
            if p and p[0] == v.slug and p[2] is None and p[3] in VIDEO_EXTS and p[1] not in skip:
                if best is None or p[1] > best[0] or (p[1] == best[0] and folder == v.path):
                    best = (p[1], f)
    rf = v.path / "edit" / "render_full.mp4"
    if rf.is_file() and (best is None or rf.stat().st_mtime >= best[1].stat().st_mtime):
        return rf
    return best[1] if best else None


def tidy_video(v: VideoFolder) -> list[Path]:
    """Keep only the NEWEST version's files at the top of the video's folder. Files of older versions
    move to old/ (nothing is deleted). Thumbnail/script/text/captions made for an older version are first
    copied to the newest number so the folder stays complete."""
    vers = v.versions()
    if len(vers) < 2:
        return []
    latest = max(vers)
    moved: list[Path] = []
    with _lock:
        for n in sorted(vers):
            if n == latest:
                continue
            for kind, f in vers[n].items():
                if kind in _CARRY_KINDS and kind not in vers[latest] and f.exists():
                    carry = v.path / v.file_name(latest, kind, f.suffix)
                    if not carry.exists():
                        shutil.copy2(f, carry)
        old = v.path / "old"
        for n in sorted(vers):
            if n == latest:
                continue
            for kind, f in vers[n].items():
                if not f.exists():
                    continue
                old.mkdir(exist_ok=True)
                dest = old / f.name
                if dest.exists():
                    dest = old / f"{f.stem}__{time.strftime('%H%M%S')}{f.suffix}"
                shutil.move(str(f), str(dest))
                moved.append(dest)
    return moved


_ROOT_OK = {"_migration", "_unsorted", "Clients", "README.md", ".DS_Store"}


def check_library(slug: str | None = None) -> list[tuple[str, str]]:
    """Health check of the whole library (or one video). Returns [(level, message)], level FAIL or WARN.
    Nothing is changed. Rules: a video has exactly ONE folder, inside its channel folder; the folder has a
    channel; only the newest version sits at the top; no loose videos outside folders."""
    out: list[tuple[str, str]] = []
    root = videos_root()
    chan_names = {p.name for p in iter_channel_dirs()}
    if root.exists():
        for p in sorted(root.iterdir()):
            if p.name in chan_names or p.name in _ROOT_OK or p.name.startswith("_archive_") or p.name == "_deleted":
                continue
            out.append(("FAIL", f"stray item at the top of videos/: {p.name} (every video belongs in a channel folder)"))
        for c in iter_channel_dirs():          # a folder in a channel without video.json is invisible to the app
            for p in sorted(c.iterdir()):
                if p.is_dir() and not p.name.startswith((".", "_")) and not (p / MANIFEST).exists() \
                        and not (p / PLAYLIST_MANIFEST).exists() and not (p / "ASSETS_ONLY.json").exists():
                    out.append(("FAIL", f"{c.name}/{p.name}: no video.json (the app and tidy cannot see it)"))
    groups: dict[tuple[str, str], list[VideoFolder]] = {}
    for v in iter_videos():
        m = v.manifest()
        parent_ch = next((n for n in chan_names if (root / n) in v.path.parents), None)
        key = (parent_ch or "-", base_stem(v.slug))
        groups.setdefault(key, []).append(v)
        if not m.get("channel"):
            out.append(("FAIL", f"{v.rel}: video.json has no channel"))
        elif parent_ch and m.get("channel") != parent_ch:
            out.append(("FAIL", f"{v.rel}: video.json says channel {m.get('channel')!r} but it sits in {parent_ch!r}"))
    for (ch, base), vs in groups.items():
        if len(vs) > 1:
            out.append(("FAIL", f"{len(vs)} folders for one video '{base}': " + ", ".join(x.rel for x in vs)))
    seen_other = {(base_stem(v.slug)): v for v in iter_videos()}
    del seen_other
    for v in iter_videos():
        if slug and slug not in (v.slug, v.path.name, v.rel):     # rel: "Channel/NNN_slug" (exact, what tools pass)
            continue
        vers = v.versions()
        for f in sorted(v.path.iterdir()) if v.path.exists() else []:
            if f.is_file() and f.suffix.lower() in VIDEO_EXTS:
                pv = parse_versioned(f.name)
                if pv and pv[0] == v.slug and pv[2] == "final":
                    out.append(("WARN", f"{v.rel}: '{f.name}' is a hand-named upload file; it should end _publish (render with render.sh)"))
                if not pv or pv[0] != v.slug:
                    out.append(("WARN", f"{v.rel}: video file '{f.name}' is not named vNN_{v.slug}.mp4 (the Studio plays it when "
                                        "there are no scenes, but it is not a numbered version and tidy leaves it alone)"))
        if not vers:
            continue
        latest = max(vers)
        older = [n for n in vers if n != latest]
        if older:
            out.append(("WARN", f"{v.rel}: older versions v{', v'.join(f'{n:02d}' for n in older)} still at the top (run tidy)"))
        if "publish" not in vers[latest] and "video" in vers[latest]:     # was only checked for ONE video (audit A4)
            out.append(("WARN", f"{v.rel}: v{latest:02d} has no upload-ready _publish file yet (run finish)"))
    out_dir = studio_root() / "out"
    if out_dir.exists():
        for f in out_dir.iterdir():
            if f.is_file() and f.suffix.lower() in VIDEO_EXTS:
                out.append(("WARN", f"loose video in studio/out: {f.name}"))
    if slug and not any(slug in (m_.slug, m_.path.name, m_.rel) for m_ in iter_videos()):
        out.append(("FAIL", f"no video folder called {slug!r}"))
    return out


# ---------------------------------------------------------------- what a video REALLY has (audit 6 Dec 2026)
# The stage in video.json is a label Claude sets by hand. These functions look at the files on disk instead, so the
# app, `cli.py check --all` and `tools/video.py check` can say what a video can do and what is missing.
STAGES = ["topic", "research", "script", "visuals", "voice", "build", "review", "final", "done"]
_DUR_CACHE: dict[tuple[str, int, int], float | None] = {}


def loose_videos(v: VideoFolder) -> list[Path]:
    """Video files at the top of the folder that are NOT named vNN_<slug>.mp4: joined or copied in by hand. They are
    never renamed or moved by the app; the Studio can still play them. Oldest first."""
    out = []
    try:
        for f in v.path.iterdir():
            if f.is_file() and f.suffix.lower() in VIDEO_EXTS and not f.name.startswith("."):
                p = parse_versioned(f.name)
                if not p or p[0] != v.slug:
                    out.append(f)
    except OSError:
        return []
    return sorted(out, key=lambda f: f.stat().st_mtime)


def finished_versions(v: VideoFolder) -> dict[int, Path]:
    """{version: the finished video file} for every version, at the top of the folder or in old/ (the top wins)."""
    best: dict[int, tuple[tuple[bool, bool], Path]] = {}
    for folder in (v.path / "old", v.path):
        if not folder.is_dir():
            continue
        for f in folder.iterdir():
            p = parse_versioned(f.name) if f.is_file() else None
            if p and p[0] == v.slug and p[3] in VIDEO_EXTS and p[2] in (None, "publish"):
                prio = (folder == v.path, p[2] is None)        # top folder first, then the render over its publish copy
                if p[1] not in best or prio > best[p[1]][0]:
                    best[p[1]] = (prio, f)
    return {n: best[n][1] for n in sorted(best)}


_PROBE_CACHE: dict[tuple[str, int, int], dict | None] = {}


def probe_video(f: Path) -> dict | None:
    """ffprobe of a video file: {"duration", "width", "height", "fps", "audio": bool, "video_codec", "audio_codec"}.
    Cached by path + size + change time (the Studio asks every 2 s). None when ffprobe is missing or the file is bad."""
    try:
        st = f.stat()
    except OSError:
        return None
    key = (str(f), st.st_size, int(st.st_mtime))
    if key in _PROBE_CACHE:
        return _PROBE_CACHE[key]
    out = None
    try:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                            "format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,r_frame_rate,duration",
                            "-of", "json", str(f)], capture_output=True, text=True, timeout=60)
        j = json.loads(r.stdout or "{}")
        vs = next((s for s in j.get("streams") or [] if s.get("codec_type") == "video"), None)
        au = next((s for s in j.get("streams") or [] if s.get("codec_type") == "audio"), None)
        # the PICTURE's length (the container's is often a few ms longer because of the audio: using it added one frozen
        # frame at the end of an export of a self-registered file)
        dur = float((vs or {}).get("duration") or (j.get("format") or {}).get("duration") or 0) or None
        fmt_dur = float((j.get("format") or {}).get("duration") or 0) or None
        fps = None
        for k in ("avg_frame_rate", "r_frame_rate"):
            num, _, den = str((vs or {}).get(k) or "").partition("/")
            try:
                if float(den or 1) and float(num) > 0:
                    fps = round(float(num) / float(den or 1), 3)
                    break
            except ValueError:
                continue
        if dur or vs:
            out = {"duration": dur, "file_duration": fmt_dur, "width": (vs or {}).get("width"), "height": (vs or {}).get("height"), "fps": fps,
                   "audio": au is not None, "video_codec": (vs or {}).get("codec_name"), "audio_codec": (au or {}).get("codec_name")}
    except (OSError, ValueError, subprocess.SubprocessError):
        out = None
    _PROBE_CACHE[key] = out
    return out


def media_duration(v: VideoFolder | None, f: Path) -> float | None:
    """Length of a video file's picture in seconds (ffprobe, exact to the frame; cached by path + size + change time, so
    the Studio can ask every 2 s). Falls back to video.json's duration_seconds (rounded) when ffprobe is missing."""
    try:
        st = f.stat()
    except OSError:
        return None
    key = (str(f), st.st_size, int(st.st_mtime))
    if key in _DUR_CACHE:
        return _DUR_CACHE[key]
    dur = (probe_video(f) or {}).get("duration")
    if dur is None and v is not None:
        for e in v.manifest().get("versions") or []:
            if e.get("file") == f.name and isinstance(e.get("duration_seconds"), (int, float)) and e.get("size_bytes") in (None, st.st_size):
                dur = float(e["duration_seconds"])
    _DUR_CACHE[key] = dur
    return dur


def _ffmpeg_stderr(args: list[str], timeout: float = 600) -> str:
    try:
        return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, text=True,
                              encoding="utf-8", errors="replace", timeout=timeout).stderr
    except (OSError, subprocess.SubprocessError):
        return ""


def loudness_lufs(f: Path) -> float | None:
    """Integrated loudness (EBU R128) of the file's first sound track; -70 means silence. None = could not measure."""
    err = _ffmpeg_stderr(["-i", str(f), "-map", "0:a:0", "-af", "ebur128=framelog=quiet", "-f", "null", "-"], timeout=1800)
    m = re.findall(r"I:\s+(-?[\d.]+|-inf)\s+LUFS", err)
    if not m:
        return None
    try:
        return float(m[-1])
    except ValueError:
        return -70.0


def black_seconds(f: Path, start: float | None = None, length: float = 3.0, from_end: bool = False) -> float:
    """How many seconds of (almost) pure black there are in a window: the first `length` s, the last ones (from_end),
    or from `start`. Used to catch a black start / end / middle."""
    pre = ["-sseof", f"-{length}"] if from_end else ["-ss", f"{start or 0:.3f}", "-t", f"{length}"]
    err = _ffmpeg_stderr([*pre, "-i", str(f), "-an", "-vf", "blackdetect=d=0.2:pix_th=0.10", "-f", "null", "-"], timeout=300)
    return round(sum(float(x) for x in re.findall(r"black_duration:\s*([\d.]+)", err)), 2)


def verify_file(f: Path, *, seconds: float | None = None, width: int | None = None, height: int | None = None,
                fps: float | None = None, upload_copy: bool = False) -> dict:
    """Is a finished file really good? (audit E1: only its length was ever read, so a black, silent, short or wrong-size
    file was still "Exported"). Checks, in plain words: length within 1 s of what the video should be, a real sound
    track that is not silent and not clipping, frame size and fps as set, no long black stretch at the start, end or
    middle, and (upload copies) loudness near -14 LUFS and the index at the front (plays at once in a browser).
    Returns {"ok", "problems": [...], "facts": {...}, "file"}. Needs ffmpeg/ffprobe; without them -> one problem."""
    f = Path(f)
    info = probe_video(f)
    if not info:
        return {"ok": False, "file": f.name, "facts": {},
                "problems": [f"{f.name} could not be read as a video (is ffprobe installed, is the file complete?)"]}
    facts: dict = {k: info.get(k) for k in ("duration", "width", "height", "fps", "audio")}
    facts["size_mb"] = round(f.stat().st_size / 1e6, 1)
    problems: list[str] = []
    dur = info.get("duration") or 0.0
    if seconds and abs(dur - seconds) > 1.0:
        problems.append(f"it is {dur:.1f} s long, but the video should be {seconds:.1f} s")
    if dur < 0.5:
        problems.append(f"it is only {dur:.2f} s long")
    if width and height and (abs((info.get("width") or 0) - width) > 2 or abs((info.get("height") or 0) - height) > 2):
        problems.append(f"the picture is {info.get('width')}×{info.get('height')}, but it should be {width}×{height}")
    if fps and info.get("fps") and abs(info["fps"] - fps) > 0.05:
        problems.append(f"it runs at {info['fps']:g} fps, but it should be {fps:g} fps")
    if not info.get("audio"):
        problems.append("it has no sound track at all")
    else:
        lufs = loudness_lufs(f)
        facts["loudness_lufs"] = lufs
        if lufs is None:
            problems.append("its loudness could not be measured")
        elif lufs <= -45:
            problems.append(f"the sound is silent ({lufs:g} LUFS)")
        elif upload_copy and abs(lufs - (-14.0)) > 2.0:
            problems.append(f"the upload copy is {lufs:g} LUFS; it should be about -14 LUFS")
        elif not upload_copy and lufs < -35:
            problems.append(f"the sound is very quiet ({lufs:g} LUFS)")
        elif lufs > -6:
            problems.append(f"the sound is very loud ({lufs:g} LUFS): it may distort")
    if dur >= 1.0:
        win = min(3.0, dur / 2)
        b0, b1 = black_seconds(f, 0, win), black_seconds(f, length=win, from_end=True)
        facts["black_start_s"], facts["black_end_s"] = b0, b1
        if b0 >= 1.0:
            problems.append(f"the first {b0:g} s are black")
        if b1 >= 1.0:
            problems.append(f"the last {b1:g} s are black")
        if dur > 8:
            bm = black_seconds(f, dur / 2 - 1, 2.0)
            if bm >= 1.9:
                problems.append("the picture is black in the middle of the video")
    if upload_copy and mp4_faststart(f) is False:
        problems.append("its index is at the end of the file, so a browser must load the whole file before it plays "
                        "(fix: python3 tools/video.py faststart <video>)")
    return {"ok": not problems, "file": f.name, "facts": facts, "problems": problems}


def verify_version(v: VideoFolder, version: int | None = None, **expect) -> dict:
    """verify_file for a version's render and its upload copy (_publish). Problems of the copy say "upload copy:"."""
    vers = v.versions()
    version = version or max((n for n, k in vers.items() if "video" in k), default=None)
    if version is None or "video" not in vers.get(version, {}):
        return {"ok": False, "version": version, "problems": ["there is no finished video file to check"], "facts": {}}
    main = verify_file(vers[version]["video"], **expect)
    out = {"ok": main["ok"], "version": version, "file": main["file"], "facts": main["facts"], "problems": list(main["problems"])}
    pub = vers[version].get("publish")
    if pub is not None:
        pc = verify_file(pub, upload_copy=True, **{k: val for k, val in expect.items() if k == "seconds"})
        out["upload_copy"] = {"file": pc["file"], "facts": pc["facts"]}
        out["problems"] += [f"upload copy: {p}" for p in pc["problems"]]
        out["ok"] = out["ok"] and pc["ok"]
    return out


def expect_final(v: VideoFolder) -> dict:
    """What a final render of this video should look like, from edit/scenes.json: length (last scene end), frame size
    and fps when they are set. Missing values are simply not checked."""
    cfg, _ = _read_soft(v.path / "edit" / "scenes.json")
    cfg = cfg if isinstance(cfg, dict) else {}
    rem = cfg.get("remotion") or {}
    fps = rem.get("fps") if isinstance(rem.get("fps"), (int, float)) and rem.get("fps") > 0 else None
    ends = [s.get("to") for s in cfg.get("scenes") or [] if isinstance(s, dict) and isinstance(s.get("to"), int)]
    out: dict = {}
    if ends:
        out["seconds"] = (max(ends) + 1) / (fps or 30)
    if fps:
        out["fps"] = fps
    if isinstance(rem.get("width"), int) and isinstance(rem.get("height"), int):
        out["width"], out["height"] = rem["width"], rem["height"]
    return out


def check_summary(chk: dict) -> str:
    """One line for logs and the app: "checked" or "2 problems: ..."."""
    if chk.get("ok"):
        return "checked"
    n = len(chk.get("problems") or [])
    return f"{n} problem{'s' if n != 1 else ''}: " + "; ".join(chk.get("problems") or [])


STUDIO_BASE = "studio_base.json"
NOTHING_TO_PLAY = "This video has no scenes and no finished video file yet, so there is nothing to play."


def studio_base(v: VideoFolder, register: bool = True) -> tuple[Path | None, str]:
    """Self-registration (audit A1, the bird feeder): the finished file the Studio plays as its "@render" base layer
    when the video has NO scenes.json -- built in parts, joined by hand, copied in, whatever path made it.

    The choice is remembered in edit/studio_base.json, so a later Studio export never becomes the base (its text and
    sound would be applied twice). A NEWER hand-made or rendered file replaces it (Saud drops in a new cut -> the Studio
    plays the new one). Order: the newest composition render or hand-made version (never a Studio export), or a
    hand-named file at the top of the folder; only when there is nothing else, the newest Studio export.
    Returns (file, how): how = "registered" | "render" | "loose" | "export"; (None, reason in one sentence) when there
    is nothing to play. register=False only reads (checks)."""
    pin_f = v.path / "edit" / STUDIO_BASE
    pin = _read_json(pin_f) if pin_f.exists() else {}
    pinned: Path | None = None
    if isinstance(pin, dict) and isinstance(pin.get("file"), str):
        cand = (v.path / pin["file"])
        for c in (cand, v.path / "old" / cand.name, v.path / cand.name):   # tidy may have moved it to old/ (or back)
            if c.is_file():
                pinned = c
                break
    skip = export_versions(v)
    loose = loose_videos(v)
    fvs = finished_versions(v)
    cands = [f for n, f in fvs.items() if n not in skip] + loose
    num = {f: n for n, f in fvs.items()}
    # newest (to the second), then at the top of the folder, then the higher version number
    newest = max(cands, key=lambda f: (int(f.stat().st_mtime), f.parent == v.path, num.get(f, 0))) if cands else None
    choice, how = pinned, "registered"
    if newest is not None and (choice is None or (newest != choice and newest.stat().st_mtime > choice.stat().st_mtime + 1)):
        choice, how = newest, ("loose" if newest in loose else "render")
    if choice is None:
        fv = finished_versions(v)
        if not fv:
            return None, NOTHING_TO_PLAY
        choice, how = fv[max(fv)], "export"
    if register and choice != pinned:
        try:
            pin_f.parent.mkdir(parents=True, exist_ok=True)
            _write_json(pin_f, {"file": choice.relative_to(v.path).as_posix(), "registered": now_iso(),
                                "why": "no edit/scenes.json: the Studio plays this finished file (it was "
                                       + {"render": "the newest finished version", "loose": "a hand-named file in the folder",
                                          "export": "the newest export (nothing else there)"}.get(how, "chosen before") + ")",
                                **({"was": pin.get("file")} if pinned is not None else {})})
        except OSError:
            logging.getLogger("video_library").warning("could not write %s", pin_f, exc_info=True)
    return choice, how


def studio_source(v: VideoFolder) -> tuple[Path | None, str]:
    """Read-only view of studio_base (for checks)."""
    return studio_base(v, register=False)


def _read_soft(p: Path) -> tuple[object, str | None]:
    """(data, None), (None, None) for a missing file, (None, reason) for a file that exists but cannot be read."""
    try:
        return _read_json_for_update(p) if p.exists() else None, None
    except UnreadableManifest as ex:
        return None, str(ex)


def mp4_faststart(f: Path) -> bool | None:
    """True when the MP4 index (moov) comes before the media (mdat), so a browser can start playing at once.
    None when it is not an MP4/MOV file or cannot be read."""
    if f.suffix.lower() not in (".mp4", ".mov", ".m4v"):
        return None
    try:
        with open(f, "rb") as fh:
            size = os.fstat(fh.fileno()).st_size
            pos = 0
            while pos + 8 <= size:
                fh.seek(pos)
                hdr = fh.read(16)
                n = int.from_bytes(hdr[:4], "big")
                typ = hdr[4:8]
                if n == 1:
                    n = int.from_bytes(hdr[8:16], "big")
                elif n == 0:
                    n = size - pos
                if typ == b"moov":
                    return True
                if typ == b"mdat":
                    return False
                if n < 8:
                    return None
                pos += n
    except OSError:
        return None
    return None


def stage_from_disk(v: VideoFolder, m: dict | None = None, cfg: dict | None = None, *, fv=None, loose=None, vers=None) -> dict:
    """Audit B2: what the files show (looks) next to the hand-set stage label, and a short note when they disagree
    ("marked build, looks: ready to upload"). Cheap (no ffprobe): the video lists show it for every video."""
    d, e = v.path, v.path / "edit"
    if m is None:
        m, _ = _read_soft(d / MANIFEST)
        m = m if isinstance(m, dict) else {}
    if cfg is None:
        cfg, _ = _read_soft(e / "scenes.json")
        cfg = cfg if isinstance(cfg, dict) else {}
    fv = finished_versions(v) if fv is None else fv
    loose = loose_videos(v) if loose is None else loose
    vers = v.versions() if vers is None else vers
    latest = max(vers) if vers else None
    scenes = [s for s in cfg.get("scenes") or [] if isinstance(s, dict) and s.get("id")]
    public = ((m.get("remotion") or {}).get("public") or (cfg.get("remotion") or {}).get("public") or "").strip("/") or None
    pub = studio_root() / "public" / public if public else None
    research = d / "research.md"
    try:
        research_rows = sum(1 for ln in research.read_text(encoding="utf-8", errors="replace").splitlines()
                            if ln.startswith("|")) - 2 if research.exists() else 0
    except OSError:
        research_rows = 0
    if fv or loose:
        looks, rank = ("ready to upload" if latest is not None and "publish" in vers.get(latest, {}) else "finished video"), 7
    elif (e / "preview.mp4").is_file() or (e / "render_full.mp4").is_file():
        looks, rank = "scenes rendered", 6
    elif scenes:
        looks, rank = "scenes written", 5
    elif pub is not None and (pub / "voice.wav").is_file():
        looks, rank = "voice made", 4
    elif (d / "script").is_dir() and any((d / "script").glob("v*.md")):
        looks, rank = "script written", 2
    elif research_rows > 0:
        looks, rank = "research", 1
    else:
        looks, rank = "just started", 0
    marked = m.get("stage")
    mrank = STAGES.index(marked) if marked in STAGES else None
    note, kind = None, None
    if mrank is None:
        note, kind = f"no stage set, looks: {looks}", "unset"
    elif rank > mrank:
        note, kind = f"marked {marked}, looks: {looks}", "behind"
    elif mrank >= 7 and rank < 7:
        note, kind = f"marked {marked}, but there is no finished video file", "no_file"
    return {"stage": marked, "looks": looks, "rank": rank, "stage_note": note, "kind": kind}


def reality(v: VideoFolder) -> dict:
    """What this video really has on disk, what it can do, and what is missing -- each gap with the ONE command that
    fixes it. Reads only; never changes a file. Used by `cli.py check --all`, `tools/video.py check` and the app."""
    d, e = v.path, v.path / "edit"
    rel = v.rel
    gaps: list[dict] = []

    def gap(what: str, fix: str | None, level: str = "FAIL") -> None:
        gaps.append({"level": level, "what": what, "fix": fix})

    m, bad = _read_soft(d / MANIFEST)
    if bad:
        gap(f"video.json cannot be read ({bad})", "repair video.json by hand (the app left it unchanged)")
    m = m if isinstance(m, dict) else {}
    cfg, bad = _read_soft(e / "scenes.json")
    if bad:
        gap("edit/scenes.json cannot be read", f'python3 studio_mcp/cli.py history "{rel}"  (then restore an undo point)')
    cfg = cfg if isinstance(cfg, dict) else {}
    scenes = [s for s in cfg.get("scenes") or [] if isinstance(s, dict) and s.get("id")]
    rem = cfg.get("remotion") or {}
    mrem = m.get("remotion") or {}
    entry = rem.get("entry") or mrem.get("entry")
    comp = rem.get("comp") or mrem.get("composition")
    public = (mrem.get("public") or rem.get("public") or "").strip("/") or None

    tl_raw, bad = _read_soft(e / "timeline.json")
    if bad:
        timeline = "unreadable"
        gap("edit/timeline.json cannot be read", f'python3 studio_mcp/cli.py history "{rel}"  (then restore an undo point)')
    elif not isinstance(tl_raw, dict):
        timeline = "none"
    elif any((t.get("clips") or []) for t in tl_raw.get("tracks") or []) or (tl_raw.get("clips") and tl_raw.get("v") != 2):
        timeline = "yes"
    else:
        timeline = "blank"

    fv = finished_versions(v)
    loose = loose_videos(v)
    vers = v.versions()
    latest = max(vers) if vers else None
    render_sh = (d / "render.sh").is_file()
    entry_ok = bool(entry) and (studio_root() / entry).is_file()
    src, how = studio_source(v)

    # can a final render run? (it runs render.sh, which renders the composition)
    if render_sh:
        can_final = True
    elif entry and comp:
        can_final = False
        gap("no render.sh: a final render would fail at the very end",
            f'python3 studio_mcp/cli.py render-sh "{rel}"')
    else:
        can_final = False
    if entry and not entry_ok:
        gap(f"the composition's entry file studio/{entry} is not on this computer (not in git, or on the other machine)",
            f"commit studio/{entry} and the files it imports, then git pull here")

    # can the Studio show and edit it?
    if scenes:
        studio = "scenes"
    elif src is not None:
        studio = f"plays {src.name}"
    else:
        studio = "no"

    # stage from disk (B2): what the files show, next to the hand-set label
    sd = stage_from_disk(v, m, cfg, fv=fv, loose=loose, vers=vers)
    looks, rank, marked, stage_note = sd["looks"], sd["rank"], sd["stage"], sd["stage_note"]
    mrank = STAGES.index(marked) if marked in STAGES else None
    if stage_note:
        fix = (f'python3 studio_mcp/cli.py final "{rel}"' if render_sh else None) if sd["kind"] == "no_file" \
            else f'python3 studio_mcp/cli.py stage "{rel}" {STAGES[rank]}'
        gap(stage_note, fix, "WARN")

    # what is missing for the work it has
    if not scenes and src is None and mrank is not None and mrank >= STAGES.index("build"):
        gap(f"marked {marked}, but it has no scenes and no finished video: the Studio has nothing to show",
            f'python3 studio_mcp/cli.py checkout "{rel}"  (write edit/scenes.json, then commit)')
    if scenes and not (entry and comp):
        gap("edit/scenes.json has no remotion entry/comp, so its scenes cannot be rendered",
            f'python3 studio_mcp/cli.py checkout "{rel}"  (add remotion.entry and remotion.comp, then commit)')
    if (fv or loose) and not (entry and comp):
        gap("no composition is set, so a final render is not possible here (the finished file above is the video)", None, "NOTE")
    has_clips = (e / "clips").is_dir() and any((e / "clips").glob("*.mp4"))
    rr0, _ = _read_soft(e / "renders.json")
    busy = isinstance(rr0, dict) and any(isinstance(s, dict) and s.get("state") in ("queued", "rendering", "waiting")
                                         for s in rr0.values())
    if scenes and entry and comp and not (e / "preview.mp4").is_file() and not has_clips and not busy:
        gap("the scenes were never rendered (the Studio shows no picture)",
            f'python3 studio_mcp/cli.py render "{rel}" ' + " ".join(str(s["id"]) for s in scenes[:12]))
    if scenes and rem and not rem.get("audio"):
        gap("scenes.json has no remotion.audio: no separate Voice / Music / Effects tracks in the Studio",
            f'python3 studio_mcp/cli.py checkout "{rel}"  (list the sound files under remotion.audio, then commit)', "WARN")
    if latest is not None and "video" in vers[latest] and "publish" not in vers[latest]:
        gap(f"v{latest:02d} has no upload-ready _publish copy", f'python3 tools/video.py finish "{rel}"', "WARN")
    older = [n for n in vers if n != latest]
    if older:
        gap("older versions v" + ", v".join(f"{n:02d}" for n in older) + " are still at the top of the folder",
            f'python3 tools/video.py tidy "{rel}"', "WARN")
    slow = [f.name for f in sorted(d.iterdir()) if f.is_file() and not f.name.startswith(".") and mp4_faststart(f) is False]
    if slow:
        gap(f"{len(slow)} file(s) have their index at the end, so they start slowly in the app and the browser: "
            + ", ".join(slow[:4]), f'python3 tools/video.py faststart "{rel}"', "WARN")
    no_pic = [n for n, k in vers.items() if ("video" in k or "publish" in k) and "poster" not in k and "thumbnail" not in k]
    if no_pic:
        gap("no picture for v" + ", v".join(f"{n:02d}" for n in no_pic) + " (the app shows an older picture)",
            f'python3 tools/video.py posters "{rel}"', "WARN")
    for f in loose:
        gap(f"'{f.name}' is a hand-named video file (the Studio plays it; it is not a numbered version)",
            f'python3 tools/video.py file "{rel}" "{f.name}"  (optional: files it as the next version)', "WARN")
    fr, _ = _read_soft(e / "full_render.json")
    if isinstance(fr, dict) and fr.get("state") == "failed":
        gap(f"the last {fr.get('kind') or 'final'} render failed: {str(fr.get('error') or 'no reason saved')[:160]}",
            f'python3 studio_mcp/cli.py status "{rel}"')
    rr, _ = _read_soft(e / "renders.json")
    if isinstance(rr, dict):
        failed = sorted(k for k, s in rr.items() if isinstance(s, dict) and s.get("state") == "failed")
        if failed:
            gap("scene renders failed: " + ", ".join(failed[:8]), f'python3 studio_mcp/cli.py render "{rel}" ' + " ".join(failed[:12]))

    return {
        "video": rel, "title": m.get("title") or v.path.name, "channel": m.get("channel"),
        "render_sh": render_sh, "scenes": len(scenes), "timeline": timeline,
        "finished_files": len(fv) + len(loose), "latest_version": latest,
        "can_final_render": can_final, "studio": studio,
        "studio_file": src.relative_to(videos_root()).as_posix() if src is not None and videos_root() in src.parents else None,
        **({"studio_why": how} if src is None and not scenes else {}),
        "entry": entry, "comp": comp,
        "stage": marked, "looks": looks, "stage_note": stage_note,
        "ok": not any(g["level"] == "FAIL" for g in gaps), "gaps": gaps,
    }


_TEMPLATE_LINE = 'VIDEO="Channel/NNN_your-slug"; ENTRY="src/x_entry.ts"; COMP="CompId"'


def write_render_sh(v: VideoFolder, entry: str, comp: str) -> Path | None:
    """Make the video's render.sh from tools/render_template.sh (audit B1: no tool used to write it, so a final render
    of a video whose render.sh was never hand-written failed at the very end). Never replaces an existing render.sh.
    Returns the new file, or None when one already exists."""
    dest = v.path / "render.sh"
    if dest.exists():
        return None
    for name, val in (("entry", entry), ("comp", comp)):
        if not val or any(c in str(val) for c in '"$`\\\n'):
            raise ValueError(f"render.sh needs a plain {name} (got {val!r})")
    tpl = (PROJECT_ROOT / "tools" / "render_template.sh").read_text(encoding="utf-8")
    if _TEMPLATE_LINE not in tpl:
        raise RuntimeError("tools/render_template.sh no longer has its VIDEO/ENTRY/COMP line; cannot fill it in")
    body = tpl.replace(_TEMPLATE_LINE, f'VIDEO="{v.rel}"; ENTRY="{entry}"; COMP="{comp}"')
    lines = body.splitlines()
    note = f"# Made from tools/render_template.sh on {time.strftime('%Y-%m-%d')} (edit freely; the app never replaces it)."
    if len(lines) > 1 and lines[1].startswith("# TEMPLATE"):
        lines[1] = note
    elif lines and lines[0].startswith("#!"):
        lines.insert(1, note)
    with open(dest, "x", encoding="utf-8", newline="\n") as fh:     # "x": fails instead of replacing a file made meanwhile
        fh.write("\n".join(lines) + "\n")
    try:
        os.chmod(dest, 0o755)
    except OSError:
        pass
    return dest


def reality_table(rows: list[dict]) -> str:
    """The audit's table (markdown) for `check --all`: one row per video, then each gap with its fix."""
    yn = lambda b: "yes" if b else "–"  # noqa: E731
    lines = ["| Video | render.sh | scenes | timeline | finished files | final render? | Studio | stage (marked → looks) |",
             "|---|---|---|---|---|---|---|---|"]
    for r in rows:
        lines.append(f"| {r['video']} | {yn(r['render_sh'])} | {r['scenes'] or '–'} | {r['timeline']} | {r['finished_files']} | "
                     f"{'yes' if r['can_final_render'] else 'no'} | {r['studio']} | {r['stage'] or '?'} → {r['looks']} |")
    lines.append("")
    for r in rows:
        for g in r["gaps"]:
            lines.append(f"- {g['level']} {r['video']}: {g['what']}" + (f"\n    fix: {g['fix']}" if g.get("fix") else ""))
    return "\n".join(lines)


# ---------------------------------------------------------------- reading the library (for the app)
def _file_info(p: Path) -> dict:
    st = p.stat()
    return {"name": p.name, "path": p.relative_to(videos_root()).as_posix(), "size_bytes": st.st_size,
            "modified": datetime.fromtimestamp(st.st_mtime, timezone.utc).replace(microsecond=0).isoformat()}


def _work_state(d: Path) -> dict | None:
    """What the app is doing with this video right now, for the Home page: the final render / export status file
    (edit/full_render.json: queued, rendering + real progress, done, failed + plain-words error) and whether scene
    renders are waiting or running. Display only: any read problem -> nothing."""
    e = d / "edit"
    out: dict = {}
    try:
        f = json.loads((e / "full_render.json").read_text(encoding="utf-8"))
        if isinstance(f, dict) and f.get("state"):
            out["final"] = {k: f.get(k) for k in ("state", "step", "progress", "error", "at")}
    except (OSError, ValueError):
        pass
    try:
        r = json.loads((e / "renders.json").read_text(encoding="utf-8"))
        rs = [s for s in r.values() if isinstance(s, dict)] if isinstance(r, dict) else []
        if any(s.get("state") in ("rendering", "queued", "waiting") for s in rs):
            out["scenes"] = "rendering"
        elif rs and max(rs, key=lambda s: s.get("at") or 0).get("state") == "failed":
            out["scenes"] = "failed"     # only when the newest scene render failed (old, fixed failures stay quiet)
    except (OSError, ValueError):
        pass
    try:   # a script job of the app's queue for this video (audit H: 3D / parts renders), live while it runs
        s = json.loads((e / "script_job.json").read_text(encoding="utf-8"))
        if isinstance(s, dict) and s.get("state"):
            out["script"] = {k: s.get(k) for k in ("state", "label", "seconds", "error", "at")}
    except (OSError, ValueError):
        pass
    out["studio"] = (e / "scenes.json").exists() or (e / "timeline.json").exists()
    return out


JOBS_ROOT = PROJECT_ROOT / "backend" / "claude_jobs"


def job_queue(now: float | None = None, failed_hours: float = 24) -> dict:
    """The app's one job queue (audit H) in plain facts, for doctor, check --all and the Home page: jobs waiting
    (with their age), the script job running now (and for how long), and jobs that failed recently. Reads only."""
    now = now or time.time()
    waiting = []
    inbox = JOBS_ROOT / "inbox"
    for f in sorted(inbox.glob("*.json")) if inbox.exists() else []:
        try:
            j = json.loads(f.read_text(encoding="utf-8"))
            age = now - f.stat().st_mtime
        except (OSError, ValueError):
            continue
        if isinstance(j, dict):
            waiting.append({"name": f.stem, "type": j.get("type"), "video": j.get("video"), "label": j.get("label"),
                            "waiting_s": round(age)})
    running = None
    try:
        r = json.loads((JOBS_ROOT / "_running_script.json").read_text(encoding="utf-8"))
        if isinstance(r, dict):
            running = {**r, "running_s": round(now - (r.get("started") or now))}
            waiting = [w for w in waiting if w["name"] != r.get("name")]
    except (OSError, ValueError):
        pass
    failed, last_ok = [], {}
    try:
        lines = (JOBS_ROOT / "jobs.jsonl").read_text(encoding="utf-8").splitlines()[-300:]
    except OSError:
        lines = []
    for ln in lines:
        try:
            h = json.loads(ln)
        except ValueError:
            continue
        key = (h.get("video"), h.get("label") or h.get("script"))
        if h.get("state") == "done":
            last_ok[key] = h.get("finished") or 0
        elif (h.get("state") == "failed" and now - (h.get("finished") or 0) < failed_hours * 3600
              and not str(h.get("error") or "").startswith("stopped by request")):   # stopped on purpose: not news
            failed.append(h)
    # a failure that a later run of the same job fixed is history, not news
    failed = [h for h in failed if last_ok.get((h.get("video"), h.get("label") or h.get("script")), 0) < (h.get("finished") or 0)]
    newest: dict = {}                 # the same job failing three times is one problem: keep its newest failure
    for h in failed:
        newest[(h.get("video"), h.get("label") or h.get("script"))] = h
    failed = sorted(newest.values(), key=lambda h: h.get("finished") or 0)
    return {"waiting": waiting, "running": running,
            "failed": [{k: h.get(k) for k in ("id", "label", "video", "script", "error", "finished")} for h in failed[-10:]]}


def library_stamp() -> str:
    """A cheap "did anything change?" mark for the whole library: newest change time of every video's video.json, its
    status files (progress, renders, final render), its folder itself and old/ (a file copied in, renamed, filed or
    tidied away changes the folder's time -- that is how a hand-copied mp4 shows at once), plus how many videos there
    are. The Home page and the library sync ask every 2 s and do the real work only when it changes (audit A2)."""
    root = videos_root()
    newest, n = 0.0, 0
    for pattern in ("*/*/video.json", "*/*/*/video.json"):
        for f in root.glob(pattern):
            if "_deleted" in f.parts or any(p.startswith(("_archive", "archive_")) for p in f.parts):
                continue
            n += 1
            e = f.parent / "edit"
            for g in (f, f.parent, f.parent / "old", e / "progress.json", e / "renders.json", e / "full_render.json",
                      e / "base_poster.jpg", e / "script_job.json"):
                try:
                    newest = max(newest, g.stat().st_mtime)
                except OSError:
                    pass
    return f"{n}-{newest:.3f}"


def _rel_if(p: Path) -> str | None:
    """Path inside videos/ of a file that exists, else None."""
    try:
        return p.relative_to(videos_root()).as_posix() if p.is_file() else None
    except ValueError:
        return None


def describe(v: VideoFolder, with_files: bool = False) -> dict:
    m = v.manifest()
    vers = v.versions()
    versions = []
    for n, kinds in vers.items():
        versions.append({"version": n, "tag": version_tag(n), "files": {k: _file_info(p) for k, p in kinds.items()}})
    latest = versions[-1] if versions else None

    def pick(*kinds):
        for ver in reversed(versions):
            for k in kinds:
                if k in ver["files"]:
                    return ver["files"][k]["path"]
        return None
    out = {
        "slug": v.slug, "path": v.rel, "title": m.get("title") or v.slug, "channel": m.get("channel"),
        "playlist": v.playlist, "status": m.get("status"), "episode": m.get("episode"),
        "app_video_ids": m.get("app_video_ids") or [], "remotion": m.get("remotion"),
        "latest_version": latest["version"] if latest else None, "versions": versions,
        # the NEWEST version's picture (its thumbnail, else its poster): an older version's thumbnail used to win over
        # the newest version's poster (audit A3); a hand-named file only -> edit/base_poster.jpg
        "thumbnail": pick("thumbnail", "poster") or _rel_if(v.path / "edit" / "base_poster.jpg"),
        "video": pick("publish", "video") or (_rel_if(loose_videos(v)[-1]) if not vers and loose_videos(v) else None),
        "script": pick("script"), "updated": m.get("updated"), "created": m.get("created"),
        "asset_count": sum(1 for _ in (v.path / ASSETS).rglob("*") if _.is_file()) if (v.path / ASSETS).exists() else 0,
        "stage": m.get("stage"),
        "work": _work_state(v.path),
    }
    try:   # audit B2: the label next to what the files show ("marked build, looks: ready to upload")
        sd = stage_from_disk(v, m)
        out["looks"], out["stage_note"] = sd["looks"], sd["stage_note"]
    except Exception:  # noqa: BLE001 -- display only: the list must still show the video
        out["looks"], out["stage_note"] = None, None
    if out["script"] is None:
        for cand in sorted((v.path / ASSETS).glob("script*")) if (v.path / ASSETS).exists() else []:
            if cand.is_file():
                out["script"] = cand.relative_to(videos_root()).as_posix()
    if with_files:
        files = []
        for p in sorted(v.path.rglob("*")):
            if p.is_file() and not p.name.startswith("."):
                files.append(_file_info(p))
        out["files"] = files
        out["notes"] = m.get("notes")
        out["description"] = m.get("description")
    return out


def library() -> dict:
    """Everything, grouped: playlists (with their videos in order) and standalone videos."""
    playlists = []
    for p in iter_playlists():
        pm = _read_json(p / PLAYLIST_MANIFEST)
        vids = {c.name: describe(VideoFolder(c)) for c in p.iterdir() if c.is_dir() and (c / MANIFEST).exists()}
        order = [s for s in pm.get("videos", []) if s in vids] + sorted(s for s in vids if s not in pm.get("videos", []))
        playlists.append({"slug": pm.get("slug") or p.name, "path": p.relative_to(videos_root()).as_posix(), "title": pm.get("title") or p.name, "channel": pm.get("channel"),
                          "description": pm.get("description"), "videos": [vids[s] for s in order],
                          "asset_count": sum(1 for _ in (p / ASSETS).rglob("*") if _.is_file()) if (p / ASSETS).exists() else 0})
    standalone = [describe(v) for v in iter_videos() if not v.playlist]
    standalone.sort(key=lambda d: d.get("updated") or "", reverse=True)
    return {"root": str(videos_root()), "playlists": playlists, "videos": standalone}


def safe_path(rel: str) -> Path:
    """Resolve a path inside videos/ (refuses anything that points outside)."""
    root = videos_root().resolve()
    p = (root / rel).resolve()
    if not p.exists():
        p = (root / remap_rel(rel)).resolve()
    if p != root and root not in p.parents:
        raise PermissionError("outside the videos folder")
    return p


# ---------------------------------------------------------------- the app's own renders, uploads and jobs
_index_cache: dict = {"at": 0.0, "map": {}}
_channel_cache: dict = {"at": 0.0, "map": {}}


def app_id_index(max_age: float = 10.0) -> dict[str, str]:
    """{app video id: folder path inside videos/} (cached for a few seconds)."""
    if time.time() - _index_cache["at"] > max_age:
        m: dict[str, str] = {}
        for v in iter_videos():
            for i in v.manifest().get("app_video_ids") or []:
                m[i] = v.rel
        _index_cache.update(at=time.time(), map=m)
    return _index_cache["map"]


PICTURE_EXT = {".png", ".jpg", ".jpeg", ".webp"}


def pictures() -> list[dict]:
    """Every picture inside the video folders (assets/ and jobs/), grouped by video. Thumbnails and posters are left out."""
    import os
    out = []
    for v in iter_videos():
        m = v.manifest()
        files = []
        for sub in ("jobs", "assets"):
            base = v.path / sub
            if not base.exists():
                continue
            for dp, dn, fn in os.walk(base):
                dn[:] = [d for d in dn if d not in ("fonts", "node_modules", "sfx")]
                for f in sorted(fn):
                    low = f.lower()
                    if os.path.splitext(low)[1] not in PICTURE_EXT or "thumbnail" in low or "poster" in low:
                        continue
                    p = Path(dp) / f
                    try:
                        st = p.stat()
                    except OSError:
                        continue
                    rel = p.relative_to(videos_root()).as_posix()
                    files.append({"name": f, "path": rel, "size_bytes": st.st_size, "group": p.parent.relative_to(v.path).as_posix()})
        if files:
            out.append({"slug": v.slug, "path": v.rel, "title": m.get("title") or v.slug,
                        "channel": m.get("channel") or playlist_channel(v), "count": len(files), "files": files})
    out.sort(key=lambda x: x["title"].lower())
    return out


def channel_index(max_age: float = 10.0) -> dict[str, str]:
    """{app video id: channel name} read from each video's own folder (video.json, else its playlist). Cached a few seconds."""
    if time.time() - _channel_cache["at"] > max_age:
        m: dict[str, str] = {}
        for v in iter_videos():
            ch = v.manifest().get("channel") or playlist_channel(v)
            if ch:
                for i in v.manifest().get("app_video_ids") or []:
                    m[i] = ch
        _channel_cache.update(at=time.time(), map=m)
    return _channel_cache["map"]


def file_app_video(app_video_id: str, title: str, video_bytes: bytes, poster_bytes: bytes | None = None, *,
                   source: str = "app", channel: str | None = None) -> tuple[Path, int]:
    """Called by the app right after it renders (or receives) a video: the file goes into the video's own
    folder as the next version. The folder is found by the app video id, else by the title (made if new)."""
    v = find_by_app_id(app_video_id)
    if v is None:
        v = ensure_video(title, channel=channel, app_video_ids=[app_video_id], source=source)
    else:
        link_app_video(v, app_video_id)
    tmpdir = v.path / ".rendering"
    tmpdir.mkdir(exist_ok=True)
    fd, tmp = tempfile.mkstemp(suffix=".mp4", dir=tmpdir)
    with os.fdopen(fd, "wb") as fh:
        fh.write(video_bytes)
    try:
        dest, n = add_version(v, Path(tmp), move=True, source=source, app_video_id=app_video_id)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
        try:
            tmpdir.rmdir()
        except OSError:
            pass
    poster = v.path / v.file_name(n, "poster", ".jpg")
    if poster_bytes and not poster.exists():
        try:
            with open(poster, "xb") as fh:
                fh.write(poster_bytes)
        except OSError:
            pass
    _index_cache["at"] = 0.0
    return dest, n


def link_file_to_app(path: Path, app_video_id: str) -> VideoFolder | None:
    """A file inside videos/ was imported into the app: remember the app id in its video's manifest."""
    try:
        p = Path(path).resolve()
        root = videos_root().resolve()
        if root not in p.parents:
            return None
        for parent in p.parents:
            if parent == root:
                break
            if (parent / MANIFEST).exists():
                v = VideoFolder(parent)
                link_app_video(v, app_video_id)
                _index_cache["at"] = 0.0
                return v
    except OSError:
        return None
    return None


def jobs_dir_for(tag: str | None, job_name: str) -> Path | None:
    """Where an app job tagged with a video ("video": "<tag>") keeps its results: <video>/jobs/<job name>.
    The tag can be the slug, 'playlist/slug' or one of the video's aliases (old names). None if unknown."""
    if not tag:
        return None
    try:
        v = find_video(tag)
    except LookupError:
        return None
    return v.path / JOBS / job_name
