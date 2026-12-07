"""Checks before any render (7 Dec 2026): find the problems that used to stop a render half-way with a cryptic Remotion
error, and say them in plain words BEFORE anything is queued or rendered.

  python3 studio_mcp/cli.py check <video> [--final]

check(video, final) -> {"ok": bool, "errors": [...], "warnings": [...]}. Errors block the render; warnings do not.
Used by cli.py render/final (nothing is queued when there are errors) and by render_runner.py (the app writes the same
errors into the render's status, so the Studio page shows them)."""
import json
import math
import re
import wave
from pathlib import Path

from common import STUDIO, UnreadableFile, read, video_dir

_STATIC = re.compile(r"""staticFile\(\s*["']([^"'$`]+)["']\s*\)""")


def _plan_keys_used(files: list[Path], plan_rel: str) -> set[str]:
    """Top-level plan.json keys the composition reads (plan.TOTAL, (plan as any).clips, plan["voice_end"])."""
    keys: set[str] = set()
    for f in files:
        try:
            text = _strip_comments(f.read_text(encoding="utf-8"))   # "// length = plan.json TOTAL" is not code
        except (OSError, UnicodeDecodeError):
            continue
        for m in re.finditer(r"""import\s+(\w+)\s+from\s+["'][^"']*""" + re.escape(plan_rel) + r"""["']""", text):
            var = re.escape(m.group(1))
            body = re.sub(r"^\s*import\b[^\n]*$", "", text, flags=re.M)  # the import line's own path ("plan.json") is not a key
            # (?<![/.\w-]): "public/x/plan.json" in a string is a path, not the variable
            for k in re.finditer(r"(?<![/.\w-])\(?\b" + var + r"\b(?:\s+as\s+\w+)?\)?\s*(?:\.\s*(\w+)|\[\s*[\"'](\w+)[\"']\s*\])", body):
                keys.add(k.group(1) or k.group(2))
    return keys - {"default"}


_IMPORT = re.compile(r"""(?:\bimport\s+(?:type\s+)?(?:[^"';]*?\s+from\s+)?|\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*)["']([^"'$`]+)["']""")
_CSS_URL = re.compile(r"""url\(\s*["']?([^"')]+)["']?\s*\)""")
_CODE = (".tsx", ".ts", ".jsx", ".js", ".mjs")


def _strip_comments(text: str) -> str:
    """Commented-out imports must not count (/* ... */ blocks and whole // lines; "https://" inside strings stays)."""
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.S)
    text = re.sub(r"(?m)^\s*//.*$", "", text)
    return re.sub(r"(?m)[ \t]+//[^\n]*$", "", text)     # "x = 1;  // note" (a // after a space; "https://" stays)


def _resolve(base: Path) -> Path | None:
    """What a relative import points at: the file itself (an image, font, json...), or code with its extension left off."""
    if base.is_file():
        return base
    for ext in _CODE:
        if base.with_name(base.name + ext).is_file():
            return base.with_name(base.name + ext)
    for ext in _CODE:
        if (base / f"index{ext}").is_file():
            return base / f"index{ext}"
    return None


