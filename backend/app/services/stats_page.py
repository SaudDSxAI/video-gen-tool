"""
The public stats page: one mobile-friendly web page with the numbers of every published video, put on Cloudflare Pages
(free) so the WhatsApp agent can send a link. The page is a snapshot (it shows when it was updated). The link has a long
secret code in it, so only people who have the link find it; the page is marked "noindex" for search engines.

Deploying uses Cloudflare's own tool (`npx wrangler pages deploy`), which needs Node.js (already needed for the animated renderer).
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import io
import json
import re
import logging
import os
import shutil
import tempfile
from pathlib import Path

import httpx

from app.config import get_settings
from app.services import storage

# app.services.stats (reading YouTube/Instagram numbers) was removed from the app. It is imported only where the
# numbers are needed (publish / auto_worker), so the Cloudflare helpers here (used by the "deploy_site" job) still work.


def _stats_module():
    try:
        from app.services import stats  # type: ignore[attr-defined]
    except ImportError:
        raise StatsPageError("The stats page can't be built: the video-stats module (app/services/stats.py) "
                             "is no longer part of the app.") from None
    return stats

log = logging.getLogger("stats_page")
TEMPLATE = Path(__file__).with_name("stats_page.html")
PLATFORMS = ("youtube", "instagram", "facebook")
KEEP = ("views", "likes", "comments", "url")
DEPLOY_TIMEOUT = 240
_LOCK = asyncio.Lock()


class StatsPageError(Exception):
    """Something went wrong while publishing the stats page. The message is safe to show."""


def share_code() -> str:
    s = get_settings()
    if s.STATS_SHARE_CODE and s.STATS_SHARE_CODE.strip():
        return "".join(ch for ch in s.STATS_SHARE_CODE.strip() if ch.isalnum() or ch in "-_")[:64]
    return hmac.new(s.JWT_SECRET.encode(), b"stats-page-link", hashlib.sha256).hexdigest()[:24]


def _thumb(key: str | None) -> str | None:
    """A tiny JPEG as a data address, so the page needs no other file."""
    if not key:
        return None
    try:
        from PIL import Image
        img = Image.open(io.BytesIO(storage.read_bytes(key))).convert("RGB")
        img.thumbnail((104, 160))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=58, optimize=True)
        return "data:image/jpeg;base64," + base64.b64encode(out.getvalue()).decode()
    except Exception:  # noqa: BLE001
        return None


def snapshot(videos) -> dict:
    stamps = [v.stats_updated_at for v in videos if v.stats_updated_at]
    rows = []
    for v in videos:
        st = v.stats or {}
        rows.append({
            "id": v.id, "title": (v.meta_title or v.title or "Video")[:120],
            "created_at": v.created_at.isoformat() if v.created_at else None,
            "thumb": _thumb(v.thumbnail_key),
            "stats": {p: {k: (st.get(p) or {}).get(k) for k in KEEP} for p in PLATFORMS if st.get(p)},
            "failed": failed_uploads(v),
            "retry": f"RETRY {v.id[:8]}",
        })
    from app.config import get_settings
    bot = re.sub(r"\D", "", get_settings().WHATSAPP_BOT_NUMBER or "")
    return {"updated_at": max(stamps).isoformat() if stamps else None, "videos": rows, "wa": bot}


def failed_uploads(v) -> list[str]:
    """Platforms where this video's upload failed (shown on the page with a Retry button)."""
    out = ["youtube"] if getattr(v, "youtube_status", None) == "failed" else []
    for p, post in (getattr(v, "social_posts", None) or {}).items():
        if isinstance(post, dict) and post.get("status") == "failed":
            out.append(p)
    return out


def render_html(data: dict) -> str:
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return TEMPLATE.read_text(encoding="utf-8").replace("__DATA__", payload)


def _node_ready() -> str:
    npx = shutil.which("npx")
    if not npx:
        raise StatsPageError("Node.js is needed to publish the stats page (it is already used for the animated videos).")
    return npx


async def _project_subdomain(client: httpx.AsyncClient, base: str, headers: dict, project: str) -> str:
    """Makes sure the Pages project exists and returns its web address (like easygo-stats.pages.dev)."""
    r = await client.get(f"{base}/pages/projects/{project}", headers=headers)
    if r.status_code == 404:
        r = await client.post(f"{base}/pages/projects", headers=headers,
                              json={"name": project, "production_branch": "main"})
    if r.status_code == 403 or r.status_code == 401:
        raise StatsPageError("Cloudflare did not accept the token. Check that it has Account > Cloudflare Pages > Edit.")
    try:
        data = r.json()
    except ValueError:
        data = {}
    if r.status_code >= 400 or not data.get("success", True):
        msg = ((data.get("errors") or [{}])[0].get("message") or f"HTTP {r.status_code}")
        raise StatsPageError(f"Cloudflare refused to set up the stats project: {msg}")
    return (data.get("result") or {}).get("subdomain") or f"{project}.pages.dev"


