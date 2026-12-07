"""Motion layers: split a flat illustration into a background plate, a subject (with soft edges) and a water mask.

No AI model, no network, no cost: these pictures are drawn on a plain background, so the subject is simply
"everything that differs from the border colour". Used by the video maker to give a picture real depth
(subject floats in front of the background) and to ripple only the water.
"""
from __future__ import annotations

import io
import os
from dataclasses import dataclass

# OpenCV/numpy are loaded on first use (not at import), so the app still starts when they are missing;
# write_motion() then just returns None and the scene stays a normal picture.
cv2 = None
np = None


def _load() -> None:
    global cv2, np
    if cv2 is None:
        import cv2 as _cv2
        import numpy as _np
        cv2, np = _cv2, _np


WORK = 640          # the masks are computed on a small copy (fast), then scaled up


@dataclass
class Layers:
    bg: bytes | None          # background plate PNG (subject removed); None = no subject found
    fg: bytes | None          # the subject with a soft alpha edge (PNG)
    water: bytes | None       # the picture with alpha = water mask (PNG); None = no real water
    dark: bool                # dark background (light particles) or light (dark particles)
    plain: bool               # the border is one plain colour
    subject_area: float       # 0..1 share of the picture the subject covers
    water_area: float         # 0..1 share of the picture that is water


def _png(arr: np.ndarray, mode: str) -> bytes:
    """PNG bytes of an RGB or RGBA array (only OpenCV is needed: it is already in requirements.txt)."""
    _load()
    bgr = arr[..., [2, 1, 0, 3]] if mode == "RGBA" else arr[..., ::-1]
    ok, enc = cv2.imencode(".png", np.ascontiguousarray(bgr), [cv2.IMWRITE_PNG_COMPRESSION, 3])
    if not ok:
        raise ValueError("png encode failed")
    return enc.tobytes()


def _decode_rgb(data: bytes) -> np.ndarray:
    _load()
    bgr = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("not a picture")
    return np.ascontiguousarray(bgr[..., ::-1])


def _fill_holes(mask: np.ndarray) -> np.ndarray:
    _load()
    h, w = mask.shape
    flood = mask.copy()
    pad = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(flood, pad, (0, 0), 255)
    return mask | cv2.bitwise_not(flood)


def build_layers(image_bytes: bytes) -> Layers:
    _load()
    full = _decode_rgb(image_bytes)
    H, W = full.shape[:2]
    scale = WORK / max(H, W)
    small = cv2.resize(full, (max(int(W * scale), 8), max(int(H * scale), 8)), interpolation=cv2.INTER_AREA)
    h, w = small.shape[:2]

    border = np.concatenate([small[:4].reshape(-1, 3), small[-4:].reshape(-1, 3), small[:, :4].reshape(-1, 3), small[:, -4:].reshape(-1, 3)])
    bg_color = np.median(border, axis=0)
    spread = np.abs(border.astype(np.int16) - bg_color).max(axis=1)
    plain = float((spread < 18).mean()) > 0.93
    dark = float(bg_color.mean()) < 110

    # ---- water: saturated cyan / blue pixels, in a big enough area ----
    hsv = cv2.cvtColor(small, cv2.COLOR_RGB2HSV)
    water = ((hsv[..., 0] >= 85) & (hsv[..., 0] <= 110) & (hsv[..., 1] > 90) & (hsv[..., 2] > 110)).astype(np.uint8) * 255
    water = cv2.morphologyEx(water, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    water = cv2.morphologyEx(water, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))  # thin ribbons are not water
    n, labels, stats, _ = cv2.connectedComponentsWithStats(water)
    keep = np.zeros_like(water)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 0.008 * h * w:       # ignore tiny blue bits (a pipe label, an arrow)
            keep[labels == i] = 255
    water_area = float((keep > 0).mean())
    water_png = None
    if water_area > 0.033:
        soft = cv2.GaussianBlur(cv2.resize(keep, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 6)
        rgba = np.dstack([full, soft])
        water_png = _png(rgba, "RGBA")
    else:
        water_area = 0.0

    # ---- subject: what differs from the plain background ----
    bg_png = fg_png = None
    subject_area = 0.0
    if plain:
        diff = np.abs(small.astype(np.int16) - bg_color).max(axis=2)
        mask = (diff > 26).astype(np.uint8) * 255
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        mask = _fill_holes(mask)
        n, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
        out = np.zeros_like(mask)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] > 0.0015 * h * w:  # drop specks of noise
                out[labels == i] = 255
        subject_area = float((out > 0).mean())
        if 0.01 < subject_area < 0.92:
            big = cv2.resize(out, (W, H), interpolation=cv2.INTER_LINEAR)
            big = cv2.dilate(big, np.ones((5, 5), np.uint8))                   # a little margin, so no halo of old background
            alpha = cv2.GaussianBlur(big, (0, 0), 2.2)
            fg_png = _png(np.dstack([full, alpha]), "RGBA")
            plate = np.empty_like(full)
            plate[:] = bg_color.astype(np.uint8)
            bg_png = _png(plate, "RGB")
        else:
            subject_area = 0.0
    return Layers(bg_png, fg_png, water_png, dark, plain, subject_area, water_area)


def enabled() -> bool:
    """Depth and life for the pictures. Switch off with MOTION=0 in .env."""
    import os
    return os.environ.get("MOTION", "1").strip().lower() not in ("0", "off", "no", "false")


# the sound word of a scene decides which particles drift over its picture
FX_FOR_SOUND = {
    "zap": "sparks", "crackle": "sparks", "rain": "rain", "thunder": "rain",
    "water": "bubbles", "splash": "bubbles", "drip": "bubbles", "bubbles": "bubbles", "sonar": "bubbles",
    "machine": "steam", "hum": "steam", "alarm": "steam",
}


def fx_for(sound: str | None) -> str:
    return FX_FOR_SOUND.get(sound or "", "dust")


def write_motion(image_bytes: bytes, public, index: int, fx: str) -> dict | None:
    """Cut the picture into layers, write them into the Remotion public folder, return the "motion" entry for the scene.
    Never raises: if anything goes wrong the scene simply stays a normal picture."""
    try:
        layers = build_layers(image_bytes)
        info: dict = {"dark": layers.dark, "fx": fx or "dust"}
        if layers.fg and layers.bg:
            (public / f"fg{index}.png").write_bytes(layers.fg)
            (public / f"bgplate{index}.png").write_bytes(layers.bg)
            r, g, b = (int(v) for v in _decode_rgb(layers.bg)[0, 0])
            info.update(fg=f"fg{index}.png", bg=f"bgplate{index}.png", bgColor=f"#{r:02x}{g:02x}{b:02x}")
        # The water ripple is OFF: it guessed "water" from any blue area and rippled things that were not water (owner's decision,
        # Oct 2026). MOTION_WATER=1 brings it back.
        if layers.water and os.environ.get("MOTION_WATER", "0").strip().lower() in ("1", "on", "yes", "true"):
            (public / f"water{index}.png").write_bytes(layers.water)
            info["water"] = f"water{index}.png"
        return info
    except Exception:       # noqa: BLE001  (a picture effect must never stop a video -- but it is logged, audit G1)
        import logging
        logging.getLogger("motion_layers").warning("picture %s stays flat: the motion layers failed", index, exc_info=True)
        return None
