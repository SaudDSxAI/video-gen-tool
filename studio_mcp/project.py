"""Project state for one video (2 Dec 2026): stage, approvals, settings, script versions, research,
snapshots (undo) and safe saves of the edit files. Standard library only. Used by cli.py.

Safe save: Claude never writes edit/scenes.json, edit/map.json or edit/timeline.json directly.
  checkout -> edit the copies in edit/.claude_work/ -> commit
commit refuses if the app (Saud) changed a file that Claude also changed since checkout, takes a snapshot
first, and raises timeline.json's rev so an open Studio tab reloads instead of saving over it."""
import hashlib
import json
import math
import os
import shutil
import time
from pathlib import Path

from common import MEMORY, PROJECT, VIDEOS, peek, read, write

STAGES = ["topic", "research", "script", "visuals", "voice", "build", "review", "final", "done"]
APPROVALS = {"script": "visuals", "visuals": "voice", "voice": "build", "final": "done"}  # approving X -> next stage
EDIT_FILES = ["scenes.json", "map.json", "timeline.json"]
SNAP_FILES = ["research.md", "visual_plan.md", "plan.md", "video.json"]  # plus edit files and script/


def channels() -> dict:
    return {k: v for k, v in (read(MEMORY / "channels.json", {}) or {}).items() if not k.startswith("_")}


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def _hash(p: Path) -> str | None:
    return hashlib.sha1(p.read_bytes()).hexdigest() if p.exists() else None


def _vdir(video: str) -> Path:
    root = VIDEOS.resolve()
    p = (root / video).resolve()
    if root not in p.parents or not (p / "video.json").exists():
        raise SystemExit(json.dumps({"ok": False, "error": f"No video folder at videos/{video}. Use `cli.py list`."}))
    return p


def _meta(d: Path) -> dict:
    return read(d / "video.json", {}) or {}


def _save_meta(d: Path, m: dict) -> None:
    m["updated"] = _now()
    write(d / "video.json", m)


def init_project(d: Path, channel: str | None) -> dict:
    """Add the project fields + standard files to a video folder (safe to run again; never overwrites)."""
    m = _meta(d)
    ch = channel or m.get("channel")
    m.setdefault("stage", "topic")
    m.setdefault("approvals", {})
    m.setdefault("settings", {k: v for k, v in channels().get(ch or "", {}).items() if not k.startswith("_")})
    _save_meta(d, m)
    (d / "script").mkdir(exist_ok=True)
    (d / "edit" / "history").mkdir(parents=True, exist_ok=True)
    if not (d / "research.md").exists():
        (d / "research.md").write_text(f"# Research: {m.get('title', '')}\n\n| # | Fact used in the script | Source (link) | Checked on |\n|---|---|---|---|\n",
                                       encoding="utf-8")
    if not (d / "visual_plan.md").exists():
        (d / "visual_plan.md").write_text(f"# Visual plan: {m.get('title', '')}\n\nPalette:\nFonts:\nStyle:\nCaptions:\n\n| Time / script part | On screen | Motion | Sound |\n|---|---|---|---|\n",
                                          encoding="utf-8")
    return m


def rel(d: Path) -> str:
    return d.relative_to(VIDEOS.resolve()).as_posix()


def info(video: str) -> dict:
    d = _vdir(video); m = _meta(d); e = d / "edit"
    scripts = sorted(p.name for p in (d / "script").glob("*.md")) if (d / "script").exists() else []
    snaps = sorted(p.name for p in (e / "history").iterdir() if p.is_dir()) if (e / "history").exists() else []
    tl = peek(e / "timeline.json", {}) or {}
    return {"ok": True, "video": rel(d), "title": m.get("title"), "channel": m.get("channel"),
            "stage": m.get("stage", "unknown (old video, run `cli.py init`)"), "approvals": m.get("approvals", {}),
            "settings": m.get("settings", {}),
            "files": {"research": (d / "research.md").exists(), "visual_plan": (d / "visual_plan.md").exists(),
                      "plan": (d / "plan.md").exists(), "scripts": scripts,
                      "approved_script": (d / "script" / "approved.md").exists(),
                      "scenes": (e / "scenes.json").exists(), "timeline_rev": tl.get("rev"),
                      "imports": sorted(p.name for p in (e / "imports").iterdir()) if (e / "imports").exists() else []},
            "renders": {"scenes": peek(e / "renders.json", {}), "preview": peek(e / "preview_status.json"),
                        "final": peek(e / "full_render.json")},
            "versions": [v.get("file") for v in m.get("versions", [])][-5:],
            "snapshots": snaps[-10:], "claude_checkout_open": bool((peek(e / ".claude_work" / "base.json", {}) or {}).get("open")),
            "updated": m.get("updated")}


def list_projects(channel: str | None = None) -> dict:
    out = []
    for f in sorted(VIDEOS.glob("*/*/video.json")) + sorted(VIDEOS.glob("*/*/*/video.json")):
        if any(part.startswith("_") for part in f.relative_to(VIDEOS).parts):
            continue
        m = peek(f, None)
        if m is None:                                    # one broken video.json must not hide the whole list
            out.append({"video": f.parent.relative_to(VIDEOS).as_posix(), "error": "video.json could not be read"})
            continue
        if channel and (m.get("channel") or "").lower() != channel.lower():
            continue
        out.append({"video": rel(f.parent.resolve()), "title": m.get("title"), "channel": m.get("channel"),
                    "stage": m.get("stage", "-"), "updated": m.get("updated")})
    out.sort(key=lambda x: x.get("updated") or "")
    return {"ok": True, "count": len(out), "videos": out}


def set_stage(video: str, stage: str) -> dict:
    if stage not in STAGES:
        return {"ok": False, "error": f"stage must be one of {STAGES}"}
    d = _vdir(video); m = _meta(d); old = m.get("stage"); m["stage"] = stage; _save_meta(d, m)
    return {"ok": True, "video": rel(d), "stage": stage, "was": old}