def import_graph(mains: list[Path], depth: int = 6, limit: int = 400) -> dict:
    """Follow the composition's imports from its entry/main file (audit D3): every code file it really uses, every
    relative import that points at nothing (a font, image, sound, json or code file that is not there), every package
    that is not installed in studio/node_modules, and url(...) files of imported CSS. Old backup files lying in the
    same folder are NOT included, so they can never block a render."""
    seen: list[Path] = []
    missing: list[str] = []
    packages: set[str] = set()
    todo = [(m.resolve(), 0) for m in mains if m and m.exists()]
    while todo and len(seen) < limit:
        f, lvl = todo.pop()
        if f in seen:
            continue
        seen.append(f)
        try:
            text = _strip_comments(f.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError):
            continue
        refs = _CSS_URL.findall(text) if f.suffix == ".css" else _IMPORT.findall(text)
        for ref in refs:
            ref = ref.strip()
            if f.suffix == ".css":
                if ref.startswith(("data:", "http:", "https:", "/", "#")):
                    continue
                ref = ref if ref.startswith(".") else "./" + ref
            if ref.startswith("."):
                hit = _resolve(f.parent / ref.split("?")[0])
                if hit is None:
                    try:
                        shown = (f.parent / ref).resolve().relative_to(STUDIO.resolve()).as_posix()
                    except ValueError:
                        shown = ref
                    where = f.relative_to(STUDIO.resolve()).as_posix() if STUDIO.resolve() in f.parents else f.name
                    item = f"studio/{shown} (imported by {where})"
                    if item not in missing:
                        missing.append(item)
                elif lvl < depth and (hit.suffix in _CODE or hit.suffix == ".css"):
                    todo.append((hit.resolve(), lvl + 1))
            elif f.suffix != ".css" and not ref.startswith(("node:", "/")):
                parts = ref.split("/")
                packages.add("/".join(parts[:2]) if ref.startswith("@") else parts[0])
    not_installed = sorted(p for p in packages if not (STUDIO / "node_modules" / p / "package.json").exists())
    return {"files": seen, "missing": missing, "packages_missing": not_installed}


def _used_files(main: Path, depth: int = 3) -> list[Path]:
    """The composition's main file plus the code files it imports (kept for older callers)."""
    return [f for f in import_graph([main], depth)["files"] if f.suffix in _CODE]


def _wav_seconds(p: Path) -> float | None:
    try:
        with wave.open(str(p), "rb") as w:
            return w.getnframes() / float(w.getframerate())
    except (OSError, wave.Error, EOFError):
        return None


DISK_STOP_GB, DISK_WARN_GB = 3.0, 8.0


def disk_problem(stop_gb: float = DISK_STOP_GB, warn_gb: float = DISK_WARN_GB) -> tuple[str | None, str | None]:
    """Audit G3: (error, warning) about free disk space where the videos are. A render writes thousands of frames plus
    the video; running out half way gave a confusing error minutes in. Error under stop_gb, warning under warn_gb."""
    import shutil
    try:
        free = shutil.disk_usage(STUDIO.parent).free / 1e9
    except OSError:
        return None, None
    if free < stop_gb:
        return (f"only {free:.1f} GB free on this disk: a render needs at least {stop_gb:g} GB (frames + the video). "
                "Free some space (empty the Trash, move old renders), then render again."), None
    if free < warn_gb:
        return None, f"only {free:.1f} GB free on this disk: a long render may run out of space."
    return None, None


def check_plan(plan: dict, fps: float, scenes: list[dict], keys_used: set[str], voice_wav: Path | None) -> tuple[list[str], list[str]]:
    """Pure check of one plan.json against the scenes and the keys the composition reads (tested)."""
    errors, warnings = [], []
    for k in sorted(keys_used):
        if k not in plan:
            errors.append(f"plan.json has no \"{k}\", but the composition reads it. Rebuild it with cli.py voice, or add it.")
    total = plan.get("TOTAL")
    if "TOTAL" in plan or "TOTAL" in keys_used:
        if not isinstance(total, (int, float)) or isinstance(total, bool) or total <= 0:
            errors.append(f"plan.json TOTAL must be the video length in seconds (a number above 0); it is {total!r}.")
            total = None
    ve = plan.get("voice_end")
    if total and isinstance(ve, (int, float)) and ve > total + 1e-3:
        errors.append(f"plan.json voice_end ({ve:.2f} s) is after TOTAL ({total:.2f} s): the end of the voice would be cut off.")
    clips = plan.get("clips")
    if isinstance(clips, list):
        prev = -1.0
        for c in clips:
            if not isinstance(c, dict) or not {"id", "start", "dur"} <= set(c):
                errors.append(f"plan.json clips: every clip needs id, start and dur (bad entry: {str(c)[:80]})")
                break
            if c["start"] < prev - 1e-3:
                warnings.append(f"plan.json clip {c['id']} starts before the clip before it ends (overlap)")
            prev = c["start"] + c["dur"]
        if total and clips and prev > total + 1e-3:
            errors.append(f"the last voice clip ends at {prev:.2f} s, after TOTAL ({total:.2f} s): the end would be cut off.")
    if voice_wav is not None and total:
        secs = _wav_seconds(voice_wav)
        if secs is not None and secs > total + 0.05:
            errors.append(f"voice.wav is {secs:.2f} s long but the video (TOTAL) is {total:.2f} s: the end of the voice would be cut. "
                          "Rebuild with cli.py voice (it sets TOTAL from the voice).")
    if total and scenes:
        frames = int(math.ceil(total * fps - 1e-6))
        last = max((s.get("to", 0) for s in scenes), default=0)
        if last > frames - 1:
            errors.append(f"the last scene ends at frame {last}, but the video has only {frames} frames (TOTAL {total:.2f} s x {fps:g} fps). "
                          "Run cli.py resync (or fix edit/scenes.json via checkout/commit).")
        elif last < frames - 1 - fps * 0.5:
            warnings.append(f"the scenes end at frame {last} but the video runs to frame {frames - 1}: the last "
                            f"{(frames - 1 - last) / fps:.1f} s are in no scene. Run cli.py resync.")
    return errors, warnings


