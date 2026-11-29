import assert from "node:assert/strict";
import test from "node:test";
import { MODULE, assemble, loadSources, stableId, validateSources } from "../scripts/documents.mjs";

const source = await loadSources();

test("every location has unique identity and stated provenance", () => {
  validateSources(source);
  const keyedHighQuarter = source.locations.filter(record => /^H\d+$/.test(record.boxedSetMapId ?? ""));
  assert.deepEqual(keyedHighQuarter.map(record => record.boxedSetMapId),
    Array.from({ length: 17 }, (_, index) => `H${index + 1}`));
});

test("unknown coordinates stay unplaced", () => {
  const invalid = structuredClone(source);
  const unresolved = invalid.locations.find(row => row.verification !== "primary-marker-verified");
  unresolved.normalizedCoordinates = [0.5, 0.5];
  assert.throws(() => validateSources(invalid));
  const { adventures } = assemble(source);
  const notes = adventures[0].scenes.flatMap(scene => scene.notes);
  assert(!notes.some(note => note.entryId === stableId(unresolved.journalKey)));
});

test("Adventure notes link to included location pages on their correct level", () => {
  const { adventures } = assemble(source);
  const adventure = adventures[0];
  const study = adventure.scenes[0];
  const entryById = new Map(adventure.journal.map(entry => [entry._id, entry]));
  assert.equal(study.levels.length, 2);
  assert.equal(study.initialLevel, study.levels[1]._id);
  assert.equal(study.grid.distance, 30);
  assert.equal(study.grid.size, 100);
  assert(study.width <= 4096 && study.height <= 4096);
  assert(study.notes.some(note => note.elevation < 0));
  assert(study.notes.some(note => note.elevation === 0));
  const journalNotes = study.notes.filter(note => note.entryId);
  assert.equal(journalNotes.length, 7);
  for (const note of journalNotes) {
    const entry = entryById.get(note.entryId);
    assert(entry?.pages.some(page => page._id === note.pageId));
    assert(note.x >= 0 && note.x < study.width && note.y >= 0 && note.y < study.height);
  }
});

