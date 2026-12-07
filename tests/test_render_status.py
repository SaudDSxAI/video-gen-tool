"""Audit D1 (a scene that failed and then rendered shows success, no old error) and D2 (check reads a REAL composition
without taking the import path for a plan.json key)."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path

import _paths  # noqa: F401
import common as C
import validate as V

ROOT = Path(__file__).resolve().parents[1]


class FailedThenDone(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self._old = C.VIDEOS
        C.VIDEOS = self.tmp
        (self.tmp / "General" / "001_x" / "edit").mkdir(parents=True)
        (self.tmp / "General" / "001_x" / "video.json").write_text("{}", encoding="utf-8")

    def tearDown(self):
        C.VIDEOS = self._old
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_success_clears_the_old_error(self):
        v = "General/001_x"
        C.set_render(v, "s01", state="failed", error="Not rendered: the composition imports a missing file")
        # what render_runner writes when the scene starts again and when it finishes
        C.set_render(v, "s01", state="rendering", started=1.0, error=None)
        C.set_render(v, "s01", state="done", error=None, seconds=3.2)
        r = C.renders(v)["s01"]
        self.assertEqual(r["state"], "done")
        self.assertIsNone(r.get("error"))
        self.assertEqual(r["seconds"], 3.2)


class RealComposition(unittest.TestCase):
    def test_e2e_composition_keys(self):
        """The committed test composition: entry + component read plan.TOTAL and plan.clips, nothing else (the entry's
        comment "Length = plan.json TOTAL" and the import path itself are not keys)."""
        files = V.import_graph([ROOT / "studio" / "src" / "e2e_test_entry.ts"])["files"]
        code = [f for f in files if f.suffix in (".ts", ".tsx")]
        self.assertEqual({f.name for f in code}, {"e2e_test_entry.ts", "E2ETest.tsx"})
        self.assertEqual(V._plan_keys_used(code, "public/e2e_test/plan.json"), {"TOTAL", "clips"})

    def test_missing_plan_is_reported_as_an_import(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            (tmp / "src").mkdir()
            shutil.copyfile(ROOT / "studio" / "src" / "e2e_test_entry.ts", tmp / "src" / "e2e_test_entry.ts")
            (tmp / "src" / "e2e_test").mkdir()
            shutil.copyfile(ROOT / "studio" / "src" / "e2e_test" / "E2ETest.tsx", tmp / "src" / "e2e_test" / "E2ETest.tsx")
            g = V.import_graph([tmp / "src" / "e2e_test_entry.ts"])
            self.assertTrue(any("public/e2e_test/plan.json" in m for m in g["missing"]), g["missing"])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
