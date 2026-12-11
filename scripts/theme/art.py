"""Ember mark generator: a flaming numeral 3 rising from a coal bed.

Same pipeline as the Nyx theme's art.py (supersampled paint, ordered Bayer
dithering onto a 16-color palette, lossless WebP data URL), but the drawing
is an emblem with meaning instead of an abstract sky: the brand's "3" burns
as a flame (two lobes with a pinched waist, a flickering tip) over stacked
logs with glowing cracks, sparks spiralling up from the fire. Every element
sits where it sits for a reason; the only randomness is coal chunks in the
bed and faint ash overhead.
"""
import base64
import io
from dataclasses import dataclass

import numpy as np
from PIL import Image

SUPERSAMPLE = 3


@dataclass(frozen=True)
class Sky:
    width: int
    height: int
    seed: int
    speckles: bool


PALETTE_HEX = [
    "#070302", "#120806", "#1d0f08", "#2b1509", "#3d1d0b", "#55260e",
    "#6f3410", "#8a4718", "#b25f22", "#d97e33", "#f59e4c", "#ffc46b",
    "#ffe1a1", "#fff3d6", "#7a2d12", "#40200f",
]

BAYER_8 = np.array([
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
]) / 64 - 0.5


def hex_rgb(value: str) -> np.ndarray:
    return np.array([int(value[i:i + 2], 16) for i in (1, 3, 5)], float)


PALETTE = np.stack([hex_rgb(h) for h in PALETTE_HEX])


def lerp(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) else t)


def ramp(stops, x):
    """Piecewise-linear color ramp over scalar field x (lists of (pos, hex))."""
    color = np.zeros(x.shape + (3,)) + hex_rgb(stops[0][1])
    for (x0, c0), (x1, c1) in zip(stops, stops[1:]):
        inside = ((x >= x0) & (x < x1))[..., None]
        color = np.where(inside, lerp(hex_rgb(c0), hex_rgb(c1), (x - x0) / (x1 - x0)), color)
    return np.where((x >= stops[-1][0])[..., None], hex_rgb(stops[-1][1]), color)


def capsule(u, v, x0, x1, yc, r):
    """Distance to a horizontal capsule (log body) in aspect-corrected space."""
    ax = u * 1.78
    cx = np.clip(ax, x0 * 1.78, x1 * 1.78)
    return np.hypot(ax - cx, (v - yc) * 1.78) - r * 1.78


