"""Builds the Easy Go sound library from Freesound (CC0 sounds only, so they are free to use in any video).

Run (from the backend folder, with FREESOUND_API_KEY and OPENAI_API_KEY in .env):
    python3 tools/build_sound_library.py            # all concepts that are not done yet (safe to run again)
    python3 tools/build_sound_library.py water_splash drip     # only these concepts (rebuilds them)

What it does for each concept (a plain idea like "water splash"):
  1. searches Freesound for CC0 sounds of the right length, popular first,
  2. throws away anything that looks like music or a voice,
  3. downloads the preview, trims the silence, makes one clean mono wav (peak -3 dBFS),
  4. measures how loud it really is, so the video mixer can even out every sound,
  5. asks the AI to read each sound's title, tags and description and write one plain sentence about it
     (and to reject sounds that don't match the concept),
  6. writes backend/app/assets/sounds/library.json: the "cards" the AI planner reads, plus credit info.
Preview files from Freesound need no login. Everything is CC0 (no credit needed), the credit is kept anyway.
"""
from __future__ import annotations

import asyncio
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path

import httpx
import numpy as np

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
OUT = BACKEND / "app" / "assets" / "sounds"
SR = 44100
API = "https://freesound.org/apiv2/search/text/"

# concept -> (what it is, kind, [search phrases], (min s, max s))   kind: hit = one short sound, loop = quiet background under a scene
H, L = "hit", "loop"
CONCEPTS: dict[str, tuple[str, str, list[str], tuple[float, float]]] = {
    # computers, phones, office
    "keyboard_typing": ("someone typing on a computer keyboard", H, ["keyboard typing", "typing on laptop"], (1.5, 8)),
    "mouse_click": ("a single computer mouse click", H, ["mouse click", "computer click"], (0.1, 1.5)),
    "notification_ping": ("a soft phone or app notification ping", H, ["notification ping", "message notification"], (0.3, 3)),
    "success_chime": ("a happy success or level-up chime", H, ["success chime", "achievement unlocked", "positive notification"], (0.5, 4)),
    "error_buzz": ("a short error or wrong-answer buzz", H, ["error buzz", "wrong answer buzzer"], (0.3, 3)),
    "data_blips": ("quick digital computer data blips and beeps", H, ["computer data beeps", "digital blips", "sci-fi computer processing"], (1, 6)),
    "scifi_interface": ("a futuristic screen interface sound, hologram or scan", H, ["futuristic interface", "hologram scan", "sci-fi ui"], (0.5, 5)),
    "glitch": ("a digital glitch or static burst", H, ["digital glitch", "glitch noise"], (0.3, 3)),
    "power_up": ("a machine or device powering up", H, ["power up", "startup sound", "machine start up", "charging up"], (0.5, 8)),
    "power_down": ("a machine or device powering down", H, ["power down", "shutdown"], (0.8, 5)),
    "switch_click": ("a light switch or toggle click", H, ["switch click", "toggle switch"], (0.1, 1.5)),
    "camera_shutter": ("a camera photo shutter click", H, ["camera shutter", "photo click"], (0.2, 2)),
    "phone_vibrate": ("a phone vibrating on a table", H, ["phone vibrate", "mobile vibration"], (0.5, 4)),
    "server_hum": ("the steady fan hum of a server room or data centre", L, ["server room", "data center fan", "computer fan hum"], (8, 40)),
    "office_ambience": ("a quiet office with soft keyboard and murmur", L, ["office ambience", "office room tone"], (8, 40)),
    # paper, writing, small objects
    "paper_rustle": ("paper being moved or rustled", H, ["paper rustle", "paper shuffle"], (0.5, 4)),
    "page_turn": ("a book page being turned", H, ["page turn", "book page flip"], (0.3, 3)),
    "pen_scribble": ("a pen writing or scribbling on paper", H, ["pen writing", "pencil scribble"], (0.8, 6)),
    "chalk_writing": ("chalk writing on a blackboard", H, ["chalk writing", "blackboard chalk"], (0.8, 6)),
    "stamp": ("a rubber stamp being pressed", H, ["rubber stamp", "stamp thud"], (0.2, 2)),
    "scissors_cut": ("scissors cutting", H, ["scissors cut", "scissors snip"], (0.2, 3)),
    "zipper": ("a zipper opening or closing", H, ["zipper"], (0.3, 3)),
    # money
    "coins": ("coins dropping or clinking", H, ["coins drop", "coin clink"], (0.5, 5)),
    "cash_register": ("a cash register opening, ka-ching", H, ["cash register", "ka-ching"], (0.5, 4)),
    # time, alarms, bells
    "clock_tick": ("a clock ticking", H, ["clock ticking", "wall clock tick"], (2, 12)),
    "alarm_beep": ("an alarm beeping", H, ["alarm beep", "digital alarm"], (1, 6)),
    "siren": ("an emergency siren", H, ["siren", "emergency alarm"], (2, 10)),
    "bell_ring": ("a bell ringing", H, ["bell ring", "bell chime"], (1, 6)),
    "whistle": ("a short whistle blow", H, ["whistle blow"], (0.3, 3)),
    # people and places
    "footsteps": ("footsteps walking", H, ["footsteps walking", "footsteps concrete"], (2, 10)),
    "door_close": ("a door closing", H, ["door close", "door shut"], (0.3, 3)),
    "door_knock": ("knocking on a door", H, ["door knock", "knocking"], (0.5, 4)),
    "applause": ("a crowd clapping and applauding", H, ["applause", "audience clapping"], (2, 10)),
    "crowd_cheer": ("a crowd cheering", H, ["crowd cheer", "stadium cheer"], (2, 10)),
    "crowd_murmur": ("a crowd murmuring in the background", L, ["crowd murmur", "people crowd ambience"], (8, 40)),
    "heartbeat": ("a steady human heartbeat", H, ["heartbeat", "heart beating"], (3, 12)),
    "ecg_beep": ("a hospital heart-monitor beep", H, ["heart monitor beep", "ecg beep", "hospital monitor"], (2, 10)),
    "cafe_ambience": ("a cafe with quiet chatter and cups", L, ["cafe ambience", "coffee shop ambience"], (8, 40)),
    # electricity and fire
    "electric_zap": ("an electric zap or shock", H, ["electric zap", "electricity shock", "lightning bolt zap"], (0.3, 4)),
    "electric_crackle": ("electric sparks crackling", H, ["electric sparks", "electricity crackle"], (1, 6)),
    "electric_hum": ("a steady electric buzz of power equipment", L, ["electric hum", "transformer hum", "high voltage buzz"], (8, 40)),
    "fire_crackle": ("a fire crackling", L, ["fire crackling", "campfire"], (8, 40)),
    "explosion": ("an explosion or a big boom", H, ["explosion", "boom blast"], (1, 6)),
    # weather and nature
    "thunder": ("a rolling thunder clap", H, ["thunder clap", "thunder rumble"], (2, 10)),
    "rain": ("steady rain falling", L, ["rain ambience", "rain falling"], (8, 40)),
    "storm": ("a heavy storm with wind and rain", L, ["thunderstorm ambience", "storm rain wind"], (8, 40)),
    "wind": ("wind blowing", L, ["wind blowing", "wind ambience"], (8, 40)),
    "wind_gust": ("a single strong gust of wind", H, ["wind gust", "strong wind"], (1.5, 8)),
    "ocean_waves": ("ocean waves rolling on a shore", L, ["ocean waves", "sea waves beach"], (8, 40)),
    "river_stream": ("a stream or river flowing", L, ["river stream flowing", "creek water"], (8, 40)),
    "forest_birds": ("a forest with birdsong", L, ["forest birds ambience", "birdsong morning"], (8, 40)),
    "insects_night": ("night crickets and insects", L, ["crickets night", "night insects"], (8, 40)),
    "city_traffic": ("distant city traffic", L, ["city traffic ambience", "street traffic"], (8, 40)),
    "desert_wind": ("dry empty desert wind", L, ["desert wind", "dry wind ambience"], (8, 40)),
    # water and liquids
    "water_splash": ("a splash of water", H, ["water splash", "splash into water"], (0.4, 4)),
    "water_drip": ("a single water drip or a few drops", H, ["water drip", "droplet"], (0.3, 5)),
    "water_pour": ("water being poured", H, ["pouring water", "water pour glass"], (1, 8)),
    "water_flow": ("water running or flowing steadily", L, ["running water", "water flowing pipe", "tap water"], (8, 40)),
    "bubbles": ("bubbles bubbling in water", H, ["bubbles water", "bubbling"], (1, 8)),
    "boiling": ("water boiling", L, ["boiling water", "kettle boil"], (6, 30)),
    "steam_hiss": ("steam hissing out of a pipe or valve", H, ["steam hiss", "steam release", "pressure valve"], (1, 8)),
    "ice_clink": ("ice cubes clinking in a glass", H, ["ice cubes glass", "ice clink"], (0.5, 5)),
    "glass_clink": ("a glass clinking", H, ["glass clink", "glasses toast"], (0.2, 3)),
    "sizzle": ("food sizzling in a pan", H, ["sizzle frying", "pan sizzling"], (2, 10)),
    # machines and vehicles
    "machine_hum": ("a steady industrial machine hum", L, ["machine hum", "industrial hum", "motor running"], (8, 40)),
    "factory": ("a busy factory with machinery", L, ["factory ambience", "factory machinery"], (8, 40)),
    "motor_whir": ("an electric motor whirring up", H, ["motor whir", "electric motor"], (1, 6)),
    "robot_servo": ("a small robot arm or servo moving", H, ["servo motor", "robot arm", "robotic movement"], (0.5, 5)),
    "gears_mechanism": ("gears or a mechanism clicking and turning", H, ["gears mechanism", "clockwork"], (1, 8)),
    "hammer_hit": ("a hammer hitting metal or wood", H, ["hammer hit", "hammering"], (0.5, 5)),
    "drill": ("a power drill", H, ["power drill", "drilling"], (1, 6)),
    "car_engine": ("a car engine starting or running", H, ["car engine", "engine start"], (2, 10)),
    "car_horn": ("a car horn honk", H, ["car horn", "honk"], (0.3, 3)),
    "train": ("a train passing", H, ["train passing", "train pass by"], (3, 15)),
    "airplane": ("an aeroplane flying overhead", H, ["airplane", "jet flyover", "plane flying", "aeroplane"], (2, 20)),
    "rocket_launch": ("a rocket launching", H, ["rocket launch", "rocket engine"], (3, 15)),
    "laser": ("a sci-fi laser shot", H, ["laser shot", "sci-fi laser"], (0.3, 3)),
    # sparkle, magic, space
    "magic_sparkle": ("a magical sparkle or shimmer", H, ["magic sparkle", "magic shimmer", "fairy dust"], (0.5, 5)),
    "space_ambience": ("a deep, quiet outer-space drone", L, ["space drone", "dark ambient drone", "sci-fi ambience", "deep space"], (8, 40)),
    "radar_ping": ("a radar or sonar ping", H, ["sonar ping", "radar beep"], (1, 6)),
    "whoosh_hit": ("a heavy cinematic impact hit", H, ["cinematic impact", "heavy hit boom"], (0.8, 5)),
    "heartbeat_tension": ("a tense low rumble that builds suspense", H, ["tension rumble", "suspense drone"], (2, 10)),
    # health and everyday
    "pill_rattle": ("pills rattling in a bottle", H, ["pill bottle rattle", "pills shake"], (0.5, 4)),
    "breath_in": ("a calm slow breath", H, ["calm breathing", "deep breath"], (1, 8)),
    "light_bulb": ("a light bulb switching on, a fizzy idea moment", H, ["light bulb on", "idea light"], (0.3, 3)),
    "box_open": ("a cardboard box or package being opened", H, ["opening cardboard box", "package open"], (0.5, 5)),
    "tv_static": ("old television static noise", H, ["tv static", "white noise static"], (2, 12)),
    # UI and motion graphics (added Oct 2026): short, clean designed sounds for animated labels, icons, counters and transitions
    "ui_pop": ("a small clean pop when a label or icon appears", H, ["ui pop", "interface pop", "bubble pop short"], (0.05, 1)),
    "ui_tap": ("a soft tap on a phone screen", H, ["ui tap", "screen tap", "touch tap"], (0.05, 0.8)),
    "ui_click_soft": ("a soft, modern interface click", H, ["ui click", "soft click interface", "button click"], (0.05, 0.8)),
    "ui_toggle": ("a switch or toggle turning on in an app", H, ["toggle switch ui", "ui toggle"], (0.05, 1)),
    "ui_confirm": ("a short positive confirm sound in an app", H, ["ui confirm", "positive ui", "select confirm"], (0.1, 1.5)),
    "ui_cancel": ("a short soft cancel or back sound in an app", H, ["ui cancel", "ui back", "negative ui soft"], (0.1, 1.5)),
    "ui_swipe": ("a quick swipe across a phone screen", H, ["ui swipe", "swipe whoosh short", "slide swipe"], (0.1, 1.2)),
    "ui_slide_in": ("a panel or card sliding into place", H, ["ui slide", "slide in interface", "menu slide"], (0.1, 1.5)),
    "text_blip": ("a tiny blip for text appearing letter by letter", H, ["text blip", "typewriter blip", "dialogue blip"], (0.03, 0.5)),
    "counter_tick": ("a quick tick of a number counter going up", H, ["counter tick", "score tick", "number tick"], (0.02, 0.5)),
    "rating_ding": ("a bright ding for a star or rating appearing", H, ["star ding", "rating star", "bright ding"], (0.2, 2.5)),
    "lock_snap": ("a crisp snap when something locks into place", H, ["snap lock", "click lock", "magnet snap"], (0.05, 1)),
    "marker_draw": ("a marker or pen drawing a line on paper or a board", H, ["marker drawing", "felt tip pen", "whiteboard marker"], (0.5, 4)),
    "paper_slide": ("a sheet of paper sliding across a table", H, ["paper slide", "paper slide on table"], (0.3, 2.5)),
    "paper_flip": ("a quick flip of a card or paper", H, ["paper flip", "card flip"], (0.1, 1.5)),
    "swoosh_soft": ("a soft, gentle swoosh for a calm transition", H, ["soft swoosh", "gentle whoosh", "air swish"], (0.2, 1.5)),
    "swish_fast": ("a fast, thin swish for a quick motion", H, ["fast swish", "quick whoosh", "swipe whoosh"], (0.1, 0.8)),
    "riser_short": ("a short rising build-up before a reveal", H, ["riser short", "whoosh rise", "build up rise"], (0.8, 3)),
    "riser_long": ("a longer cinematic rising build-up", H, ["cinematic riser", "tension riser", "uplifter"], (3, 8)),
    "downlifter": ("a falling sweep that settles things down", H, ["downlifter", "down sweep", "falling whoosh"], (0.8, 4)),
    "impact_soft": ("a soft, low thud for a gentle hit", H, ["soft impact", "low thud", "soft hit"], (0.2, 2)),
    "boom_cinematic": ("a deep cinematic boom for a big reveal", H, ["cinematic boom", "sub boom", "trailer hit"], (1, 5)),
    "reveal_shimmer": ("a short bright shimmer for a reveal", H, ["reveal shimmer", "bright shimmer", "chime reveal"], (0.5, 3)),
    "bubble_pop": ("a single soft bubble pop", H, ["bubble pop", "single pop"], (0.05, 1)),
    "scan_beep": ("a scanner or barcode beep", H, ["scanner beep", "barcode scan"], (0.1, 1.5)),
    "message_send": ("the sound of a message being sent from a phone", H, ["message sent", "send swoosh", "sent sound"], (0.2, 1.5)),
    "camera_zoom": ("a camera lens zooming or focusing", H, ["camera zoom", "lens focus", "zoom servo"], (0.3, 3)),
}