async def _deploy(html: str) -> str:
    s = get_settings()
    if not s.stats_page_configured:
        raise StatsPageError("The stats page isn't set up yet (CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in backend/.env).")
    npx = _node_ready()
    project = s.CLOUDFLARE_PAGES_PROJECT.strip() or "easygo-stats"
    base = f"https://api.cloudflare.com/client/v4/accounts/{s.CLOUDFLARE_ACCOUNT_ID}"
    headers = {"Authorization": f"Bearer {s.CLOUDFLARE_API_TOKEN}"}
    async with httpx.AsyncClient(timeout=30) as c:
        host = await _project_subdomain(c, base, headers, project)
    code = share_code()
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "s" / code).mkdir(parents=True)
        (root / "s" / code / "index.html").write_text(html, encoding="utf-8")
        (root / "index.html").write_text("<!doctype html><meta charset=utf-8><meta name=robots content='noindex'><title>.</title>", encoding="utf-8")
        (root / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
        (root / "_headers").write_text("/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache\n", encoding="utf-8")
        env = {**os.environ, "CLOUDFLARE_API_TOKEN": s.CLOUDFLARE_API_TOKEN, "CLOUDFLARE_ACCOUNT_ID": s.CLOUDFLARE_ACCOUNT_ID,
               "WRANGLER_SEND_METRICS": "false", "CI": "true", "NO_COLOR": "1"}
        proc = await asyncio.create_subprocess_exec(
            npx, "--yes", "wrangler@4", "pages", "deploy", str(root), "--project-name", project, "--branch", "main",
            "--commit-dirty=true", stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT, env=env)
        try:
            out, _ = await asyncio.wait_for(proc.communicate(), DEPLOY_TIMEOUT)
        except asyncio.TimeoutError:
            proc.kill()
            raise StatsPageError("Publishing the stats page took too long. Try again.") from None
    text = (out or b"").decode("utf-8", "replace")
    if proc.returncode != 0:
        log.warning("wrangler failed: %s", text[-600:])
        low = text.lower()
        if "authentication" in low or "10000" in low or "unauthorized" in low:
            raise StatsPageError("Cloudflare did not accept the token. Check that it has Account > Cloudflare Pages > Edit.")
        raise StatsPageError("Publishing the stats page failed. See the backend log for details.")
    return f"https://{host}/s/{code}/"


_LAST = {"hash": None, "at": 0.0}


def _numbers_hash(data: dict) -> str:
    """A fingerprint of the numbers only (not of the 'updated' time), to know if anything changed."""
    return hashlib.sha256(json.dumps(data["videos"], sort_keys=True, default=str).encode()).hexdigest()


async def publish(user_id: str, force_refresh: bool = False) -> str:
    """Refreshes the numbers if they are older than 10 minutes, builds the page, puts it online and returns the link."""
    import time
    stats = _stats_module()
    async with _LOCK:
        videos = await stats.refresh(user_id, max_age_minutes=10, force=force_refresh, limit=30)
        data = await asyncio.to_thread(lambda: snapshot(videos))
        html = await asyncio.to_thread(render_html, data)
        url = await _deploy(html)
        _LAST["hash"], _LAST["at"] = _numbers_hash(data), time.time()
        return url


AUTO_EVERY = 60 * 60              # look for new numbers every hour
AUTO_AT_LEAST_EVERY = 6 * 60 * 60  # put the page online again at least this often, so "Updated ..." stays recent


async def auto_worker() -> None:
    """Keeps the public page fresh by itself: every hour it reads the numbers and, if something changed (or 6 hours passed),
    updates the page. Never stops because of an error; the next hour it tries again."""
    import time
    from sqlalchemy import select
    from app.database import AsyncSessionLocal
    from app.models.user import User
    await asyncio.sleep(120)   # let the server start first
    while True:
        try:
            if get_settings().stats_page_configured:
                async with AsyncSessionLocal() as db:
                    user = (await db.execute(select(User).order_by(User.created_at.asc()))).scalars().first()
                if user:
                    stats = _stats_module()
                    async with _LOCK:
                        videos = await stats.refresh(user.id, max_age_minutes=50, limit=30)
                        data = await asyncio.to_thread(snapshot, videos)
                        changed = _numbers_hash(data) != _LAST["hash"]
                        if videos and (changed or time.time() - _LAST["at"] > AUTO_AT_LEAST_EVERY):
                            await _deploy(await asyncio.to_thread(render_html, data))
                            _LAST["hash"], _LAST["at"] = _numbers_hash(data), time.time()
                            log.info("Stats page updated by the hourly check")
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001
            log.warning("Hourly stats page update failed: %s", exc)
        await asyncio.sleep(AUTO_EVERY)