def paint_sky(sky: Sky) -> np.ndarray:
    height, width = sky.height * SUPERSAMPLE, sky.width * SUPERSAMPLE
    ys, xs = np.mgrid[0:height, 0:width]
    u = (xs + 0.5) / width
    v = (ys + 0.5) / height
    aspect = width / height

    # Night over the fire pit: deep charcoal overhead, faint warmth low down.
    img = lerp(hex_rgb("#0b0503"), hex_rgb("#170a05"), v)

    # The mark lives in the right third: that is the slice the sidebar shows
    # when the sky is sized to the window width (as in Nyx).
    fx = 0.78

    # Halo of heat-light behind the flame (kept faint so the mark reads first).
    halo = np.exp(-((((u - fx) * aspect) / 0.5) ** 2 + ((v - 0.5) / 0.42) ** 2))
    img = lerp(img, hex_rgb("#6f3410"), halo * 0.32)
    img = lerp(img, hex_rgb("#b25f22"), halo * halo * 0.22)

    rng = np.random.default_rng(sky.seed + 11)

    # --- Coal bed glow under the logs --------------------------------------
    bed = np.exp(-((((u - fx) * aspect) / 0.55) ** 2 + ((v - 0.95) / 0.15) ** 2))
    img = lerp(img, hex_rgb("#8a4718"), bed * 0.9)
    # Coal chunks: seeded embers packed between and under the logs.
    for _ in range(52):
        cx, cy = fx - 0.17 + 0.34 * rng.random(), 0.85 + 0.12 * rng.random()
        r = 0.010 + 0.02 * rng.random()
        d = np.hypot((u - cx) * aspect, v - cy) / r
        chunk = np.exp(-d * d)
        tone = ["#55260e", "#8a4718", "#b25f22", "#d97e33", "#f59e4c"][int(rng.integers(0, 5))]
        img = lerp(img, hex_rgb(tone), chunk * (0.55 + 0.45 * rng.random()))

    # --- Logs: three thick capsules with glowing cracks ---------------------
    logs = [
        (0.60, 0.99, 0.83, 0.040),
        (0.63, 0.97, 0.895, 0.046),
        (0.58, 1.0, 0.955, 0.052),
    ]
    for x0, x1, yc, r in logs:
        d = capsule(u, v, x0, x1, yc, r)
        body = np.clip(-d / (r * 0.9), 0, 1)
        shade = lerp(hex_rgb("#1d0f08"), hex_rgb("#55260e"), body)
        # Bark rim light on the underside, where firelight catches.
        rim = np.clip((np.abs(d) - r * 0.55) / (r * 0.45), 0, 1) * (v > yc)
        shade = lerp(shade, hex_rgb("#8a4718"), np.clip(rim, 0, 1) * 0.5 * (d < 0))
        img = lerp(img, shade, np.clip(-d / 0.004, 0, 1))
        # Glowing cracks wandering along each log.
        for k, phase in enumerate((0.0, 2.1)):
            crack_y = yc + 0.005 * np.sin(u * 24 + phase)
            crack = np.exp(-(((v - crack_y) / 0.0032) ** 2)) * ((u > x0 + 0.04) & (u < x1 - 0.04))
            img = lerp(img, hex_rgb("#f59e4c" if k == 0 else "#b25f22"), crack * 0.9)
        # Cut ends: pale rings at both tips.
        for xe in (x0, x1):
            end = np.exp(-(((u - xe) * aspect) ** 2 + ((v - yc) * 1.2) ** 2) / (r * 0.85) ** 2)
            img = lerp(img, hex_rgb("#8a4718"), end * 0.65 * (d < 0))

    # --- The flame: brand numeral "3" burning over the logs -----------------
    # Asymmetric profiles: lobes bulge right like the glyph, the left edge
    # stays straighter with a deep waist notch; the tip flickers and tapers.
    left_profile = [
        (0.14, 0.005), (0.22, -0.052), (0.32, -0.040), (0.42, -0.026),
        (0.50, -0.002), (0.60, -0.048), (0.72, -0.044), (0.82, -0.020), (0.87, 0.0),
    ]
    right_profile = [
        (0.14, 0.020), (0.22, 0.055), (0.32, 0.076), (0.42, 0.074),
        (0.50, 0.078), (0.60, 0.112), (0.72, 0.118), (0.82, 0.075), (0.87, 0.0),
    ]

    def profile_offsets(points):
        out = np.zeros_like(v)
        for (v0, o0), (v1, o1) in zip(points, points[1:]):
            t = np.clip((v - v0) / (v1 - v0), 0, 1)
            t = t * t * (3 - 2 * t)
            inside = (v >= v0) & (v <= v1)
            out = np.where(inside, o0 + (o1 - o0) * t, out)
        return out

    waver = 0.010 * np.sin(v * 23.0) * np.clip(0.85 - v, 0, 1)
    left_edge = fx + profile_offsets(left_profile) + waver
    right_edge = fx + profile_offsets(right_profile) + waver
    width_span = np.maximum(right_edge - left_edge, 1e-6)
    depth = np.minimum(u - left_edge, right_edge - u)
    inside = (depth > 0) & (width_span > 0.004)
    frac = np.clip(depth / (width_span * 0.5), 0, 1)
    stops = [(0.0, "#7a2d12"), (0.45, "#b25f22"), (0.7, "#d97e33"),
             (0.88, "#f59e4c"), (1.0, "#ffe1a1")]
    body_color = ramp(stops, frac)
    # The belly burns hottest; the tip cools to deep orange.
    heat = np.clip(1.25 - v * 1.35, 0.35, 1.0)
    body_color = lerp(hex_rgb("#8a4718"), body_color, heat)
    img = np.where(inside[..., None], body_color, img)

    # Smoke: a soft trail curling left from the tip, fading as it rises.
    for i in range(14):
        t = i / 13
        sx = fx + 0.02 - 0.30 * t + 0.03 * np.sin(t * 6.0)
        sy = 0.15 - 0.13 * t
        r = 0.03 + 0.075 * t
        smoke = np.exp(-(((u - sx) * aspect) ** 2 + ((v - sy) * 1.78) ** 2) / (r * 1.78) ** 2)
        img = lerp(img, hex_rgb("#40200f"), smoke * 0.16 * (1 - t * 0.6))

    # Sparks rise in three wavering columns above the flame, thinning upward.
    spark = np.zeros_like(u)
    for col, cx0 in enumerate((fx - 0.055, fx + 0.005, fx + 0.06)):
        for i in range(16):
            t = i / 15
            if rng.random() < t * 0.45:
                continue
            sx = cx0 + 0.018 * np.sin(t * 9 + col * 2.1) * (1 - t * 0.4)
            sy = 0.80 - 0.55 * t
            r = 0.0045 * (1 - t * 0.55)
            spark = np.maximum(spark, np.exp(-(((u - sx) * aspect) ** 2 + ((v - sy) * 1.78) ** 2) / (r * 1.78) ** 2))
    img = lerp(img, hex_rgb("#ffc46b"), spark * 0.9)

    return img.reshape(sky.height, SUPERSAMPLE, sky.width, SUPERSAMPLE, 3).mean(axis=(1, 3))


BRIGHT = [10, 11, 12, 13]  # index into PALETTE_HEX: amber to spark white


def dither(img: np.ndarray, sky: Sky) -> np.ndarray:
    height, width = sky.height, sky.width
    rng = np.random.default_rng(sky.seed)
    threshold = np.tile(BAYER_8, (height // 8 + 1, width // 8 + 1))[:height, :width]
    jittered = img + threshold[..., None] * 38
    indices = ((jittered[:, :, None, :] - PALETTE[None, None]) ** 2).sum(-1).argmin(-1).astype(np.uint8)

    ys, _ = np.mgrid[0:height, 0:width]
    dark = img.sum(-1) < 60
    if sky.speckles:
        # Faint cold ash overhead only; the firelight zone stays clean.
        speck = dark & (ys < height * 0.35) & (rng.random((height, width)) < 0.004)
        indices[speck] = rng.choice([1, 2, 3, 15], size=speck.sum())
    # Sparks: rare high up, denser near the flame base.
    spark_p = np.where(ys > height * 0.55, 0.0035, 0.0008) * dark
    sparks = rng.random((height, width)) < spark_p
    indices[sparks] = rng.choice(BRIGHT, size=sparks.sum())
    return indices


def encode_webp(indices: np.ndarray) -> bytes:
    image = Image.fromarray(indices, "P")
    image.putpalette([int(c) for rgb in PALETTE for c in rgb])
    buffer = io.BytesIO()
    image.convert("RGB").save(buffer, "WEBP", lossless=True, quality=100, method=6, exact=True)
    return buffer.getvalue()


def build_art_data_url(sky: Sky) -> str:
    webp = encode_webp(dither(paint_sky(sky), sky))
    return "data:image/webp;base64," + base64.b64encode(webp).decode()
