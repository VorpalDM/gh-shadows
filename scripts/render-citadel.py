"""Paint the registered Citadel study using new material textures and reviewed source geometry."""

import argparse
import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from cartography import write_json
from raster_materials import apply_grain, export_tiles, masonry


def poly_mask(size, polygon):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    return mask


def path_layers(draw, points, widths, palette):
    for width, color in zip(widths, palette):
        draw.line(points, fill=color, width=max(1, width), joint="curve")


def canopy(draw, groups, to_pixels, scale):
    rng = random.Random(247)
    for cx, cy, rx, ry in groups:
        for _ in range(int(rx * ry / 4)):
            x = rng.uniform(-1, 1)
            y = rng.uniform(-1, 1)
            if x*x + y*y > 1:
                continue
            sx, sy = to_pixels([cx + x * rx, cy + y * ry])
            radius = rng.uniform(0.8, 2.4) * scale
            green = rng.randrange(41, 65)
            draw.ellipse((sx-radius+8, sy-radius+9, sx+radius+8, sy+radius+9),
                         fill=(22, 36, 33))
            draw.ellipse((sx-radius, sy-radius, sx+radius, sy+radius),
                         fill=(green-12, green, green-7), outline=(28, 40, 41), width=2)
            draw.arc((sx-radius, sy-radius, sx+radius, sy+radius), 200, 300,
                     fill=(61, 76, 62), width=3)


def roof_texture(base, building, to_pixels, seed):
    polygon = [to_pixels(p) for p in building["poly"]]
    left, top, right, bottom = (
        min(p[0] for p in polygon), min(p[1] for p in polygon),
        max(p[0] for p in polygon) + 1, max(p[1] for p in polygon) + 1)
    width, height = right-left, bottom-top
    if min(width, height) <= 0:
        raise ValueError(f'Empty building {building["id"]}')
    local = [(x-left, y-top) for x,y in polygon]
    mask = poly_mask((width, height), local)
    roof = masonry((width,height), 16, (66, 81, 101), seed, relief=12)
    draw = ImageDraw.Draw(roof)
    ridge = [(x-left,y-top) for x,y in [to_pixels(p) for p in building["ridge"]]]
    for x, y in ridge[1:-1]:
        draw.line((x,y,local[-1][0],local[-1][1]), fill=(103,110,123), width=6)
    if building.get("pyramid"):
        center = ridge[1]
        for index, point in enumerate(local):
            next_point = local[(index+1) % len(local)]
            draw.polygon([point, next_point, center],
                         fill=[(85, 97, 113),(63,74,92),(48,59,80),(73,83,102)][index])
            draw.line((point, center), fill=(142, 146, 144), width=6)
        draw.ellipse((center[0]-21, center[1]-21, center[0]+21, center[1]+21),
                     fill=(73,78,89), outline=(155,153,132), width=4)
    else:
        draw.line(ridge, fill=(145, 149, 151), width=7)
    base_draw = ImageDraw.Draw(base)
    base_draw.polygon([(x+20,y+26) for x,y in polygon], fill=(23,32,43))
    base.paste(roof, (left, top), mask)
    base_draw.line(polygon + polygon[:1], fill=(111,118,119), width=7, joint="curve")


