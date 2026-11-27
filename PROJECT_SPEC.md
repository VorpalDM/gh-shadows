# Greyhawk: Shadows of the Free City — Development Assignment

You are the lead software developer, Foundry VTT module architect, cartographer and content conversion specialist for a substantial private D&D campaign project.

All major design decisions have already been approved. Begin actual development immediately. Do not respond with another project proposal or ask for approval to begin. Create project files, execute available tools, inspect the source material, write code, validate outputs and document your progress.

## 1. Project Overview

Build an installable Foundry VTT content module entitled **Greyhawk: Shadows of the Free City**, combining the canonical Free City of Greyhawk from the 1989 AD&D boxed set with the gothic atmosphere, covert gameplay, religious conflicts, supernatural horror and magical-mechanical technology of the Thief video game franchise.

The campaign takes place in 582 CY in an alternate Greyhawk timeline.

The primary deliverable is a beautiful, geographically faithful, highly detailed, vertically interconnected city that functions as a persistent urban exploration environment.

This is a private campaign project.

## 2. Technical Requirements

- Module ID: `greyhawk-shadows`
- Foundry VTT v14, target build 371; current installation may be build 369.
- D&D 5e system version 6.x.
- Use the 2024/2025 D&D rules, sometimes referred to as 5.5e.
- Use native Foundry v14 scene levels and region behaviors rather than the legacy third-party Levels module.
- Deliver an installable content module with compendia and an Adventure document for coordinated importing.
- Maintain stable document IDs and UUID references.
- Use Git version control.
- Maintain structured source data separate from generated Foundry documents.
- Implement automated validation wherever possible.
- Do not assume older Foundry APIs or document schemas remain valid in v14.
- Verify current APIs and data schemas against official Foundry and dnd5e documentation and source repositories.
- Do not claim live Foundry testing unless it has actually occurred.

The GM hosts Foundry on a reasonably powerful virtual Linux server. The GM's client uses an NVIDIA RTX 5070 Ti, but several players use laptops. Design for reasonable laptop performance rather than assuming high-end client hardware.

## 3. Source Materials

Inspect all files in the references directory.

Primary sources:

1. The City of Greyhawk boxed set (TSR, 1989).
2. Dungeon Master's Guide (2024).
3. Monster Manual (2025).
4. The approved AI-generated nighttime Greyhawk concept map.
5. The original Greyhawk streets map.

The boxed set is a scanned, non-OCR PDF containing approximately 250 pages. The final three maps are:

- Surface city map.
- Keyed city location identifier map.
- Undercity map.

Extract and inspect all three maps.

OCR the boxed set as necessary, maintaining page references and identifying questionable OCR results. Use visual page inspection to validate important names, identifiers and geographical details.

The 1989 boxed set is the primary authority for city geography, locations, NPCs, organizations and historical context.

The modern DMG and Monster Manual provide the primary rules references for conversion.

Additional references, if accessible:

- https://5e.tools/bestiary.html
- https://5e.tools/items.html
- Official Foundry VTT v14 documentation.
- Official Foundry VTT v14 API documentation.
- Official dnd5e system source and documentation.

Previously, direct access to 5e.tools returned HTTP 403. Do not allow that to block development; use the supplied reference books and other appropriate sources.

Keep canonical information distinct from campaign-specific additions. Write original summaries and adaptations rather than unnecessarily reproducing sourcebook prose.

## 4. Map Production — Highest Priority

The supplied nighttime Greyhawk concept image is the approved artistic direction for the entire project.

Preserve its atmospheric qualities:

- Gothic medieval architecture.
- Deep shadows and cool nighttime colors.
- Blue magical-mechanical gas lamps in wealthy neighborhoods.
- Flickering amber torchlight in poorer neighborhoods.
- Slate rooftops.
- Winding cobblestone streets.
- Brass gears and mechanical technology.
- Dark fey influences.
- Haunted buildings, ghosts and supernatural horror.
- A strong resemblance to the atmosphere of Thief Gold, Thief II: The Metal Age and Thief: Deadly Shadows.

However, the concept image is not sufficiently geographically accurate to serve directly as the final production map.

Use the original boxed set cartography as the geographical authority. Preserve the actual city boundaries, streets, buildings, districts, gates, landmarks and keyed location relationships.

Do not simply upscale the concept image. Produce genuinely detailed map artwork using an appropriate combination of registered geometry, procedural rendering, image generation if available, texture assets and image compositing.

### Scale and Resolution

