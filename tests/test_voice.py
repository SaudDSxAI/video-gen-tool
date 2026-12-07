"""Voice tool (studio_mcp/voice.py): script -> sentences, waveform trimming, layout, word times, and the real
assembly with ffmpeg (skipped when ffmpeg is missing)."""
import array
import json
import math
import shutil
import tempfile
import unittest
import wave
from pathlib import Path

import _paths  # noqa: F401
import voice as V

SR = V.SR


def tone(seconds: float, amp: int = 8000, freq: float = 440.0) -> list[int]:
    n = int(round(seconds * SR))
    return [int(amp * math.sin(2 * math.pi * freq * i / SR)) for i in range(n)]


def silence(seconds: float) -> list[int]:
    return [0] * int(round(seconds * SR))


def write_wav(path: Path, samples: list[int]) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", samples).tobytes())


class ScriptToSentences(unittest.TestCase):
    def test_paragraphs_and_sentence_ids(self):
        lines, warns = V.script_lines("# Title\n\nFirst sentence here. Second one follows now!\n\nNew paragraph starts. And ends here.")
        self.assertEqual([l["id"] for l in lines], ["p01s01", "p01s02", "p02s01", "p02s02"])
        self.assertEqual(lines[0]["text"], "First sentence here.")
        self.assertEqual(lines[2]["para"], 2)
        self.assertEqual(warns, [])

    def test_headings_notes_and_markdown_removed(self):
        lines, warns = V.script_lines("## Hook\n> note for me\n**Bold** words [pause] stay spoken.\n<!-- hidden -->\n| a | b |")
        self.assertEqual([l["text"] for l in lines], ["Bold words stay spoken."])
        self.assertTrue(warns and "bracket" in warns[0])

    def test_abbreviations_and_decimals_do_not_split(self):
        s = V.split_sentences("Dr. Smith uses e.g. Python 3.5 daily. It works vs. the old way. Done now.")
        self.assertEqual(s, ["Dr. Smith uses e.g. Python 3.5 daily.", "It works vs. the old way. Done now."])

    def test_short_pieces_join_the_sentence_before(self):
        self.assertEqual(V.split_sentences("This is a full sentence. Yes. Another full sentence here."),
                         ["This is a full sentence. Yes.", "Another full sentence here."])
        self.assertEqual(V.split_sentences("Hi. This is the real first sentence."), ["Hi. This is the real first sentence."])


class Waveform(unittest.TestCase):
    def test_speech_bounds_from_energy(self):
        rms = V.frame_rms(silence(0.5) + tone(1.0) + silence(0.3))
        a, b = V.speech_bounds(rms)
        self.assertAlmostEqual(a, 0.5, delta=0.011)
        self.assertAlmostEqual(b, 1.5, delta=0.011)

    def test_silence_and_single_click_are_not_speech(self):
        self.assertIsNone(V.speech_bounds(V.frame_rms(silence(1.0))))
        click = silence(0.5) + [20000] * 40 + silence(0.5)          # < one 10 ms frame
        self.assertIsNone(V.speech_bounds(V.frame_rms(click)))

    def test_long_pause_inside_is_reported_not_cut(self):
        rms = V.frame_rms(tone(0.5) + silence(0.8) + tone(0.5))
        pauses = V.pauses_inside(rms, 0.0, 1.8)
        self.assertEqual(len(pauses), 1)
        self.assertAlmostEqual(pauses[0][0], 0.5, delta=0.02)
        self.assertAlmostEqual(pauses[0][1], 0.8, delta=0.02)

    def test_layout_gaps_and_total(self):
        cfg = {**V.DEFAULTS}
        lay = V.layout([{"id": "a", "para": 1, "dur": 1.0, "text": "x"}, {"id": "b", "para": 1, "dur": 2.0, "text": "y"},
                        {"id": "c", "para": 2, "dur": 0.5, "text": "z"}], cfg)
        self.assertEqual([c["start"] for c in lay["clips"]], [0.2, 1.45, 3.95])
        self.assertEqual(lay["voice_end"], 4.45)
        self.assertEqual(lay["TOTAL"], 5.45)


