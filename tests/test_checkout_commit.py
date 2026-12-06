"""Safe saves of the edit files (studio_mcp/project.py): checkout -> edit copies -> commit, conflict refusal, undo
snapshots, timeline rev, and Saud's clips moving with their scene when scene lengths change (realign)."""
import json
import shutil
import tempfile
import time
import unittest
from pathlib import Path

import _paths  # noqa: F401
import project as P

VIDEO = "General/001_test"


def jread(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def jwrite(p: Path, data) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=1), encoding="utf-8")


class CheckoutCommit(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.videos = self.tmp / "videos"
        self._old = P.VIDEOS
        P.VIDEOS = self.videos
        self.d = self.videos / VIDEO
        self.e = self.d / "edit"
        jwrite(self.d / "video.json", {"title": "Test", "channel": "General", "stage": "build"})
        jwrite(self.e / "scenes.json", {"remotion": {"fps": 30}, "scenes": [
            {"id": "s01", "from": 0, "to": 89}, {"id": "s02", "from": 90, "to": 179}]})
        jwrite(self.e / "map.json", {"changes": []})
        jwrite(self.e / "timeline.json", {"v": 2, "rev": 3, "magnet": True, "tracks": [
            {"id": "main", "kind": "video", "main": True, "clips": [{"id": "r1", "src": "@render", "start": 0, "dur": 6.0, "in": 0}]},
            {"id": "t1", "kind": "video", "clips": [{"id": "title", "media": "text", "start": 4.0, "dur": 1.0}]}]})

    def tearDown(self):
        P.VIDEOS = self._old
        shutil.rmtree(self.tmp, ignore_errors=True)

    def work(self, name: str) -> Path:
        return self.e / ".claude_work" / name

    def test_commit_saves_with_undo_point_and_moves_clips_with_their_scene(self):
        self.assertTrue(P.checkout(VIDEO)["ok"])
        cfg = jread(self.work("scenes.json"))
        cfg["scenes"] = [{"id": "s01", "from": 0, "to": 149}, {"id": "s02", "from": 150, "to": 239}]   # s01 is 2 s longer
        time.sleep(0.02)
        jwrite(self.work("scenes.json"), cfg)
        res = P.commit(VIDEO, "longer intro")
        self.assertTrue(res["ok"], res)
        self.assertEqual(jread(self.e / "scenes.json")["scenes"][0]["to"], 149)
        tl = jread(self.e / "timeline.json")
        self.assertEqual(tl["rev"], 4)                                   # open Studio tabs reload instead of saving over it
        r1 = tl["tracks"][0]["clips"][0]
        self.assertEqual((r1["in"], r1["dur"]), (0, 8.0))                # the render piece covers the new length
        title = tl["tracks"][1]["clips"][0]
        self.assertEqual(title["start"], 6.0)                            # 1 s into s02 before and after
        self.assertEqual(title["anchor"], {"scene": "s02", "offset": 1.0})
        self.assertEqual(sorted(res["scenes_to_render"]), ["s01", "s02"])
        snap = self.e / "history" / res["undo_with"]
        self.assertEqual(jread(snap / "scenes.json")["scenes"][0]["to"], 89)   # the undo point has the old version
        self.assertFalse(jread(self.work("base.json"))["open"])

    def test_conflict_with_a_change_in_the_app_saves_nothing(self):
        P.checkout(VIDEO)
        saud = jread(self.e / "timeline.json")
        saud["tracks"][1]["clips"][0]["start"] = 2.0
        saud["rev"] = 4
        jwrite(self.e / "timeline.json", saud)                           # Saud moved a clip in the Studio meanwhile
        mine = jread(self.work("timeline.json"))
        mine["tracks"][1]["clips"][0]["dur"] = 3.0
        time.sleep(0.02)
        jwrite(self.work("timeline.json"), mine)
        res = P.commit(VIDEO, "my change")
        self.assertFalse(res["ok"])
        self.assertEqual(res["conflict"], ["timeline.json"])
        self.assertEqual(jread(self.e / "timeline.json"), saud)           # Saud's version untouched
        self.assertFalse((self.e / "history").exists() and any((self.e / "history").iterdir()))

    def test_nothing_changed_and_no_checkout(self):
        self.assertFalse(P.commit(VIDEO, "x")["ok"])                     # no checkout open
        P.checkout(VIDEO)
        res = P.commit(VIDEO, "x")
        self.assertTrue(res["ok"])
        self.assertEqual(res["changed"], [])
        self.assertEqual(jread(self.e / "timeline.json")["rev"], 3)

    def test_invalid_json_in_the_copy_is_refused(self):
        P.checkout(VIDEO)
        time.sleep(0.02)
        self.work("scenes.json").write_text("{ not json", encoding="utf-8")
        res = P.commit(VIDEO, "broken")
        self.assertFalse(res["ok"])
        self.assertEqual(jread(self.e / "scenes.json")["scenes"][0]["to"], 89)


if __name__ == "__main__":
    unittest.main()
