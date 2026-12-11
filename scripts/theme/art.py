"""Ember bed generator: cracked coals glowing hotter toward the bottom.

Deliberately NOT a starfield/sky: jittered Voronoi cells form coal chunks;
the seams between them are cracks that glow orange, stronger near the bed
(bottom of the frame) and cold near the top. A few cells are hot cores with
bright amber hearts. Ordered Bayer dithering onto a warm 16-color palette
keeps the glow banding-free; lossless WebP data URL out.
"""
import base64
import io
from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageFilter

SUPERSAMPLE = 2


@dataclass(frozen=True)
class Sky:
    width: int
    height: int
    seed: int
    speckles: bool


PALETTE_HEX = [
    "#070302", "#120806", "#1d0f08", "#2b1509", "#3d1d0b", "#55260e",
    "#6f3410", "#8a4718", "#b25f22", "#d97e33", "#f59e4c", "#ffc46b",
    "#ffe1a1", "#fff3d6", "#7a2d12", "#3a2c22",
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
    w, h = sky.width * SUPERSAMPLE, sky.height * SUPERSAMPLE
    rng = np.random.default_rng(sky.seed)

    # Jittered grid of coal seeds plus a scattering of smaller chunks.
    cols, rows = 11, 7
    gx, gy = np.meshgrid(np.linspace(0, w, cols + 2)[1:-1], np.linspace(0, h, rows + 2)[1:-1])
    seeds = np.stack([gx.ravel(), gy.ravel()], axis=1)
    seeds += rng.normal(0, w / cols * 0.22, size=seeds.shape)
    extra = np.stack(
        [rng.random(36) * w, rng.random(36) * h], axis=1,
    )
    seeds = np.vstack([seeds, extra]).astype(np.float32)
    n = len(seeds)

    # Per-coal base shade: cold ash browns, slightly varied.
    shade_t = rng.random(n).astype(np.float32)
    cell_colors = lerp(hex_rgb("#0d0705"), hex_rgb("#261408"), shade_t)

    # Hot cores biased to the lower half: bright amber hearts.
    hot = np.zeros(n, dtype=bool)
    low = np.where(seeds[:, 1] > h * 0.42)[0]
    hot[rng.choice(low, size=min(12, len(low)), replace=False)] = True

    img = np.zeros((h, w, 3), dtype=np.float32)
    glow = np.zeros((h, w), dtype=np.float32)
    crack = np.zeros((h, w), dtype=np.float32)
    core = np.zeros((h, w), dtype=np.float32)

    chunk = 90
    for y0 in range(0, h, chunk):
        y1 = min(h, y0 + chunk)
        ys, xs = np.mgrid[y0:y1, 0:w]
        pts = np.stack([xs.ravel(), ys.ravel()], axis=1).astype(np.float32)
        d = ((pts[:, None, :] - seeds[None, :, :]) ** 2).sum(-1)
        nearest = np.argpartition(d, 2, axis=1)[:, :2]
        d_first = np.take_along_axis(d, nearest[:, :1], axis=1)[:, 0]
        d_second = np.take_along_axis(d, nearest[:, 1:], axis=1)[:, 0]
        idx = nearest[:, 0]
        edge = np.sqrt(d_second) - np.sqrt(d_first)
        crack_block = np.clip(1.0 - edge / 5.0, 0, 1) ** 2
        core_block = np.where(hot[idx], np.exp(-d_first / (2 * 11.0 ** 2)), 0.0)
        img[y0:y1] = cell_colors[idx].reshape(y1 - y0, w, 3)
        crack[y0:y1] = crack_block.reshape(y1 - y0, w)
        core[y0:y1] = core_block.reshape(y1 - y0, w)

    v = (np.arange(h, dtype=np.float32) + 0.5) / h
    fire = np.clip((v - 0.28) / 0.72, 0, 1) ** 1.5
    fire2d = np.repeat(fire[:, None], w, axis=1)

    # Cracks: dull red high up, bright orange near the bed.
    crack_color = lerp(hex_rgb("#8a4718"), hex_rgb("#f59e4c"), fire2d)
    img = lerp(img, crack_color, crack * fire2d * 0.95)

    # Hot cores: pale gold hearts cooling to amber at the rim.
    core_color = lerp(hex_rgb("#f59e4c"), hex_rgb("#fff3d6"), np.clip(core * 1.6, 0, 1))
    img = lerp(img, core_color, np.clip(core * 1.15, 0, 1))

    # Bloom: blur the emissive map and add it back as heat haze.
    glow = np.clip(crack * fire2d + core, 0, 1)
    blurred = np.asarray(
        Image.fromarray((glow * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)),
        dtype=np.float32,
    ) / 255.0
    img = lerp(img, hex_rgb("#b25f22"), blurred * 0.45)

    # Overhead sinks back toward cold ash.
    img *= (0.72 + 0.28 * v)[:, None, None]
    return img.reshape(sky.height, SUPERSAMPLE, sky.width, SUPERSAMPLE, 3).mean(axis=(1, 3))


def dither(img: np.ndarray, sky: Sky) -> np.ndarray:
    height, width = sky.height, sky.width
    rng = np.random.default_rng(sky.seed)
    threshold = np.tile(BAYER_8, (height // 8 + 1, width // 8 + 1))[:height, :width]
    jittered = img + threshold[..., None] * 38
    indices = ((jittered[:, :, None, :] - PALETTE[None, None]) ** 2).sum(-1).argmin(-1).astype(np.uint8)
    if sky.speckles:
        # Faint ash flecks in the cold upper region only.
        ys, _ = np.mgrid[0:height, 0:width]
        ash = (ys < height * 0.4) & (rng.random((height, width)) < 0.004)
        indices[ash] = rng.choice([3, 15], size=ash.sum())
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
