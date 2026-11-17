"""Sound effects for a video: a whoosh on every picture change, plus one fitting sound per scene.

SHORT SOUND EFFECTS ONLY, NOT MUSIC (background music is the separate Music library).
One catalogue lists every effect: backend/app/assets/sounds/library.json. It holds the recorded CC0 sounds from Freesound
(files in assets/sounds) AND the 27 sounds made by code (concepts named code_*, files in assets/sfx, made by
backend/tools/make_sfx.py, no licence needed). The code_* entries have "planner": false, so the AI does not pick them
for scenes; the code below still uses those files directly for cuts and the old tags.
Everything here is plain code: the AI only says WHICH sound fits a scene (a word from SOUND_TAGS); this file decides when it plays,
how loud it is, and mixes the whole sound-effects track into one file that the video renderer adds under the voice.
Switch off for all videos: SFX=0 in backend/.env. Louder / quieter: SFX_DB=3 or SFX_DB=-4 (decibels, default 0).
"""
from __future__ import annotations

import logging
import os
import random
import re
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path

log = logging.getLogger("sfx")

SFX_DIR = Path(__file__).resolve().parent.parent / "assets" / "sfx"
TRANSITION_SECONDS = 14 / 30          # the picture cross-fade (remotion_render.TRANSITION_FRAMES at 30 fps)

# What the AI may choose for a scene. Events are one short sound; beds are a quiet loop under the whole scene.
EVENT_TAGS = {
    "zap": "zap", "thunder": "thunder", "splash": "splash", "drip": "drip", "bubbles": "bubbles", "impact": "impact",
    "thump": "thump", "ding": "ding", "shimmer": "shimmer", "sparkle": "sparkle", "blips": "blips", "typing": "typing",
    "tick": "tick", "alarm": "alarm", "sonar": "sonar", "crackle": "crackle", "pop": "pop_in",
}
BED_TAGS = {"wind": "bed_wind", "rain": "bed_rain", "water": "bed_water", "hum": "bed_hum", "machine": "bed_machine", "space": "bed_space"}
SOUND_TAGS = tuple(EVENT_TAGS) + tuple(BED_TAGS)

# ---- the recorded library (backend/tools/build_sound_library.py): real CC0 sounds, one "concept" per kind of sound ----
LIB_DIR = Path(__file__).resolve().parent.parent / "assets" / "sounds"
_LIB: dict | None = None
# the first (synthesized) tags now have a recorded twin; old videos and the keyword rules still use the old words
LEGACY_TO_CONCEPT = {
    "zap": "electric_zap", "thunder": "thunder", "splash": "water_splash", "drip": "water_drip", "bubbles": "bubbles",
    "impact": "whoosh_hit", "ding": "success_chime", "shimmer": "magic_sparkle", "sparkle": "magic_sparkle", "blips": "data_blips",
    "typing": "keyboard_typing", "tick": "clock_tick", "alarm": "alarm_beep", "sonar": "radar_ping", "crackle": "electric_crackle",
    "wind": "wind", "rain": "rain", "water": "water_flow", "hum": "server_hum", "machine": "machine_hum", "space": "space_ambience",
}


def library() -> dict:
    """{concept: {"what", "kind": "hit"|"loop", "files": [...]}}; empty when the library was not built."""
    global _LIB
    if _LIB is None:
        try:
            import json
            data = json.loads((LIB_DIR / "library.json").read_text(encoding="utf-8")).get("concepts") or {}
            _LIB = {k: v for k, v in data.items() if v.get("files")}
        except (OSError, ValueError):
            _LIB = {}
    return _LIB


def modern(tag: str) -> str:
    """The recorded concept for a tag (old word or concept), or the tag itself when there is no recorded one."""
    lib = library()
    if tag in lib:
        return tag
    twin = LEGACY_TO_CONCEPT.get(tag)
    return twin if twin in lib else tag


def choices() -> list[str]:
    """The words the AI may pick from: the recorded concepts if the library exists, else the old synthesized words."""
    return [k for k, v in library().items() if v.get("planner", True)] or list(SOUND_TAGS)


def catalogue_text() -> str:
    lib = library()
    if not lib:
        return ", ".join(SOUND_TAGS)
    return "\n".join(f'  - {k}: {v.get("what", k)}{" (quiet background loop)" if v.get("kind") == "loop" else ""}' for k, v in lib.items() if v.get("planner", True))


def is_loop(tag: str) -> bool:
    lib = library()
    return lib[tag].get("kind") == "loop" if tag in lib else tag in BED_TAGS


