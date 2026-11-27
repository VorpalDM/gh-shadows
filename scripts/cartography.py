"""Extract private references and register plan views in feet."""

import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def render_page(pdf, page, dpi, destination):
    command = ["pdftoppm", "-f", str(page), "-l", str(page), "-r", str(dpi),
               "-png", "-singlefile", str(pdf), str(destination.with_suffix(""))]
    subprocess.run(command, check=True)


def extract_maps(pdf, output, dpi, pages):
    info = subprocess.check_output(["pdfinfo", str(pdf)], text=True, encoding="utf-8",
                                   errors="replace")
    page_count = int(re.search(r"^Pages:\s+(\d+)", info, re.MULTILINE).group(1))
    candidates = pages is None
    pages = list(range(page_count - 2, page_count + 1)) if candidates else pages
    if len(set(pages)) != 3 or not all(1 <= page <= page_count for page in pages):
        raise ValueError("Provide three distinct 1-based pages within the PDF.")
    output.mkdir(parents=True, exist_ok=True)
    records = []
    for role, page in zip(("surface", "keyed", "undercity"), pages):
        image_path = output / f"{role}-p{page:04}.png"
        render_page(pdf, page, dpi, image_path)
        with Image.open(image_path) as image:
            records.append({"role": role, "pdfPage": page, "sizePixels": list(image.size),
                            "file": image_path.name, "orientation": None, "scale": None,
                            "status": "candidate" if candidates else "selected-unreviewed"})
    with pdf.open("rb") as pdf_file:
        sha256 = hashlib.file_digest(pdf_file, "sha256").hexdigest()
    write_json(output / "extraction.json", {"pdfName": pdf.name, "sha256": sha256,
                                          "pageCount": page_count, "dpi": dpi, "maps": records})


def pixels_per_foot(start, end, distance_feet):
    span = np.linalg.norm(np.asarray(end, dtype=float) - np.asarray(start, dtype=float))
    if not np.isfinite([span, distance_feet]).all() or span <= 0 or distance_feet <= 0:
        raise ValueError("The scale bar must span a positive pixel and foot distance.")
    return float(span / distance_feet)


def affine_fit(ties, holdouts, tolerance_feet):
    if len(ties) < 3 or not holdouts:
        raise ValueError("Use at least three fit points and an independent check point.")
    points = ties + holdouts
    names = [point["id"] for point in points]
    pixels = np.array([point["pixels"] for point in points], dtype=float)
    feet = np.array([point["feet"] for point in points], dtype=float)
    if (len(set(names)) != len(points) or len(set(map(tuple, pixels))) != len(points)
            or len(set(map(tuple, feet))) != len(points)
            or not np.isfinite(pixels).all() or not np.isfinite(feet).all()
            or not np.isfinite(tolerance_feet) or tolerance_feet <= 0):
        raise ValueError("Points must be finite and distinct. Set a positive tolerance.")
    fit_pixels = pixels[:len(ties)]
    center = fit_pixels.mean(axis=0)
    spread = np.linalg.norm(fit_pixels - center) / np.sqrt(len(ties))
    normalized = (pixels - center) / spread
    design = np.column_stack((normalized, np.ones(len(points))))
    coefficients, _, rank, singular = np.linalg.lstsq(design[:len(ties)], feet[:len(ties)], rcond=None)
    if rank != 3 or singular[0] / singular[-1] > 1000:
        raise ValueError("Control points are collinear or too narrowly distributed.")
    linear = coefficients[:2, :].T / spread
    if np.linalg.cond(linear) > 1000:
        raise ValueError("The fit collapses one horizontal axis.")
    translation = coefficients[2, :] - linear @ center
    residuals = np.linalg.norm(pixels @ linear.T + translation - feet, axis=1)
    if residuals.max() > tolerance_feet:
        raise ValueError(f"Maximum registration residual {residuals.max():.2f} ft "
                         f"exceeds tolerance {tolerance_feet:.2f} ft.")
    transform = np.vstack((np.column_stack((linear, translation)), [0, 0, 1]))
    return transform, [{"id": name, "role": "fit" if i < len(ties) else "check",
                        "errorFeet": float(residuals[i])} for i, name in enumerate(names)]