class WordTimes(unittest.TestCase):
    CLIPS = [{"id": "p01s01", "start": 1.0, "dur": 2.0, "text": "Hello brave new world."},
             {"id": "p01s02", "start": 3.25, "dur": 1.0, "text": "Bye now."}]

    def test_words_stay_inside_their_clip_and_in_order(self):
        heard = [{"word": "hello", "start": 1.1, "end": 1.4}, {"word": "brave", "start": 1.5, "end": 1.8},
                 {"word": "world", "start": 2.4, "end": 2.9},
                 {"word": "bye", "start": 3.0, "end": 3.5}, {"word": "now", "start": 3.6, "end": 4.6}]
        tokens, missing = V.map_words(self.CLIPS, heard)
        self.assertEqual([t["w"] for t in tokens], ["Hello", "brave", "new", "world", "Bye", "now"])
        self.assertEqual(missing, [{"clip": "p01s01", "w": "new"}])
        for t in tokens:
            c = next(c for c in self.CLIPS if c["id"] == t["clip"])
            self.assertGreaterEqual(t["t0"], c["start"])
            self.assertLessEqual(t["t1"], c["start"] + c["dur"] + 1e-9)
        new = tokens[2]
        self.assertGreaterEqual(new["t0"], tokens[1]["t1"] - 1e-9)   # the missed word is placed between its neighbours
        self.assertLessEqual(new["t1"], tokens[3]["t0"] + 1e-9)
        self.assertGreaterEqual(tokens[4]["t0"], 3.25)                # "bye" heard early is clamped into its own clip

    def test_late_whisper_word_snaps_to_real_onset(self):
        rms = V.frame_rms(silence(1.0) + tone(0.5) + silence(0.2) + tone(0.5))   # onsets at 1.0 and 1.7
        clips = [{"id": "x", "start": 0.9, "dur": 1.5, "text": "one two"}]
        heard = [{"word": "one", "start": 1.25, "end": 1.45}, {"word": "two", "start": 1.9, "end": 2.2}]
        tokens, _ = V.map_words(clips, heard, rms)
        self.assertAlmostEqual(tokens[0]["t0"], 1.0, delta=0.011)
        self.assertAlmostEqual(tokens[1]["t0"], 1.7, delta=0.011)


@unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
class Assembly(unittest.TestCase):
    """The real thing: sentence wavs with silence around them -> voice.wav + plan.json."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.studio = self.tmp / "studio"
        self.wavs = self.tmp / "wavs"
        self.wavs.mkdir()
        self._old = V.STUDIO
        V.STUDIO = self.studio
        self.lines = [{"id": "p01s01", "text": "One.", "para": 1}, {"id": "p01s02", "text": "Two.", "para": 1},
                      {"id": "p02s01", "text": "Three.", "para": 2}]
        for ln in self.lines:     # 0.5 s silence, 1.0 s sound, 0.6 s silence
            write_wav(self.wavs / f"{ln['id']}.wav", silence(0.5) + tone(1.0) + silence(0.6))

    def tearDown(self):
        V.STUDIO = self._old
        shutil.rmtree(self.tmp, ignore_errors=True)

    def _wav_secs(self, p: Path) -> float:
        with wave.open(str(p), "rb") as w:
            self.assertEqual(w.getframerate(), 48000)
            return w.getnframes() / w.getframerate()

    def test_trim_gaps_total(self):
        (self.studio / "public" / "demo").mkdir(parents=True)
        (self.studio / "public" / "demo" / "plan.json").write_text(json.dumps({"title": "kept", "tokens": [1]}), encoding="utf-8")
        cfg = {**V.DEFAULTS}
        rep = V.assemble("General/001_x", "demo", self.lines, self.wavs, cfg)
        plan = json.loads((self.studio / "public" / "demo" / "plan.json").read_text(encoding="utf-8"))
        piece = 1.0 + V.PAD_BEFORE + V.PAD_AFTER                     # sound + safety margins, edge silence gone
        for c in plan["clips"]:
            self.assertAlmostEqual(c["dur"], piece, delta=0.025)
        st = [c["start"] for c in plan["clips"]]
        self.assertAlmostEqual(st[0], 0.2, delta=1e-6)
        self.assertAlmostEqual(st[1] - (st[0] + plan["clips"][0]["dur"]), 0.25, delta=1e-3)   # sentence gap
        self.assertAlmostEqual(st[2] - (st[1] + plan["clips"][1]["dur"]), 0.5, delta=1e-3)    # paragraph gap
        self.assertAlmostEqual(plan["TOTAL"], plan["voice_end"] + 1.0, delta=1e-6)
        self.assertAlmostEqual(self._wav_secs(self.studio / "public" / "demo" / "voice.wav"), plan["TOTAL"], delta=1 / 48000 + 1e-6)
        self.assertEqual(plan["title"], "kept")                     # other keys are kept
        self.assertNotIn("tokens", plan)                             # old word times dropped: the clips changed
        self.assertTrue(rep["clips_changed"])

    def test_channel_speed_is_applied(self):
        cfg = {**V.DEFAULTS, "atempo": 1.25}
        V.assemble("General/001_x", "fast", self.lines, self.wavs, cfg)
        plan = json.loads((self.studio / "public" / "fast" / "plan.json").read_text(encoding="utf-8"))
        piece = (1.0 + V.PAD_BEFORE + V.PAD_AFTER) / 1.25
        for c in plan["clips"]:
            self.assertAlmostEqual(c["dur"], piece, delta=0.03)
        self.assertEqual(plan["voice"]["atempo"], 1.25)

    def test_silent_sentence_is_refused(self):
        write_wav(self.wavs / "p01s02.wav", silence(1.0))
        with self.assertRaises(RuntimeError):
            V.assemble("General/001_x", "demo", self.lines, self.wavs, {**V.DEFAULTS})

    def test_missing_sentence_is_refused_and_nothing_written(self):
        (self.wavs / "p01s02.wav").unlink()
        with self.assertRaises(FileNotFoundError) as cm:
            V.assemble("General/001_x", "demo", self.lines, self.wavs, {**V.DEFAULTS})
        self.assertIn("p01s02", str(cm.exception))
        self.assertFalse((self.studio / "public" / "demo" / "voice.wav").exists())


@unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
class VoiceStep(unittest.TestCase):
    """Audit C1 / C4: the whole step (V.build) with the app's job runner replaced by a folder of sentence files."""

    def setUp(self):
        import project
        self.tmp = Path(tempfile.mkdtemp())
        self.video = self.tmp / "General" / "001_x"
        (self.video / "script").mkdir(parents=True)
        (self.video / "video.json").write_text(json.dumps({"channel": "General", "remotion": {"public": "demo"}}), encoding="utf-8")
        (self.video / "script" / "approved.md").write_text("One sentence here. Two sentence here.\n\nThree sentence here.\n", encoding="utf-8")
        self.jobs = self.tmp / "job"
        self.jobs.mkdir()
        self.studio = self.tmp / "studio"
        (self.studio / "claude_memory").mkdir(parents=True)
        (self.studio / "claude_memory" / "channels.json").write_text(json.dumps({"General": {"max_seconds": 2}}), encoding="utf-8")
        self.state = {"state": "done"}
        self._saved = {k: getattr(V, k) for k in ("video_dir", "submit_job", "wait_job", "job_dir", "STUDIO")}
        self._resync = project.resync
        V.video_dir = lambda v: self.video
        V.submit_job = lambda v, n, j: self.jobs
        V.wait_job = lambda v, n, s: self.state
        V.job_dir = lambda v, n: self.jobs
        V.STUDIO = self.studio
        project.resync = lambda v, *a, **k: {"ok": True}

    def tearDown(self):
        import project
        for k, v in self._saved.items():
            setattr(V, k, v)
        project.resync = self._resync
        shutil.rmtree(self.tmp, ignore_errors=True)

    def _wavs(self, ids):
        for i in ids:
            write_wav(self.jobs / f"{i}.wav", silence(0.3) + tone(1.0) + silence(0.3))

    def test_failed_half_way_names_the_sentence(self):
        self._wavs(["p01s01"])
        self.state = {"state": "failed", "error": "ElevenLabs answered 500"}
        r = V.build("General/001_x", words=False)
        self.assertFalse(r["ok"])
        self.assertIn("p01s02", r["error"])
        self.assertEqual(r["missing_sentences"], ["p01s02", "p02s01"])
        self.assertFalse((self.studio / "public" / "demo" / "voice.wav").exists())

    def test_done_but_a_sentence_missing_is_refused(self):
        self._wavs(["p01s01", "p02s01"])
        r = V.build("General/001_x", words=False)
        self.assertFalse(r["ok"])
        self.assertIn("p01s02", r["error"])
        self.assertFalse((self.studio / "public" / "demo" / "voice.wav").exists())

    def test_too_long_for_the_channel_is_said_at_voice_time(self):
        self._wavs(["p01s01", "p01s02", "p02s01"])
        r = V.build("General/001_x", words=False)
        self.assertTrue(r["ok"], r)
        self.assertIn("at most 2 s", r["too_long"])
        self.assertIn(r["too_long"], r["warnings"])


if __name__ == "__main__":
    unittest.main()