def resolve(tag: str, rnd: random.Random) -> dict | None:
    """What to play for a tag: {"path", "gain_db" (mix gain, None = use LEVEL_DB), "db", "seconds", "loop"} or None."""
    tag = modern(tag)
    lib = library()
    if tag in lib:
        pick = rnd.choice(lib[tag]["files"])
        path = LIB_DIR / pick["file"]
        if path.exists():
            return {"path": path, "gain_db": float(pick.get("gain_db", -12)), "db": 0.0, "seconds": float(pick.get("seconds") or 3), "loop": lib[tag].get("kind") == "loop"}
    name = EVENT_TAGS.get(tag) or BED_TAGS.get(tag)
    if name and (SFX_DIR / f"{name}.wav").exists():
        return {"path": SFX_DIR / f"{name}.wav", "gain_db": None, "db": LEVEL_DB[name], "seconds": _wav_seconds(name), "loop": tag in BED_TAGS}
    return None
CUTS = ("whoosh_soft", "whoosh_fast", "whoosh_down")
PAYOFF_CUT = "whoosh_rise"

# loudness of each sound: its PEAK in dBFS after mixing (the voice is about -1.5 dBFS at its peaks)
LEVEL_DB = {
    "whoosh_soft": -14, "whoosh_fast": -14, "whoosh_down": -14, "whoosh_rise": -13, "pop_in": -15, "impact": -11, "thump": -12,
    "ding": -16, "shimmer": -17, "sparkle": -18, "blips": -20, "typing": -19, "tick": -20, "alarm": -17, "sonar": -17, "zap": -12,
    "crackle": -18, "drip": -16, "bubbles": -19, "splash": -14, "thunder": -12,
    "bed_wind": -29, "bed_rain": -28, "bed_water": -28, "bed_hum": -30, "bed_machine": -29, "bed_space": -29,
}
# when the loudest part of a cut sound happens (seconds after its start), so it can be lined up with the picture change
CUT_PEAK = {"whoosh_soft": 0.41, "whoosh_fast": 0.21, "whoosh_down": 0.25, "whoosh_rise": 0.72}

# fallback when the AI gave no usable word: plain keyword rules on the scene's narration
KEYWORDS = [
    (r"lightning|\bbolt\b|electric|voltage|\bshock|\bsparks?\b", "zap"),
    (r"thunder|storm", "thunder"),
    (r"\bdrops?\b|droplets?|\bdrip", "drip"),
    (r"\brain", "rain"),
    (r"data cent|server|\bchips?\b|processor|\bGPU", "hum"),
    (r"evaporat|steam|boil|cooling tower|\bpump", "machine"),
    (r"\bwater|gallon|river|lake|flood|ocean|\bsea\b", "water"),
    (r"\bfire\b|flames?|\bburn|\bblaze", "crackle"),
    (r"\bwind\b|desert|\bdry\b|drought", "wind"),
    (r"space|satellite|orbit|planet|universe|rocket", "space"),
    (r"keyboard|\btyp(e|ing)\b|prompt|chatbot", "typing"),
    (r"\bdata\b|algorithm|\bcode\b|software|network|\bAI\b", "blips"),
    (r"warning|danger|emergency|\bsiren", "alarm"),
    (r"engine|motor|factory|turbine|machine", "machine"),
]


def enabled() -> bool:
    return os.environ.get("SFX", "1").strip().lower() not in ("0", "off", "no", "false")


def master_db() -> float:
    try:
        return float(os.environ.get("SFX_DB", "0"))
    except ValueError:
        return 0.0


def clean_tag(tag) -> str:
    tag = str(tag or "").strip().lower()
    return tag if (tag in SOUND_TAGS or tag in library()) else ""


