"""Ember sky generator: banked coals, rising heat ribbon and sparks.

Same pipeline as the Nyx theme's art.py (supersampled paint, ordered Bayer
dithering onto a 16-color palette, lossless WebP data URL), repainted in
warm coal tones: Nyx's diagonal aurora becomes a rising heat ribbon over an
ember bed, and its stars become sparks drifting up from the coals.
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


def paint_sky(sky: Sky) -> np.ndarray:
    ys, xs = np.mgrid[0:sky.height * SUPERSAMPLE, 0:sky.width * SUPERSAMPLE]
    u = (xs + 0.5) / (sky.width * SUPERSAMPLE)
    v = (ys + 0.5) / (sky.height * SUPERSAMPLE)

    # Vertical falloff: deep charcoal overhead, coals warming toward the bed.
    img = lerp(hex_rgb("#0b0503"), hex_rgb("#1d0f08"), v)

    # Ember bed: a broad heat glow hugging the bottom edge.
    bed = np.exp(-(((u - 0.55) / 0.85) ** 2 + ((v - 1.12) / 0.5) ** 2))
    img = lerp(img, hex_rgb("#6f3410"), bed * 0.85)
    bed_core = np.exp(-(((u - 0.62) / 0.45) ** 2 + ((v - 1.05) / 0.3) ** 2))
    img = lerp(img, hex_rgb("#b25f22"), bed_core * 0.8)

    # Rising heat ribbon, diagonal like Nyx's aurora but climbing from the bed.
    center = 0.98 - u * 0.62 + 0.04 * np.sin(u * 8.0) + 0.018 * np.sin(u * 21 + 1)
    width = 0.13 + 0.045 * np.sin(u * 5 + 0.7)
    d = (v - center) / width
    band = np.exp(-d * d * 0.9) * np.clip(u * 2.0 + 0.25, 0, 1) * np.clip((1.15 - u) * 4, 0, 1)

    stops = [(-1.8, "#7a2d12"), (-1.0, "#b25f22"), (-0.35, "#f59e4c"), (0.1, "#ffc46b"),
             (0.6, "#d97e33"), (1.1, "#8a4718"), (1.7, "#55260e"), (2.4, "#2b1509")]
    color = np.zeros_like(img) + hex_rgb(stops[0][1])
    for (d0, c0), (d1, c1) in zip(stops, stops[1:]):
        inside = ((d >= d0) & (d < d1))[..., None]
        color = np.where(inside, lerp(hex_rgb(c0), hex_rgb(c1), (d - d0) / (d1 - d0)), color)
    color = np.where((d >= stops[-1][0])[..., None], hex_rgb(stops[-1][1]), color)

    streak = 0.78 + 0.22 * np.sin(u * 55 + v * 26) * np.sin(u * 15 + 2)
    img = lerp(img, color, band * streak * 1.2)

    # Warm haze under the ribbon, like heat shimmer above coals.
    curtain = np.exp(-((v - (center + 0.16)) / 0.24) ** 2) * (0.5 + 0.5 * np.sin(u * 130 + np.sin(u * 12) * 3)) ** 3
    img = lerp(img, hex_rgb("#8a4718"), curtain * band.clip(0.12, 1) * 0.5)

    # Soft bokeh ember glows low in the frame.
    rng = np.random.default_rng(sky.seed + 7)
    for _ in range(9):
        cx, cy = rng.random(), 0.55 + 0.5 * rng.random()
        r = 0.05 + 0.13 * rng.random()
        glow = np.exp(-(((u - cx) / r) ** 2 + ((v - cy) / (r * 0.7)) ** 2))
        img = lerp(img, hex_rgb("#8a4718"), glow * (0.10 + 0.16 * rng.random()))

    # Vignette: corners sink back to cold ash.
    vig = 1.0 - 0.35 * np.clip((np.abs(u - 0.5) * 2) ** 3 + (np.abs(v - 0.45) * 2) ** 3, 0, 1)
    return (img * vig[..., None]).reshape(sky.height, SUPERSAMPLE, sky.width, SUPERSAMPLE, 3).mean(axis=(1, 3))


BRIGHT = [10, 11, 12, 13]  # index into PALETTE_HEX: amber to spark white


def dither(img: np.ndarray, sky: Sky) -> np.ndarray:
    height, width = sky.height, sky.width
    rng = np.random.default_rng(sky.seed)
    threshold = np.tile(BAYER_8, (height // 8 + 1, width // 8 + 1))[:height, :width]
    jittered = img + threshold[..., None] * 38
    indices = ((jittered[:, :, None, :] - PALETTE[None, None]) ** 2).sum(-1).argmin(-1).astype(np.uint8)

    dark = img.sum(-1) < 46
    if sky.speckles:
        # Ash flecks in the dark overhead.
        speck = dark & (rng.random((height, width)) < 0.009)
        indices[speck] = rng.choice([1, 2, 3, 15], size=speck.sum())
    # Sparks: rare high up, denser near the ember bed.
    ys, _ = np.mgrid[0:height, 0:width]
    spark_p = np.where(ys > height * 0.55, 0.005, 0.0012) * dark
    sparks = rng.random((height, width)) < spark_p
    indices[sparks] = rng.choice(BRIGHT, size=sparks.sum())
    # A few bright spark crosses drifting up.
    for _ in range(12):
        y, x = rng.integers(height // 3, height - 3), rng.integers(3, width - 3)
        if dark[y, x]:
            indices[y, x] = 13
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                indices[y + dy, x + dx] = 11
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
