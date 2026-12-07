"""
Claude jobs: a drop folder so an outside helper (Claude, working only on the project files) can use the app's own
OpenAI voice and image functions, which only the running app can reach.

  backend/claude_jobs/inbox/<name>.json   a job file written by the helper
  backend/claude_jobs/out/<name>/         the results (wav / image files) + status.json
                                          (a job with "video": "<video slug>" keeps them in videos/<video>/jobs/<name>,
                                           and out/<name> links there)

Job types (JSON):
  DEFAULT (2 Dec 2026): a speech job with no "provider" uses ElevenLabs. With no "voice_id" it takes the channel's voice
  (studio/claude_memory/channels.json, found from the job's "video" tag). ElevenLabs errors are NEVER switched to OpenAI.
  Same text + voice + settings as before -> the saved clip is reused from claude_jobs/voice_cache (no new charge).
  OpenAI voice only when asked for: {"type": "speech", "provider": "openai", "voice": "marin", "instructions": "...", "lines": [...]}
  ElevenLabs cloned voice: {"type": "speech", "provider": "elevenlabs", "voice_id": "<id>", "model": "eleven_v4",
   "stability": 0.5, "similarity": 0.8, "style": 0.0, "speed": 1.0, "lines": [{"id": "l01", "text": "..."}]}   (key: ELEVENLABS_API_KEY in backend/.env)
  {"type": "image", "prompt": "...", "size": "1024x1536", "quality": "high", "background": "auto", "format": "png", "count": 1, "name": "hook"}
  {"type": "images", "items": [{"name": "hook", "prompt": "..."}], "size": ..., "quality": ...}
  {"type": "import_video", "file": "videos/<Channel>/NNN_<slug>/v01_<slug>_publish.mp4", "title": "...", "topic": "...", "script": "...",
   "description": "...", "tags": ["..."], "reels_caption": "..."}   -> a finished video that shows up in the app's Videos list

  {"type": "transcribe", "file": "backend/claude_jobs/files/voice.mp3"}   -> words.json: exact start/end of every spoken word (Whisper)
  {"type": "image_edit", "file": "backend/claude_jobs/out/x/a.png", "prompt": "...", "name": "b", "size": "1024x1536", "quality": "high"}
     -> repaints/edits an existing picture with the image model (keeps its content), writes <name>.png
  {"type": "fetch_storage", "key": "uploads/audio/...mp3", "dest": "studio/public/x/music.mp3"}   -> copies a stored file (S3 or local) to the project
  {"type": "cost_report", "video": "neuron"}   -> costs.json: total + per kind for every job tagged with that video
  Any paid job can carry "video": "<tag>"; every OpenAI call is written to backend/claude_jobs/costs.jsonl (usage + USD).
  {"type": "deploy_site", "dir": "site/easygo-studio", "project": "easygo-studio"}   -> publishes that folder on Cloudflare Pages, url.txt
  {"type": "eleven_voices", "gender": "male", "search": "soft", "descriptives": ["calm"], "limit": 20}   -> voices.json + preview mp3 of each ElevenLabs library voice
  {"type": "eleven_sfx", "items": [{"name": "pop", "text": "...", "duration": 0.8}]}   -> ElevenLabs sound effects (mp3 per item)
  {"type": "eleven_music", "items": [{"name": "bed", "prompt": "...", "seconds": 170}]}   -> ElevenLabs instrumental music (mp3 per item)
  {"type": "inventory"}   -> inventory.json: music tracks (with mood labels), sound concepts, voices, palettes, videos count
  {"type": "build_sounds", "concepts": ["ui_pop", "..."]}   -> runs backend/tools/build_sound_library.py for those concepts (Freesound, CC0)
  {"type": "script", "script": "videos/<Channel>/NNN_<slug>/3d/render_stills.sh", "args": [...], "video": "<Channel>/NNN_<slug>",
   "label": "3D stills", "timeout": 3600, "expect": ["studio/public/<slug>/still_01.png"]}
     -> runs a project .sh script on the Mac (3D / parts renders; replaces blender_helper). Own lane, one at a time.
        Rules and live state: services/script_jobs.py. Claude: `cli.py run-script` / `job` / `jobs` / `job-stop`.

status.json: {"state": "running" | "done" | "failed", "files": [...], "error": "..."}
Nothing here is reachable from the web: the app only reads the folder on its own disk.
"""
import asyncio
import json
import logging
import shutil
from pathlib import Path

from app.config import get_settings
from app.services.openai_client import generate_images, generate_speech

log = logging.getLogger("claude_jobs")
ROOT = Path(__file__).resolve().parents[2] / "claude_jobs"
INBOX = ROOT / "inbox"
OUT = ROOT / "out"
DONE = ROOT / "done"
POLL_SECONDS = 2


def _safe(name: str) -> str:
    return "".join(c if c.isalnum() or c in "-_." else "_" for c in str(name))[:80] or "item"


COSTS = ROOT / "costs.jsonl"     # one line per paid OpenAI call: what was made, the usage OpenAI reported, and the cost in USD


def _usage_dict(u) -> dict:
    if u is None:
        return {}
    try:
        return u.model_dump() if hasattr(u, "model_dump") else dict(u)
    except Exception:  # noqa: BLE001
        return {}


def _image_cost(usage: dict, size: str, quality: str) -> float:
    from app.services import pricing
    if usage.get("output_tokens"):
        det = usage.get("input_tokens_details") or {}
        text_in = det.get("text_tokens", usage.get("input_tokens", 0) - det.get("image_tokens", 0))
        return (text_in * pricing.IMAGE_TEXT_IN_PER_TOKEN + det.get("image_tokens", 0) * pricing.IMAGE_IMAGE_IN_PER_TOKEN
                + usage["output_tokens"] * pricing.IMAGE_OUT_PER_TOKEN)
    return pricing.image_price(size, quality)      # OpenAI gave no token counts: the price table