def check_scenes(scenes: list[dict]) -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    seen = set()
    for s in scenes:
        sid = s.get("id")
        if not sid:
            errors.append(f"a scene in edit/scenes.json has no id: {str(s)[:80]}")
            continue
        if sid in seen:
            errors.append(f"two scenes are called {sid}")
        seen.add(sid)
        a, b = s.get("from"), s.get("to")
        if not isinstance(a, int) or not isinstance(b, int) or isinstance(a, bool) or isinstance(b, bool):
            errors.append(f"scene {sid}: from/to must be whole frame numbers (from={a!r}, to={b!r})")
        elif a < 0 or b < a:
            errors.append(f"scene {sid}: frames {a}..{b} are not a valid range")
    # only scenes that passed the checks above (an id-less scene is already an error; it used to crash this part)
    ordered = sorted((s for s in scenes if s.get("id") and isinstance(s.get("from"), int) and isinstance(s.get("to"), int)),
                     key=lambda s: s["from"])
    for x, y in zip(ordered, ordered[1:]):
        if y["from"] <= x["to"]:
            warnings.append(f"scenes {x['id']} and {y['id']} overlap (frames {y['from']}..{x['to']})")
        elif y["from"] > x["to"] + 1:
            warnings.append(f"frames {x['to'] + 1}..{y['from'] - 1} (between {x['id']} and {y['id']}) are in no scene")
    return errors, warnings


