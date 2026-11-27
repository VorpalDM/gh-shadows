# Greyhawk · Shadows of the Free City

Private D&D campaign module for Foundry VTT v14 and dnd5e 6.x. This Release 0.1 development build contains a 30-foot-grid study of the north Citadel approach, an aligned Undercity layer, a separate Service Court calibration scene, and a 1989 source index with GM-only journals.

## Install or upgrade

1. Download `greyhawk-shadows-0.1.1.zip` from the private GitHub release while signed in. Transfer it to your Foundry host over SFTP. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases/latest)
2. Stop Foundry. If upgrading, move the previous `greyhawk-shadows` folder outside the active modules directory as a backup. Extract the new folder in the same place so `modules/greyhawk-shadows/module.json` is directly below your active data directory. Use the same ownership and permissions as your other modules.
3. Restart Foundry. Open a dnd5e 6.x world on Foundry v14 build 369 or later and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. Check that its three compendia appear.
4. For a first install, open **Greyhawk Adventures**, choose **Cartographic Foundation**, and import the Adventure. An upgrade preserves document IDs and contains identical content, so existing world imports can stay in place.
5. Open **High Quarter · North Citadel Approach** from the Scenes directory. Inspect the Streets and Undercity layers with Foundry’s native level controls. The Scenes companion pack offers direct art inspection. Use the Adventure import when you need linked location notes.

The published manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. Both assets require access to the private GitHub repository. Foundry’s server cannot use your browser’s GitHub session. For native installation on a private host, serve the manifest and ZIP from a private HTTPS endpoint accessible to the Foundry server, then set both manifest URLs to that endpoint. [Foundry module management](https://foundryvtt.com/article/modules/) · [GitHub release asset access](https://docs.github.com/en/rest/releases/assets#get-a-release-asset)

The ZIP uses native LevelDB packs from the official Foundry compiler. The compatibility and schema checks ran offline. Activation, Adventure import, map-note clicks, and level switching still need a live smoke test.

## Build from source

Use Node.js 22 or newer, pnpm 11.25, Python 3.11 or newer, the libraries in `requirements.txt`, and Poppler's `pdfinfo` and `pdftoppm` on PATH. The compiler and offline OCR engine are locked in `pnpm-lock.yaml`. On Windows use `py` or the bundled Python executable if `python` is a Store alias.

```powershell
pnpm install --frozen-lockfile
python -m pip install -r requirements.txt
$boxedSet = 'C:\Projects\Greyhawk-Shadows\TSR1043 - Greyhawk - City of Greyhawk.pdf'
python scripts/cartography.py extract $boxedSet build/verified-maps --dpi 170 --pages 247 248 249
python scripts/cartography.py register source-data/city-frame.json build/verified-maps build/registered
node scripts/ocr.mjs $boxedSet build/ocr 3 101-105 116-138 140-149 158-165 191-193
python scripts/render-calibration.py source-data/calibration.json module/greyhawk-shadows/assets/calibration build/cartography
python scripts/render-citadel.py build/registered/registration.json module/greyhawk-shadows/assets/citadel build/citadel
pnpm test
$env:PYTHONPATH = (Join-Path (Get-Location) 'scripts')
python -m unittest discover -s tests
pnpm run build
python scripts/package-module.py
```

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP and a byte-identical copy of its `module.json` for the release. The ZIP contains the manifest, five original WebPs, and three compiled packs. Keep source books, concept images, OCR and registered scans local.

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
