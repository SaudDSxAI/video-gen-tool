"""
Drawing effect: turns a picture into pen strokes, so the animated video can show the picture being drawn
line by line (like a whiteboard video) before the colours appear.

Steps: find the edges of the picture (OpenCV Canny), follow each edge into a line, simplify the lines, drop
tiny specks, then put the lines in the order a person would draw them (each next line starts near where the
pen is). The result is saved as JSON next to the picture and read by the Remotion template.
If OpenCV is not installed, or a picture gives no usable lines, the drawing effect is skipped for it.
"""
from __future__ import annotations

import json
import logging
import math
from pathlib import Path

import numpy as np

log = logging.getLogger("sketch")

WORK_SIZE = 720          # longest side used to find the lines (bigger = more detail, slower)
MAX_STROKES = 1400       # too many lines makes the pen zip around; keep the longest ones
MIN_LENGTH = 8           # shorter lines (in work pixels) are noise
TARGET_DENSITY = (0.02, 0.07)   # share of edge pixels we aim for: enough detail, not a scribble


def available() -> bool:
    try:
        import cv2  # noqa: F401
        return True
    except Exception:  # noqa: BLE001
        return False


def _drop_specks(mask: np.ndarray, min_area: int) -> np.ndarray:
    import cv2
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    keep = np.zeros(n, dtype=bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= min_area
    return keep[labels]


def _edges(gray: np.ndarray):
    """Pen lines: the edges of the picture (OpenCV Canny), tuned until the amount of lines looks like a drawing.
    (Tested against centre-line tracing: plain edges keep every detail and never break outlines into dashes.)"""
    import cv2
    blur = cv2.bilateralFilter(gray, 7, 60, 60)
    v = float(np.median(blur))
    lo, hi = max(10.0, 0.66 * v), min(255.0, 1.33 * v)
    if hi - lo < 40:
        lo, hi = 50.0, 150.0
    edges = None
    for _ in range(6):
        edges = cv2.Canny(blur, lo, hi, L2gradient=True)
        density = float((edges > 0).mean())
        if density > TARGET_DENSITY[1]:
            lo, hi = lo * 1.35, min(255.0 * 1.6, hi * 1.35)
        elif density < TARGET_DENSITY[0] and lo > 12:
            lo, hi = lo * 0.7, hi * 0.7
        else:
            break
    return _drop_specks(edges > 0, MIN_LENGTH)


_NB = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]


def _trace(mask: np.ndarray) -> list[np.ndarray]:
    """Follow the edge pixels into lines. Each pixel is used once."""
    h, w = mask.shape
    todo = mask.copy()
    ys, xs = np.nonzero(mask)
    # count neighbours, so lines start at their ends (pixels with one neighbour) when possible
    padded = np.pad(mask.astype(np.uint8), 1)
    count = sum(padded[1 + dy:1 + dy + h, 1 + dx:1 + dx + w] for dy, dx in _NB)
    order = np.lexsort((xs, ys, count[ys, xs]))   # ends first, then top to bottom
    lines: list[np.ndarray] = []

    def walk(y: int, x: int, pts: list) -> None:
        py, px = None, None
        while True:
            best = None
            for dy, dx in _NB:
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and todo[ny, nx]:
                    if py is None:
                        best = (ny, nx)
                        break
                    # prefer going straight on
                    score = (ny - y) * (y - py) + (nx - x) * (x - px)
                    if best is None or score > best[2]:
                        best = (ny, nx, score)
            if best is None:
                return
            py, px, y, x = y, x, best[0], best[1]
            todo[y, x] = False
            pts.append((x, y))

    for i in order:
        y, x = int(ys[i]), int(xs[i])
        if not todo[y, x]:
            continue
        todo[y, x] = False
        fwd = [(x, y)]
        walk(y, x, fwd)
        back = [(x, y)]
        walk(y, x, back)
        pts = back[::-1] + fwd[1:]
        if len(pts) >= 4:
            lines.append(np.array(pts, dtype=np.float32))
    return lines


def _length(p: np.ndarray) -> float:
    return float(np.sqrt((np.diff(p, axis=0) ** 2).sum(axis=1)).sum()) if len(p) > 1 else 0.0


def _order(lines: list[np.ndarray]) -> list[np.ndarray]:
    """Nearest-neighbour order from the top left: each next line starts close to where the pen stopped."""
    if not lines:
        return lines
    starts = np.array([l[0] for l in lines])
    ends = np.array([l[-1] for l in lines])
    left = np.ones(len(lines), dtype=bool)
    pen = np.array([0.0, 0.0])
    out = []
    for _ in range(len(lines)):
        ds = np.where(left, ((starts - pen) ** 2).sum(1), np.inf)
        de = np.where(left, ((ends - pen) ** 2).sum(1), np.inf)
        i_s, i_e = int(ds.argmin()), int(de.argmin())
        if ds[i_s] <= de[i_e]:
            line, i = lines[i_s], i_s
        else:
            line, i = lines[i_e][::-1], i_e
        left[i] = False
        out.append(line)
        pen = line[-1]
    return out


def make_strokes(image_path: Path) -> dict | None:
    """Lines for one picture, in the picture's own pixel size. None if the effect can't be made."""
    try:
        import cv2
    except Exception:  # noqa: BLE001
        return None
    img = cv2.imread(str(image_path), cv2.IMREAD_COLOR)
    if img is None:
        return None
    H, W = img.shape[:2]
    scale = WORK_SIZE / max(H, W)
    small = cv2.resize(img, (max(1, round(W * scale)), max(1, round(H * scale))), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    lines = _trace(_edges(gray))
    simple = []
    for l in lines:
        s = cv2.approxPolyDP(l.reshape(-1, 1, 2), 0.9, False).reshape(-1, 2)
        if len(s) >= 2 and _length(s) >= 4:
            simple.append(s)
    if len(simple) > MAX_STROKES * 2:
        return None          # a busy, photo-like picture: drawing it would look like a scribble
    if len(simple) > MAX_STROKES:
        simple = sorted(simple, key=_length, reverse=True)[:MAX_STROKES]
    if len(simple) < 5:
        return None
    ordered = _order(simple)
    inv = 1.0 / scale
    strokes, total = [], 0.0
    for s in ordered:
        pts = np.round(s * inv).astype(int)
        total += _length(pts.astype(np.float32))
        strokes.append(pts.flatten().tolist())
    return {"w": W, "h": H, "total": round(total, 1), "strokes": strokes}


def pick_scenes(count: int) -> list[int]:
    """Which pictures get the drawing effect: a mix, in the MIDDLE of the video (never the first or the last).
    Up to 6 pictures: the middle one. 7 or more: one at about a third and one at about two thirds."""
    if count < 3:
        return []
    if count <= 6:
        return [count // 2]
    return sorted({count // 3, (2 * count) // 3} - {0, count - 1})


def write_strokes(image_path: Path, out_path: Path) -> bool:
    try:
        data = make_strokes(image_path)
    except Exception as exc:  # noqa: BLE001
        log.warning("drawing effect skipped for %s: %s", image_path.name, exc)
        return False
    if not data:
        return False
    out_path.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    return True