def save_script(video: str, src: str) -> dict:
    d = _vdir(video); s = d / "script"; s.mkdir(exist_ok=True)
    p = Path(src)
    if not p.is_absolute():                              # relative = inside the project (like `cli.py step`), not cwd
        p = PROJECT / src if (PROJECT / src).exists() or not p.exists() else p.resolve()
    if not p.is_file():
        return {"ok": False, "error": f"script file not found: {src} (give a path inside the project or an absolute path)"}
    n = 1 + max([int(q.stem[1:]) for q in s.glob("v[0-9]*.md") if q.stem[1:].isdigit()] or [0])
    dst = s / f"v{n:02d}.md"; shutil.copyfile(p, dst)
    m = _meta(d)
    stage = m.get("stage", "topic")
    if stage not in STAGES or STAGES.index(stage) < STAGES.index("script"):
        m["stage"] = "script"; _save_meta(d, m)
    return {"ok": True, "video": rel(d), "saved": dst.relative_to(d).as_posix(), "version": n}


def approve(video: str, what: str, note: str = "") -> dict:
    if what not in APPROVALS:
        return {"ok": False, "error": f"approve one of {list(APPROVALS)}"}
    d = _vdir(video); m = _meta(d); rec = {"at": _now(), "note": note}
    if what == "script":
        vs = sorted((d / "script").glob("v[0-9]*.md"))
        if not vs:
            return {"ok": False, "error": "no script saved yet (cli.py script <video> <file>)"}
        shutil.copyfile(vs[-1], d / "script" / "approved.md"); rec["file"] = f"script/{vs[-1].name}"
    m.setdefault("approvals", {})[what] = rec
    m["stage"] = APPROVALS[what]; _save_meta(d, m)
    later = STAGES[STAGES.index(APPROVALS[what]):]
    return {"ok": True, "video": rel(d), "approved": what, "stage": m["stage"], "next_stages": later}


# ---------------------------------------------------------------- snapshots (undo)
def snapshot(video: str, note: str = "") -> dict:
    d = _vdir(video); e = d / "edit"
    sid = time.strftime("%Y%m%d-%H%M%S"); dst = e / "history" / sid
    i = 1
    while dst.exists():
        dst = e / "history" / f"{sid}-{i}"; i += 1
    dst.mkdir(parents=True)
    saved = []
    for n in EDIT_FILES:
        if (e / n).exists():
            shutil.copyfile(e / n, dst / n); saved.append(f"edit/{n}")
    for n in SNAP_FILES:
        if (d / n).exists():
            shutil.copyfile(d / n, dst / n); saved.append(n)
    if (d / "script").exists():
        shutil.copytree(d / "script", dst / "script"); saved.append("script/")
    write(dst / "_snapshot.json", {"at": _now(), "note": note, "files": saved})
    return {"ok": True, "video": rel(d), "snapshot": dst.name, "files": saved}


def history(video: str) -> dict:
    d = _vdir(video); h = d / "edit" / "history"
    out = [{"snapshot": p.name, **(peek(p / "_snapshot.json", {}) or {})} for p in sorted(h.iterdir()) if p.is_dir()] if h.exists() else []
    return {"ok": True, "video": rel(d), "snapshots": out}


def restore(video: str, sid: str) -> dict:
    d = _vdir(video); e = d / "edit"; src = e / "history" / Path(sid).name
    if not src.is_dir():
        return {"ok": False, "error": f"no snapshot {sid} (cli.py history {rel(d)})"}
    # read every snapshot file first: a broken copy raises here, before anything live was touched
    old = {n: read(src / n) for n in EDIT_FILES if (src / n).exists()}
    m_old = read(src / "video.json", {}) or {}
    before = snapshot(video, f"automatic, before restoring {sid}")["snapshot"]
    live_rev = int((read(e / "timeline.json", {}) or {}).get("rev") or 0)
    done = []
    for n, data in old.items():
        if data is None:
            continue
        if n == "timeline.json" and isinstance(data, dict):
            data["rev"] = live_rev + 1            # open Studio tabs get 409 and reload, never save over this
        write(e / n, data); done.append(f"edit/{n}")
    for n in ("research.md", "visual_plan.md", "plan.md"):
        if (src / n).exists():
            shutil.copyfile(src / n, d / n); done.append(n)
    if (src / "script").exists():
        for f in (src / "script").iterdir():
            shutil.copyfile(f, d / "script" / f.name)
        done.append("script/")
    m = _meta(d)
    for k in ("stage", "approvals", "settings"):         # versions (rendered files) are kept as they are now
        if k in m_old:
            m[k] = m_old[k]
    _save_meta(d, m)
    return {"ok": True, "video": rel(d), "restored": sid, "files": done, "undo_with": before,
            "note": "Rendered videos are not changed. Re-render the scenes that differ."}


# ---------------------------------------------------------------- keep Saud's clips with their scene (step 4)
def _scene_secs(cfg: dict) -> dict:
    fps = float((cfg.get("remotion") or {}).get("fps") or 30)
    return {s["id"]: (s["from"] / fps, (s["to"] + 1) / fps) for s in cfg.get("scenes", []) if "id" in s and "from" in s and "to" in s}


def _anchor(src_t: float, old: dict):
    """render time -> (scene id, seconds into that scene) using the OLD scene times."""
    for sid, (a, b) in old.items():
        if a <= src_t < b:
            return sid, src_t - a
    last = max(old.items(), key=lambda kv: kv[1][1], default=None)
    if last and abs(src_t - last[1][1]) < 1e-3:          # the very end of the video
        return last[0], src_t - last[1][0]
    return None


def _place(anchor, new: dict):
    if not anchor or anchor[0] not in new:
        return None
    a, b = new[anchor[0]]
    return min(a + anchor[1], b)                         # a scene that got shorter: stay inside it