def check(video: str, final: bool = False, scene_ids: list[str] | None = None) -> dict:
    errors: list[str] = []
    warnings: list[str] = []
    try:
        d = video_dir(video)
    except ValueError as ex:
        return {"ok": False, "errors": [str(ex)], "warnings": []}
    try:
        m = read(d / "video.json", {}) or {}
        cfg = read(d / "edit" / "scenes.json", {}) or {}
    except UnreadableFile as ex:
        return {"ok": False, "errors": [str(ex)], "warnings": []}
    rem = cfg.get("remotion") or {}
    scenes = cfg.get("scenes") or []
    fps = float(rem.get("fps") or 30)
    de, dw = disk_problem()
    if de:
        errors.append(de)
    if dw:
        warnings.append(dw)
    if final:
        if not (d / "render.sh").exists():
            errors.append("this video has no render.sh, so the final render cannot run. Make it with "
                          "`python3 studio_mcp/cli.py render-sh <video> --entry src/<x>_entry.ts --comp <Id>` "
                          "(made by itself once edit/scenes.json names the composition).")
    else:
        if not scenes:
            errors.append("edit/scenes.json has no scenes yet (write them via cli.py checkout / commit).")
        if not rem.get("entry") or not rem.get("comp"):
            errors.append("edit/scenes.json has no remotion entry/comp, so scenes cannot be rendered.")
        elif not (STUDIO / rem["entry"]).exists():
            errors.append(f"the Remotion entry file studio/{rem['entry']} does not exist.")
        known = {s.get("id") for s in scenes}
        for sid in scene_ids or []:
            if sid not in known:
                errors.append(f"there is no scene called {sid} in edit/scenes.json (scenes: {', '.join(sorted(map(str, known)))})")
    e2, w2 = check_scenes(scenes)
    errors += e2; warnings += w2
    if scenes and rem and not rem.get("audio"):
        warnings.append("edit/scenes.json has no remotion.audio: the Studio shows the video with its sound baked in, "
                        "without separate Voice / Music / Effects tracks. List the sound files the composition plays "
                        "(kind voice|music|sfx, file in studio/public, gain, start) via checkout / commit.")
    for i, a in enumerate(rem.get("audio") or []):
        f = a.get("file") if isinstance(a, dict) else None
        if not f:
            errors.append(f"edit/scenes.json remotion.audio entry {i + 1} has no \"file\".")
        elif not (STUDIO / "public" / f).exists():
            errors.append(f"edit/scenes.json remotion.audio lists studio/public/{f}, but that file does not exist.")

    # the composition's own files (audit D3: found BEFORE the render, not minutes into it): everything its entry and
    # main file import -- code, fonts, images, sounds, json, css url(...) -- the packages they need, the files they load
    # with staticFile("..."), and the plan.json keys they read
    comp = (m.get("remotion") or {}).get("composition") or rem.get("comp")
    mains: list[Path] = []
    entry = rem.get("entry") or (m.get("remotion") or {}).get("entry")
    if entry and (STUDIO / entry).is_file():
        mains.append(STUDIO / entry)
    if comp:
        try:
            from project import composition_source
            f = composition_source(comp)
        except Exception as ex:  # noqa: BLE001 -- the entry's own imports are still followed; say why the rest was not
            warnings.append(f"could not find composition {comp} in studio/src/Root.tsx ({type(ex).__name__}: {ex}); "
                            "only the entry file's imports were checked")
            f = None
        if f:
            mains.append(f)
    graph = import_graph(mains)
    src_files = [f for f in graph["files"] if f.suffix in _CODE]
    for item in graph["missing"][:15]:
        errors.append(f"the composition imports {item}, but that file does not exist.")
    if len(graph["missing"]) > 15:
        errors.append(f"... and {len(graph['missing']) - 15} more missing imports.")
    for p in graph["packages_missing"]:
        errors.append(f"the composition uses the package \"{p}\", but it is not installed in studio/node_modules "
                      "(run npm install in studio/).")
    missing = []
    for f in src_files:
        try:
            text = _strip_comments(f.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError):
            continue
        for rel in _STATIC.findall(text):
            rel = rel.lstrip("/")
            if not (STUDIO / "public" / rel).exists() and rel not in missing:
                missing.append(rel)
    for rel in missing[:15]:
        errors.append(f"the composition loads studio/public/{rel}, but that file does not exist.")
    if len(missing) > 15:
        errors.append(f"... and {len(missing) - 15} more missing files.")

    from voice import public_slug
    try:
        slug = public_slug(video)
    except Exception:  # noqa: BLE001
        slug = None
    if slug:
        pf = STUDIO / "public" / slug / "plan.json"
        if pf.exists():
            try:
                plan = json.loads(pf.read_text(encoding="utf-8-sig"))
            except ValueError as ex:
                errors.append(f"studio/public/{slug}/plan.json is not valid JSON ({ex}).")
                plan = None
            if isinstance(plan, dict):
                keys = _plan_keys_used(src_files, f"public/{slug}/plan.json")
                vw = STUDIO / "public" / slug / "voice.wav"
                e3, w3 = check_plan(plan, fps, scenes, keys, vw if vw.exists() else None)
                errors += e3; warnings += w3
        elif any(f"public/{slug}/plan.json" in p.read_text(encoding="utf-8", errors="replace") for p in src_files):
            errors.append(f"the composition imports studio/public/{slug}/plan.json, but it does not exist. Make it with cli.py voice.")
    return {"ok": not errors, "errors": errors, "warnings": warnings}