BAD = re.compile(r"\b(music|song|melody|vocal|vocals|voice|speech|speak|speaking|talking|narrat\w*|singing|jingle|beat|drum ?loop|"
                 r"podcast|commercial|advert\w*|intro|outro|remix|instrumental|track)\b", re.I)


def clean_name(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")


def run(cmd: list[str], **kw):
    return subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, **kw)


def decode(mp3: Path) -> np.ndarray | None:
    p = run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], timeout=60)
    if p.returncode != 0 or not p.stdout:
        return None
    return np.frombuffer(p.stdout, np.float32).astype(np.float64)


def trim_silence(x: np.ndarray, floor_db: float = -48.0) -> np.ndarray:
    peak = np.max(np.abs(x)) or 1.0
    thr = peak * 10 ** (floor_db / 20)
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x[:0]
    pad = int(0.02 * SR)
    return x[max(idx[0] - pad, 0): idx[-1] + pad]


def rms_db(x: np.ndarray) -> float:
    """loudness of the part of the sound that is really playing (quiet gaps are ignored)"""
    if len(x) == 0:
        return -90.0
    win = int(0.05 * SR)
    n = len(x) // win
    if n == 0:
        return 20 * math.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    frames = x[: n * win].reshape(n, win)
    r = np.sqrt((frames ** 2).mean(axis=1))
    active = r > r.max() * 10 ** (-20 / 20)
    val = np.sqrt((r[active] ** 2).mean()) if active.any() else r.max()
    return 20 * math.log10(val + 1e-9)


