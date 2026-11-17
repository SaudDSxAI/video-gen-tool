"""
Picture look and colours.

There is ONE look now: a flat editorial ink illustration (thick dark outlines, flat fills, simple or blank
faces, one idea per picture, no text in the picture; labels and captions are added by code). The old anime
look was removed.

Colours come from a palette. There are many palettes, grouped by mood, so the colours can fit the topic.
"auto" (the default) lets the script writer pick the palette that best fits the topic.
"""
from dataclasses import dataclass
import hashlib
import subprocess
import tempfile
from pathlib import Path


@dataclass(frozen=True)
class ImageStyle:
    id: str
    label: str
    blurb: str
    prompt: str          # the look itself


@dataclass(frozen=True)
class Palette:
    id: str
    label: str
    group: str
    colors: str          # words for the image model
    swatch: list[str]    # hex colours for the buttons
    fits: str            # what kind of topic it suits (helps the automatic choice)


INK_PROMPT = (
    "Vertical 9:16 flat editorial vector illustration, like a hand-made magazine or book illustration. "
    "Thick, confident dark outlines with a slightly imperfect hand-inked feel. Flat colour fills only: no gradients, "
    "no glossy or 3D look, no glow, no drop shadows, matte finish with very subtle paper grain. "
    "Confident shapes with fine inked detail (small parts, hatching, texture) and an asymmetrical composition with one clear focal idea. "
    "If a person appears, draw a simple stylised character with a minimal face (plain, or only a few marks) and "
    "expressive body language and hands. Objects are drawn as real, recognisable things with a clear purpose. "
    "Use only the colours of the palette below plus black and off-white paper."
)

LOOK_NOTE = """
PICTURE LOOK: the pictures are flat editorial ink illustrations (thick dark outlines, flat colour fills, simple or
blank-faced characters, matte paper feel). People are optional; when one appears, describe a simple stylised
person with a minimal face and clear body language. Show ONE clear idea per picture, drawn with rich, accurate detail: the
subject's real parts plus several small supporting details that add true information (never filler), or a visual metaphor drawn from the topic (for example a magnifier for 'find', puzzle pieces
for 'fit together', a tangled cable becoming one clean line for 'simplify'). Never ask for any text, letters,
numbers or labels inside a picture. In "visual_style" do not name colours (the palette is set separately).
SIZE CONTRAST: when a part's fact compares a tiny thing with a huge thing (for example a few drops against a big lake, one
person against a crowd, a small cost against a huge cost), draw the two side by side in the same picture, one very small and one
very large, so the difference is felt at a glance. No numbers or labels in the picture."""

STORY_NOTE = """
The pictures together tell ONE small story in order: 1) the messy problem, 2) the tool or idea steps in,
3) the key insight or moment it works, 4) the calm human result. With fewer or more pictures, keep that
order. Keep the same character or setting across the pictures so they feel like one series."""

STYLES: list[ImageStyle] = [
    ImageStyle("ink", "Ink illustration", "Flat hand-inked look, feels made by a person", INK_PROMPT),
]

