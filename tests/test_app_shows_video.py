"""The app always shows the video Claude builds (6 Dec 2026): the Studio's main track follows scenes.json on every save
(project.follow_scenes via _save_live), a blank timeline saved before any scene existed is rebuilt (backend
timeline_v2.load), and scene renders are never queued twice (common.queue_scenes)."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path

import _paths  # noqa: F401
import common
import project as P
from app.services import timeline_v2 as T

VIDEO = "General/001_flow"


def jread(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def jwrite(p: Path, data) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, indent=1), encoding="utf-8")


def scenes(*ends, audio=False):
    """scenes.json with scenes ending at these frames (30 fps)."""
    out, a = [], 0
    for i, b in enumerate(ends):
        out.append({"id": f"s{i + 1:02d}", "from": a, "to": b})
        a = b + 1
    rem = {"fps": 30, "width": 1080, "height": 1920}
    if audio:
        rem["audio"] = [{"kind": "voice", "file": "x/voice.wav"}]
    return {"remotion": rem, "scenes": out}


def main_clips(tl):
    return next(t for t in tl["tracks"] if t.get("main"))["clips"]


class FollowScenes(unittest.TestCase):
    def test_empty_main_track_gets_the_whole_video(self):
        tl = {"v": 2, "rev": 0, "magnet": True, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": []}]}
        tl, note = P.follow_scenes({}, scenes(89, 179), tl, None)
        c = main_clips(tl)
        self.assertEqual(len(c), 1)
        self.assertEqual((c[0]["src"], c[0]["start"], c[0]["dur"], c[0]["mute"]), ("@render", 0, 6.0, False))
        self.assertTrue(note)

    def test_sound_on_separate_tracks_mutes_the_render(self):
        tl = {"v": 2, "tracks": []}
        tl, _ = P.follow_scenes({}, scenes(89, audio=True), tl, None)
        self.assertTrue(main_clips(tl)[0]["mute"])

    def test_a_scene_added_at_the_end_is_played(self):
        tl = {"v": 2, "magnet": True, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": [
            {"id": "r", "src": "@render", "start": 0, "dur": 6.0, "in": 0, "srcDur": 6.0}]}]}
        old, new = scenes(89, 179), scenes(89, 179, 269)
        at_end = P._render_at_end(tl, P._cfg_total(old))
        tl, _ = P.realign(old, new, tl)
        tl, note = P.follow_scenes(old, new, tl, at_end)
        c = main_clips(tl)[0]
        self.assertAlmostEqual(c["dur"], 9.0)
        self.assertAlmostEqual(c["srcDur"], 9.0)
        self.assertTrue(note)

    def test_a_trimmed_end_stays_trimmed(self):
        # Saud cut the last second off: the piece does not reach the end, so a longer video does not undo his cut
        tl = {"v": 2, "magnet": True, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": [
            {"id": "r", "src": "@render", "start": 0, "dur": 5.0, "in": 0, "srcDur": 6.0}]}]}
        old, new = scenes(89, 179), scenes(89, 179, 269)
        at_end = P._render_at_end(tl, P._cfg_total(old))
        self.assertIsNone(at_end)
        tl, _ = P.follow_scenes(old, new, tl, at_end)
        self.assertAlmostEqual(main_clips(tl)[0]["dur"], 5.0)

    def test_sauds_own_video_on_the_main_track_is_left_alone(self):
        tl = {"v": 2, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": [
            {"id": "mine", "src": "edit/imports/me.mp4", "start": 0, "dur": 4.0}]}]}
        tl, note = P.follow_scenes(scenes(89), scenes(89, 179), tl, None)
        self.assertEqual([c["id"] for c in main_clips(tl)], ["mine"])
        self.assertIsNone(note)

    def test_no_scenes_changes_nothing(self):
        tl = {"v": 2, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": []}]}
        tl2, note = P.follow_scenes({}, {"scenes": []}, json.loads(json.dumps(tl)), None)
        self.assertEqual(tl2, tl)
        self.assertIsNone(note)


class CommitShowsTheVideo(unittest.TestCase):
    """The reported bug: Saud opens the video before Claude's first scenes -> a blank timeline -> scenes never show."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self._old = P.VIDEOS
        P.VIDEOS = self.tmp / "videos"
        self.d = P.VIDEOS / VIDEO
        self.e = self.d / "edit"
        jwrite(self.d / "video.json", {"title": "Flow", "channel": "General", "stage": "build"})

    def tearDown(self):
        P.VIDEOS = self._old
        shutil.rmtree(self.tmp, ignore_errors=True)

    def commit_scenes(self, cfg, note="scenes"):
        self.assertTrue(P.checkout(VIDEO)["ok"])
        jwrite(self.e / ".claude_work" / "scenes.json", cfg)
        return P.commit(VIDEO, note)

    def test_first_scenes_after_the_page_saved_a_blank_timeline(self):
        jwrite(self.e / "timeline.json", T.empty({}))          # what opening the page early used to write
        res = self.commit_scenes(scenes(89, 179))
        self.assertTrue(res["ok"], res)
        self.assertIn("timeline.json", res["changed"])
        tl = jread(self.e / "timeline.json")
        self.assertEqual([c["src"] for c in main_clips(tl)], ["@render"])
        self.assertEqual(tl["rev"], 1)                            # an open Studio tab reloads

    def test_first_scenes_with_no_timeline_file_start_one(self):
        res = self.commit_scenes(scenes(89))
        self.assertTrue(res["ok"], res)
        self.assertAlmostEqual(main_clips(jread(self.e / "timeline.json"))[0]["dur"], 3.0)

    def test_new_last_scene_extends_the_video_and_keeps_sauds_clip(self):
        self.commit_scenes(scenes(89, 179))
        tl = jread(self.e / "timeline.json")
        tl["tracks"].insert(0, {"id": "mine", "kind": "video", "clips": [
            {"id": "pic", "media": "image", "src": "edit/imports/p.png", "start": 4.0, "dur": 1.0}]})
        jwrite(self.e / "timeline.json", tl)                     # Saud adds a picture in the app
        res = self.commit_scenes(scenes(89, 179, 269), "third scene")
        self.assertTrue(res["ok"], res)
        tl = jread(self.e / "timeline.json")
        self.assertAlmostEqual(main_clips(tl)[0]["dur"], 9.0)
        pic = next(t for t in tl["tracks"] if t["id"] == "mine")["clips"][0]
        self.assertAlmostEqual(pic["start"], 4.0)
        self.assertEqual(res["scenes_to_render"], ["s03"])


