# Greyhawk · Shadows of the Free City

D&D campaign module for Foundry VTT v14 and dnd5e 6.x. The Artisans’ District, the 1st-level opening heist **A Gentleman’s Misfortune**, two district encounter tables, and twelve campaign backgrounds are included alongside the cartography pilots.

## Install or upgrade

1. From Foundry Setup, use **Add-on Modules** to update **Greyhawk: Shadows of the Free City**. For a first install, use **Install Module** and paste the GitHub manifest URL below.
2. Open a dnd5e 6.x world on Foundry 14.369–14.371 and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. A GM can see all six compendia. Players can browse **Greyhawk Campaign Backgrounds**.
3. Open **Greyhawk Adventures** and import **A Gentleman’s Misfortune**. It brings in the district overview, Vale House tactical scene, two encounter tables, a GM gazetteer, a GM heist journal, and an evidence handout. The briefing and room keys explain how to run the heist. Share the evidence handout only after the party earns it.
4. The separate **Cartographic Foundation** Adventure imports the North Citadel Approach and Service Court test scenes. If they already exist in your world, leave them in place and use the new Adventure for the campaign content.

The GitHub manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. For a manual install, download the release ZIP and transfer it to the host. Stop Foundry, move the previous `greyhawk-shadows` folder out of the active modules directory, and extract the new folder there. Keep `modules/greyhawk-shadows/module.json` directly below the active data directory and use your other modules’ ownership and permissions. Then restart Foundry. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases) · [Foundry module management](https://foundryvtt.com/article/modules/)

With a vision-enabled token, approach a ladder note to trigger the native level-change prompt. Try **Citadel cellar stairs** in the North Citadel Approach courtyard or **Rooftop access** and **Sewer access** in Service Court. The markers appear on both sides of each route. Test Undercity occlusion as a player looking around a corner or across a rock partition.

## Run the Artisans’ District

Start at the Low Marketplace or at a character’s trade contact. Open the GM gazetteer to check the market, seven keyed sites, night work, and street procedures. Draw from **Artisans’ District · Day Encounters** before dusk and **Artisans’ District · Night Encounters** after dusk. The district overview has Streets and Rooftops. The guildhall visitor stair and carpenters’ joining gallery use Foundry level prompts. Use the Vale House scene for movement, sightlines, and doors during the operation. Its grid is 5 feet per square.

## Factions and character creation

Create a dnd5e Actor of type **Party**, add character actors as members, then open the **Factions** tab on the standard Party sheet. City Watch appears on the initial tab. The GM can drag additional Items from **Greyhawk Faction Cards**, create a world faction card on the tab, and change each member’s attitude. Participants with the same background can have different standings. Initially, a PC uses the background’s stated attitude or Indifferent. For each faction, the result is the arithmetic mean of all current character members. A negative mean is Hostile, zero is Indifferent, and a positive mean is Friendly. The sheet displays the mean to two decimals. Move PCs into or out of the Party to change who counts.

Choose one background from **Greyhawk Campaign Backgrounds** when making each PC. Drag it onto a character sheet and complete the 2024 dnd5e Advancement prompts. The module rejects other background items and second backgrounds through normal PC creation and item-add workflows. Finish character setup with one selected background. The rules and starting kits use the 2024 framework. Contacts and standing are campaign roleplay hooks. [D&D Free Rules · Character Origins](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins)

## Compatibility verification

The manifest accepts Foundry 14.369, 14.370, and 14.371. The compiled package and its documents have offline checks using the Foundry 14.371 client data models. The dnd5e Party Sheet and 2024 compendium APIs were checked against 6.0.6 and 6.1.2 source. The manifest’s Verified badge remains pending the live three-build test. See [the verification record](BUILD_STATUS.md).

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

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP and a byte-identical copy of its `module.json`. The ZIP contains eight map backgrounds, six compiled packs, the scene repair script and the Party tab. See [night art production](NIGHT_ART.md) for the art workflow. Keep source books, concept images, OCR and registered scans local.

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
