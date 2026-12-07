"""Audit H: the app's one job queue runs the project's own shell scripts (3D / parts renders) -- with the rules,
proof (expect files), stop and time limit -- and doctor / check --all / Home can see waiting, running and failed jobs."""
import asyncio
import json
import os
import shutil
import tempfile
import time
import unittest
from pathlib import Path

import _paths  # noqa: F401
from app.services import script_jobs as S
from app.services import video_library as L

ROOT = Path(__file__).resolve().parents[1]
HAS_BASH = bool(shutil.which("bash"))


class Rules(unittest.TestCase):
    def setUp(self):
        self.dir = ROOT / "tests" / "_tmp_script_jobs"
        self.dir.mkdir(exist_ok=True)
        self.sh = self.dir / "ok.sh"
        self.sh.write_text("echo hi\n", encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_good_job(self):
        spec = S.parse({"script": "tests/_tmp_script_jobs/ok.sh", "args": ["--fast", 3], "timeout": 99999,
                        "expect": ["tests/_tmp_script_jobs/out.png"]})
        self.assertEqual(spec["args"], ["--fast", "3"])
        self.assertEqual(spec["cwd"], self.sh.resolve().parent)
        self.assertEqual(spec["timeout"], S.MAX_TIMEOUT)          # capped at 6 h
        self.assertEqual(spec["label"], "ok")

    def test_refusals(self):
        bad = [
            {"script": "../outside.sh"},                              # outside the project
            {"script": "backend/app/main.py"},                        # the app itself
            {"script": "backend/run.sh"},                             # backend/ is blocked
            {"script": ".git/hooks/x.sh"},                            # hidden / git
            {"script": "tests/_tmp_script_jobs/missing.sh"},          # does not exist
            {"script": "tests/test_script_jobs.py"},                  # not a .sh
            {"script": "tests/_tmp_script_jobs/ok.sh", "args": "rm -rf /"},   # a shell string, not a list
            {"script": "tests/_tmp_script_jobs/ok.sh", "cwd": "/"},           # cwd outside
            {"script": "tests/_tmp_script_jobs/ok.sh", "expect": ["../x.png"]},
            {"script": "tests/_tmp_script_jobs/ok.sh", "timeout": "soon"},
            {"script": None},
        ]
        for job in bad:
            with self.assertRaises(S.Refused, msg=str(job)):
                S.parse(job)

    def test_secrets_not_passed(self):
        os.environ["SOME_API_KEY"] = "x"
        try:
            env = S._env("j1", None)
        finally:
            del os.environ["SOME_API_KEY"]
        self.assertNotIn("SOME_API_KEY", env)
        self.assertEqual(env["VGP_JOB"], "j1")


@unittest.skipUnless(HAS_BASH, "bash is not installed")
class RealRun(unittest.TestCase):
    """Runs real tiny scripts through script_jobs.run, with the queue files in a temp folder."""

    def setUp(self):
        self.dir = ROOT / "tests" / "_tmp_script_jobs"
        self.dir.mkdir(exist_ok=True)
        self.q = Path(tempfile.mkdtemp())
        self._old = (S.ROOT, S.INBOX, S.HISTORY, S.RUNNING, L.JOBS_ROOT)
        S.ROOT, S.INBOX, S.HISTORY, S.RUNNING = self.q, self.q / "inbox", self.q / "jobs.jsonl", self.q / "_running_script.json"
        L.JOBS_ROOT = self.q
        S.INBOX.mkdir()

    def tearDown(self):
        S.ROOT, S.INBOX, S.HISTORY, S.RUNNING, L.JOBS_ROOT = self._old
        shutil.rmtree(self.dir, ignore_errors=True)
        shutil.rmtree(self.q, ignore_errors=True)

    def _script(self, name, body):
        f = self.dir / name
        f.write_bytes(body.encode())          # LF endings, as on the Mac
        return f"tests/_tmp_script_jobs/{name}"

    def _run(self, job, name="j"):
        folder = self.q / "out" / name
        return asyncio.run(S.run(job, folder, name)), folder

    def _history(self):
        return [json.loads(x) for x in S.HISTORY.read_text(encoding="utf-8").splitlines()]

    def test_done_with_expect_file(self):
        s = self._script("make.sh", 'echo "making $1"\nprintf png > "$1"\n')
        files, folder = self._run({"script": s, "args": ["made.png"], "expect": ["tests/_tmp_script_jobs/made.png"]})
        self.assertEqual(files, ["log.txt", "tests/_tmp_script_jobs/made.png"])
        self.assertIn("making made.png", (folder / "log.txt").read_text(encoding="utf-8"))
        h = self._history()[-1]
        self.assertEqual((h["state"], h["kind"], h["label"]), ("done", "script", "make"))
        self.assertFalse(S.RUNNING.exists())

    def test_failing_exit_shows_the_last_lines(self):
        s = self._script("bad.sh", "echo 'Error: three.js scene missing'\nexit 3\n")
        with self.assertRaises(RuntimeError) as cm:
            self._run({"script": s, "label": "3D stills"})
        self.assertIn("exit code 3", str(cm.exception))
        self.assertIn("three.js scene missing", str(cm.exception))
        self.assertNotIn("$ bash", str(cm.exception))      # the script's own words, not the app's log header
        q = L.job_queue()
        self.assertEqual(len(q["failed"]), 1)
        self.assertEqual(q["failed"][0]["label"], "3D stills")

    def test_expect_file_not_made(self):
        s = self._script("lazy.sh", "echo done\n")
        with self.assertRaises(RuntimeError) as cm:
            self._run({"script": s, "expect": ["tests/_tmp_script_jobs/never.png"]})
        self.assertIn("was not made", str(cm.exception))

    def test_old_expect_file_is_not_proof(self):
        old = self.dir / "old.png"
        old.write_bytes(b"x")
        t = time.time() - 3600
        os.utime(old, (t, t))
        s = self._script("lazy2.sh", "echo done\n")
        with self.assertRaises(RuntimeError) as cm:
            self._run({"script": s, "expect": ["tests/_tmp_script_jobs/old.png"]})
        self.assertIn("not written by this run", str(cm.exception))

    def test_timeout_stops_it(self):
        s = self._script("slow.sh", "sleep 60\n")
        t0 = time.time()
        with self.assertRaises(RuntimeError) as cm:
            self._run({"script": s, "timeout": 1})        # raised to the 10 s minimum
        self.assertIn("was stopped", str(cm.exception))
        self.assertLess(time.time() - t0, 30)

    def test_stop_request(self):
        s = self._script("slow2.sh", "sleep 60\n")
        (S.INBOX / "j.cancel").write_text("1", encoding="utf-8")
        with self.assertRaises(RuntimeError) as cm:
            self._run({"script": s})
        self.assertIn("stopped by request", str(cm.exception))
        self.assertFalse((S.INBOX / "j.cancel").exists())
        self.assertEqual(L.job_queue()["failed"], [])          # stopped on purpose: not a failure to report

    def test_a_later_success_clears_the_failure(self):
        s = self._script("flaky.sh", 'test -f "$1" || { touch "$1"; exit 1; }\n')
        with self.assertRaises(RuntimeError):
            self._run({"script": s, "args": ["flag"], "label": "parts"}, "a")
        self.assertEqual(len(L.job_queue()["failed"]), 1)
        (self.dir / "flag").unlink()
        with self.assertRaises(RuntimeError):                   # fails again: still ONE problem, the newest
            self._run({"script": s, "args": ["flag"], "label": "parts"}, "a2")
        self.assertEqual([f["id"] for f in L.job_queue()["failed"]], ["a2"])
        self._run({"script": s, "args": ["flag"], "label": "parts"}, "b")
        self.assertEqual(L.job_queue()["failed"], [])


class QueueView(unittest.TestCase):
    def setUp(self):
        self.q = Path(tempfile.mkdtemp())
        self._old = L.JOBS_ROOT
        L.JOBS_ROOT = self.q
        (self.q / "inbox").mkdir()

    def tearDown(self):
        L.JOBS_ROOT = self._old
        shutil.rmtree(self.q, ignore_errors=True)

    def test_waiting_running_failed(self):
        now = time.time()
        (self.q / "inbox" / "a.json").write_text(json.dumps({"type": "script", "label": "3D", "video": "v"}), encoding="utf-8")
        (self.q / "inbox" / "b.json").write_text(json.dumps({"type": "voice"}), encoding="utf-8")
        (self.q / "_running_script.json").write_text(json.dumps({"name": "a", "label": "3D", "started": now - 120}),
                                                    encoding="utf-8")
        lines = [{"id": "old", "state": "failed", "label": "x", "finished": now - 3 * 86400},    # too old: history
                 {"id": "f1", "state": "failed", "label": "y", "video": "v", "finished": now - 60, "error": "boom"}]
        (self.q / "jobs.jsonl").write_text("".join(json.dumps(x) + "\n" for x in lines), encoding="utf-8")
        q = L.job_queue(now)
        self.assertEqual([w["name"] for w in q["waiting"]], ["b"])     # the running one is not also "waiting"
        self.assertEqual(q["running"]["name"], "a")
        self.assertEqual(q["running"]["running_s"], 120)
        self.assertEqual([f["id"] for f in q["failed"]], ["f1"])


if __name__ == "__main__":
    unittest.main()