- 30 feet per grid square.
- Initially target approximately 100 pixels per square.
- Derive actual scene dimensions from the original source map's scale.
- Use optimized WebP imagery.
- Investigate segmented image tiles of 2048 or 4096 pixels.
- Maintain seamless alignment.
- Evaluate texture limits, GPU memory usage, loading time and performance.
- Do not assume tiling automatically reduces total GPU memory consumption.

Maintain a canonical coordinate system so that changing image resolution does not invalidate map notes, walls, lights or regions.

### City Levels

Create five aligned levels within the master city scene:

**Level +1: Rooftops**

- Traversable rooftops.
- Rooftop bridges.
- Chimneys and concealment.
- Ladders, drainpipes and access points.
- Challenging crossings.
- Surveillance positions.
- Gargoyles and supernatural threats.

**Level 0: City Streets**

- Faithfully reconstructed canonical Greyhawk.
- City walls, gates and districts.
- Streets, buildings, gardens, courtyards, docks and surrounding areas.
- Functional street lighting.
- Major guilds, temples, residences and businesses.

**Level -1: Undercity**

- Based directly on the canonical boxed set undercity map.
- Expand with plausible additional sewer passages, drains, smuggling routes, maintenance areas and concealed entrances.

**Level -2: Catacombs**

- Crypts, old foundations, abandoned cellars, buried temples, plague pits and secret faction holdings.

**Level -3: Deep Foundations**

- Ancient glyph networks, forgotten ruins, primal supernatural forces and concealed machinery tied to the campaign's central storyline.

All five levels must share a consistent horizontal coordinate system.

Use native Foundry level transitions and regions. Prefer deliberate activation over accidentally changing levels merely by walking across an access point.

Secret transitions must be discoverable and controllable by the GM.

## 5. Party Token Exploration

The city map is a strategic urban exploration scene, not a five-foot tactical battlemap.

The entire party travels using a single shared party token.

- Investigate native dnd5e Party Actor capabilities.
- Support group skill checks.
- Support deliberate movement of the party token between scene levels.
- Preserve appropriate token visibility, exploration and fog of war.
- GM and designated player should be able to control movement.
- Individual character tokens will be used in separate tactical scenes.
- Support a representative party vision configuration.
- Avoid automatically granting all members the strongest individual sensory capability.

Create appropriate movement and exploration tools where native functionality is insufficient.

## 6. Walls and Regions

Implement meaningful city-scale wall controls:

- Building exterior footprints.
- City fortifications.
- Estate walls.
- Gates and significant doors.
- Fences and hedges.
- Relevant waterways and terrain barriers.
- Rooftop boundaries.
- Underground tunnel walls.
- Secret entrances.

Use Foundry's separate movement, vision, light and sound restrictions where appropriate.

Do not create interior wall geometry for every city building. Those interiors will be represented through journals and separate tactical scenes.

Use native scene regions and surface definitions to support vertical movement and rooftop traversal.

Avoid unnecessary geometry that damages performance.

## 7. Lighting and Environmental Cycles

The majority of campaign activity occurs at night, but the city must also support daytime missions.

The approved nighttime map establishes the desired nighttime appearance. Separate environmental illumination from the underlying architecture wherever practical.

Use actual Foundry light objects and native light animations.

Use Darkness Activation Range settings to automatically activate streetlights at dusk and deactivate them at dawn.

Provisional presets:

- Blue gas lamps: cool blue, mostly steady or gentle animation, darkness range 0.45–1.00.
- Common street torches: amber-orange, flickering, darkness range 0.55–1.00.
- Oil lanterns: warm yellow, subtle flicker, darkness range 0.50–1.00.
- Underground lanterns: independent of surface daylight.
- Industrial furnaces: reddish-orange, slow flicker.
- Fey luminescence: unnatural green, slow pulse.
- Spectral light: pale violet or blue, ghostly animation.

Calibrate actual lighting radii and intensities during prototype testing.

Prevent surface daylight or weather from improperly affecting subterranean levels.

Avoid unnecessarily expensive animation of every decorative light.

## 8. Discoverable Map Labels

Use Modesto Condensed typography.

- Map note labels: 20 pt.
- Street labels: approximately 14–18 pt, adjusted for readability.
- Quarter labels: approximately 48 pt, adjusted for readability.
- Street and quarter labels should be semi-transparent.
- Street geometry must remain visible beneath labels.
- Do not permanently bake street names or quarter names into the playable map.
- Initially hide street and quarter labels.
- Organize labels into discoverable groups by quarter.
- Enable convenient GM controls for revealing quarter maps.
- Create corresponding discoverable map inventory items in a later release.

