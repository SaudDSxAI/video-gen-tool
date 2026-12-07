"""Voice for a video, the ONE shared way (7 Dec 2026). Every video uses this; never copy an align/build_voice script
into a video folder again.

  python3 studio_mcp/cli.py voice <video> [--script script/approved.md] [--public <slug>] [--wait 540] [--no-words]

What it does, in order (re-running it is safe and cheap: finished steps are reused, nothing is paid for twice):
  1. script -> one line per SENTENCE (ids p01s01, p01s02, p02s01 ...; paragraphs = blank lines).
  2. ONE ElevenLabs speech job for all lines, with the channel's voice and settings (the backend chains each line with
     previous_text / next_text and the request ids of its neighbours, so the sentences flow as one voice).
  3. Assembly, the same for every video:
       - trims ONLY the silence before the first and after the last sound of each sentence, found from the real
         waveform (10 ms energy), with a safety margin (0.05 s before, 0.12 s after) and short fades. Nothing inside a
         sentence is ever cut (Whisper times are never used to cut).
       - the channel's speed (channels.json / video.json settings "atempo", e.g. 1.08 Saud Ahmad, 1.0 Easy Go) on
         every sentence with ffmpeg atempo (pitch stays the same).
       - fixed short gaps: sentence_gap (0.25 s) inside a paragraph, paragraph_gap (0.5 s) between paragraphs.
       - writes studio/public/<slug>/voice.wav (48 kHz) and plan.json: TOTAL, voice_end, clips [{id, start, dur,
         text, para}], tokens [{clip, w, t0, t1}] (other keys already in plan.json are kept).
  4. Word times: a Whisper transcribe job of the finished voice.wav. Each word is placed inside its own sentence clip
     (clip edges come from the waveform, so they are exact), matched to the script words, and nudged to a real
     energy onset nearby (Whisper is often 0.2-0.4 s late). Words Whisper did not hear are reported.
  5. Re-sync: scene boundaries (scenes with "voice_from": "<clip id>"), the last scene's end (= TOTAL), the
     composition's sound-effect cues and the Studio tracks/stems are refreshed in one save (project.resync). If this
     machine cannot run the tools (no ffmpeg, esbuild built for another OS) the step is handed to the app on the Mac.

Gaps, lead-in and end hold can be set per channel in channels.json or per video in video.json settings:
"sentence_gap", "paragraph_gap", "lead_in", "end_hold". Voice id / model / stability / similarity are NOT set here
(the backend takes them from the channel; never change them here)."""
import array
import difflib
import hashlib
import json
import math
import re
import shutil
import subprocess
import time
import wave
from pathlib import Path

from common import PROJECT, STUDIO, peek, read, video_dir, write

SR = 48000                     # voice.wav sample rate (Remotion rule: 48 kHz)
FRAME = 0.01                   # 10 ms energy frames
DEFAULTS = {"sentence_gap": 0.25, "paragraph_gap": 0.5, "lead_in": 0.2, "end_hold": 1.0, "atempo": 1.0}
PAD_BEFORE, PAD_AFTER = 0.05, 0.12   # safety margin kept around the sound of each sentence (never cut a word)
FADE_IN, FADE_OUT = 0.008, 0.03
JOBS_INBOX = PROJECT / "backend" / "claude_jobs" / "inbox"
JOBS_OUT = PROJECT / "backend" / "claude_jobs" / "out"


class ToolMissing(RuntimeError):
    """A program this step needs (ffmpeg) is not usable on this machine: the step can run in the app instead."""


# ---------------------------------------------------------------- 1. script -> sentences
_ABBR = {"e.g", "i.e", "vs", "mr", "mrs", "ms", "dr", "prof", "etc", "approx", "no", "fig", "st", "jr", "sr", "u.s", "u.k"}


def clean_script(text: str) -> tuple[list[list[str]], list[str]]:
    """Markdown script -> paragraphs of spoken text. Drops headings, notes, tables, comments, [bracket notes] (ElevenLabs
    would read or act on them) and markdown marks. Returns (paragraphs as lists of lines, warnings)."""
    warnings: list[str] = []
    text = re.sub(r"<!--.*?-->", " ", text, flags=re.S)
    paras: list[list[str]] = [[]]
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            if paras[-1]:
                paras.append([])
            continue
        if line.startswith(("#", ">", "|", "```")) or re.fullmatch(r"[-*_=]{3,}", line):
            if paras[-1]:
                paras.append([])
            continue
        line = re.sub(r"^\s*(?:[-*+]|\d+[.)])\s+", "", line)          # list markers
        if re.search(r"\[[^\]]*\]", line):
            warnings.append(f"removed [bracket notes] from: {line[:60]}")
            line = re.sub(r"\[[^\]]*\]", " ", line)
        line = re.sub(r"(\*\*|__|\*|`)", "", line)
        line = re.sub(r"\s+", " ", line).strip()
        if line:
            paras[-1].append(line)
    return [p for p in paras if p], warnings