def fade(x: np.ndarray, fin: float, fout: float) -> np.ndarray:
    x = x.copy()
    i, o = int(fin * SR), int(fout * SR)
    if i and len(x) > i:
        x[:i] *= np.linspace(0, 1, i)
    if o and len(x) > o:
        x[-o:] *= np.linspace(1, 0, o)
    return x


def save_wav(path: Path, x: np.ndarray) -> None:
    x = x - np.mean(x)
    x = x * (10 ** (-3 / 20) / (np.max(np.abs(x)) or 1.0))
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def mix_gain(kind: str, rms: float, peak_db: float = -3.0) -> float:
    """dB to apply in the mix so every sound of a kind is about equally loud next to the voice.
    A short sound's average level lands at about -30 dBFS (voice is about -17), a background loop at about -40; peaks stay under -14 / -27."""
    target = -30.0 if kind == H else -40.0
    gain = target - rms
    ceiling = -14.0 if kind == H else -27.0         # never let the loudest peak of the sound get above this in the mix
    return round(min(gain, ceiling - peak_db), 1)


async def search(client: httpx.AsyncClient, key: str, query: str, lo: float, hi: float) -> list[dict]:
    params = {
        "query": query, "token": key, "page_size": 30, "sort": "downloads_desc",
        "filter": f'license:"Creative Commons 0" duration:[{lo} TO {hi}]',
        "fields": "id,name,tags,description,duration,username,license,previews,avg_rating,num_ratings,num_downloads,url",
    }
    for attempt in range(3):
        r = await client.get(API, params=params, timeout=30)
        if r.status_code == 429:
            await asyncio.sleep(20)
            continue
        r.raise_for_status()
        return r.json().get("results", [])
    return []


