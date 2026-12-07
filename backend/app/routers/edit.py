"""
Studio page of one video (CapCut-style editor).

A video that can be edited by scene has  videos/<video>/edit/scenes.json :
  {"remotion": {"entry": "src/x_entry.ts", "comp": "X", "fps": 30, "width": 1080, "height": 1920},
   "scenes": [{"id": "s01", "title": "Hook", "from": 0, "to": 120, "voice": "...", "notes": "..."}]}
Scene clips are rendered (by Claude in the Claude desktop app, through the studio MCP on this Mac) into edit/clips/<id>.mp4 and
joined into edit/preview.mp4. The editing itself (tracks, clips, volumes, imports) lives in edit/timeline.json (v2, see
app/services/timeline_v2.py); Export builds the final video from it with ffmpeg (studio_mcp/render_runner.py --export).
Commands typed in the app go into the shared queue folder edit_queue/ (one JSON file per command).
"""
import asyncio
import json
import os
import secrets
import shutil
import subprocess
import time
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.deps import get_current_user
from app.models.user import User
from app.services import timeline_v2 as tlv2
from app.services import video_library as lib

router = APIRouter(prefix="/edit", tags=["edit"])
FILES_BASE = "/video-files"
QUEUE = lib.PROJECT_ROOT / "edit_queue"
STUDIO_PUBLIC = lib.PROJECT_ROOT / "studio" / "public"
_ENV = {**os.environ, "PATH": os.pathsep.join([os.environ.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin"])}


def _read(p: Path, default=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return default


def _write(p: Path, data) -> None:
    tlv2.write_json_atomic(p, data)   # unique temp file in the same folder + os.replace


def _video_dir(path: str) -> Path:
    try:
        p = lib.safe_path(path)
    except PermissionError:
        raise HTTPException(400, "That path is outside the videos folder.")
    if not (p / lib.MANIFEST).exists():
        raise HTTPException(404, "No video folder there.")
    return p


def _rel(p: Path) -> str:
    return p.relative_to(lib.videos_root().resolve()).as_posix()


_CMD_CACHE: dict[str, tuple[float, dict | None]] = {}


def _commands(rel: str) -> list[dict]:
    """This video's commands. The Studio asks every 2 s and the queue only grows, so each file is parsed once and
    re-read only when it changes (by its modification time)."""
    if not QUEUE.exists():
        return []
    seen = set()
    out = []
    for f in QUEUE.glob("*.json"):
        if f.name.startswith("_"):
            continue
        key = str(f)
        seen.add(key)
        try:
            mt = f.stat().st_mtime
        except OSError:
            continue
        hit = _CMD_CACHE.get(key)
        if not hit or hit[0] != mt:
            hit = (mt, _read(f))
            _CMD_CACHE[key] = hit
        c = hit[1]
        if c and c.get("id") and c.get("video") == rel:
            out.append(c)
    for k in [k for k in _CMD_CACHE if k not in seen]:
        _CMD_CACHE.pop(k, None)
    out.sort(key=lambda c: c.get("created", 0))
    return out[-60:]


def _good_scene(s) -> bool:
    """A scene the Studio can show: id plus whole-number frames. Claude writes scenes.json; one broken entry used to
    make every Studio poll fail (500), so the page could not open at all."""
    return isinstance(s, dict) and isinstance(s.get("id"), str) and isinstance(s.get("from"), int) \
        and isinstance(s.get("to"), int) and s["to"] >= s["from"]


def _listener() -> dict | None:
    hb = _read(QUEUE / "_listening.json")
    if hb and time.time() - hb.get("at", 0) < 25:
        return hb
    return None


def _fps(cfg: dict) -> float:
    f = (cfg.get("remotion") or {}).get("fps", 30)
    return f if isinstance(f, (int, float)) and 1 <= f <= 240 else 30


def _total(cfg: dict) -> float:
    sc = [s for s in cfg.get("scenes") or [] if _good_scene(s)]
    return (max(s["to"] for s in sc) + 1) / _fps(cfg) if sc else 0.0


def _unique(folder: Path, name: str) -> Path:
    dest = folder / name
    i = 1
    while dest.exists():
        dest = folder / f"{Path(name).stem}-{i}{Path(name).suffix}"
        i += 1
    return dest


_CLAUDE_CACHE: dict[str, tuple[float, list]] = {}


def _claude_files(d: Path, cfg: dict, manifest: dict) -> list[dict]:
    """Every picture / video / sound Claude made for this video, for the Studio's "From Claude" lists (6 Dec 2026), so
    everything appears in the app the moment it exists and Saud can drag any of it onto the timeline himself:
    studio/public/<the video's public folder>/ (voice, music, sfx, pictures the composition uses) -> {"file"} (copied
    into edit/imports when used), and the video folder's assets/ and jobs/ -> {"src"} (used where they are).
    Cached 8 s per video (the Studio asks every 2 s; asset folders can be big)."""
    key = str(d)
    hit = _CLAUDE_CACHE.get(key)
    if hit and time.time() - hit[0] < 8:
        return hit[1]
    pubs: list[str] = []
    for p in ((manifest.get("remotion") or {}).get("public"), (cfg.get("remotion") or {}).get("public")):
        if isinstance(p, str) and p.strip("/") and p.strip("/") not in pubs:
            pubs.append(p.strip("/"))
    pub_root = STUDIO_PUBLIC.resolve()
    roots = [(STUDIO_PUBLIC / p, "file", p) for p in pubs] + [(d / "assets", "src", "assets"), (d / "jobs", "src", "jobs")]
    out: list[dict] = []
    for root, how, prefix in roots:
        try:
            root = root.resolve()
            if not root.is_dir() or (how == "file" and pub_root not in root.parents):
                continue
            found = []
            for f in root.rglob("*"):
                m = tlv2.media_of(f.name)
                if not m or f.name.startswith(".") or "/." in f.as_posix() or not f.is_file():
                    continue
                found.append((f.stat().st_mtime, f, m))
                if len(found) > 400:
                    break
        except OSError:
            continue
        for mt, f, m in sorted(found, key=lambda x: -x[0])[:200]:
            relp = f"{prefix}/{f.relative_to(root).as_posix()}"
            out.append({how: relp, "name": f.name, "media": m, "group": prefix, "at": int(mt)})
    try:   # the finished video itself (top of the folder) so Saud can drag it onto the timeline too
        from app.services import video_library as lib
        bf, _how = lib.studio_base(lib.VideoFolder(d), register=False)
        if bf is not None and bf.is_file() and bf.parent == d:
            relp = bf.relative_to(d).as_posix()
            if not any(x.get("src") == relp for x in out):
                out.insert(0, {"src": relp, "name": bf.name, "media": tlv2.media_of(bf.name) or "video",
                               "group": "video", "at": int(bf.stat().st_mtime)})
    except Exception:  # noqa: BLE001 - display only; never break the list
        pass
    _CLAUDE_CACHE[key] = (time.time(), out)
    return out


def _render_history(e: Path, rel: str) -> list[dict]:
    """Newest first: renders done (edit/render_history.jsonl) plus any still waiting or running for this video."""
    out = []
    f = e / "render_history.jsonl"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines()[-30:]:
            try:
                out.append(json.loads(line))
            except ValueError:
                pass
    q = QUEUE / "render_requests"
    if q.exists():
        for r in list(q.glob("*.json")) + list(q.glob("*.running")):
            j = _read(r, {}) or {}
            if j.get("video") == rel:
                out.append({"id": r.stem, "state": "rendering" if r.suffix == ".running" else "waiting",
                            "kind": "export" if j.get("export") else "final" if j.get("full")
                            else f"task:{j['task']}" if j.get("task") else "scenes",
                            "scenes": j.get("scenes"), "queued": j.get("created")})
    # script jobs of the app's one queue for this video (audit H): waiting ones, and the one running now
    from app.services.script_jobs import video_dir_of
    try:
        jq = lib.job_queue()
        live = [(w, "waiting") for w in jq["waiting"] if w.get("type") == "script"]
        if jq["running"]:
            live.append((jq["running"], "rendering"))
        here = e.parent.resolve()
        for w, state in live:
            d = video_dir_of(w.get("video"))
            if d is not None and d.resolve() == here:
                out.append({"id": w.get("name"), "state": state, "kind": "script", "label": w.get("label"),
                            "queued": time.time() - (w.get("waiting_s") or 0) if state == "waiting" else None,
                            "started": w.get("started")})
    except Exception:  # noqa: BLE001 -- the history above still stands
        pass
    return sorted(out, key=lambda x: x.get("started") or x.get("queued") or 0, reverse=True)[:30]


def _auto_resync(d: Path, cfg: dict, rel: str) -> bool:
    """The Studio plays COPIES of the composition's audio (edit/stems/voice01.mp3 ...). When a source file in
    studio/public (voice.wav, music, sfx) is newer than its copy -- e.g. the voice was rebuilt and nobody ran
    `cli.py tracks` -- queue ONE resync for this exact state, so the editor never keeps playing the old audio.
    Returns True while such a refresh is waiting/running."""
    audio = (cfg.get("remotion") or {}).get("audio") or []
    e = d / "edit"
    stale = []
    for i, a in enumerate(audio):
        kind = a.get("kind") if a.get("kind") in ("voice", "music", "sfx") else "sfx"
        try:
            src_m = (STUDIO_PUBLIC / a["file"]).stat().st_mtime
        except (OSError, KeyError, TypeError):
            continue
        stem = e / "stems" / f"{kind}{i + 1:02d}.mp3"
        if not stem.exists() or src_m > stem.stat().st_mtime + 1:
            stale.append(f"{a.get('file')}@{int(src_m)}")
    if not stale:
        return False
    sig = "|".join(stale)
    marker = e / "tasks" / "_auto_resync.json"
    rq = QUEUE / "render_requests"
    old = _read(marker, {}) or {}
    if old.get("sig") == sig:                             # already asked for exactly this state: never loop
        rid = old.get("request") or "-"
        return (rq / f"{rid}.json").exists() or (rq / f"{rid}.running").exists()
    rq.mkdir(parents=True, exist_ok=True)
    marker.parent.mkdir(parents=True, exist_ok=True)
    rid = datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(3) + "-auto-resync"
    _write(rq / f"{rid}.json", {"video": rel, "task": "resync", "args": {"note": "audio files changed"}, "created": time.time()})
    _write(marker, {"sig": sig, "at": time.time(), "request": rid})
    return True


def _stage_seen(d: Path, manifest: dict, cfg: dict) -> dict:
    """Audit B2: what the files show next to the hand-set stage ("marked build, looks: ready to upload")."""
    try:
        sd = lib.stage_from_disk(lib.VideoFolder(d), manifest, cfg)
        return {"looks": sd["looks"], "stage_note": sd["stage_note"]}
    except Exception:  # noqa: BLE001 -- display only: never break the Studio page over it
        return {"looks": None, "stage_note": None}


@router.get("")
async def edit_state(path: str, user: User = Depends(get_current_user)):
    """Everything the Studio page shows for one video."""
    d = _video_dir(path)
    rel = _rel(d.resolve())

    def build():
        e = d / "edit"
        e.mkdir(exist_ok=True)
        cfg = _read(e / "scenes.json", {}) or {}
        if not isinstance(cfg, dict):
            cfg = {}
        fps = _fps(cfg)
        renders = _read(e / "renders.json", {}) or {}
        if not isinstance(renders, dict):
            renders = {}
        scenes = []
        for s in cfg.get("scenes") or []:
            if not _good_scene(s):
                continue
            clip = e / "clips" / f"{s['id']}.mp4"
            r = renders.get(s["id"], {})
            th = e / "thumbs" / f"{s['id']}.jpg"
            scenes.append({**s, "start_s": s["from"] / fps, "end_s": (s["to"] + 1) / fps,
                           "thumb": f"{rel}/edit/thumbs/{s['id']}.jpg" if th.exists() else None,
                           "thumb_v": int(th.stat().st_mtime) if th.exists() else 0,
                           "clip": f"{rel}/edit/clips/{s['id']}.mp4" if clip.exists() else None,
                           "clip_mtime": clip.stat().st_mtime if clip.exists() else None,
                           "render": r})
        prev = e / "preview.mp4"
        stems = e / "stems"
        assets_v = int(max((fp.stat().st_mtime for fp in stems.glob("*") if fp.is_file()), default=0)) if stems.exists() else 0
        manifest = _read(d / lib.MANIFEST, {}) or {}
        full = lib.base_render(lib.VideoFolder(d))    # never the Studio's own export (its edits would apply twice)
        imports = []
        if (e / "imports").exists():
            found = []
            for p in (e / "imports").iterdir():
                # hidden names = files still being written (.x.part uploads, .voiceover_* recordings): not imports yet.
                # A file can vanish between listing and stat (rename at the end of an upload): skip it, don't fail.
                m = tlv2.media_of(p.name)
                if p.name.startswith(".") or not m:
                    continue
                try:
                    st = p.stat()
                except OSError:
                    continue
                if p.is_file():
                    found.append((st.st_mtime, {"src": f"edit/imports/{p.name}", "name": p.name, "media": m, "bytes": st.st_size}))
            imports = [x for _, x in sorted(found, key=lambda t: t[0])]
        try:
            refreshing = _auto_resync(d, cfg, rel)
        except Exception:  # noqa: BLE001 -- a hint only; never break the Studio page over it
            refreshing = False
        total, tl_cfg, size_from_cfg, base = _total(cfg), cfg, False, None
        if not scenes and total <= 0:
            # Self-registration (audit A1, the bird feeder): no scenes.json, but a finished video file in the folder
            # (rendered in parts, joined by hand, copied in) -> the Studio plays THAT file as its base layer.
            vf = lib.VideoFolder(d)
            src, how = lib.studio_base(vf)
            if src is None:
                base = {"note": how}
            else:
                info = lib.probe_video(src) or {}
                dur = lib.media_duration(vf, src)
                full = src
                if dur and dur > 0:
                    total = dur
                    if info.get("width") and info.get("height"):
                        tl_cfg = {"remotion": {"width": info["width"], "height": info["height"], "fps": round(info.get("fps") or 30)}}
                        size_from_cfg = True
                    base = {"file": _rel(src.resolve()), "how": how, "seconds": round(dur, 2)}
                else:
                    base = {"file": _rel(src.resolve()), "note": f"{src.name} could not be read (no length found: is ffmpeg "
                            "installed, and is the file complete?), so the Studio cannot play it."}
        timeline = tlv2.load(d, tl_cfg, total, STUDIO_PUBLIC, size_from_cfg=size_from_cfg)
        if base and base.get("seconds"):
            timeline = tlv2.follow_base(e / "timeline.json", total) or timeline   # a new cut with another length
        # one version per file the timeline uses (its change time): when Claude or a render rewrites ANY of them (stems,
        # imports, assets...), only that file's URL changes, so the player and the waveform load the new one at once
        asset_v: dict[str, int] = {}
        for tr in timeline.get("tracks") or []:
            for c in tr.get("clips") or []:
                src = c.get("src")
                if src and src != "@render" and src not in asset_v:
                    try:
                        asset_v[src] = (d / src).stat().st_mtime_ns // 1_000_000
                    except (OSError, ValueError):
                        asset_v[src] = 0
        return {
            "path": rel, "title": manifest.get("title") or d.name, "channel": manifest.get("channel"),
            "has_scenes": bool(scenes), "fps": fps, "remotion": cfg.get("remotion"),
            "scenes": scenes,
            # a video without scenes plays its registered finished file, never an old scene preview
            "preview": f"{rel}/edit/preview.mp4" if prev.exists() and not (base and base.get("file")) else None,
            "preview_mtime": prev.stat().st_mtime if prev.exists() and not (base and base.get("file")) else None,
            "base": base,
            "assets_v": assets_v,
            "asset_v": asset_v,
            "audio_refreshing": refreshing,
            "full_render": _rel(full.resolve()) if full else None,
            "map": _read(e / "map.json", {}) or {},
            "wave": _read(e / "wave.json"),
            "timeline": timeline,
            "final": _read(e / "full_render.json"),
            "frames": {**(_read(e / "frames.json", {}) or {}), "url": f"{rel}/edit/frames.jpg",
                       "v": int((e / "frames.jpg").stat().st_mtime)} if (e / "frames.jpg").exists() else None,
            "progress": _read(e / "progress.json", {"steps": []}) or {"steps": []},
            "project": {**{k: manifest.get(k) for k in ("stage", "approvals", "settings")}, **_stage_seen(d, manifest, cfg)},
            "render_history": _render_history(e, rel),
            "commands": _commands(rel), "listening": _listener(),
            "imports": imports,
            "claude_files": _claude_files(d, cfg, manifest),
            "files_base": FILES_BASE,
        }
    try:
        return await asyncio.to_thread(build)
    except tlv2.TimelineReadError as exc:
        raise HTTPException(503, str(exc))


@router.post("/import")
async def import_file(path: str = Form(...), file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """A file Saud adds with Import (or drops on the Studio page). Saved under edit/imports/ (never overwrites)."""
    d = _video_dir(path)
    folder = d / "edit" / "imports"
    folder.mkdir(parents=True, exist_ok=True)
    name = Path(file.filename or "import").name
    media = tlv2.media_of(name)
    if not media:
        raise HTTPException(400, "Only video, picture or sound files can be imported.")
    dest = _unique(folder, name)
    # stream to disk in pieces (a big video used to be read into memory whole); temp name until complete, so a broken
    # upload never leaves half a file that looks like a real import
    part = dest.with_name(f".{dest.name}.part")
    size = 0
    try:
        with part.open("wb") as fh:
            while chunk := await file.read(4 * 1024 * 1024):
                size += len(chunk)
                await asyncio.to_thread(fh.write, chunk)
        if size == 0:
            raise HTTPException(400, "That file is empty.")
        part.replace(dest)
    finally:
        if part.exists():
            part.unlink(missing_ok=True)
    dur = await asyncio.to_thread(tlv2.probe_dur, dest) if media != "image" else None
    return {"src": f"edit/imports/{dest.name}", "name": dest.name, "media": media, "bytes": size, "dur": dur}


_lib_cache: dict = {"at": 0.0, "items": []}


@router.get("/library")
async def sound_library(user: User = Depends(get_current_user)):
    """Every sound file already used in any video (studio/public), one entry per distinct file -- the Audio tab."""
    if time.time() - _lib_cache["at"] < 300 and _lib_cache["items"]:
        return _lib_cache["items"]

    def build():
        seen, items = set(), []
        for p in sorted(STUDIO_PUBLIC.rglob("*")):
            if not p.is_file() or tlv2.media_of(p.name) != "audio":
                continue
            key = (p.name.lower(), p.stat().st_size)
            if key in seen:
                continue
            seen.add(key)
            relp = p.relative_to(STUDIO_PUBLIC).as_posix()
            low = relp.lower()
            kind = "music" if ("music" in low or "bed" in low or "song" in low) else "voice" if "voice" in low else "effect"
            items.append({"file": relp, "name": p.stem.replace("_", " "), "kind": kind, "bytes": p.stat().st_size})
        return items
    items = await asyncio.to_thread(build)
    _lib_cache.update(at=time.time(), items=items)
    return items


class LibraryUseIn(BaseModel):
    path: str
    file: str


@router.post("/library/use")
async def library_use(body: LibraryUseIn, user: User = Depends(get_current_user)):
    """Copy a file from studio/public (a library sound, or a picture / clip / sound Claude made for this video) into this
    video's edit/imports, so the video folder has everything it uses."""
    d = _video_dir(body.path)
    src = (STUDIO_PUBLIC / body.file).resolve()
    if STUDIO_PUBLIC.resolve() not in src.parents or not src.is_file() or not tlv2.media_of(src.name):
        raise HTTPException(404, "No such file.")
    media = tlv2.media_of(src.name)
    folder = d / "edit" / "imports"
    folder.mkdir(parents=True, exist_ok=True)

    def run():
        same = folder / src.name
        if same.exists() and same.stat().st_size == src.stat().st_size:
            dest = same
        else:
            dest = _unique(folder, src.name)
            shutil.copyfile(src, dest)
        return {"src": f"edit/imports/{dest.name}", "name": dest.name, "media": media,
                "dur": None if media == "image" else tlv2.probe_dur(dest)}
    return await asyncio.to_thread(run)


class FreezeIn(BaseModel):
    path: str
    src: str
    at: float


@router.post("/freeze")
async def freeze_frame(body: FreezeIn, user: User = Depends(get_current_user)):
    """Freeze frame: one still picture of a video clip at a source time, saved in edit/imports/."""
    d = _video_dir(body.path)
    e = d / "edit"
    f = _source(d, body.src)     # @render = the same file the player shows (was: render_full even when older)
    folder = e / "imports"
    folder.mkdir(parents=True, exist_ok=True)
    dest = _unique(folder, f"freeze_{int(time.time())}.png")

    def run():
        return subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{max(0.0, body.at):.3f}", "-i", str(f), "-frames:v", "1", str(dest)],
                              capture_output=True, text=True, env=_ENV)
    r = await asyncio.to_thread(run)
    if r.returncode != 0 or not dest.exists():
        raise HTTPException(500, "Could not take the frame: " + (r.stderr or "")[-200:])
    return {"src": f"edit/imports/{dest.name}", "name": dest.name, "media": "image"}


class CommandIn(BaseModel):
    path: str
    text: str
    scene: str | None = None
    at_s: float | None = None


@router.post("/commands")
async def add_command(body: CommandIn, user: User = Depends(get_current_user)):
    """A change request typed in the app. The Claude session picks it up from edit_queue/."""
    if not body.text.strip():
        raise HTTPException(400, "Type what should change.")
    d = _video_dir(body.path)
    QUEUE.mkdir(exist_ok=True)
    cid = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
    cmd = {"id": cid, "video": _rel(d.resolve()), "scene": body.scene, "at_s": body.at_s, "text": body.text.strip(),
           "status": "pending", "created": time.time(), "updates": []}
    await asyncio.to_thread(_write, QUEUE / f"{cid}.json", cmd)
    return cmd


@router.post("/commands/{cid}/cancel")
async def cancel_command(cid: str, user: User = Depends(get_current_user)):
    f = QUEUE / f"{Path(cid).name}.json"
    c = _read(f)
    if not c:
        raise HTTPException(404, "No such command.")
    if c.get("status") == "pending":
        c["status"] = "cancelled"
        _write(f, c)
    return c


class NewVideoIn(BaseModel):
    channel: str
    idea: str
    title: str | None = None


@router.post("/new")
async def new_video(body: NewVideoIn, user: User = Depends(get_current_user)):
    """New video from an idea: makes its folder, writes the idea into plan.md and hands it to Claude,
    who splits it into scenes (the Studio page shows them as they appear).

    NOTE: there is a second, newer "create a video" endpoint, POST /video-folders/new (see
    video_folders.py::new_folder), used by the launcher's "New Project" dialog for a blank project with
    no idea/job. The two are intentionally different flows -- if you change validation or behavior on
    one, check whether the other should match."""
    idea = body.idea.strip()
    if len(idea) < 5:
        raise HTTPException(400, "Write your idea in a sentence or two.")
    if body.channel not in lib.CHANNEL_DIRS:
        raise HTTPException(400, "Pick a channel.")
    words = [w for w in idea.replace("\n", " ").split() if w]
    title = (body.title or " ".join(words[:8])).strip().rstrip(".,!?")

    def make():
        v = lib.ensure_video(title, channel=body.channel)
        plan = v.path / "plan.md"
        if not plan.exists():
            plan.write_text(f"# {title}\n\nChannel: {body.channel}\nCreated in the Studio app: {time.strftime('%Y-%m-%d %H:%M')}\n\n## Idea (Saud)\n{idea}\n", encoding="utf-8")
        (v.path / "edit").mkdir(exist_ok=True)
        return v.path

    path = await asyncio.to_thread(make)
    rel = _rel(path.resolve())
    QUEUE.mkdir(exist_ok=True)
    cid = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
    await asyncio.to_thread(_write, QUEUE / f"{cid}.json", {
        "id": cid, "video": rel, "scene": None, "at_s": None, "kind": "new_video",
        "text": f"New video idea: {idea}", "status": "pending", "created": time.time(), "updates": []})
    return {"path": rel, "title": title}


_kw_cache: dict = {"at": 0.0, "data": {}}


@router.get("/keywords")
async def keywords(user: User = Depends(get_current_user)):
    """Background words for the Videos page search: each video's plan and script (first part only)."""
    if time.time() - _kw_cache["at"] < 120:
        return _kw_cache["data"]

    def build():
        out = {}
        root = lib.videos_root().resolve()
        for v in lib.iter_videos():
            texts = []
            m = _read(v.path / lib.MANIFEST, {}) or {}
            texts += [str(a) for a in m.get("aliases", []) or []]
            for f in [v.path / "plan.md", *sorted(v.path.glob("v*_script.md"))[-1:]]:
                try:
                    texts.append(f.read_text(encoding="utf-8", errors="ignore")[:2500])
                except OSError:
                    pass
            out[v.path.resolve().relative_to(root).as_posix()] = " ".join(texts)
        return out
    data = await asyncio.to_thread(build)
    _kw_cache.update(at=time.time(), data=data)
    return data


class TimelineIn(BaseModel):
    path: str
    timeline: dict
    rev: int


@router.put("/timeline")
async def save_timeline(body: TimelineIn, user: User = Depends(get_current_user)):
    """Saves the Studio edits (edit/timeline.json, v2). `rev` must match the saved one, so an old browser tab
    can never overwrite newer edits (it gets 409 and reloads instead). `rev` is required -- a save with no
    rev would skip the conflict check entirely, which defeats the point of it."""
    d = _video_dir(body.path)
    f = d / "edit" / "timeline.json"
    # rev check + write happen together under the file's lock (tlv2.save_checked), so two saves can't both pass;
    # an unreadable saved file is never treated as "rev 0" and overwritten.
    try:
        new_rev = await asyncio.to_thread(tlv2.save_checked, f, body.timeline, body.rev)
    except tlv2.TimelineReadError as exc:
        raise HTTPException(503, str(exc))
    if new_rev is None:
        raise HTTPException(409, "This video was changed in another window. Reloaded the newest version.")
    return {"saved": True, "rev": new_rev}


class PathIn(BaseModel):
    path: str


class ExportIn(BaseModel):
    path: str
    height: int | None = None      # export height in pixels (e.g. 1920); width follows the project ratio
    fps: int | None = None
    quality: str | None = None     # "recommended" | "high"


@router.post("/final")
async def start_final(body: ExportIn, user: User = Depends(get_current_user)):
    """The Export button: builds the final video from edit/timeline.json (render_runner.py --export) and files it
    as the next version (video.py file + finish)."""
    d = _video_dir(body.path)
    rel = _rel(d.resolve())
    e = d / "edit"
    cur = _read(e / "full_render.json", {}) or {}
    if cur.get("state") in ("queued", "rendering") and time.time() - (cur.get("at") or 0) < 6 * 3600:
        # a second Export (another tab) used to overwrite the running one's options and flip its status to "queued"
        what = "A final render" if cur.get("kind") == "final" else "An export"
        raise HTTPException(409, f"{what} of this video is already running. Wait for it to finish.")
    _write(e / "export_options.json", {"height": body.height, "fps": body.fps, "quality": body.quality or "recommended"})
    _write(e / "full_render.json", {"kind": "export", "state": "queued", "at": time.time()})
    rq = QUEUE / "render_requests"
    rq.mkdir(parents=True, exist_ok=True)
    rid = datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(3)   # unique even for two in one second
    _write(rq / f"{rid}-export.json", {"video": rel, "export": True, "created": time.time()})
    return {"queued": True}


# ---------------------------------------------------------------- clip tools (reverse, extract audio, loudness, voice effects)
FX = {
    "enhance": "highpass=f=80,lowpass=f=14000,acompressor=threshold=0.1:ratio=3:attack=5:release=100,equalizer=f=3000:t=q:w=1:g=3",
    "denoise": "afftdn=nf=-25",
    "deep": "asetrate=44100*0.8,aresample=44100,atempo=1.25",
    "high": "asetrate=44100*1.2,aresample=44100,atempo=0.83333",
    "chipmunk": "asetrate=44100*1.5,aresample=44100,atempo=0.66667",
    "robot": "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
    "echo": "aecho=0.8:0.85:120|240:0.5|0.3",
    "radio": "highpass=f=500,lowpass=f=3500,acompressor",
    "megaphone": "highpass=f=700,lowpass=f=3000,volume=2,acrusher=bits=8:mix=0.2",
    "telephone": "highpass=f=300,lowpass=f=3400",
    "cave": "aecho=0.8:0.9:500|1000:0.4|0.25",
}


class OpIn(BaseModel):
    path: str
    op: str                        # reverse | extract | normalize | audiofx
    src: str
    inp: float = 0.0               # seconds into the source
    length: float | None = None    # seconds of source used by the clip
    fx: list[str] = []


def _render_file(d: Path) -> Path | None:
    """The file behind "@render", the same one the player shows: edit/preview.mp4 (scenes joined), unless the
    exporter's full-quality edit/render_full.mp4 is at least as new; with no preview, the newest composition render
    (lib.base_render: never a Studio export)."""
    e = d / "edit"
    cfg = _read(e / "scenes.json", {}) or {}
    if _total(cfg if isinstance(cfg, dict) else {}) <= 0:
        # no scenes: "@render" is the registered finished file (self-registration, audit A1)
        src, _how = lib.studio_base(lib.VideoFolder(d), register=False)
        if src is not None:
            return src
    prev, rf = e / "preview.mp4", e / "render_full.mp4"
    if prev.exists():
        return rf if rf.exists() and rf.stat().st_mtime >= prev.stat().st_mtime else prev
    return lib.base_render(lib.VideoFolder(d))


def _source(d: Path, src: str) -> Path:
    if src == "@render":
        f = _render_file(d) or d / "edit" / "preview.mp4"
    else:
        f = (d / src).resolve()
        if d.resolve() not in f.parents:
            raise HTTPException(400, "Bad file.")
    if not f.exists():
        raise HTTPException(404, "That file is missing.")
    return f


def _ff(args: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *args], capture_output=True, text=True, env=_ENV)


@router.post("/op")
async def clip_op(body: OpIn, user: User = Depends(get_current_user)):
    """Tools on one clip. New files go to edit/processed/ (the original is never changed)."""
    d = _video_dir(body.path)
    src = _source(d, body.src)
    out = d / "edit" / "processed"
    out.mkdir(parents=True, exist_ok=True)
    cut = ["-ss", f"{max(0.0, body.inp):.3f}"] + (["-t", f"{body.length:.3f}"] if body.length else [])
    tag = f"{Path(body.src).stem.replace('@', '')}_{int(body.inp * 1000)}_{int((body.length or 0) * 1000)}"

    def run():
        if body.op == "reverse":
            dest = out / f"rev_{tag}.mp4"
            has_a = bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(src)],
                                        capture_output=True, text=True, env=_ENV).stdout.strip())
            r = _ff([*cut, "-i", str(src), "-vf", "reverse", *(["-af", "areverse", "-c:a", "aac"] if has_a else ["-an"]),
                     "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(dest)])
        elif body.op == "extract":
            dest = out / f"audio_{tag}.m4a"
            r = _ff([*cut, "-i", str(src), "-vn", "-c:a", "aac", "-b:a", "192k", str(dest)])
        elif body.op == "normalize":
            r = subprocess.run(["ffmpeg", "-hide_banner", *cut, "-i", str(src), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                               capture_output=True, text=True, env=_ENV)
            txt = r.stderr
            try:
                j = json.loads(txt[txt.rindex("{"): txt.rindex("}") + 1])
                return {"gain_db": round(-14.0 - float(j["input_i"]), 2)}
            except Exception:  # noqa: BLE001
                raise HTTPException(500, "Could not measure the loudness.")
        elif body.op == "audiofx":
            chain = [FX[f] for f in body.fx if f in FX]
            if not chain:
                return {"src": body.src}
            dest = out / f"fx_{Path(body.src).stem}_{'-'.join(f for f in body.fx if f in FX)}.wav"
            r = _ff(["-i", str(src), "-af", "aresample=44100," + ",".join(chain), str(dest)])
        else:
            raise HTTPException(400, "Unknown tool.")
        if r.returncode != 0 or not dest.exists():
            raise HTTPException(500, "ffmpeg failed: " + (r.stderr or "")[-300:])
        return {"src": dest.relative_to(d).as_posix(), "dur": tlv2.probe_dur(dest)}
    return await asyncio.to_thread(run)


@router.post("/record")
async def record_voice(path: str = Form(...), file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Record voiceover: the browser's recording, turned into an .m4a in edit/imports/."""
    d = _video_dir(path)
    folder = d / "edit" / "imports"
    folder.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    raw = folder / f".voiceover_{stamp}_{uuid.uuid4().hex[:6]}.webm"
    raw.write_bytes(await file.read())
    dest = _unique(folder, f"voiceover_{stamp}.m4a")

    def run():
        r = _ff(["-i", str(raw), "-vn", "-c:a", "aac", "-b:a", "192k", str(dest)])
        raw.unlink(missing_ok=True)
        if r.returncode != 0 or not dest.exists():
            raise HTTPException(500, "Could not save the recording: " + (r.stderr or "")[-200:])
        return {"src": f"edit/imports/{dest.name}", "name": dest.name, "media": "audio", "dur": tlv2.probe_dur(dest)}
    return await asyncio.to_thread(run)