def split_sentences(paragraph: str) -> list[str]:
    """One paragraph -> sentences. Splits after . ! ? (and a closing quote/bracket) when the next word starts a new
    sentence; keeps abbreviations (e.g., vs., Dr.) and decimals (3.5) together; very short pieces (1-2 words) are
    joined to the sentence before (a one-word TTS call sounds odd)."""
    text = paragraph.strip()
    parts: list[str] = []
    start = 0
    for m in re.finditer(r"[.!?]+[\"')\]]*(?=\s+[\"'(\[]?[A-Z0-9])", text):
        end = m.end()
        word = re.search(r"([A-Za-z][A-Za-z.]*)\.?[\"')\]]*$", text[start:m.start() + 1])
        if word and m.group(0).startswith(".") and word.group(1).lower().rstrip(".") in _ABBR:
            continue
        piece = text[start:end].strip()
        if piece:
            parts.append(piece)
        start = end
    tail = text[start:].strip()
    if tail:
        parts.append(tail)
    out: list[str] = []
    for p in parts:
        if out and len(p.split()) <= 2:
            out[-1] = f"{out[-1]} {p}"
        else:
            out.append(p)
    if len(out) > 1 and len(out[0].split()) <= 2:
        out[1] = f"{out[0]} {out[1]}"
        out.pop(0)
    return out


def script_lines(text: str) -> tuple[list[dict], list[str]]:
    """Script text -> [{"id": "p01s01", "text": ..., "para": 1}], warnings."""
    paras, warnings = clean_script(text)
    lines = []
    for pi, para in enumerate(paras, 1):
        for si, s in enumerate(split_sentences(" ".join(para)), 1):
            lines.append({"id": f"p{pi:02d}s{si:02d}", "text": s, "para": pi})
    return lines, warnings


# ---------------------------------------------------------------- 3. waveform analysis (pure functions, tested)
def frame_rms(samples, sr: int = SR, frame: float = FRAME) -> list[float]:
    """RMS per 10 ms frame, 0..1."""
    n = max(1, int(sr * frame))
    out = []
    for i in range(0, len(samples), n):
        chunk = samples[i:i + n]
        if not chunk:
            break
        out.append(math.sqrt(sum(x * x for x in chunk) / len(chunk)) / 32768.0)
    return out


def _threshold(rms: list[float]) -> float:
    peak = max(rms, default=0.0)
    return max(peak * 10 ** (-40 / 20), 10 ** (-60 / 20))   # 40 dB under the loudest frame, never under -60 dBFS


def speech_bounds(rms: list[float], frame: float = FRAME) -> tuple[float, float] | None:
    """(first sound, end of last sound) in seconds from frame energies, or None if the clip is silent. Needs two loud
    frames in a row, so a single click does not count as speech."""
    if not rms or max(rms) < 10 ** (-50 / 20):
        return None
    thr = _threshold(rms)
    loud = [r > thr for r in rms]
    first = next((i for i in range(len(loud) - 1) if loud[i] and loud[i + 1]), None)
    last = next((i for i in range(len(loud) - 1, 0, -1) if loud[i] and loud[i - 1]), None)
    if first is None or last is None or last < first:
        return None
    return first * frame, (last + 1) * frame


def pauses_inside(rms: list[float], a: float, b: float, min_pause: float = 0.6, frame: float = FRAME) -> list[tuple[float, float]]:
    """Silences longer than min_pause between a and b (seconds): reported (a 'stuck' sound or a long pause inside a
    sentence), never cut."""
    thr = _threshold(rms)
    out, run = [], None
    for i in range(int(a / frame), min(len(rms), int(b / frame))):
        if rms[i] <= thr:
            run = i if run is None else run
        elif run is not None:
            if (i - run) * frame >= min_pause:
                out.append((round(run * frame, 2), round((i - run) * frame, 2)))
            run = None
    return out


