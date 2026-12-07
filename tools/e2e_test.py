"""The end-to-end test (audit item 5, 7 Dec 2026): ONE command that makes a real small video through the real app and
fails loudly when any step does not work.

  python3 tools/e2e_test.py                 # the app must be running (./start.sh)
  python3 tools/e2e_test.py --real-voice    # use ElevenLabs + Whisper for the voice (needs the keys in backend/.env)
  python3 tools/e2e_test.py --cleanup       # when everything passed, move the test video to videos/_deleted/ (the app's
                                            # own Delete: nothing is destroyed)

Steps (each one is checked; the first one that fails stops the test with exit code 1 and says why):
  1. the app is running (backend answers, its loops wrote a health report in the last 90 s), ffmpeg, Remotion
  2. new video        cli.py new "E2E test <time>" --channel General
  3. script           cli.py script + approve (tests/e2e/script.md)
  4. voice            cli.py voice --public e2e_test. Without --real-voice the four sentence recordings in
                      tests/e2e/voice/ stand in for the ElevenLabs answer (no key needed); everything after that
                      (silence trim, gaps, voice.wav, plan.json, re-sync) is the real voice step.
  5. scenes           cli.py checkout -> tests/e2e/scenes.json -> cli.py commit (render.sh is made, the scenes follow the
                      voice, the Voice track is made, the scenes are queued)
  6. scene renders    the app renders both scenes (Remotion) and joins the preview
  7. Studio           the Studio's state for the video: scenes with clips, the main track and the Voice track, a preview
  8. export           the Studio's Export button (POST /edit/final), the app builds and files the next version
  9. the file         the newest version and its upload copy: right length, size, sound, not black, decodes to the end,
                      fast start, a poster, served by the app (/video-files), listed in the app, no FAIL in check
Prints PASS or FAILED (with the step and the reason). Exit code 0 only when every step passed."""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "e2e"
CLI = ROOT / "studio_mcp" / "cli.py"
API = os.environ.get("VGP_API", "http://127.0.0.1:8010")
PUBLIC = "e2e_test"
QUEUE = ROOT / "edit_queue"

_spec = importlib.util.spec_from_file_location("video_library", ROOT / "backend" / "app" / "services" / "video_library.py")
lib = importlib.util.module_from_spec(_spec)
sys.modules.setdefault("video_library", lib)
_spec.loader.exec_module(lib)  # type: ignore[union-attr]


class Failed(Exception):
    pass


T0 = time.time()


def say(msg: str) -> None:
    print(f"[{time.time() - T0:6.1f}s] {msg}", flush=True)


def ok(msg: str) -> None:
    say(f"ok    {msg}")


def need(cond, msg: str) -> None:
    if not cond:
        raise Failed(msg)


