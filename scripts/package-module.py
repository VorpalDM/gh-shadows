"""Build and verify the Foundry release ZIP and matching download manifest."""

import io
import json
import re
import zipfile
from pathlib import Path, PurePosixPath

from PIL import Image


PACK_FILE = re.compile(r"CURRENT|MANIFEST-\d+|(?:\d+\.(?:ldb|sst|log))")
TEMP_PACK_FILE = {"LOCK", "LOG", "LOG.old"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def package_files(staged, manifest, scenes, extra_textures):
    files = {
        "module.json", "ATTRIBUTION.md", "scripts/scene-repair.mjs", "scripts/scene-repair.json",
        "scripts/campaign.mjs", "scripts/boxed-set-viewer.mjs", "scripts/equipment.mjs",
        "scripts/journal-folders.json", "scripts/faction-cards.json",
        "templates/faction-rows.hbs", "templates/renown.hbs", "styles/campaign.css",
    }
    for pack in manifest["packs"]:
        pack_path = pack["path"]
        names = set()
        for file in (staged / pack_path).iterdir():
            if file.name in TEMP_PACK_FILE:
                continue
            require(file.is_file() and PACK_FILE.fullmatch(file.name),
                    f"Unexpected LevelDB entry in {pack_path}: {file.name}")
            names.add(file.name)
        require("CURRENT" in names and any(name.endswith((".ldb", ".sst")) for name in names),
                f"Incomplete LevelDB data for {pack_path}")
        current = (staged / pack_path / "CURRENT").read_text(encoding="ascii").strip()
        require(current in names and current.startswith("MANIFEST-"),
                f"Missing active LevelDB manifest for {pack_path}")
        files.update(f"{pack_path}/{name}" for name in names)
    textures = {}
    for scene in scenes:
        for level in scene["levels"]:
            prefix = f'modules/{manifest["id"]}/'
            source = level["background"]["src"]
            require(source.startswith(prefix), f"Invalid module texture path: {source}")
            name = source.removeprefix(prefix)
            require(re.fullmatch(r"assets/(citadel|calibration|artisans|vale)/[a-z]+(?:-clear|-revised)?-night\.webp", name),
                    f"Invalid texture path: {name}")
            size = (scene["width"], scene["height"])
            require(name not in textures or textures[name] == size,
                    f"Conflicting scene dimensions for {name}")
            textures[name] = size
    for name, size in extra_textures.items():
        require(re.fullmatch(r"assets/(cards/(backgrounds|factions)/[a-z0-9-]+|people/[a-z0-9-]+-(portrait|token)|vale/(scouting-map|(basement|estate|upper)-night))\.webp", name),
                f"Invalid auxiliary texture path: {name}")
        textures[name] = tuple(size)
    files.update(textures)
    return files, textures


def verify_archive(archive, module_id, files, textures, manifest_data):
    expected = {f"{module_id}/{name}" for name in files}
    require(set(archive.namelist()) == expected and len(archive.namelist()) == len(expected),
            "The ZIP is missing files or has unexpected entries.")
    require(archive.testzip() is None, "The ZIP failed its CRC check.")
    require(archive.read(f"{module_id}/module.json") == manifest_data, "The ZIP manifest differs.")
    for name, size in textures.items():
        with Image.open(io.BytesIO(archive.read(f"{module_id}/{name}"))) as image:
            require(image.format == "WEBP" and image.size == size, f"Invalid WebP or dimensions: {name}")
            image.load()


def main():
    root = Path(__file__).resolve().parents[1]
    build = root / "build"
    build_record = json.loads((build / "latest-module.json").read_text(encoding="utf-8"))
    staged = (root / build_record["module"]).resolve()
    require(staged.is_relative_to(build) and staged.name == "greyhawk-shadows", "Unexpected build staging path.")
    manifest_data = (staged / "module.json").read_bytes()
    manifest = json.loads(manifest_data)
    module_id = manifest["id"]
    require(module_id == staged.name and re.fullmatch(r"\d+\.\d+\.\d+", manifest["version"]),
            "Unexpected module ID or version.")
    require(manifest_data == (root / "module" / module_id / "module.json").read_bytes(),
            "Staged manifest is stale. Rebuild the module first.")
    scenes = [json.loads(file.read_text(encoding="utf-8"))
              for file in (staged.parent / "readback" / "scenes").glob("*.json")]
    require(len(scenes) == build_record["scenes"] > 0, "Pack readback lacks the expected scenes.")
    files, textures = package_files(staged, manifest, scenes, build_record["extraTextures"])
    dist = root / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f'{module_id}-{manifest["version"]}.zip'
    require(manifest["download"].endswith("/" + target.name), "The manifest points to a different ZIP.")
    scratch = target.with_suffix(".zip.part")
    with zipfile.ZipFile(scratch, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for name in sorted(files):
            relative = PurePosixPath(name)
            source = staged
            for part in relative.parts:
                require(part in {child.name for child in source.iterdir()}, f"Missing exact path: {name}")
                source = source / part
            archive.write(source, f"{module_id}/{name}")
    with zipfile.ZipFile(scratch) as archive:
        verify_archive(archive, module_id, files, textures, manifest_data)
    scratch.replace(target)
    (dist / "module.json").write_bytes(manifest_data)
    print(f"{target} ({target.stat().st_size:,} bytes)")
    print(dist / "module.json")


if __name__ == "__main__":
    main()