async def fetch(client: httpx.AsyncClient, url: str, dest: Path) -> bool:
    for _ in range(3):
        try:
            r = await client.get(url, timeout=60)
            if r.status_code == 200 and r.content:
                dest.write_bytes(r.content)
                return True
        except httpx.HTTPError:
            await asyncio.sleep(2)
    return False


def score(c: dict) -> float:
    return (c.get("avg_rating") or 0) * math.log(2 + (c.get("num_ratings") or 0)) + math.log(2 + (c.get("num_downloads") or 0))


CARD_SYSTEM = """You help build a sound-effect library for short explainer videos. For each candidate sound you get its title, tags and description
from Freesound, and the concept it was searched for. Decide if it is a CLEAN, usable example of the concept: the sound itself, with no music,
no talking, no other loud unrelated noises, not a long pack of different sounds. Reply JSON only:
{"sounds": [{"id": <id>, "ok": true or false, "what": "one plain sentence, at most 14 words, saying what you hear"}]}
Be strict: when the text is unclear or suggests a messy or mixed sound, set ok to false."""


async def make_cards(api_key: str, concept: str, desc: str, items: list[dict]) -> dict[int, dict]:
    from app.services import ai_writer
    listing = "\n".join(
        f'- id {i["id"]}: "{i["name"]}" tags: {", ".join(i["tags"][:10])}. {(i["description"] or "")[:200]}' for i in items)
    data = await ai_writer._chat_json(api_key, CARD_SYSTEM, f'Concept: {concept} ({desc})\n\nCandidates:\n{listing}')
    out = {}
    for s in data.get("sounds") or []:
        try:
            out[int(s["id"])] = {"ok": bool(s.get("ok")), "what": str(s.get("what") or "")[:140]}
        except (KeyError, ValueError, TypeError):
            continue
    return out


