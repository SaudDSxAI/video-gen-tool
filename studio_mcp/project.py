"""Project state for one video (2 Dec 2026): stage, approvals, settings, script versions, research,
snapshots (undo) and safe saves of the edit files. Standard library only. Used by cli.py.

Safe save: Claude never writes edit/scenes.json, edit/map.json or edit/timeline.json directly.
  checkout -> edit the copies in edit/.claude_work/ -> commit
commit refuses if the app (Saud) changed a file that Claude also changed since checkout, takes a snapshot
first, and raises timeline.json's rev so an open Studio tab reloads instead of saving over it."""
import hashlib
import json
import shutil
import time
from pathlib import Path

from common import MEMORY, VIDEOS, read, write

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
        (d / "research.md").write_text(f"# Research: {m.get('title', '')}\n\n| # | Fact used in the script | Source (link) | Checked on |\n|---|---|---|---|\n")
    if not (d / "visual_plan.md").exists():
        (d / "visual_plan.md").write_text(f"# Visual plan: {m.get('title', '')}\n\nPalette:\nFonts:\nStyle:\nCaptions:\n\n| Time / script part | On screen | Motion | Sound |\n|---|---|---|---|\n")
    return m


def rel(d: Path) -> str:
    return str(d.relative_to(VIDEOS.resolve()))


def info(video: str) -> dict:
    d = _vdir(video); m = _meta(d); e = d / "edit"
    scripts = sorted(p.name for p in (d / "script").glob("*.md")) if (d / "script").exists() else []
    snaps = sorted(p.name for p in (e / "history").iterdir() if p.is_dir()) if (e / "history").exists() else []
    tl = read(e / "timeline.json", {}) or {}
    return {"ok": True, "video": rel(d), "title": m.get("title"), "channel": m.get("channel"),
            "stage": m.get("stage", "unknown (old video, run `cli.py init`)"), "approvals": m.get("approvals", {}),
            "settings": m.get("settings", {}),
            "files": {"research": (d / "research.md").exists(), "visual_plan": (d / "visual_plan.md").exists(),
                      "plan": (d / "plan.md").exists(), "scripts": scripts,
                      "approved_script": (d / "script" / "approved.md").exists(),
                      "scenes": (e / "scenes.json").exists(), "timeline_rev": tl.get("rev"),
                      "imports": sorted(p.name for p in (e / "imports").iterdir()) if (e / "imports").exists() else []},
            "renders": {"scenes": read(e / "renders.json", {}), "preview": read(e / "preview_status.json"),
                        "final": read(e / "full_render.json")},
            "versions": [v.get("file") for v in m.get("versions", [])][-5:],
            "snapshots": snaps[-10:], "claude_checkout_open": bool((read(e / ".claude_work" / "base.json", {}) or {}).get("open")),
            "updated": m.get("updated")}


def list_projects(channel: str | None = None) -> dict:
    out = []
    for f in sorted(VIDEOS.glob("*/*/video.json")) + sorted(VIDEOS.glob("*/*/*/video.json")):
        if any(part.startswith("_") for part in f.relative_to(VIDEOS).parts):
            continue
        m = read(f, {}) or {}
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
    n = 1 + max([int(p.stem[1:]) for p in s.glob("v[0-9]*.md") if p.stem[1:].isdigit()] or [0])
    dst = s / f"v{n:02d}.md"; shutil.copyfile(src, dst)
    m = _meta(d)
    if STAGES.index(m.get("stage", "topic")) < STAGES.index("script"):
        m["stage"] = "script"; _save_meta(d, m)
    return {"ok": True, "video": rel(d), "saved": str(dst.relative_to(d)), "version": n}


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
    out = [{"snapshot": p.name, **(read(p / "_snapshot.json", {}) or {})} for p in sorted(h.iterdir()) if p.is_dir()] if h.exists() else []
    return {"ok": True, "video": rel(d), "snapshots": out}


def restore(video: str, sid: str) -> dict:
    d = _vdir(video); e = d / "edit"; src = e / "history" / Path(sid).name
    if not src.is_dir():
        return {"ok": False, "error": f"no snapshot {sid} (cli.py history {rel(d)})"}
    before = snapshot(video, f"automatic, before restoring {sid}")["snapshot"]
    live_rev = int((read(e / "timeline.json", {}) or {}).get("rev") or 0)
    done = []
    for n in EDIT_FILES:
        if (src / n).exists():
            data = read(src / n)
            if n == "timeline.json" and isinstance(data, dict):
                data["rev"] = live_rev + 1        # open Studio tabs get 409 and reload, never save over this
            write(e / n, data); done.append(f"edit/{n}")
    for n in ("research.md", "visual_plan.md", "plan.md"):
        if (src / n).exists():
            shutil.copyfile(src / n, d / n); done.append(n)
    if (src / "script").exists():
        for f in (src / "script").iterdir():
            shutil.copyfile(f, d / "script" / f.name)
        done.append("script/")
    m_old = read(src / "video.json", {}) or {}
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