def layout(pieces: list[dict], cfg: dict) -> dict:
    """pieces [{id, para, dur, text}] (dur after speed change) -> clips with start times, voice_end, TOTAL."""
    t = float(cfg["lead_in"])
    clips = []
    for i, p in enumerate(pieces):
        if i:
            t += float(cfg["paragraph_gap"] if p["para"] != pieces[i - 1]["para"] else cfg["sentence_gap"])
        clips.append({"id": p["id"], "start": round(t, 3), "dur": round(p["dur"], 3), "text": p["text"], "para": p["para"]})
        t += p["dur"]
    voice_end = round(t, 3)
    return {"clips": clips, "voice_end": voice_end, "TOTAL": round(voice_end + float(cfg["end_hold"]), 3)}


# ---------------------------------------------------------------- 4. word times
def _norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def script_words(text: str) -> list[str]:
    return [w.strip(".,!?;:\"'()[]") for w in re.findall(r"[^\s]+", text) if _norm(w)]


def _onsets(rms: list[float], frame: float = FRAME, quiet: float = 0.04) -> list[float]:
    """Times where sound starts again after at least `quiet` seconds of near-silence."""
    thr = _threshold(rms)
    out, q = [], 0
    need = max(1, int(quiet / frame))
    for i, r in enumerate(rms):
        if r <= thr:
            q += 1
        else:
            if q >= need:
                out.append(i * frame)
            q = 0
    return out


def map_words(clips: list[dict], heard: list[dict], rms: list[float] | None = None) -> tuple[list[dict], list[dict]]:
    """Script words of each clip + Whisper words of the whole voice -> tokens [{clip, w, t0, t1}] and the script words
    Whisper did not hear [{clip, w}]. Times always stay inside their own clip and in order."""
    onsets = _onsets(rms) if rms else []
    tokens, missing = [], []
    for c in clips:
        a, b = c["start"], c["start"] + c["dur"]
        mine = [h for h in heard if a - 0.15 <= (h["start"] + h["end"]) / 2 <= b + 0.15]
        words = script_words(c["text"])
        if not words:
            continue
        sm = difflib.SequenceMatcher(a=[_norm(w) for w in words], b=[_norm(h["word"]) for h in mine], autojunk=False)
        times: list[tuple[float, float] | None] = [None] * len(words)
        for blk in sm.get_matching_blocks():
            for k in range(blk.size):
                h = mine[blk.b + k]
                times[blk.a + k] = (float(h["start"]), float(h["end"]))
        for i, tm in enumerate(times):
            if tm is None:
                missing.append({"clip": c["id"], "w": words[i]})
        # fill words Whisper missed: share the time between the known neighbours by word length
        lo = a + PAD_BEFORE * 0.5
        i = 0
        while i < len(words):
            if times[i] is not None:
                i += 1
                continue
            j = i
            while j < len(words) and times[j] is None:
                j += 1
            t_from = times[i - 1][1] if i > 0 else lo
            t_to = times[j][0] if j < len(words) else b - PAD_AFTER * 0.5
            t_to = max(t_to, t_from + 0.05 * (j - i))
            lens = [max(1, len(_norm(w))) for w in words[i:j]]
            total = float(sum(lens)); t = t_from
            for k, ln in enumerate(lens):
                d = (t_to - t_from) * ln / total
                times[i + k] = (t, t + d); t += d
            i = j
        prev_end = a
        for i, w in enumerate(words):
            t0, t1 = times[i]
            t0 = min(max(t0, a, prev_end), b - 0.02)
            near = [o for o in onsets if t0 - 0.35 <= o <= t0 + 0.05 and o >= max(a, prev_end)]
            if near:                                  # Whisper is often late: use the real sound onset
                t0 = near[-1] if near[-1] <= t0 else near[0]
            t1 = min(max(t1, t0 + 0.04), b)
            tokens.append({"clip": c["id"], "w": w, "t0": round(t0, 3), "t1": round(t1, 3)})
            prev_end = t0 + 0.02
    return tokens, missing


# ---------------------------------------------------------------- settings, paths, jobs
def settings_for(video: str) -> dict:
    """Assembly settings: defaults < channel (channels.json) < video.json settings."""
    d = video_dir(video)
    m = read(d / "video.json", {}) or {}
    ch = (read(STUDIO / "claude_memory" / "channels.json", {}) or {}).get(m.get("channel") or "", {}) or {}
    s = {**DEFAULTS}
    for src in (ch, m.get("settings") or {}):
        for k in DEFAULTS:
            if isinstance(src.get(k), (int, float)) and not isinstance(src.get(k), bool):
                s[k] = float(src[k])
    if not 0.8 <= s["atempo"] <= 1.25:
        raise ValueError(f"atempo {s['atempo']} is outside 0.8..1.25 -- check channels.json / video.json settings")
    return s