def realign(old_cfg: dict, new_cfg: dict, tl: dict) -> tuple[dict, dict]:
    """Scene lengths changed: move the @render pieces on the main track and every other clip (Saud's uploads,
    text, sounds) so each stays at the same moment of its own scene. Returns (timeline, report)."""
    old, new = _scene_secs(old_cfg), _scene_secs(new_cfg)
    rep = {"moved": [], "not_moved": []}
    if not old or not new or old == new:
        return tl, rep
    tracks = tl.get("tracks") or []
    main = next((t for t in tracks if t.get("main")), None)
    renders = [c for c in (main or {}).get("clips", []) if c.get("src") == "@render"]
    if not renders:
        rep["note"] = "main track has no @render clip; nothing moved"
        return tl, rep
    sp = lambda c: float(c.get("speed") or 1)  # noqa: E731

    def tl_to_src(t):
        for c in renders:
            if c["start"] <= t < c["start"] + c["dur"] or abs(t - (c["start"] + c["dur"])) < 1e-3:
                return float(c.get("in") or 0) + (t - c["start"]) * sp(c)
        return None
    old_renders = [dict(c) for c in renders]
    # 1) main track: new source range of each @render piece, then close up the track again (magnet)
    for c in renders:
        a0 = float(c.get("in") or 0); b0 = a0 + c["dur"] * sp(c)
        a1, b1 = _place(_anchor(a0, old), new), _place(_anchor(b0 - 1e-6, old), new)
        if a1 is None or b1 is None or b1 <= a1:
            rep["not_moved"].append(c.get("id")); continue
        c["in"] = round(a1, 3); c["dur"] = round((b1 - a1) / sp(c), 3)
    if main and tl.get("magnet", True):
        t = min((c["start"] for c in main["clips"]), default=0)
        for c in sorted(main["clips"], key=lambda c: c["start"]):
            c["start"] = round(t, 3); t += c["dur"]

    def src_to_tl(s):
        for c in renders:
            a = float(c.get("in") or 0)
            if a <= s <= a + c["dur"] * sp(c):
                return c["start"] + (s - a) / sp(c)
        return None
    # 2) every other clip keeps its place inside its scene
    renders_old_lookup = old_renders
    for tr in tracks:
        if tr is main:
            continue
        for c in tr.get("clips", []):
            s_old = None
            for o in renders_old_lookup:
                if o["start"] <= c["start"] < o["start"] + o["dur"]:
                    s_old = float(o.get("in") or 0) + (c["start"] - o["start"]) * sp(o); break
            anc = _anchor(s_old, old) if s_old is not None else None
            s_new = _place(anc, new)
            t_new = src_to_tl(s_new) if s_new is not None else None
            if t_new is None:
                rep["not_moved"].append(c.get("id")); continue
            if abs(t_new - c["start"]) > 1e-3:
                rep["moved"].append({"clip": c.get("id"), "scene": anc[0], "from": round(c["start"], 3), "to": round(t_new, 3)})
                c["start"] = round(t_new, 3)
            c["anchor"] = {"scene": anc[0], "offset": round(anc[1], 3)}
    return tl, rep


def _cfg_total(cfg: dict) -> float:
    """Length of the composition render in seconds from scenes.json (0 when it has no usable scenes)."""
    fps = float((cfg.get("remotion") or {}).get("fps") or 30)
    sc = [s for s in cfg.get("scenes") or [] if isinstance(s, dict) and isinstance(s.get("from"), int)
          and isinstance(s.get("to"), int) and s["to"] >= s["from"]]
    return round((max(s["to"] for s in sc) + 1) / fps, 3) if sc else 0.0


def _src_end(c: dict) -> float:
    return float(c.get("in") or 0) + float(c.get("dur") or 0) * float(c.get("speed") or 1)


def _render_at_end(tl: dict | None, total: float) -> str | None:
    """id of the main-track @render piece that plays up to the very end of the render (None if none does)."""
    if not isinstance(tl, dict) or total <= 0:
        return None
    main = next((t for t in tl.get("tracks") or [] if t.get("main")), None)
    for c in (main or {}).get("clips") or []:
        if c.get("src") == "@render" and abs(_src_end(c) - total) < 0.05:
            return c.get("id")
    return None


def follow_scenes(old_cfg: dict, new_cfg: dict, tl: dict, at_end: str | None) -> tuple[dict, str | None]:
    """The Studio's main track always shows the video Claude built (6 Dec 2026). Before this, a timeline saved while the
    video had no scenes yet (Saud opened the page early) kept an EMPTY main track for good, so the scenes Claude made
    never appeared in the app -- and a scene added at the end was never played. Now:
      - no @render clip and nothing else on the main track -> the whole render goes on it;
      - the @render piece that played to the end of the old render keeps playing to the new end;
      - every @render piece knows the new render length (srcDur).
    Saud's own clips are never removed. `at_end` = _render_at_end() of the timeline BEFORE realign()."""
    total, old_total = _cfg_total(new_cfg), _cfg_total(old_cfg)
    if total <= 0:
        return tl, None
    tracks = tl.setdefault("tracks", [])
    main = next((t for t in tracks if t.get("main")), None)
    if main is None:
        main = {"id": "main", "kind": "video", "main": True, "clips": []}
        tracks.insert(next((i for i, t in enumerate(tracks) if t.get("kind") != "video"), len(tracks)), main)
    clips = main.setdefault("clips", [])
    renders = [c for c in clips if c.get("src") == "@render"]
    note = None
    if not renders:
        if clips and old_total > 0:
            return tl, None                                  # Saud put his own video on the main track: leave it
        # its own sound plays unless the sound is on separate tracks (remotion.audio -> Voice / Music / Effects)
        mute = bool((new_cfg.get("remotion") or {}).get("audio")) or any(t.get("auto") for t in tracks)
        clips.insert(0, {"id": "render_main", "media": "video", "src": "@render", "name": "Video", "start": 0,
                         "dur": total, "in": 0, "srcDur": total, "mute": mute})
        note = "the video (all scenes) was put on the main track"
    else:
        last = next((c for c in renders if c.get("id") == at_end), None)
        if last is None and old_total <= 0 and len(renders) == 1:
            last = renders[0]
        for c in renders:
            c["srcDur"] = total
        if last is not None and total > float(last.get("in") or 0) + 0.01 and abs(_src_end(last) - total) >= 0.001:
            last["dur"] = round((total - float(last.get("in") or 0)) / float(last.get("speed") or 1), 3)
            note = "the video on the main track now plays to the new end"
    if note and tl.get("magnet", True):
        t = min((float(c.get("start") or 0) for c in clips), default=0.0)
        for c in sorted(clips, key=lambda c: c.get("start", 0)):
            c["start"] = round(t, 3); t += float(c.get("dur") or 0)
    return tl, note


