"""Backend: the Studio's timeline save (rev check, unreadable file kept) and the video library rules fixed on
7 Dec 2026 (New video never reuses a folder; the Studio's base render is never its own export)."""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

import _paths  # noqa: F401
from app.services import timeline_v2 as T
from app.services import video_library as L


class TimelineSave(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.f = self.tmp / "edit" / "timeline.json"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_rev_must_match(self):
        self.assertEqual(T.save_checked(self.f, {"tracks": []}, 0), 1)       # first save of a new file
        self.assertEqual(T.save_checked(self.f, {"tracks": [{"id": "a"}]}, 1), 2)
        self.assertIsNone(T.save_checked(self.f, {"tracks": []}, 1))         # stale tab: refused
        saved = json.loads(self.f.read_text(encoding="utf-8"))
        self.assertEqual((saved["rev"], saved["v"], saved["tracks"]), (2, 2, [{"id": "a"}]))

    def test_unreadable_file_is_kept_never_replaced(self):
        self.f.parent.mkdir(parents=True)
        self.f.write_text('{"v": 2, "tracks": [', encoding="utf-8")
        with self.assertRaises(T.TimelineReadError):
            T.read_timeline_file(self.f, tries=2, delay=0)
        with self.assertRaises(T.TimelineReadError):
            T.load(self.tmp, {}, 10.0, self.tmp / "public")
        self.assertEqual(self.f.read_text(encoding="utf-8"), '{"v": 2, "tracks": [')
        self.assertTrue(list(self.f.parent.glob("timeline.json.corrupt-*")))

    def test_missing_file_is_none(self):
        self.assertIsNone(T.read_timeline_file(self.f))


class Library(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self._env = os.environ.get("VIDEOS_ROOT")
        os.environ["VIDEOS_ROOT"] = str(self.tmp)

    def tearDown(self):
        if self._env is None:
            os.environ.pop("VIDEOS_ROOT", None)
        else:
            os.environ["VIDEOS_ROOT"] = self._env
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_new_video_never_opens_an_old_one(self):
        a = L.ensure_video("My Video", None, None, "Easy Go", fresh=True)
        b = L.ensure_video("My Video", None, None, "LearnDigit", fresh=True)
        c = L.ensure_video("My Video", None, None, "LearnDigit", fresh=True)
        self.assertEqual([a.rel, b.rel, c.rel], ["Easy Go/001_my-video", "LearnDigit/001_my-video-2", "LearnDigit/002_my-video-3"])
        self.assertEqual(L.find_video("my-video").rel, a.rel)
        self.assertEqual([i for i in L.check_library() if "folders for one video" in i[1]], [])
        # without fresh (Claude's tools) the existing video is still found and reused
        self.assertEqual(L.ensure_video("My Video", None, None, "Easy Go").rel, a.rel)

    def test_base_render_skips_studio_exports(self):
        v = L.ensure_video("Clip", None, None, "General", fresh=True)
        (v.path / "v01_clip.mp4").write_bytes(b"remotion render")
        (v.path / "v02_clip.mp4").write_bytes(b"studio export")
        (v.path / "v02_clip_publish.mp4").write_bytes(b"studio export, loud")
        m = v.manifest()
        m["versions"] = [{"version": 1, "file": "v01_clip.mp4", "source": "remotion"},
                         {"version": 2, "file": "v02_clip.mp4", "source": "studio-export", "original_name": "001_clip_export.mp4"}]
        v.save(m)
        self.assertEqual(L.base_render(v).name, "v01_clip.mp4")
        self.assertEqual(L.latest_upload(v).name, "v02_clip_publish.mp4")      # the upload is still the newest
        (v.path / "old").mkdir()
        (v.path / "v01_clip.mp4").replace(v.path / "old" / "v01_clip.mp4")      # finish moved it to old/
        self.assertEqual(L.base_render(v), v.path / "old" / "v01_clip.mp4")

    def test_check_library_accepts_the_full_path(self):
        v = L.ensure_video("Path Check", None, None, "General", fresh=True)
        issues = L.check_library(v.rel)
        self.assertFalse([i for i in issues if i[0] == "FAIL"], issues)


if __name__ == "__main__":
    unittest.main()