async def build_concept(client, fs_key: str, openai_key: str, concept: str, spec, per: int) -> dict | None:
    desc, kind, queries, (lo, hi) = spec
    seen: dict[int, dict] = {}
    for q in queries:
        for c in await search(client, fs_key, q, lo, hi):
            text = f'{c["name"]} {" ".join(c.get("tags") or [])} {(c.get("description") or "")[:300]}'
            if c["id"] in seen or BAD.search(text) or "Creative Commons 0" not in (c.get("license") or "") and "publicdomain/zero" not in (c.get("license") or ""):
                continue
            if not (c.get("previews") or {}).get("preview-hq-mp3"):
                continue
            seen[c["id"]] = c
        await asyncio.sleep(1.2)                       # stay far below Freesound's 60 requests a minute
    ranked = sorted(seen.values(), key=score, reverse=True)[: per * (3 if kind == H else 2)]
    if not ranked:
        return None
    # download + clean every candidate, then let the AI read the text and reject bad ones
    work: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp:
        for c in ranked:
            mp3 = Path(tmp) / f'{c["id"]}.mp3'
            if not await fetch(client, c["previews"]["preview-hq-mp3"], mp3):
                continue
            x = await asyncio.to_thread(decode, mp3)
            if x is None:
                continue
            x = trim_silence(x)
            if len(x) < 0.12 * SR:
                continue
            if kind == H:
                x = fade(x[: int(min(hi, 6.0) * SR)], 0.004, 0.12 if len(x) > 0.6 * SR else 0.03)
            else:
                x = x[: int(30 * SR)]
                x = fade(x, 0.3, 0.3)
            work.append({"c": c, "x": x})
    if not work:
        return None
    cards = {}
    if openai_key:
        try:
            cards = await make_cards(openai_key, concept, desc, [
                {"id": w["c"]["id"], "name": w["c"]["name"], "tags": w["c"].get("tags") or [], "description": w["c"].get("description")}
                for w in work])
        except Exception as exc:  # noqa: BLE001
            print(f"  (AI cards failed for {concept}: {exc}; keeping sounds without a card check)")
    files = []
    for w in work:
        c = w["c"]
        card = cards.get(c["id"])
        if cards and (not card or not card["ok"]):
            continue
        name = f"{concept}_{len(files) + 1}.wav"
        x = w["x"]
        await asyncio.to_thread(save_wav, OUT / name, x)
        xn = (x - np.mean(x)) / (np.max(np.abs(x - np.mean(x))) or 1.0) * 10 ** (-3 / 20)     # the file as saved: peak -3 dBFS
        r = rms_db(xn)
        files.append({
            "file": name, "seconds": round(len(x) / SR, 2), "gain_db": mix_gain(kind, r), "what": (card or {}).get("what") or c["name"][:80],
            "title": c["name"][:100], "freesound_id": c["id"], "by": c.get("username"), "license": "CC0", "url": c.get("url"),
        })
        if len(files) >= per:
            break
    if not files:
        return None
    return {"what": desc, "kind": kind, "files": files}


