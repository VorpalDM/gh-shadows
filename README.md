# Greyhawk · Shadows of the Free City

Private D&D campaign module for Foundry VTT v14 and dnd5e 6.x. This Release 0.1 development build contains a 30-foot-grid study of the north Citadel approach, an aligned Undercity layer, a separate Service Court calibration scene, and a 1989 source index with GM-only journals.

## Install or upgrade

1. Transfer the `greyhawk-shadows-0.1.2.zip` build to your Foundry host over SFTP. The GitHub releases page lists the builds available for direct installation. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases)
2. Stop Foundry. If upgrading, move the previous `greyhawk-shadows` folder outside the active modules directory as a backup. Extract the new folder in the same place so `modules/greyhawk-shadows/module.json` is directly below your active data directory. Use the same ownership and permissions as your other modules.
3. Restart Foundry. Open a dnd5e 6.x world on Foundry v14 build 369 or later and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. Check that its three compendia appear.
4. For a first install, open **Greyhawk Adventures**, choose **Cartographic Foundation**, and import the Adventure. For an upgrade, enter the existing world as GM with the module active. The module checks the two imported scenes and repairs missing levels, backgrounds and lights in place, preserving existing notes and journals.
5. In the Scenes directory, open **High Quarter · North Citadel Approach** and inspect Streets and Undercity using Foundry’s native level controls. **Cartography Calibration · Service Court** has Streets, Rooftops and Undercity. Check a Citadel map note and use a vision-enabled character token to check player sight. The Scenes companion pack is available for direct art inspection. Import the Adventure to bring in linked notes.

The GitHub manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. Native installation needs the manifest and ZIP to be accessible to the Foundry server. For a private repository, download the assets while signed into GitHub and use the SFTP steps. [Foundry module management](https://foundryvtt.com/article/modules/) · [GitHub release asset access](https://docs.github.com/en/rest/releases/assets#get-a-release-asset)

The ZIP uses native LevelDB packs from the official Foundry compiler. The campaign host confirmed activation, compendium access and map-note links on v0.1.1. The v0.1.2 backgrounds, levels, lights, and scene repair have offline validation and are awaiting a live smoke test.

## Build from source

Use Node.js 22 or newer, pnpm 11.25, Python 3.11 or newer, and the libraries in `requirements.txt`. The compiler and offline OCR engine are locked in `pnpm-lock.yaml`. On Windows use `py` or the bundled Python executable if `python` is a Store alias.

```powershell
pnpm install --frozen-lockfile
python -m pip install -r requirements.txt
pnpm test
$env:PYTHONPATH = (Join-Path (Get-Location) 'scripts')
python -m unittest discover -s tests
pnpm run build
python scripts/package-module.py
```

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP and a byte-identical copy of its `module.json`. The ZIP contains the manifest, five night-art WebPs, the scene repair script and data, and three compiled packs. See [night art production](NIGHT_ART.md) for registration instructions. Keep source books, concept images, OCR and registered scans local.

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