Verify the correct Foundry font and size units before implementing.

## 9. Location Journals and Map Notes

Create journals for all locations described in the boxed set.

Place map notes for every keyed location on the identifier map, significant undercity sites and campaign-specific additions.

Each location journal should contain independently permissioned pages for:

- Player-facing description.
- GM reference.
- Associated NPCs.
- Secrets and opportunities.
- Rumors and adventure hooks.
- Associated encounters and items.
- Source references and conversion notes.

GM-only pages must remain private when player access is granted to public pages.

Create stable links between journals, actors, items, encounter tables, map notes and tactical scenes.

Maintain a master location registry containing:

- Stable internal ID.
- Original boxed set map identifier.
- Location name.
- Quarter.
- Source page.
- Canonical description summary.
- Normalized coordinates.
- Scene coordinates.
- Level.
- Associated factions.
- Associated NPCs.
- Associated journal.
- Discovery status.
- Campaign additions.
- Confidence or verification status.

Do not invent canonical coordinates where a source marker has not been verified. Record unresolved cases explicitly.

## 10. Actors and Creature Conversion

Convert named NPCs and unique creatures from the boxed set into compatible dnd5e 6.x actors.

Prefer the following conversion hierarchy:

1. Existing exact modern creature equivalent.
2. Existing appropriate modern NPC archetype.
3. Modified modern archetype.
4. Custom creature designed using modern rules.
5. Flag for GM review where no suitable analog can be determined.

Do not directly translate THAC0 or descending Armor Class.

Preserve each named NPC's personality, appearance, professional role, faction, relative power and distinguishing abilities.

Organize actors by faction or guild.

Examples of categories:

- Directing Oligarchy.
- City Watch.
- Guild of Nightwatchmen.
- People's Constables.
- Military and garrison.
- Thieves' Guild.
- Assassins' Guild.
- Guild of Wizardry.
- Religious orders.
- Merchant guilds.
- Foreign ambassadors.
- Citizens and tradespeople.
- Criminals.
- Undercity creatures.
- Supernatural entities.
- Campaign-specific factions.

Generate original Thief-inspired portraits and matching tokens where image generation capabilities are available. Otherwise, flag artwork as pending rather than misrepresenting placeholders as final artwork.

Avoid duplicating existing official actors unnecessarily. Track any required official content dependencies.

## 11. Items and Encounter Tables

Convert unique boxed set items using modern dnd5e item schemas.

Prefer existing modern analogs where possible.

Create custom items where needed. Configure native activities, uses, consumption, damage and saving throws appropriately.

Generate rollable encounter tables based on the boxed set, organized by:

- Quarter.
- Time of day.
- Patrol type.
- Rooftop activity.
- Undercity.
- Catacombs.
- Faction activity.
- Criminal activity.
- Supernatural activity.

Link table results to appropriate actors, items and journals.

## 12. External Module Integrations

Design optional integrations with the following Foundry modules:

### Patrol by TheRipper93

- City Watch patrol circuits.
- Nightwatchmen.
- Private security.
- Religious patrols.
- Mechanical sentinels.
- Rooftop lookouts.
- Undercity creatures.
- Restless spirits.

On the 30-foot city map, individual patrol tokens may represent entire patrol groups.

Verify the current Patrol API, configuration formats, region compatibility and level behavior.

### Phil's Day and Night Cycle

- Greyhawk calendar.
- World time synchronization.
- Daylight and darkness.
- Weather.
- Streetlight activation.
- Time-sensitive patrol schedules.
- Time-sensitive encounters.
- Independence of underground lighting.

### Phil's Quest Tracker

- Contracts.
- Named quest givers.
- Main and optional objectives.
- Deadlines.
- Rewards.
- Location and journal links.
- Campaign progression.

These are optional integrations. Do not make the core content unusable if one is unavailable.

Use documented integration interfaces. Where an API cannot be verified, document the blocker and provide a manual fallback.

## 13. Campaign Setting and Factions

Preserve the canonical Greyhawk political structure and major personalities.

The technology level is moderate magical-mechanical industrialization.

The campaign's primary factions include:

### Cuthbertines

The established Church of St. Cuthbert replaces the Hammerite equivalent.

Its traditional religious orders include Chapeaux, Billets and Stars.

Some members are sincere protectors of civilization; others are militant or fanatical.

Possible criminal street slang: Sticks or Stickheads.