class BackendTimelineLoad(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.d = self.tmp / "v"
        (self.d / "edit").mkdir(parents=True)
        self.f = self.d / "edit" / "timeline.json"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_no_scenes_yet_writes_no_file(self):
        tl = T.load(self.d, {}, 0.0, self.tmp)
        self.assertEqual(main_clips(tl), [])
        self.assertFalse(self.f.exists())

    def test_blank_timeline_is_rebuilt_once_scenes_exist(self):
        jwrite(self.f, {**T.empty({}), "rev": 2})
        tl = T.load(self.d, scenes(89, 179), 6.0, self.tmp)
        self.assertEqual([(c["src"], c["dur"], c["mute"]) for c in main_clips(tl)], [("@render", 6.0, False)])
        self.assertEqual(jread(self.f)["rev"], 3)

    def test_a_timeline_with_clips_is_never_touched(self):
        saved = {"v": 2, "rev": 5, "tracks": [{"id": "main", "kind": "video", "main": True, "clips": []},
                                              {"id": "a", "kind": "audio", "clips": [{"id": "x", "src": "edit/imports/a.mp3", "start": 0, "dur": 1}]}]}
        jwrite(self.f, saved)
        self.assertEqual(T.load(self.d, scenes(89), 3.0, self.tmp), saved)
        self.assertEqual(jread(self.f), saved)


class QueueScenes(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self._old = (common.VIDEOS, common.QUEUE)
        common.VIDEOS = self.tmp / "videos"
        common.QUEUE = self.tmp / "edit_queue"
        jwrite(common.VIDEOS / VIDEO / "video.json", {"title": "Flow"})
        import validate
        self._check = validate.check
        validate.check = lambda v, final=False, scene_ids=None: {"ok": True, "errors": [], "warnings": []}

    def tearDown(self):
        import validate
        validate.check = self._check
        common.VIDEOS, common.QUEUE = self._old
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_scenes_already_waiting_are_not_queued_twice(self):
        r1 = common.queue_scenes(VIDEO, ["s01", "s02"])
        r2 = common.queue_scenes(VIDEO, ["s02", "s03"])
        self.assertEqual(r1["queued"], ["s01", "s02"])
        self.assertEqual(r2["queued"], ["s03"])
        self.assertEqual(r2["already_waiting"], ["s02"])
        reqs = [jread(f) for f in (common.QUEUE / "render_requests").glob("*.json")]
        self.assertEqual(sorted(s for r in reqs for s in r["scenes"]), ["s01", "s02", "s03"])
        self.assertTrue(all(r["video"] == VIDEO for r in reqs))


if __name__ == "__main__":
    unittest.main()