# ---------------------------------------------------------------- safe save of edit files
#
# There is ONE way edit files reach the live edit/*.json: _save_live() (conflict check against the hashes the
# change was based on, realign Saud's clips when scene times move, undo point first, timeline rev + 1, keep map.json's
# "latest changes"). Two kinds of callers use it:
#   - commit: Claude's checkout copies in edit/.claude_work/ (base = the hashes recorded at checkout);
#   - automatic refreshes (tracks, syncsfx, the step after a final render): they read the live files, change them in
#     memory and save straight through _save_live (base = the hashes they just read). They NEVER touch
#     edit/.claude_work/, so an open checkout of Claude's is never overwritten. If that checkout already has
#     uncommitted changes to a file the refresh would write, the refresh is refused/deferred instead (otherwise
#     Claude's next commit would hit a conflict and the work would have to be redone).
def _checkout_changes(e: Path) -> list[str]:
    """Edit files Claude changed in an OPEN checkout (edit/.claude_work/) and has not committed yet."""
    w = e / ".claude_work"
    base = read(w / "base.json")
    if not base or not base.get("open", True) or "present" not in base:
        return []
    return [n for n in EDIT_FILES if (w / n).exists() and _hash(w / n) != base["files"].get(n)
            and (n in base["present"] or (w / n).stat().st_mtime > base.get("t", 0))]


def _busy(e: Path, names: list[str]) -> dict | None:
    dirty = [n for n in _checkout_changes(e) if n in names]
    if not dirty:
        return None
    return {"ok": False, "deferred": True, "uncommitted": dirty,
            "error": f"an open checkout has uncommitted changes to {', '.join(dirty)} (edit/.claude_work). Nothing was "
                     "changed, so that work is safe. Commit it first (cli.py commit), then run this again (cli.py tracks)."}


def _no_rev(x):
    return {k: v for k, v in x.items() if k != "rev"} if isinstance(x, dict) else x


def _save_live(video: str, d: Path, e: Path, new: dict, base_files: dict, note: str, skip_same: bool = False) -> dict:
    """Write `new` ({file name: data}) to the live edit files. `base_files` = sha1 of each live file the change was
    based on: a file that changed since then (Saud in the app, or another refresh) is a conflict and nothing is saved."""
    new = dict(new)
    if skip_same:                                         # automatic refreshes: no write, no undo point when nothing differs
        new = {n: v for n, v in new.items() if _no_rev(v) != _no_rev(read(e / n))}
        if not new:
            return {"ok": True, "video": rel(d), "changed": [], "note": "already up to date (nothing saved)"}
    for n, data in new.items():
        if not isinstance(data, dict):
            return {"ok": False, "video": rel(d), "error": f"{n} must be a JSON object. Nothing was saved."}
    clash = [n for n in new if _hash(e / n) != base_files.get(n) and n != "map.json"]
    if clash:
        return {"ok": False, "video": rel(d), "error": "these were changed after your checkout (by Saud in the app, or by "
                "tracks / syncsfx / a final render refreshing the timeline): " + ", ".join(clash)
                + ". Nothing was saved. Run checkout again and redo your change on the new version.", "conflict": clash}
    report = None
    to_render = []
    main_note = None
    if "scenes.json" in new or "timeline.json" in new:
        live_cfg = read(e / "scenes.json", {}) or {}
        new_cfg = new.get("scenes.json", live_cfg)
        if "scenes.json" in new:
            before = {s.get("id"): s for s in live_cfg.get("scenes", [])}   # only new / different scenes need a render
            to_render = [s.get("id") for s in new_cfg.get("scenes", []) if before.get(s.get("id")) != s]
        tl = new["timeline.json"] if "timeline.json" in new else read(e / "timeline.json")   # keep Saud's clips with their scenes
        if not (isinstance(tl, dict) and tl.get("v") == 2) and not (e / "timeline.json").exists() and _cfg_total(new_cfg) > 0:
            rem = new_cfg.get("remotion") or {}                # first scenes, no timeline yet: start one
            tl = {"v": 2, "rev": 0, "width": rem.get("width", 1080), "height": rem.get("height", 1920),
                  "fps": int(rem.get("fps") or 30), "magnet": True, "tracks": []}
        if isinstance(tl, dict) and tl.get("v") == 2:
            orig = json.dumps(tl, sort_keys=True)
            tl = json.loads(orig)
            at_end = _render_at_end(tl, _cfg_total(live_cfg))
            if "scenes.json" in new:
                tl, report = realign(live_cfg, new_cfg, tl)
            tl, main_note = follow_scenes(live_cfg, new_cfg, tl, at_end)
            if json.dumps(tl, sort_keys=True) != orig:
                new["timeline.json"] = tl
    snap = snapshot(video, f"before: {note}")["snapshot"]
    for n in EDIT_FILES:
        if n not in new:
            continue
        data = new[n]
        if n == "timeline.json":
            data["rev"] = int((read(e / n, {}) or {}).get("rev") or 0) + 1
        if n == "map.json":                               # keep "latest changes" lines added meanwhile
            live = read(e / n, {}) or {}
            if live.get("changes"):
                data["changes"] = live["changes"]
        write(e / n, data)
    out = {"ok": True, "video": rel(d), "changed": [n for n in EDIT_FILES if n in new], "undo_with": snap,
           "clips_moved_with_scenes": report, "scenes_to_render": to_render}
    if main_note:
        out["main_track"] = main_note
    return out


