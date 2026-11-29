# Greyhawk · Shadows of the Free City

D&D campaign module for Foundry VTT v14 and dnd5e 6.x. The Artisans’ District includes a keyed gazetteer, a 24-actor roster, day and night encounter tables, and the three-floor opening heist **A Gentleman’s Misfortune**. The campaign also includes 22 faction cards and fourteen 2024 background cards.

## Install or upgrade

1. From Foundry Setup, use **Add-on Modules** to update **Greyhawk: Shadows of the Free City**. For a first install, use **Install Module** and paste the GitHub manifest URL below.
2. Open a dnd5e 6.x world on Foundry 14.369–14.371 and enable **Greyhawk: Shadows of the Free City** in **Manage Modules**. A GM can see all eight compendia. Players can browse **Greyhawk Campaign Backgrounds**.
3. Open **Greyhawk Adventures** and import **A Gentleman’s Misfortune**. In an existing world, back up any edits to imported documents you want to preserve, then select **Journals** and **Actors** for the v0.1.7 update and approve Foundry’s replacement prompt.
4. **Cartographic Foundation** holds the North Citadel Approach and Service Court test scenes and their city journals. An existing world can import its **Journals** alone to update the older location entries and handouts.

The GitHub manifest URL is `https://github.com/VorpalDM/gh-shadows/releases/latest/download/module.json`. For a manual install, download the release ZIP and transfer it to the host. Stop Foundry, move the previous `greyhawk-shadows` folder out of the active modules directory, and extract the new folder there. Keep `modules/greyhawk-shadows/module.json` directly below the active data directory and use your other modules’ ownership and permissions. Then restart Foundry. [Greyhawk-Shadows releases](https://github.com/VorpalDM/gh-shadows/releases) · [Foundry module management](https://foundryvtt.com/article/modules/)

With a vision-enabled token, approach a ladder note to trigger the native level-change prompt. Try **Citadel cellar stairs** in the North Citadel Approach courtyard or **Rooftop access** and **Sewer access** in Service Court. The markers appear on both sides of each route. Test Undercity occlusion as a player looking around a corner or across a rock partition.

## Run the Artisans’ District

Start at the Low Marketplace or at a character’s trade contact. Open **Journal → Greyhawk City → Artisans’ District** for the gazetteer and roster. The roster links to the NPC Actors in **Actors → Artisans’ District**, including named residents, associated and historical figures, and reusable workers, market contacts and Watch officers. The roster draws on *Gem of the Flanaess*, chapter 9, and *Folk, Feuds, & Factions*, chapters 2 and 3. The NPC sheets use 5.5e Monster Manual archetypes and carry the relevant references and GM portrayal notes. Their matching portraits and tokens are bundled with the module. [Rules attribution](ATTRIBUTION.md)

Draw from **Artisans’ District · Day Encounters** before dusk and **Artisans’ District · Night Encounters** after dusk. The district overview has Streets and Rooftops. The guildhall visitor stair and carpenters’ joining gallery use Foundry level prompts.

Open **Journal → GC: Adventures → 01 · A Gentleman’s Misfortune → GM Notes** for the briefing, patrols, alert procedures and room keys. The Vale House tactical scene contains **Basement**, **First Floor**, and **Second Floor** on a 5-foot grid, with wall and door endpoints at grid intersections. At the west service stair, use the marked landing for the basement or second floor. The east main stair runs from the first to the second floor.

The **Player Handouts** folder holds **Vale House · Player scouting map** and the separate evidence handout. Give the party Observer access to the scouting map entry at briefing. Share the evidence when they find it.

## City references and player handouts

Use **Greyhawk City → Citywide → Greyhawk · Law and the Watch** for a two-page guide to who responds, how minor and serious cases proceed, and how the response changes by quarter.

NPC Actors have a player description in their native public biography and a secret section in the GM biography. Use Limited permission when giving a player access to an NPC sheet. **Campaign Contacts · Player Biographies** and the separate **Campaign Contacts · GM Dossiers** cover named contacts and city officials represented in the journals.

Open a city gazetteer entry or Vale House room key and follow **Open player handout** to share that first impression without sharing the GM entry. Give the selected handout Observer permission when the players encounter it. In a GM location or law page, click **PDF p.** and choose your local `TSR1043 - Greyhawk - City of Greyhawk.pdf` the first time. The browser opens the original page from the file on your computer. Choose a new file by reloading the Foundry tab.

## Tools of the Trade

Open **Greyhawk Tools of the Trade · GM Review** to inspect all 66 draft Items. The release’s HTML checklist saves your checks in the browser and downloads the selected names as Markdown. The Items use proposed 2024 5e rules with GM-adjudicated effects. The draft pack is GM-only and the items are outside campaign loot, advancement, and starting equipment while selection is pending.

## Factions and character creation

Create a dnd5e Actor of type **Party** and add your PCs as members. Drop a card from **Greyhawk Faction Cards** anywhere on the Party sheet. The card appears on **Party → Factions** and on each PC’s **Renown** tab. The GM can change any standing from either sheet. A newly registered faction defaults to Indifferent for members without a saved standing, and existing saved standings carry forward.

The Party result averages all current PC members using Hostile (−1), Indifferent (0) and Friendly (+1). A negative mean is Hostile, zero is Indifferent, and a positive mean is Friendly. The sheet displays the mean to two decimals.

Choose one illustrated Item from **Greyhawk Campaign Backgrounds** when making each PC. Drag it onto a character sheet and complete the 2024 dnd5e Advancement prompts. The module rejects other background items and second backgrounds through normal PC creation and item-add workflows. The rules and starting kits use the 2024 framework. Contacts and standing are campaign roleplay hooks. [D&D Free Rules · Character Origins](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins)

The background-only defaults still appear on their own. **Root-Tender** and **Culvert Listener** have a Friendly background default with **Children of the Root**. Registering the faction through the Party starts a new Party record at Indifferent where no GM standing has been saved.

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
node scripts/render-tools-review.mjs dist/greyhawk-tools-of-the-trade-review.html
```

The build writes a fresh staging directory under `build/`, with generated JSON and a LevelDB readback beside the module. `dist/` receives the install ZIP and a byte-identical copy of its `module.json`. The ZIP contains eight compiled packs and the existing scenes and artwork. Source books, OCR, and registered scans stay local. New maps will be authored in Dungeon Alchemist.

## Project files

- `PROJECT_SPEC.md` preserves the approved assignment. `ROADMAP.md` tracks release sequencing. `DECISIONS.md` records the working scale, map registration and Foundry decisions.
- `source-data/` holds evidence, city coordinates, districts, locations, and original production geometry. Keys are independent of the display resolution. Generated journal, Scene, Level, Adventure and note IDs derive from their stable keys.
- `scripts/` covers extraction, OCR, registration, tile and raster production, Foundry data generation and packaging. `tests/` covers source provenance, linkage, permissions, stable IDs and registration.
- `BUILD_STATUS.md` reports actual results and pending checks.
