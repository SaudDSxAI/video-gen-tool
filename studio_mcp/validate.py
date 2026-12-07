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
            text = f.read_text(encoding="utf-8")
        except OSError:
            continue
        for m in re.finditer(r"""import\s+(\w+)\s+from\s+["'][^"']*""" + re.escape(plan_rel) + r"""["']""", text):
            var = re.escape(m.group(1))
            body = re.sub(r"^\s*import\b[^\n]*$", "", text, flags=re.M)  # the import line's own path ("plan.json") is not a key
            for k in re.finditer(r"\(?\b" + var + r"\b(?:\s+as\s+\w+)?\)?\s*(?:\.\s*(\w+)|\[\s*[\"'](\w+)[\"']\s*\])", body):
                keys.add(k.group(1) or k.group(2))
    return keys - {"default"}


def _used_files(main: Path, depth: int = 3) -> list[Path]:
    """The composition's main file plus the files it imports with relative paths (a few levels deep). Old backup files
    lying in the same folder are NOT included, so they can never block a render."""
    seen: list[Path] = []
    todo = [(main.resolve(), 0)]
    while todo:
        f, lvl = todo.pop()
        if f in seen or not f.exists():
            continue
        seen.append(f)
        if lvl >= depth:
            continue
        try:
            text = f.read_text(encoding="utf-8")
        except OSError:
            continue
        for m in re.finditer(r"""(?:import|from)\s+(?:[^"';]*?\s+from\s+)?["'](\.{1,2}/[^"']+)["']""", text):
            base = (f.parent / m.group(1))
            for cand in (base, base.with_suffix(".tsx"), base.with_suffix(".ts"), base / "index.tsx", base / "index.ts"):
                if cand.is_file() and cand.suffix in (".ts", ".tsx"):
                    todo.append((cand.resolve(), lvl + 1))
                    break
    return seen


def _wav_seconds(p: Path) -> float | None:
    try:
        with wave.open(str(p), "rb") as w:
            return w.getnframes() / float(w.getframerate())
    except (OSError, wave.Error, EOFError):
        return None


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

    # the composition's own files: plan.json keys it reads, files it loads with staticFile("...")
    comp = (m.get("remotion") or {}).get("composition") or rem.get("comp")
    src_files: list[Path] = []
    if comp:
        try:
            from project import composition_source
            f = composition_source(comp)
        except Exception:  # noqa: BLE001
            f = None
        if f:
            src_files = _used_files(f)
    missing = []
    for f in src_files:
        try:
            text = f.read_text(encoding="utf-8")
        except OSError:
            continue
        for rel in _STATIC.findall(text):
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