# ---------------------------------------------------------------- safe save of edit files
def checkout(video: str) -> dict:
    d = _vdir(video); e = d / "edit"; w = e / ".claude_work"
    w.mkdir(parents=True, exist_ok=True)               # the Mac folder does not allow deletes: reuse, overwrite in place
    base = {"at": _now(), "t": time.time(), "open": True, "files": {}, "present": []}
    for n in EDIT_FILES:
        if (e / n).exists():
            shutil.copyfile(e / n, w / n); base["present"].append(n)
        base["files"][n] = _hash(e / n)
    base["timeline_rev"] = (read(e / "timeline.json", {}) or {}).get("rev")
    write(w / "base.json", base)
    return {"ok": True, "video": rel(d), "edit_these": {n: str((w / n).relative_to(VIDEOS.resolve().parent)) for n in EDIT_FILES},
            "then": f"python3 studio_mcp/cli.py commit \"{rel(d)}\" \"<what changed>\""}


def commit(video: str, note: str) -> dict:
    d = _vdir(video); e = d / "edit"; w = e / ".claude_work"
    base = read(w / "base.json")
    if not base or not base.get("open", True) or "present" not in base:
        return {"ok": False, "error": "no checkout open. Run cli.py checkout first."}
    changed = [n for n in EDIT_FILES if (w / n).exists() and _hash(w / n) != base["files"].get(n)
               and (n in base["present"] or (w / n).stat().st_mtime > base.get("t", 0))]
    if not changed:
        write(w / "base.json", {**base, "open": False})
        return {"ok": True, "video": rel(d), "changed": [], "note": "nothing changed"}
    clash = [n for n in changed if _hash(e / n) != base["files"].get(n) and n != "map.json"]
    if clash:
        return {"ok": False, "video": rel(d), "error": "Saud changed these in the app after your checkout: "
                + ", ".join(clash) + ". Nothing was saved. Run checkout again and redo your change on the new version.",
                "conflict": clash}
    for n in changed:
        try:
            json.loads((w / n).read_text())
        except Exception as ex:  # noqa: BLE001
            return {"ok": False, "error": f"{n} in .claude_work is not valid JSON ({ex}). Nothing was saved."}
    report = None
    to_render = []
    if "scenes.json" in changed:                          # only scenes that are new or different need a render
        before = {s.get("id"): s for s in (read(e / "scenes.json", {}) or {}).get("scenes", [])}
        to_render = [s.get("id") for s in (read(w / "scenes.json", {}) or {}).get("scenes", []) if before.get(s.get("id")) != s]
    if "scenes.json" in changed:                          # keep Saud's clips with their scenes
        src_tl = w / "timeline.json" if "timeline.json" in changed else e / "timeline.json"
        tl = read(src_tl)
        if isinstance(tl, dict) and tl.get("v") == 2:
            tl, report = realign(read(e / "scenes.json", {}) or {}, read(w / "scenes.json", {}) or {}, tl)
            if report["moved"] or report.get("not_moved"):
                write(w / "timeline.json", tl)
                if "timeline.json" not in changed:
                    changed.append("timeline.json")
    snap = snapshot(video, f"before: {note}")["snapshot"]
    for n in changed:
        data = read(w / n)
        if n == "timeline.json":
            data["rev"] = int((read(e / n, {}) or {}).get("rev") or 0) + 1
        if n == "map.json":                                  # keep "latest changes" lines added meanwhile
            live = read(e / n, {}) or {}
            if live.get("changes"):
                data["changes"] = live["changes"]
        write(e / n, data)
    write(w / "base.json", {**base, "open": False})       # closed (files stay; the Mac folder does not allow deletes)
    return {"ok": True, "video": rel(d), "changed": changed, "undo_with": snap, "clips_moved_with_scenes": report,
            "scenes_to_render": to_render,
            "next": "render scenes_to_render plus any scene whose Remotion code you changed (cli.py render), then cli.py change"}


