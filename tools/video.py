#!/usr/bin/env python3
"""
videos/ command line tool. Every render goes straight into its video's folder with the next version number.

Run from anywhere:   python3 "tools/video.py" <command> ...

  list                                   all playlists and videos (latest version of each)
  info <video>                           one video: versions and files
  new "<Title>" [--slug s] [--playlist p] [--channel "Easy Go"] [--entry src/x_entry.ts --comp X]
                                         make a folder for a new video (or a video inside a playlist)
  render <video> [--preview] [--entry ... --comp ...] [-- <extra remotion args>]
                                         render with Remotion (in studio/) and file it as <slug>_vNN.mp4
                                         (--preview: half size, saved as <slug>_vNN_preview.mp4)
  file <video> <file.mp4> [--kind preview|publish] [--copy]
                                         file a render made some other way as the next version
  publish <video> [--version N]          loudness fix (-14 LUFS, TP -1.5) -> <slug>_vNN_publish.mp4
  add <video> <file> --kind thumbnail|script|captions|notes [--version N] [--move]
                                         a file that belongs to one version -> <slug>_vNN_<kind>.<ext>
  asset <video> <file-or-folder> [--to assets|jobs|work] [--move]
                                         an input file (voice, pictures, music...) -> assets/
  sweep [folder]                         file every finished render left in studio/out (or the given folder)
  finish <video>                         after a render: upload-ready file (-14 LUFS) -> keep ONLY the newest version
                                         at the top (older ones go to old/) -> health check -> print the file to upload
  tidy <video>                           move older versions into old/ (nothing is deleted)
  latest <video>                         print the one file to upload (newest version)
  rename-files [video] [--dry]   old names <slug>_v03_x -> v03_<slug>_x
  check [video]                          health check of the whole library or one video (one folder per video,
                                         channel set, no stray folders, no loose renders) + what each video really
                                         has and the command that fixes each gap; exit code 1 on FAIL
  faststart [video]                      MP4s whose index is at the end (slow to start in a browser) get a fast-start
                                         copy under the same name; originals kept in old/before_faststart/
  posters [video]                        a still picture for every version that has none
  verify <video> [--version N] [--seconds S] [--json]
                                         is the finished file good? length, sound, loudness, size, fps, black
                                         start/end, upload copy (-14 LUFS, fast start); exit code 1 on a problem

<video> is the folder name (slug), "playlist/slug", an old render name listed in the video's aliases,
or an app video id.
"""
from __future__ import annotations

import argparse
import importlib.util
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("video_library", HERE.parent / "backend" / "app" / "services" / "video_library.py")
lib = importlib.util.module_from_spec(_spec)
sys.modules["video_library"] = lib
_spec.loader.exec_module(lib)  # type: ignore[union-attr]


def _get(ref: str, playlist: str | None = None):
    try:
        return lib.find_video(ref, playlist)
    except LookupError as e:
        sys.exit(f"error: {e}")


def cmd_list(a) -> None:
    data = lib.library()
    for p in data["playlists"]:
        print(f"[playlist] {p['path']}  ({p['title']}, {len(p['videos'])} videos)")
        for v in p["videos"]:
            lv = f"v{v['latest_version']:02d}" if v["latest_version"] else "-"
            print(f"    {v['slug']:<52} {lv:>4}  {v['title']}")
    print("[videos]")
    for v in sorted(data["videos"], key=lambda d: d["slug"]):
        lv = f"v{v['latest_version']:02d}" if v["latest_version"] else "-"
        print(f"    {v['slug']:<56} {lv:>4}  {v['title']}")


def cmd_info(a) -> None:
    v = _get(a.video)
    d = lib.describe(v, with_files=True)
    print(f"{d['title']}\n  folder: videos/{d['path']}\n  channel: {d['channel']}  status: {d['status']}")
    if d.get("remotion"):
        print(f"  remotion: {d['remotion']}")
    for ver in d["versions"]:
        print(f"  {ver['tag']}: " + ", ".join(f"{k}={f['name']}" for k, f in ver["files"].items()))
    print(f"  assets: {d['asset_count']} files")


def cmd_new(a) -> None:
    extra = {}
    if a.entry or a.comp:
        extra["remotion"] = {"entry": a.entry, "composition": a.comp}
    v = lib.ensure_video(a.title, slug=a.slug, playlist=a.playlist, channel=a.channel, **extra)
    print(f"videos/{v.rel}")