def checkout(video: str) -> dict:
    d = _vdir(video); e = d / "edit"; w = e / ".claude_work"
    w.mkdir(parents=True, exist_ok=True)               # the Mac folder does not allow deletes: reuse, overwrite in place
    base = {"at": _now(), "t": time.time(), "open": True, "files": {}, "present": []}
    for n in EDIT_FILES:
        if (e / n).exists():
            shutil.copyfile(e / n, w / n); base["present"].append(n)
        base["files"][n] = _hash(e / n)
    base["timeline_rev"] = (peek(e / "timeline.json", {}) or {}).get("rev")
    write(w / "base.json", base)
    return {"ok": True, "video": rel(d), "edit_these": {n: (w / n).relative_to(VIDEOS.resolve().parent).as_posix() for n in EDIT_FILES},
            "then": f"python3 studio_mcp/cli.py commit \"{rel(d)}\" \"<what changed>\""}


def commit(video: str, note: str) -> dict:
    d = _vdir(video); e = d / "edit"; w = e / ".claude_work"
    base = read(w / "base.json")
    if not base or not base.get("open", True) or "present" not in base:
        return {"ok": False, "error": "no checkout open. Run cli.py checkout first."}
    changed = _checkout_changes(e)
    if not changed:
        write(w / "base.json", {**base, "open": False})
        return {"ok": True, "video": rel(d), "changed": [], "note": "nothing changed"}
    new = {}
    for n in changed:
        try:
            new[n] = json.loads((w / n).read_text(encoding="utf-8-sig"))
        except Exception as ex:  # noqa: BLE001
            return {"ok": False, "error": f"{n} in .claude_work is not valid JSON ({ex}). Nothing was saved."}
    retimed = []
    if isinstance(new.get("scenes.json"), dict) and new["scenes.json"].get("scenes"):
        # scenes with "voice_from" follow the voice BEFORE they are saved (6 Dec 2026): saving Claude's draft frames
        # first and re-timing after moved Saud's clips twice, and a clip deep inside a scene could be squeezed into the
        # shorter draft scene and lose its place for good
        pf = plan_file(video)
        plan = (read(pf, {}) or {}) if pf else {}
        if plan.get("voice"):
            try:
                new["scenes.json"], retimed = retime_scenes(new["scenes.json"], plan)
            except ValueError as ex:
                return {"ok": False, "error": f"{ex}. Nothing was saved."}
    res = _save_live(video, d, e, new, base["files"], note)
    if retimed and res.get("ok"):
        res["voice_timing_notes"] = retimed
    if res.get("ok"):
        write(w / "base.json", {**base, "open": False})   # closed (files stay; the Mac folder does not allow deletes)
        res["next"] = "render scenes_to_render plus any scene whose Remotion code you changed (cli.py render), then cli.py change"
    return res


# ---------------------------------------------------------------- auto SFX-track sync (4 Dec 2026)
def _component_module(root: str, comp: str) -> tuple[str | None, str | None]:
    """studio/src/Root.tsx text + composition id -> (component name, import path). Looks at each whole
    <Composition ... /> element (attributes in any order, arrows / '>' inside attribute values are fine)."""
    import re
    for m in re.finditer(r"<Composition\b(.*?)/>", root, re.S):
        attrs = m.group(1)
        idm = re.search(r"""(?<![\w-])id\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["'`]([^"'`]*)["'`]\s*\})""", attrs)
        if not idm or next(g for g in idm.groups() if g is not None) != comp:
            continue
        cm = re.search(r"(?<![\w-])component\s*=\s*\{\s*([\w$]+)\s*\}", attrs)
        if not cm:
            return None, None
        component = cm.group(1)
        c = re.escape(component)
        im = (re.search(r"""import\s+(?:type\s+)?\{[^}]*\b""" + c + r"""\b[^}]*\}\s*from\s*["']([^"']+)["']""", root)
              or re.search(r"""import\s+""" + c + r"""\s*(?:,\s*\{[^}]*\})?\s*from\s*["']([^"']+)["']""", root))
        return component, (im.group(1) if im else None)
    return None, None


def _composition_file(comp: str) -> tuple[Path | None, str]:
    """Composition id -> (its component's source file in studio/src, reason when not found)."""
    from common import STUDIO
    root_f = STUDIO / "src" / "Root.tsx"
    if not root_f.exists():
        return None, "studio/src/Root.tsx not found"
    component, module_path = _component_module(root_f.read_text(encoding="utf-8"), comp)
    if not component:
        return None, f"composition {comp!r} not found in src/Root.tsx"
    if not module_path:
        return None, f"no import for component {component!r} in src/Root.tsx"
    src_file = (STUDIO / "src" / (module_path[2:] if module_path.startswith("./") else module_path))
    for ext in (".tsx", ".ts"):
        if src_file.with_suffix(ext).exists():
            return src_file.with_suffix(ext), ""
    return (src_file, "") if src_file.exists() else (None, f"composition source file not found: {module_path}")


def composition_source(comp: str) -> Path | None:
    return _composition_file(comp)[0]


def esbuild_problem() -> str | None:
    """None when studio's esbuild runs on THIS machine, else a plain-words reason. (Claude's sandbox can see the Mac's
    node_modules, whose esbuild is a macOS program: it must not be swapped by hand -- the app on the Mac runs it.)"""
    import subprocess
    from common import STUDIO
    esbuild = STUDIO / "node_modules" / ".bin" / ("esbuild.cmd" if os.name == "nt" else "esbuild")
    if not esbuild.exists():
        return "studio/node_modules/.bin/esbuild not found (run npm install in studio/ on the Mac)"
    try:
        r = subprocess.run([str(esbuild), "--version"], capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError) as ex:
        return f"studio's esbuild cannot run on this machine ({type(ex).__name__}: {ex}) -- it was installed for another OS"
    if r.returncode:
        return f"studio's esbuild cannot run on this machine: {(r.stderr or r.stdout).strip()[-200:]}"
    return None