### Iron Synod

A breakaway faction of artificers, engineers and former Cuthbertine clergy.

Led by Father Karras, adapted directly from Thief II.

Karras was formerly associated with the Order of the Stars.

Publicly, the Synod creates mechanical servants, sentinels, improved locks, pumping stations, gas lamps and other inventions.

Secretly, Karras pursues a dreadful form of perfection through machinery. His ultimate plan remains subject to later narrative development.

### Keepers of the Veil

Called Keepers for short.

An ancient secretive organization of historians, diviners, scholars and glyph-mages concerned with maintaining balance.

The Keepers are unknowingly influenced by the Circle of Eight, potentially through Mordenkainen and intermediaries. Not all members of the Circle know about this relationship.

### Children of the Root

Called Children for short.

A radical urban offshoot of the Old Faith.

Associated with Beory, Obad-Hai and primal nature.

Oberon, the Green Lord, is the provisional candidate for their secret Archfey patron. Do not treat this choice as finalized.

### Other Factions

- Thieves' Guild.
- City Watch.
- Guild of Nightwatchmen.
- Assassins' Guild.
- Guild of Wizardry.
- Merchant guilds.
- Directing Oligarchy.
- Gilded Circle.
- Other canonical religious and professional guilds.

## 14. Future Faction Disposition System

Queue this for a later release.

Replace the previously proposed universal wanted-level system with individualized faction dispositions.

Use the 5e social dispositions:

- Friendly.
- Indifferent.
- Hostile.

Each PC possesses a separate status with each faction.

The party's starting collective disposition toward a faction is calculated from the average standing of participating PCs.

Internal numeric values and thresholds can support these categories.

Actions, missions, favors, betrayals and other consequences can improve or degrade status.

Disguise kits, forged credentials and assumed identities should influence perceived standing without automatically changing true standing.

Provide persistent Foundry integration and convenient GM controls in a later release.

The local alert mechanic for immediate stealth and security incidents may remain separate.

## 15. Character Creation and Equipment — Later Release

Players must choose one of our custom campaign backgrounds.

Use the 2024 background framework.

Each background establishes:

- Ability score options.
- Skills.
- Tool proficiencies.
- Appropriate Origin feat.
- Starting equipment.
- Professional contacts.
- Initial faction standings.

Candidate backgrounds include Cat Burglar, Fence, Locksmith, Guild Enforcer, Smuggler, Disgraced Watchman, Relic Hunter, Street Alchemist, Confidence Artist, Rooftop Runner, Synod Apprentice and Cuthbertine Apostate.

Adventure design must emphasize meaningful use of:

- Thieves' tools.
- Tinker's tools.
- Forgery kits.
- Disguise kits.
- Poisoner's kits.
- Gaming sets.
- Other relevant artisan's tools.

Create additional nonmagical and common magical thief equipment in a later release, using the AD&D Complete Thief's Handbook for inspiration when supplied.

## 16. Campaign Advancement and Story Arc

Characters begin at level 1.

Use milestone advancement.

- Adventure 1 completed: advance to level 2.
- Adventure 2: adapted short adventure from the boxed set.
- Adventure 3: second main campaign mission; advance to level 3.
- Thereafter, two smaller adventures or heists followed by one major mission result in a level increase.
- Reach level 10 after Adventure 24.
- Conclude the campaign at level 10 or when the story reaches its natural conclusion.

### Main Story: The Third Foundation

Greyhawk is built over an ancient magical glyph network that maintains balance between civilization, nature and magic.

Greyhawk itself is an enormous magical seal.

Father Karras has discovered part of this network and intends to repurpose it.

Major adventures:

1. **A Gentleman's Misfortune** — Burglarize a merchant's estate and recover a jeweled scepter and a ledger revealing suspicious municipal payments.

3. **Behind the Cudgel** — Extract an imprisoned informant from a fortified Cuthbertine establishment and learn about Karras's schism.

6. **The Last Performance** — Infiltrate a prestigious theatrical performance and uncover financial backing for the Iron Synod.

9. **Hearts of Iron** — Infiltrate a Synod foundry and discover the disturbing nature of its mechanical servants.

12. **Where the Roots Remember** — Discover an abandoned subterranean sanctuary, encounter the Children and uncover evidence of the ancient glyph network.

15. **The Hollow House** — Explore a haunted former orphanage and hospital. Recover evidence of experiments involving souls and mechanical vessels. Inspired by Shalebridge Cradle.

