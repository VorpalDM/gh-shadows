"""Render an original, coordinate-aligned material study and benchmark WebP tiling."""

import argparse
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

from cartography import write_json
from raster_materials import apply_grain, export_tiles, masonry


def trace(draw, shape, px, fill, width):
    draw.line([px(point) for point in shape], fill=fill, width=width, joint="curve")


def paint_surface(data, size, px, ppf, roofs):
    ground = masonry(size, 25, (55, 59, 64), 81)
    landscape = ImageDraw.Draw(ground)
    canal = [px(point) for point in data["canal"]]
    landscape.polygon(canal, fill=(20, 47, 55))
    landscape.line(canal + canal[:1], fill=(88, 92, 84), width=8, joint="curve")
    garden = [px(point) for point in data["garden"]]
    landscape.polygon(garden, fill=(43, 61, 51), outline=(83, 93, 79), width=6)
    rng = random.Random(582)
    mask = Image.new("1", size)
    ImageDraw.Draw(mask).polygon(garden, fill=1)
    for _ in range(650):
        x, y = rng.randrange(px([390, 0])[0]), rng.randrange(px([0, 612])[1])
        if not mask.getpixel((x, y)):
            continue
        radius = rng.randint(11, 39)
        green = rng.randint(42, 78)
        landscape.ellipse((x - radius, y - radius, x + radius, y + radius),
                          fill=(green - 9, green, green - 16), outline=(30, 47, 40), width=2)
        landscape.arc((x - radius, y - radius, x + radius, y + radius),
                      185, 295, fill=(79, 91, 66), width=2)
    del mask
    road_mask = Image.new("L", size)
    for road in data["roads"]:
        width = round(road["width"] * ppf)
        trace(landscape, road["points"], px, (99, 97, 88), width + 12)
        trace(ImageDraw.Draw(road_mask), road["points"], px, 255, width)
    ground.paste(masonry(size, 30, (80, 82, 83), 172), mask=road_mask)
    del road_mask
    if roofs:
        ground = ImageEnhance.Brightness(ground).enhance(0.48)
    draw = ImageDraw.Draw(ground)
    for building in data["buildings"]:
        x, y, right, bottom = (*px(building["bounds"][:2]), *px(building["bounds"][2:]))
        draw.rectangle((x + 13, y + 20, right + 24, bottom + 27), fill=(24, 29, 37))
        draw.rectangle((x, y, right, bottom), fill=(37, 46, 60), outline=(116, 124, 130), width=8)
        mid = (y + bottom) // 2
        draw.rectangle((x + 8, y + 8, right - 8, mid), fill=(67, 78, 90))
        draw.rectangle((x + 8, mid, right - 8, bottom - 8), fill=(44, 56, 72))
        for row in range(y + 12, bottom - 8, 17):
            draw.line((x + 9, row, right - 9, row), fill=(29, 37, 50), width=2)
            for col in range(x + 18 + (row // 17 % 2) * 8, right - 12, 24):
                draw.line((col, row, col - 2, min(bottom - 9, row + 16)),
                          fill=(82, 91, 100), width=1)
        draw.line((x + 7, mid, right - 7, mid), fill=(114, 124, 131), width=5)
        chimney = (x + 30, mid - 36, x + 69, mid + 9)
        draw.rectangle(chimney, fill=(89, 78, 72), outline=(133, 122, 112), width=3)
        draw.rectangle((x + 39, mid - 27, x + 60, mid - 5), fill=(27, 28, 30))
    if roofs:
        for feet in [([639, 215], [772, 215]), ([886, 258], [886, 291])]:
            trace(draw, feet, px, (123, 119, 104), 40)
            trace(draw, feet, px, (57, 59, 65), 28)
            trace(draw, feet, px, (148, 124, 89), 16)
    return ground


def paint_undercity(data, size, px, ppf):
    bedrock = masonry(size, 68, (27, 33, 43), 201, relief=6)
    draw = ImageDraw.Draw(bedrock)
    reservoir = [px(point) for point in data["reservoir"]]
    draw.polygon(reservoir, fill=(29, 59, 62), outline=(77, 90, 84), width=13)
    channels = Image.new("L", size)
    mask = ImageDraw.Draw(channels)
    for tunnel in data["tunnels"]:
        width = round(tunnel["width"] * ppf)
        trace(draw, tunnel["points"], px, (73, 84, 81), width + 14)
        trace(mask, tunnel["points"], px, 255, width)
    bedrock.paste(masonry(size, 34, (65, 73, 74), 316), mask=channels)
    draw = ImageDraw.Draw(bedrock)
    for tunnel in data["tunnels"]:
        trace(draw, tunnel["points"], px, (34, 64, 68), round(tunnel["width"] * ppf / 5))
    return bedrock


def crosshairs(image, points, px):
    draw = ImageDraw.Draw(image)
    for point in points:
        x, y = px(point["feet"])
        draw.ellipse((x - 17, y - 17, x + 17, y + 17), outline=(237, 205, 128), width=3)
        draw.line((x - 23, y, x + 23, y), fill=(237, 205, 128), width=2)
        draw.line((x, y - 23, x, y + 23), fill=(237, 205, 128), width=2)


def render(config, assets, qa):
    ppf = config["pixelSize"] / config["gridFeet"]
    def px(point):
        return tuple(round(coordinate * ppf) for coordinate in point)

    size = px(config["sizeFeet"])
    assets.mkdir(parents=True, exist_ok=True)
    qa.mkdir(parents=True, exist_ok=True)
    assets_report = []
    preview_width = 650
    previews = []
    for level in config["levels"]:
        name = level["id"]
        if name == "undercity":
            image = paint_undercity(config[name], size, px, ppf)
        else:
            image = paint_surface(config["surface"], size, px, ppf, roofs=name == "rooftops")
        image = apply_grain(image, 582, 4)
        asset = assets / level["image"]
        image.save(asset, "WEBP", quality=86, method=5)
        with Image.open(asset) as encoded:
            if encoded.size != size or encoded.format != "WEBP":
                raise ValueError(f"Invalid render size or format for {asset.name}.")
            # Split the decoded scene art so the single and tiled paths use identical pixels.
            decoded = encoded.convert("RGB")
        tile_sets = [export_tiles(decoded, qa / name / str(edge), edge)
                     for edge in config["tileSizes"]]
        crosshairs(decoded, config["controlPoints"], px)
        scaled = decoded.resize((preview_width, round(size[1] * preview_width / size[0])),
                                Image.Resampling.LANCZOS)
        previews.append((level["label"], scaled))
        assets_report.append({"level": name, "file": asset.name, "bytes": asset.stat().st_size,
                              "dimensions": list(size), "tileSets": tile_sets})
    preview_height = previews[0][1].height
    gutter = 20
    board = Image.new("RGB", (preview_width * len(previews) + gutter * (len(previews) + 1),
                             preview_height + 100), (15, 22, 29))
    draw = ImageDraw.Draw(board)
    draw.text((gutter, 15), "SERVICE COURT / ORIGINAL CALIBRATION STUDY", fill=(238, 224, 191),
              font_size=24)
    for index, (label, preview) in enumerate(previews):
        x = gutter + index * (preview_width + gutter)
        board.paste(preview, (x, 58))
        draw.text((x, preview_height + 67), label, fill=(214, 219, 223), font_size=18)
    board.save(qa / "calibration-preview.png")
    write_json(qa / "asset-report.json", {"sizePixels": list(size), "rgbaBytesPerLevel":
               size[0] * size[1] * 4, "levels": assets_report,
               "controlPoints": [{**point, "pixels": list(px(point["feet"]))}
                                 for point in config["controlPoints"]]})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    parser.add_argument("assets", type=Path)
    parser.add_argument("qa", type=Path)
    args = parser.parse_args()
    render(json.loads(args.config.read_text(encoding="utf-8")), args.assets, args.qa)


if __name__ == "__main__":
    main()