def cli(*args: str, timeout: float = 1800) -> dict:
    """Run studio_mcp/cli.py like Claude does; its JSON answer. A non-JSON answer or a crash fails the test."""
    r = subprocess.run([sys.executable, str(CLI), *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=timeout, env={**os.environ, "PYTHONUTF8": "1"})
    try:
        return json.loads(r.stdout)
    except ValueError:
        raise Failed(f"cli.py {args[0]} did not answer with JSON (exit {r.returncode}):\n{r.stdout[-1500:]}\n{r.stderr[-1500:]}")


def http(method: str, path: str, body: dict | None = None, headers: dict | None = None, raw: bool = False):
    req = urllib.request.Request(API + path, method=method, headers={**(headers or {}), "Content-Type": "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
            return (r.status, data) if raw else json.loads(data or b"null")
    except urllib.error.HTTPError as ex:
        raise Failed(f"{method} {path} -> HTTP {ex.code}: {ex.read()[:500].decode(errors='replace')}")
    except (urllib.error.URLError, OSError) as ex:
        raise Failed(f"{method} {path} -> the backend did not answer ({ex}). Is the app running (./start.sh)?")


def read_json(f: Path, default=None):
    try:
        return json.loads(f.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        return default


def wait_for(what: str, fn, timeout: float, every: float = 3.0):
    """Polls fn() until it returns something truthy; fn raises Failed for a hard failure."""
    end, last = time.time() + timeout, ""
    while time.time() < end:
        res = fn()
        if res:
            return res
        time.sleep(every)
    raise Failed(f"{what}: not finished after {int(timeout)} s")


# ---------------------------------------------------------------- the steps
def s1_app() -> None:
    need(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg / ffprobe are not installed (brew install ffmpeg)")
    need((ROOT / "studio" / "node_modules" / "remotion").exists(), "Remotion is not installed: run npm install in studio/")
    http("GET", "/video-folders/stamp")
    h = read_json(QUEUE / "_app_health.json", {}) or {}
    need(time.time() - (h.get("at") or 0) < 90, "the app's health report is older than 90 s: its background loops are not "
                                                 "running (start the app with ./start.sh, not only the backend)")
    ok(f"the app is running ({API}); ffmpeg and Remotion are here")


def s2_new() -> tuple[str, Path]:
    title = f"E2E test {time.strftime('%Y-%m-%d %H%M%S')}"
    r = cli("new", title, "--channel", "General")
    need(r.get("ok"), f"cli.py new failed: {r.get('error')}")
    rel = r["video"]
    d = lib.videos_root() / rel
    need((d / "video.json").is_file(), f"cli.py new said {rel} but there is no video.json there")
    # the app lists it (the Home page / All videos ask /video-folders)
    lst = json.dumps(http("GET", "/video-folders"))
    need(rel.split("/")[-1] in lst, "the new video is not in the app's video list (/video-folders)")
    ok(f"new video {rel} (in the app's list)")
    return rel, d


def s3_script(rel: str, d: Path) -> None:
    r = cli("script", rel, str(FIX / "script.md"))
    need(r.get("ok", True) and (d / "script" / "v01.md").is_file(), f"cli.py script failed: {r}")
    r = cli("approve", rel, "script", "end-to-end test")
    need(r.get("ok") and (d / "script" / "approved.md").is_file(), f"cli.py approve script failed: {r.get('error')}")
    ok("script saved and approved (script/approved.md)")


def s4_voice(rel: str, d: Path, real: bool) -> dict:
    sys.path.insert(0, str(ROOT / "studio_mcp"))
    import voice as V  # noqa: E402  (studio_mcp/voice.py: the same sentence split the voice step uses)
    lines, _ = V.script_lines((d / "script" / "approved.md").read_text(encoding="utf-8"))
    need([l["id"] for l in lines] == ["p01s01", "p01s02", "p02s01", "p02s02"], f"the script split into {lines}")
    if not real:
        # stand-in for the ElevenLabs answer: the speech job's result folder, exactly as the app's job runner leaves it
        key = hashlib.sha1(json.dumps([l["text"] for l in lines]).encode()).hexdigest()[:8]
        job = d / "jobs" / f"{PUBLIC}_voice_{key}"
        job.mkdir(parents=True, exist_ok=True)
        for l in lines:
            src = FIX / "voice" / f"{l['id']}.wav"
            need(src.is_file(), f"fixture recording missing: {src}")
            shutil.copyfile(src, job / src.name)
        (job / "status.json").write_text(json.dumps({"state": "done", "files": [f"{l['id']}.wav" for l in lines],
                                                     "note": "recorded stand-in (tools/e2e_test.py)"}), encoding="utf-8")
    args = ["voice", rel, "--public", PUBLIC, "--wait", "600"] + ([] if real else ["--no-words"])
    r = cli(*args, timeout=2400)
    need(r.get("ok"), f"cli.py voice failed: {r.get('error')}\n{json.dumps(r, indent=1)[:1500]}")
    plan = read_json(ROOT / "studio" / "public" / PUBLIC / "plan.json", {}) or {}
    need(plan.get("TOTAL") and len(plan.get("clips") or []) == 4, f"plan.json has no TOTAL / 4 clips: {plan}")
    info = lib.probe_video(ROOT / "studio" / "public" / PUBLIC / "voice.wav") or {}
    need(abs((info.get("file_duration") or 0) - plan["TOTAL"]) < 0.05,
         f"voice.wav is {info.get('file_duration')} s but plan.json TOTAL is {plan['TOTAL']} s")
    if real:
        need(plan.get("tokens"), "the real voice has no word times (Whisper)")
    ok(f"voice: {plan['TOTAL']:.2f} s, 4 sentences, studio/public/{PUBLIC}/voice.wav + plan.json"
       + (" (ElevenLabs + Whisper)" if real else " (recorded lines)"))
    return plan


def s5_scenes(rel: str, d: Path) -> list[str]:
    r = cli("checkout", rel)
    need(r.get("ok"), f"cli.py checkout failed: {r.get('error')}")
    work = d / "edit" / ".claude_work" / "scenes.json"
    work.write_text((FIX / "scenes.json").read_text(encoding="utf-8"), encoding="utf-8")
    r = cli("commit", rel, "end-to-end test scenes")
    need(r.get("ok") and "scenes.json" in (r.get("changed") or []), f"cli.py commit failed: {json.dumps(r, indent=1)[:1500]}")
    need((d / "render.sh").is_file(), "commit did not make render.sh (audit B1)")
    rend = r.get("render") or {}
    need(rend.get("ok", True) is not False, f"the scene render was refused: {json.dumps(rend, indent=1)[:1500]}")
    cfg = read_json(d / "edit" / "scenes.json", {}) or {}
    ids = [s["id"] for s in cfg.get("scenes") or []]
    need(ids == ["s01", "s02"], f"scenes.json after commit has scenes {ids}")
    ok(f"scenes committed ({', '.join(ids)}); render.sh made; renders queued")
    return ids


def s6_renders(rel: str, d: Path, ids: list[str], since: float) -> None:
    def done():
        rs = read_json(d / "edit" / "renders.json", {}) or {}
        for i in ids:
            st = rs.get(i) or {}
            if st.get("state") == "failed":
                raise Failed(f"scene {i} render failed: {st.get('error') or st}")
        if all((rs.get(i) or {}).get("state") == "done" and (rs.get(i) or {}).get("at", 0) >= since for i in ids):
            return rs
        return None
    rs = wait_for("scene renders", done, 3600, 5)
    for i in ids:
        clip = d / "edit" / "clips" / f"{i}.mp4"
        need(clip.is_file() and clip.stat().st_size > 1000, f"scene {i} is marked done but edit/clips/{i}.mp4 is missing")
    prev = d / "edit" / "preview.mp4"
    wait_for("the joined preview (edit/preview.mp4)", lambda: prev.is_file() and prev.stat().st_mtime >= since, 600)
    ok("both scenes rendered: " + ", ".join(f"{i} {rs[i].get('seconds', '?')} s" for i in ids) + "; preview joined")


def s7_studio(rel: str, plan: dict) -> None:
    st = http("GET", "/edit?" + urllib.parse.urlencode({"path": rel}))
    need(st.get("has_scenes"), "the Studio says the video has no scenes")
    need(all(s.get("clip") for s in st["scenes"]), "the Studio has a scene without its rendered clip")
    need(st.get("preview"), "the Studio has no preview to play")
    tracks = (st.get("timeline") or {}).get("tracks") or []
    main = [c for t in tracks for c in t.get("clips") or [] if c.get("src") == "@render"]
    need(main, "the Studio's main track has no video (@render) clip")
    voice = [c for t in tracks for c in t.get("clips") or [] if "voice" in str(c.get("src", "")).lower()
             or "voice" in str(t.get("name", "")).lower()]
    need(voice, f"the Studio has no Voice track (tracks: {[t.get('name') for t in tracks]})")
    ok(f"Studio: {len(st['scenes'])} scenes with clips, main track, Voice track, preview")


def s8_export(rel: str, d: Path, since: float) -> dict:
    http("POST", "/edit/final", {"path": rel})

    def done():
        fr = read_json(d / "edit" / "full_render.json", {}) or {}
        if (fr.get("at") or 0) < since or fr.get("kind") != "export":
            return None
        if fr.get("state") == "failed":
            raise Failed(f"the export failed: {fr.get('error')}\n{str(fr.get('log'))[-1500:]}")
        return fr if fr.get("state") == "done" else None
    fr = wait_for("the export", done, 3600, 5)
    chk = fr.get("check") or {}
    need(chk, "the export finished without the finished-file check (audit E1)")
    need(chk.get("ok"), f"the app's own check of the exported file found problems: {chk.get('problems')}")
    ok(f"exported and checked by the app: version {chk.get('version')} ({chk.get('file')})")
    return fr


def s9_file(rel: str, d: Path, plan: dict, fr: dict) -> None:
    v = lib.VideoFolder(d)
    n, files = max(v.versions().items())
    need(n == (fr.get("check") or {}).get("version"), f"the newest version is v{n:02d}, the export said {fr.get('check')}")
    f, pub, poster = files.get("video"), files.get("publish"), files.get("poster")
    need(f and pub and poster, f"version {n} is missing a file: video={f}, upload copy={pub}, poster={poster}")
    cfg = read_json(d / "edit" / "scenes.json", {}) or {}
    seconds = (max(s["to"] for s in cfg["scenes"]) + 1) / 30
    for x, upload in ((f, False), (pub, True)):
        r = lib.verify_file(x, seconds=seconds, width=1080, height=1920, fps=30, upload_copy=upload)
        need(r["ok"], f"{x.name}: {'; '.join(r['problems'])}")
        need(abs(r["facts"]["duration"] - seconds) <= 0.1, f"{x.name} is {r['facts']['duration']} s, the scenes are {seconds} s")
        dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(x), "-f", "null", "-"], capture_output=True, text=True,
                             encoding="utf-8", errors="replace")
        need(dec.returncode == 0 and not dec.stderr.strip(), f"{x.name} does not decode cleanly to the end: {dec.stderr[-800:]}")
    need(lib.mp4_faststart(pub), f"{pub.name} is not fast start")
    need(abs(seconds - plan["TOTAL"]) < 0.1, f"the scenes end at {seconds} s but the voice is {plan['TOTAL']} s long")
    url = "/video-files/" + urllib.parse.quote(f"{rel}/{pub.name}")
    status, body = http("GET", url, headers={"Range": "bytes=0-1023"}, raw=True)
    need(status in (200, 206) and len(body) > 0, f"the app does not serve {url} (HTTP {status})")
    desc = lib.describe(v)
    need(desc.get("video") and desc.get("thumbnail"), f"the app's description of the video has no video/picture: {desc}")
    gaps = [g for g in lib.reality(v)["gaps"] if g["level"] == "FAIL"]
    need(not gaps, "check finds problems: " + "; ".join(g["what"] for g in gaps))
    ok(f"v{n:02d}: {seconds:.2f} s 1080x1920 30 fps with sound, decodes to the end; upload copy fast start "
       f"({(r['facts'].get('loudness_lufs'))} LUFS); poster; served by the app; no FAIL in check")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--real-voice", action="store_true", help="ElevenLabs + Whisper instead of the recorded lines")
    ap.add_argument("--cleanup", action="store_true", help="when everything passed, move the test video to videos/_deleted/")
    a = ap.parse_args()
    step, rel = "1 the app", None
    try:
        s1_app()
        step = "2 new video"; rel, d = s2_new()
        step = "3 script"; s3_script(rel, d)
        step = "4 voice"; plan = s4_voice(rel, d, a.real_voice)
        step = "5 scenes"; since = time.time() - 1; ids = s5_scenes(rel, d)
        step = "6 scene renders"; s6_renders(rel, d, ids, since)
        step = "7 Studio"; s7_studio(rel, plan)
        step = "8 export"; since = time.time() - 1; fr = s8_export(rel, d, since)
        step = "9 the finished file"; s9_file(rel, d, plan, fr)
    except Failed as ex:
        print("\n" + "=" * 70 + f"\nE2E TEST FAILED at step {step}\n{ex}\n" + (f"video: videos/{rel} (kept, look at it)\n" if rel else "")
              + "=" * 70, flush=True)
        return 1
    except Exception as ex:  # noqa: BLE001 -- a crash is a failure too, never a silent pass
        import traceback
        traceback.print_exc()
        print("\n" + "=" * 70 + f"\nE2E TEST FAILED at step {step} (crash: {type(ex).__name__}: {ex})\n" + "=" * 70, flush=True)
        return 1
    print("\n" + "=" * 70 + f"\nE2E TEST PASSED in {time.time() - T0:.0f} s: videos/{rel}\n" + "=" * 70, flush=True)
    if a.cleanup:
        r = http("DELETE", "/video-folders/item?" + urllib.parse.urlencode({"path": rel}))
        print(f"moved to videos/{r.get('movedTo')} (nothing destroyed)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
