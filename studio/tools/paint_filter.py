"""Turn a realistic picture into a flat ink-and-paint illustration that uses ONLY the given palette (free, no AI).
python3 tools/paint_filter.py in.png out.png "#1f4bd8,#ffe14d,#ff6f61"
Steps: brighten -> flatten (edge-preserving) -> group into a few colour areas (k-means) -> give each area a palette colour
by brightness band + warm/cool -> clean specks -> ink outlines between areas -> paper grain."""
import sys
import cv2
import numpy as np

INK = (20, 21, 26)
PAPER = (246, 240, 232)


def hex_rgb(h):
    h = h.strip().lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def to_lab(rgb):
    return cv2.cvtColor(np.uint8([[rgb[::-1]]]), cv2.COLOR_BGR2LAB)[0, 0].astype(float)


def paint(src, dst, palette, k=9):
    img = cv2.imread(src)
    h, w = img.shape[:2]
    # 1. brighten (night photos are dark) with local contrast on lightness
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    lab[:, :, 0] = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8)).apply(lab[:, :, 0])
    img = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    # 2. flatten
    flat = img
    for _ in range(3):
        flat = cv2.bilateralFilter(flat, 9, 50, 9)
    flat = cv2.pyrMeanShiftFiltering(flat, 12, 28)
    # 3. a few colour areas
    lab = cv2.cvtColor(flat, cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    _, labels, centers = cv2.kmeans(lab, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    # 4. palette colour per area: dark areas -> ink / deep tint, light areas -> paper / light tints, middle -> the palette colour closest in hue
    base = [np.array(hex_rgb(c), float) for c in palette]
    deep = [tuple((c * 0.55).astype(int)) for c in base]
    mid = [tuple(c.astype(int)) for c in base]
    light = [tuple((c + (255 - c) * 0.55).astype(int)) for c in base]
    bands = [(0, 55, [INK] + deep), (55, 150, mid), (150, 205, mid + light), (205, 256, [PAPER] + light)]
    choice = []
    for L, A, B in centers:
        cands = next(c for lo, hi, c in bands if lo <= L < hi)
        best = min(cands, key=lambda rgb: ((to_lab(rgb)[1] - A) ** 2 + (to_lab(rgb)[2] - B) ** 2) + 0.15 * (to_lab(rgb)[0] - L) ** 2)
        choice.append(best)
    out = np.array(choice, np.uint8)[labels.flatten()].reshape(h, w, 3)[:, :, ::-1].copy()
    out = cv2.medianBlur(out, 9)
    # 5. ink outlines between areas
    gray = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 20, 60)
    edges = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)
    out[edges > 0] = INK[::-1]
    # 6. paper grain
    noise = np.random.default_rng(3).normal(0, 5, (h, w, 1))
    cv2.imwrite(dst, np.clip(out.astype(float) + noise, 0, 255).astype(np.uint8))


if __name__ == "__main__":
    paint(sys.argv[1], sys.argv[2], sys.argv[3].split(","))
