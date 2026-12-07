"""What a video really has (audit 6 Dec 2026, item 1 + B1 + B2): the whole-library check finds the videos that cannot
be rendered or shown, says what the files show next to the hand-set stage, and render.sh is made from the template."""
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

import _paths  # noqa: F401
from app.services import video_library as L


class Reality(unittest.TestCase):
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

    def _video(self, title, stage="topic"):
        v = L.ensure_video(title, None, None, "LearnDigit", fresh=True)
        m = v.manifest()
        m["stage"] = stage
        v.save(m)
        return v

    @staticmethod
    def _write(p: Path, data) -> None:
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(data) if not isinstance(data, (str, bytes)) else data, encoding="utf-8")

    def test_bird_feeder_finished_files_but_no_scenes(self):
        """Two finished mp4s (one in old/), a blank timeline, no scenes, no render.sh, stage "build"."""
        v = self._video("Bird feeder", "build")
        (v.path / "old").mkdir()
        (v.path / "old" / "v01_bird-feeder.mp4").write_bytes(b"joined by hand")
        (v.path / "v02_bird-feeder.mp4").write_bytes(b"joined again")
        self._write(v.path / "edit" / "timeline.json", {"v": 2, "rev": 1, "tracks": [{"id": "main", "main": True, "clips": []}]})
        r = L.reality(v)
        self.assertEqual((r["render_sh"], r["scenes"], r["timeline"], r["finished_files"]), (False, 0, "blank", 2))
        self.assertFalse(r["can_final_render"])
        self.assertEqual(r["studio"], "plays v02_bird-feeder.mp4")           # the Studio has something to play
        self.assertEqual((r["stage"], r["looks"]), ("build", "finished video"))
        self.assertEqual(r["stage_note"], "marked build, looks: finished video")
        d = L.describe(v)                                                   # the app's lists show it too (B2)
        self.assertEqual((d["stage"], d["looks"], d["stage_note"]), ("build", "finished video", "marked build, looks: finished video"))
        fixes = {g["what"]: g["fix"] for g in r["gaps"]}
        self.assertIn('python3 studio_mcp/cli.py stage "LearnDigit/001_bird-feeder" final', fixes.values())
        self.assertIn('python3 tools/video.py finish "LearnDigit/001_bird-feeder"', fixes.values())
        self.assertEqual(L.studio_source(v), (v.path / "v02_bird-feeder.mp4", "render"))
        self.assertFalse((v.path / "edit" / L.STUDIO_BASE).exists())            # the check only reads

    def test_registered_base_never_becomes_a_later_export(self):
        """Self-registration: the Studio plays the hand-made file; exporting it (a new version, studio-export) must not
        make the export the base (its text would be applied twice). A newer hand-made cut replaces the base."""
        v = self._video("Copied in")
        loose = v.path / "Joined by hand.mp4"
        loose.write_bytes(b"x")
        self.assertEqual(L.studio_base(v), (loose, "loose"))
        pin = json.loads((v.path / "edit" / L.STUDIO_BASE).read_text(encoding="utf-8"))
        self.assertEqual(pin["file"], "Joined by hand.mp4")
        # the Studio export is filed as v01 (studio-export) and is newer
        (v.path / "v01_copied-in.mp4").write_bytes(b"export")
        os.utime(v.path / "v01_copied-in.mp4", (loose.stat().st_mtime + 100,) * 2)
        m = v.manifest()
        m["versions"] = [{"version": 1, "file": "v01_copied-in.mp4", "source": "studio-export"}]
        v.save(m)
        self.assertEqual(L.studio_base(v), (loose, "registered"))
        # Saud drops in a new cut by hand: that one plays now
        new = v.path / "v02_copied-in.mp4"
        new.write_bytes(b"new cut")
        os.utime(new, (loose.stat().st_mtime + 200,) * 2)
        self.assertEqual(L.studio_base(v), (new, "render"))
        self.assertEqual(json.loads((v.path / "edit" / L.STUDIO_BASE).read_text(encoding="utf-8"))["was"], "Joined by hand.mp4")

    def test_only_exports_then_the_newest_export_stays(self):
        v = self._video("Only exports")
        (v.path / "v01_only-exports.mp4").write_bytes(b"e1")
        m = v.manifest()
        m["versions"] = [{"version": 1, "file": "v01_only-exports.mp4", "source": "studio-export"}]
        v.save(m)
        first = L.studio_base(v)[0]
        self.assertEqual(first.name, "v01_only-exports.mp4")
        (v.path / "v02_only-exports.mp4").write_bytes(b"e2")
        m["versions"].append({"version": 2, "file": "v02_only-exports.mp4", "source": "studio-export"})
        v.save(m)
        self.assertEqual(L.studio_base(v)[0], first)                         # a new export never moves the base

    def test_main_clip_follows_a_new_cut(self):
        from app.services import timeline_v2 as T
        f = self.tmp / "timeline.json"
        f.write_text(json.dumps({"v": 2, "rev": 3, "tracks": [
            {"id": "main", "main": True, "clips": [{"id": "v0", "src": "@render", "start": 0, "dur": 15.5, "in": 0, "srcDur": 15.5}]},
            {"id": "t1", "kind": "video", "clips": [{"id": "x", "media": "text", "start": 2, "dur": 3}]}]}), encoding="utf-8")
        tl = T.follow_base(f, 20.0)
        self.assertEqual((tl["rev"], tl["tracks"][0]["clips"][0]["dur"], tl["tracks"][0]["clips"][0]["srcDur"]), (4, 20.0, 20.0))
        self.assertIsNone(T.follow_base(f, 20.0))                            # nothing changed: no save
        tl = T.follow_base(f, 10.0)                                           # shorter cut: nothing plays past its end
        self.assertEqual(tl["tracks"][0]["clips"][0]["dur"], 10.0)
        self.assertEqual(tl["tracks"][1]["clips"][0], {"id": "x", "media": "text", "start": 2, "dur": 3})

    def test_scenes_without_render_sh_cannot_final_render(self):
        """031: scenes + composition, no render.sh -> FAIL with the command that makes it."""
        v = self._video("What are tokens", "build")
        self._write(v.path / "edit" / "scenes.json", {"remotion": {"entry": "src/tok_entry.ts", "comp": "Tokens", "fps": 30},
                                                      "scenes": [{"id": "s01", "from": 0, "to": 29}]})
        r = L.reality(v)
        self.assertFalse(r["ok"])
        self.assertFalse(r["can_final_render"])
        self.assertIn('python3 studio_mcp/cli.py render-sh "LearnDigit/001_what-are-tokens"', [g["fix"] for g in r["gaps"]])
        made = L.write_render_sh(v, "src/tok_entry.ts", "Tokens")
        text = made.read_text(encoding="utf-8")
        self.assertIn('VIDEO="LearnDigit/001_what-are-tokens"; ENTRY="src/tok_entry.ts"; COMP="Tokens"', text)
        self.assertNotIn("TEMPLATE", text)
        self.assertNotIn("\r\n", text)                                        # bash on the Mac
        self.assertIsNone(L.write_render_sh(v, "src/other.ts", "Other"))       # never replaced
        self.assertIn('COMP="Tokens"', made.read_text(encoding="utf-8"))
        self.assertTrue(L.reality(v)["can_final_render"])
        with self.assertRaises(ValueError):
            L.write_render_sh(self._video("Bad"), 'src/x".ts', "X")

    def test_nothing_made_is_not_a_failure(self):
        v = self._video("Burning AI into chips")
        r = L.reality(v)
        self.assertTrue(r["ok"], r["gaps"])
        self.assertEqual((r["studio"], r["looks"], r["timeline"]), ("no", "just started", "none"))
        self.assertIn("nothing to play", r["studio_why"])

    def test_loose_hand_named_file_is_found_not_renamed(self):
        v = self._video("Copied in", "voice")
        f = v.path / "Copied In FINAL (joined).mp4"
        f.write_bytes(b"x")
        r = L.reality(v)
        self.assertEqual(r["studio"], "plays Copied In FINAL (joined).mp4")
        self.assertEqual(r["looks"], "finished video")
        self.assertTrue(f.exists())

    def test_marked_final_without_a_file(self):
        v = self._video("Claims final", "final")
        r = L.reality(v)
        self.assertEqual(r["stage_note"], "marked final, but there is no finished video file")

    def test_unreadable_scenes_is_reported_not_rewritten(self):
        v = self._video("Broken scenes", "build")
        self._write(v.path / "edit" / "scenes.json", '{"scenes": [')
        r = L.reality(v)
        self.assertFalse(r["ok"])
        self.assertTrue(any("scenes.json cannot be read" in g["what"] for g in r["gaps"]))
        self.assertEqual((v.path / "edit" / "scenes.json").read_text(encoding="utf-8"), '{"scenes": [')

    def test_publish_rule_runs_for_the_whole_library(self):
        """check_library's "no _publish" rule only ran when ONE video was checked (audit A4)."""
        v = self._video("No publish")
        (v.path / "v01_no-publish.mp4").write_bytes(b"x")
        self.assertTrue(any("_publish" in m for _, m in L.check_library()))

    def test_faststart_detection(self):
        def atom(t, body=b""):
            return (8 + len(body)).to_bytes(4, "big") + t + body
        fast, slow = self.tmp / "fast.mp4", self.tmp / "slow.mp4"
        fast.write_bytes(atom(b"ftyp", b"isom") + atom(b"moov", b"x" * 20) + atom(b"mdat", b"y" * 50))
        slow.write_bytes(atom(b"ftyp", b"isom") + atom(b"mdat", b"y" * 50) + atom(b"moov", b"x" * 20))
        self.assertTrue(L.mp4_faststart(fast))
        self.assertFalse(L.mp4_faststart(slow))
        self.assertIsNone(L.mp4_faststart(self.tmp / "x.webm"))


if __name__ == "__main__":
    unittest.main()