def _read_sfx_cues(d: Path) -> tuple[dict, list | None, Path | None]:
    """(status, cues, composition source file). cues is None when there is nothing to sync (status says why).
    status has "needs_app": True when only the tools on this machine are the problem (the app on the Mac can do it)."""
    import subprocess
    import tempfile
    from common import STUDIO

    manifest = read(d / "video.json", {}) or {}
    comp = (manifest.get("remotion") or {}).get("composition")
    if not comp:
        return {"ok": True, "skipped": "no remotion.composition in video.json"}, None, None
    src_file, why = _composition_file(comp)
    if not src_file:
        return {"ok": True, "skipped": why}, None, None
    module_path = src_file.relative_to(STUDIO / "src").as_posix()
    import re
    text = src_file.read_text(encoding="utf-8")
    if not re.search(r"export\s*\{[^}]*\bCUES\b[^}]*\bSFX\b|export\s*\{[^}]*\bSFX\b[^}]*\bCUES\b", text):
        return {"ok": True, "skipped": "composition does not export CUES and SFX -- no baked-in sfx cues to sync"}, None, None

    esbuild = STUDIO / "node_modules" / ".bin" / ("esbuild.cmd" if os.name == "nt" else "esbuild")
    problem = esbuild_problem()
    if problem:
        return {"ok": False, "needs_app": True, "error": problem}, None, None

    # The probe lives in its own temp folder (unique per run, always removed) and imports the composition by its
    # absolute path, so two overlapping runs never share a file and nothing is left behind in studio/src.
    with tempfile.TemporaryDirectory(prefix="sfx_probe_") as tmp:
        probe = Path(tmp) / "probe.ts"
        bundle = Path(tmp) / "bundle.cjs"
        probe.write_text(
            f'import {{ CUES, SFX }} from {json.dumps(src_file.with_suffix("").as_posix())};\n'
            'process.stdout.write(JSON.stringify(CUES.map((c: any, i: number) => {\n'
            '  const [file, vol, off] = (SFX as any)[c.k];\n'
            '  return { i, t: c.t, k: c.k, file, vol, off };\n'
            '})));\n',
            encoding="utf-8")
        r = subprocess.run([str(esbuild), str(probe), "--bundle", "--platform=node", "--format=cjs",
                            f"--outfile={bundle}"], cwd=STUDIO, capture_output=True, text=True, timeout=120)
        if r.returncode:
            return {"ok": False, "error": f"could not bundle {module_path} to read its cues: {r.stderr[-500:]}"}, None, None
        try:
            rn = subprocess.run(["node", str(bundle)], capture_output=True, text=True, timeout=60)
        except OSError as ex:
            return {"ok": False, "needs_app": True, "error": f"node cannot run on this machine ({ex})"}, None, None
        if rn.returncode:
            return {"ok": False, "error": f"could not run {module_path}'s cue list: {rn.stderr[-500:]}"}, None, None
        cues = json.loads(rn.stdout)
    return {"ok": True, "composition": comp}, cues, src_file


def _with_sfx(cfg: dict, cues: list, src_file: Path) -> dict:
    cfg = json.loads(json.dumps(cfg))                     # a copy
    audio = [a for a in (cfg["remotion"].get("audio") or []) if a.get("kind") != "sfx"]
    sfx_dir = src_file.parent.name  # the composition's own folder name under studio/public, e.g. "dt_reg6"
    for c in cues:
        start = round(max(0.0, c["t"] - c["off"]), 3)
        audio.append({"kind": "sfx", "file": f"{sfx_dir}/sfx/{c['file']}", "start": start,
                      "gain": round(c["vol"], 4), "name": f"{c['k']} {c['i'] + 1}"})
    cfg["remotion"]["audio"] = audio
    return cfg


def sync_sfx_cues(video: str) -> dict:
    """Keep edit/scenes.json's remotion.audio sfx entries in step with a composition's own baked-in
    sound-effect cues, so the Studio editor's Effects track always matches the real render --
    automatically, with no manual step per video. Works for ANY composition, not just one video:
    it finds the component this video's composition id points at in studio/src/Root.tsx, and if (and
    only if) that file exports CUES (a [{t, k}] cue list) and SFX (a {k: [file, vol, off]} dict) --
    the convention used for cue-driven sound effects in this codebase -- it reads their real,
    current values (by actually bundling and running that source file, never by re-implementing its
    timing logic separately, which is exactly the kind of duplicate copy that goes stale). A
    composition that doesn't export these is left alone (not an error: most don't use this pattern).
    Call before build_tracks() so the Effects track it builds reflects this. Saves through the same
    path as commit (undo point, conflict check) but never touches edit/.claude_work."""
    d = _vdir(video); e = d / "edit"
    busy = _busy(e, ["scenes.json"])
    if busy:
        return busy
    st, cues, src_file = _read_sfx_cues(d)
    if cues is None:
        return st
    base = {n: _hash(e / n) for n in EDIT_FILES}
    cfg = read(e / "scenes.json", {}) or {}
    if not cfg.get("remotion"):
        return {"ok": False, "error": "edit/scenes.json has no remotion section yet"}
    res = _save_live(video, d, e, {"scenes.json": _with_sfx(cfg, cues, src_file)}, base,
                     f"sync Effects track with {st.get('composition')}'s current sfx cues ({len(cues)} found)", skip_same=True)
    res["cues_synced"] = len(cues)
    return res