def _audio_seconds(path: Path) -> float:
    import subprocess
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True, timeout=60)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def _record(job_name: str, video: str | None, kind: str, item: str, cost: float, usage: dict | None = None, **extra) -> float:
    row = {"at": __import__("time").strftime("%Y-%m-%d %H:%M:%S"), "job": job_name, "video": video or "", "kind": kind,
           "item": item, "cost_usd": round(cost, 6), "usage": usage or {}, **extra}
    with COSTS.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(row) + "\n")
    return cost


def _job_cost(job_name: str) -> float:
    if not COSTS.exists():
        return 0.0
    total = 0.0
    for line in COSTS.read_text(encoding="utf-8").splitlines():
        try:
            r = json.loads(line)
        except ValueError:
            continue
        if r.get("job") == job_name:
            total += r["cost_usd"]
    return round(total, 5)


def video_costs(video: str) -> dict:
    """Total and per-kind cost of every recorded call for one video tag."""
    out: dict = {"video": video, "total_usd": 0.0, "by_kind": {}, "calls": 0}
    if not COSTS.exists():
        return out
    for line in COSTS.read_text(encoding="utf-8").splitlines():
        try:
            r = json.loads(line)
        except ValueError:
            continue
        if r.get("video") != video:
            continue
        out["calls"] += 1
        out["total_usd"] += r["cost_usd"]
        out["by_kind"][r["kind"]] = round(out["by_kind"].get(r["kind"], 0) + r["cost_usd"], 6)
    out["total_usd"] = round(out["total_usd"], 4)
    return out


def _write_status(folder: Path, **data) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "status.json").write_text(json.dumps(data, indent=2), encoding="utf-8")


def _save(path: Path, data: bytes) -> None:
    """Write a (paid-for) result file in one go: temp file + replace, so a crash never leaves half a file that the
    "already made, skip it" checks would then keep."""
    tmp = path.with_name(f".{path.name}.part")
    tmp.write_bytes(data)
    tmp.replace(path)


def _sig(*parts) -> str:
    import hashlib
    return hashlib.sha1(json.dumps(parts, sort_keys=True, default=str).encode()).hexdigest()