def register_maps(config_path, images, output):
    config = json.loads(config_path.read_text(encoding="utf-8"))
    if config["status"] not in {"primary-alignment-provisional-scale", "verified-primary-frame"}:
        raise ValueError("Verify the primary plan scale and orientation before registration.")
    width_feet, height_feet = config["extentFeet"]
    view = config["view"]
    scale = config["privateRegistrationPixelsPerSquare"] / view["gridFeet"]
    size = (round(width_feet * scale), round(height_feet * scale))
    if min(size) <= 0 or max(size) >= 16384:
        raise ValueError("The working reference dimensions must fit a single WebP.")
    output.mkdir(parents=True, exist_ok=True)
    records = []
    feet_per_pixel = config["scaleEvidence"]["feetPerKeyWorkingPixel"]
    for layer in config["maps"]:
        name = layer["id"]
        if layer["model"] == "reference-only":
            records.append({"id": name, "status": "visual-reference-only",
                            "visualTies": layer["visualTies"]})
            continue
        if not layer.get("orientation"):
            raise ValueError(f"Review the orientation for {name}.")
        if layer["model"] == "datum":
            transform, residuals = np.diag([feet_per_pixel, feet_per_pixel, 1]), []
        elif layer["model"] == "affine":
            points = [{"id": p["id"], "pixels": p["under"],
                       "feet": [v * feet_per_pixel for v in p["keyed"]], "role": p["role"]}
                      for p in config["controls"]]
            transform, residuals = affine_fit(
                [p for p in points if p["role"] == "fit"],
                [p for p in points if p["role"] == "check"], layer["toleranceFeet"])
        else:
            raise ValueError(f"Unsupported registration model for {name}.")
        source_path = images / f'{name}-p{layer["pdfPage"]:04}.png'
        with Image.open(source_path) as source:
            wx, wy = layer["workingSize"]
            to_working = np.diag([wx / source.width, wy / source.height, 1])
            full_transform = transform @ to_working
            inverse = np.linalg.inv(np.diag([scale, scale, 1]) @ full_transform)
            registered = source.convert("RGBA").transform(
                size, Image.Transform.AFFINE, tuple(inverse[:2].ravel()),
                Image.Resampling.BICUBIC)
            registered.save(output / f"{name}.webp", quality=92, method=4)
        records.append({"id": name, "status": "registered", "sourceToFeet": full_transform.tolist(),
                        "workingToFeet": transform.tolist(), "residuals": residuals})
    write_json(output / "registration.json",
               {"frame": config["id"], "scaleEvidence": config["scaleEvidence"],
                "sizePixels": size, "pixelsPerFoot": scale, "maps": records})
    write_json(output / "production-grid.json", production_grid(config))


def production_grid(config):
    view = config["view"]
    ppf = view["targetPixelsPerSquare"] / view["gridFeet"]
    width, height = [round(feet * ppf) for feet in config["extentFeet"]]
    candidates = []
    for edge in view["tileCandidates"]:
        tiles = []
        for y in range(0, height, edge):
            for x in range(0, width, edge):
                tiles.append({"originPixels": [x, y], "originFeet": [x / ppf, y / ppf],
                              "size": [min(edge, width - x), min(edge, height - y)]})
        candidates.append({"edge": edge, "tiles": tiles})
    return {"frame": config["id"], "sizePixels": [width, height], "pixelsPerFoot": ppf,
            "rgbaBytesPerLevel": width * height * 4, "tileCandidates": candidates}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    extract = commands.add_parser("extract")
    extract.add_argument("pdf", type=Path)
    extract.add_argument("output", type=Path)
    extract.add_argument("--dpi", type=int, default=200)
    extract.add_argument("--pages", type=int, nargs=3, metavar=("SURFACE", "KEYED", "UNDERCITY"))
    register = commands.add_parser("register")
    register.add_argument("config", type=Path)
    register.add_argument("images", type=Path)
    register.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.command == "extract":
        extract_maps(args.pdf, args.output, args.dpi, args.pages)
    else:
        register_maps(args.config, args.images, args.output)


if __name__ == "__main__":
    main()
