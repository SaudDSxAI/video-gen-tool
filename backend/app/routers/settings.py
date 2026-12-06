from fastapi import APIRouter, Depends

from app.config import get_settings
from app.deps import get_current_user
from app.models.user import User
from app.schemas import SettingsOut

router = APIRouter(prefix="/settings", tags=["settings"])
settings = get_settings()


@router.get("", response_model=SettingsOut)
async def get_settings_(user: User = Depends(get_current_user)):
    """Reports whether the server has an OpenAI key configured. There's
    nothing to update here -- the key itself lives only in the backend's
    OPENAI_API_KEY environment variable."""
    return SettingsOut(
        has_api_key=bool(settings.OPENAI_API_KEY),
        has_elevenlabs_key=bool(settings.ELEVENLABS_API_KEY),
        storage="s3" if settings.uses_s3 else "local",
    )


# ---------------------------------------------------------------- channel settings (2 Dec 2026)
# studio/claude_memory/channels.json holds each channel's defaults (size, length, ElevenLabs voice). Claude copies them into
# a new video's video.json. Editing one channel here never touches the others. Rules text stays in CHANNEL_*.md.
import json as _json  # noqa: E402
from pathlib import Path as _Path  # noqa: E402

from fastapi import HTTPException  # noqa: E402

_MEM = _Path(__file__).resolve().parents[3] / "studio" / "claude_memory"
_CHANNELS = _MEM / "channels.json"
_EDITABLE = {"width": int, "height": int, "fps": int, "max_seconds": int, "format": str, "tts": str, "voice_id": str,
             "voice_name": str, "tts_model": str, "stability": float, "similarity": float, "atempo": float}


def _load_channels() -> dict:
    return _json.loads(_CHANNELS.read_text(encoding="utf-8"))


@router.get("/channels")
async def get_channels(user: User = Depends(get_current_user)):
    data = _load_channels()
    out = []
    for name, cfg in data.items():
        if name.startswith("_"):
            continue
        rules = _MEM / str(cfg.get("rules_file") or "")
        out.append({"name": name, "settings": {k: v for k, v in cfg.items() if not k.startswith("_")},
                    "rules": rules.read_text(encoding="utf-8") if rules.is_file() else None,
                    "rules_file": cfg.get("rules_file")})
    return {"channels": out, "editable": list(_EDITABLE)}


@router.put("/channels/{name}")
async def put_channel(name: str, body: dict, user: User = Depends(get_current_user)):
    data = _load_channels()
    if name not in data or name.startswith("_"):
        raise HTTPException(404, f"No channel called {name}.")
    cfg = dict(data[name])
    for k, v in body.items():
        if k not in _EDITABLE:
            raise HTTPException(400, f"{k} can't be changed here.")
        if v in (None, ""):
            cfg.pop(k, None)
            continue
        try:
            cfg[k] = _EDITABLE[k](v)
        except (TypeError, ValueError):
            raise HTTPException(400, f"{k} must be a {'whole number' if _EDITABLE[k] is int else 'number'}.") from None
    if cfg.get("tts") not in (None, "elevenlabs", "openai"):
        raise HTTPException(400, "Voice provider must be elevenlabs or openai.")
    data[name] = cfg
    tmp = _CHANNELS.with_suffix(".tmp")
    tmp.write_text(_json.dumps(data, indent=2), encoding="utf-8")
    tmp.replace(_CHANNELS)
    return {"saved": True, "name": name, "settings": cfg}
