# Release 0.1 build status

## 0.1.8 City expansion and approved equipment

The release has three Adventures, four Scenes, 246 Journal Entries, 32 encounter tables, 78 NPC Actors and 58 equipment Items. The new district Adventure contains journals, actors and tables. Its 54 Actors include 12 original Contacts. The tools pack contains 57 approved Items and the coated-arrow output.

Checks cover Foundry’s 14.371 document models, pack readback, faction batch updates, independent PC edits, damage-type replacements and the equipment definitions. Situational gear still calls for GM adjudication when its effect depends on the environment. Live Foundry gameplay testing is pending.

## 0.1.7 Campaign reference and Tools of the Trade review

The release has eight packs with 66 draft tool Items, 111 Journal Entries, 24 NPC Actors, and the established background, faction and encounter documents. The 67 location and room handouts are separate from the GM location entries. NPC bios include a public description and secret GM details, with journal profiles for the additional named contacts. The boxed-set page viewer operates on the GM-selected local file.

Offline QA covers Foundry 14.371 document models and the 14.369–14.371 badge, dnd5e 6.0.6 and 6.1.2 sheet integration points, Faction drops and neutral defaults, preservation of saved standings, and the LevelDB archive. The existing four scenes and art were compared with v0.1.6. Live Foundry gameplay testing is pending.

## 0.1.6 Vale House grid and Children of the Root

The manifest declares 14.371 Verified. The official 14.371 core availability and badge logic returns the native success badge for 14.369, 14.370 and 14.371, with the English localization “Package is verified for this version of Foundry.” Core schemas and compiled paths were checked offline. Live Foundry install, gameplay and multiplayer checks are pending.

Vale House walls and doors use the five-foot intersections. The estate uses three full-square stair transitions and 21 keyed journal locations. The Artisans’ District and pilot scenes carry forward. The release contains fourteen standard background Items, including two for Children of the Root, and retains all 22 faction card IDs.

## 0.1.5 Vale House and campaign cards

Vale House has three registered levels, 20 keyed locations, 64 lights, 169 wall and door segments, and two native stair regions. The two shareable handouts inherit access from their individual, GM-only-by-default Journal Entries. The seven packs hold two Adventures, four Scenes, 41 Journal Entries, two Roll Tables, twelve backgrounds, 22 factions and 24 NPC Actors. The packaged ZIP includes 21 Journal folders, eight NPC folders, and the individual art files those documents link to.

Automated checks cover Foundry version acceptance for 14.369–14.371, core document schemas from 14.371, LevelDB round-trip extraction, player handout permissions, faction standing synchronization and archive assets. The standard dnd5e sheet extension points were reviewed in the 6.0.6 and 6.1.2 source. A live game test is pending for imports, canvas vision and lighting, player stair movement, and the Factions tabs, so the manifest's Verified field remains unset.

## 0.1.4 Artisans’ District and opening heist

The install package contains four Scenes, two Adventures, 39 Journal Entries, two 12-entry Roll Tables, twelve background Items and six faction cards. The old pilot Adventures, their maps, and linked journal documents remain available. The new district is a complete area-scale overview with two art layers, two level routes, and keyed locations. The district frame is recorded against the primary map. The painted blocks are interpreted and the neighboring districts are pending. Vale House is a separate, walled tactical inset.

| Foundry build | Automation result | Live disposable world |
| --- | --- | --- |
| 14.369 | Accepted by manifest and core compatibility comparison | Pending |
| 14.370 | Accepted by manifest and core compatibility comparison | Pending |
| 14.371 | Accepted by compatibility comparison, with the official client data models checked offline | Pending |

The official dnd5e 6.0.6 and 6.1.2 sources contain the Party sheet extension points, the equipment UUIDs and prices, and the Origin feat UUIDs used here. The manifest leaves the Foundry Verified badge pending. In a disposable world, import the heist, open a marked journal from each scene, draw from both tables, and test the rooftop prompts and estate doors. Add two PCs to a Party, check City Watch, drag in another card, change one status and reopen the Party. As a player, select an allowed background, finish native advancements, then verify that an unrelated or second background is rejected.

## 0.1.3 walls, routes and lighting

The campaign host confirmed that v0.1.2 displayed its images. Version 0.1.3 clears the baked haze from both pilot scenes and supplies 126 solid Undercity wall segments, 52 fixture-aligned lights, three native level-change Regions and six ladder map notes. The layout remains two proof-of-concept scenes. The seven linked Citadel notes and the journals retain their original IDs and links.

The offline checks cover LevelDB readback, native Foundry 14.371 data models and the v0.1.2 in-place scene upgrade logic. A live GM and player pass on Foundry 14.369 still needs to verify visibility behind walls, both directions of each route, lighting falloff and animation, and weather behavior with Phil's module enabled.

## 0.1.2 scene and artwork correction

The campaign host reported that v0.1.1 activates and its Adventure imports both scenes with working journal links. The scenes appeared blank on that host. The v0.1.1 levels and asset paths were present in an offline readback. Its generator disabled Token Vision and provided no ambient lights.

- Both scene exports and the Adventure now carry five native level backgrounds, enabled Token Vision and 22 ambient lights across the two scenes. The night art is registered to selected landmarks in the original production geometry. Scenic detail between those landmarks is interpreted.
- The scene repair script handles a missing level or the stock blank default level. It retains GM-authored backgrounds and existing lights and leaves map notes untouched.
- Twelve Node tests and three Python tests passed. The official Foundry CLI read back the release ZIP, and the Foundry 14.371 data models accepted the documents offline. Live canvas, player vision and in-place repair on 14.369 are still to be checked on the campaign host.