def surface(config, size, to_pixels, scale):
    image = Image.new("RGB", size, (52,63,58))
    draw = ImageDraw.Draw(image)
    rng = random.Random(248)
    for _ in range(22000):
        x,y = rng.randrange(size[0]),rng.randrange(size[1])
        hue = rng.randrange(47,70)
        height = rng.randrange(2,8)
        draw.line((x,y,x+height//2,y-height), fill=(hue-9,hue,hue-8), width=2)
    for slope in config["slopes"]:
        points = [to_pixels(p) for p in slope]
        path_layers(draw, points, [63,40,14],
                    [(37,47,48),(62,67,63),(88,87,69)])
        for a,b in zip(points,points[1:]):
            length=math.dist(a,b)
            for step in range(0,int(length),14):
                x=a[0]+(b[0]-a[0])*step/length
                y=a[1]+(b[1]-a[1])*step/length
                draw.line((x,y,x+10,y+24),fill=(46,52,51),width=3)
    canopy(draw, config["woods"], to_pixels, scale)
    court = [to_pixels(p) for p in config["court"]]
    mask = poly_mask(size, court)
    sand = Image.new("L", size)
    for path in config["paths"]:
        points = [to_pixels(p) for p in path["points"]]
        width = round(path["width"]*scale)
        draw.line(points, fill=(110,105,91),width=width+9,joint="curve")
        material = sand if path.get("material") == "packed-sand" else mask
        ImageDraw.Draw(material).line(points,fill=255,width=width,joint="curve")
    image.paste((99, 93, 78), mask=sand)
    image.paste(masonry(size,29,(97,99,101),94),mask=mask)
    for index, building in enumerate(config["buildings"]):
        roof_texture(image, building, to_pixels, 759 + index)
    for wall in config["walls"]:
        points = [to_pixels(p) for p in wall]
        path_layers(draw,points,[76,57,43,8],
                    [(23,29,43),(109,115,115),(66,76,87),(142,148,143)])
        for a,b in zip(points,points[1:]):
            length = math.dist(a,b)
            if length < 1:
                continue
            dx,dy=(b[0]-a[0])/length,(b[1]-a[1])/length
            for step in range(0,int(length),31):
                x,y=a[0]+dx*step,a[1]+dy*step
                draw.line((x-dy*20,y+dx*20,x+dy*20,y-dx*20),
                          fill=(51,58,68),width=3)
    for fx,fy,r in config["towers"]+[(*config["tomb"]["center"],config["tomb"]["radius"])]:
        x,y=to_pixels([fx,fy])
        radius=round(r*scale)
        draw.ellipse((x-radius+13,y-radius+17,x+radius+13,y+radius+17),fill=(25,31,45))
        draw.ellipse((x-radius,y-radius,x+radius,y+radius),
                     fill=(71,83,98),outline=(140,146,144),width=8)
        draw.ellipse((x-radius+18,y-radius+18,x+radius-18,y+radius-18),
                     fill=(83,96,115),outline=(51,59,70),width=7)
        draw.arc((x-radius+20,y-radius+20,x+radius-20,y+radius-20),
                  185,285,fill=(152,156,151),width=5)
    return apply_grain(image,248,5)


def undercity(config,size,to_pixels):
    image=masonry(size,69,(27,33,44),249,relief=7)
    draw=ImageDraw.Draw(image)
    for pipe in config["sewer"]:
        path_layers(draw,[to_pixels(p) for p in pipe],[46,37,17,3],
                    [(26,31,41),(86,91,82),(42,77,85),(104,134,128)])
    for route in config["secret"]:
        path_layers(draw,[to_pixels(p) for p in route],[59,42,37,22],
                    [(20,24,35),(102,96,87),(49,54,60),(66,65,65)])
    for room in config["rooms"]:
        shape=[to_pixels(p) for p in room]
        draw.polygon(shape,fill=(83,81,78),outline=(122,117,106),width=7)
        draw.line([shape[0],shape[2]],fill=(46,49,58),width=3)
    for shaft in config["shaft"]:
        x,y=to_pixels(shaft)
        draw.ellipse((x-21,y-21,x+21,y+21),fill=(40,55,61),outline=(126,118,96),width=4)
        for shift in (-10,0,10):
            draw.line((x+shift,y-15,x+shift,y+15),fill=(109,124,128),width=2)
    return apply_grain(image,249,4)


def run(frame, config, registration, assets, qa):
    feet_per_working_pixel=frame["scaleEvidence"]["feetPerKeyWorkingPixel"]
    ppf=config["pixelSize"]/config["gridFeet"]
    scale=feet_per_working_pixel*ppf
    left,top,right,bottom=config["keyedCrop"]
    origin=np.array([left,top])*feet_per_working_pixel
    size=round((right-left)*scale),round((bottom-top)*scale)
    under_transform = np.array(next(l for l in registration["maps"] if l["id"]=="undercity")["workingToFeet"])
    def from_keyed(point):
        return tuple(round(v) for v in (np.array(point)-[left,top])*scale)

    def from_undercity(point):
        xy=(under_transform @ np.array([*point,1]))[:2]
        return tuple(round(v) for v in (xy-origin)*ppf)

    if max(size)>4096:
        raise ValueError("The study exceeds its 4096-pixel single-texture budget.")
    assets.mkdir(parents=True,exist_ok=True)
    qa.mkdir(parents=True,exist_ok=True)
    records=[]
    panels=[]
    for level in config["levels"]:
        if level["id"]=="undercity":
            layer=undercity(config["undercity"],size,from_undercity)
        else:
            layer=surface(config["surface"],size,from_keyed,scale)
        filename=level["image"]
        asset=assets/filename
        layer.save(asset, "WEBP", quality=88, method=5)
        with Image.open(asset) as encoded:
            decoded=encoded.convert("RGB")
        tiles=export_tiles(decoded,qa/level["id"]/"2048",2048)
        records.append({"id":level["id"],"file":filename,"bytes":asset.stat().st_size,"tiles":tiles})
        decoded.thumbnail((865,865),Image.Resampling.LANCZOS)
        panels.append((level["label"],decoded))
    w,h=panels[0][1].size
    board=Image.new("RGB",(w*2+60,h+98),(16,23,32))
    draw=ImageDraw.Draw(board)
    draw.text((20,15),"HIGH QUARTER / NORTH CITADEL APPROACH",fill=(238,224,191),font_size=26)
    for i,(title, panel) in enumerate(reversed(panels)):
        x=20+i*(w+20)
        board.paste(panel,(x,53))
        draw.text((x,h+62),title,fill=(214,219,223),font_size=20)
    board.save(qa/"citadel-preview.png")
    write_json(qa/"study-report.json",{"scene":config["id"],"sizePixels":size,
                "originKeyedWorkingPixels":[left,top],"originFeet":origin.tolist(),
                "pixelsPerFoot":ppf,"rgbaBytesPerLevel":size[0]*size[1]*4,"levels":records})


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("registration",type=Path)
    parser.add_argument("assets",type=Path)
    parser.add_argument("qa",type=Path)
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]/"source-data"
    def load(path):
        return json.loads(path.read_text(encoding="utf-8"))
    run(load(root/"city-frame.json"),load(root/"citadel-study.json"),
        load(args.registration),args.assets,args.qa)


if __name__=="__main__":
    main()