# ---------------------------------------------------------------- timeline with separate tracks (2 Dec 2026)
def _tracks_plan(e: Path, cfg: dict, keep_main: bool = False) -> tuple[dict, dict | None]:
    """(info, new timeline) from scenes.json's remotion.audio; timeline None = error/skip in info.
    keep_main (automatic refreshes): the main track stays exactly as it is (Saud's cuts and his own clips); only its
    @render pieces are muted, because the sound now comes from the separate tracks. _save_live then fits it to the
    scenes (realign + follow_scenes). Without keep_main (`cli.py tracks`) the main track is reset to the whole render."""
    import subprocess
    from common import STUDIO
    rem = cfg.get("remotion") or {}
    audio = rem.get("audio")
    if not cfg.get("scenes"):
        return {"ok": False, "no_audio": True, "error": "edit/scenes.json has no scenes yet"}, None
    if not audio:
        return {"ok": False, "no_audio": True,
                "error": "edit/scenes.json remotion.audio is missing: list the voice / music / sfx files the composition "
                "plays (path inside studio/public, gain, start, fadeIn, fadeOut), via checkout/commit, then run tracks again."}, None
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        return {"ok": False, "needs_app": True, "error": "ffmpeg/ffprobe are not installed on this machine"}, None
    fps = float(rem.get("fps") or 30)
    total = round((max(s["to"] for s in cfg["scenes"]) + 1) / fps, 3)
    stems = e / "stems"; stems.mkdir(exist_ok=True)

    def probe(p: Path) -> float:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                           capture_output=True, text=True)
        try:
            return round(float(r.stdout.strip() or 0), 3)
        except ValueError:                                 # "N/A"
            return 0.0
    new_tracks: dict[str, dict] = {}
    names = {"voice": "Voice", "music": "Music", "sfx": "Effects"}
    for i, a in enumerate(audio):
        kind = a.get("kind") if a.get("kind") in names else "sfx"
        src = STUDIO / "public" / a["file"]
        if not src.exists():
            return {"ok": False, "error": f"audio file not found: studio/public/{a['file']}"}, None
        out = stems / f"{kind}{i + 1:02d}.mp3"
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-c:a", "libmp3lame", "-b:a", "192k", str(out)],
                           capture_output=True, text=True)
        if r.returncode:
            return {"ok": False, "error": f"could not convert {a['file']}: {r.stderr[-300:]}"}, None
        sdur = probe(out); start = float(a.get("start") or 0)
        loop = kind == "music" and sdur < total - start
        dur = round(total - start, 3) if loop or kind == "music" else round(min(sdur, total - start), 3)
        tr = new_tracks.setdefault(kind, {"id": f"auto_{kind}", "kind": "audio", "name": names[kind], "auto": True, "clips": []})
        tr["clips"].append({"id": f"{kind}_{i + 1:02d}", "media": "audio", "src": f"edit/stems/{out.name}",
                            "name": a.get("name") or Path(a["file"]).stem, "start": start, "dur": dur, "in": 0,
                            "gain": float(a.get("gain", 1)), "fadeIn": float(a.get("fadeIn", 0)), "fadeOut": float(a.get("fadeOut", 0)),
                            "mute": False, "loop": loop, "srcDur": sdur})
    tl = read(e / "timeline.json") or {"v": 2, "rev": 0, "magnet": True, "tracks": []}
    tl.update(v=2, width=rem.get("width", tl.get("width", 1080)), height=rem.get("height", tl.get("height", 1920)), fps=int(fps))
    dropped = [c.get("src") for t in tl.get("tracks", []) if t.get("main") for c in t.get("clips", []) if c.get("src") != "@render"]
    keep = [t for t in tl.get("tracks", []) if not t.get("main") and not t.get("auto") and not str(t.get("id", "")).startswith("auto_")]
    main = {"id": "main", "kind": "video", "main": True,
            "clips": [{"id": "render_main", "media": "video", "src": "@render", "name": "Video", "start": 0, "dur": total,
                       "in": 0, "srcDur": total, "mute": True}]}
    old_main = next((t for t in tl.get("tracks", []) if t.get("main")), None)
    old_clips = (old_main or {}).get("clips") or []
    if keep_main:
        dropped = []
        main = {**(old_main or {"id": "main", "kind": "video", "main": True}),
                "clips": [{**c, "mute": True} if c.get("src") == "@render" else c for c in old_clips]}
    elif old_clips and all(c.get("src") == "@render" and abs(float(c.get("srcDur") or 0) - total) < 0.05 for c in old_clips):
        # same render length and only @render pieces: keep Saud's cuts/splits on the main track (sound comes from the
        # separate tracks, so the pieces stay muted)
        main = {**old_main, "clips": [{**c, "mute": True} for c in old_clips]}
    overlays = [t for t in keep if t.get("kind") == "video"]
    others = [t for t in keep if t.get("kind") != "video"]
    tl["tracks"] = overlays + [main] + [new_tracks[k] for k in ("voice", "music", "sfx") if k in new_tracks] + others
    return {"ok": True, "total_seconds": total, "tracks": [t.get("name") or t["id"] for t in tl["tracks"]],
            "removed_from_main_track": dropped, "note": "removed main-track files stay in edit/imports; nothing deleted"}, tl


def build_tracks(video: str) -> dict:
    """Make the Studio timeline the editable way (like 031): main track = this video's live Remotion render ("@render",
    shows the frame strip, its own baked sound muted), and SEPARATE tracks for Voice, Music and Effects from the files the
    composition plays. Needs edit/scenes.json -> remotion.audio = [{"kind": "voice"|"music"|"sfx", "file": "<path in
    studio/public>", "gain": 1, "start": 0, "fadeIn": 0, "fadeOut": 0, "name": "..."}]. Keeps Saud's overlay tracks and his
    own audio tracks; replaces only the main track and the tracks this command made before. Undo point first; saved like
    commit, never touching edit/.claude_work."""
    d = _vdir(video); e = d / "edit"
    busy = _busy(e, ["timeline.json"])
    if busy:
        return busy
    base = {n: _hash(e / n) for n in EDIT_FILES}
    info, tl = _tracks_plan(e, read(e / "scenes.json", {}) or {})
    if tl is None:
        info.pop("no_audio", None)
        return info
    res = _save_live(video, d, e, {"timeline.json": tl}, base,
                     "timeline rebuilt: live render (frame strip) + separate Voice / Music / Effects tracks", skip_same=True)
    res.update({k: v for k, v in info.items() if k != "ok"})
    return res