test("draft content remains GM-only in both source pack and Adventure", () => {
  const result = assemble(source);
  const expectedCount = source.locations.length * 2 + 1;
  assert.equal(result.journals.length, 246);
  assert.equal(result.adventures[0].journal.length, expectedCount);
  for (const pack of source.manifest.packs) {
    assert.equal(pack.ownership.PLAYER, ["backgrounds", "tools"].includes(pack.name) ? "OBSERVER" : "NONE");
  }
  for (const item of [...result.journals, ...result.adventures[0].journal]) {
    assert.equal(item.ownership.default, 0);
    const key = item.flags[MODULE].sourceKey;
    const handout = key.startsWith("handout/") || ["journal/vale-scouting-map", "journal/vale-ledger-handout"].includes(key);
    for (const page of item.pages) assert.equal(page.ownership.default, handout ? -1 : 0);
  }
  assert.match(result.journals[0].pages[1].text.content, new RegExp(`Compendium\\.${MODULE}\\.journals`));
  assert.match(result.adventures[0].journal[0].pages[1].text.content, /@UUID\[JournalEntry\./);
});

test("source links stay on GM pages and approved items use the three requested folders", () => {
  const data = assemble(source);
  const players = data.journals.filter(entry => entry.flags[MODULE].sourceKey.startsWith("handout/"));
  assert.equal(players.length, 128);
  for (const entry of players) {
    assert(entry.pages.every(page => !/undefined|greyhawk-boxed-set-page|GM notes/.test(page.text.content)));
  }
  const law = data.journals.find(entry => entry.flags[MODULE].sourceKey === "journal/greyhawk-law");
  assert.match(law.pages[0].text.content, /People’s Constables/);
  assert.match(law.pages[1].text.content, /Artisans’ Quarter/);
  assert(law.pages.every(page => page.ownership.default === 0));
  assert.equal(data.tools.length, 58);
  assert(data.tools.every(item => item.ownership.default === 2 && item.flags[MODULE].equipment));
  assert.deepEqual(data.toolFolders.map(folder => folder.name), ["Field Gear", "Locks, Climbing & Concealment", "Disguises & Concealment"]);
  assert(data.adventures.every(adventure => !adventure.items?.some(item => item.flags[MODULE]?.draftTool)));
});

test("city expansion includes district-only play content, separate Clerkburg layers and an original Contacts roster", () => {
  const data = assemble(source);
  const guide = data.adventures.find(entry => entry.name === "Greyhawk City · District Guide");
  assert.deepEqual(guide.scenes, []);
  assert.equal(guide.tables.length, 30);
  assert.deepEqual(guide.tables.filter(table => table.name.startsWith("Clerkburg")).map(table => table.name),
    ["Clerkburg · Streets · Day", "Clerkburg · Streets · Night", "Clerkburg · Rooftops", "Clerkburg · Undercity"]);
  const contacts = guide.folders.find(folder => folder.type === "Actor" && folder.name === "Contacts");
  assert.equal(guide.actors.filter(actor => actor.folder === contacts._id).length, 12);
  assert(guide.actors.every(actor => actor.system.details.biography.public && actor.system.details.biography.value.includes('class="secret"')));
});

test("both Adventure scenes carry native level backgrounds, vision and level-specific lights", () => {
  const { adventures, scenes } = assemble(source);
  assert.deepEqual(adventures.flatMap(adventure => adventure.scenes).map(({ _id, tokenVision, levels, lights }) =>
    ({ _id, tokenVision, levels, lights })), scenes.map(({ _id, tokenVision, levels, lights }) =>
    ({ _id, tokenVision, levels, lights })));
  assert.deepEqual(scenes.map(scene => scene.levels.length), [2, 3, 2, 3]);
  assert.deepEqual(scenes.map(scene => scene.lights.length), [24, 28, 28, 63]);
  for (const scene of scenes) {
    assert.equal(scene.tokenVision, true);
    for (const level of scene.levels) {
      assert.match(level.background.src, /-night\.webp$/);
      const lights = scene.lights.filter(light => light.levels.includes(level._id));
      assert(lights.length > 0);
      for (const light of lights) {
        assert.deepEqual(light.levels, [level._id]);
        assert(light.elevation >= level.elevation.bottom && light.elevation <= level.elevation.top);
        assert(light.x >= 0 && light.x < scene.width && light.y >= 0 && light.y < scene.height);
      }
    }
  }
});

test("solid Undercity walls and route markers are confined to their intended levels", () => {
  const scenes = assemble(source).scenes.slice(0, 2);
  const routeTypes = scenes.map(scene => scene.regions.map(region => region.behaviors[0].type));
  assert.deepEqual(routeTypes, [["changeLevel"], ["changeLevel", "changeLevel"]]);
  for (const scene of scenes) {
    const underground = scene.levels.find(level => level.elevation.bottom < 0);
    assert(scene.walls.length > 25);
    for (const wall of scene.walls) {
      assert.deepEqual(wall.levels, [underground._id]);
      assert.deepEqual([wall.sight, wall.light, wall.move, wall.sound], [20, 20, 20, 20]);
      assert.notDeepEqual(wall.c.slice(0, 2), wall.c.slice(2));
    }
    for (const region of scene.regions) {
      assert.equal(new Set(region.levels).size, 2);
      const markers = scene.notes.filter(note => note.text.startsWith(region.name));
      assert.deepEqual(markers.flatMap(note => note.levels), region.levels);
      for (const marker of markers) {
        const box = region.shapes[0];
        assert(marker.x > box.x && marker.x < box.x + box.width);
        assert(marker.y > box.y && marker.y < box.y + box.height);
      }
    }
  }
});

test("regeneration makes the same IDs and content", () => {
  const first = assemble(source);
  assert.deepEqual(first, assemble(structuredClone(source)));
  assert.equal(stableId("location/grand-citadel"), "f4454bc8199800f5");
});