# ---------------------------------------------------------------- auto SFX-track sync (4 Dec 2026)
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
    Call before build_tracks() so the Effects track it builds reflects this. Safe to call any time;
    changes only scenes.json's sfx entries via the normal checkout/commit, never scenes directly."""
    import re
    import subprocess
    import tempfile
    from common import STUDIO

    d = _vdir(video)
    manifest = read(d / "video.json", {}) or {}
    comp = (manifest.get("remotion") or {}).get("composition")
    if not comp:
        return {"ok": True, "skipped": "no remotion.composition in video.json"}

    root = (STUDIO / "src" / "Root.tsx").read_text(encoding="utf-8")
    m = re.search(r'id="' + re.escape(comp) + r'"[^>]*component=\{(\w+)\}', root)
    if not m:
        return {"ok": True, "skipped": f"composition {comp!r} not found in src/Root.tsx"}
    component = m.group(1)
    m2 = re.search(r'import\s*\{[^}]*\b' + re.escape(component) + r'\b[^}]*\}\s*from\s*"([^"]+)"', root)
    if not m2:
        return {"ok": True, "skipped": f"no import for component {component!r} in src/Root.tsx"}
    module_path = m2.group(1)  # e.g. "./dt_reg6/Main" -- relative to studio/src, same as Root.tsx uses

    src_file = (STUDIO / "src" / (module_path[2:] if module_path.startswith("./") else module_path))
    for ext in (".tsx", ".ts"):
        if src_file.with_suffix(ext).exists():
            src_file = src_file.with_suffix(ext)
            break
    if not src_file.exists():
        return {"ok": True, "skipped": f"composition source file not found: {module_path}"}
    text = src_file.read_text(encoding="utf-8")
    if not (re.search(r"\bCUES\b", text) and re.search(r"\bSFX\b", text) and "export" in text
            and re.search(r"export\s*\{[^}]*\bCUES\b[^}]*\bSFX\b|export\s*\{[^}]*\bSFX\b[^}]*\bCUES\b", text)):
        return {"ok": True, "skipped": "composition does not export CUES and SFX -- no baked-in sfx cues to sync"}

    esbuild = STUDIO / "node_modules" / ".bin" / "esbuild"
    if not esbuild.exists():
        return {"ok": False, "error": "studio/node_modules/.bin/esbuild not found -- run npm install in studio/"}

    with tempfile.TemporaryDirectory() as tmp:
        probe = STUDIO / "src" / "_sfx_probe_tmp.ts"   # lives beside Root.tsx so the import path matches exactly
        bundle = Path(tmp) / "bundle.cjs"
        probe.write_text(
            f'import {{ CUES, SFX }} from "{module_path}";\n'
            'process.stdout.write(JSON.stringify(CUES.map((c: any, i: number) => {\n'
            '  const [file, vol, off] = (SFX as any)[c.k];\n'
            '  return { i, t: c.t, k: c.k, file, vol, off };\n'
            '})));\n',
            encoding="utf-8")
        try:
            r = subprocess.run([str(esbuild), str(probe), "--bundle", "--platform=node", "--format=cjs",
                                f"--outfile={bundle}"], cwd=STUDIO, capture_output=True, text=True, timeout=120)
            if r.returncode:
                return {"ok": False, "error": f"could not bundle {module_path} to read its cues: {r.stderr[-500:]}"}
            rn = subprocess.run(["node", str(bundle)], capture_output=True, text=True, timeout=60)
            if rn.returncode:
                return {"ok": False, "error": f"could not run {module_path}'s cue list: {rn.stderr[-500:]}"}
            cues = json.loads(rn.stdout)
        finally:
            try:
                probe.unlink(missing_ok=True)
            except OSError:
                pass  # harmless leftover scratch file; next run overwrites it anyway

    co = checkout(video)
    w = d / "edit" / ".claude_work"
    cfg = read(w / "scenes.json", {}) or {}
    if not cfg.get("remotion"):
        write(w / "base.json", {**read(w / "base.json", {}), "open": False})
        return {"ok": False, "error": "edit/scenes.json has no remotion section yet"}
    audio = [a for a in (cfg["remotion"].get("audio") or []) if a.get("kind") != "sfx"]
    comp_dir = module_path.rsplit("/", 1)[0].lstrip("./").lstrip("/") or Path(module_path).parent.name
    sfx_dir = src_file.parent.name  # the composition's own folder name under studio/public, e.g. "dt_reg6"
    for c in cues:
        start = round(max(0.0, c["t"] - c["off"]), 3)
        audio.append({"kind": "sfx", "file": f"{sfx_dir}/sfx/{c['file']}", "start": start,
                      "gain": round(c["vol"], 4), "name": f"{c['k']} {c['i'] + 1}"})
    cfg["remotion"]["audio"] = audio
    write(w / "scenes.json", cfg)
    res = commit(video, f"sync Effects track with {comp}'s current sfx cues ({len(cues)} found)")
    res["cues_synced"] = len(cues)
    return res


