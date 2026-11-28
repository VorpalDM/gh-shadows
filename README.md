# Greyhawk · Shadows of the Free City

D&D campaign module for Foundry VTT v14 and dnd5e 6.x. The Artisans’ District includes a keyed gazetteer, a 24-actor roster, day and night encounter tables, and the three-floor opening heist **A Gentleman’s Misfortune**. The campaign also includes 22 faction cards and fourteen 2024 background cards.

## Install or upgrade

1. From Foundry Setup, use **Add-on Modules** to update **Greyhawk: Shadows of the Free City**. For a first install, use **Install Module** and paste the GitHub manifest URL below.
2. Open a dnd5e 6.x world on Foundry 14.369–14.371 and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. A GM can see all seven compendia. Players can browse **Greyhawk Campaign Backgrounds**.
3. Open **Greyhawk Adventures** and import **A Gentleman’s Misfortune**. If you imported an earlier release, back up any edits to imported documents you want to preserve, then re-import this Adventure and approve Foundry’s replacement prompt. The Adventure brings in the updated Vale House scene, district overview, encounter tables, journals and NPCs.
4. The separate **Cartographic Foundation** Adventure imports the North Citadel Approach and Service Court test scenes. If they already exist in your world, leave them in place and use the new Adventure for the campaign content.

The GitHub manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. For a manual install, download the release ZIP and transfer it to the host. Stop Foundry, move the previous `greyhawk-shadows` folder out of the active modules directory, and extract the new folder there. Keep `modules/greyhawk-shadows/module.json` directly below the active data directory and use your other modules’ ownership and permissions. Then restart Foundry. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases) · [Foundry module management](https://foundryvtt.com/article/modules/)

With a vision-enabled token, approach a ladder note to trigger the native level-change prompt. Try **Citadel cellar stairs** in the North Citadel Approach courtyard or **Rooftop access** and **Sewer access** in Service Court. The markers appear on both sides of each route. Test Undercity occlusion as a player looking around a corner or across a rock partition.

## Run the Artisans’ District

Start at the Low Marketplace or at a character’s trade contact. Open **Journal → Greyhawk City → Artisans’ District** for the gazetteer and roster. The roster links to the NPC Actors in **Actors → Artisans’ District**, including named residents, associated and historical figures, and reusable workers, market contacts and Watch officers. The roster draws on *Gem of the Flanaess*, chapter 9, and *Folk, Feuds, & Factions*, chapters 2 and 3. The NPC sheets use 5.5e Monster Manual archetypes and carry the relevant references and GM portrayal notes. Their matching portraits and tokens are bundled with the module. [Rules attribution](ATTRIBUTION.md)

Draw from **Artisans’ District · Day Encounters** before dusk and **Artisans’ District · Night Encounters** after dusk. The district overview has Streets and Rooftops. The guildhall visitor stair and carpenters’ joining gallery use Foundry level prompts.

Open **Journal → GC: Adventures → 01 · A Gentleman’s Misfortune → GM Notes** for the briefing, patrols, alert procedures and room keys. The Vale House tactical scene contains **Basement**, **First Floor**, and **Second Floor** on a 5-foot grid, with wall and door endpoints at grid intersections. At the west service stair, use the marked landing for the basement or second floor. The east main stair runs from the first to the second floor.

The **Player Handouts** folder holds **Vale House · Player scouting map** and the separate evidence handout. Give the party Observer access to the scouting map entry at briefing. Share the evidence when they find it.

## Factions and character creation

Create a dnd5e Actor of type **Party** and add your PCs as members. The **Factions** tab appears on the standard Party sheet and standard PC sheet, starting with City Watch. The GM can drag Items from **Greyhawk Faction Cards** or create a world faction card from either tab. A card added to the Party appears for its members, and a card added to a PC also appears in that PC’s Party view. Set a PC’s standing from either sheet. Both sheets use the same saved value, with existing v0.1.4 Party values and background defaults available when that PC hasn’t been edited.

The Party result averages all current PC members using Hostile (−1), Indifferent (0) and Friendly (+1). A negative mean is Hostile, zero is Indifferent, and a positive mean is Friendly. The sheet displays the mean to two decimals.

Choose one illustrated Item from **Greyhawk Campaign Backgrounds** when making each PC. Drag it onto a character sheet and complete the 2024 dnd5e Advancement prompts. The module rejects other background items and second backgrounds through normal PC creation and item-add workflows. The rules and starting kits use the 2024 framework. Contacts and standing are campaign roleplay hooks. [D&D Free Rules · Character Origins](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins)

**Root-Tender** and **Culvert Listener** start Friendly with **Children of the Root** and add that faction to the tracker when assigned to a PC.

## Compatibility verification

The manifest sets Foundry **14.371** as its Verified version, and Foundry’s native badge logic reports Verified on 14.369–14.371. The compiled package and its documents passed offline checks with the Foundry 14.371 client data models. The standard dnd5e Party and Character sheet extension points and the 2024 compendium APIs were checked against 6.0.6 and 6.1.2 source. Live Foundry gameplay testing is pending. [Verification record](BUILD_STATUS.md)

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

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP and a byte-identical copy of its `module.json`. The ZIP contains ten map backgrounds, seven compiled packs, the illustrated handout and all card, portrait and token artwork. Keep source books, concept images, OCR and registered scans local. [Night art production](NIGHT_ART.md)

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
