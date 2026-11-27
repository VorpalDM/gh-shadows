"""Create a private install ZIP from the latest verified Foundry build."""

import io
import json
import re
import zipfile
from pathlib import Path

from PIL import Image


def main():
    root = Path(__file__).resolve().parents[1]
    build = root / "build"
    staged = (root / json.loads((build / "latest-module.json").read_text(encoding="utf-8"))["module"]).resolve()
    if not staged.is_relative_to(build) or staged.name != "greyhawk-shadows":
        raise ValueError("Unexpected build staging path.")
    manifest = json.loads((staged / "module.json").read_text(encoding="utf-8"))
    if manifest["id"] != staged.name or not re.fullmatch(r"\d+\.\d+\.\d+", manifest["version"]):
        raise ValueError("Unexpected module ID or version.")
    dist = root / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f'{staged.name}-{manifest["version"]}-dev.zip'
    scratch = target.with_suffix(".zip.part")
    packs = {f'{p["path"]}/' for p in manifest["packs"]}
    allowed = re.compile(r"module\.json|assets/(citadel|calibration)/[a-z]+\.webp|packs/[a-z]+/(CURRENT|MANIFEST-\d+|\d+\.(ldb|log))")
    with zipfile.ZipFile(scratch, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(p for p in staged.rglob("*") if p.is_file()):
            entry = file.relative_to(staged).as_posix()
            if allowed.fullmatch(entry):
                archive.write(file, f"{staged.name}/{entry}")
    with zipfile.ZipFile(scratch) as archive:
        assert archive.testzip() is None
        names = set(archive.namelist())
        assert f"{staged.name}/module.json" in names
        for pack in packs:
            assert f"{staged.name}/{pack}CURRENT" in names
            assert any(name.startswith(f"{staged.name}/{pack}") and name.endswith((".log", ".ldb")) for name in names)
        assert sum(name.endswith(".webp") for name in names) == 5
        for file in (staged.parent / "readback" / "scenes").glob("*.json"):
            scene = json.loads(file.read_text(encoding="utf-8"))
            for level in scene["levels"]:
                entry = level["background"]["src"].removeprefix("modules/")
                with Image.open(io.BytesIO(archive.read(entry))) as image:
                    assert image.format == "WEBP"
                    assert image.size == (scene["width"], scene["height"]), entry
                    image.load()
    scratch.replace(target)
    print(f"{target} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