# ---------------------------------------------------------------- timeline with separate tracks (2 Dec 2026)
def build_tracks(video: str) -> dict:
    """Make the Studio timeline the editable way (like 031): main track = this video's live Remotion render ("@render",
    shows the frame strip, its own baked sound muted), and SEPARATE tracks for Voice, Music and Effects from the files the
    composition plays. Needs edit/scenes.json -> remotion.audio = [{"kind": "voice"|"music"|"sfx", "file": "<path in
    studio/public>", "gain": 1, "start": 0, "fadeIn": 0, "fadeOut": 0, "name": "..."}]. Keeps Saud's overlay tracks and his
    own audio tracks; replaces only the main track and the tracks this command made before. Undo point first (commit)."""
    import subprocess
    from common import STUDIO
    d = _vdir(video); e = d / "edit"
    cfg = read(e / "scenes.json", {}) or {}
    rem = cfg.get("remotion") or {}
    audio = rem.get("audio")
    if not cfg.get("scenes"):
        return {"ok": False, "error": "edit/scenes.json has no scenes yet"}
    if not audio:
        return {"ok": False, "error": "edit/scenes.json remotion.audio is missing: list the voice / music / sfx files the composition "
                "plays (path inside studio/public, gain, start, fadeIn, fadeOut), via checkout/commit, then run tracks again."}
    fps = float(rem.get("fps") or 30)
    total = round((max(s["to"] for s in cfg["scenes"]) + 1) / fps, 3)
    stems = e / "stems"; stems.mkdir(exist_ok=True)

    def probe(p: Path) -> float:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                           capture_output=True, text=True)
        return round(float(r.stdout.strip() or 0), 3)
    new_tracks: dict[str, dict] = {}
    names = {"voice": "Voice", "music": "Music", "sfx": "Effects"}
    for i, a in enumerate(audio):
        kind = a.get("kind") if a.get("kind") in names else "sfx"
        src = STUDIO / "public" / a["file"]
        if not src.exists():
            return {"ok": False, "error": f"audio file not found: studio/public/{a['file']}"}
        out = stems / f"{kind}{i + 1:02d}.mp3"
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-c:a", "libmp3lame", "-b:a", "192k", str(out)],
                           capture_output=True, text=True)
        if r.returncode:
            return {"ok": False, "error": f"could not convert {a['file']}: {r.stderr[-300:]}"}
        sdur = probe(out); start = float(a.get("start") or 0)
        loop = kind == "music" and sdur < total - start
        dur = round(total - start, 3) if loop or kind == "music" else round(min(sdur, total - start), 3)
        tr = new_tracks.setdefault(kind, {"id": f"auto_{kind}", "kind": "audio", "name": names[kind], "auto": True, "clips": []})
        tr["clips"].append({"id": f"{kind}_{i + 1:02d}", "media": "audio", "src": f"edit/stems/{out.name}",
                            "name": a.get("name") or Path(a["file"]).stem, "start": start, "dur": dur, "in": 0,
                            "gain": float(a.get("gain", 1)), "fadeIn": float(a.get("fadeIn", 0)), "fadeOut": float(a.get("fadeOut", 0)),
                            "mute": False, "loop": loop, "srcDur": sdur})
    co = checkout(video)
    w = e / ".claude_work"
    tl = read(w / "timeline.json") or {"v": 2, "rev": 0, "magnet": True, "tracks": []}
    tl.update(v=2, width=rem.get("width", tl.get("width", 1080)), height=rem.get("height", tl.get("height", 1920)), fps=int(fps))
    dropped = [c.get("src") for t in tl.get("tracks", []) if t.get("main") for c in t.get("clips", []) if c.get("src") != "@render"]
    keep = [t for t in tl.get("tracks", []) if not t.get("main") and not t.get("auto") and not str(t.get("id", "")).startswith("auto_")]
    main = {"id": "main", "kind": "video", "main": True,
            "clips": [{"id": "render_main", "media": "video", "src": "@render", "name": "Video", "start": 0, "dur": total,
                       "in": 0, "srcDur": total, "mute": True}]}
    overlays = [t for t in keep if t.get("kind") == "video"]
    others = [t for t in keep if t.get("kind") != "video"]
    tl["tracks"] = overlays + [main] + [new_tracks[k] for k in ("voice", "music", "sfx") if k in new_tracks] + others
    write(w / "timeline.json", tl)
    res = commit(video, "timeline rebuilt: live render (frame strip) + separate Voice / Music / Effects tracks")
    res.update(total_seconds=total, tracks=[t.get("name") or t["id"] for t in tl["tracks"]],
               removed_from_main_track=dropped, note="removed main-track files stay in edit/imports; nothing deleted")
    return res