P = Palette
PALETTES: list[Palette] = [
    # warm and energetic
    P("coral_navy", "Coral & navy", "Warm & bold", "deep navy, warm coral, sunny yellow and soft peach", ["#14213d", "#ff6b57", "#ffc93c", "#ffd9c7"], "friendly tech explainers, everyday AI, general topics"),
    P("sunset_pop", "Sunset pop", "Warm & bold", "hot orange, magenta pink, golden yellow and deep plum", ["#ff7a00", "#e5007e", "#ffcc00", "#3d1a4d"], "exciting news, trends, social media, creativity"),
    P("tomato_cream", "Tomato & cream", "Warm & bold", "tomato red, warm cream, charcoal and mustard", ["#e4472e", "#fbf1dc", "#2d2a26", "#e3a008"], "food, daily life, quick tips, myths"),
    P("mango_ink", "Mango & ink", "Warm & bold", "mango yellow, ink black, bright orange and white", ["#ffb703", "#111111", "#fb8500", "#ffffff"], "punchy facts, warnings, attention-grabbing hooks"),
    P("berry_lime", "Berry & lime", "Warm & bold", "raspberry pink, fresh lime green, charcoal and pale pink", ["#d81b60", "#9be21a", "#2b2b2b", "#ffd6e5"], "fun, playful, youth topics, gadgets"),
    # cool and techy
    P("ocean_sun", "Ocean & sun", "Cool & techy", "ocean turquoise, bright orange, deep indigo-black and sand", ["#16b8c8", "#ff8a00", "#1b1f3b", "#f3e3c3"], "technology, data, internet, software"),
    P("teal_tangerine", "Teal & tangerine", "Cool & techy", "deep teal, tangerine orange, mint and off-white", ["#0b6e6e", "#ff8c42", "#a8e6cf", "#f7f7f2"], "AI models, automation, how things work"),
    P("cobalt_lemon", "Cobalt & lemon", "Cool & techy", "cobalt blue, lemon yellow, coral and white", ["#1f4bd8", "#ffe14d", "#ff6f61", "#ffffff"], "robotics, engineering, coding, science"),
    P("mint_graphite", "Mint & graphite", "Cool & techy", "fresh mint green, graphite grey, electric yellow and white", ["#3ddc97", "#2f3437", "#f5d000", "#ffffff"], "productivity, apps, SaaS, tools"),
    P("aqua_coral", "Aqua & coral", "Cool & techy", "aqua blue, soft coral, dark slate and pale grey", ["#00b4d8", "#ff7f6e", "#22333b", "#edf2f4"], "health tech, clean energy, gentle science"),
    # earthy and natural
    P("mustard_teal", "Mustard & teal", "Earthy & natural", "mustard yellow, deep teal, tomato red and cream", ["#e3a008", "#0f766e", "#e4572e", "#f6ecd2"], "history of tech, education, classic explainers"),
    P("forest_peach", "Forest & peach", "Earthy & natural", "forest green, soft peach, butter yellow and warm brown", ["#1f5f3a", "#ffb38a", "#ffe08a", "#7a4a2b"], "nature, environment, farming, wellbeing"),
    P("olive_rust", "Olive & rust", "Earthy & natural", "olive green, rust orange, sand beige and dark brown", ["#6b7d2c", "#c2562d", "#e8d8b5", "#3b2a1d"], "business basics, money, real-world stories"),
    P("terracotta_sage", "Terracotta & sage", "Earthy & natural", "terracotta, sage green, cream and deep brown", ["#c8553d", "#8aa67a", "#f4ecd8", "#4a2c21"], "calm explainers, home, lifestyle, craft and DIY"),
    P("desert_sky", "Desert & sky", "Earthy & natural", "sand gold, sky blue, burnt orange and espresso brown", ["#e0b56b", "#7cc6fe", "#d1603d", "#3a2618"], "travel, maps, geography, space for beginners"),
    # soft and friendly
    P("pastel_play", "Pastel play", "Soft & friendly", "soft lilac, mint, peach and dark navy outlines", ["#c8b6ff", "#b8f2e6", "#ffc8a2", "#1d3557"], "kids, simple explanations, gentle topics"),
    P("cotton_candy", "Cotton candy", "Soft & friendly", "baby pink, sky blue, lemon cream and charcoal", ["#ffc2d1", "#a2d2ff", "#fff3b0", "#333333"], "fun facts, light-hearted, beginner topics"),
    P("sage_blush", "Sage & blush", "Soft & friendly", "sage green, blush pink, warm white and deep green", ["#a3b18a", "#f4c7c3", "#fdfbf6", "#344e41"], "mental health, calm, mindfulness, learning habits"),
    P("butter_sky", "Butter & sky", "Soft & friendly", "butter yellow, sky blue, soft coral and slate", ["#fff1a8", "#8ecae6", "#f6a38e", "#3d405b"], "study tips, morning routines, motivation"),
    # dark and dramatic
    P("midnight_neon", "Midnight & lime", "Dark & dramatic", "midnight navy, acid lime, hot pink and white", ["#0d1b2a", "#c6ff00", "#ff2e88", "#ffffff"], "cybersecurity, hacking myths, future tech"),
    P("noir_gold", "Noir & gold", "Dark & dramatic", "near black, rich gold, deep red and ivory", ["#121212", "#d4a72c", "#9b1d20", "#f8f1e5"], "big stories, history, dramatic reveals"),
    P("plum_amber", "Plum & amber", "Dark & dramatic", "deep plum, amber orange, rose and cream", ["#3c1642", "#ff9f1c", "#e56b6f", "#fdf0d5"], "mysteries, surprising facts, storytelling"),
    P("deep_space", "Deep space", "Dark & dramatic", "deep indigo, cyan, warm orange and star white", ["#14123b", "#2ec4f1", "#ff8c32", "#f8f9ff"], "space, physics, big-picture science"),
    P("charcoal_red", "Charcoal & red", "Dark & dramatic", "charcoal grey, signal red, steel blue and white", ["#2b2d42", "#ef233c", "#8d99ae", "#ffffff"], "news, warnings, risks, serious topics"),
]
del P

