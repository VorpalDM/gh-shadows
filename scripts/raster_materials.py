"""Deterministic raster materials and verified lossless tile export."""

import random

import numpy as np
from PIL import Image, ImageDraw


def tint(rgb, offset):
    return tuple(max(0, min(255, channel + offset)) for channel in rgb)


def apply_grain(image, seed, strength):
    rng = np.random.default_rng(seed)
    width, height = image.size
    fine = rng.integers(-strength, strength + 1, size=(height, width), dtype=np.int16)
    coarse = Image.fromarray(rng.integers(75, 181, size=(height // 36 + 2, width // 36 + 2),
                                         dtype=np.uint8))
    coarse = np.asarray(coarse.resize(image.size, Image.Resampling.BICUBIC), dtype=np.int16)
    grain = fine + (coarse - 128) // 12
    pixels = np.asarray(image, dtype=np.int16)
    return Image.fromarray(np.clip(pixels + grain[:, :, None], 0, 255).astype(np.uint8))


def masonry(size, scale, rgb, seed, relief=12):
    rng = random.Random(seed)
    width, height = size
    image = Image.new("RGB", size, tint(rgb, -20))
    draw = ImageDraw.Draw(image)
    for row, y in enumerate(range(-scale, height, scale)):
        for x in range(-scale - (row % 2) * (scale // 2), width, scale):
            left = x + rng.randint(1, 4)
            top = y + rng.randint(2, 5)
            right = x + scale - rng.randint(2, 5)
            bottom = y + scale - rng.randint(1, 3)
            color = tint(rgb, rng.randint(-relief, relief))
            draw.rounded_rectangle((left, top, right, bottom), radius=4, fill=color)
            draw.line((left + 4, top, right - 4, top), fill=tint(color, 12), width=2)
    return image


def export_tiles(image, folder, edge):
    folder.mkdir(parents=True, exist_ok=True)
    width, height = image.size
    records = []
    for y in range(0, height, edge):
        for x in range(0, width, edge):
            box = x, y, min(width, x + edge), min(height, y + edge)
            file = folder / f"{x:04}-{y:04}.webp"
            tile = image.crop(box)
            tile.save(file, "WEBP", lossless=True, method=0)
            with Image.open(file) as decoded:
                if decoded.convert("RGB").tobytes() != tile.tobytes():
                    raise ValueError(f"Lossless tiling changed pixels in {file.name}.")
            records.append({"file": file.name, "x": x, "y": y, "size": list(tile.size),
                            "bytes": file.stat().st_size})
    return {"edge": edge, "tileCount": len(records),
            "diskBytes": sum(tile["bytes"] for tile in records),
            "decodedRgbaBytes": width * height * 4, "tiles": records}