def _made(folder: Path) -> dict:
    """folder/_made.json: {result name: fingerprint of what was asked}. A paid result is only reused after a restart
    when it was made from the SAME request (a re-sent job with a new prompt under the same name is made again)."""
    try:
        return json.loads((folder / "_made.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return {}


def _mark_made(folder: Path, name: str, sig: str) -> None:
    m = _made(folder)
    m[name] = sig
    _save(folder / "_made.json", json.dumps(m, indent=1).encode("utf-8"))


async def _retry(make, seconds: int = 120, tries: int = 3):
    """One OpenAI call with a time limit; a call that hangs or fails is tried again."""
    last: Exception | None = None
    for n in range(tries):
        try:
            return await asyncio.wait_for(make(), timeout=seconds)
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001 -- includes TimeoutError
            last = exc
            log.warning("claude job call failed (try %d/%d): %s", n + 1, tries, type(exc).__name__)
    raise last  # type: ignore[misc]


async def _speech(job: dict, folder: Path, key: str) -> list[str]:
    files: list[str] = []
    base_voice = job.get("voice") or "marin"
    base_instr = job.get("instructions") or ""
    for i, line in enumerate(job.get("lines") or []):
        lid = _safe(line.get("id") or f"l{i + 1:02d}")
        instr = " ".join(x for x in (base_instr, line.get("instructions") or "") if x).strip() or None
        if (folder / f"{lid}.wav").exists():   # already made before a restart: keep it
            files.append(f"{lid}.wav")
            continue
        wav = await _retry(lambda: generate_speech(key, str(line["text"]), line.get("voice") or base_voice, instr))
        _save(folder / f"{lid}.wav", wav)
        from app.services import pricing
        secs = await asyncio.to_thread(_audio_seconds, folder / f"{lid}.wav")
        _record(folder.name, job.get("video"), "voice", lid, secs / 60 * pricing.TTS_PER_MINUTE, seconds=round(secs, 2))
        files.append(f"{lid}.wav")
        _write_status(folder, state="running", files=files)
    return files


VOICE_CACHE = ROOT / "voice_cache"


def _channel_voice(tag) -> dict:
    """The channel's voice settings (channels.json) for a video tag, or {}.

    find_video() only splits "X/Y" as "playlist/slug" -- but most job "video" tags are actually
    written as "channel/slug" (a standalone video's channel folder, not a multi-episode playlist),
    so that split silently fails to find anything and this returned {} even for a perfectly real
    video (4 Dec 2026 bug: made jobs that relied on auto voice lookup fail with "no channel voice
    for this video" even though the channel WAS known -- found while regenerating one line of
    032_which-regression-model-should-you-use). Fixed: if the plain lookup misses and the tag has
    a "prefix/slug" shape, also try the bare slug and accept it if its own manifest channel matches
    that prefix.
    """
    try:
        from app.services import video_library
        v = None
        if tag:
            t = str(tag)
            try:
                v = video_library.find_video(t)
            except LookupError:
                if "/" in t:
                    maybe_channel, slug = t.split("/", 1)
                    try:
                        cand = video_library.find_video(slug)
                        if (cand.manifest().get("channel") or "") == maybe_channel:
                            v = cand
                    except LookupError:
                        pass
        ch = (v.manifest().get("channel") or "") if v else ""
        f = Path(__file__).resolve().parents[3] / "studio" / "claude_memory" / "channels.json"
        return (json.loads(f.read_text(encoding="utf-8")).get(ch) or {}) if ch else {}
    except Exception:  # noqa: BLE001
        return {}


def _eleven_reason(status: int) -> str:
    return {401: "the ElevenLabs key is wrong or expired",
            402: "the ElevenLabs account has no credits left or the plan does not allow this",
            403: "the ElevenLabs account is blocked or not allowed to use this voice",
            404: "this voice id does not exist in the ElevenLabs account",
            422: "ElevenLabs did not accept the text or settings",
            429: "ElevenLabs is busy or the limit was reached; try again later"}.get(status, "ElevenLabs had a problem")


async def _speech_eleven(job: dict, folder: Path) -> list[str]:
    """Same output as _speech (one wav per line) but the voice comes from ElevenLabs (e.g. Saud's cloned voice)."""
    import hashlib
    import httpx
    key = get_settings().ELEVENLABS_API_KEY
    if not key:
        raise ValueError("ElevenLabs failed (NOT switched to OpenAI, ask Saud): no ELEVENLABS_API_KEY in backend/.env")
    ch = _channel_voice(job.get("video"))
    voice_id = job.get("voice_id") or ch.get("voice_id")
    if not voice_id:
        raise ValueError("ElevenLabs needs a voice: no voice_id in the job and no channel voice for this video (General videos: ask Saud)")
    job = {**{k: ch[k2] for k, k2 in (("model", "tts_model"), ("stability", "stability"), ("similarity", "similarity")) if k2 in ch}, **job}
    model = job.get("model") or "eleven_v4"   # Saud's recipe (multilingual_v2 changed his voice; never use it)
    newer = model.startswith(("eleven_v3", "eleven_v4"))   # v3/v4: emotion comes from [tags] in the text; fewer settings
    settings = {"stability": job.get("stability", 0.5), "similarity_boost": job.get("similarity", 0.8)}
    if not newer:
        settings.update(style=job.get("style", 0.0), use_speaker_boost=job.get("speaker_boost", True), speed=job.get("speed", 1.0))
    else:
        for k_job, k_api in (("style", "style"), ("speed", "speed")):
            if k_job in job:
                settings[k_api] = job[k_job]
    lines = job.get("lines") or []
    # "force": true (per job, or per line) skips the already-made-this-file shortcut AND the voice
    # cache, so a line that came out wrong (a stuck-sounding word, an odd pause) can actually be
    # re-recorded -- without this, resubmitting the exact same text+settings always replayed the
    # same take forever, because both the output folder and the cache key never changed.
    force_job = bool(job.get("force"))
    lids = [_safe(l.get("id") or f"l{k + 1:02d}") for k, l in enumerate(lines)]
    # Fix (4 Dec 2026): every line used to be sent to ElevenLabs on its own, with no idea what the
    # line before or after it said. That is what made Saud Ahmad videos sound "robotic" / not one
    # continuous voice, and made numbers (which often sit right at the start or end of a line) get
    # an odd little pause -- the model had no sentence to connect them to. Fixed: send
    # previous_text/next_text (ElevenLabs supports this on EVERY model, eleven_v4 included -- the
    # old "newer models don't need it" note here was wrong) and chain previous_request_ids/
    # next_request_ids (ElevenLabs' own recommended, stronger way to keep flow between generations,
    # and exactly what "force"-redoing one line later needs so it still matches its neighbours).
    rid_path = folder / "_request_ids.json"
    req_ids: dict[str, str] = json.loads(rid_path.read_text(encoding="utf-8")) if rid_path.exists() else {}

    def _save_rids() -> None:
        rid_path.write_text(json.dumps(req_ids), encoding="utf-8")

    files: list[str] = []
    async with httpx.AsyncClient(timeout=180) as client:
        for i, line in enumerate(lines):
            lid = lids[i]
            force = force_job or bool(line.get("force"))
            if not force and (folder / f"{lid}.wav").exists():
                files.append(f"{lid}.wav")
                continue
            body = {"text": str(line["text"]), "model_id": model, "voice_settings": settings}
            ck = hashlib.sha1(json.dumps([voice_id, model, settings, str(line["text"])], sort_keys=True).encode()).hexdigest()
            cached = VOICE_CACHE / f"{ck}.mp3"
            if i > 0:
                body["previous_text"] = str(lines[i - 1]["text"])[-100:]
                if lids[i - 1] in req_ids:
                    body["previous_request_ids"] = [req_ids[lids[i - 1]]]
            if i + 1 < len(lines):
                body["next_text"] = str(lines[i + 1]["text"])[:100]
                if lids[i + 1] in req_ids:
                    body["next_request_ids"] = [req_ids[lids[i + 1]]]

            async def call():
                r = await client.post(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
                                      params={"output_format": "mp3_44100_128"},
                                      headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body)
                if r.status_code != 200:
                    raise RuntimeError(f"ElevenLabs failed (NOT switched to OpenAI, ask Saud): {_eleven_reason(r.status_code)} "
                                       f"[{r.status_code}: {r.text[:200].replace(key, '***')}]")
                return r.content, r.headers.get("request-id")

            reused = not force and cached.exists() and cached.stat().st_size > 0
            if reused:
                mp3 = cached.read_bytes()
            else:
                mp3, rid = await _retry(call)
                if rid:
                    req_ids[lid] = rid
                    _save_rids()
            if not reused:
                VOICE_CACHE.mkdir(parents=True, exist_ok=True)
                _save(cached, mp3)  # also refreshes the cache, so later non-forced reuse gets the new take
            tmp = folder / f"{lid}.mp3"
            tmp.write_bytes(mp3)
            # convert into a temp wav and rename it at the end: a restart mid-convert must not leave a half wav
            # that the "already made" check above would keep forever
            part = folder / f".{lid}.part.wav"
            proc = await asyncio.create_subprocess_exec("ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-ac", "1", "-ar", "24000",
                                                        "-c:a", "pcm_s16le", str(part))
            await proc.wait()
            tmp.unlink(missing_ok=True)
            if proc.returncode != 0 or not part.exists():
                part.unlink(missing_ok=True)
                raise RuntimeError(f"ffmpeg could not convert the ElevenLabs audio for line {lid} (exit {proc.returncode})")
            part.replace(folder / f"{lid}.wav")
            secs = await asyncio.to_thread(_audio_seconds, folder / f"{lid}.wav")
            # ElevenLabs bills in credits (characters), not dollars: cost 0 here, the characters are logged.
            _record(folder.name, job.get("video"), "voice_eleven_reused" if reused else "voice_eleven", lid, 0.0,
                    seconds=round(secs, 2), characters=0 if reused else len(str(line["text"])))
            files.append(f"{lid}.wav")
            _write_status(folder, state="running", files=files)
    return files


async def _images(items: list[dict], job: dict, folder: Path, key: str) -> list[str]:
    files: list[str] = []
    for i, it in enumerate(items):
        name = _safe(it.get("name") or f"image{i + 1:02d}")
        fmt = it.get("format") or job.get("format") or "png"
        size = it.get("size") or job.get("size") or "1024x1536"
        quality = it.get("quality") or job.get("quality") or "high"
        count = int(it.get("count") or job.get("count") or 1)
        background = it.get("background") or job.get("background") or "auto"
        # already made from this same request before a restart: keep it (no second charge).
        # "force": true (job or item) makes it again.
        sig = _sig("image", it["prompt"], size, quality, fmt, background, count)
        expected = [f"{name}.{fmt}"] if count == 1 else [f"{name}_{n + 1}.{fmt}" for n in range(count)]
        if (not (job.get("force") or it.get("force")) and _made(folder).get(name) == sig
                and all((folder / fn).exists() for fn in expected)):
            files.extend(expected)
            continue

        async def call():
            import base64
            from openai import AsyncOpenAI
            from app.services.openai_client import IMAGE_MODEL
            r = await AsyncOpenAI(api_key=key).images.generate(
                model=IMAGE_MODEL, prompt=it["prompt"], size=size, quality=quality,
                background=background, output_format=fmt,
                n=count)
            return [base64.b64decode(d.b64_json) for d in r.data], _usage_dict(getattr(r, "usage", None))
        blobs, usage = await _retry(call, seconds=300)
        _record(folder.name, job.get("video"), "picture", name, _image_cost(usage, size, quality) * (1 if usage.get("output_tokens") else len(blobs)),
                usage, size=size, quality=quality, count=len(blobs))
        for n, b in enumerate(blobs):
            fn = f"{name}.{fmt}" if len(blobs) == 1 else f"{name}_{n + 1}.{fmt}"
            _save(folder / fn, b)
            files.append(fn)
        if len(blobs) == count:
            _mark_made(folder, name, sig)
        _write_status(folder, state="running", files=files)
    return files


async def _import_video(job: dict, folder: Path) -> list[str]:
    """Add a finished video file to the app (same as 'upload a finished video'), so it appears in the Videos list."""
    from sqlalchemy import select
    from app.database import AsyncSessionLocal
    from app.models.video import Video
    from app.services import storage
    from app.services.media_probe import probe_file
    from app.services.video_jobs import make_thumbnail

    src = Path(job["file"])
    if not src.is_absolute():
        src = ROOT.parents[1] / src
    data = await asyncio.to_thread(src.read_bytes)
    info = await asyncio.to_thread(probe_file, src)
    display = str(job.get("title") or src.stem)[:120]
    vkey = storage.new_key("videos", src.suffix.lstrip(".").lower() or "mp4", name_hint=display)
    await asyncio.to_thread(storage.save_bytes, vkey, data)
    thumb = await asyncio.to_thread(make_thumbnail, data)
    tkey = None
    if thumb:
        tkey = storage.new_key("videos", "jpg", name_hint=f"{display}-preview")
        await asyncio.to_thread(storage.save_bytes, tkey, thumb)
    async with AsyncSessionLocal() as db:
        owner = (await db.execute(select(Video.user_id).order_by(Video.created_at.desc()).limit(1))).scalar_one_or_none()
        if not owner:
            raise RuntimeError("no user found in the app")
        video = Video(
            user_id=owner, title=display, source_type="uploaded", scenes=[], captions_enabled=False, status="ready", progress_percent=100,
            progress_text="Ready", file_key=vkey, thumbnail_key=tkey, duration_seconds=info.duration_seconds, width=info.width,
            height=info.height, size_bytes=len(data), topic=job.get("topic"), script_text=job.get("script"),
            meta_title=(job.get("title") or None), meta_description=job.get("description"), meta_tags=job.get("tags"),
            reels_caption=job.get("reels_caption"),
        )
        db.add(video)
        await db.commit()
        (folder / "video_id.txt").write_text(video.id, encoding="utf-8")
    # keep videos/ in step: a file from inside videos/ is linked to the new app video; any other file is filed there too
    from app.services import video_library
    try:
        if not await asyncio.to_thread(video_library.link_file_to_app, src, video.id):
            await asyncio.to_thread(video_library.file_app_video, video.id, display, data, thumb, source="import")
    except Exception:  # noqa: BLE001
        log.warning("import %s: could not update videos/", src, exc_info=True)
    return ["video_id.txt"]


def _resolve(p: str) -> Path:
    src = Path(p)
    return src if src.is_absolute() else ROOT.parents[1] / src


async def _transcribe(job: dict, folder: Path, key: str) -> list[str]:
    from app.services.captions import transcribe_words
    src = _resolve(job["file"])
    try:
        st = src.stat()
        sig = _sig("transcribe", str(src), st.st_size, st.st_mtime)
    except OSError:
        sig = None
    if sig and not job.get("force") and (folder / "words.json").exists() and _made(folder).get("words.json") == sig:
        return ["words.json"]   # already done for this same file before a restart: no second charge
    data = await asyncio.to_thread(src.read_bytes)
    words = await _retry(lambda: transcribe_words(key, data, src.suffix.lstrip(".") or "mp3"), seconds=300)
    from app.services import pricing
    secs = await asyncio.to_thread(_audio_seconds, src)
    _record(folder.name, job.get("video"), "word_timing", src.name, secs / 60 * pricing.WHISPER_PER_MINUTE, seconds=round(secs, 2))
    out = [{"word": w.word, "start": round(w.start, 3), "end": round(w.end, 3)} for w in words]
    _save(folder / "words.json", json.dumps(out, indent=1).encode("utf-8"))
    if sig:
        _mark_made(folder, "words.json", sig)
    return ["words.json"]


async def _build_sounds(job: dict, folder: Path) -> list[str]:
    import sys
    backend = ROOT.parent
    concepts = [str(c) for c in job.get("concepts") or [] if str(c).replace("_", "").isalnum()]
    env = {**__import__("os").environ, "PER_CONCEPT": str(int(job.get("per", 4)))}
    proc = await asyncio.create_subprocess_exec(
        sys.executable, "tools/build_sound_library.py", *concepts, cwd=str(backend), env=env,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT,
    )
    try:
        out, _ = await asyncio.wait_for(proc.communicate(), timeout=int(job.get("timeout", 3600)))
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        out = b"timed out"
    (folder / "log.txt").write_bytes(out or b"")
    if proc.returncode not in (0, None):
        raise RuntimeError(f"sound tool exited with {proc.returncode} (see log.txt)")
    try:   # the running app keeps the old catalogue in memory: reload it
        from app.services import sfx
        sfx._LIB = None
    except Exception:  # noqa: BLE001
        pass
    return ["log.txt"]


async def _eleven_voices(job: dict, folder: Path) -> list[str]:
    """Search ElevenLabs' voice library (and Saud's own voices) and save voices.json + each voice's preview mp3.
    Job: {"type": "eleven_voices", "gender": "male", "search": "soft", "descriptives": ["calm"], "use_cases": ["narrative_story"],
          "language": "en", "limit": 20, "previews": true}"""
    import httpx
    key = get_settings().ELEVENLABS_API_KEY
    if not key:
        raise ValueError("no ELEVENLABS_API_KEY in backend/.env")
    params = {"page_size": int(job.get("limit", 20)), "language": job.get("language", "en")}
    for k in ("gender", "age", "accent", "search", "category", "sort"):
        if job.get(k):
            params[k] = job[k]
    if job.get("descriptives"):
        params["descriptives"] = job["descriptives"]
    if job.get("use_cases"):
        params["use_cases"] = job["use_cases"]
    out: list[dict] = []
    files: list[str] = []
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.get("https://api.elevenlabs.io/v1/shared-voices", params=params, headers={"xi-api-key": key})
        if r.status_code != 200:
            raise RuntimeError(f"ElevenLabs {r.status_code}: {r.text[:200].replace(key, '***')}")
        for v in r.json().get("voices", []):
            out.append({k: v.get(k) for k in ("voice_id", "public_owner_id", "name", "gender", "age", "accent", "descriptive", "use_case",
                                              "category", "description", "preview_url", "cloned_by_count", "usage_character_count_1y")})
        r2 = await client.get("https://api.elevenlabs.io/v1/voices", headers={"xi-api-key": key})
        mine = [{"voice_id": v.get("voice_id"), "name": v.get("name"), "category": v.get("category"), "labels": v.get("labels"),
                 "preview_url": v.get("preview_url")} for v in (r2.json().get("voices", []) if r2.status_code == 200 else [])]
        if job.get("previews", True):
            for i, v in enumerate(out):
                if not v.get("preview_url"):
                    continue
                try:
                    pr = await client.get(v["preview_url"])
                    if pr.status_code == 200:
                        fn = f"{i + 1:02d}_{_safe(v['name'] or 'voice')}.mp3"
                        (folder / fn).write_bytes(pr.content)
                        v["file"] = fn
                        files.append(fn)
                    else:
                        v["preview_error"] = f"HTTP {pr.status_code}"
                except Exception as ex:  # noqa: BLE001 -- one missing sample must not stop the list; it is written down
                    v["preview_error"] = f"{type(ex).__name__}: {ex}"[:200]
    (folder / "voices.json").write_text(json.dumps({"library": out, "mine": mine}, indent=1, ensure_ascii=False), encoding="utf-8")
    return ["voices.json"] + files


async def _inventory(folder: Path) -> list[str]:
    from sqlalchemy import func, select
    from app.database import AsyncSessionLocal
    from app.models.media import MediaAsset
    from app.models.video import Video
    from app.services import image_styles, music_tags, sfx
    from app.services.openai_client import AVAILABLE_VOICES, IMAGE_MODEL, TTS_MODEL
    out: dict = {}
    async with AsyncSessionLocal() as db:
        rows = (await db.execute(select(MediaAsset).where(MediaAsset.kind == "audio").order_by(MediaAsset.created_at))).scalars().all()
        music = []
        for m in rows:
            tags = m.music_tags or {}
            try:
                desc = music_tags.summary(tags) if tags.get("moods") else ""
            except Exception:  # noqa: BLE001
                desc = ""
            music.append({"id": m.id, "file": m.filename, "storage_key": m.storage_key, "seconds": m.duration_seconds,
                          "labels": desc, "credit": m.credit, "analysis": m.analysis_status})
        out["music"] = music
        out["videos"] = {s: n for s, n in (await db.execute(select(Video.status, func.count()).group_by(Video.status))).all()}
    lib = sfx.library()
    out["sound_effects"] = {
        "concepts": len(lib), "files": sum(len(v["files"]) for v in lib.values()),
        "list": {k: {"what": v.get("what"), "kind": v.get("kind"), "files": [f["file"] for f in v["files"]], "planner": v.get("planner", True)} for k, v in lib.items()},
    }
    out["voices"] = {"model": TTS_MODEL, "voices": AVAILABLE_VOICES}
    out["images"] = {"model": IMAGE_MODEL, "styles": [s.id for s in image_styles.STYLES],
                     "palettes": {p.id: {"label": p.label, "colors": p.swatch, "fits": p.fits} for p in image_styles.PALETTES}}
    (folder / "inventory.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, default=str), encoding="utf-8")
    return ["inventory.json"]


async def _image_edit(job: dict, folder: Path, key: str) -> list[str]:
    import base64
    import io
    from openai import AsyncOpenAI
    from app.services.openai_client import IMAGE_MODEL
    name = _safe(job.get("name") or "edited")
    src = _resolve(job["file"])
    sig = _sig("image_edit", str(src), job["prompt"], job.get("size") or "1024x1536", job.get("quality") or "high")
    if not job.get("force") and (folder / f"{name}.png").exists() and _made(folder).get(f"{name}.png") == sig:
        return [f"{name}.png"]   # already made from this same request before a restart: no second charge
    data = await asyncio.to_thread(src.read_bytes)

    async def call():
        buf = io.BytesIO(data)
        buf.name = src.name
        r = await AsyncOpenAI(api_key=key).images.edit(model=IMAGE_MODEL, image=buf, prompt=job["prompt"],
                                                        size=job.get("size") or "1024x1536", quality=job.get("quality") or "high")
        return base64.b64decode(r.data[0].b64_json), _usage_dict(getattr(r, "usage", None))
    out, usage = await _retry(call, seconds=300)
    _record(folder.name, job.get("video"), "picture_repaint", name,
            _image_cost(usage, job.get("size") or "1024x1536", job.get("quality") or "high"), usage)
    _save(folder / f"{name}.png", out)
    _mark_made(folder, f"{name}.png", sig)
    return [f"{name}.png"]


async def _fetch_storage(job: dict, folder: Path) -> list[str]:
    from app.services import storage
    data = await asyncio.to_thread(storage.read_bytes, job["key"])
    dest = _resolve(job["dest"])
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return [str(dest)]


async def _deploy_site(job: dict, folder: Path) -> list[str]:
    """Publishes a folder of the project as a small website on Cloudflare Pages (same account as the stats page)."""
    import os
    import httpx
    from app.config import get_settings
    from app.services import stats_page
    s = get_settings()
    if not s.stats_page_configured:
        raise RuntimeError("Cloudflare is not set up in backend/.env")
    project = _safe(job.get("project") or "easygo-studio").lower().replace("_", "-")
    src = _resolve(job["dir"])
    npx = stats_page._node_ready()
    base = f"https://api.cloudflare.com/client/v4/accounts/{s.CLOUDFLARE_ACCOUNT_ID}"
    headers = {"Authorization": f"Bearer {s.CLOUDFLARE_API_TOKEN}"}
    async with httpx.AsyncClient(timeout=30) as c:
        host = await stats_page._project_subdomain(c, base, headers, project)
    env = {**os.environ, "CLOUDFLARE_API_TOKEN": s.CLOUDFLARE_API_TOKEN, "CLOUDFLARE_ACCOUNT_ID": s.CLOUDFLARE_ACCOUNT_ID,
           "WRANGLER_SEND_METRICS": "false", "CI": "true", "NO_COLOR": "1"}
    proc = await asyncio.create_subprocess_exec(
        npx, "--yes", "wrangler@4", "pages", "deploy", str(src), "--project-name", project, "--branch", "main", "--commit-dirty=true",
        stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT, env=env)
    try:
        out, _ = await asyncio.wait_for(proc.communicate(), 300)
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        raise RuntimeError("wrangler took longer than 5 minutes and was stopped") from None
    (folder / "log.txt").write_bytes(out or b"")
    if proc.returncode != 0:
        raise RuntimeError("wrangler failed (see log.txt)")
    (folder / "url.txt").write_text(f"https://{host}/", encoding="utf-8")
    return ["url.txt", "log.txt"]


async def _eleven_sfx(job: dict, folder: Path) -> list[str]:
    """ElevenLabs sound effects: {"type": "eleven_sfx", "items": [{"name": "pop", "text": "short soft bubble pop", "duration": 0.8, "influence": 0.5}]}
    -> one mp3 per item (sound-generation API)."""
    import httpx
    key = get_settings().ELEVENLABS_API_KEY
    if not key:
        raise ValueError("no ELEVENLABS_API_KEY in backend/.env")
    files: list[str] = []
    async with httpx.AsyncClient(timeout=180) as client:
        for it in job.get("items") or []:
            nm = _safe(it["name"])
            if (folder / f"{nm}.mp3").exists():
                files.append(f"{nm}.mp3")
                continue
            body = {"text": str(it["text"]), "prompt_influence": it.get("influence", 0.5)}
            if it.get("duration"):
                body["duration_seconds"] = float(it["duration"])

            async def call():
                r = await client.post("https://api.elevenlabs.io/v1/sound-generation", params={"output_format": "mp3_44100_128"},
                                      headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body)
                if r.status_code != 200:
                    raise RuntimeError(f"ElevenLabs {r.status_code}: {r.text[:200].replace(key, '***')}")
                return r.content

            _save(folder / f"{nm}.mp3", await _retry(call))
            _record(folder.name, job.get("video"), "sfx_eleven", nm, 0.0, characters=len(str(it["text"])))
            files.append(f"{nm}.mp3")
            _write_status(folder, state="running", files=files)
    return files


async def _eleven_music(job: dict, folder: Path) -> list[str]:
    """ElevenLabs music: {"type": "eleven_music", "items": [{"name": "bed", "prompt": "calm minimal electronic ...", "seconds": 170}]}
    -> one instrumental mp3 per item (music API)."""
    import httpx
    key = get_settings().ELEVENLABS_API_KEY
    if not key:
        raise ValueError("no ELEVENLABS_API_KEY in backend/.env")
    files: list[str] = []
    async with httpx.AsyncClient(timeout=600) as client:
        for it in job.get("items") or []:
            nm = _safe(it["name"])
            if (folder / f"{nm}.mp3").exists():
                files.append(f"{nm}.mp3")
                continue
            body = {"prompt": str(it["prompt"]), "music_length_ms": int(float(it.get("seconds", 120)) * 1000),
                    "model_id": it.get("model", "music_v1"), "force_instrumental": True}

            async def call():
                r = await client.post("https://api.elevenlabs.io/v1/music", params={"output_format": "mp3_44100_128"},
                                      headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body)
                if r.status_code != 200:
                    raise RuntimeError(f"ElevenLabs {r.status_code}: {r.text[:300].replace(key, '***')}")
                return r.content

            _save(folder / f"{nm}.mp3", await _retry(call, seconds=600))
            _record(folder.name, job.get("video"), "music_eleven", nm, 0.0, seconds=it.get("seconds", 120))
            files.append(f"{nm}.mp3")
            _write_status(folder, state="running", files=files)
    return files


def _job_folder(path: Path, name: str) -> Path:
    """out/<name>. A job tagged with a video ("video": "<slug or old name>") keeps its results inside that
    video's folder (videos/<video>/jobs/<name>); out/<name> is then a link to it, so both paths work."""
    folder = OUT / name
    if folder.exists() or folder.is_symlink():
        return folder
    try:
        from app.services import video_library
        tag = json.loads(path.read_text(encoding="utf-8")).get("video")
        real = video_library.jobs_dir_for(tag, name)
    except Exception:  # noqa: BLE001 -- unreadable job: run_job reports it
        real = None
    if real is not None:
        real.mkdir(parents=True, exist_ok=True)
        try:
            folder.symlink_to(real, target_is_directory=True)
        except OSError:
            return real
    return folder


OPENAI_KINDS = {"image", "images", "image_edit", "transcribe"}   # + speech with "provider": "openai"


def _needs_openai(job: dict) -> bool:
    return job.get("type") in OPENAI_KINDS or (job.get("type") == "speech" and job.get("provider") == "openai")


async def run_job(path: Path, key: str | None) -> None:
    name = _safe(path.stem)
    OUT.mkdir(parents=True, exist_ok=True)
    folder = _job_folder(path, name)
    folder.mkdir(parents=True, exist_ok=True)
    _write_status(folder, state="running", files=[])
    from time import time as _now
    t0 = _now()
    try:
        job = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(job, dict):
            raise ValueError("the job file must hold one JSON object")
        kind = job.get("type")
        if _needs_openai(job) and not key:
            raise ValueError(f"no OPENAI_API_KEY in backend/.env (a {kind!r} job needs OpenAI)")
        if kind == "speech" and (job.get("provider") or "elevenlabs") == "elevenlabs":
            files = await _speech_eleven(job, folder)
        elif kind == "speech" and job.get("provider") == "openai":
            files = await _speech(job, folder, key)
        elif kind == "image":
            files = await _images([{"name": job.get("name") or name, "prompt": job["prompt"]}], job, folder, key)
        elif kind == "image_edit":
            files = await _image_edit(job, folder, key)
        elif kind == "fetch_storage":
            files = await _fetch_storage(job, folder)
        elif kind == "cost_report":
            (folder / "costs.json").write_text(json.dumps(video_costs(job["video"]), indent=1), encoding="utf-8")
            files = ["costs.json"]
        elif kind == "deploy_site":
            files = await _deploy_site(job, folder)
        elif kind == "inventory":
            files = await _inventory(folder)
        elif kind == "eleven_voices":
            files = await _eleven_voices(job, folder)
        elif kind == "transcribe":
            files = await _transcribe(job, folder, key)
        elif kind == "eleven_sfx":
            files = await _eleven_sfx(job, folder)
        elif kind == "eleven_music":
            files = await _eleven_music(job, folder)
        elif kind == "build_sounds":
            files = await _build_sounds(job, folder)
        elif kind == "import_video":
            files = await _import_video(job, folder)
        elif kind == "images":
            files = await _images(job["items"], job, folder, key)
        elif kind == "script":           # audit H: run a project script (3D / parts renders) through the app
            from app.services import script_jobs
            files = await script_jobs.run(job, folder, name)
        elif kind == "speech":
            raise ValueError(f"unknown speech provider {job.get('provider')!r} (use elevenlabs, or openai only after Saud says yes)")
        else:
            raise ValueError(f"unknown job type: {kind!r}")
        _write_status(folder, state="done", files=files, cost_usd=_job_cost(folder.name), seconds=round(_now() - t0, 1))
        log.info("job %s done: %d files", name, len(files))
    except Exception as exc:  # noqa: BLE001
        # INFO, not WARNING: a failed job is shown once, as "A job failed" (jobs.jsonl -> Home / doctor; audit H), and
        # not a second time as a "background failure"
        log.info("job %s failed: %s", name, exc)
        _write_status(folder, state="failed", error=f"{type(exc).__name__}: {exc}", seconds=round(_now() - t0, 1),
                      files=["log.txt"] if (folder / "log.txt").exists() else [])
    _job_line(path, name, folder)
    DONE.mkdir(parents=True, exist_ok=True)
    shutil.move(str(path), str(DONE / path.name))


def _job_line(path: Path, name: str, folder: Path) -> None:
    """One line per finished job in claude_jobs/jobs.jsonl (doctor / check --all / Home read it; audit H). Script jobs
    write their own, richer line."""
    import time
    try:
        job = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(job, dict) or job.get("type") == "script":
            return
        st = json.loads((folder / "status.json").read_text(encoding="utf-8"))
        with open(ROOT / "jobs.jsonl", "a", encoding="utf-8") as fh:
            fh.write(json.dumps({"id": name, "kind": job.get("type"), "label": job.get("label") or job.get("type"),
                                 "video": job.get("video"), "state": st.get("state"), "error": st.get("error"),
                                 "queued": job.get("created"), "finished": time.time()}, ensure_ascii=False) + "\n")
    except (OSError, ValueError):
        log.warning("job %s: could not write its line in jobs.jsonl", name, exc_info=True)


def _is_script(p: Path) -> bool:
    """Script jobs run in their own lane (run_scripts): a 30-minute render must not hold up voice or picture jobs."""
    try:
        return json.loads(p.read_text(encoding="utf-8")).get("type") == "script"
    except (OSError, ValueError, AttributeError):
        return False          # unreadable: the main lane reports it


async def run_scripts() -> None:
    """The script lane of the same queue (audit H): script jobs from the inbox, one at a time, in order."""
    import time
    from app.services import script_jobs
    INBOX.mkdir(parents=True, exist_ok=True)
    while True:
        try:
            for p in sorted(INBOX.glob("*.json")):
                if str(p) in _STUCK or not _is_script(p):
                    continue
                try:
                    if p.stat().st_mtime > time.time() - 1:   # still being written
                        continue
                except FileNotFoundError:
                    continue
                name = _safe(p.stem)
                folder = _job_folder(p, name)
                cancel = INBOX / f"{p.stem}.cancel"
                if cancel.exists():            # stopped before it started (cli.py job-stop)
                    _write_status(folder, state="failed", error="stopped by request before it started", files=[])
                    _give_up(p, "stopped by request before it started")
                    cancel.unlink(missing_ok=True)
                    continue
                if script_jobs.interrupted(folder):
                    # the app was killed while this ran: record it, never start a long render again by itself
                    _write_status(folder, state="failed", error=script_jobs.STOPPED_MSG, files=["log.txt"])
                    script_jobs.record_interrupted(p, name)
                    _give_up(p, script_jobs.STOPPED_MSG)
                    continue
                try:
                    await run_job(p, None)
                except asyncio.CancelledError:
                    try:                       # app stopping: the script was stopped and recorded; do not run it again
                        DONE.mkdir(parents=True, exist_ok=True)
                        shutil.move(str(p), str(DONE / p.name))
                    except OSError:
                        pass
                    raise
                except Exception as exc:  # noqa: BLE001
                    log.warning("script job %s crashed", p.name, exc_info=True)
                    _give_up(p, f"{type(exc).__name__}: {exc}")
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("script jobs loop error", exc_info=True)
        await asyncio.sleep(POLL_SECONDS)


_STUCK: set[str] = set()   # job files that failed AND could not be moved out of the inbox: skipped, so the queue goes on


def _give_up(p: Path, error: str) -> None:
    """A job that crashed outside run_job's own error handling: record it as failed and move it out of the inbox,
    so one bad job can never block the jobs after it."""
    try:
        _write_status(OUT / _safe(p.stem), state="failed", error=error)
    except Exception:  # noqa: BLE001
        log.warning("job %s: could not write status", p.name, exc_info=True)
    try:
        DONE.mkdir(parents=True, exist_ok=True)
        if p.exists():
            shutil.move(str(p), str(DONE / p.name))
    except Exception:  # noqa: BLE001
        log.warning("job %s: could not move it out of the inbox; skipping it from now on", p.name, exc_info=True)
        _STUCK.add(str(p))


async def run() -> None:
    import time
    for d in (INBOX, OUT, DONE):
        d.mkdir(parents=True, exist_ok=True)
    log.info("claude jobs: watching %s", INBOX)
    while True:
        try:
            key = get_settings().OPENAI_API_KEY   # only OpenAI jobs need it (checked per job in run_job)
            for p in sorted(INBOX.glob("*.json")):
                if str(p) in _STUCK or _is_script(p):         # script jobs: their own lane (run_scripts)
                    continue
                try:
                    if p.stat().st_mtime > time.time() - 1:   # still being written
                        continue
                except FileNotFoundError:
                    continue
                try:
                    await run_job(p, key)
                except asyncio.CancelledError:
                    raise   # app stopping: the job stays in the inbox and resumes (skipping finished files) next start
                except Exception as exc:  # noqa: BLE001
                    log.warning("job %s crashed", p.name, exc_info=True)
                    _give_up(p, f"{type(exc).__name__}: {exc}")
        except asyncio.CancelledError:
            raise
        except Exception:  # noqa: BLE001
            log.warning("claude jobs loop error", exc_info=True)
        await asyncio.sleep(POLL_SECONDS)
