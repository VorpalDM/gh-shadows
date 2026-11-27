# Release 0.1 build status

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
