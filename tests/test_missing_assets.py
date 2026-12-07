"""Audit D3 (missing assets found before the render, not minutes into it) and G1 (background failures recorded where
Saud can see them)."""
import json
import logging
import os
import shutil
import tempfile
import time
import unittest
from pathlib import Path

import _paths  # noqa: F401
import validate as V


class ImportGraph(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        (self.tmp / "parts").mkdir()
        (self.tmp / "fonts").mkdir()
        (self.tmp / "fonts" / "Ok.woff2").write_bytes(b"x")
        (self.tmp / "logo.png").write_bytes(b"x")
        (self.tmp / "parts" / "Title.tsx").write_text(
            'import "../style.css";\nimport pic from "../logo.png";\nimport gone from "../sounds/whoosh.mp3";\n'
            'export const Title = () => null;\n', encoding="utf-8")
        (self.tmp / "style.css").write_text(
            '@font-face { src: url("./fonts/Ok.woff2"); }\n@font-face { src: url(fonts/Missing.woff2); }\n'
            'body { background: url("data:image/png;base64,AAAA"); }\n', encoding="utf-8")
        (self.tmp / "main.tsx").write_text(
            'import React from "react";\nimport { Title } from "./parts/Title";\nimport { Gone } from "./parts/Gone";\n'
            '// import { Old } from "./parts/OldBackup";\n/* import x from "./also_not_used"; */\n'
            'import lottie from "@remotion/not-a-real-package-xyz";\nconst url = "https://example.com/a.png";\n',
            encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_everything_missing_is_found(self):
        g = V.import_graph([self.tmp / "main.tsx"])
        text = " | ".join(g["missing"])
        self.assertIn("parts/Gone", text)                    # code file that is not there
        self.assertIn("sounds/whoosh.mp3", text)             # a sound imported two levels down
        self.assertIn("fonts/Missing.woff2", text)           # a font in imported CSS
        self.assertNotIn("Ok.woff2", text)
        self.assertNotIn("logo.png", text)
        self.assertNotIn("OldBackup", text)                  # commented-out imports do not count
        self.assertNotIn("also_not_used", text)
        self.assertEqual(len(g["missing"]), 3, g["missing"])
        self.assertIn("@remotion/not-a-real-package-xyz", g["packages_missing"])
        self.assertIn((self.tmp / "parts" / "Title.tsx").resolve(), g["files"])

    def test_comments_do_not_count_as_plan_keys(self):
        """The real entry files say "// Length = plan.json TOTAL": that once read as a key "json" and blocked renders."""
        f = self.tmp / "entry.ts"
        f.write_text('// Length = plan.json TOTAL.\nimport plan from "../public/x/plan.json";\n'
                     'const d = plan.TOTAL * 30;  // plan.voice_end is not used\nconst u = "https://a.b/plan.json";\n',
                     encoding="utf-8")
        self.assertEqual(V._plan_keys_used([f], "public/x/plan.json"), {"TOTAL"})

    def test_extension_left_off_and_index_files(self):
        (self.tmp / "lib").mkdir()
        (self.tmp / "lib" / "index.ts").write_text('import "./util";\n', encoding="utf-8")
        (self.tmp / "lib" / "util.ts").write_text("export {};\n", encoding="utf-8")
        (self.tmp / "m2.tsx").write_text('import "./lib";\n', encoding="utf-8")
        g = V.import_graph([self.tmp / "m2.tsx"])
        self.assertEqual(g["missing"], [])
        self.assertIn((self.tmp / "lib" / "util.ts").resolve(), g["files"])


class DiskSpace(unittest.TestCase):
    """Audit G3: a render is refused BEFORE it starts when the disk is (nearly) full."""

    def test_thresholds(self):
        err, warn = V.disk_problem(stop_gb=10 ** 9, warn_gb=10 ** 9)          # more than any disk has
        self.assertIn("GB free on this disk", err)
        self.assertIsNone(warn)
        err, warn = V.disk_problem(stop_gb=0, warn_gb=10 ** 9)
        self.assertIsNone(err)
        self.assertIn("may run out of space", warn)
        self.assertEqual(V.disk_problem(stop_gb=0, warn_gb=0), (None, None))


class ProblemsRecorded(unittest.TestCase):
    """G1: a warning logged by a background loop ends up in the file the Home page and doctor read."""

    def setUp(self):
        from app.services import problems
        self.P = problems
        self.tmp = Path(tempfile.mkdtemp())
        self._out = problems.OUT
        problems.OUT = self.tmp / "_app_problems.json"

    def tearDown(self):
        self.P.OUT = self._out
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_warning_is_kept_counted_and_cleaned(self):
        h = self.P.Recorder()
        log = logging.getLogger("library_sync_test")
        log.addHandler(h)
        log.propagate = False
        try:
            for _ in range(3):
                try:
                    raise OSError("disk full")
                except OSError:
                    log.warning("could not make a poster for %s", "General/001_x", exc_info=True)
            log.info("not a problem")
            logging.getLogger("uvicorn.error").addHandler(h)
            logging.getLogger("uvicorn.error").warning("ignored")
            log.warning("upload failed https://x.test/a?token=SECRET123 key=abc")
        finally:
            log.removeHandler(h)
            logging.getLogger("uvicorn.error").removeHandler(h)
        self.assertEqual(self.P._clean("is the file complete?) ok", 99), "is the file complete?) ok")   # prose kept
        items = json.loads(self.P.OUT.read_text(encoding="utf-8"))
        self.assertEqual(len(items), 2, items)
        first = next(i for i in items if "poster" in i["text"])
        self.assertEqual(first["count"], 3)
        self.assertEqual(first["error"], "OSError: disk full")
        self.assertEqual(first["where"], "library_sync_test")
        raw = self.P.OUT.read_text(encoding="utf-8")
        self.assertNotIn("SECRET123", raw)
        self.assertNotIn("abc", raw.split("key=")[1][:4])
        self.assertEqual(len(self.P.recent(12)), 2)
        old = json.loads(raw)
        for i in old:
            i["last"] = time.time() - 13 * 3600
        self.P.OUT.write_text(json.dumps(old), encoding="utf-8")
        self.assertEqual(self.P.recent(12), [])


if __name__ == "__main__":
    unittest.main()