async def main(only: list[str], per: int) -> None:
    from app.config import get_settings
    s = get_settings()
    fs_key = os.environ.get("FREESOUND_API_KEY") or getattr(s, "FREESOUND_API_KEY", "") or ""
    if not fs_key:
        for line in (BACKEND / ".env").read_text().splitlines():
            if line.startswith("FREESOUND_API_KEY="):
                fs_key = line.split("=", 1)[1].strip()
    if not fs_key:
        sys.exit("Put FREESOUND_API_KEY=... in backend/.env first.")
    OUT.mkdir(parents=True, exist_ok=True)
    lib_path = OUT / "library.json"
    lib = json.loads(lib_path.read_text()) if lib_path.exists() else {"concepts": {}}
    todo = [c for c in CONCEPTS if (c in only if only else c not in lib["concepts"])]
    print(f"{len(todo)} concepts to build, {len(lib['concepts'])} already done")
    t0 = time.monotonic()
    sem = asyncio.Semaphore(int(os.environ.get("PARALLEL", "5")))      # a few concepts at a time (Freesound allows 60 requests a minute)
    budget = float(os.environ.get("BUILD_SECONDS", "100000"))

    async def one(client, n: int, concept: str) -> None:
        async with sem:
            if time.monotonic() - t0 > budget:
                return
            try:
                res = await asyncio.wait_for(build_concept(client, fs_key, s.OPENAI_API_KEY, concept, CONCEPTS[concept], per), 165)
            except Exception as exc:  # noqa: BLE001
                print(f"[{n}/{len(todo)}] {concept}: FAILED {type(exc).__name__} {exc}", flush=True)
                return
            if res:
                lib["concepts"][concept] = res
                lib_path.write_text(json.dumps(lib, indent=1, ensure_ascii=False))
            print(f"[{n}/{len(todo)}] {concept}: {len(res['files']) if res else 0} sounds", flush=True)

    async with httpx.AsyncClient(follow_redirects=True) as client:
        await asyncio.gather(*(one(client, n, c) for n, c in enumerate(todo, 1)))
    if time.monotonic() - t0 > budget:
        print("time budget reached; run again to continue")
    total = sum(len(c["files"]) for c in lib["concepts"].values())
    print(f"library: {len(lib['concepts'])} concepts, {total} sounds")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    asyncio.run(main(args, int(os.environ.get("PER_CONCEPT", "4"))))