## 0.1.1 activation hotfix

The 0.1.0 manifest set the dnd5e relationship maximum to `6`. Foundry’s shared package-level system check uses the full dotted version, so `6.0.0` is greater than `6`. The core maximum `14` uses generation comparison and was valid. Version 0.1.1 uses `6.0.0` through `6.999.999` for dnd5e and retains the Foundry minimum `14.369` and core maximum `14`. The manifest omits `verified` pending a live smoke test. [Foundry package compatibility API](https://foundryvtt.com/api/v14/classes/foundry.packages.BasePackage.html#testdependencycompatibility) · [Official 14.371 demo](https://demo.foundryvtt.com/join)

- The Foundry 14.371 core classes served by the official demo validated the old and new manifests in an offline harness. The old system relation rejected dnd5e 6.0.0, 6.0.6 and 6.1.2. The corrected relation accepted all three and rejected 7.0.0. The core comparison accepted version inputs 14.369 and 14.371 and rejected 14.368 and 15.1.
- The same harness validated one Adventure, two Scenes and 36 Journal Entries against the core document models. Official Foundry CLI read back those same counts directly from both release ZIPs. All documents, embedded IDs and references were identical. The five WebPs matched byte for byte.
- Eight Node tests and three Python tests passed. The packaging check validated exact, case-sensitive paths, the active LevelDB manifest files, ZIP integrity, and all image dimensions. There are no additional module dependencies.
- The campaign host subsequently confirmed GitHub installation, live activation and access to the three compendia.

## 0.1.0 cartographic foundation

**Private development build · November 27, 2026**

## Built

- Inspected the six project input files at `C:\Projects\Greyhawk-Shadows`. The boxed set, two supplied maps and the 2024 DMG city section received visual review. The Monster Manual and PHB were identified and checked for file metadata. No creature or item conversions were made in this release.
- Extracted the illustrated surface view, keyed plan and Undercity from PDF pages 247, 248 and 249 at 170 dpi. An initial last-three-page extraction was corrected after visual review found the back cover at page 250. Generated aligned private keyed and Undercity WebPs and a 2048/4096 production grid. The oblique surface sheet is tied by corresponding landmarks.
- Established normalized coordinates and a provisional metric frame. Full-sheet extent is about 5,192 × 7,921 feet, yielding a 17,308 × 26,405 pixel production canvas at 100 px per 30 ft. This extent includes the source plan margins and surroundings.
- OCR indexed 50 boxed-set pages, with PDF page references, 44,532 recognized word boxes and 6,987 terms below 80 confidence. Full-box OCR and validation remain open. The primary map and book headings were used for the initial registry.
- Recorded 35 location entries. Of these, 34 have reviewed anchors on a primary sheet. They include High Quarter H1–H17, the Grand Citadel, eight named gates, Undercity U1–U6 and two Clerkburg sites. The unkeyed Foreign Quarter bathhouse remains unplaced by the 1989 adventure card’s direction. The separate U7 reading is tracked as unresolved. Identified eight quarters and eight street names in the provisional index.
- Painted original Streets and Undercity WebPs aligned to the same 4,054 × 4,071 pixel north Citadel crop. Compared them with the primary source overlay and the approved visual reference. Built a separate three-layer original Service Court calibration scene to exercise raster segmentation.
- Generated one Adventure, two Scenes, 36 GM-only journals and seven coordinated map notes. Compiled three LevelDB packs using Foundry CLI 3.0.5. The install ZIP includes five original WebPs. Source scans, artwork references and OCR stay local.

## Validation

| Check | Result |
| --- | --- |
| Registration | Eight fit anchors, four independent checks. Maximum fit residual 4.05 ft. Maximum check residual 19.67 ft. Druid’s Gate has the largest residual. Values use the provisional scale. |
| Raster and tiling | Verified full-size WebPs and exact pixel equality for lossless tiles against their decoded source crops. Inspected the private alignment overlay and the final Citadel artwork. |
| Tiling experiments | Calibration at 4,200 × 3,000 used six 2048-pixel tiles or two 4096-pixel tiles per level. Compressed tile totals were about 18.8 MB and 19.0 MB respectively across three layers versus 2.8 MB for single lossy WebPs. The comparison includes different compression choices. |
| Memory estimate | Citadel 62.96 MiB of base RGBA per level, or 125.91 MiB for both. The full 100-px grid is about 1.70 GiB per resident layer, before engine and GPU overhead. Its widths and heights exceed a single WebP’s dimensions. These are calculated footprints, not runtime measurements. |
| Automated checks | Five Node tests and three Python tests. LevelDB compile and readback verified document IDs, level textures, grid and linked journals and notes. ZIP CRC and module allowlist checked. |

## Open work

The local environment has no licensed Foundry instance configured for testing. The ZIP is an offline-validated development build. Install, Adventure import, permissions, map-note visibility, cross-level navigation and GPU performance need acceptance checks on v14.371, with a compatibility check on 14.369 if the host remains there. The city scale transfer is provisional. Full geography, completed artwork, room geometry, rooftop routes, lights, party-token behavior and optional integrations are later milestones.

Next, import the Adventure in a disposable Foundry v14.371/dnd5e 6.x world. Use a GM and a designated-player account to verify the seven notes and how level viewing behaves before adding a controllable rooftop route and lighting to this crop.