def public_slug(video: str, given: str | None = None) -> str | None:
    """Folder name under studio/public for this video's voice.wav and plan.json: --public, then video.json
    remotion.public, then edit/scenes.json remotion.public, then the plan.json the composition imports."""
    if given:
        return given.strip("/")
    d = video_dir(video)
    m = read(d / "video.json", {}) or {}
    for src in ((m.get("remotion") or {}).get("public"), ((peek(d / "edit" / "scenes.json", {}) or {}).get("remotion") or {}).get("public")):
        if src:
            return str(src).strip("/")
    comp = (m.get("remotion") or {}).get("composition")
    if comp:
        try:
            from project import composition_source
            f = composition_source(comp)
            if f:
                hit = re.search(r"public/([\w.\-]+)/plan\.json", f.read_text(encoding="utf-8"))
                if hit:
                    return hit.group(1)
        except Exception:  # noqa: BLE001
            pass
    return None


def _tag(video: str) -> str:
    return video                                                        # job "video" tag = path inside videos/


def job_dir(video: str, name: str) -> Path:
    real = video_dir(video) / "jobs" / name
    return real if real.exists() else JOBS_OUT / name


def submit_job(video: str, name: str, job: dict) -> Path:
    """Write the job into the app's inbox (only if it has not run yet). Returns its result folder."""
    folder = job_dir(video, name)
    st = peek(folder / "status.json", {}) or {}
    if st.get("state") in ("done", "running") or (JOBS_INBOX / f"{name}.json").exists():
        return folder
    JOBS_INBOX.mkdir(parents=True, exist_ok=True)
    write(JOBS_INBOX / f"{name}.json", {**job, "video": _tag(video)})
    return folder


def wait_job(video: str, name: str, seconds: float) -> dict:
    """status.json of the job ({} while not started). Waits up to `seconds` for done/failed."""
    end = time.time() + seconds
    while True:
        st = peek(job_dir(video, name) / "status.json", {}) or {}
        if st.get("state") in ("done", "failed") or time.time() >= end:
            return st
        time.sleep(2)


# ---------------------------------------------------------------- audio io (ffmpeg)
def _ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if not exe:
        raise ToolMissing("ffmpeg is not installed on this machine")
    try:
        subprocess.run([exe, "-version"], capture_output=True, timeout=20, check=True)
    except (OSError, subprocess.SubprocessError) as ex:
        raise ToolMissing(f"ffmpeg cannot run here ({ex})") from ex
    return exe


