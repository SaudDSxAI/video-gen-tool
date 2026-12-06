"""Checks before a render (studio_mcp/validate.py) and scene timing that follows the voice (project.retime_scenes)."""
import array
import shutil
import tempfile
import unittest
import wave
from pathlib import Path

import _paths  # noqa: F401
import project as P
import validate as VAL

PLAN = {"TOTAL": 10.0, "voice_end": 9.0,
        "clips": [{"id": "p01s01", "start": 0.2, "dur": 4.0}, {"id": "p01s02", "start": 4.45, "dur": 4.55}]}
SCENES = [{"id": "s01", "from": 0, "to": 149}, {"id": "s02", "from": 150, "to": 299}]


class CheckPlan(unittest.TestCase):
    def test_good_plan_passes(self):
        errors, warnings = VAL.check_plan(PLAN, 30, SCENES, {"TOTAL", "clips"}, None)
        self.assertEqual((errors, warnings), ([], []))

    def test_missing_key_the_composition_reads(self):
        errors, _ = VAL.check_plan(PLAN, 30, SCENES, {"TOTAL", "tokens"}, None)
        self.assertTrue(any('"tokens"' in e for e in errors))

    def test_total_must_be_a_positive_number(self):
        for bad in (None, 0, -1, "10", True):
            errors, _ = VAL.check_plan({**PLAN, "TOTAL": bad}, 30, SCENES, {"TOTAL"}, None)
            self.assertTrue(any("TOTAL must be" in e for e in errors), bad)

    def test_voice_end_after_total(self):
        errors, _ = VAL.check_plan({**PLAN, "voice_end": 10.5}, 30, SCENES, set(), None)
        self.assertTrue(any("voice_end" in e for e in errors))

    def test_last_clip_after_total(self):
        plan = {**PLAN, "clips": PLAN["clips"] + [{"id": "p02s01", "start": 9.5, "dur": 1.0}]}
        errors, _ = VAL.check_plan(plan, 30, SCENES, set(), None)
        self.assertTrue(any("last voice clip" in e for e in errors))

    def test_scenes_longer_than_the_video(self):
        errors, _ = VAL.check_plan(PLAN, 30, SCENES + [{"id": "s03", "from": 300, "to": 330}], set(), None)
        self.assertTrue(any("only 300 frames" in e for e in errors))

    def test_uncovered_end_is_a_warning(self):
        errors, warnings = VAL.check_plan({**PLAN, "TOTAL": 12.0}, 30, SCENES, set(), None)
        self.assertEqual(errors, [])
        self.assertTrue(any("in no scene" in w for w in warnings))

    def test_voice_wav_longer_than_total(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            f = tmp / "voice.wav"
            with wave.open(str(f), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
                w.writeframes(array.array("h", [0] * (48000 * 11)).tobytes())
            errors, _ = VAL.check_plan(PLAN, 30, SCENES, set(), f)
            self.assertTrue(any("voice.wav is 11.00 s" in e for e in errors))
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


class CheckScenes(unittest.TestCase):
    def test_bad_scenes(self):
        errors, warnings = VAL.check_scenes([{"id": "s01", "from": 0, "to": 10}, {"id": "s01", "from": 11, "to": 20},
                                             {"id": "s03", "from": 5.5, "to": 30}, {"from": 0, "to": 1},
                                             {"id": "s05", "from": 40, "to": 30}])
        self.assertTrue(any("two scenes are called s01" in e for e in errors))
        self.assertTrue(any("s03" in e and "whole frame" in e for e in errors))
        self.assertTrue(any("no id" in e for e in errors))
        self.assertTrue(any("s05" in e and "not a valid range" in e for e in errors))

    def test_overlap_and_gap_are_warnings(self):
        errors, warnings = VAL.check_scenes([{"id": "a", "from": 0, "to": 10}, {"id": "b", "from": 10, "to": 20},
                                             {"id": "c", "from": 25, "to": 30}])
        self.assertEqual(errors, [])
        self.assertTrue(any("overlap" in w for w in warnings))
        self.assertTrue(any("21..24" in w for w in warnings))


class RetimeScenes(unittest.TestCase):
    CFG = {"remotion": {"fps": 30}, "scenes": [
        {"id": "s01", "from": 0, "to": 99, "voice_from": "p01s01"},
        {"id": "s02", "from": 100, "to": 199, "voice_from": "p01s02"},
        {"id": "s03", "from": 200, "to": 299}]}

    def test_scenes_follow_the_voice_and_end_at_total(self):
        new, notes = P.retime_scenes(self.CFG, PLAN)
        s = new["scenes"]
        self.assertEqual(s[0]["from"], 0)
        self.assertEqual(s[1]["from"], round((4.45 - 0.15) * 30))   # 0.15 s lead before its sentence
        self.assertEqual(s[0]["to"], s[1]["from"] - 1)              # no gaps, no overlaps
        self.assertEqual(s[2]["from"], 200)                         # no voice_from: start kept
        self.assertEqual(s[2]["to"], 299)                           # last scene ends at TOTAL (10 s x 30 - 1)
        self.assertEqual(notes, [])
        self.assertEqual(self.CFG["scenes"][1]["from"], 100)        # the input is not changed

    def test_without_voice_from_only_the_end_moves(self):
        cfg = {"remotion": {"fps": 30}, "scenes": [{"id": "a", "from": 0, "to": 50}, {"id": "b", "from": 51, "to": 120}]}
        new, _ = P.retime_scenes(cfg, {"TOTAL": 7.0})
        self.assertEqual([(s["from"], s["to"]) for s in new["scenes"]], [(0, 50), (51, 209)])

    def test_unknown_sentence_id_is_reported(self):
        cfg = {"remotion": {"fps": 30}, "scenes": [{"id": "a", "from": 0, "to": 50, "voice_from": "nope"}]}
        _, notes = P.retime_scenes(cfg, PLAN)
        self.assertTrue(notes and "nope" in notes[0])

    def test_impossible_timing_raises(self):
        cfg = {"remotion": {"fps": 30}, "scenes": [{"id": "a", "from": 0, "to": 10, "voice_from": "p01s01"},
                                                   {"id": "b", "from": 11, "to": 20, "voice_from": "p01s02"},
                                                   {"id": "c", "from": 21, "to": 30, "voice_from": "p01s01"}]}
        with self.assertRaises(ValueError):
            P.retime_scenes(cfg, PLAN)


if __name__ == "__main__":
    unittest.main()
