"""Background failures where Saud can see them (audit G1, 7 Dec 2026).

The background loops (renders, library sync, posters, Claude's jobs, health) catch their errors so one bad file never
stops the app -- but until now the error went only into logs/backend.log, so the screen still looked fine. Every
WARNING or ERROR they log is now also kept in edit_queue/_app_problems.json (the last 50, the same message counted
once with a count), and the Home page's system panel and `cli.py doctor` show the recent ones in plain words."""
from __future__ import annotations

import json
import logging
import os
import re
import tempfile
import threading
import time
from pathlib import Path

from app.services.video_library import PROJECT_ROOT

OUT = PROJECT_ROOT / "edit_queue" / "_app_problems.json"
KEEP = 50
SKIP = ("uvicorn", "httpx", "httpcore", "watchfiles", "sqlalchemy", "asyncio", "multipart", "passlib")
_lock = threading.Lock()


def _clean(s: str, n: int) -> str:
    s = re.sub(r"\?(?=[\w.%-]+=)[^\s'\"]+", "?…", s)    # URL query strings can carry keys / tokens: never stored
    s = re.sub(r"(?i)(key|token|secret|password)=\S+", r"\1=…", s)
    return " ".join(s.split())[:n]


def _read() -> list[dict]:
    try:
        data = json.loads(OUT.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, ValueError):
        return []


def record(where: str, text: str, error: str | None = None) -> None:
    """Keep one problem (same where + text = one entry with a count). Never raises."""
    try:
        with _lock:
            items = _read()
            now = time.time()
            for it in items:
                if it.get("where") == where and it.get("text") == text:
                    it.update(last=now, count=int(it.get("count") or 1) + 1, error=error or it.get("error"))
                    break
            else:
                items.append({"where": where, "text": text, "error": error, "first": now, "last": now, "count": 1})
            items = sorted(items, key=lambda x: x.get("last") or 0)[-KEEP:]
            OUT.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp = tempfile.mkstemp(dir=OUT.parent, prefix=".app_problems.", suffix=".tmp")
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(items, fh, indent=1, ensure_ascii=False)
            os.replace(tmp, OUT)
    except Exception:  # noqa: BLE001 -- the recorder must never break the code that is reporting a problem
        pass


def recent(hours: float = 12, path: Path | None = None) -> list[dict]:
    """Problems seen in the last `hours`, newest first."""
    try:
        items = json.loads((path or OUT).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    cut = time.time() - hours * 3600
    return sorted((i for i in items if isinstance(i, dict) and (i.get("last") or 0) >= cut),
                  key=lambda x: x.get("last") or 0, reverse=True)


class Recorder(logging.Handler):
    """logging handler: WARNING and above from the app's own loggers -> record()."""

    def __init__(self) -> None:
        super().__init__(level=logging.WARNING)

    def emit(self, rec: logging.LogRecord) -> None:
        if rec.name.startswith(SKIP):
            return
        try:
            text = _clean(rec.getMessage(), 300)
            err = None
            if rec.exc_info and rec.exc_info[1] is not None:
                ex = rec.exc_info[1]
                err = _clean(f"{type(ex).__name__}: {ex}", 300)
            record(rec.name, text, err)
        except Exception:  # noqa: BLE001
            pass


def install() -> None:
    root = logging.getLogger()
    if not any(isinstance(h, Recorder) for h in root.handlers):
        root.addHandler(Recorder())