def decode(path: Path, af: str | None = None) -> array.array:
    """Audio file -> mono 16-bit samples at 48 kHz (optionally through an ffmpeg filter)."""
    cmd = [_ffmpeg(), "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "s16le", "-"]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode:
        raise RuntimeError(f"ffmpeg could not read {path.name}: {r.stderr.decode(errors='replace')[-300:]}")
    a = array.array("h")
    a.frombytes(r.stdout[: len(r.stdout) // 2 * 2])
    return a


def write_wav(path: Path, samples: array.array) -> None:
    tmp = path.with_name(f".{path.name}.part")
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(samples.tobytes())
    tmp.replace(path)


def mean_db(samples) -> float:
    if not samples:
        return -99.0
    step = max(1, len(samples) // 200000)
    xs = samples[::step]
    ms = sum(x * x for x in xs) / len(xs)
    return round(10 * math.log10(ms / 32768.0 ** 2) if ms else -99.0, 1)


# ---------------------------------------------------------------- 3. assembly
def assemble(video: str, slug: str, lines: list[dict], wav_dir: Path, cfg: dict) -> dict:
    """Sentence wavs -> studio/public/<slug>/voice.wav + plan.json (clips, voice_end, TOTAL; tokens kept only if the
    clips did not change). Returns a report."""
    out_dir = STUDIO / "public" / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    pieces, notes, samples_by_id = [], [], {}
    for ln in lines:
        f = wav_dir / f"{ln['id']}.wav"
        if not f.exists():
            raise FileNotFoundError(f"sentence {ln['id']} has no audio ({f.name} missing in {wav_dir})")
        raw = decode(f)
        rms = frame_rms(raw)
        b = speech_bounds(rms)
        if b is None:
            raise RuntimeError(f"sentence {ln['id']} is silent: \"{ln['text'][:60]}\" -- re-record it (force)")
        dur = len(raw) / SR
        a0, b0 = max(0.0, b[0] - PAD_BEFORE), min(dur, b[1] + PAD_AFTER)
        for at, length in pauses_inside(rms, b[0], b[1]):
            notes.append(f"{ln['id']}: {length:.2f} s pause inside the sentence at {at:.2f} s (not cut -- listen; "
                         f"re-record this line with force if it sounds stuck)")
        seg = b0 - a0
        af = (f"atrim=start={a0:.4f}:end={b0:.4f},asetpts=N/SR/TB,afade=t=in:d={FADE_IN},"
              f"afade=t=out:st={max(0.0, seg - FADE_OUT):.4f}:d={FADE_OUT}")
        if abs(cfg["atempo"] - 1.0) > 1e-6:
            af += f",atempo={cfg['atempo']:.4f}"
        piece = decode(f, af)
        samples_by_id[ln["id"]] = piece
        pieces.append({"id": ln["id"], "para": ln["para"], "text": ln["text"], "dur": len(piece) / SR,
                       "trimmed": [round(a0, 3), round(dur - b0, 3)]})
    lay = layout(pieces, cfg)
    total_n = int(round(lay["TOTAL"] * SR))
    out = array.array("h", bytes(2 * total_n))
    for c in lay["clips"]:
        s = samples_by_id[c["id"]]
        i0 = int(round(c["start"] * SR))
        n = min(len(s), total_n - i0)
        out[i0:i0 + n] = s[:n]
    write_wav(out_dir / "voice.wav", out)
    plan_f = out_dir / "plan.json"
    old = read(plan_f, {}) or {}
    same_clips = [(c["id"], c["start"], c["dur"]) for c in old.get("clips") or []] == [(c["id"], c["start"], c["dur"]) for c in lay["clips"]]
    plan = {**old, **lay}
    if not same_clips:
        plan.pop("tokens", None)                         # old word times no longer fit: made again in step 4
    plan["voice"] = {"file": f"{slug}/voice.wav", "built": time.strftime("%Y-%m-%d %H:%M"), "atempo": cfg["atempo"],
                     "sentence_gap": cfg["sentence_gap"], "paragraph_gap": cfg["paragraph_gap"], "lead_in": cfg["lead_in"],
                     "end_hold": cfg["end_hold"], "lines": len(lines),
                     "sha1": hashlib.sha1(out.tobytes()).hexdigest()[:12]}
    write(plan_f, plan)
    return {"voice_wav": f"studio/public/{slug}/voice.wav", "plan_json": f"studio/public/{slug}/plan.json",
            "seconds": lay["TOTAL"], "voice_end": lay["voice_end"], "sentences": len(lines), "mean_db": mean_db(out),
            "notes": notes, "clips_changed": not same_clips}


def add_words(slug: str, words_file: Path) -> dict:
    """Whisper words.json of voice.wav -> plan.json tokens."""
    out_dir = STUDIO / "public" / slug
    plan_f = out_dir / "plan.json"
    plan = read(plan_f, {}) or {}
    heard = read(words_file, []) or []
    rms = frame_rms(decode(out_dir / "voice.wav"))
    tokens, missing = map_words(plan.get("clips") or [], heard, rms)
    plan["tokens"] = tokens
    plan.setdefault("voice", {})["words_from"] = words_file.parent.name
    write(plan_f, plan)
    by_clip: dict[str, int] = {}
    for m in missing:
        by_clip[m["clip"]] = by_clip.get(m["clip"], 0) + 1
    sizes = {c["id"]: len(script_words(c["text"])) for c in plan.get("clips") or []}
    bad = [k for k, n in by_clip.items() if n >= max(2, 0.25 * sizes.get(k, 1))]
    return {"tokens": len(tokens), "words_not_heard": [f"{m['clip']}:{m['w']}" for m in missing][:40],
            "check_these_lines": bad}


# ---------------------------------------------------------------- the whole step
def build(video: str, script: str | None = None, slug: str | None = None, wait: float = 540, words: bool = True) -> dict:
    d = video_dir(video)
    slug = public_slug(video, slug)
    if not slug:
        return {"ok": False, "error": "I don't know this video's folder under studio/public. Run again with --public <slug> "
                                      "(the folder the composition reads voice.wav / plan.json from)."}
    src = Path(script) if script else d / "script" / "approved.md"
    if not src.is_absolute():
        src = (d / src) if (d / src).exists() else (PROJECT / src)
    if not src.exists():
        return {"ok": False, "error": f"script not found: {src}. Approve the script first (cli.py approve <video> script) "
                                      "or pass --script <file>."}
    lines, warnings = script_lines(src.read_text(encoding="utf-8"))
    if not lines:
        return {"ok": False, "error": f"no spoken sentences found in {src.name}"}
    cfg = settings_for(video)
    m = read(d / "video.json", {}) or {}
    rem = dict(m.get("remotion") or {})
    if rem.get("public") != slug:                           # remember the folder for render checks and the next run
        from project import _save_meta
        m["remotion"] = {**rem, "public": slug}
        _save_meta(d, m)
    key = hashlib.sha1(json.dumps([l["text"] for l in lines]).encode()).hexdigest()[:8]
    name = f"{re.sub(r'[^A-Za-z0-9_-]', '_', slug)}_voice_{key}"
    folder = submit_job(video, name, {"type": "speech", "lines": [{"id": l["id"], "text": l["text"]} for l in lines]})
    st = wait_job(video, name, wait)
    base = {"video": video, "public": slug, "sentences": len(lines), "speech_job": name, "warnings": warnings}
    def not_made() -> list[dict]:
        return [l for l in lines if not (job_dir(video, name) / f"{l['id']}.wav").exists()]
    if st.get("state") == "failed":
        # audit C1: say WHICH sentence stopped it; nothing is assembled from a voice with a gap
        miss = not_made()
        where = (f" at sentence {miss[0]['id']} (\"{miss[0]['text'][:70]}\"); {len(miss)} of {len(lines)} sentences "
                 "have no audio, nothing was assembled") if miss else ""
        return {"ok": False, **base, "missing_sentences": [l["id"] for l in miss],
                "error": f"voice job failed{where}: {st.get('error')}",
                "run_again": f'python3 studio_mcp/cli.py voice "{video}" --public {slug}  (finished sentences are kept, not paid twice)'}
    if st.get("state") != "done":
        return {"ok": False, **base, "waiting": True,
                "error": "the voice job is not finished yet" + ("" if st else " (not started: is the app running? cli.py doctor)"),
                "run_again": f'python3 studio_mcp/cli.py voice "{video}" --public {slug}'}
    miss = not_made()
    if miss:                                                 # "done" but a sentence file is missing: never a voice with a gap
        return {"ok": False, **base, "missing_sentences": [l["id"] for l in miss],
                "error": f"the voice job says done, but sentence {miss[0]['id']} (\"{miss[0]['text'][:70]}\") has no audio "
                         f"({len(miss)} of {len(lines)} missing); nothing was assembled. Run the voice step again."}
    try:
        rep = assemble(video, slug, lines, job_dir(video, name), cfg)
    except (FileNotFoundError, RuntimeError) as ex:          # silent sentence, unreadable file: a plain answer, not a crash
        return {"ok": False, **base, "error": f"the voice could not be assembled: {ex}. Nothing was changed."}
    res = {"ok": True, **base, **rep, "settings": cfg}
    # audit C4: too long for the channel? said now, not after the render
    ch = (read(STUDIO / "claude_memory" / "channels.json", {}) or {}).get(m.get("channel") or "", {}) or {}
    limit = ch.get("max_seconds")
    if isinstance(limit, (int, float)) and rep["seconds"] > limit:
        res["too_long"] = (f"the voice is {rep['seconds']:.0f} s, but {m.get('channel')} videos are at most {limit:g} s "
                           f"(channels.json max_seconds): shorten the script before building scenes")
        res["warnings"] = list(warnings) + [res["too_long"]]
    if words:
        wav = STUDIO / "public" / slug / "voice.wav"
        wkey = (read(STUDIO / "public" / slug / "plan.json", {}) or {}).get("voice", {}).get("sha1", "x")
        wname = f"{re.sub(r'[^A-Za-z0-9_-]', '_', slug)}_words_{wkey}"
        submit_job(video, wname, {"type": "transcribe", "file": wav.relative_to(PROJECT).as_posix()})
        wst = wait_job(video, wname, wait)
        if wst.get("state") == "done":
            res["words"] = add_words(slug, job_dir(video, wname) / "words.json")
        else:
            res.update(ok=False, waiting=wst.get("state") != "failed",
                       error=f"word timing job {wst.get('state') or 'not started'}: {wst.get('error') or 'run the same command again'}",
                       run_again=f'python3 studio_mcp/cli.py voice "{video}" --public {slug}')
            return res
    from project import resync
    res["resync"] = resync(video)
    return res
