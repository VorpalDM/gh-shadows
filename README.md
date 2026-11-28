# Greyhawk · Shadows of the Free City

Private D&D campaign module for Foundry VTT v14 and dnd5e 6.x. This Release 0.1 development build contains a 30-foot-grid study of the north Citadel approach, an aligned Undercity layer, a separate Service Court calibration scene, and a 1989 source index with GM-only journals.

## Install or upgrade

1. From Foundry Setup, use **Add-on Modules** to update **Greyhawk: Shadows of the Free City**. For a first install, use **Install Module** and paste the GitHub manifest URL below.
2. Open a dnd5e 6.x world on Foundry v14 build 369 or later and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. Check that its three compendia appear.
3. For a first install, open **Greyhawk Adventures**, choose **Cartographic Foundation**, and import the Adventure. For an upgrade, enter the existing world as GM with the module active. The module upgrades the two imported scenes in place, preserving existing journal links and GM-edited lights.
4. In the Scenes directory, open **High Quarter · North Citadel Approach** and inspect Streets and Undercity using Foundry’s native level controls. **Cartography Calibration · Service Court** has Streets, Rooftops and Undercity. Check a Citadel map note and use a vision-enabled character token to check player sight. The Scenes companion pack is available for direct art inspection. Import the Adventure to bring in linked notes.

The GitHub manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. For a manual install, download the release ZIP and transfer it to the host. Stop Foundry, move the previous `greyhawk-shadows` folder out of the active modules directory, and extract the new folder there. Keep `modules/greyhawk-shadows/module.json` directly below the active data directory and use your other modules’ ownership and permissions. Then restart Foundry. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases) · [Foundry module management](https://foundryvtt.com/article/modules/)

With a vision-enabled token, approach a ladder note to trigger the native level-change prompt. Try **Citadel cellar stairs** in the North Citadel Approach courtyard or **Rooftop access** and **Sewer access** in Service Court. The markers appear on both sides of each route. Test Undercity occlusion as a player looking around a corner or across a rock partition.

The ZIP uses native LevelDB packs from the official Foundry compiler. The campaign host confirmed scene artwork on v0.1.2. The v0.1.3 walls, transit prompts and lighting changes still need a live Foundry check.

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