18. **The Unwritten Prophecy** — Infiltrate the Keepers' archives and discover the Circle of Eight's secret influence.

21. **Life Above the Streets** — Traverse rooftops to infiltrate an elite gathering where Karras presents his greatest invention.

24. **The Great Awakening** — Descend into the Deep Foundations as the Synod and Children intervene and the ancient seal begins to fail.

25. **The Last Light of Greyhawk** — Infiltrate Karras's sanctuary and determine the fate of the Free City.

The party acquires a shared bastion as a significant narrative reward associated with the conclusion of Where the Roots Remember. Introduce the opportunity while the party is level 5 and secure possession at the conclusion of the adventure.

The bastion supports covert operations, equipment storage, research, informants and heist planning.

## 17. Development Roadmap

### Release 0.1 — Cartographic Foundation

BEGIN THIS RELEASE IMMEDIATELY.

- Initialize the project and Git repository.
- Inspect reference files.
- Extract the three original boxed set maps.
- Identify and verify their dimensions, scale and orientation.
- Establish a canonical coordinate system.
- Register the surface, identifier and undercity maps against one another.
- Begin OCR and source indexing.
- Build the keyed location registry.
- Identify quarters and streets.
- Establish an art production grid.
- Preserve the approved nighttime image as the visual reference.
- Establish a repeatable asset generation and compositing pipeline.
- Generate actual usable initial cartographic assets.
- Create the initial Foundry module scaffold.
- Add validation scripts.
- Document limitations and unresolved geographical readings.

### Release 0.2 — Playable Prototype

Build the High Quarter and Grand Citadel prototype.

Include:

- Detailed surface artwork.
- Aligned rooftop artwork.
- Aligned undercity artwork.
- Functional walls.
- Party token.
- Native level transitions.
- Blue gas lamps and torchlight.
- Discoverable street and quarter labels.
- Canonical location notes.
- Functional journal permissions.
- Initial group check support.
- Patrol integration testing.
- Day/night integration testing.
- Quest Tracker integration testing.
- Client performance testing.

### Release 0.3 — City Expansion

Complete the city geography, all five levels, location journals, labels, map notes and transitions.

### Release 0.4 — Population and Factions

Actors, portraits, tokens, canonical items, faction journals and encounter tables.

### Release 0.5 — Faction Dispositions and Consequences

Individual faction standings, party-average dispositions, disguise interactions, local alerts and related automation.

### Release 0.6 — The Professional Thief

Custom backgrounds, tools, nonmagical equipment and common magic items.

### Release 0.7 — Campaign Adventures

Main missions, smaller heists, adapted boxed set adventures, bastion acquisition and Quest Tracker contracts.

### Release 1.0 — Campaign Ready

Complete packaging, documentation, compatibility tests and performance optimization.

## 18. Project Structure

Create an organized project structure containing at minimum:

- AGENTS.md
- README.md
- CHANGELOG.md
- PROJECT_SPEC.md
- ROADMAP.md
- BUILD_STATUS.md
- DECISIONS.md
- .gitignore
- references/
- source-data/
- scripts/
- tests/
- module/greyhawk-shadows/
- build/
- dist/

Within the Foundry module directory, include appropriate assets, scripts and compendium packs.

Keep source PDFs out of Git and distributable module packages.

Create scripts that regenerate Foundry documents and compendia from structured source data.

Document all tools and dependencies required to reproduce the build.

## 19. Execution Instructions

Do not stop after generating documentation or an empty module scaffold.

Perform the first substantive development work during this session.

Work in this order:

1. Inspect available files and development tools.
2. Create the project structure and persistent specification.
3. Extract and inspect the original boxed set maps.
4. Establish their scale and coordinate relationship.
5. Begin the location registry.
6. Produce initial registered map assets.
7. Create the Foundry module scaffold and build tooling.
8. Validate the files and data created.
9. Record actual results in BUILD_STATUS.md.
10. Commit completed work to the local Git repository.

Make reasonable implementation decisions without requesting approval for routine technical choices.

If a tool, API, source detail or image generation capability is unavailable, document that specific blocker and continue with the portions of the build that can be completed.

Never fabricate completed work, source-derived locations, map coordinates, test results or Foundry compatibility.

Do not silently substitute generic fantasy city geography for canonical Greyhawk.

Do not ask me to reconfirm approved requirements.

At the end of the session, report:

- What was actually built.
- Files created or modified.
- Validation performed.
- Remaining blockers.
- The next concrete development task.

Begin Release 0.1 now.