def cmd_render(a, extra: list[str]) -> None:
    v = _get(a.video, a.playlist)
    m = v.manifest()
    rem = dict(m.get("remotion") or {})
    if a.entry:
        rem["entry"] = a.entry
    if a.comp:
        rem["composition"] = a.comp
    if not rem.get("entry") or not rem.get("composition"):
        sys.exit("error: no Remotion entry/composition for this video: pass --entry src/x_entry.ts --comp Name once "
                 "(it is saved in video.json)")
    studio = lib.studio_root()
    work = v.path / ".rendering"
    work.mkdir(exist_ok=True)
    tmp = work / f"{v.slug}_{time.strftime('%Y%m%d-%H%M%S')}_{os.getpid()}.mp4"
    npx = os.environ.get("NPX") or shutil.which("npx") or "npx"
    cmd = [npx, "remotion", "render", rem["entry"], rem["composition"], str(tmp)]
    if a.preview:
        cmd += ["--scale=0.5"]
    cmd += extra
    print("rendering:", " ".join(cmd[1:4]), "->", f"videos/{v.rel}/")
    t0 = time.time()
    r = subprocess.run(cmd, cwd=studio)
    if r.returncode != 0 or not tmp.exists():
        if tmp.exists():
            tmp.unlink()
        try:
            work.rmdir()
        except OSError:
            pass
        sys.exit(f"render failed (exit {r.returncode}); nothing was filed")
    if rem != m.get("remotion"):          # remember entry/composition, only once a render worked
        m = v.manifest()
        m["remotion"] = rem
        v.save(m)
    dest, n = lib.add_version(v, tmp, kind="preview" if a.preview else None, move=True, source="remotion",
                              composition=rem["composition"], entry=rem["entry"],
                              render_seconds=round(time.time() - t0, 1))
    try:
        work.rmdir()
    except OSError:
        pass
    print(f"saved: videos/{v.rel}/{dest.name}  (version {n})")


def cmd_file(a) -> None:
    v = _get(a.video)
    kind = a.kind if a.kind != "render" else None
    dest, n = lib.add_version(v, Path(a.file), kind=kind, move=not a.copy, source=a.source,
                              original_name=Path(a.file).name)
    print(f"saved: videos/{v.rel}/{dest.name}  (version {n})")


def cmd_publish(a) -> None:
    v = _get(a.video)
    dest = lib.loudnorm(v, a.version)
    print(f"saved: videos/{v.rel}/{dest.name}")


def cmd_add(a) -> None:
    v = _get(a.video)
    dest = lib.add_related(v, Path(a.file), a.kind, a.version, move=a.move)
    print(f"saved: videos/{v.rel}/{dest.name}")


def cmd_asset(a) -> None:
    v = _get(a.video)
    dest = lib.add_asset(v, Path(a.file), sub=a.to, move=a.move)
    print(f"saved: {dest.relative_to(lib.videos_root())}")


def cmd_rename_files(a) -> None:
    """Rename old-style names (<slug>_v03_publish.mp4) to the new style (v03_<slug>_publish.mp4), in the video
    folder and its old/ folder. Only files whose slug matches the folder. Logged; never overwrites."""
    import json
    log = lib.videos_root() / "_migration" / f"rename_files_{time.strftime('%Y%m%d-%H%M%S')}.log"
    lines = []
    for v in lib.iter_videos():
        if a.video and a.video not in (v.slug, v.path.name):
            continue
        renamed = {}
        for d in (v.path, v.path / "old"):
            if not d.is_dir():
                continue
            for f in sorted(d.iterdir()):
                m = lib._LEGACY_RE.match(f.name) if f.is_file() else None
                if not m or m["slug"] != v.slug or lib._VERSION_RE.match(f.name):
                    continue
                kind = m["kind"]
                new = f"v{int(m['num']):02d}_{v.slug}{'_' + kind if kind else ''}{m['ext'].lower()}"
                dest = d / new
                if dest.exists():
                    lines.append(f"SKIP (exists) {f} -> {new}")
                    continue
                lines.append(f"MOVE {f} -> {dest}")
                if not a.dry:
                    f.rename(dest)
                renamed[f.name] = new
        if renamed and not a.dry:
            data = v.manifest()
            for e in data.get("versions", []):
                if e.get("file") in renamed:
                    e["file"] = renamed[e["file"]]
            v.save(data)
    for l in lines:
        print(l.replace(str(lib.videos_root()) + "/", ""))
    print(f"{len(lines)} file(s) {'would be ' if a.dry else ''}renamed")
    if lines and not a.dry:
        log.parent.mkdir(exist_ok=True)
        log.write_text("\n".join(lines) + "\n")
        print("log:", log)