def plan_file(video: str) -> Path | None:
    """studio/public/<slug>/plan.json of this video (None if the video has no plan.json)."""
    from common import STUDIO
    from voice import public_slug
    try:
        slug = public_slug(video)
    except Exception:  # noqa: BLE001
        slug = None
    f = STUDIO / "public" / slug / "plan.json" if slug else None
    return f if f and f.exists() else None


def retime_scenes(cfg: dict, plan: dict) -> tuple[dict, list[str]]:
    """Scene frames follow the voice (7 Dec 2026). A scene with "voice_from": "<clip id>" starts `lead` seconds (its
    "lead", default 0.15) before that sentence; every scene then ends where the next one starts, and the last scene ends
    at plan TOTAL. Without any voice_from only the last scene's end follows TOTAL (so the end is never cut off).
    Returns (new cfg, notes). Raises ValueError when the result would be impossible (a scene with no frames)."""
    cfg = json.loads(json.dumps(cfg))
    scenes = cfg.get("scenes") or []
    if not scenes or not plan.get("TOTAL"):
        return cfg, []
    fps = float((cfg.get("remotion") or {}).get("fps") or 30)
    clips = {c["id"]: c for c in plan.get("clips") or []}
    total_frames = int(math.ceil(float(plan["TOTAL"]) * fps - 1e-6))
    notes: list[str] = []
    anchored = False
    for i, s in enumerate(scenes):
        vf = s.get("voice_from")
        if not vf:
            continue
        if vf not in clips:
            notes.append(f"scene {s.get('id')}: voice_from {vf!r} is not a sentence id in plan.json (left as it was)")
            continue
        anchored = True
        s["from"] = 0 if i == 0 else max(0, int(round((clips[vf]["start"] - float(s.get("lead", 0.15))) * fps)))
    if anchored:
        for i in range(len(scenes) - 1):
            scenes[i]["to"] = scenes[i + 1]["from"] - 1
    scenes[-1]["to"] = total_frames - 1
    bad = [s.get("id") for s in scenes if s.get("to", 0) < s.get("from", 0)]
    if bad:
        raise ValueError(f"scenes {bad} would have no frames with the new voice timing -- check their voice_from ids")
    return cfg, notes


def resync(video: str, note: str = "voice timing changed") -> dict:
    """Bring everything that depends on the voice timing up to date in ONE save (one undo point, none if nothing
    changed): scene frames from plan.json (retime_scenes), the composition's sound-effect cues (CUES/SFX), and the Studio
    tracks with fresh edit/stems copies of the audio. Deferred -- nothing written -- while Claude's open checkout has
    uncommitted edits to scenes.json/timeline.json. "needs_app": True = this machine lacks a tool (ffmpeg, an esbuild
    for this OS); cli.py then asks the app on the Mac to run it."""
    d = _vdir(video); e = d / "edit"
    busy = _busy(e, ["scenes.json", "timeline.json"])
    if busy:
        return {**busy, "notes": ["Studio timeline NOT refreshed: an open checkout has uncommitted changes to "
                                  + ", ".join(busy["uncommitted"]) + ". Commit it, then run cli.py resync."]}
    base = {n: _hash(e / n) for n in EDIT_FILES}
    cfg = read(e / "scenes.json", {}) or {}
    notes: list[str] = []
    new: dict = {}
    needs_app = False
    pf = plan_file(video)
    plan = (read(pf, {}) or {}) if pf else {}
    if plan.get("voice") and cfg.get("scenes"):        # only plans made by voice.py: older videos keep their own scene frames
        try:
            cfg2, n2 = retime_scenes(cfg, plan)
            notes += n2
            if cfg2 != cfg:
                cfg = new["scenes.json"] = cfg2
        except ValueError as ex:
            return {"ok": False, "error": str(ex), "notes": [str(ex)]}
    st, cues, src_file = _read_sfx_cues(d)
    if cues is not None:
        if cfg.get("remotion"):
            cfg = new["scenes.json"] = _with_sfx(cfg, cues, src_file)
        else:
            notes.append("Effects track not refreshed: edit/scenes.json has no remotion section")
    elif not st.get("ok"):
        needs_app = needs_app or bool(st.get("needs_app"))
        notes.append(f"Effects track could not be refreshed: {st.get('error')}")
    info, tl = _tracks_plan(e, cfg, keep_main=True)
    if tl is not None:
        new["timeline.json"] = tl
    elif info.get("needs_app"):
        needs_app = True
        notes.append(f"Studio timeline could not be refreshed: {info.get('error')}")
    elif not info.get("no_audio"):                      # no remotion.audio = an older video without separate tracks: skip quietly
        notes.append(f"Studio timeline could not be refreshed: {info.get('error')}")
    if needs_app:                                       # write nothing half-done: the app on the Mac does the whole step
        return {"ok": False, "needs_app": True, "changed": [], "notes": notes,
                "error": "this machine cannot run every tool for this step: " + "; ".join(notes)}
    if not new:
        return {"ok": not notes, "changed": [], "notes": notes}
    res = _save_live(video, d, e, new, base, f"{note}: scenes, Effects cues and Studio tracks re-synced", skip_same=True)
    if not res.get("ok"):
        notes.append(f"Studio timeline not refreshed: {res.get('error')}")
    res["notes"] = notes
    return res


def refresh_after_render(video: str) -> dict:
    """After a final render (runs in the app on the Mac): the same one-save re-sync as `resync`."""
    return resync(video, "after final render")
