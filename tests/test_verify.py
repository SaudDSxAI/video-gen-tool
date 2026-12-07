"""Finished-file check (audit E1): a black, silent, short or wrong-size file must never be just "Exported".
Real ffmpeg files; skipped when ffmpeg is not installed."""
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import _paths  # noqa: F401
from app.services import video_library as L

HAVE_FFMPEG = bool(shutil.which("ffmpeg") and shutil.which("ffprobe"))


def make(path: Path, *, secs=4.0, size="320x568", fps=30, color="red", black_head=0.0, black_tail=0.0, audio="tone",
         faststart=True) -> Path:
    """A small test video: colour picture (optionally black at the start / end), a tone (or silence, or no audio)."""
    parts, inputs = [], []
    segs = [(black_head, "black"), (secs - black_head - black_tail, color), (black_tail, "black")]
    for i, (d, c) in enumerate(s for s in segs if s[0] > 0):
        inputs += ["-f", "lavfi", "-i", f"color=c={c}:s={size}:r={fps}:d={d}"]
        parts.append(f"[{i}:v]")
    n = len(parts)
    vf = "".join(parts) + f"concat=n={n}:v=1:a=0[v]"
    cmd = ["ffmpeg", "-y", "-v", "error", *inputs]
    if audio == "tone":
        cmd += ["-f", "lavfi", "-i", f"sine=frequency=440:duration={secs}"]
    elif audio == "silent":
        cmd += ["-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={secs}"]
    cmd += ["-filter_complex", vf, "-map", "[v]"]
    if audio != "none":
        cmd += ["-map", f"{n}:a", "-c:a", "aac", "-t", str(secs)]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", *(["-movflags", "+faststart"] if faststart else []), str(path)]
    subprocess.run(cmd, check=True)
    return path


@unittest.skipUnless(HAVE_FFMPEG, "ffmpeg not installed")
class VerifyFile(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_good_file_passes(self):
        f = make(self.tmp / "good.mp4")
        r = L.verify_file(f, seconds=4.0, width=320, height=568, fps=30)
        self.assertTrue(r["ok"], r["problems"])
        self.assertTrue(r["facts"]["audio"])
        self.assertTrue(L.mp4_faststart(f))

    def test_black_start_and_end_are_found(self):
        f = make(self.tmp / "black.mp4", secs=6.0, black_head=1.5, black_tail=1.5)
        r = L.verify_file(f, seconds=6.0)
        self.assertIn("the first 1.5 s are black", r["problems"])
        self.assertTrue(any(p.startswith("the last") and p.endswith("s are black") for p in r["problems"]), r["problems"])

    def test_silent_and_no_sound(self):
        self.assertIn("silent", " ".join(L.verify_file(make(self.tmp / "silent.mp4", audio="silent"))["problems"]))
        self.assertIn("it has no sound track at all", L.verify_file(make(self.tmp / "mute.mp4", audio="none"))["problems"])

    def test_wrong_length_size_fps(self):
        f = make(self.tmp / "short.mp4", secs=3.0, size="640x360", fps=25)
        p = L.verify_file(f, seconds=10.0, width=1080, height=1920, fps=30)["problems"]
        self.assertTrue(any("should be 10.0 s" in x for x in p), p)
        self.assertTrue(any("should be 1080×1920" in x for x in p), p)
        self.assertTrue(any("should be 30 fps" in x for x in p), p)

    def test_upload_copy_needs_fast_start(self):
        f = make(self.tmp / "slow.mp4", faststart=False)
        self.assertFalse(L.mp4_faststart(f))
        p = L.verify_file(f, upload_copy=True)["problems"]
        self.assertTrue(any("index is at the end" in x for x in p), p)

    def test_unreadable_file(self):
        f = self.tmp / "broken.mp4"
        f.write_bytes(b"not a video")
        r = L.verify_file(f)
        self.assertFalse(r["ok"])


@unittest.skipUnless(HAVE_FFMPEG, "ffmpeg not installed")
class FastStartPostersRefresh(unittest.TestCase):
    """Audit item 4: fast start on every published file, a poster for every version, instant refresh."""

    def setUp(self):
        import os
        self.tmp = Path(tempfile.mkdtemp())
        self._env = os.environ.get("VIDEOS_ROOT")
        os.environ["VIDEOS_ROOT"] = str(self.tmp)

    def tearDown(self):
        import os
        if self._env is None:
            os.environ.pop("VIDEOS_ROOT", None)
        else:
            os.environ["VIDEOS_ROOT"] = self._env
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_upload_copy_starts_fast_and_has_a_poster(self):
        v = L.ensure_video("Fast", None, None, "General", fresh=True)
        L.add_version(v, make(self.tmp / "render.mp4", faststart=False), source="remotion")
        f = v.versions()[1]["video"]
        self.assertTrue(L.mp4_faststart(f))                       # filed renders are re-packed (lossless)
        (v.versions()[1]["poster"]).unlink()                      # as if it was filed by hand, without a poster
        pub = L.loudnorm(v, 1)
        self.assertTrue(L.mp4_faststart(pub))
        self.assertIn("poster", v.versions()[1])                  # loudnorm made the missing picture
        self.assertFalse([p for p in v.path.iterdir() if p.name.startswith(".publish-")])   # no temp left
        chk = L.verify_version(v, 1, seconds=4.0)
        self.assertTrue(chk["ok"], chk["problems"])

    def test_fix_faststart_keeps_the_original(self):
        v = L.ensure_video("Slow", None, None, "General", fresh=True)
        f = make(v.path / "v01_slow.mp4", faststart=False)
        size = f.stat().st_size
        res = L.fix_faststart(v)
        self.assertEqual([r["ok"] for r in res], [True])
        self.assertTrue(L.mp4_faststart(f))
        kept = v.path / res[0]["original_kept"]
        self.assertEqual(kept.stat().st_size, size)              # nothing deleted
        self.assertFalse(L.mp4_faststart(kept))
        self.assertEqual(L.fix_faststart(v), [])                  # second run: nothing to do

    def test_posters_for_every_version_and_hand_named_file(self):
        v = L.ensure_video("Pics", None, None, "General", fresh=True)
        make(v.path / "v02_pics.mp4")                             # copied in by hand: no poster
        made = L.ensure_posters(v)
        self.assertEqual([p.name for p in made], ["v02_pics_poster.jpg"])
        self.assertTrue(L.describe(v)["thumbnail"].endswith("v02_pics_poster.jpg"))
        w = L.ensure_video("Loose", None, None, "General", fresh=True)
        make(w.path / "joined by hand.mp4")
        self.assertEqual([p.name for p in L.ensure_posters(w)], ["base_poster.jpg"])
        self.assertTrue(L.describe(w)["thumbnail"].endswith("edit/base_poster.jpg"))
        self.assertTrue(L.describe(w)["video"].endswith("joined by hand.mp4"))

    def test_stamp_sees_a_file_copied_in(self):
        import os
        import time
        v = L.ensure_video("Stamp", None, None, "General", fresh=True)
        before = L.library_stamp()
        time.sleep(0.05)
        (v.path / "copied.mp4").write_bytes(b"x")
        os.utime(v.path, (time.time() + 2,) * 2)                  # some file systems round folder times
        self.assertNotEqual(L.library_stamp(), before)


if __name__ == "__main__":
    unittest.main()