def cmd_tidy(a) -> None:
    v = _get(a.video)
    moved = lib.tidy_video(v)
    for m in moved:
        print(f"moved to old/: {m.name}")
    print(f"videos/{v.rel}: only the newest version is at the top" if moved else f"videos/{v.rel}: nothing to tidy")


def cmd_latest(a) -> None:
    v = _get(a.video)
    f = lib.latest_upload(v)
    if not f:
        sys.exit("error: no render yet")
    print(f)


def memory_issues() -> list[tuple[str, str]]:
    """The memory has ONE current set of files (studio/claude_memory/START_HERE.md, cleaned 2 Dec 2026). Old files live
    only in archive_* folders. Warn when a retired file or an old plans/ folder comes back, so rules never split again."""
    out: list[tuple[str, str]] = []
    mem = lib.studio_root() / "claude_memory"
    if not mem.exists():
        return out
    retired = [mem / n for n in ("STUDIO_MASTER.md", "SHARED_RULES.md", "README.md", "IDENTITY_EASYGO.md",
                                 "IDENTITY_CHANNEL2.md", "HANDOFF.md", "plans")]
    retired += [lib.studio_root() / "VIDEO_CONTEXT.md", lib.studio_root().parent / "instruction.md"]
    retired += [f for f in sorted((lib.studio_root() / "channels" / "saud-ahmad").glob("*.md")) if f.name != "TOPIC_MAP.md"]
    for f in retired:
        if f.exists():
            out.append(("WARN", f"memory: retired file {f.name} is back; move its new text into START_HERE / RULES_ALL_CHANNELS / "
                                "CHANNEL_*.md and put the file into archive_2026-12-02 (START_HERE section 3)"))
    for n in ("START_HERE.md", "RULES_ALL_CHANNELS.md", "CHANNEL_EASY_GO.md", "CHANNEL_SAUD_AHMAD.md",
              "CHANNEL_LEARNDIGIT.md", "CHANNEL_GENERAL.md", "channels.json", "CAPABILITIES_AND_ACCESS.md"):
        if not (mem / n).exists():
            out.append(("FAIL", f"memory: {n} is missing"))
    if not (lib.studio_root().parent / "CLAUDE.md").exists():
        out.append(("FAIL", "memory: CLAUDE.md (entry file in the project root) is missing"))
    return out


def cmd_check(a) -> None:
    # folder rules (check_library) + what each video really has and can do (lib.reality, audit 6 Dec 2026: "check said
    # OK (with warnings) for videos that could not be rendered or edited"). The publish / old-versions rules are in both;
    # they are printed once, from the table, with the command that fixes them.
    issues = [i for i in lib.check_library(a.video) + ([] if a.video else memory_issues())
              if "upload-ready _publish" not in i[1] and "still at the top (run tidy)" not in i[1]]
    for level, msg in issues:
        print(f"{level}: {msg}")
    vids = [_get(a.video)] if a.video else [v for v in lib.iter_videos() if not any(p.startswith("_") for p in Path(v.rel).parts)]
    rows = [lib.reality(v) for v in vids]
    print()
    print(lib.reality_table(rows))
    issues += [(g["level"], f"{r['video']}: {g['what']}") for r in rows for g in r["gaps"] if g["level"] in ("FAIL", "WARN")]
    fails = [i for i in issues if i[0] == "FAIL"]
    print("RESULT: " + ("PROBLEMS FOUND" if fails else ("OK (with warnings)" if issues else "OK")))
    sys.exit(1 if fails else 0)


def cmd_verify(a) -> None:
    """Is the finished file really good? Length (vs the scenes, or --seconds), sound, size, fps, black start/end,
    upload copy loudness and fast start. Exit code 1 when there is a problem."""
    import json
    v = _get(a.video)
    expect = lib.expect_final(v)
    if a.seconds:
        expect["seconds"] = a.seconds
    r = lib.verify_version(v, a.version, **expect)
    r["expected"] = expect
    if a.json:
        print(json.dumps(r, indent=1))
    else:
        print(f"{v.rel} v{(r.get('version') or 0):02d}: " + lib.check_summary(r).replace("; ", "\n  - ").replace(": ", ":\n  - ", 1)
              if not r["ok"] else f"{v.rel} v{r['version']:02d}: checked, no problems")
        f = r.get("facts") or {}
        if f:
            print(f"  {f.get('duration') or 0:.2f} s, {f.get('width')}x{f.get('height')}, {f.get('fps')} fps, "
                  f"sound {'yes' if f.get('audio') else 'NO'}, loudness {f.get('loudness_lufs')} LUFS, {f.get('size_mb')} MB")
    sys.exit(0 if r["ok"] else 1)