STYLE_IDS = {s.id for s in STYLES}
PALETTE_IDS = {p.id for p in PALETTES} | {"auto"}
DEFAULT_STYLE = "ink"
FALLBACK_PALETTE = "coral_navy"
_STYLES = {s.id: s for s in STYLES}
_PALETTES = {p.id: p for p in PALETTES}


def is_custom(style_id: str | None) -> bool:
    """Kept for older callers: there is always a picked look now."""
    return True


def palette_for(palette_id: str | None, topic: str | None = None) -> Palette:
    """A real palette for an id. "auto"/unknown with no writer choice: a palette picked from the topic
    (the same topic always gets the same colours, different topics get variety)."""
    if palette_id in _PALETTES:
        return _PALETTES[palette_id]
    if topic:
        n = int(hashlib.sha1(topic.strip().lower().encode()).hexdigest(), 16)
        return PALETTES[n % len(PALETTES)]
    return _PALETTES[FALLBACK_PALETTE]


def look_prompt(style_id: str | None, palette_id: str | None, topic: str | None = None) -> str:
    style = _STYLES.get(style_id or "") or _STYLES[DEFAULT_STYLE]
    return (f"{style.prompt} Palette: {palette_for(palette_id, topic).colors}. Use the palette as a family: give different objects "
            "different colours from it, picking for each object the palette colour closest to its real colour (for example the bluest or "
            "greenest one for water, the darkest one for a chip), never one colour for everything.")


def palette_menu() -> str:
    return "\n".join(f'  - "{p.id}": {p.colors} (good for {p.fits})' for p in PALETTES)


def writer_note(style_id: str | None, story: bool = False, pick_palette: bool = False) -> str:
    note = LOOK_NOTE + (STORY_NOTE if story else "")
    if pick_palette:
        note += ("\nCOLOURS: choose the ONE colour palette from this list that best fits this topic's subject and mood, "
                 'and put its id in the JSON key "palette":\n' + palette_menu())
    return note


def public_list() -> dict:
    groups: list[str] = []
    for p in PALETTES:
        if p.group not in groups:
            groups.append(p.group)
    return {
        "styles": [{"id": s.id, "label": s.label, "blurb": s.blurb} for s in STYLES],
        "palettes": [{"id": p.id, "label": p.label, "group": p.group, "swatch": p.swatch, "fits": p.fits} for p in PALETTES],
        "groups": groups,
    }


def add_grain(png: bytes, strength: int = 9) -> bytes:
    """Film/paper grain on one picture (ffmpeg). Returns the original if anything goes wrong."""
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src, dst = Path(tmp) / "in.png", Path(tmp) / "out.png"
            src.write_bytes(png)
            subprocess.run(
                ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(src),
                 "-vf", f"noise=alls={strength}:allf=t+u", "-frames:v", "1", str(dst)],
                check=True, capture_output=True, timeout=60,
            )
            out = dst.read_bytes()
            return out if out else png
    except Exception:  # noqa: BLE001
        return png