def tags_for(texts: list[str], given: list | None = None) -> list[str]:
    """One sound word per scene (empty = none). The AI's choice is trusted, including "nothing fits" (an empty word): a scene with no
    fitting sound stays silent. Keyword rules are only a fallback when the AI gave no list at all (old videos, failed AI call).
    With the old synthesized words only (no recorded library) a few rhythm rules are added as before."""
    n = len(texts)
    have_lib = bool(library())
    trust = bool(given) and len(given) >= n
    tags, from_ai = [], []
    for i, text in enumerate(texts):
        tag = clean_tag(given[i]) if given and i < len(given) else ""
        from_ai.append(bool(tag))
        if not tag and not (trust and have_lib):
            for pattern, word in KEYWORDS:
                if re.search(pattern, text or "", re.I):
                    tag = word
                    break
        tags.append(modern(tag) if tag else "")
    if not have_lib:
        if n > 1 and not from_ai[-1]:
            tags[-1] = "ding"            # the payoff line gets a soft chime, whatever words it has
    # variety: the same sound again only 3+ scenes later and at most twice; at most one quiet loop for every three scenes
    beds, used = 0, {}
    for i in range(n):
        tag = tags[i]
        if not tag:
            continue
        last = max((j for j in range(i) if tags[j] == tag), default=None)
        if (last is not None and i - last < 3) or used.get(tag, 0) >= 2:
            tags[i] = ""
            continue
        used[tag] = used.get(tag, 0) + 1
        if is_loop(tag):
            beds += 1
            if beds > max(1, n // 3):
                tags[i] = ""
    if not have_lib and n and not tags[0]:
        tags[0] = "thump"            # a small punch on the very first picture
    return tags

# A recorded sound is only allowed on a scene whose words or picture idea literally mention its source. The AI proposes, this checks:
# a pick with no evidence in the text is dropped (a silent scene is better than a wrong sound).
EVIDENCE = {
    "keyboard_typing": r"\btyp(e|es|ed|ing)\b|keyboard|\bprompt|\bcod(e|er|ing)\b|\bkeys?\b|laptop|programm",
    "mouse_click": r"\bclick|\bmouse\b|\btap(s|ped|ping)?\b|\bbutton",
    "notification_ping": r"notification|\balert|\bping|new message|\bnotif",
    "success_chime": r"\bsuccess|\bsolved\b|\bwin(s|ner|ners)?\b|\bachiev|\bcorrect\b|\bunlock|\bcomplete[ds]?\b|\bscheduled?\b|\bbooked|\bdone\b",
    "error_buzz": r"\berror|\bwrong\b|\bmistake|\bfail(s|ed|ure)?\b|\bbug(s)?\b|\bincorrect",
    "data_blips": r"\bdata\b|\bcomputing\b|\bprocessing\b|\bcomputer(s)?\b|\bdigital|\bscreen|\balgorithm|\bnetwork|\bsimulat",
    "scifi_interface": r"\bscan|hologra|\binterface\b|futuristic|\bdashboard|\bhud\b|\bscreen",
    "glitch": r"\bglitch|\bcorrupt|\bhack|\bstatic\b",
    "power_up": r"\bpower(s|ed)? up\b|\bstart(s|ed)? up\b|\bboot|\bturn(s|ed)? on\b|\bcharg(e|es|ed|ing)\b|\bswitch(es|ed)? on\b",
    "power_down": r"\bpower(s|ed)? down\b|\bshut(s|ting)? down\b|\bturn(s|ed)? off\b|\bswitch(es|ed)? off\b|\bblackout|\boutage",
    "switch_click": r"\bswitch|\btoggle|\blever\b",
    "camera_shutter": r"\bphoto(s|graph)?\b|\bcamera|\bshutter|\bsnapshot",
    "phone_vibrate": r"\bphone\b|\bsmartphone|\bvibrat",
    "server_hum": r"data ?cent(er|re)|\bserver|\bGPU|\bsupercomputer|server room|\bchips?\b|\bprocessors?\b",
    "office_ambience": r"\boffice\b|\bcoworker|\bworkplace|\bmeeting\b|\bcolleague",
    "paper_rustle": r"\bpaper|\bdocument(s)?\b|\bnotes?\b|\bletter(s)?\b|\bpaperwork",
    "page_turn": r"\bpages?\b|\bbook(s)?\b|\bnotebook|\bledger|\bchapter",
    "pen_scribble": r"\bwrit(e|es|ing|ten)\b|\bpen\b|\bpencil|\bscribbl|\bsign(s|ed)?\b|\bdraw(s|ing)\b|\bsketch",
    "chalk_writing": r"\bchalk|\bblackboard|\bwhiteboard|\bclassroom|\bteacher|\blesson\b",
    "stamp": r"\bstamp|\bapproved\b|\bcertified\b",
    "scissors_cut": r"\bscissors|\bsnip",
    "zipper": r"\bzip(s|per|pers|ped)?\b",
    "coins": r"\bcoins?\b|\bpenn(y|ies)\b|\bcents?\b|\bpiggy",
    "cash_register": r"\bcash\b|\bpric(e|es|ed)\b|\bpaid\b|\bpay(s|ing)?\b|\bpurchase|\bbuy(s|ing)?\b|\bcheckout|\bcost(s)?\b|\bprofit|\brevenue|\bsales?\b|\bdollars?\b|\$",
    "clock_tick": r"\bclock|\bminutes?\b|\bseconds?\b|\bhours?\b|\btimer\b|\bdeadline|\bticking|\bcountdown",
    "alarm_beep": r"\balarm|\bwarning|\balert(s)?\b|\bdanger|\bemergency|\bbeep",
    "siren": r"\bsiren|\bemergency|\bambulance|\bpolice",
    "bell_ring": r"\bbell(s)?\b|\bchime",
    "whistle": r"\bwhistle|\breferee",
    "footsteps": r"\bwalk(s|ed|ing)?\b|\bfootsteps?\b|\bhik(e|ing)\b|\bmarch|\brun(s|ning)\b",
    "door_close": r"\bdoor(s)?\b|\bgate\b",
    "door_knock": r"\bknock",
    "applause": r"\bapplau|\bclap|\bovation|\baudience",
    "crowd_cheer": r"\bcheer|\bcrowd|\bstadium|\bfans?\b|\bcelebrat",
    "crowd_murmur": r"\bcrowd|\bpublic\b|\bstreet|\bmarket\b|\bcity\b|\bcrowded",
    "heartbeat": r"\bheart(beat)?\b|\bpulse\b",
    "ecg_beep": r"\bhospital|\bpatient|\bheart (monitor|rate)|\bECG\b|\bEKG\b|\bICU\b|\bclinic",
    "cafe_ambience": r"\bcafe|\bcoffee|\brestaurant|\bbarista",
    "electric_zap": r"\blightning|\bbolt\b|\belectric(al|ity)?\b|\bvoltage|\bshock|\bzap|\bspark",
    "electric_crackle": r"\bspark|\belectric(al|ity)?\b|\bcrackl|\bshort circuit",
    "electric_hum": r"\bpower (line|plant|grid|station)|\btransformer|\bhigh[- ]voltage|\belectric(al|ity)?\b|\bgrid\b|\bgenerator|\bturbine",
    "fire_crackle": r"\bfire\b|\bflames?\b|\bburn(s|ed|ing)?\b|\bcampfire|\bblaze|\bwildfire|\bfurnace",
    "explosion": r"\bexplo(de|des|ded|sion|sions|sive)\b|\bblast|\bboom\b|\bbomb|\bdetonat",
    "thunder": r"\bthunder|\bstorm|\blightning",
    "rain": r"\brain(s|ing|y|fall)?\b|\bdrizzle|\bmonsoon|\bdownpour|\braindrop",
    "storm": r"\bstorm|\bhurricane|\bcyclone|\btyphoon|\btornado",
    "wind": r"\bwind(s|y)?\b|\bbreeze|\bgale\b",
    "wind_gust": r"\bgust|\bstrong wind|\bwind\b",
    "ocean_waves": r"\bocean|\bsea\b|\bwaves?\b|\bbeach|\bshore|\bcoast|\btide",
    "river_stream": r"\briver|\bstream\b|\bcreek|\bbrook|\bwaterfall",
    "forest_birds": r"\bforest|\bbirds?\b|\bbirdsong|\bwoods\b|\bjungle",
    "insects_night": r"\bcricket|\binsects?\b|\bmosquito",
    "city_traffic": r"\btraffic|\bcity\b|\bcars?\b|\bstreet|\bcommute|\broad(s)?\b|\bhighway",
    "desert_wind": r"\bdesert|\barid\b|\bdrought|\bdry places?\b|\bdry (land|region|climate)",
    "water_splash": r"\bsplash|\bdive(s|d)?\b|\bplunge|\bpool\b|\bswim|\bfalls? into",
    "water_drip": r"\bdrops?\b of water|\bwater drops?\b|\bdrip|\bdroplet|\bdrops?\b|\bleak(s|ing)?\b|\btrickle",
    "water_pour": r"\bpour(s|ed|ing)?\b|\bglass of water",
    "water_flow": r"\bwater\b|\bgallons?\b|\bliters?\b|\blitres?\b|\bflow(s|ed|ing)?\b|\btap\b|\bpipes?\b|\bevaporat|\bcooling|\bflood|\bdrain|\briver|\birrigat",
    "bubbles": r"\bbubbl|\bfizz|\bboil|\bsoda|\bcarbonat|\bfoam",
    "boiling": r"\bboil|\bsimmer|\bkettle|\bsteam(ing)?\b|\bevaporat|\bcooling towers?\b",
    "steam_hiss": r"\bsteam|\bvalve|\bpressure|\bhiss|\bvapou?r|\bevaporat|\bcooling towers?\b|\bboiler",
    "ice_clink": r"\bice\b|\bfreez|\bfrozen",
    "glass_clink": r"\bglass(es)?\b|\btoast\b|\bcheers\b|\bcup\b",
    "sizzle": r"\bfry|\bfrying|\bsizzl|\bcook(s|ing|ed)?\b|\bpan\b|\bgrill|\bkitchen|\bbacon|\broast",
    "machine_hum": r"\bmachines?\b|\bmotor(s)?\b|\bengine(s)?\b|\bequipment\b|\bgenerator|\bindustrial|\bpump(s)?\b|\bturbine",
    "factory": r"\bfactor(y|ies)\b|\bassembly line|\bproduction line|\bmanufactur|\bwarehouse|\bindustry\b|\bworkshop|\bworkplace",
    "motor_whir": r"\bmotor|\bspin(s|ning)?\b|\bfan(s)?\b|\bpropeller|\brotor|\bwhir",
    "robot_servo": r"\brobots?\b|\brobotic\b|\bservo|\bgripper|\bactuator|\bhumanoid",
    "gears_mechanism": r"\bgears?\b|\bmechanism|\bclockwork|\bcogs?\b|\bgearbox",
    "hammer_hit": r"\bhammer|\bnail(s|ed)?\b|\bforge|\bblacksmith|\bconstruction",
    "drill": r"\bdrill(s|ed|ing)?\b|\bborehole",
    "car_engine": r"\bcar(s)?\b|\bengine(s)?\b|\bvehicle|\bdriv(e|es|ing)\b",
    "car_horn": r"\bhorn\b|\bhonk|\btraffic jam",
    "train": r"\btrains?\b|\brailway|\brailroad|\bsubway|\bmetro\b|\blocomotive",
    "airplane": r"\bairplane|\baeroplane|\bplane(s)?\b|\bjet(s)?\b|\bflight|\bairport|\baircraft",
    "rocket_launch": r"\brocket|\blaunch(es|ed|ing)?\b|\bspace ?ship|\bliftoff|\blift-off|\bmissile",
    "laser": r"\blaser|\bphaser",
    "magic_sparkle": r"\bmagic|\bsparkl|\bshimmer|\bglitter|\bspell\b|\bfairy",
    "space_ambience": r"\bspace\b|\bplanets?\b|\bgalax|\buniverse|\bcosmic|\bsatellite|\borbit|\bastronaut|\bstars?\b|\bmoon\b",
    "radar_ping": r"\bradar|\bsonar|\bsubmarine|\bscan(s|ning)?\b|\bdetect|\bping\b",
    "whoosh_hit": r"\bimpact|\bcrash|\bslam|\bcollid|\bsmash|\bboom\b|\bpunch",
    "heartbeat_tension": r"\btension|\bsuspense|\bthreat|\bfear|\bmystery",
    "pill_rattle": r"\bpills?\b|\btablets?\b|\bcapsule|\bmedicines?\b|\bdrugs?\b|\bprescription|\bmedication|\bpharma",
    "breath_in": r"\bbreath|\bbreathing|\binhale|\bexhale|\bsigh",
    "light_bulb": r"\bbulb\b|\bideas?\b|\binsight|\beureka",
    "box_open": r"\bbox(es)?\b|\bpackage|\bparcel|\bunbox|\bdelivery|\bshipping",
    "tv_static": r"\btv\b|\btelevision|\bstatic\b|\bbroadcast",
}


def has_evidence(tag: str, text: str) -> bool:
    """True when the scene's words or picture idea literally mention the source of this sound."""
    pattern = EVIDENCE.get(modern(tag))
    if pattern is None:
        return True            # the old synthesized words are not checked here
    return bool(re.search(pattern, text or "", re.I))


@dataclass
class Cue:
    name: str          # file name without .wav
    start: float       # seconds in the video
    length: float | None = None      # play only this long (beds), with fades
    offset: float = 0.0              # start this far into the file (beds)
    fade_in: float = 0.0
    fade_out: float = 0.0
    db: float = 0.0
    path: str | None = None          # full file path (recorded library); None = the synthesized file SFX_DIR/name.wav
    gain_db: float | None = None     # mix gain for a recorded sound (None = db + 3, as for the synthesized ones)


def _wav_seconds(name: str) -> float:
    with wave.open(str(SFX_DIR / f"{name}.wav")) as w:
        return w.getnframes() / w.getframerate()


def plan_cues(durations: list[float], tags: list[str], seed: str = "") -> list[Cue]:
    """Where every sound goes. `durations` are the scene lengths (the picture change after scene i is at their running sum)."""
    rnd = random.Random(seed or "easygo")
    n = len(durations)
    starts = [sum(durations[:i]) for i in range(n)]
    cues: list[Cue] = []
    last_cut = ""
    # Owner's choice (Oct 2026): no whoosh on picture changes, only sounds that fit a scene. SFX_CUTS=1 brings them back.
    with_cuts = os.environ.get("SFX_CUTS", "0").strip().lower() in ("1", "on", "yes", "true")
    for i in range(1, n if with_cuts else 1):
        # the change to the last scene gets the rising whoosh; the others rotate so it never sounds the same twice in a row
        name = PAYOFF_CUT if (i == n - 1 and n > 3) else rnd.choice([c for c in CUTS if c != last_cut])
        last_cut = name
        middle = starts[i] + TRANSITION_SECONDS / 2           # the picture is half changed here
        cues.append(Cue(name, max(middle - CUT_PEAK[name], 0.0), db=LEVEL_DB[name]))
    for i, tag in enumerate(tags[:n]):
        info = resolve(tag, rnd) if tag else None
        if not info:
            continue
        name = info["path"].stem
        if not info["loop"]:
            at = starts[i] + (0.12 if i == 0 else 0.45)       # after the picture has changed
            cues.append(Cue(name, at, db=info["db"], path=str(info["path"]), gain_db=info["gain_db"]))
        else:
            total = info["seconds"]
            length = min(durations[i] + 0.8, total - 0.5)
            if length < 1.0:
                continue
            cues.append(Cue(name, max(starts[i] - 0.3, 0.0), length=length, offset=rnd.uniform(0, max(total - length - 0.4, 0.1)),
                            fade_in=0.5, fade_out=0.7, db=info["db"], path=str(info["path"]), gain_db=info["gain_db"]))
    return cues


def render_track(cues: list[Cue], total: float) -> bytes | None:
    """Mixes all the cues into ONE stereo 48 kHz wav that is exactly `total` seconds long. None if nothing to play."""
    def file_of(c: "Cue") -> Path:
        return Path(c.path) if c.path else SFX_DIR / f"{c.name}.wav"
    cues = [c for c in cues if c.start < total - 0.05 and file_of(c).exists()]
    if not cues or not enabled():
        return None
    master = master_db()
    with tempfile.TemporaryDirectory() as tmp:
        cmd = ["ffmpeg", "-nostdin", "-y", "-loglevel", "error"]
        for c in cues:
            cmd += ["-i", str(file_of(c))]
        parts = []
        for k, c in enumerate(cues):
            # every file was saved with its peak at -3 dBFS, so the volume is the wanted peak minus -3
            gain = (c.gain_db if c.gain_db is not None else c.db + 3.0) + master
            chain = f"[{k}:a]aresample=48000,pan=stereo|c0=c0|c1=c0"
            if c.length:
                chain += f",atrim=start={c.offset:.3f}:duration={c.length:.3f},asetpts=PTS-STARTPTS"
            if c.fade_in:
                chain += f",afade=t=in:st=0:d={c.fade_in}"
            if c.fade_out and c.length:
                chain += f",afade=t=out:st={max(c.length - c.fade_out, 0):.3f}:d={c.fade_out}"
            ms = int(c.start * 1000)
            chain += f",volume={gain:.2f}dB,adelay={ms}|{ms}[c{k}]"
            parts.append(chain)
        mix = "".join(f"[c{k}]" for k in range(len(cues)))
        parts.append(f"{mix}amix=inputs={len(cues)}:normalize=0:dropout_transition=0,apad,atrim=0:{total:.3f},asetpts=PTS-STARTPTS[out]")
        out = Path(tmp) / "sfx.wav"
        cmd += ["-filter_complex", ";".join(parts), "-map", "[out]", "-ar", "48000", "-ac", "2", str(out)]
        proc = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, timeout=120)
        if proc.returncode != 0 or not out.exists():
            log.warning("Sound effects could not be mixed: %s", proc.stderr.decode(errors="ignore")[-300:])
            return None
        return out.read_bytes()
