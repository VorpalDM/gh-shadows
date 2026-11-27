# Greyhawk · Shadows of the Free City

Private D&D campaign module for Foundry VTT v14 and dnd5e 6.x. This Release 0.1 development build contains a 30-foot-grid study of the north Citadel approach, an aligned Undercity layer, a separate Service Court calibration scene, and a 1989 source index with GM-only journals.

## Install the development build

1. Extract the `greyhawk-shadows` folder from the module ZIP into the Foundry user-data `Data/modules/` directory. The manifest should be at `Data/modules/greyhawk-shadows/module.json`.
2. Open a disposable dnd5e 6.x world on Foundry v14.371 and enable the module from Manage Modules.
3. Open **Greyhawk Adventures**, choose **Cartographic Foundation**, and import the Adventure. Its journals and notes use the coordinated document IDs.
4. Open **High Quarter · North Citadel Approach** from the Scenes directory. Inspect the Streets and Undercity layers with Foundry’s native level controls. The Scenes companion pack offers direct art inspection. Use the Adventure import when you need linked location notes.

The ZIP uses native LevelDB packs from the official Foundry compiler. Runtime install, Adventure import, map-note clicks and level switching still need a live smoke test on build 371. Build 369 is the manifest minimum and has the same pending smoke test.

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

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP. Only the manifest, five original WebP textures and the three compiled packs go in the ZIP. Keep source books, concept images, OCR and registered scans local.

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