def cmd_faststart(a) -> None:
    """Every MP4 at the top of the video's folder with its index at the end gets a fast-start copy under the same name
    (plays at once in a browser). The originals are kept in old/before_faststart/ (nothing is deleted)."""
    vids = [_get(a.video)] if a.video else list(lib.iter_videos())
    done = 0
    for v in vids:
        for r in lib.fix_faststart(v):
            done += 1
            print(f"{v.rel}: {r['file']} -> " + (f"fast start (original kept in {r['original_kept']})" if r["ok"] else r["error"]))
    print("nothing to fix: every file already starts at once" if not done else f"{done} file(s) handled")


def cmd_posters(a) -> None:
    """A still picture for every version that has none (and edit/base_poster.jpg for a hand-named file only)."""
    vids = [_get(a.video)] if a.video else list(lib.iter_videos())
    made = [p for v in vids for p in lib.ensure_posters(v)]
    for p in made:
        print(f"made {p.relative_to(lib.videos_root()).as_posix()}")
    print(f"{len(made)} poster(s) made")


def cmd_finish(a) -> None:
    v = _get(a.video)
    vers = v.versions()
    if not vers:
        sys.exit("error: no render filed for this video yet")
    latest = max(vers)
    if "publish" not in vers[latest]:
        dest = lib.loudnorm(v, latest)
        print(f"upload-ready copy: {dest.name}")
    for m in lib.tidy_video(v):
        print(f"moved to old/: {m.name}")
    issues = [i for i in lib.check_library(a.video) if a.video in i[1] or v.rel in i[1]]
    for level, msg in issues:
        print(f"{level}: {msg}")
    f = lib.latest_upload(v)
    print(f"UPLOAD THIS: {f}")
    if any(i[0] == "FAIL" for i in issues):
        sys.exit(1)


def cmd_sweep(a) -> None:
    folder = Path(a.folder) if a.folder else lib.studio_root() / "out"
    for dest, n in lib.sweep(folder, min_age=a.min_age):
        print(f"filed: {dest.relative_to(lib.videos_root())}")


def main() -> None:
    argv = sys.argv[1:]
    extra: list[str] = []
    if "--" in argv:
        i = argv.index("--")
        argv, extra = argv[:i], argv[i + 1:]
    ap = argparse.ArgumentParser(prog="video.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    p = sub.add_parser("info"); p.add_argument("video")
    p = sub.add_parser("new"); p.add_argument("title"); p.add_argument("--slug"); p.add_argument("--playlist")
    p.add_argument("--channel"); p.add_argument("--entry"); p.add_argument("--comp")
    p = sub.add_parser("render"); p.add_argument("video"); p.add_argument("--playlist"); p.add_argument("--preview", action="store_true")
    p.add_argument("--entry"); p.add_argument("--comp")
    p = sub.add_parser("file"); p.add_argument("video"); p.add_argument("file")
    p.add_argument("--kind", default="render", choices=["render", "preview", "publish"]); p.add_argument("--copy", action="store_true")
    p.add_argument("--source", default="manual")
    p = sub.add_parser("publish"); p.add_argument("video"); p.add_argument("--version", type=int)
    p = sub.add_parser("add"); p.add_argument("video"); p.add_argument("file")
    p.add_argument("--kind", required=True, choices=["thumbnail", "script", "captions", "notes", "poster"])
    p.add_argument("--version", type=int); p.add_argument("--move", action="store_true")
    p = sub.add_parser("asset"); p.add_argument("video"); p.add_argument("file")
    p.add_argument("--to", default="assets", choices=["assets", "jobs", "work"]); p.add_argument("--move", action="store_true")
    for nm in ("tidy", "latest", "finish"):
        p = sub.add_parser(nm); p.add_argument("video")
    p = sub.add_parser("check"); p.add_argument("video", nargs="?")
    for nm in ("faststart", "posters"):
        p = sub.add_parser(nm); p.add_argument("video", nargs="?")
    p = sub.add_parser("verify"); p.add_argument("video"); p.add_argument("--version", type=int)
    p.add_argument("--seconds", type=float); p.add_argument("--json", action="store_true")
    p = sub.add_parser("rename-files"); p.add_argument("video", nargs="?"); p.add_argument("--dry", action="store_true")
    p = sub.add_parser("sweep"); p.add_argument("folder", nargs="?"); p.add_argument("--min-age", type=float, default=15.0)
    a = ap.parse_args(argv)
    if a.cmd == "render":
        cmd_render(a, extra)
    else:
        globals()["cmd_" + a.cmd.replace("-", "_")](a)


if __name__ == "__main__":
    main()
