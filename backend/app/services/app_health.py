"""App health report for Claude (2 Dec 2026). Every 15 s the backend (running on Saud's Mac) writes
edit_queue/_app_health.json: that it is alive, whether the website answers, keys present (never the keys),
tools found (ffmpeg, node), Remotion installed, free disk, waiting jobs/renders. Every 10 min it also checks that the
OpenAI and ElevenLabs keys are accepted (free account calls, no generation). Claude reads it with `cli.py doctor`
(Claude's own shell cannot see the Mac's localhost)."""
import asyncio
import json
import logging
import os
import shutil
import time

from app.config import get_settings
from app.services.video_library import PROJECT_ROOT

log = logging.getLogger("app_health")
OUT = PROJECT_ROOT / "edit_queue" / "_app_health.json"
PATH = os.pathsep.join([os.environ.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin"])
_remote: dict = {"at": 0.0}


async def _port_open(port: int) -> bool:
    try:
        _, w = await asyncio.wait_for(asyncio.open_connection("127.0.0.1", port), timeout=2)
        w.close()
        return True
    except Exception:  # noqa: BLE001
        return False


async def _check_keys() -> dict:
    """Ask OpenAI and ElevenLabs whether the keys work (no generation, no cost). Reasons in plain words."""
    import httpx
    s = get_settings()
    out: dict = {}
    async with httpx.AsyncClient(timeout=15) as c:
        if s.OPENAI_API_KEY:
            try:
                r = await c.get("https://api.openai.com/v1/models", headers={"Authorization": f"Bearer {s.OPENAI_API_KEY}"})
                out["openai"] = {"ok": r.status_code == 200, **({} if r.status_code == 200 else {"error": f"OpenAI answered {r.status_code}"})}
            except Exception as e:  # noqa: BLE001
                out["openai"] = {"ok": None, "error": f"could not reach OpenAI ({type(e).__name__})"}
        if s.ELEVENLABS_API_KEY:
            try:
                r = await c.get("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": s.ELEVENLABS_API_KEY})
                if r.status_code == 200:
                    j = r.json()
                    out["elevenlabs"] = {"ok": True, "characters_left": (j.get("character_limit") or 0) - (j.get("character_count") or 0),
                                         "tier": j.get("tier")}
                else:
                    out["elevenlabs"] = {"ok": None if r.status_code == 401 and "permission" in r.text.lower() else False,
                                         "error": f"ElevenLabs answered {r.status_code}"
                                                  + (" (key has no user_read permission: speech may still work)" if "permission" in r.text.lower() else "")}
            except Exception as e:  # noqa: BLE001
                out["elevenlabs"] = {"ok": None, "error": f"could not reach ElevenLabs ({type(e).__name__})"}
    return out


def _env_has(name: str) -> bool:
    """True if backend/.env sets this key to something (the value is never read out)."""
    try:
        for line in (PROJECT_ROOT / "backend" / ".env").read_text(encoding="utf-8", errors="replace").splitlines():
            if line.strip().startswith(name + "=") and line.split("=", 1)[1].strip():
                return True
    except OSError:
        pass
    return bool(os.environ.get(name))


def _started_by() -> str:
    """Where the app was started. Inside an editor's terminal (Antigravity, VS Code, Cursor) the hidden Chrome that
    Remotion uses crashes at launch (seen 2 Dec 2026), so renders fail; Terminal, iTerm or autostart are fine."""
    if os.environ.get("XPC_SERVICE_NAME", "").startswith("com.saud.videoapp"):
        return "autostart"
    b = os.environ.get("__CFBundleIdentifier", "")
    if b in ("com.apple.Terminal", "com.googlecode.iterm2") or not b:
        return "terminal"
    return f"editor:{b}"


def _report(frontend_up: bool) -> dict:
    s = get_settings()
    q = PROJECT_ROOT / "edit_queue" / "render_requests"
    inbox = PROJECT_ROOT / "backend" / "claude_jobs" / "inbox"
    du = shutil.disk_usage(PROJECT_ROOT)
    return {
        "at": time.time(), "backend": True, "frontend": frontend_up,
        "started_by": _started_by(),
        "env": {k: os.environ.get(k, "")[:60] for k in ("XPC_SERVICE_NAME", "TERM", "TERM_PROGRAM", "__CFBundleIdentifier")},
        "frontend_port": int(os.environ.get("FRONTEND_PORT") or 3010),
        "keys_present": {"openai": bool(s.OPENAI_API_KEY), "elevenlabs": bool(s.ELEVENLABS_API_KEY),
                         "wavespeed": _env_has("WAVESPEED_API_KEY")},
        "keys_checked": {k: v for k, v in _remote.items() if k != "at"}, "keys_checked_at": _remote.get("at"),
        "tools": {t: bool(shutil.which(t, path=PATH)) for t in ("ffmpeg", "ffprobe", "node", "npx")},
        "remotion_installed": (PROJECT_ROOT / "studio" / "node_modules" / "@remotion").exists(),
        "disk_free_gb": round(du.free / 1e9, 1),
        "jobs_waiting": len(list(inbox.glob("*.json"))) if inbox.exists() else 0,
        "renders_waiting": len(list(q.glob("*.json"))) if q.exists() else 0,
        "rendering": len(list(q.glob("*.running"))) if q.exists() else 0,
    }


async def run() -> None:
    while True:
        try:
            if time.time() - _remote["at"] > 600:
                _remote["at"] = time.time()
                try:
                    _remote.update(await _check_keys())
                except Exception:  # noqa: BLE001
                    log.warning("key check failed", exc_info=True)
            rep = await asyncio.to_thread(_report, await _port_open(int(os.environ.get("FRONTEND_PORT") or 3010)))
            OUT.parent.mkdir(parents=True, exist_ok=True)
            tmp = OUT.with_name(OUT.name + ".tmp")
            tmp.write_text(json.dumps(rep, indent=1), encoding="utf-8")
            tmp.replace(OUT)
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("health report failed", exc_info=True)
        await asyncio.sleep(15)
